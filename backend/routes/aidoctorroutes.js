const express = require('express');
const { body, validationResult } = require('express-validator');
const geminiAI = require('../services/geminiAIService');
const HealthRecord = require('../models/HealthRecord');
const User = require('../models/User');
const ConsultationLog = require('../models/ConsultationLog');
const TreatmentOutcome = require('../models/TreatmentOutcome');
const { authenticateUser } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Validation middleware for consultation
const consultationValidation = [
  body('symptoms')
    .notEmpty()
    .withMessage('Symptoms are required')
    .isLength({ min: 10, max: 1000 })
    .withMessage('Symptoms description must be between 10 and 1000 characters'),
  body('urgency_level')
    .optional()
    .isIn(['low', 'moderate', 'high', 'emergency'])
    .withMessage('Invalid urgency level'),
];

// Start AI doctor consultation
router.post('/consultation', [authenticateUser, ...consultationValidation], async (req, res) => {
  try {
    // Check validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { symptoms, urgency_level, additional_info } = req.body;
    
    // Get user's latest health data
    const latestHealthRecord = await HealthRecord.findOne({
      userId: req.user._id
    }).sort({ createdAt: -1 });

    if (!latestHealthRecord) {
      return res.status(400).json({ 
        message: 'Please add your health data first to get AI consultation. Go to Health Tracker to record your vital signs.' 
      });
    }

    // Check if health data is recent (within 24 hours for accurate consultation)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (latestHealthRecord.createdAt < twentyFourHoursAgo) {
      return res.status(400).json({
        message: 'Your health data is outdated. Please record current vital signs for accurate consultation.',
        last_record_date: latestHealthRecord.createdAt
      });
    }

    // Get complete user profile
    const user = await User.findById(req.user._id);
    
    // Prepare patient data with all necessary information
    const patientData = {
      age: Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
      gender: user.gender,
      medicalHistory: user.medicalHistory || [],
      currentMedications: user.currentMedications || [],
      allergies: user.allergies || [],
      weight: latestHealthRecord.additionalMetrics?.weight,
      height: user.height, // Assuming height is stored in user profile
      getRiskFactors: () => {
        const riskFactors = [];
        if (patientData.age > 65) riskFactors.push('advanced_age');
        if (user.medicalHistory?.some(h => h.condition.toLowerCase().includes('diabetes'))) {
          riskFactors.push('diabetes');
        }
        if (user.medicalHistory?.some(h => h.condition.toLowerCase().includes('hypertension'))) {
          riskFactors.push('hypertension');
        }
        return riskFactors;
      }
    };

    // Create conversation ID
    const conversationId = geminiAI.createConversationId(req.user._id);

    // Prepare vital signs data
    const vitalSigns = {
      bloodPressure: latestHealthRecord.bloodPressure,
      additionalMetrics: latestHealthRecord.additionalMetrics,
      recordedAt: latestHealthRecord.createdAt
    };

    logger.info(`Starting AI consultation for user ${req.user._id}`);

    // Get AI consultation
    const consultation = await geminiAI.consultWithAI(
      req.user._id,
      patientData,
      symptoms,
      vitalSigns,
      conversationId
    );

    // Determine if emergency care or appointment is needed
    const requiresEmergencyCare = consultation.consultation_summary?.urgency_level === 'critical' ||
                                 consultation.critical_alerts?.some(alert => alert.severity === 'critical');
    
    const requiresAppointment = consultation.consultation_summary?.urgency_level === 'high' ||
                               consultation.treatment_recommendations?.immediate_actions?.some(action => 
                                 action.priority === 'high' && action.action.includes('doctor'));

    // Send real-time notification via WebSocket
    const io = req.app.get('io');
    io.to(`user-${req.user._id}`).emit('consultation-completed', {
      conversationId,
      urgencyLevel: consultation.consultation_summary?.urgency_level,
      requiresEmergencyCare,
      timestamp: new Date()
    });

    res.json({
      success: true,
      conversation_id: conversationId,
      consultation: consultation,
      patient_guidance: {
        requires_emergency_care: requiresEmergencyCare,
        requires_appointment: requiresAppointment,
        urgency_level: consultation.consultation_summary?.urgency_level,
        follow_up_recommended: consultation.monitoring_plan?.follow_up_timeline !== undefined
      },
      disclaimer: "This AI consultation is for informational purposes only and does not replace professional medical advice. Always consult with a qualified healthcare provider for medical concerns."
    });

  } catch (error) {
    logger.error('AI consultation error:', error);
    res.status(500).json({ 
      message: 'AI consultation failed. Please try again or consult a healthcare provider.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Follow-up consultation
router.post('/follow-up/:conversationId', [
  authenticateUser,
  body('current_symptoms').notEmpty().withMessage('Current symptoms are required'),
  body('treatment_response').notEmpty().withMessage('Treatment response is required'),
  body('days_since_treatment').isInt({ min: 0 }).withMessage('Days since treatment must be a positive number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { conversationId } = req.params;
    const { 
      current_symptoms, 
      treatment_response, 
      days_since_treatment,
      medication_adherence,
      side_effects,
      improvement_level,
      new_concerns 
    } = req.body;

    // Get user data for follow-up
    const user = await User.findById(req.user._id);
    const latestHealthRecord = await HealthRecord.findOne({
      userId: req.user._id
    }).sort({ createdAt: -1 });

    const followUpData = {
      currentSymptoms: current_symptoms,
      treatmentResponse: treatment_response,
      daysSinceLastConsult: days_since_treatment,
      treatmentAdherence: medication_adherence,
      sideEffects: side_effects,
      improvementLevel: improvement_level,
      newConcerns: new_concerns,
      patientData: {
        age: Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
        gender: user.gender,
        medicalHistory: user.medicalHistory,
        currentMedications: user.currentMedications,
        allergies: user.allergies
      }
    };

    const followUp = await geminiAI.followUpConsultation(conversationId, followUpData);

    // Send notification
    const io = req.app.get('io');
    io.to(`user-${req.user._id}`).emit('follow-up-completed', {      conversationId,
      improvementDetected: improvement_level > 5,
      requiresAdjustment: followUp.follow_up_assessment?.treatment_effectiveness < 70,
      timestamp: new Date()
    });

    res.json({
      success: true,
      conversation_id: conversationId,
      follow_up_assessment: followUp,
      treatment_adjustments: followUp.treatment_recommendations,
      next_steps: {
        continue_current_treatment: followUp.follow_up_assessment?.treatment_effectiveness >= 70,
        schedule_doctor_visit: followUp.follow_up_assessment?.treatment_effectiveness < 50,
        medication_changes_needed: followUp.treatment_recommendations?.medications?.length > 0
      }
    });

  } catch (error) {
    logger.error('Follow-up consultation error:', error);
    res.status(500).json({ 
      message: 'Follow-up consultation failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Submit feedback on AI consultation
router.post('/feedback/:conversationId', [
  authenticateUser,
  body('helpfulness_rating').isInt({ min: 1, max: 5 }).withMessage('Helpfulness rating must be between 1 and 5'),
  body('accuracy_rating').isInt({ min: 1, max: 5 }).withMessage('Accuracy rating must be between 1 and 5'),
  body('followed_recommendations').isBoolean().withMessage('Followed recommendations must be true or false')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { conversationId } = req.params;
    const { 
      helpfulness_rating, 
      accuracy_rating, 
      followed_recommendations, 
      outcome_improvement,
      side_effects_experienced,
      would_recommend_ai,
      additional_comments 
    } = req.body;
    
    const updatedLog = await ConsultationLog.findOneAndUpdate(
      { 
        userId: req.user._id,
        conversationId: conversationId
      },
      {
        $set: {
          userFeedback: {
            helpfulness_rating,
            accuracy_rating,
            followed_recommendations,
            outcome_improvement,
            side_effects_experienced,
            would_recommend_ai,
            additional_comments,
            feedback_date: new Date()
          },
          'aiResponse.user_satisfaction_score': Math.round((helpfulness_rating + accuracy_rating) / 2)
        }
      },
      { new: true }
    );

    if (!updatedLog) {
      return res.status(404).json({ 
        message: 'Consultation record not found' 
      });
    }

    // If treatment was followed and effective, create a treatment outcome record
    if (followed_recommendations && outcome_improvement >= 7) {
      const treatmentOutcome = new TreatmentOutcome({
        userId: req.user._id,
        consultationLogId: updatedLog._id,
        effectivenessScore: outcome_improvement * 10, // Convert to 0-100 scale
        userFeedback: {
          symptoms_improved: outcome_improvement >= 7,
          side_effects_experienced: side_effects_experienced || false,
          would_recommend: would_recommend_ai,
          satisfaction_score: Math.round((helpfulness_rating + accuracy_rating) / 2)
        },
        status: outcome_improvement >= 8 ? 'completed' : 'ongoing'
      });

      await treatmentOutcome.save();
    }

    res.json({ 
      message: 'Feedback recorded successfully',
      feedback_id: updatedLog._id,
      will_improve_ai: 'Your feedback helps improve our AI recommendations'
    });

  } catch (error) {
    logger.error('Error recording feedback:', error);
    res.status(500).json({ 
      message: 'Failed to record feedback',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get consultation history
router.get('/consultations', authenticateUser, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    
    const query = { userId: req.user._id };
    if (status) {
      query['aiResponse.consultation_summary.urgency_level'] = status;
    }

    const consultations = await ConsultationLog.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('conversationId createdAt aiResponse.consultation_summary aiResponse.patient_education userFeedback')
      .lean();

    const totalConsultations = await ConsultationLog.countDocuments(query);

    res.json({
      consultations: consultations.map(consultation => ({
        id: consultation._id,
        conversation_id: consultation.conversationId,
        date: consultation.createdAt,
        primary_assessment: consultation.aiResponse?.consultation_summary?.primary_assessment,
        urgency_level: consultation.aiResponse?.consultation_summary?.urgency_level,
        confidence_level: consultation.aiResponse?.consultation_summary?.confidence_level,
        user_rating: consultation.userFeedback?.helpfulness_rating || null,
        summary: consultation.aiResponse?.patient_education?.condition_explanation
      })),
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(totalConsultations / limit),
        total_consultations: totalConsultations,
        has_next: page * limit < totalConsultations,
        has_prev: page > 1
      }
    });

  } catch (error) {
    logger.error('Error fetching consultation history:', error);
    res.status(500).json({ 
      message: 'Failed to fetch consultation history',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get specific consultation details
router.get('/consultation/:conversationId', authenticateUser, async (req, res) => {
  try {
    const { conversationId } = req.params;

    const consultation = await ConsultationLog.findOne({
      userId: req.user._id,
      conversationId
    }).lean();

    if (!consultation) {
      return res.status(404).json({ 
        message: 'Consultation not found' 
      });
    }

    res.json({
      consultation: {
        id: consultation._id,
        conversation_id: consultation.conversationId,
        date: consultation.createdAt,
        medical_context: consultation.medicalContext,
        ai_response: consultation.aiResponse,
        user_feedback: consultation.userFeedback,
        doctor_review: consultation.doctorReview
      }
    });

  } catch (error) {
    logger.error('Error fetching consultation details:', error);
    res.status(500).json({ 
      message: 'Failed to fetch consultation details',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Check drug interactions
router.post('/drug-interaction-check', [
  authenticateUser,
  body('medications').isArray({ min: 1 }).withMessage('At least one medication is required'),
  body('medications.*').notEmpty().withMessage('Medication names cannot be empty')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { medications } = req.body;
    const user = await User.findById(req.user._id);
    
    const allInteractions = [];
    const checkedPairs = new Set();

    // Check interactions between all medication pairs
    for (let i = 0; i < medications.length; i++) {
      for (let j = i + 1; j < medications.length; j++) {
        const med1 = medications[i];
        const med2 = medications[j];
        const pairKey = [med1, med2].sort().join('_');
        
        if (!checkedPairs.has(pairKey)) {
          const interactions = await geminiAI.checkDrugInteractions(med1, [{ name: med2 }]);
          if (interactions.length > 0) {
            allInteractions.push(...interactions.map(interaction => ({
              ...interaction,
              drug_pair: [med1, med2]
            })));
          }
          checkedPairs.add(pairKey);
        }
      }

      // Check against current medications
      if (user.currentMedications && user.currentMedications.length > 0) {
        const currentMedInteractions = await geminiAI.checkDrugInteractions(
          medications[i], 
          user.currentMedications
        );
        if (currentMedInteractions.length > 0) {
          allInteractions.push(...currentMedInteractions.map(interaction => ({
            ...interaction,
            involves_current_medication: true
          })));
        }
      }
    }

    // Categorize interactions by severity
    const interactionsBySeverity = {
      critical: allInteractions.filter(i => i.severity === 'contraindicated'),
      major: allInteractions.filter(i => i.severity === 'major'),
      moderate: allInteractions.filter(i => i.severity === 'moderate'),
      minor: allInteractions.filter(i => i.severity === 'minor')
    };

    const hasHighRiskInteractions = interactionsBySeverity.critical.length > 0 || 
                                   interactionsBySeverity.major.length > 0;

    res.json({
      total_interactions: allInteractions.length,
      has_interactions: allInteractions.length > 0,
      has_high_risk_interactions: hasHighRiskInteractions,
      interactions_by_severity: interactionsBySeverity,
      recommendations: {
        safe_to_take_together: !hasHighRiskInteractions,
        consult_doctor: hasHighRiskInteractions,
        monitor_closely: interactionsBySeverity.moderate.length > 0,
        general_advice: allInteractions.length > 0 
          ? "Always inform healthcare providers about all medications you're taking"
          : "No known interactions found, but always consult healthcare providers"
      },
      checked_medications: medications,
      disclaimer: "This interaction check is for informational purposes only. Always consult healthcare providers before starting new medications."
    });

  } catch (error) {
    logger.error('Drug interaction check error:', error);
    res.status(500).json({ 
      message: 'Drug interaction check failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get AI health insights based on user's health history
router.get('/health-insights', authenticateUser, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Get user's health records from the last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentHealthRecords = await HealthRecord.find({
      userId: req.user._id,
      createdAt: { $gte: thirtyDaysAgo }
    }).sort({ createdAt: -1 });

    if (recentHealthRecords.length === 0) {
      return res.json({
        message: "No recent health data available for insights",
        insights: [],
        recommendations: ["Start tracking your health data regularly to get personalized insights"]
      });
    }

    // Analyze trends
    const insights = {
      blood_pressure_trends: analyzeBPTrends(recentHealthRecords),
      health_score_trend: calculateHealthScoreTrend(recentHealthRecords),
      risk_factors: user.getRiskFactors ? user.getRiskFactors() : [],
      recommendations: []
    };

    // Generate personalized recommendations based on trends
    if (insights.blood_pressure_trends.trend === 'increasing') {
      insights.recommendations.push({
        type: 'lifestyle',
        priority: 'high',
        recommendation: 'Consider reducing sodium intake and increasing physical activity',
        reason: 'Blood pressure trend is increasing'
      });
    }

    if (insights.health_score_trend < 0) {
      insights.recommendations.push({
        type: 'monitoring',
        priority: 'medium',
        recommendation: 'Schedule a check-up with your healthcare provider',
        reason: 'Overall health metrics show declining trend'
      });
    }

    // Add medication adherence insights if applicable
    if (user.currentMedications && user.currentMedications.length > 0) {
      insights.medication_reminders = user.currentMedications.map(med => ({
        name: med.name,
        next_dose: calculateNextDose(med),
        adherence_tips: getMedicationTips(med)
      }));
    }

    res.json({
      insights,
      generated_date: new Date(),
      data_period: `Last ${recentHealthRecords.length} records from past 30 days`,
      next_update: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Next week
    });

  } catch (error) {
    logger.error('Error generating health insights:', error);
    res.status(500).json({ 
      message: 'Failed to generate health insights',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Emergency consultation endpoint
router.post('/emergency-consultation', [
  authenticateUser,
  body('emergency_symptoms').notEmpty().withMessage('Emergency symptoms are required'),
  body('location').optional().isObject().withMessage('Location must be an object')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { emergency_symptoms, current_condition, location } = req.body;
    
    // Get user's most recent health data
    const latestHealthRecord = await HealthRecord.findOne({
      userId: req.user._id
    }).sort({ createdAt: -1 });

    const user = await User.findById(req.user._id);

    // Create emergency consultation context
    const emergencyContext = {
      is_emergency: true,
      symptoms: emergency_symptoms,
      current_condition: current_condition,
      patient_location: location,
      timestamp: new Date()
    };

    const patientData = {
      age: Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
      gender: user.gender,
      medicalHistory: user.medicalHistory || [],
      currentMedications: user.currentMedications || [],
      allergies: user.allergies || [],
      emergencyContacts: user.emergencyContacts || []
    };

    // Get immediate AI assessment
    const emergencyAssessment = await geminiAI.consultWithAI(
      req.user._id,
      patientData,
      `EMERGENCY: ${emergency_symptoms}`,
      latestHealthRecord ? {
        bloodPressure: latestHealthRecord.bloodPressure,
        additionalMetrics: latestHealthRecord.additionalMetrics
      } : {},
      null // No conversation ID for emergency
    );

    // Send immediate notifications
    const io = req.app.get('io');
    io.emit('emergency-alert', {
      userId: req.user._id,
      symptoms: emergency_symptoms,
      assessment: emergencyAssessment.consultation_summary,
      timestamp: new Date()
    });

    // If location provided, find nearest emergency services
    let nearestEmergencyServices = [];
    if (location && location.latitude && location.longitude) {
      // This would integrate with emergency services API
      nearestEmergencyServices = await findNearestEmergencyServices(location);
    }

    res.json({
      emergency_assessment: emergencyAssessment,
      immediate_actions: {
        call_emergency: emergencyAssessment.consultation_summary?.urgency_level === 'critical',
        go_to_er: emergencyAssessment.requires_immediate_attention,
        call_doctor: emergencyAssessment.consultation_summary?.urgency_level === 'high'
      },
      emergency_contacts: {
        emergency_services: '911',
        poison_control: '1-800-222-1222',
        user_emergency_contacts: user.emergencyContacts?.filter(contact => contact.isPrimary)
      },
      nearest_emergency_services: nearestEmergencyServices,
      disclaimer: "FOR LIFE-THREATENING EMERGENCIES, CALL 911 IMMEDIATELY. This AI assessment does not replace emergency medical services."
    });

  } catch (error) {
    logger.error('Emergency consultation error:', error);
    res.status(500).json({ 
      message: 'Emergency consultation failed. CALL 911 FOR IMMEDIATE EMERGENCIES.',
      emergency_number: '911',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Helper functions
function analyzeBPTrends(records) {
  if (records.length < 2) return { trend: 'insufficient_data' };
  
  const bpReadings = records
    .filter(r => r.bloodPressure && r.bloodPressure.systolic)
    .map(r => ({
      systolic: r.bloodPressure.systolic,
      diastolic: r.bloodPressure.diastolic,
      date: r.createdAt
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  if (bpReadings.length < 2) return { trend: 'insufficient_data' };

  const firstReading = bpReadings[0];
  const lastReading = bpReadings[bpReadings.length - 1];
  
  const systolicChange = lastReading.systolic - firstReading.systolic;
  const diastolicChange = lastReading.diastolic - firstReading.diastolic;

  let trend = 'stable';
  if (systolicChange > 5 || diastolicChange > 3) trend = 'increasing';
  else if (systolicChange < -5 || diastolicChange < -3) trend = 'decreasing';

  return {
    trend,
    systolic_change: systolicChange,
    diastolic_change: diastolicChange,
    average_systolic: Math.round(bpReadings.reduce((sum, r) => sum + r.systolic, 0) / bpReadings.length),
    average_diastolic: Math.round(bpReadings.reduce((sum, r) => sum + r.diastolic, 0) / bpReadings.length)
  };
}

function calculateHealthScoreTrend(records) {
  // Simple health score calculation based on vital signs
  const scores = records.map(record => {
    let score = 100; // Start with perfect score
    
    if (record.bloodPressure) {
      const { systolic, diastolic } = record.bloodPressure;
      if (systolic > 140 || diastolic > 90) score -= 20;
      else if (systolic > 130 || diastolic > 80) score -= 10;
    }
    
    if (record.additionalMetrics?.heartRate) {
      const hr = record.additionalMetrics.heartRate;
      if (hr > 100 || hr < 60) score -= 15;
    }
    
    return score;
  });

  if (scores.length < 2) return 0;
  
  return scores[scores.length - 1] - scores[0]; // Positive = improving, Negative = declining
}

function calculateNextDose(medication) {
  // Basic next dose calculation - would need more sophisticated scheduling in production
  const now = new Date();
  const frequency = medication.frequency?.toLowerCase() || '';
  
  if (frequency.includes('daily') || frequency.includes('once')) {
    return new Date(now.getTime() + 24 * 60 * 60 * 1000);
  } else if (frequency.includes('twice') || frequency.includes('bid')) {
    return new Date(now.getTime() + 12 * 60 * 60 * 1000);
  } else if (frequency.includes('three') || frequency.includes('tid')) {
    return new Date(now.getTime() + 8 * 60 * 60 * 1000);
  }
  
  return new Date(now.getTime() + 24 * 60 * 60 * 1000); // Default to daily
}

function getMedicationTips(medication) {
  const tips = [
    'Set daily reminders on your phone',
    'Keep medications in a visible location',
    'Use a pill organizer for weekly planning'
  ];
  
  if (medication.name.toLowerCase().includes('blood pressure')) {
    tips.push('Take at the same time each day for best results');
    tips.push('Monitor blood pressure regularly');
  }
  
  return tips;
}

async function findNearestEmergencyServices(location) {
  // This would integrate with Google Maps API or similar service
  // For now, returning mock data
  return [
    {
      name: 'City General Hospital Emergency Room',
      address: '123 Main St, City, State 12345',
      distance: '2.3 miles',
      phone: '(555) 123-4567',
      type: 'hospital'
    },
    {
      name: 'QuickCare Urgent Care',
      address: '456 Oak Ave, City, State 12345',
      distance: '1.1 miles',
      phone: '(555) 987-6543',
      type: 'urgent_care'
    }
  ];
}

module.exports = router;
