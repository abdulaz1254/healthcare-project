const express = require('express');
const { body, validationResult, query } = require('express-validator');
const HealthRecord = require('../models/HealthRecord');
const User = require('../models/User');
const aiModel = require('../services/aiModelService');
const geminiAI = require('../services/geminiAIService');
const { authenticateUser } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Validation rules for health records
const healthRecordValidation = [
  body('bloodPressure.systolic')
    .isInt({ min: 70, max: 250 })
    .withMessage('Systolic pressure must be between 70 and 250 mmHg'),
  body('bloodPressure.diastolic')
    .isInt({ min: 40, max: 150 })
    .withMessage('Diastolic pressure must be between 40 and 150 mmHg'),
  body('additionalMetrics.heartRate')
    .optional()
    .isInt({ min: 30, max: 200 })
    .withMessage('Heart rate must be between 30 and 200 bpm'),
  body('additionalMetrics.weight')
    .optional()
    .isFloat({ min: 20, max: 300 })
    .withMessage('Weight must be between 20 and 300 kg'),
  body('additionalMetrics.bloodSugar')
    .optional()
    .isInt({ min: 30, max: 600 })
    .withMessage('Blood sugar must be between 30 and 600 mg/dL'),
  body('additionalMetrics.temperature')
    .optional()
    .isFloat({ min: 95, max: 110 })
    .withMessage('Temperature must be between 95 and 110 °F'),
  body('symptoms')
    .optional()
    .isArray()
    .withMessage('Symptoms must be an array'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters')
];

// Add health record with AI analysis
router.post('/record', [authenticateUser, ...healthRecordValidation], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { bloodPressure, additionalMetrics, symptoms, notes, mood, activityLevel } = req.body;
    
    // Get user data for personalized analysis
    const user = await User.findById(req.user._id);
    const userAge = Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));

    // Prepare health data for AI analysis
    const healthDataForAI = {
      bloodPressure,
      additionalMetrics: additionalMetrics || {},
      symptoms: symptoms || [],
      patientProfile: {
        age: userAge,
        gender: user.gender,
        medicalHistory: user.medicalHistory || [],
        currentMedications: user.currentMedications || [],
        allergies: user.allergies || []
      }
    };

    // Get AI analysis
    const aiAnalysis = await analyzeHealthData(healthDataForAI);

    // Create health record
    const healthRecord = new HealthRecord({
      userId: req.user._id,
      bloodPressure,
      additionalMetrics,
      symptoms: symptoms || [],
      notes,
      mood,
      activityLevel,
      aiAnalysis
    });

    await healthRecord.save();

    // Check for critical alerts
    const criticalAlerts = await checkCriticalValues(bloodPressure, additionalMetrics, userAge);
    
    // Send real-time notifications if needed
    if (criticalAlerts.length > 0) {
      const io = req.app.get('io');
      io.to(`user-${req.user._id}`).emit('health-alert', {
        type: 'critical_values',
        alerts: criticalAlerts,
        recordId: healthRecord._id,
        timestamp: new Date()
      });
    }

    // Get personalized recommendations
    const recommendations = await generatePersonalizedRecommendations(
      healthRecord, 
      user, 
      aiAnalysis
    );

    res.status(201).json({
      message: 'Health record saved successfully',
      record: {
        id: healthRecord._id,
        date: healthRecord.date,
        bloodPressure: healthRecord.bloodPressure,
        additionalMetrics: healthRecord.additionalMetrics,
        symptoms: healthRecord.symptoms
      },
      ai_analysis: aiAnalysis,
      critical_alerts: criticalAlerts,
      recommendations: recommendations,
      health_score: calculateHealthScore(healthRecord, userAge),
      next_steps: aiAnalysis.doctorConsultationRecommended ? 
        ['Schedule doctor consultation', 'Continue monitoring'] : 
        ['Continue regular monitoring', 'Maintain healthy lifestyle']
    });

  } catch (error) {
    logger.error('Error saving health record:', error);
    res.status(500).json({ 
      message: 'Failed to save health record',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get health records with analytics
router.get('/records', [
  authenticateUser,
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('startDate').optional().isISO8601().withMessage('Start date must be valid ISO date'),
  query('endDate').optional().isISO8601().withMessage('End date must be valid ISO date'),
  query('includeAnalytics').optional().isBoolean().withMessage('Include analytics must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { 
      page = 1, 
      limit = 20, 
      startDate, 
      endDate, 
      includeAnalytics = true 
    } = req.query;

    // Build query
    const query = { userId: req.user._id };
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Get records with pagination
    const records = await HealthRecord.find(query)
      .sort({ date: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const totalRecords = await HealthRecord.countDocuments(query);

    let analytics = null;
    if (includeAnalytics && records.length > 0) {
      analytics = await generateHealthAnalytics(records, req.user._id);
    }

    res.json({
      records: records.map(record => ({
        id: record._id,
        date: record.date,
        bloodPressure: record.bloodPressure,
        additionalMetrics: record.additionalMetrics,
        symptoms: record.symptoms,
        aiAnalysis: {
          riskLevel: record.aiAnalysis?.riskLevel,
          recommendations: record.aiAnalysis?.recommendations,
          healthScore: record.aiAnalysis?.healthScore
        },
        notes: record.notes
      })),
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(totalRecords / limit),
        total_records: totalRecords,
        has_next: page * limit < totalRecords,
        has_prev: page > 1
      },
      analytics
    });

  } catch (error) {
    logger.error('Error fetching health records:', error);
    res.status(500).json({ 
      message: 'Failed to fetch health records',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get health analytics and trends
router.get('/analytics', authenticateUser, async (req, res) => {
  try {
    const { period = '30d', metric = 'all' } = req.query;
    
    // Calculate date range
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const records = await HealthRecord.find({
      userId: req.user._id,
      date: { $gte: startDate }
    }).sort({ date: 1 }).lean();

    if (records.length === 0) {
      return res.json({
        message: 'No health data available for the selected period',
        analytics: null,
        recommendations: ['Start tracking your health data regularly']
      });
    }

    const analytics = {
      period_summary: {
        total_records: records.length,
        period: `${days} days`,
        start_date: startDate,
        end_date: new Date()
      },
      blood_pressure: analyzeBPTrends(records),
      heart_rate: analyzeHeartRateTrends(records),
      weight: analyzeWeightTrends(records),
      health_score: analyzeHealthScoreTrends(records),
      risk_assessment: await calculateOverallRiskAssessment(records, req.user._id),
      trends: identifyHealthTrends(records),
      recommendations: await generateAnalyticsBasedRecommendations(records, req.user._id)
    };

    res.json({
      analytics,
      generated_at: new Date(),
      next_update: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

  } catch (error) {
    logger.error('Error generating health analytics:', error);
    res.status(500).json({ 
      message: 'Failed to generate health analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get health predictions using AI model
router.get('/predictions', authenticateUser, async (req, res) => {
  try {
    const { prediction_type = 'risk_assessment', timeline = '30d' } = req.query;

    // Get recent health records
    const recentRecords = await HealthRecord.find({
      userId: req.user._id
    }).sort({ date: -1 }).limit(30).lean();

    if (recentRecords.length < 5) {
      return res.json({
        message: 'Insufficient data for predictions. Please track your health for at least 5 days.',
        required_records: 5,
        current_records: recentRecords.length
      });
    }

    const user = await User.findById(req.user._id);
    
    // Prepare data for AI prediction model
    const predictionData = {
      healthRecords: recentRecords,
      patientProfile: {
        age: Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
        gender: user.gender,
        medicalHistory: user.medicalHistory || [],
        currentMedications: user.currentMedications || []
      }
    };

    // Get AI predictions
    const predictions = await aiModel.generateHealthPredictions(predictionData, prediction_type, timeline);

    res.json({
      predictions,
      prediction_type,
      timeline,
      confidence_level: predictions.confidence || 'medium',
      based_on_records: recentRecords.length,
      generated_at: new Date(),
      disclaimer: 'Predictions are based on historical data and AI analysis. Always consult healthcare providers for medical decisions.'
    });

  } catch (error) {
    logger.error('Error generating health predictions:', error);
    res.status(500).json({ 
      message: 'Failed to generate health predictions',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Export health data
router.get('/export', [
  authenticateUser,
  query('format').isIn(['json', 'csv']).withMessage('Format must be json or csv'),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { format, startDate, endDate } = req.query;
    
    const query = { userId: req.user._id };
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const records = await HealthRecord.find(query)
      .sort({ date: -1 })
      .lean();

    const user = await User.findById(req.user._id).select('firstName lastName email');

    if (format === 'csv') {
      const csv = generateCSVData(records, user);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=health-data-${Date.now()}.csv`);
      res.send(csv);
    } else {
      const exportData = {
        user_info: {
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          export_date: new Date(),
          record_count: records.length
        },
        health_records: records.map(record => ({
          date: record.date,
          blood_pressure: record.bloodPressure,
          additional_metrics: record.additionalMetrics,
          symptoms: record.symptoms,
          notes: record.notes,
          ai_analysis: record.aiAnalysis
        })),
        export_metadata: {
          format: 'json',
          version: '1.0',
          generated_by: 'Healthcare AI Platform'
        }
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=health-data-${Date.now()}.json`);
      res.json(exportData);
    }

  } catch (error) {
    logger.error('Error exporting health data:', error);
    res.status(500).json({ 
      message: 'Failed to export health data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Bulk import health data
router.post('/import', authenticateUser, async (req, res) => {
  try {
    const { health_records } = req.body;

    if (!Array.isArray(health_records) || health_records.length === 0) {
      return res.status(400).json({
        message: 'Health records must be a non-empty array'
      });
    }

    if (health_records.length > 100) {
      return res.status(400).json({
        message: 'Cannot import more than 100 records at once'
      });
    }

    const importResults = {
      total_records: health_records.length,
      successful_imports: 0,
      failed_imports: 0,
      errors: []
    };

    const validRecords = [];

    // Validate each record
    for (let i = 0; i < health_records.length; i++) {
      const record = health_records[i];
      
      try {
        // Basic validation
        if (!record.bloodPressure || !record.bloodPressure.systolic || !record.bloodPressure.diastolic) {
          throw new Error('Blood pressure data is required');
        }

                if (record.bloodPressure.systolic < 70 || record.bloodPressure.systolic > 250) {
          throw new Error('Systolic pressure must be between 70 and 250 mmHg');
        }

        if (record.bloodPressure.diastolic < 40 || record.bloodPressure.diastolic > 150) {
          throw new Error('Diastolic pressure must be between 40 and 150 mmHg');
        }

        // Validate date
        const recordDate = record.date ? new Date(record.date) : new Date();
        if (recordDate > new Date()) {
          throw new Error('Record date cannot be in the future');
        }

        validRecords.push({
          userId: req.user._id,
          date: recordDate,
          bloodPressure: record.bloodPressure,
          additionalMetrics: record.additionalMetrics || {},
          symptoms: record.symptoms || [],
          notes: record.notes || '',
          aiAnalysis: await analyzeHealthData({
            bloodPressure: record.bloodPressure,
            additionalMetrics: record.additionalMetrics || {},
            symptoms: record.symptoms || []
          })
        });

        importResults.successful_imports++;

      } catch (error) {
        importResults.failed_imports++;
        importResults.errors.push({
          record_index: i,
          error: error.message
        });
      }
    }

    // Insert valid records
    if (validRecords.length > 0) {
      await HealthRecord.insertMany(validRecords);
    }

    res.json({
      message: `Import completed. ${importResults.successful_imports} records imported successfully.`,
      import_results: importResults
    });

  } catch (error) {
    logger.error('Error importing health data:', error);
    res.status(500).json({ 
      message: 'Failed to import health data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get health alerts and notifications
router.get('/alerts', authenticateUser, async (req, res) => {
  try {
    const { status = 'active', limit = 20 } = req.query;

    // Get recent health records to check for alerts
    const recentRecords = await HealthRecord.find({
      userId: req.user._id,
      date: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
    }).sort({ date: -1 });

    const user = await User.findById(req.user._id);
    const userAge = Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));

    const alerts = [];

    // Check each record for alerts
    for (const record of recentRecords) {
      const recordAlerts = await checkCriticalValues(record.bloodPressure, record.additionalMetrics, userAge);
      
      recordAlerts.forEach(alert => {
        alerts.push({
          id: `${record._id}_${alert.type}`,
          type: alert.type,
          severity: alert.severity,
          message: alert.message,
          action_required: alert.action,
          record_id: record._id,
          record_date: record.date,
          status: 'active',
          created_at: record.date
        });
      });

      // Check for medication interaction alerts
      if (record.aiAnalysis?.medicationInteractions?.length > 0) {
        record.aiAnalysis.medicationInteractions.forEach(interaction => {
          alerts.push({
            id: `${record._id}_drug_interaction`,
            type: 'drug_interaction',
            severity: interaction.severity,
            message: `Potential drug interaction: ${interaction.description}`,
            action_required: interaction.recommendation,
            record_id: record._id,
            record_date: record.date,
            status: 'active',
            created_at: record.date
          });
        });
      }
    }

    // Sort alerts by severity and date
    alerts.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, moderate: 2, low: 1 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[b.severity] - severityOrder[a.severity];
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });

    res.json({
      alerts: alerts.slice(0, limit),
      total_alerts: alerts.length,
      critical_count: alerts.filter(a => a.severity === 'critical').length,
      high_count: alerts.filter(a => a.severity === 'high').length,
      summary: {
        has_critical_alerts: alerts.some(a => a.severity === 'critical'),
        most_recent_alert: alerts.length > 0 ? alerts[0].created_at : null,
        requires_immediate_attention: alerts.some(a => a.severity === 'critical' || a.action_required.includes('immediate'))
      }
    });

  } catch (error) {
    logger.error('Error fetching health alerts:', error);
    res.status(500).json({ 
      message: 'Failed to fetch health alerts',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update health record
router.put('/record/:recordId', [
  authenticateUser,
  ...healthRecordValidation
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { recordId } = req.params;
    const { bloodPressure, additionalMetrics, symptoms, notes, mood, activityLevel } = req.body;

    const healthRecord = await HealthRecord.findOne({
      _id: recordId,
      userId: req.user._id
    });

    if (!healthRecord) {
      return res.status(404).json({
        message: 'Health record not found'
      });
    }

    // Update fields
    healthRecord.bloodPressure = bloodPressure;
    healthRecord.additionalMetrics = additionalMetrics || {};
    healthRecord.symptoms = symptoms || [];
    healthRecord.notes = notes || '';
    healthRecord.mood = mood;
    healthRecord.activityLevel = activityLevel;

    // Re-run AI analysis with updated data
    const user = await User.findById(req.user._id);
    const healthDataForAI = {
      bloodPressure,
      additionalMetrics: additionalMetrics || {},
      symptoms: symptoms || [],
      patientProfile: {
        age: Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
        gender: user.gender,
        medicalHistory: user.medicalHistory || [],
        currentMedications: user.currentMedications || []
      }
    };

    healthRecord.aiAnalysis = await analyzeHealthData(healthDataForAI);
    await healthRecord.save();

    res.json({
      message: 'Health record updated successfully',
      record: {
        id: healthRecord._id,
        date: healthRecord.date,
        bloodPressure: healthRecord.bloodPressure,
        additionalMetrics: healthRecord.additionalMetrics,
        symptoms: healthRecord.symptoms,
        aiAnalysis: healthRecord.aiAnalysis
      }
    });

  } catch (error) {
    logger.error('Error updating health record:', error);
    res.status(500).json({ 
      message: 'Failed to update health record',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Delete health record
router.delete('/record/:recordId', authenticateUser, async (req, res) => {
  try {
    const { recordId } = req.params;

    const healthRecord = await HealthRecord.findOneAndDelete({
      _id: recordId,
      userId: req.user._id
    });

    if (!healthRecord) {
      return res.status(404).json({
        message: 'Health record not found'
      });
    }

    res.json({
      message: 'Health record deleted successfully',
      deleted_record_id: recordId,
      deleted_date: healthRecord.date
    });

  } catch (error) {
    logger.error('Error deleting health record:', error);
    res.status(500).json({ 
      message: 'Failed to delete health record',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Helper functions
async function analyzeHealthData(healthData) {
  try {
    const { bloodPressure, additionalMetrics, symptoms, patientProfile } = healthData;
    let riskLevel = 'low';
    let recommendations = [];
    let healthScore = 100;
    let doctorConsultationRecommended = false;
    let alertGenerated = false;

    // Blood pressure analysis
    const { systolic, diastolic } = bloodPressure;
    
    if (systolic >= 180 || diastolic >= 110) {
      riskLevel = 'critical';
      recommendations.push('Seek immediate medical attention - possible hypertensive crisis');
      healthScore -= 40;
      doctorConsultationRecommended = true;
      alertGenerated = true;
    } else if (systolic >= 140 || diastolic >= 90) {
      riskLevel = 'high';
      recommendations.push('High blood pressure detected. Consult with healthcare provider');
      recommendations.push('Consider lifestyle modifications: reduce sodium, increase exercise');
      healthScore -= 25;
      doctorConsultationRecommended = true;
    } else if (systolic >= 130 || diastolic >= 80) {
      riskLevel = 'moderate';
      recommendations.push('Elevated blood pressure. Monitor regularly and maintain healthy lifestyle');
      recommendations.push('Limit sodium intake and maintain regular physical activity');
      healthScore -= 15;
    } else if (systolic < 90 || diastolic < 60) {
      riskLevel = 'moderate';
      recommendations.push('Low blood pressure detected. Stay hydrated and rise slowly from sitting/lying');
      healthScore -= 10;
    }

    // Heart rate analysis
    if (additionalMetrics.heartRate) {
      const hr = additionalMetrics.heartRate;
      if (hr > 100) {
        recommendations.push('Elevated heart rate. Consider rest and stress management');
        if (hr > 150) {
          riskLevel = Math.max(riskLevel === 'critical' ? 4 : riskLevel === 'high' ? 3 : riskLevel === 'moderate' ? 2 : 1, 3) === 4 ? 'critical' : 'high';
          doctorConsultationRecommended = true;
        }
        healthScore -= 10;
      } else if (hr < 60 && patientProfile?.age > 65) {
        recommendations.push('Low heart rate detected. Monitor for symptoms of dizziness or fatigue');
        healthScore -= 5;
      }
    }

    // Blood sugar analysis
    if (additionalMetrics.bloodSugar) {
      const bs = additionalMetrics.bloodSugar;
      if (bs > 200) {
        riskLevel = Math.max(riskLevel === 'critical' ? 4 : riskLevel === 'high' ? 3 : riskLevel === 'moderate' ? 2 : 1, 3) === 4 ? 'critical' : 'high';
        recommendations.push('High blood sugar detected. Consult healthcare provider immediately');
        doctorConsultationRecommended = true;
        healthScore -= 20;
      } else if (bs < 70) {
        riskLevel = 'high';
        recommendations.push('Low blood sugar detected. Consume fast-acting carbohydrates');
        doctorConsultationRecommended = true;
        healthScore -= 15;
      } else if (bs > 140) {
        recommendations.push('Elevated blood sugar. Monitor diet and consider diabetes screening');
        healthScore -= 10;
      }
    }

    // Weight analysis
    if (additionalMetrics.weight && patientProfile) {
      // This would need height data for BMI calculation
      // For now, just basic weight change tracking
      recommendations.push('Track weight changes regularly for overall health monitoring');
    }

    // Symptom analysis
    if (symptoms && symptoms.length > 0) {
      const criticalSymptoms = ['chest pain', 'difficulty breathing', 'severe headache', 'confusion'];
      const hasCriticalSymptoms = symptoms.some(symptom => 
        criticalSymptoms.some(critical => symptom.toLowerCase().includes(critical))
      );
      
      if (hasCriticalSymptoms) {
        riskLevel = 'critical';
        recommendations.unshift('Critical symptoms detected. Seek emergency medical care immediately');
        doctorConsultationRecommended = true;
        alertGenerated = true;
        healthScore -= 50;
      } else if (symptoms.length > 3) {
        riskLevel = Math.max(riskLevel === 'critical' ? 4 : riskLevel === 'high' ? 3 : riskLevel === 'moderate' ? 2 : 1, 2) === 4 ? 'critical' : riskLevel === 3 ? 'high' : 'moderate';
        recommendations.push('Multiple symptoms present. Consider healthcare consultation');
        healthScore -= 15;
      }
    }

    // Age-based adjustments
    if (patientProfile?.age > 65) {
      recommendations.push('Regular health monitoring recommended for seniors');
      if (riskLevel === 'moderate') {
        doctorConsultationRecommended = true;
      }
    }

    // Medical history considerations
    if (patientProfile?.medicalHistory?.length > 0) {
      const highRiskConditions = ['diabetes', 'heart disease', 'stroke', 'kidney disease'];
      const hasHighRiskCondition = patientProfile.medicalHistory.some(condition => 
        highRiskConditions.some(risk => condition.condition.toLowerCase().includes(risk))
      );
      
      if (hasHighRiskCondition && riskLevel !== 'low') {
        doctorConsultationRecommended = true;
        recommendations.push('Given your medical history, closer monitoring is recommended');
      }
    }

    return {
      riskLevel,
      recommendations: recommendations.slice(0, 5), // Limit to top 5 recommendations
      alertGenerated,
      doctorConsultationRecommended,
      healthScore: Math.max(healthScore, 0),
      analysisDate: new Date(),
      confidence: calculateAnalysisConfidence(healthData),
      nextReviewDate: calculateNextReviewDate(riskLevel)
    };

  } catch (error) {
    logger.error('Error in health data analysis:', error);
    return {
      riskLevel: 'unknown',
      recommendations: ['Unable to complete analysis. Please consult healthcare provider'],
      alertGenerated: false,
      doctorConsultationRecommended: true,
      healthScore: 50,
      analysisDate: new Date(),
      confidence: 0,
      error: 'Analysis failed'
    };
  }
}

async function checkCriticalValues(bloodPressure, additionalMetrics = {}, userAge) {
  const alerts = [];

  // Critical blood pressure values
  if (bloodPressure) {
    const { systolic, diastolic } = bloodPressure;
    
    if (systolic >= 180 || diastolic >= 110) {
      alerts.push({
        type: 'hypertensive_crisis',
        severity: 'critical',
        message: 'Blood pressure indicates possible hypertensive crisis',
        action: 'Seek emergency medical care immediately',
        values: { systolic, diastolic }
      });
    } else if (systolic < 90 && diastolic < 60) {
      alerts.push({
        type: 'severe_hypotension',
        severity: 'high',
        message: 'Very low blood pressure detected',
        action: 'Stay hydrated, avoid sudden movements, consider medical consultation',
        values: { systolic, diastolic }
      });
    }
  }

  // Critical heart rate values
  if (additionalMetrics.heartRate) {
    const hr = additionalMetrics.heartRate;
    
    if (hr > 150) {
      alerts.push({
        type: 'severe_tachycardia',
        severity: 'high',
        message: 'Very high heart rate detected',
        action: 'Rest immediately and seek medical attention if persistent',
        values: { heartRate: hr }
      });
    } else if (hr < 40) {
      alerts.push({
        type: 'severe_bradycardia',
        severity: 'high',
        message: 'Very low heart rate detected',
        action: 'Monitor for dizziness or fainting, seek medical attention',
        values: { heartRate: hr }
      });
    }
  }

  // Critical blood sugar values
  if (additionalMetrics.bloodSugar) {
    const bs = additionalMetrics.bloodSugar;
    
    if (bs > 400) {
      alerts.push({
        type: 'diabetic_ketoacidosis_risk',
        severity: 'critical',
        message: 'Extremely high blood sugar - risk of diabetic emergency',
        action: 'Seek emergency medical care immediately',
        values: { bloodSugar: bs }
      });
    } else if (bs < 50) {
      alerts.push({
        type: 'severe_hypoglycemia',
        severity: 'critical',
        message: 'Dangerously low blood sugar',
        action: 'Consume fast-acting carbohydrates immediately, seek help',
        values: { bloodSugar: bs }
      });
    }
  }

  return alerts;
}

function calculateHealthScore(healthRecord, userAge) {
  let score = 100;
  const { bloodPressure, additionalMetrics } = healthRecord;

  // Blood pressure scoring
  if (bloodPressure) {
    const { systolic, diastolic } = bloodPressure;
    if (systolic > 140 || diastolic > 90) score -= 25;
    else if (systolic > 130 || diastolic > 80) score -= 15;
    else if (systolic < 90 || diastolic < 60) score -= 10;
  }

  // Heart rate scoring
  if (additionalMetrics?.heartRate) {
    const hr = additionalMetrics.heartRate;
    if (hr > 100 || hr < 60) score -= 10;
  }

  // Blood sugar scoring
  if (additionalMetrics?.bloodSugar) {
    const bs = additionalMetrics.bloodSugar;
    if (bs > 140 || bs < 70) score -= 15;
  }

  // Age adjustments
  if (userAge > 65) score -= 5; // Natural aging factor

  return Math.max(score, 0);
}

function calculateAnalysisConfidence(healthData) {
  let confidence = 70; // Base confidence
  
  if (healthData.bloodPressure) confidence += 20;
  if (healthData.additionalMetrics?.heartRate) confidence += 5;
  if (healthData.additionalMetrics?.bloodSugar) confidence += 5;
  if (healthData.patientProfile?.medicalHistory?.length > 0) confidence += 10;
  
  return Math.min(confidence, 95);
}

function calculateNextReviewDate(riskLevel) {
  const now = new Date();
  const daysToAdd = {
    'critical': 1,
    'high': 3,
    'moderate': 7,
    'low': 14
  };
  
  const days = daysToAdd[riskLevel] || 7;
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

async function generatePersonalizedRecommendations(healthRecord, user, aiAnalysis) {
  const recommendations = [...aiAnalysis.recommendations];
  
  // Add personalized recommendations based on user profile
  const userAge = Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
  
  if (userAge > 65) {
    recommendations.push('Consider regular check-ups every 6 months due to age');
  }
  
  if (user.medicalHistory?.some(h => h.condition.toLowerCase().includes('diabetes'))) {
    recommendations.push('Monitor blood sugar levels daily and maintain diabetic diet');
  }
  
  if (user.currentMedications?.length > 0) {
    recommendations.push('Ensure medication adherence and report any side effects');
  }
  
  return recommendations.slice(0, 6); // Limit to 6 recommendations
}

async function generateHealthAnalytics(records, userId) {
  const analytics = {
    blood_pressure: analyzeBPTrends(records),
    heart_rate: analyzeHeartRateTrends(records),
    health_score: analyzeHealthScoreTrends(records),
    symptom_patterns: analyzeSymptomPatterns(records),
    improvement_trends: analyzeImprovementTrends(records)
  };
  
  return analytics;
}

function analyzeBPTrends(records) {
  const bpReadings = records
    .filter(r => r.bloodPressure && r.bloodPressure.systolic)
    .map(r => ({
      systolic: r.bloodPressure.systolic,
      diastolic: r.bloodPressure.diastolic,
      date: r.date
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  if (bpReadings.length < 2) return { trend: 'insufficient_data' };

  const recent = bpReadings.slice(-7); // Last 7 readings
  const older = bpReadings.slice(0, bpReadings.length - 7);

  if (older.length === 0) return { trend: 'insufficient_data' };

  const recentAvgSystolic = recent.reduce((sum, r) => sum + r.systolic, 0) / recent.length;
  const olderAvgSystolic = older.reduce((sum, r) => sum + r.systolic, 0) / older.length;
  
  const change = recentAvgSystolic - olderAvgSystolic;
  
  return {
    trend: change > 5 ? 'increasing' : change < -5 ? 'decreasing' : 'stable',
    change_amount: Math.round(change),
    average_systolic: Math.round(recentAvgSystolic),
    average_diastolic: Math.round(recent.reduce((sum, r) => sum + r.diastolic, 0) / recent.length),
    readings_analyzed: bpReadings.length
  };
}

function analyzeHeartRateTrends(records) {
  const hrReadings = records
    .filter(r => r.additionalMetrics?.heartRate)
    .map(r => ({
      heartRate: r.additionalMetrics.heartRate,
      date: r.date
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  if (hrReadings.length < 2) return { trend: 'insufficient_data' };

  const average = Math.round(hrReadings.reduce((sum, r) => sum + r.heartRate, 0) / hrReadings.length);
  const min = Math.min(...hrReadings.map(r => r.heartRate));
  const max = Math.max(...hrReadings.map(r => r.heartRate));

  return {
    average_heart_rate: average,
    min_heart_rate: min,
    max_heart_rate: max,
    variability: max - min,
    readings_count: hrReadings.length,
    status: average > 100 ? 'elevated' : average < 60 ? 'low' : 'normal'
  };
}

function analyzeHealthScoreTrends(records) {
  if (records.length < 2) return { trend: 'insufficient_data' };

  const scores = records
    .filter(r => r.aiAnalysis?.healthScore)
    .map(r => r.aiAnalysis.healthScore)
    .reverse(); // Most recent first

  if (scores.length < 2) return { trend: 'insufficient_data' };

  const recentAvg = scores.slice(0, 5).reduce((sum, s) => sum + s, 0) / Math.min(scores.length, 5);
  const olderAvg = scores.slice(5).reduce((sum, s) => sum + s, 0) / Math.max(scores.slice(5).length, 1);

  const change = recentAvg - olderAvg;

  return {
    current_score: Math.round(scores[0]),
    average_score: Math.round(recentAvg),
    trend: change > 5 ? 'improving' : change < -5 ? 'declining' : 'stable',
    change_amount: Math.round(change),
    scores_analyzed: scores.length
  };
}

function analyzeSymptomPatterns(records) {
  const symptomCounts = {};
  let totalRecordsWithSymptoms = 0;

  records.forEach(record => {
    if (record.symptoms && record.symptoms.length > 0) {
      totalRecordsWithSymptoms++;
      record.symptoms.forEach(symptom => {
        symptomCounts[symptom.toLowerCase()] = (symptomCounts[symptom.toLowerCase()] || 0) + 1;
      });
    }
  });

  const sortedSymptoms = Object.entries(symptomCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10);

  return {
    most_common_symptoms: sortedSymptoms.map(([symptom, count]) => ({
      symptom,
      frequency: count,
      percentage: Math.round((count / totalRecordsWithSymptoms) * 100)
    })),
    records_with_symptoms: totalRecordsWithSymptoms,
    total_records: records.length,
    symptom_free_percentage: Math.round(((records.length - totalRecordsWithSymptoms) / records.length) * 100)
  };
}

function analyzeImprovementTrends(records) {
  if (records.length < 7) return { trend: 'insufficient_data' };

  const recentRecords = records.slice(0, 7);
  const olderRecords = records.slice(7, 14);

  if (olderRecords.length === 0) return { trend: 'insufficient_data' };

  const recentCriticalCount = recentRecords.filter(r => r.aiAnalysis?.riskLevel === 'critical').length;
  const olderCriticalCount = olderRecords.filter(r => r.aiAnalysis?.riskLevel === 'critical').length;

  const recentHighCount = recentRecords.filter(r => r.aiAnalysis?.riskLevel === 'high').length;
  const olderHighCount = olderRecords.filter(r => r.aiAnalysis?.riskLevel === 'high').length;

  const improvement = (olderCriticalCount + olderHighCount) - (recentCriticalCount + recentHighCount);

  return {
    trend: improvement > 0 ? 'improving' : improvement < 0 ? 'declining' : 'stable',
    improvement_score: improvement,
    recent_high_risk_count: recentCriticalCount + recentHighCount,
    previous_high_risk_count: olderCriticalCount + olderHighCount
  };
}

function generateCSVData(records, user) {
  let csv = 'Date,Systolic BP,Diastolic BP,Heart Rate,Weight,Blood Sugar,Temperature,Symptoms,Notes,Risk Level,Health Score\n';
  
  records.forEach(record => {
    const row = [
      record.date ? new Date(record.date).toISOString().split('T')[0] : '',
      record.bloodPressure?.systolic || '',
      record.bloodPressure?.diastolic || '',
      record.additionalMetrics?.heartRate || '',
      record.additionalMetrics?.weight || '',
      record.additionalMetrics?.bloodSugar || '',
      record.additionalMetrics?.temperature || '',
      record.symptoms?.join(';') || '',
      (record.notes || '').replace(/,/g, ';'),
      record.aiAnalysis?.riskLevel || '',
      record.aiAnalysis?.healthScore || ''
    ];
    csv += row.join(',') + '\n';
  });
  
  return csv;
}

async function generateAnalyticsBasedRecommendations(records, userId) {
  const recommendations = [];
  
  const bpTrends = analyzeBPTrends(records);
  if (bpTrends.trend === 'increasing') {
    recommendations.push({
      type: 'lifestyle',
      priority: 'high',
      recommendation: 'Your blood pressure is trending upward. Consider reducing sodium intake and increasing physical activity.',
      category: 'blood_pressure_management'
    });
  }
  
  const symptomPatterns = analyzeSymptomPatterns(records);
  if (symptomPatterns.most_common_symptoms.length > 0) {
    const mostCommon = symptomPatterns.most_common_symptoms[0];
    recommendations.push({
      type: 'monitoring',
      priority: 'medium',
      recommendation: `You frequently report "${mostCommon.symptom}". Consider discussing this pattern with your healthcare provider.`,
      category: 'symptom_management'
    });
  }
  
  const healthScoreTrends = analyzeHealthScoreTrends(records);
  if (healthScoreTrends.trend === 'declining') {
    recommendations.push({
      type: 'consultation',
      priority: 'high',
      recommendation: 'Your overall health metrics are declining. Schedule a consultation with your healthcare provider.',
      category: 'general_health'
    });
  }
  
  return recommendations;
}

async function calculateOverallRiskAssessment(records, userId) {
  const user = await User.findById(userId);
  const userAge = Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
  
  let riskScore = 0;
  const riskFactors = [];
  
  // Age risk
  if (userAge > 65) {
    riskScore += 20;
    riskFactors.push('Advanced age (>65)');
  } else if (userAge > 50) {
    riskScore += 10;
    riskFactors.push('Middle age (>50)');
  }
  
  // Recent vital signs risk
  const recentRecord = records[0];
  if (recentRecord?.bloodPressure) {
    const { systolic, diastolic } = recentRecord.bloodPressure;
    if (systolic > 140 || diastolic > 90) {
      riskScore += 25;
      riskFactors.push('Elevated blood pressure');
    }
  }
  
  // Medical history risk
  if (user.medicalHistory?.length > 0) {
    const highRiskConditions = ['diabetes', 'heart disease', 'stroke'];
    const hasHighRisk = user.medicalHistory.some(h => 
      highRiskConditions.some(condition => h.condition.toLowerCase().includes(condition))
    );
    
    if (hasHighRisk) {
      riskScore += 30;
      riskFactors.push('High-risk medical history');
    } else {
      riskScore += 10;
      riskFactors.push('Chronic conditions present');
    }
  }
  
  // Trend-based risk
  const bpTrends = analyzeBPTrends(records);
  if (bpTrends.trend === 'increasing') {
    riskScore += 15;
    riskFactors.push('Increasing blood pressure trend');
  }
  
  let riskLevel = 'low';
  if (riskScore >= 60) riskLevel = 'high';
  else if (riskScore >= 30) riskLevel = 'moderate';
  
  return {
    overall_risk_score: Math.min(riskScore, 100),
    risk_level: riskLevel,
    risk_factors: riskFactors,
    calculated_date: new Date(),
    recommendation: riskLevel === 'high' ? 'Regular medical monitoring recommended' : 
                   riskLevel === 'moderate' ? 'Periodic health check-ups advised' : 
                   'Continue healthy lifestyle and regular monitoring'
  };
}

function identifyHealthTrends(records) {
  const trends = {};
  
  // Blood pressure trends
  const bpTrend = analyzeBPTrends(records);
  trends.blood_pressure = {
    direction: bpTrend.trend,
    significance: bpTrend.trend === 'increasing' ? 'concerning' : 
                  bpTrend.trend === 'decreasing' ? 'positive' : 'neutral'
  };
  
  // Health score trends
  const scoreTrend = analyzeHealthScoreTrends(records);
  trends.health_score = {
    direction: scoreTrend.trend,
    significance: scoreTrend.trend === 'improving' ? 'positive' : 
                  scoreTrend.trend === 'declining' ? 'concerning' : 'neutral'
  };
  
  return trends;
}

module.exports = router;
