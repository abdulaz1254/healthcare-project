const HealthRecord = require('../models/HealthRecord');
const User = require('../models/User');
const Treatment = require('../models/Treatment');
const geminiAIService = require('../services/geminiAIService');
const diagnosticService = require('../services/diagnosticsservice');
const aiModelService = require('../services/aiModelService');
const { validationResult } = require('express-validator');
const { calculateBMI, analyzeVitalTrends, generateHealthScore } = require('../utils/helpers');

/**
 * Add new health record
 */
const addHealthRecord = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const {
      bloodPressure,
      heartRate,
      weight,
      height,
      temperature,
      bloodSugar,
      oxygenSaturation,
      symptoms,
      medications,
      notes,
      recordDate,
      deviceSource
    } = req.body;

    const userId = req.user.id;

    // Calculate derived metrics
    const bmi = height && weight ? calculateBMI(weight, height) : null;
    
    // Create health record
    const healthRecord = new HealthRecord({
      userId,
      recordDate: recordDate ? new Date(recordDate) : new Date(),
      vitals: {
        bloodPressure: {
          systolic: bloodPressure?.systolic,
          diastolic: bloodPressure?.diastolic,
          unit: 'mmHg'
        },
        heartRate: {
          value: heartRate,
          unit: 'bpm'
        },
        weight: {
          value: weight,
          unit: 'kg'
        },
        height: {
          value: height,
          unit: 'cm'
        },
        temperature: {
          value: temperature,
          unit: 'celsius'
        },
        bloodSugar: {
          value: bloodSugar,
          unit: 'mg/dL'
        },
        oxygenSaturation: {
          value: oxygenSaturation,
          unit: '%'
        },
        bmi: {
          value: bmi,
          category: getBMICategory(bmi)
        }
      },
      symptoms: symptoms || [],
      medications: medications || [],
      notes: notes || '',
      deviceSource: deviceSource || 'manual',
      status: 'active'
    });

    // Analyze vital signs for anomalies
    const vitalAnalysis = await diagnosticService.analyzeVitals(healthRecord.vitals);
    healthRecord.aiAnalysis = {
      riskLevel: vitalAnalysis.riskLevel,
      alerts: vitalAnalysis.alerts,
      recommendations: vitalAnalysis.recommendations,
      analysisDate: new Date()
    };

    // Generate health score
    const healthScore = generateHealthScore(healthRecord.vitals, symptoms);
    healthRecord.healthScore = healthScore;

    await healthRecord.save();

    // Get AI insights from Gemini
    const aiInsights = await geminiAIService.analyzeHealthData({
      vitals: healthRecord.vitals,
      symptoms,
      previousRecords: await getRecentHealthRecords(userId, 7)
    });

    healthRecord.aiInsights = aiInsights;
    await healthRecord.save();

    // Update user's health summary
    await updateUserHealthSummary(userId, healthRecord);

    // Populate the response
    await healthRecord.populate('userId', 'name email age gender');

    res.status(201).json({
      success: true,
      message: 'Health record added successfully',
      data: {
        record: healthRecord,
        insights: aiInsights,
        healthScore: healthScore
      }
    });

  } catch (error) {
    console.error('Add health record error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add health record',
      error: error.message
    });
  }
};

/**
 * Get user's health records
 */
const getHealthRecords = async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      startDate, 
      endDate, 
      type, 
      page = 1, 
      limit = 20, 
      sortBy = 'recordDate' 
    } = req.query;

    let query = { userId, status: 'active' };

    // Date range filter
    if (startDate || endDate) {
      query.recordDate = {};
      if (startDate) query.recordDate.$gte = new Date(startDate);
      if (endDate) query.recordDate.$lte = new Date(endDate);
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { [sortBy]: -1 },
      populate: {
        path: 'userId',
        select: 'name email age gender'
      }
    };

    const healthRecords = await HealthRecord.paginate(query, options);

    // Calculate trends if multiple records
    let trends = null;
    if (healthRecords.docs.length > 1) {
      trends = analyzeVitalTrends(healthRecords.docs);
    }

    res.json({
      success: true,
      data: {
        records: healthRecords,
        trends: trends
      }
    });

  } catch (error) {
    console.error('Get health records error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve health records',
      error: error.message
    });
  }
};

/**
 * Get health dashboard data
 */
const getHealthDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const { period = '30d' } = req.query;

    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case '7d':
        dateFilter = { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) };
        break;
      case '30d':
        dateFilter = { $gte: new Date(now - 30 * 24 * 60 * 60 * 1000) };
        break;
      case '90d':
        dateFilter = { $gte: new Date(now - 90 * 24 * 60 * 60 * 1000) };
        break;
    }

    // Get recent health records
    const healthRecords = await HealthRecord.find({
      userId,
      recordDate: dateFilter,
      status: 'active'
    }).sort({ recordDate: -1 });

    // Get latest record
    const latestRecord = healthRecords[0];

    // Calculate statistics
    const stats = calculateHealthStatistics(healthRecords);

    // Get AI health summary
    const aiSummary = await geminiAIService.generateHealthSummary({
      userId,
      records: healthRecords,
      period: period
    });

    // Get health goals and progress
    const user = await User.findById(userId).select('healthGoals preferences');
    const goalProgress = calculateGoalProgress(healthRecords, user.healthGoals);

    // Get risk assessment
    const riskAssessment = await diagnosticService.assessHealthRisks(
      healthRecords,
      user
    );

    res.json({
      success: true,
      data: {
        latestRecord,
        statistics: stats,
        trends: analyzeVitalTrends(healthRecords),
        aiSummary,
        goalProgress,
        riskAssessment,
        recommendations: await generatePersonalizedRecommendations(userId, healthRecords)
      }
    });

  } catch (error) {
    console.error('Get health dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard data',
      error: error.message
    });
  }
};

/**
 * AI-powered health analysis
 */
const analyzeHealthWithAI = async (req, res) => {
  try {
    const userId = req.user.id;
    const { symptoms, duration, severity, concerns } = req.body;

    if (!symptoms || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Symptoms are required for analysis'
      });
    }

    // Get user's health history
    const healthHistory = await HealthRecord.find({
      userId,
      status: 'active'
    }).sort({ recordDate: -1 }).limit(10);

    const user = await User.findById(userId).select('age gender medicalHistory allergies');

    // Prepare data for AI analysis
    const analysisData = {
      currentSymptoms: symptoms,
      duration,
      severity,
      concerns,
      healthHistory,
      userProfile: {
        age: user.age,
        gender: user.gender,
        medicalHistory: user.medicalHistory || [],
        allergies: user.allergies || []
      }
    };

    // Get AI analysis from Gemini
    const aiAnalysis = await geminiAIService.analyzeSymptoms(analysisData);

    // Get possible conditions from medical knowledge base
    const possibleConditions = await diagnosticService.findPossibleConditions(symptoms);

    // Generate recommendations
    const recommendations = await aiModelService.generateRecommendations({
      symptoms,
      analysis: aiAnalysis,
      userProfile: user,
      healthHistory
    });

    // Create consultation log
    const consultationLog = {
      userId,
      symptoms,
      duration,
      severity,
      aiAnalysis,
      recommendations,
      consultationDate: new Date(),
      followUpRequired: aiAnalysis.urgencyLevel === 'high'
    };

    // Save consultation log (if model exists)
    // await ConsultationLog.create(consultationLog);

    res.json({
      success: true,
      data: {
        analysis: aiAnalysis,
        possibleConditions,
        recommendations,
        urgencyLevel: aiAnalysis.urgencyLevel,
        followUpRequired: aiAnalysis.urgencyLevel === 'high',
        disclaimer: "This AI analysis is for informational purposes only and should not replace professional medical advice."
      }
    });

  } catch (error) {
    console.error('AI health analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze health data',
      error: error.message
    });
  }
};

/**
 * Get health insights and predictions
 */
const getHealthInsights = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type = 'general' } = req.query;

    // Get recent health data
    const healthRecords = await HealthRecord.find({
      userId,
      status: 'active'
    }).sort({ recordDate: -1 }).limit(30);

    if (healthRecords.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No health records found for insights generation'
      });
    }

    let insights = {};

    switch (type) {
      case 'cardiovascular':
        insights = await generateCardiovascularInsights(healthRecords);
        break;
      case 'diabetes':
        insights = await generateDiabetesInsights(healthRecords);
        break;
      case 'weight':
        insights = await generateWeightInsights(healthRecords);
        break;
      case 'general':
      default:
        insights = await generateGeneralHealthInsights(healthRecords, userId);
        break;
    }

    // Get AI-powered predictions
    const predictions = await aiModelService.predictHealthTrends({
      userId,
      healthRecords,
      type
    });

    res.json({
      success: true,
      data: {
        insights,
        predictions,
        generatedAt: new Date(),
        dataPoints: healthRecords.length
      }
    });

  } catch (error) {
    console.error('Get health insights error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate health insights',
      error: error.message
    });
  }
};

