/**
 * AI Doctor Controller
 * Healthcare AI Platform
 * 
 * Handles AI-powered medical consultations, symptom analysis,
 * treatment recommendations, and clinical decision support
 */

const { GeminiClient } = require('../config/gemini');
const User = require('../models/User');
const HealthRecord = require('../models/Healthrecord.');
const MedicalKnowledge = require('../models/Medicalknowledge.');
const Treatment = require('../models/Treatment');
const ConsultationLog = require('../models/consultationlog');
const { validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

// Initialize Gemini AI client
const geminiClient = new GeminiClient();

// Rate limiting for AI consultations
const aiConsultationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: (req) => {
    const userTier = req.user?.subscriptions?.planType || 'free';
    const limits = {
      free: 5,
      basic: 15,
      premium: 50,
      hospital: 200
    };
    return limits[userTier] || 5;
  },
  message: {
    success: false,
    message: 'AI consultation limit exceeded. Please upgrade your plan or try again later.',
    error: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * @desc    Perform AI-powered symptom analysis and consultation
 * @route   POST /api/ai-doctor/consultation
 * @access  Private
 */
const performConsultation = async (req, res) => {
  try {
    // Validate request
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid consultation data',
        errors: errors.array()
      });
    }

    const {
      symptoms,
      duration,
      severity,
      additionalInfo,
      vitalSigns,
      currentMedications,
      requestType = 'comprehensive',
      urgencyLevel = 'routine',
      includeImages
    } = req.body;

    const userId = req.user.id;
    const sessionId = `session_${userId}_${Date.now()}`;

    // Get user's medical context
    const user = await User.findById(userId)
      .select('personalInfo medicalHistory allergies currentMedications lifestyle')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get recent health records for context
    const recentRecords = await HealthRecord.find({
      userId,
      isActive: true,
      recordDate: {
        $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
      }
    })
    .sort({ recordDate: -1 })
    .limit(5)
    .lean();

    // Build patient context for AI
    const patientContext = {
      age: calculateAge(user.personalInfo.dateOfBirth),
      gender: user.personalInfo.gender,
      medicalHistory: user.medicalHistory?.map(h => h.condition) || [],
      allergies: user.allergies?.map(a => a.allergen) || [],
      currentMedications: user.currentMedications || [],
      lifestyle: {
        smoking: user.lifestyle?.smoking?.status,
        alcohol: user.lifestyle?.alcohol?.status,
        exercise: user.lifestyle?.exercise?.frequency
      },
      recentVitals: recentRecords[0]?.vitalSigns || null,
      recentSymptoms: recentRecords.flatMap(r => r.symptoms || []).slice(0, 10)
    };

    // Format symptoms for AI processing
    const formattedSymptoms = symptoms.map(symptom => {
      if (typeof symptom === 'string') {
        return { name: symptom, severity, duration };
      }
      return {
        name: symptom.name || symptom,
        severity: symptom.severity || severity,
        duration: symptom.duration || duration,
        location: symptom.location,
        onset: symptom.onset
      };
    });

    // Create AI prompt with medical context
    const aiPrompt = buildMedicalPrompt({
      symptoms: formattedSymptoms,
      vitalSigns,
      additionalInfo,
      patientContext,
      requestType,
      urgencyLevel
    });

    console.log('🤖 Processing AI consultation:', {
      userId,
      sessionId,
      symptoms: formattedSymptoms.length,
      requestType,
      urgencyLevel
    });

    // Get AI response from Gemini
    const startTime = Date.now();
    const aiResponse = await geminiClient.generateMedicalResponse(aiPrompt, {
      requestType: determineGeminiRequestType(requestType, urgencyLevel),
      userId,
      userTier: req.user?.subscriptions?.planType || 'free',
      includeVision: includeImages && includeImages.length > 0,
      patientContext,
      responseLength: requestType === 'quick' ? 'QUICK_RESPONSE' : 'COMPREHENSIVE_REPORT'
    });

    const responseTime = Date.now() - startTime;

    // Process and enhance AI response
    const processedResponse = await processAIResponse(aiResponse, {
      symptoms: formattedSymptoms,
      patientContext,
      vitalSigns,
      requestType
    });

    // Check for emergency indicators
    const emergencyAssessment = await assessEmergencyStatus(
      processedResponse,
      formattedSymptoms,
      vitalSigns,
      patientContext
    );

    // Get relevant medical knowledge
    const relevantKnowledge = await getRelevantMedicalKnowledge(
      processedResponse.possibleConditions || []
    );

    // Generate treatment recommendations if appropriate
    const treatmentRecommendations = await generateTreatmentRecommendations(
      processedResponse.possibleConditions || [],
      patientContext
    );

    // Find nearby hospitals if needed
    const nearbyHospitals = emergencyAssessment.requiresImmediateCare || 
                           processedResponse.riskLevel === 'high' ? 
                           await findNearbyHospitals(userId, processedResponse.specialty) : [];

    // Create comprehensive response
    const consultationResponse = {
      sessionId,
      timestamp: new Date(),
      responseTime,
      
      // AI Analysis
      aiAnalysis: {
        riskLevel: processedResponse.riskLevel,
        confidence: processedResponse.confidence,
        possibleConditions: processedResponse.possibleConditions,
        recommendations: processedResponse.recommendations,
        redFlags: processedResponse.redFlags || [],
        followUpRequired: processedResponse.followUpRequired,
        specialty: processedResponse.specialty
      },

      // Emergency Assessment
      emergencyStatus: emergencyAssessment,

      // Treatment Information
      treatments: treatmentRecommendations,

      // Medical Knowledge
      medicalInsights: relevantKnowledge,

      // Healthcare Access
      nearbyHospitals: nearbyHospitals.slice(0, 5), // Limit to top 5

      // Next Steps
      nextSteps: generateNextSteps(processedResponse, emergencyAssessment),

      // Educational Content
      patientEducation: generatePatientEducation(
        processedResponse.possibleConditions,
        formattedSymptoms
      ),

      // Disclaimers
      disclaimers: [
        'This AI consultation is for informational purposes only',
        'Not a substitute for professional medical advice',
        'Consult healthcare providers for medical decisions',
        'Seek immediate medical attention for emergencies'
      ]
    };

    // Log consultation
    await logConsultation({
      userId,
      sessionId,
      symptoms: formattedSymptoms,
      aiResponse: consultationResponse,
      requestType,
      urgencyLevel,
      responseTime,
      patientContext
    });

    // Create health record if significant findings
    if (processedResponse.riskLevel !== 'low' || emergencyAssessment.requiresImmediateCare) {
      await createHealthRecord(userId, {
        symptoms: formattedSymptoms,
        vitalSigns,
        aiAnalysis: consultationResponse.aiAnalysis,
        emergencyFlag: emergencyAssessment.requiresImmediateCare,
        consultationId: sessionId
      });
    }

    // Send response
    res.status(200).json({
      success: true,
      message: 'AI consultation completed successfully',
      data: consultationResponse,
      meta: {
        consultationType: requestType,
        processingTime: responseTime,
        aiModel: 'Gemini Pro Healthcare',
        version: '1.0'
      }
    });

  } catch (error) {
    console.error('AI Consultation Error:', error);

    // Log error consultation
    try {
      await logConsultation({
        userId: req.user?.id,
        sessionId: `error_${Date.now()}`,
        symptoms: req.body.symptoms || [],
        error: error.message,
        requestType: req.body.requestType || 'unknown',
        urgencyLevel: req.body.urgencyLevel || 'routine'
      });
    } catch (logError) {
      console.error('Failed to log error consultation:', logError);
    }

    res.status(500).json({
      success: false,
      message: 'AI consultation failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Get AI-powered differential diagnosis
 * @route   POST /api/ai-doctor/differential-diagnosis
 * @access  Private
 */
const getDifferentialDiagnosis = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid diagnosis request',
        errors: errors.array()
      });
    }

    const { symptoms, patientHistory, vitalSigns, labResults } = req.body;
    const userId = req.user.id;

    // Get patient context
    const user = await User.findById(userId).select('personalInfo medicalHistory').lean();
    const patientContext = buildPatientContext(user);

    // Build differential diagnosis prompt
    const prompt = buildDifferentialDiagnosisPrompt({
      symptoms,
      patientHistory,
      vitalSigns,
      labResults,
      patientContext
    });

    // Get AI analysis
    const aiResponse = await geminiClient.generateMedicalResponse(prompt, {
      requestType: 'diagnosis',
      userId,
      patientContext,
      responseLength: 'DETAILED_ANALYSIS'
    });

    // Process differential diagnosis
    const differentialDiagnosis = await processDifferentialDiagnosis(aiResponse);

    // Get supporting evidence from medical knowledge
    const supportingEvidence = await getSupportingEvidence(differentialDiagnosis.conditions);

    res.status(200).json({
      success: true,
      message: 'Differential diagnosis completed',
      data: {
        differentialDiagnosis,
        supportingEvidence,
        recommendedTests: differentialDiagnosis.recommendedTests,
        urgency: differentialDiagnosis.urgency,
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('Differential Diagnosis Error:', error);
    res.status(500).json({
      success: false,
      message: 'Differential diagnosis failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Get AI treatment recommendations
 * @route   POST /api/ai-doctor/treatment-recommendations
 * @access  Private
 */
const getTreatmentRecommendations = async (req, res) => {
  try {
    const { condition, severity, patientFactors, contraindications } = req.body;
    const userId = req.user.id;

    // Get user context
    const user = await User.findById(userId)
      .select('personalInfo medicalHistory allergies currentMedications')
      .lean();

    const patientContext = buildPatientContext(user);

    // Find relevant treatments
    const treatments = await Treatment.find({
      'conditions.condition': new RegExp(condition, 'i'),
      'conditions.severity': { $in: [severity, 'any'] },
      status: 'published',
      isActive: true
    }).sort({ 'aiRecommendation.confidence': -1 }).limit(10);

    // Filter treatments based on patient factors
    const suitableTreatments = await filterTreatmentsByPatient(treatments, patientContext);

    // Generate AI-powered treatment ranking
    const treatmentRanking = await rankTreatments(suitableTreatments, {
      condition,
      severity,
      patientContext,
      contraindications
    });

    // Get treatment details and alternatives
    const detailedRecommendations = await enhanceTreatmentRecommendations(
      treatmentRanking,
      patientContext
    );

    res.status(200).json({
      success: true,
      message: 'Treatment recommendations generated',
      data: {
        condition,
        severity,
        recommendations: detailedRecommendations,
        patientSpecificFactors: patientContext,
        disclaimers: [
          'Treatment recommendations are generated by AI',
          'Always consult with healthcare providers before starting treatment',
          'Individual patient factors may affect treatment suitability'
        ],
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('Treatment Recommendations Error:', error);
    res.status(500).json({
      success: false,
      message: 'Treatment recommendations failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Analyze drug interactions
 * @route   POST /api/ai-doctor/drug-interactions
 * @access  Private
 */
const analyzeDrugInteractions = async (req, res) => {
  try {
    const { medications, newMedication } = req.body;
    const userId = req.user.id;

    // Get user's current medications and allergies
    const user = await User.findById(userId)
      .select('currentMedications allergies medicalHistory')
      .lean();

    const allMedications = [
      ...(user.currentMedications || []),
      ...medications,
      ...(newMedication ? [newMedication] : [])
    ];

    // Get medical knowledge for drug interactions
    const medicalKnowledge = await MedicalKnowledge.findOne({
      isActive: true
    }).select('drugInteractions').lean();

    // Analyze interactions
    const interactions = await analyzeInteractions(
      allMedications,
      medicalKnowledge.drugInteractions
    );

    // Check for allergies
    const allergyWarnings = checkMedicationAllergies(
      allMedications,
      user.allergies || []
    );

    // Get AI-powered interaction analysis
    const aiAnalysis = await getAIInteractionAnalysis(
      allMedications,
      interactions,
      allergyWarnings,
      user.medicalHistory
    );

    res.status(200).json({
      success: true,
      message: 'Drug interaction analysis completed',
      data: {
        interactions,
        allergyWarnings,
        aiAnalysis,
        recommendations: aiAnalysis.recommendations,
        riskAssessment: aiAnalysis.riskAssessment,
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('Drug Interaction Analysis Error:', error);
    res.status(500).json({
      success: false,
      message: 'Drug interaction analysis failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Get personalized health insights
 * @route   GET /api/ai-doctor/health-insights/:userId
 * @access  Private
 */
const getHealthInsights = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.id;

    // Verify user access
    if (userId !== req.user.id && !req.user.isHealthcareProvider) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to health insights'
      });
    }

    // Get comprehensive user data
    const user = await User.findById(userId)
      .select('-authentication.password')
      .lean();

    // Get recent health records
    const healthRecords = await HealthRecord.find({
      userId,
      isActive: true,
      recordDate: {
        $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) // Last 90 days
      }
    }).sort({ recordDate: -1 }).lean();

    // Get consultation history
    const consultations = await ConsultationLog.find({
      userId,
      timestamp: {
        $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
      }
    }).sort({ timestamp: -1 }).limit(10).lean();

    // Generate AI-powered health insights
    const healthInsights = await generateHealthInsights({
      user,
      healthRecords,
      consultations
    });

    // Get personalized recommendations
    const personalizedRecommendations = await generatePersonalizedRecommendations(
      healthInsights,
      user
    );

    // Calculate health scores
    const healthScores = calculateHealthScores(user, healthRecords);

    // Get trending health patterns
    const healthTrends = analyzeHealthTrends(healthRecords);

    res.status(200).json({
      success: true,
      message: 'Health insights generated successfully',
      data: {
        healthScores,
        insights: healthInsights,
        recommendations: personalizedRecommendations,
        trends: healthTrends,
        riskFactors: healthInsights.riskFactors,
        preventiveCare: healthInsights.preventiveCare,
        lastAnalysis: new Date(),
        dataRange: '90 days'
      }
    });

  } catch (error) {
    console.error('Health Insights Error:', error);
    res.status(500).json({
      success: false,
      message: 'Health insights generation failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Get consultation history
 * @route   GET /api/ai-doctor/consultation-history
 * @access  Private
 */
const getConsultationHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, dateRange, consultationType } = req.query;

    // Build query
    const query = { userId };
    
    if (dateRange) {
      const [startDate, endDate] = dateRange.split(',');
      query.timestamp = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    if (consultationType) {
      query.consultationType = consultationType;
    }

    // Get consultations with pagination
    const consultations = await ConsultationLog.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .select('-aiResponse.reasoning -patientContext')
      .lean();

    const totalCount = await ConsultationLog.countDocuments(query);

    // Generate summary statistics
    const summaryStats = await generateConsultationStats(userId, query);

    res.status(200).json({
      success: true,
      message: 'Consultation history retrieved successfully',
      data: {
        consultations,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / parseInt(limit)),
          totalConsultations: totalCount,
          hasMore: parseInt(page) * parseInt(limit) < totalCount
        },
        summary: summaryStats
      }
    });

  } catch (error) {
    console.error('Consultation History Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve consultation history',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Emergency triage assessment
 * @route   POST /api/ai-doctor/emergency-triage
 * @access  Private
 */
const performEmergencyTriage = async (req, res) => {
  try {
    const { symptoms, vitalSigns, painLevel, consciousnessLevel, additionalInfo } = req.body;
    const userId = req.user.id;

    console.log('🚨 Emergency triage requested:', { userId, symptoms: symptoms?.length });

    // Get user context for emergency assessment
    const user = await User.findById(userId)
      .select('personalInfo medicalHistory allergies')
      .lean();

    const patientContext = buildPatientContext(user);

    // Perform immediate triage assessment
    const triageAssessment = await performTriageAssessment({
      symptoms,
      vitalSigns,
      painLevel,
      consciousnessLevel,
      additionalInfo,
      patientContext
    });

    // Get emergency protocols if critical
    const emergencyProtocols = triageAssessment.priority === 'critical' || 
                             triageAssessment.priority === 'urgent' ?
                             await getEmergencyProtocols(symptoms) : [];

    // Find nearest emergency facilities
    const emergencyFacilities = await findNearestEmergencyFacilities(userId);

    // Create immediate response
    const triageResponse = {
      priority: triageAssessment.priority,
      urgencyScore: triageAssessment.urgencyScore,
      immediateActions: triageAssessment.immediateActions,
      symptoms: triageAssessment.processedSymptoms,
      vitalSignsAssessment: triageAssessment.vitalSignsAssessment,
      riskFactors: triageAssessment.riskFactors,
      emergencyProtocols,
      nearestFacilities: emergencyFacilities.slice(0, 3),
      estimatedWaitTimes: await getEstimatedWaitTimes(emergencyFacilities.slice(0, 3)),
      transportationAdvice: triageAssessment.transportationAdvice,
      timestamp: new Date()
    };

    // Log emergency consultation
    await logConsultation({
      userId,
      sessionId: `emergency_${Date.now()}`,
      symptoms,
      aiResponse: triageResponse,
      requestType: 'emergency_triage',
      urgencyLevel: 'emergency',
      isEmergency: true
    });

    // Create emergency health record
    await createHealthRecord(userId, {
      recordType: 'emergency',
      symptoms,
      vitalSigns,
      emergencyFlag: true,
      aiAnalysis: {
        riskLevel: triageAssessment.priority === 'critical' ? 'critical' : 'high',
        urgencyScore: triageAssessment.urgencyScore
      }
    });

    res.status(200).json({
      success: true,
      message: 'Emergency triage assessment completed',
      data: triageResponse,
      emergency: triageAssessment.priority === 'critical',
      meta: {
        responseTime: Date.now() - Date.now(),
        triageLevel: triageAssessment.priority,
        requiresImmediateAction: triageAssessment.priority === 'critical'
      }
    });

  } catch (error) {
    console.error('Emergency Triage Error:', error);
    res.status(500).json({
      success: false,
      message: 'Emergency triage assessment failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
      emergency: true,
      fallbackAdvice: 'If this is a medical emergency, call 911 immediately'
    });
  }
};

// Helper Functions

/**
 * Build medical prompt for AI consultation
 */
function buildMedicalPrompt({ symptoms, vitalSigns, additionalInfo, patientContext, requestType, urgencyLevel }) {
  let prompt = `You are an AI medical assistant providing preliminary health guidance.

PATIENT CONTEXT:
- Age: ${patientContext.age} years
- Gender: ${patientContext.gender}
- Medical History: ${patientContext.medicalHistory.join(', ') || 'None reported'}
- Known Allergies: ${patientContext.allergies.join(', ') || 'None reported'}
- Current Medications: ${patientContext.currentMedications.join(', ') || 'None reported'}

PRESENTING SYMPTOMS:
${symptoms.map(s => `- ${s.name}: ${s.severity} severity, duration: ${s.duration}${s.location ? `, location: ${s.location}` : ''}`).join('\n')}

${vitalSigns ? `VITAL SIGNS:
${vitalSigns.bloodPressure ? `- Blood Pressure: ${vitalSigns.bloodPressure.systolic}/${vitalSigns.bloodPressure.diastolic} mmHg` : ''}
${vitalSigns.heartRate ? `- Heart Rate: ${vitalSigns.heartRate} bpm` : ''}
${vitalSigns.temperature ? `- Temperature: ${vitalSigns.temperature}°F` : ''}
${vitalSigns.oxygenSaturation ? `- Oxygen Saturation: ${vitalSigns.oxygenSaturation}%` : ''}
` : ''}

${additionalInfo ? `ADDITIONAL INFORMATION: ${additionalInfo}` : ''}

REQUEST TYPE: ${requestType}
URGENCY LEVEL: ${urgencyLevel}

Please provide:
1. Risk assessment (low, moderate, high, critical)
2. Most likely conditions with probability estimates
3. Red flag symptoms to watch for
4. Recommended next steps
5. When to seek immediate medical attention
6. Self-care recommendations if appropriate
7. Follow-up timeline

CRITICAL: Always prioritize patient safety. When in doubt, recommend immediate medical evaluation.`;

  return prompt;
}

/**
 * Process AI response and extract structured information
 */
async function processAIResponse(aiResponse, context) {
  try {
    // Extract structured information from AI response
    const response = {
      riskLevel: extractRiskLevel(aiResponse.content),
      confidence: aiResponse.confidence || 75,
      possibleConditions: extractConditions(aiResponse.content),
      recommendations: extractRecommendations(aiResponse.content),
      redFlags: extractRedFlags(aiResponse.content),
      followUpRequired: extractFollowUpRequirement(aiResponse.content),
      specialty: determineSpecialty(context.symptoms),
      selfCareAdvice: extractSelfCareAdvice(aiResponse.content),
      warningSigns: extractWarningSigns(aiResponse.content),
      timeFrame: extractTimeFrame(aiResponse.content)
    };

    return response;
  } catch (error) {
    console.error('Error processing AI response:', error);
    return {
      riskLevel: 'moderate',
      confidence: 50,
      possibleConditions: [],
      recommendations: ['Consult with a healthcare provider for proper evaluation'],
      redFlags: [],
      followUpRequired: true,
      specialty: 'general_medicine'
    };
  }
}

/**
 * Assess emergency status based on symptoms and AI response
 */
async function assessEmergencyStatus(aiResponse, symptoms, vitalSigns, patientContext) {
  const emergencyIndicators = {
    requiresImmediateCare: false,
    emergencyScore: 0,
    criticalSigns: [],
    recommendedAction: 'routine_care',
    timeframe: 'within_24_hours'
  };

  // Check for critical vital signs
  if (vitalSigns) {
    if (vitalSigns.bloodPressure?.systolic > 180 || vitalSigns.bloodPressure?.diastolic > 120) {
      emergencyIndicators.criticalSigns.push('Severe hypertension');
      emergencyIndicators.emergencyScore += 3;
    }
    
    if (vitalSigns.heartRate > 150 || vitalSigns.heartRate < 40) {
      emergencyIndicators.criticalSigns.push('Abnormal heart rate');
      emergencyIndicators.emergencyScore += 3;
    }
    
    if (vitalSigns.temperature > 103 || vitalSigns.temperature < 95) {
      emergencyIndicators.criticalSigns.push('Dangerous body temperature');
      emergencyIndicators.emergencyScore += 2;
    }
    
    if (vitalSigns.oxygenSaturation < 90) {
      emergencyIndicators.criticalSigns.push('Low oxygen saturation');
      emergencyIndicators.emergencyScore += 4;
    }
  }

  // Check for emergency symptoms
  const emergencySymptoms = [
    'chest pain', 'difficulty breathing', 'severe headache', 'loss of consciousness',
    'severe bleeding', 'stroke symptoms', 'severe allergic reaction'
  ];

  symptoms.forEach(symptom => {
    if (emergencySymptoms.some(es => symptom.name.toLowerCase().includes(es))) {
      emergencyIndicators.criticalSigns.push(symptom.name);
      emergencyIndicators.emergencyScore += symptom.severity === 'severe' ? 3 : 2;
    }
  });

  // Check AI-determined risk level
  if (aiResponse.riskLevel === 'critical') {
    emergencyIndicators.emergencyScore += 4;
  } else if (aiResponse.riskLevel === 'high') {
    emergencyIndicators.emergencyScore += 2;
  }

  // Determine final assessment
  if (emergencyIndicators.emergencyScore >= 6) {
    emergencyIndicators.requiresImmediateCare = true;
    emergencyIndicators.recommendedAction = 'call_911';
    emergencyIndicators.timeframe = 'immediately';
  } else if (emergencyIndicators.emergencyScore >= 3) {
    emergencyIndicators.recommendedAction = 'emergency_room';
    emergencyIndicators.timeframe = 'within_1_hour';
  } else if (emergencyIndicators.emergencyScore >= 1) {
    emergencyIndicators.recommendedAction = 'urgent_care';
    emergencyIndicators.timeframe = 'within_4_hours';
  }

  return emergencyIndicators;
}

/**
 * Generate treatment recommendations based on conditions and patient context
 */
async function generateTreatmentRecommendations(conditions, patientContext) {
  try {
    const recommendations = [];

    for (const condition of conditions.slice(0, 3)) { // Limit to top 3 conditions
      const treatments = await Treatment.find({
        'conditions.condition': new RegExp(condition.condition, 'i'),
        status: 'published',
        isActive: true
      }).limit(3).lean();

      const suitableTreatments = treatments.filter(treatment => 
        !hasContraindications(treatment, patientContext)
      );

      if (suitableTreatments.length > 0) {
        recommendations.push({
          condition: condition.condition,
          probability: condition.probability,
          treatments: suitableTreatments.map(t => ({
            name: t.name,
            type: t.type,
            description: t.description,
            evidenceLevel: t.evidenceBase?.qualityOfEvidence,
            successRate: t.outcomes?.efficacy?.responseRate
          }))
        });
      }
    }

    return recommendations;
  } catch (error) {
    console.error('Error generating treatment recommendations:', error);
    return [];
  }
}

/**
 * Find nearby hospitals based on user location and specialty needs
 */
async function findNearbyHospitals(userId, specialty) {
  try {
    const user = await User.findById(userId).select('contactInfo.addresses').lean();
    const primaryAddress = user?.contactInfo?.addresses?.find(a => a.isPrimary) || 
                          user?.contactInfo?.addresses?.[0];

    if (!primaryAddress?.coordinates) {
      return [];
    }

    const Hospital = require('../models/Hospital');
    
    let query = {
      isActive: true,
      accountStatus: 'active',
      'address.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [primaryAddress.coordinates.longitude, primaryAddress.coordinates.latitude]
          },
          $maxDistance: 50000 // 50km radius
        }
      }
    };

    // Add specialty filter if specified
    if (specialty && specialty !== 'general_medicine') {
      query['services.category'] = specialty;
    }

    const hospitals = await Hospital.find(query)
      .select('name type address contactInfo bedCapacity hasEmergency is24x7 rating services')
      .limit(10)
      .lean();

    return hospitals.map(hospital => ({
      id: hospital._id,
      name: hospital.name,
      type: hospital.type,
      address: hospital.address,
      phone: hospital.contactInfo.primaryPhone,
      hasEmergency: hospital.hasEmergency,
      is24x7: hospital.is24x7,
      availableBeds: hospital.bedCapacity?.available,
      rating: hospital.rating?.overall,
      distance: calculateDistance(
        primaryAddress.coordinates,
        hospital.address.coordinates
      )
    }));
  } catch (error) {
    console.error('Error finding nearby hospitals:', error);
    return [];
  }
}

/**
 * Log consultation for analytics and history
 */
async function logConsultation(consultationData) {
  try {
    const ConsultationLog = require('../models/consultationlog');
    
    const logEntry = new ConsultationLog({
      userId: consultationData.userId,
      sessionId: consultationData.sessionId,
      timestamp: new Date(),
      consultationType: consultationData.requestType,
      urgencyLevel: consultationData.urgencyLevel,
      symptoms: consultationData.symptoms,
      aiResponse: consultationData.aiResponse,
      responseTime: consultationData.responseTime,
      patientContext: consultationData.patientContext,
      isEmergency: consultationData.isEmergency || false,
      error: consultationData.error,
      ipAddress: consultationData.ipAddress,
      userAgent: consultationData.userAgent
    });

    await logEntry.save();
    console.log('✅ Consultation logged:', consultationData.sessionId);
  } catch (error) {
    console.error('Failed to log consultation:', error);
  }
}

/**
 * Create health record from consultation
 */
async function createHealthRecord(userId, data) {
  try {
    const healthRecord = new HealthRecord({
      userId,
      recordType: data.recordType || 'symptom_report',
      recordDate: new Date(),
      symptoms: data.symptoms,
      vitalSigns: data.vitalSigns,
      aiAnalysis: data.aiAnalysis,
      emergencyFlag: data.emergencyFlag || false,
      notes: `AI Consultation - Session: ${data.consultationId}`,
      isProcessed: false,
      dataSource: 'ai_generated',
      tags: ['ai_consultation', data.emergencyFlag ? 'emergency' : 'routine']
    });

    await healthRecord.save();
    console.log('✅ Health record created for consultation');
  } catch (error) {
    console.error('Failed to create health record:', error);
  }
}

// Utility functions for processing AI responses
function extractRiskLevel(content) {
  const riskPatterns = {
    critical: /critical|emergency|life.threatening|immediate/i,
    high: /high.risk|urgent|severe|serious/i,
    moderate: /moderate|caution|monitor/i,
    low: /low.risk|mild|routine/i
  };

  for (const [level, pattern] of Object.entries(riskPatterns)) {
    if (pattern.test(content)) return level;
  }
  return 'moderate';
}

function extractConditions(content) {
  // This is a simplified implementation
  // In production, you'd use more sophisticated NLP
  const conditions = [];
  const lines = content.split('\n');
  
  lines.forEach(line => {
    if (line.toLowerCase().includes('condition') || line.toLowerCase().includes('diagnosis')) {
      const match = line.match(/([A-Za-z\s]+)\s*(\d+%|\d+\.\d+)/);
      if (match) {
        conditions.push({
          condition: match[1].trim(),
          probability: parseFloat(match[2]) || 50
        });
      }
    }
  });

  return conditions;
}

function extractRecommendations(content) {
  const recommendations = [];
  const lines = content.split('\n');
  
  lines.forEach(line => {
    if (line.trim().startsWith('•') || line.trim().startsWith('-') || line.trim().match(/^\d+\./)) {
      const rec = line.replace(/^[•\-\d.]\s*/, '').trim();
      if (rec.length > 10) recommendations.push(rec);
    }
  });

  return recommendations;
}

function extractRedFlags(content) {
  const redFlags = [];
  const redFlagSection = content.match(/red flag[s]?:(.*?)(?:\n\n|\n[A-Z]|$)/is);
  
  if (redFlagSection) {
    const flags = redFlagSection[1].split(/[•\-\n]/).filter(f => f.trim().length > 0);
    redFlags.push(...flags.map(f => f.trim()));
  }

  return redFlags;
}

function extractFollowUpRequirement(content) {
  const followUpPatterns = /follow.?up|return|revisit|monitor/i;
  return followUpPatterns.test(content);
}

function determineSpecialty(symptoms) {
  const specialtyMap = {
    'chest pain': 'cardiology',
    'heart': 'cardiology',
    'cardiac': 'cardiology',
    'headache': 'neurology',
    'neurological': 'neurology',
    'seizure': 'neurology',
    'stroke': 'neurology',
    'skin': 'dermatology',
    'rash': 'dermatology',
    'eczema': 'dermatology',
    'breathing': 'pulmonology',
    'cough': 'pulmonology',
    'lung': 'pulmonology',
    'asthma': 'pulmonology',
    'stomach': 'gastroenterology',
    'abdominal': 'gastroenterology',
    'nausea': 'gastroenterology',
    'diarrhea': 'gastroenterology',
    'joint': 'orthopedics',
    'bone': 'orthopedics',
    'fracture': 'orthopedics',
    'muscle': 'orthopedics',
    'kidney': 'nephrology',
    'urinary': 'urology',
    'bladder': 'urology',
    'diabetes': 'endocrinology',
    'thyroid': 'endocrinology',
    'hormone': 'endocrinology',
    'depression': 'psychiatry',
    'anxiety': 'psychiatry',
    'mental': 'psychiatry',
    'eye': 'ophthalmology',
    'vision': 'ophthalmology',
    'ear': 'ent',
    'throat': 'ent',
    'nose': 'ent'
  };

  // Check each symptom against specialty mappings
  for (const symptom of symptoms) {
    const symptomText = symptom.name.toLowerCase();
    for (const [keyword, specialty] of Object.entries(specialtyMap)) {
      if (symptomText.includes(keyword)) {
        return specialty;
      }
    }
  }

  return 'general_medicine';
}

function extractSelfCareAdvice(content) {
  const advice = [];
  const selfCareSection = content.match(/self.care|home.care|self.treatment:(.*?)(?:\n\n|\n[A-Z]|$)/is);
  
  if (selfCareSection) {
    const items = selfCareSection[1].split(/[•\-\n]/).filter(item => item.trim().length > 5);
    advice.push(...items.map(item => item.trim()));
  }

  return advice;
}

function extractWarningSigns(content) {
  const warnings = [];
  const warningSection = content.match(/warning[s]?|watch.for|seek.help:(.*?)(?:\n\n|\n[A-Z]|$)/is);
  
  if (warningSection) {
    const items = warningSection[1].split(/[•\-\n]/).filter(item => item.trim().length > 5);
    warnings.push(...items.map(item => item.trim()));
  }

  return warnings;
}

function extractTimeFrame(content) {
  const timePatterns = {
    immediately: /immediately|right away|call 911/i,
    within_1_hour: /within.hour|1.hour/i,
    within_4_hours: /within.4.hours|4.hours/i,
    within_24_hours: /24.hours|today|same.day/i,
    within_week: /week|7.days/i
  };

  for (const [timeframe, pattern] of Object.entries(timePatterns)) {
    if (pattern.test(content)) return timeframe;
  }

  return 'within_24_hours';
}

/**
 * Build differential diagnosis prompt
 */
function buildDifferentialDiagnosisPrompt({ symptoms, patientHistory, vitalSigns, labResults, patientContext }) {
  return `You are an AI diagnostic assistant. Provide a systematic differential diagnosis.

PATIENT: ${patientContext.age}y ${patientContext.gender}

PRESENTING SYMPTOMS:
${symptoms.map(s => `- ${s}`).join('\n')}

HISTORY: ${patientHistory || 'Not provided'}

VITAL SIGNS: ${vitalSigns ? JSON.stringify(vitalSigns) : 'Not provided'}

LABORATORY RESULTS: ${labResults ? JSON.stringify(labResults) : 'Not provided'}

MEDICAL HISTORY: ${patientContext.medicalHistory.join(', ') || 'None'}

Please provide:
1. Top 5 differential diagnoses with probability
2. Key distinguishing features for each
3. Recommended diagnostic tests
4. Urgency level for each condition
5. Next steps for evaluation

Format as structured list with probabilities.`;
}

/**
 * Process differential diagnosis from AI response
 */
async function processDifferentialDiagnosis(aiResponse) {
  try {
    // Extract conditions and probabilities
    const conditions = extractConditionsWithProbabilities(aiResponse.content);
    
    // Extract recommended tests
    const recommendedTests = extractRecommendedTests(aiResponse.content);
    
    // Determine urgency
    const urgency = extractUrgencyLevel(aiResponse.content);
    
    // Extract distinguishing features
    const distinguishingFeatures = extractDistinguishingFeatures(aiResponse.content);

    return {
      conditions,
      recommendedTests,
      urgency,
      distinguishingFeatures,
      confidence: aiResponse.confidence,
      reasoning: aiResponse.content
    };
  } catch (error) {
    console.error('Error processing differential diagnosis:', error);
    return {
      conditions: [],
      recommendedTests: [],
      urgency: 'routine',
      distinguishingFeatures: {},
      confidence: 50
    };
  }
}

/**
 * Get supporting evidence from medical knowledge base
 */
async function getSupportingEvidence(conditions) {
  try {
    const medicalKnowledge = await MedicalKnowledge.findOne({
      isActive: true
    }).select('conditions differentialDiagnosis').lean();

    const supportingEvidence = {};

    conditions.forEach(condition => {
      // Find condition in medical knowledge
      const knowledgeCondition = medicalKnowledge.conditions.find(c => 
        c.name.toLowerCase().includes(condition.condition.toLowerCase())
      );

      if (knowledgeCondition) {
        supportingEvidence[condition.condition] = {
          description: knowledgeCondition.description,
          commonSymptoms: knowledgeCondition.commonSymptoms?.map(s => s.symptom) || [],
          riskFactors: knowledgeCondition.riskFactors?.map(r => r.factor) || [],
          diagnosticCriteria: knowledgeCondition.diagnosticCriteria || [],
          complications: knowledgeCondition.complications?.map(c => c.name) || []
        };
      }
    });

    return supportingEvidence;
  } catch (error) {
    console.error('Error getting supporting evidence:', error);
    return {};
  }
}

/**
 * Filter treatments based on patient factors
 */
async function filterTreatmentsByPatient(treatments, patientContext) {
  return treatments.filter(treatment => {
    // Check age appropriateness
    const ageGroup = patientContext.age < 18 ? 'pediatric' : 
                     patientContext.age >= 65 ? 'elderly' : 'adult';
    
    if (treatment.targetPopulation?.ageGroups && 
        !treatment.targetPopulation.ageGroups.includes(ageGroup) &&
        !treatment.targetPopulation.ageGroups.includes('all')) {
      return false;
    }

    // Check contraindications
    if (hasContraindications(treatment, patientContext)) {
      return false;
    }

    // Check drug allergies
    if (hasDrugAllergies(treatment, patientContext.allergies)) {
      return false;
    }

    return true;
  });
}

/**
 * Rank treatments using AI analysis
 */
async function rankTreatments(treatments, context) {
  try {
    const rankingPrompt = `Rank these treatments for ${context.condition} (${context.severity}) considering:
- Patient age: ${context.patientContext.age}
- Medical history: ${context.patientContext.medicalHistory.join(', ')}
- Current medications: ${context.patientContext.currentMedications.join(', ')}
- Contraindications: ${context.contraindications?.join(', ') || 'None'}

TREATMENTS:
${treatments.map((t, i) => `${i + 1}. ${t.name} - ${t.type} (Evidence: ${t.evidenceBase?.qualityOfEvidence})`).join('\n')}

Provide ranking with rationale for each treatment.`;

    const aiRanking = await geminiClient.generateMedicalResponse(rankingPrompt, {
      requestType: 'treatment',
      responseLength: 'DETAILED_ANALYSIS'
    });

    // Process AI ranking and combine with treatment data
    const rankedTreatments = processAIRanking(aiRanking, treatments);
    
    return rankedTreatments;
  } catch (error) {
    console.error('Error ranking treatments:', error);
    // Return treatments sorted by evidence level as fallback
    return treatments.sort((a, b) => {
      const evidenceOrder = { high: 4, moderate: 3, low: 2, very_low: 1 };
      return evidenceOrder[b.evidenceBase?.qualityOfEvidence] - evidenceOrder[a.evidenceBase?.qualityOfEvidence];
    });
  }
}

/**
 * Enhance treatment recommendations with detailed information
 */
async function enhanceTreatmentRecommendations(treatments, patientContext) {
  return treatments.map(treatment => ({
    id: treatment._id,
    name: treatment.name,
    type: treatment.type,
    category: treatment.category,
    description: treatment.description,
    
    // Patient-specific information
    suitability: calculateSuitability(treatment, patientContext),
    personalizedRisks: identifyPersonalizedRisks(treatment, patientContext),
    dosageAdjustments: getDosageAdjustments(treatment, patientContext),
    
    // Evidence and outcomes
    evidenceLevel: treatment.evidenceBase?.qualityOfEvidence,
    recommendationStrength: treatment.evidenceBase?.strengthOfRecommendation,
    successRate: treatment.outcomes?.efficacy?.responseRate,
    commonSideEffects: treatment.outcomes?.safety?.commonSideEffects?.slice(0, 5),
    
    // Practical information
    estimatedCost: treatment.cost?.estimatedTotalCost,
    treatmentDuration: estimateeTreatmentDuration(treatment),
    monitoringRequired: extractMonitoringRequirements(treatment),
    
    // Alternatives
    alternatives: treatment.alternatives?.slice(0, 3) || [],
    
    // AI insights
    aiRecommendation: {
      confidence: treatment.aiRecommendation?.confidence,
      reasoning: treatment.aiRecommendation?.reasoning,
      riskBenefitRatio: treatment.aiRecommendation?.riskBenefitRatio
    }
  }));
}

/**
 * Analyze drug interactions
 */
async function analyzeInteractions(medications, drugInteractionsDB) {
  const interactions = [];
  
  for (let i = 0; i < medications.length; i++) {
    for (let j = i + 1; j < medications.length; j++) {
      const drug1 = medications[i].toLowerCase();
      const drug2 = medications[j].toLowerCase();
      
      // Check for interaction in database
      const interaction = drugInteractionsDB.find(interaction => 
        (interaction.drug1.name === drug1 && interaction.drug2.name === drug2) ||
        (interaction.drug1.name === drug2 && interaction.drug2.name === drug1)
      );
      
      if (interaction) {
        interactions.push({
          drug1: medications[i],
          drug2: medications[j],
          severity: interaction.severity,
          mechanism: interaction.mechanism,
          clinicalEffect: interaction.clinicalEffect,
          management: interaction.management,
          alternatives: interaction.alternatives
        });
      }
    }
  }
  
  return interactions.sort((a, b) => {
    const severityOrder = { contraindicated: 4, major: 3, moderate: 2, minor: 1 };
    return severityOrder[b.severity] - severityOrder[a.severity];
  });
}

/**
 * Check medication allergies
 */
function checkMedicationAllergies(medications, allergies) {
  const warnings = [];
  
  allergies.forEach(allergy => {
    medications.forEach(medication => {
      if (medication.toLowerCase().includes(allergy.allergen.toLowerCase()) ||
          allergy.allergen.toLowerCase().includes(medication.toLowerCase())) {
        warnings.push({
          medication,
          allergen: allergy.allergen,
          severity: allergy.severity,
          reactions: allergy.reactions?.map(r => r.reaction) || [],
          recommendation: 'Avoid this medication - patient has known allergy'
        });
      }
    });
  });
  
  return warnings;
}

/**
 * Get AI-powered interaction analysis
 */
async function getAIInteractionAnalysis(medications, interactions, allergyWarnings, medicalHistory) {
  try {
    const analysisPrompt = `Analyze these drug interactions and provide clinical recommendations:

MEDICATIONS: ${medications.join(', ')}

INTERACTIONS FOUND:
${interactions.map(i => `${i.drug1} + ${i.drug2}: ${i.severity} (${i.clinicalEffect})`).join('\n')}

ALLERGY WARNINGS:
${allergyWarnings.map(w => `${w.medication}: Allergy to ${w.allergen} (${w.severity})`).join('\n')}

MEDICAL HISTORY: ${medicalHistory?.map(h => h.condition).join(', ') || 'None'}

Provide:
1. Overall risk assessment
2. Priority actions needed
3. Alternative medication suggestions
4. Monitoring recommendations
5. Patient education points`;

    const aiResponse = await geminiClient.generateMedicalResponse(analysisPrompt, {
      requestType: 'medication',
      responseLength: 'DETAILED_ANALYSIS'
    });

    return {
      riskAssessment: extractRiskAssessment(aiResponse.content),
      recommendations: extractRecommendations(aiResponse.content),
      alternatives: extractAlternatives(aiResponse.content),
      monitoring: extractMonitoring(aiResponse.content),
      patientEducation: extractPatientEducation(aiResponse.content),
      confidence: aiResponse.confidence
    };
  } catch (error) {
    console.error('Error in AI interaction analysis:', error);
    return {
      riskAssessment: 'Unable to assess - consult pharmacist',
      recommendations: ['Consult with pharmacist or healthcare provider'],
      alternatives: [],
      monitoring: [],
      patientEducation: [],
      confidence: 0
    };
  }
}

/**
 * Generate personalized health insights
 */
async function generateHealthInsights({ user, healthRecords, consultations }) {
  try {
    // Analyze health trends
    const healthTrends = analyzeHealthTrends(healthRecords);
    
    // Identify risk factors
    const riskFactors = identifyRiskFactors(user, healthRecords);
    
    // Generate preventive care recommendations
    const preventiveCare = generatePreventiveCareRecommendations(user);
    
    // Analyze consultation patterns
    const consultationPatterns = analyzeConsultationPatterns(consultations);
    
    // Generate AI insights
    const insightsPrompt = `Analyze this patient's health data and provide insights:

PATIENT: ${user.personalInfo.firstName} ${user.personalInfo.lastName}, ${calculateAge(user.personalInfo.dateOfBirth)}y ${user.personalInfo.gender}

HEALTH TRENDS: ${JSON.stringify(healthTrends)}
RISK FACTORS: ${JSON.stringify(riskFactors)}
CONSULTATION PATTERNS: ${JSON.stringify(consultationPatterns)}

Provide personalized health insights and recommendations.`;

    const aiInsights = await geminiClient.generateMedicalResponse(insightsPrompt, {
      requestType: 'lifestyle',
      responseLength: 'COMPREHENSIVE_REPORT'
    });

    return {
      healthTrends,
      riskFactors,
      preventiveCare,
      consultationPatterns,
      aiInsights: {
        summary: extractInsightsSummary(aiInsights.content),
        recommendations: extractRecommendations(aiInsights.content),
        priorityActions: extractPriorityActions(aiInsights.content),
        longTermGoals: extractLongTermGoals(aiInsights.content)
      },
      generatedAt: new Date()
    };
  } catch (error) {
    console.error('Error generating health insights:', error);
    return {
      healthTrends: {},
      riskFactors: [],
      preventiveCare: [],
      consultationPatterns: {},
      aiInsights: {
        summary: 'Unable to generate insights at this time',
        recommendations: ['Consult with healthcare provider for personalized advice'],
        priorityActions: [],
        longTermGoals: []
      },
      error: error.message
    };
  }
}

/**
 * Generate personalized recommendations
 */
async function generatePersonalizedRecommendations(insights, user) {
  const recommendations = {
    immediate: [],
    shortTerm: [],
    longTerm: [],
    lifestyle: [],
    screening: []
  };

  // Add risk-based recommendations
  insights.riskFactors.forEach(risk => {
    if (risk.priority === 'high') {
      recommendations.immediate.push({
        type: 'risk_management',
        title: `Address ${risk.factor}`,
        description: risk.recommendation,
        urgency: 'high'
      });
    }
  });

  // Add preventive care recommendations
  insights.preventiveCare.forEach(care => {
    recommendations.screening.push({
      type: 'preventive_screening',
      title: care.test,
      description: `Due for ${care.test}`,
      frequency: care.frequency,
      urgency: care.overdue ? 'medium' : 'low'
    });
  });

  // Add lifestyle recommendations
  const age = calculateAge(user.personalInfo.dateOfBirth);
  const lifestyle = user.lifestyle || {};

  if (lifestyle.exercise?.frequency === 'never' || lifestyle.exercise?.frequency === 'rarely') {
    recommendations.lifestyle.push({
      type: 'exercise',
      title: 'Increase Physical Activity',
      description: 'Regular exercise can improve cardiovascular health and overall wellbeing',
      targetGoal: '150 minutes moderate exercise per week',
      urgency: 'medium'
    });
  }

  if (lifestyle.smoking?.status === 'current') {
    recommendations.immediate.push({
      type: 'smoking_cessation',
      title: 'Smoking Cessation',
      description: 'Quitting smoking is one of the best things you can do for your health',
      resources: ['Quitline: 1-800-QUIT-NOW', 'Nicotine replacement therapy'],
      urgency: 'high'
    });
  }

  return recommendations;
}

/**
 * Calculate health scores
 */
function calculateHealthScores(user, healthRecords) {
  const scores = {
    overall: 0,
    cardiovascular: 0,
    metabolic: 0,
    mental: 0,
    lifestyle: 0
  };

  // Calculate lifestyle score
  const lifestyle = user.lifestyle || {};
  let lifestyleScore = 50; // baseline

  if (lifestyle.smoking?.status === 'never') lifestyleScore += 15;
  else if (lifestyle.smoking?.status === 'former') lifestyleScore += 10;
  else if (lifestyle.smoking?.status === 'current') lifestyleScore -= 20;

  if (lifestyle.exercise?.frequency === 'regularly' || lifestyle.exercise?.frequency === 'daily') {
    lifestyleScore += 20;
  } else if (lifestyle.exercise?.frequency === 'sometimes') {
    lifestyleScore += 10;
  }

  if (lifestyle.alcohol?.status === 'never' || lifestyle.alcohol?.status === 'occasional') {
    lifestyleScore += 10;
  } else if (lifestyle.alcohol?.status === 'heavy') {
    lifestyleScore -= 15;
  }

  scores.lifestyle = Math.max(0, Math.min(100, lifestyleScore));

  // Calculate cardiovascular score based on recent vitals
  const recentRecord = healthRecords[0];
  if (recentRecord?.vitalSigns) {
    let cvScore = 75; // baseline
    const vitals = recentRecord.vitalSigns;

    if (vitals.systolic && vitals.diastolic) {
      if (vitals.systolic < 120 && vitals.diastolic < 80) cvScore += 15;
      else if (vitals.systolic >= 140 || vitals.diastolic >= 90) cvScore -= 20;
      else if (vitals.systolic >= 130 || vitals.diastolic >= 80) cvScore -= 10;
    }

    if (vitals.heartRate) {
      if (vitals.heartRate >= 60 && vitals.heartRate <= 100) cvScore += 10;
      else cvScore -= 5;
    }

    scores.cardiovascular = Math.max(0, Math.min(100, cvScore));
  }

  // Calculate overall score
  scores.overall = Math.round(
    (scores.cardiovascular + scores.lifestyle + scores.metabolic + scores.mental) / 4
  );

  return scores;
}

/**
 * Analyze health trends from records
 */
function analyzeHealthTrends(healthRecords) {
  const trends = {
    bloodPressure: { trend: 'stable', data: [] },
    weight: { trend: 'stable', data: [] },
    symptoms: { frequency: 'normal', common: [] }
  };

  // Analyze blood pressure trends
  const bpReadings = healthRecords
    .filter(r => r.vitalSigns?.systolic && r.vitalSigns?.diastolic)
    .slice(0, 10)
    .map(r => ({
      date: r.recordDate,
      systolic: r.vitalSigns.systolic,
      diastolic: r.vitalSigns.diastolic
    }));

  if (bpReadings.length >= 3) {
    trends.bloodPressure.data = bpReadings;
    
    // Simple trend analysis
    const recentAvg = (bpReadings[0].systolic + bpReadings[1].systolic) / 2;
    const olderAvg = (bpReadings[bpReadings.length - 2].systolic + bpReadings[bpReadings.length - 1].systolic) / 2;
    
    if (recentAvg > olderAvg + 10) trends.bloodPressure.trend = 'increasing';
    else if (recentAvg < olderAvg - 10) trends.bloodPressure.trend = 'decreasing';
  }

  // Analyze symptom frequency
  const allSymptoms = healthRecords.flatMap(r => r.symptoms || []);
  const symptomCounts = {};
  
  allSymptoms.forEach(symptom => {
    symptomCounts[symptom.name] = (symptomCounts[symptom.name] || 0) + 1;
  });

  trends.symptoms.common = Object.entries(symptomCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([symptom, count]) => ({ symptom, count }));

  return trends;
}

// Helper utility functions
function calculateAge(dateOfBirth) {
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
}

function buildPatientContext(user) {
  if (!user) return {};
  
  return {
    age: calculateAge(user.personalInfo.dateOfBirth),
    gender: user.personalInfo.gender,
    medicalHistory: user.medicalHistory?.map(h => h.condition) || [],
    allergies: user.allergies?.map(a => a.allergen) || [],
    currentMedications: user.currentMedications || []
  };
}

function hasContraindications(treatment, patientContext) {
  if (!treatment.contraindications) return false;
  
  return treatment.contraindications.some(contra => 
    patientContext.medicalHistory.some(condition => 
      condition.toLowerCase().includes(contra.condition.toLowerCase())
    )
  );
}

function hasDrugAllergies(treatment, allergies) {
  if (!treatment.medications || !allergies.length) return false;
  
  return treatment.medications.some(medication =>
    allergies.some(allergy =>
      medication.name.generic.toLowerCase().includes(allergy.allergen.toLowerCase()) ||
      allergy.allergen.toLowerCase().includes(medication.name.generic.toLowerCase())
    )
  );
}

function calculateDistance(coord1, coord2) {
  const R = 6371; // Earth's radius in km
  const dLat = (coord2.latitude - coord1.latitude) * Math.PI / 180;
  const dLon = (coord2.longitude - coord1.longitude) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(coord1.latitude * Math.PI / 180) * Math.cos(coord2.latitude * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return (R * c).toFixed(1);
}

function determineGeminiRequestType(requestType, urgencyLevel) {
  if (urgencyLevel === 'emergency') return 'emergency';
  if (requestType === 'quick') return 'quick';
  if (requestType === 'comprehensive') return 'complex';
  return 'general';
}

// Export all controller functions
module.exports = {
  performConsultation: [aiConsultationLimiter, performConsultation],
  getDifferentialDiagnosis,
  getTreatmentRecommendations,
  analyzeDrugInteractions,
  getHealthInsights,
  getConsultationHistory,
  performEmergencyTriage
};