/**
 * Update health record
 */
const updateHealthRecord = async (req, res) => {
  try {
    const { recordId } = req.params;
    const userId = req.user.id;

    const healthRecord = await HealthRecord.findOne({
      _id: recordId,
      userId: userId
    });

    if (!healthRecord) {
      return res.status(404).json({
        success: false,
        message: 'Health record not found'
      });
    }

    const updates = { ...req.body };
    delete updates.userId; // Prevent userId changes
    updates.lastModified = new Date();

    const updatedRecord = await HealthRecord.findByIdAndUpdate(
      recordId,
      updates,
      { new: true, runValidators: true }
    ).populate('userId', 'name email age gender');

    res.json({
      success: true,
      message: 'Health record updated successfully',
      data: updatedRecord
    });

  } catch (error) {
    console.error('Update health record error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update health record',
      error: error.message
    });
  }
};

/**
 * Delete health record
 */
const deleteHealthRecord = async (req, res) => {
  try {
    const { recordId } = req.params;
    const userId = req.user.id;

    const healthRecord = await HealthRecord.findOne({
      _id: recordId,
      userId: userId
    });

    if (!healthRecord) {
      return res.status(404).json({
        success: false,
        message: 'Health record not found'
      });
    }

    // Soft delete by updating status
    await HealthRecord.findByIdAndUpdate(recordId, {
      status: 'deleted',
      deletedAt: new Date()
    });

    res.json({
      success: true,
      message: 'Health record deleted successfully'
    });

  } catch (error) {
    console.error('Delete health record error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete health record',
      error: error.message
    });
  }
};

/**
 * Get health trends
 */
const getHealthTrends = async (req, res) => {
  try {
    const userId = req.user.id;
    const { metric, period = '30d' } = req.query;

    if (!metric) {
      return res.status(400).json({
        success: false,
        message: 'Metric parameter is required'
      });
    }

    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case '7d':
        dateFilter = { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) };
        break;
      case '30d':
        dateFilter = { $gte: new Date(now - 30 * 24 * 60 * 60 * 1000) };
        break;
      case '90d':
        dateFilter = { $gte: new Date(now - 90 * 24 * 60 * 60 * 1000) };
        break;
    }

    const healthRecords = await HealthRecord.find({
      userId,
      recordDate: dateFilter,
      status: 'active'
    }).sort({ recordDate: 1 });

    const trends = extractMetricTrends(healthRecords, metric);

    res.json({
      success: true,
      data: {
        metric,
        period,
        trends,
        summary: calculateTrendSummary(trends)
      }
    });

  } catch (error) {
    console.error('Get health trends error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get health trends',
      error: error.message
    });
  }
};

/**
 * Export health data
 */
const exportHealthData = async (req, res) => {
  try {
    const userId = req.user.id;
    const { format = 'json', startDate, endDate } = req.query;

    let query = { userId, status: 'active' };

    if (startDate || endDate) {
      query.recordDate = {};
      if (startDate) query.recordDate.$gte = new Date(startDate);
      if (endDate) query.recordDate.$lte = new Date(endDate);
    }

    const healthRecords = await HealthRecord.find(query)
      .populate('userId', 'name email')
      .sort({ recordDate: -1 });

    const user = await User.findById(userId).select('name email');

    const exportData = {
      exportDate: new Date(),
      user: user,
      recordsCount: healthRecords.length,
      records: healthRecords
    };

    if (format === 'csv') {
      const csv = convertToCSV(healthRecords);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=health-records.csv');
      return res.send(csv);
    }

    res.json({
      success: true,
      data: exportData
    });

  } catch (error) {
    console.error('Export health data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export health data',
      error: error.message
    });
  }
};

// Helper functions
const getBMICategory = (bmi) => {
  if (!bmi) return 'Unknown';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

const getRecentHealthRecords = async (userId, days) => {
  const dateFilter = new Date();
  dateFilter.setDate(dateFilter.getDate() - days);
  
  return await HealthRecord.find({
    userId,
    recordDate: { $gte: dateFilter },
    status: 'active'
  }).sort({ recordDate: -1 });
};

const updateUserHealthSummary = async (userId, latestRecord) => {
  try {
    const summary = {
      lastRecordDate: latestRecord.recordDate,
      currentHealthScore: latestRecord.healthScore,
      latestVitals: latestRecord.vitals,
      riskLevel: latestRecord.aiAnalysis?.riskLevel || 'low'
    };

    await User.findByIdAndUpdate(userId, {
      'healthSummary': summary,
      'lastHealthUpdate': new Date()
    });
  } catch (error) {
    console.error('Update user health summary error:', error);
  }
};

const calculateHealthStatistics = (records) => {
  if (records.length === 0) return {};

  const stats = {
    totalRecords: records.length,
    avgHealthScore: 0,
    vitalsAverages: {}
  };

  // Calculate averages
  const totals = records.reduce((acc, record) => {
    acc.healthScore += record.healthScore || 0;
    
    if (record.vitals.bloodPressure?.systolic) {
      acc.systolic = (acc.systolic || 0) + record.vitals.bloodPressure.systolic;
      acc.systolicCount = (acc.systolicCount || 0) + 1;
    }
    
    if (record.vitals.heartRate?.value) {
      acc.heartRate = (acc.heartRate || 0) + record.vitals.heartRate.value;
      acc.heartRateCount = (acc.heartRateCount || 0) + 1;
    }

    return acc;
  }, {});

  stats.avgHealthScore = Math.round(totals.healthScore / records.length);
  stats.vitalsAverages.systolic = totals.systolicCount ? 
    Math.round(totals.systolic / totals.systolicCount) : null;
  stats.vitalsAverages.heartRate = totals.heartRateCount ? 
    Math.round(totals.heartRate / totals.heartRateCount) : null;

  return stats;
};

const calculateGoalProgress = (records, goals) => {
  if (!goals || records.length === 0) return [];

  return goals.map(goal => {
    // Calculate progress based on goal type
    let progress = 0;
    const latestRecord = records[0];

    switch (goal.type) {
      case 'weight':
        if (latestRecord.vitals.weight?.value && goal.targetValue) {
          const current = latestRecord.vitals.weight.value;
          const target = goal.targetValue;
          const start = goal.startValue || current;
          progress = Math.max(0, Math.min(100, 
            ((start - current) / (start - target)) * 100
          ));
        }
        break;
      case 'bloodPressure':
        if (latestRecord.vitals.bloodPressure?.systolic) {
          const current = latestRecord.vitals.bloodPressure.systolic;
          const target = goal.targetValue;
          progress = current <= target ? 100 : 
            Math.max(0, 100 - ((current - target) / target) * 100);
        }
        break;
    }

    return {
      ...goal,
      currentProgress: Math.round(progress),
      isAchieved: progress >= 100
    };
  });
};

const generatePersonalizedRecommendations = async (userId, healthRecords) => {
  if (healthRecords.length === 0) return [];

  const latestRecord = healthRecords[0];
  const recommendations = [];

  // Blood pressure recommendations
  if (latestRecord.vitals.bloodPressure?.systolic > 140) {
    recommendations.push({
      category: 'cardiovascular',
      priority: 'high',
      title: 'Blood Pressure Management',
      description: 'Your blood pressure is elevated. Consider reducing sodium intake and increasing physical activity.',
      actionItems: [
        'Limit sodium to less than 2,300mg per day',
        'Exercise for at least 30 minutes daily',
        'Consider consulting a cardiologist'
      ]
    });
  }

  // BMI recommendations
  if (latestRecord.vitals.bmi?.value > 25) {
    recommendations.push({
      category: 'weight',
      priority: 'medium',
      title: 'Weight Management',
      description: 'Your BMI indicates you may benefit from weight management.',
      actionItems: [
        'Create a balanced meal plan',
        'Increase physical activity',
        'Consider consulting a nutritionist'
      ]
    });
  }

  return recommendations;
};

const generateGeneralHealthInsights = async (healthRecords, userId) => {
  const trends = analyzeVitalTrends(healthRecords);
  const latestRecord = healthRecords[0];

  return {
    overallHealth: {
      score: latestRecord.healthScore,
      trend: trends.healthScore?.direction || 'stable',
      lastUpdated: latestRecord.recordDate
    },
    keyMetrics: {
      bloodPressure: {
        current: latestRecord.vitals.bloodPressure,
        trend: trends.bloodPressure?.direction || 'stable',
        status: getBloodPressureStatus(latestRecord.vitals.bloodPressure)
      },
      heartRate: {
        current: latestRecord.vitals.heartRate,
        trend: trends.heartRate?.direction || 'stable',
        status: getHeartRateStatus(latestRecord.vitals.heartRate?.value)
      }
    },
    alerts: latestRecord.aiAnalysis?.alerts || [],
    dataQuality: {
      recordsCount: healthRecords.length,
      completeness: calculateDataCompleteness(healthRecords)
    }
  };
};

const getBloodPressureStatus = (bp) => {
  if (!bp?.systolic || !bp?.diastolic) return 'unknown';
  
  const { systolic, diastolic } = bp;
  if (systolic < 120 && diastolic < 80) return 'normal';
  if (systolic < 130 && diastolic < 80) return 'elevated';
  if (systolic < 140 || diastolic < 90) return 'high_stage1';
  return 'high_stage2';
};

const getHeartRateStatus = (heartRate) => {
  if (!heartRate) return 'unknown';
  if (heartRate < 60) return 'low';
  if (heartRate <= 100) return 'normal';
  return 'high';
};

const calculateDataCompleteness = (records) => {
  if (records.length === 0) return 0;

  const totalFields = 7; // Number of vital signs we track
  let completenessSum = 0;

  records.forEach(record => {
    let fieldsPresent = 0;
    const vitals = record.vitals;
    
    if (vitals.bloodPressure?.systolic) fieldsPresent++;
    if (vitals.heartRate?.value) fieldsPresent++;
    if (vitals.weight?.value) fieldsPresent++;
    if (vitals.height?.value) fieldsPresent++;
    if (vitals.temperature?.value) fieldsPresent++;
    if (vitals.bloodSugar?.value) fieldsPresent++;
    if (vitals.oxygenSaturation?.value) fieldsPresent++;

    completenessSum += (fieldsPresent / totalFields) * 100;
  });

  return Math.round(completenessSum / records.length);
};

const extractMetricTrends = (records, metric) => {
  return records.map(record => {
    let value = null;
    let date = record.recordDate;

    switch (metric) {
      case 'bloodPressure':
        value = record.vitals.bloodPressure?.systolic || null;
        break;
      case 'heartRate':
        value = record.vitals.heartRate?.value || null;
        break;
      case 'weight':
        value = record.vitals.weight?.value || null;
        break;
      case 'bmi':
        value = record.vitals.bmi?.value || null;
        break;
      case 'healthScore':
        value = record.healthScore || null;
        break;
    }

    return { date, value };
  }).filter(item => item.value !== null);
};

const calculateTrendSummary = (trends) => {
  if (trends.length < 2) return { direction: 'insufficient_data' };

  const firstValue = trends[0].value;
  const lastValue = trends[trends.length - 1].value;
  const change = lastValue - firstValue;
  const percentChange = (change / firstValue) * 100;

  return {
    direction: change > 0 ? 'increasing' : change < 0 ? 'decreasing' : 'stable',
    change: Math.round(change * 100) / 100,
    percentChange: Math.round(percentChange * 100) / 100,
    dataPoints: trends.length
  };
};

const convertToCSV = (records) => {
  if (records.length === 0) return '';

  const headers = [
    'Date',
    'Systolic BP',
    'Diastolic BP',
    'Heart Rate',
    'Weight',
    'Height',
    'BMI',
    'Temperature',
    'Blood Sugar',
    'Oxygen Saturation',
    'Health Score',
    'Symptoms',
    'Notes'
  ];

  const csvRows = [headers.join(',')];

  records.forEach(record => {
    const row = [
      record.recordDate.toISOString().split('T')[0],
      record.vitals.bloodPressure?.systolic || '',
      record.vitals.bloodPressure?.diastolic || '',
      record.vitals.heartRate?.value || '',
      record.vitals.weight?.value || '',
      record.vitals.height?.value || '',
      record.vitals.bmi?.value || '',
      record.vitals.temperature?.value || '',
      record.vitals.bloodSugar?.value || '',
      record.vitals.oxygenSaturation?.value || '',
      record.healthScore || '',
      record.symptoms?.join(';') || '',
      record.notes?.replace(/,/g, ';') || ''
    ];
    csvRows.push(row.join(','));
  });

  return csvRows.join('\n');
};

module.exports = {
  addHealthRecord,
  getHealthRecords,
  getHealthDashboard,
  analyzeHealthWithAI,
  getHealthInsights,
  updateHealthRecord,
  deleteHealthRecord,
  getHealthTrends,
  exportHealthData
};
