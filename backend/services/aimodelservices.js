const tf = require('@tensorflow/tfjs-node');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const HealthRecord = require('../models/HealthRecord');
const User = require('../models/User');
const MedicalKnowledge = require('../models/MedicalKnowledge');
const Treatment = require('../models/Treatment');
const TreatmentOutcome = require('../models/TreatmentOutcome');
const geminiAIService = require('./geminiAIService');
const medicalDatasetService = require('./medicalDatasetService');
const fs = require('fs').promises;
const path = require('path');

class AIModelService {
  constructor() {
    this.models = {};
    this.isInitialized = false;
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.initializeModels();
  }

  /**
   * Initialize AI Models
   */
  async initializeModels() {
    try {
      console.log('Initializing AI models...');
      
      // Load pre-trained models or create new ones
      await this.loadHealthRiskModel();
      await this.loadSymptomAnalysisModel();
      await this.loadTreatmentRecommendationModel();
      await this.loadVitalTrendModel();
      
      // Initialize medical knowledge base
      await this.initializeMedicalKnowledge();
      
      this.isInitialized = true;
      console.log('AI models initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AI models:', error);
      throw error;
    }
  }

  /**
   * Health Risk Assessment Model
   */
  async loadHealthRiskModel() {
    try {
      const modelPath = path.join(__dirname, '../models/ai/health_risk_model.json');
      
      // Try to load existing model
      try {
        await fs.access(modelPath);
        this.models.healthRisk = await tf.loadLayersModel(`file://${modelPath}`);
        console.log('Health risk model loaded from file');
      } catch {
        // Create new model if not exists
        this.models.healthRisk = await this.createHealthRiskModel();
        console.log('New health risk model created');
      }
    } catch (error) {
      console.error('Error loading health risk model:', error);
      throw error;
    }
  }

  /**
   * Create Health Risk Assessment Model
   */
  async createHealthRiskModel() {
    const model = tf.sequential({
      layers: [
        tf.layers.dense({
          inputShape: [15], // Age, BP, HR, Weight, BMI, etc.
          units: 64,
          activation: 'relu'
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 32,
          activation: 'relu'
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 16,
          activation: 'relu'
        }),
        tf.layers.dense({
          units: 4, // Low, Medium, High, Critical
          activation: 'softmax'
        })
      ]
    });

    model.compile({
      optimizer: 'adam',
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    return model;
  }

  /**
   * Symptom Analysis Model
   */
  async loadSymptomAnalysisModel() {
    try {
      // This would typically be a more complex NLP model
      // For now, we'll use a simplified approach with embeddings
      this.models.symptomAnalysis = {
        symptomEmbeddings: await this.loadSymptomEmbeddings(),
        conditionMappings: await this.loadConditionMappings()
      };
    } catch (error) {
      console.error('Error loading symptom analysis model:', error);
      throw error;
    }
  }

  /**
   * Treatment Recommendation Model
   */
  async loadTreatmentRecommendationModel() {
    try {
      this.models.treatmentRecommendation = await this.createTreatmentModel();
    } catch (error) {
      console.error('Error loading treatment recommendation model:', error);
      throw error;
    }
  }

  /**
   * Create Treatment Recommendation Model
   */
  async createTreatmentModel() {
    const model = tf.sequential({
      layers: [
        tf.layers.dense({
          inputShape: [25], // Patient profile + symptoms + vitals
          units: 128,
          activation: 'relu'
        }),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({
          units: 64,
          activation: 'relu'
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 32,
          activation: 'relu'
        }),
        tf.layers.dense({
          units: 10, // Treatment categories
          activation: 'softmax'
        })
      ]
    });

    model.compile({
      optimizer: 'adam',
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    return model;
  }

  /**
   * Vital Trend Analysis Model
   */
  async loadVitalTrendModel() {
    try {
      this.models.vitalTrend = await this.createVitalTrendModel();
    } catch (error) {
      console.error('Error loading vital trend model:', error);
      throw error;
    }
  }

  /**
   * Create Vital Trend Model (LSTM for time series)
   */
  async createVitalTrendModel() {
    const model = tf.sequential({
      layers: [
        tf.layers.lstm({
          inputShape: [30, 8], // 30 days, 8 vital signs
          units: 50,
          returnSequences: true
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.lstm({
          units: 25,
          returnSequences: false
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 8, // Predict next day's vitals
          activation: 'linear'
        })
      ]
    });

    model.compile({
      optimizer: 'adam',
      loss: 'meanSquaredError',
      metrics: ['mae']
    });

    return model;
  }

  /**
   * Assess Health Risk
   */
  async assessHealthRisk(patientData) {
    try {
      if (!this.isInitialized) {
        await this.initializeModels();
      }

      // Prepare input features
      const features = this.prepareHealthRiskFeatures(patientData);
      const inputTensor = tf.tensor2d([features]);

      // Get prediction
      const prediction = this.models.healthRisk.predict(inputTensor);
      const riskScores = await prediction.data();

      // Clean up tensors
      inputTensor.dispose();
      prediction.dispose();

      const riskLevels = ['low', 'medium', 'high', 'critical'];
      const maxIndex = riskScores.indexOf(Math.max(...riskScores));

      // Get additional insights from Gemini AI
      const geminiInsights = await geminiAIService.analyzeHealthRisk({
        patientData,
        aiRiskLevel: riskLevels[maxIndex],
        riskScores: Array.from(riskScores)
      });

      return {
        riskLevel: riskLevels[maxIndex],
        confidence: Math.max(...riskScores),
        riskScores: {
          low: riskScores[0],
          medium: riskScores[1],
          high: riskScores[2],
          critical: riskScores[3]
        },
        factors: this.identifyRiskFactors(patientData, features),
        recommendations: geminiInsights.recommendations,
        aiInsights: geminiInsights.insights
      };

    } catch (error) {
      console.error('Health risk assessment error:', error);
      throw error;
    }
  }

  /**
   * Analyze Symptoms
   */
  async analyzeSymptoms(symptomsData) {
    try {
      const { symptoms, duration, severity, patientProfile } = symptomsData;

      // Use symptom embeddings for similarity matching
      const possibleConditions = await this.findPossibleConditions(symptoms);

      // Get Gemini AI analysis for detailed symptom interpretation
      const geminiAnalysis = await geminiAIService.analyzeSymptoms({
        symptoms,
        duration,
        severity,
        patientProfile,
        possibleConditions
      });

      // Combine AI model results with Gemini insights
      return {
        possibleConditions,
        urgencyLevel: this.calculateUrgencyLevel(symptoms, severity, duration),
        recommendations: geminiAnalysis.recommendations,
        redFlags: this.identifyRedFlags(symptoms),
        specialistReferral: this.determineSpecialistReferral(possibleConditions),
        aiInsights: geminiAnalysis.insights,
        disclaimer: "This analysis is for informational purposes only and should not replace professional medical consultation."
      };

    } catch (error) {
      console.error('Symptom analysis error:', error);
      throw error;
    }
  }

  /**
   * Generate Treatment Recommendations
   */
  async generateRecommendations(requestData) {
    try {
      const { symptoms, patientProfile, healthHistory, vitalSigns } = requestData;

      // Prepare features for treatment model
      const features = this.prepareTreatmentFeatures(requestData);
      const inputTensor = tf.tensor2d([features]);

      // Get AI model predictions
      const prediction = this.models.treatmentRecommendation.predict(inputTensor);
      const treatmentScores = await prediction.data();

      // Clean up tensors
      inputTensor.dispose();
      prediction.dispose();

      // Get treatment categories
      const treatmentCategories = await this.getTreatmentCategories();
      const topTreatments = this.rankTreatments(treatmentScores, treatmentCategories);

      // Get detailed recommendations from Gemini AI
      const geminiRecommendations = await geminiAIService.generateTreatmentPlan({
        symptoms,
        patientProfile,
        healthHistory,
        topTreatments
      });

      // Get medication recommendations
      const medications = await this.getMedicationRecommendations({
        symptoms,
        patientProfile,
        contraindications: patientProfile.allergies || []
      });

      // Get lifestyle recommendations
      const lifestyleRecommendations = await this.getLifestyleRecommendations(requestData);

      return {
        primaryRecommendations: geminiRecommendations.primary,
        alternativeOptions: geminiRecommendations.alternatives,
        medications: medications,
        lifestyle: lifestyleRecommendations,
        followUpCare: geminiRecommendations.followUp,
        monitoring: this.getMonitoringRecommendations(symptoms),
        urgency: this.assessTreatmentUrgency(symptoms, vitalSigns),
        specialistReferral: geminiRecommendations.specialistReferral
      };

    } catch (error) {
      console.error('Treatment recommendation error:', error);
      throw error;
    }
  }

  /**
   * Predict Health Trends
   */
  async predictHealthTrends(trendData) {
    try {
      const { userId, healthRecords, type } = trendData;

      if (healthRecords.length < 7) {
        return {
          error: 'Insufficient data for trend prediction',
          minRecordsRequired: 7
        };
      }

      // Prepare time series data
      const timeSeriesData = this.prepareTimeSeriesData(healthRecords);
      const inputTensor = tf.tensor3d([timeSeriesData]);

      // Get predictions
      const prediction = this.models.vitalTrend.predict(inputTensor);
      const predictedValues = await prediction.data();

      // Clean up tensors
      inputTensor.dispose();
      prediction.dispose();

      // Get Gemini AI insights on trends
      const trendInsights = await geminiAIService.analyzeTrends({
        historicalData: healthRecords,
        predictions: Array.from(predictedValues),
        trendType: type
      });

      return {
        predictions: this.formatPredictions(predictedValues, type),
        confidence: this.calculatePredictionConfidence(timeSeriesData),
        trends: this.analyzeTrendDirection(healthRecords, predictedValues),
        insights: trendInsights,
        recommendations: await this.getTrendBasedRecommendations(predictedValues, userId)
      };

    } catch (error) {
      console.error('Health trend prediction error:', error);
      throw error;
    }
  }

  /**
   * Train Model with New Data
   */
  async trainWithNewData(trainingData) {
    try {
      const { type, data, outcomes } = trainingData;

      switch (type) {
        case 'health_risk':
          await this.retrainHealthRiskModel(data, outcomes);
          break;
        case 'treatment_outcome':
          await this.retrainTreatmentModel(data, outcomes);
          break;
        case 'vital_trends':
          await this.retrainVitalTrendModel(data, outcomes);
          break;
        default:
          throw new Error(`Unknown model type: ${type}`);
      }

      // Log training results
      await this.logTrainingResults(type, data.length);

      return {
        success: true,
        modelType: type,
        trainingSize: data.length,
        timestamp: new Date()
      };

    } catch (error) {
      console.error('Model training error:', error);
      throw error;
    }
  }

  /**
   * Learn from Treatment Outcomes
   */
  async learnFromOutcomes(outcomeData) {
    try {
      const {
        patientId,
        treatmentId,
        symptoms,
        treatment,
        outcome,
        effectiveness,
        sideEffects,
        duration
      } = outcomeData;

      // Store outcome for future learning
      const treatmentOutcome = new TreatmentOutcome({
        patientId,
        treatmentId,
        symptoms,
        treatment,
        outcome,
        effectiveness: effectiveness || 'unknown',
        sideEffects: sideEffects || [],
        duration,
        recordedAt: new Date()
      });

      await treatmentOutcome.save();

      // Update treatment success rates
      await this.updateTreatmentSuccessRates(treatment, outcome, effectiveness);

      // Retrain models if we have enough new data
      const recentOutcomes = await TreatmentOutcome.countDocuments({
        recordedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      });

      if (recentOutcomes >= 100) {
        await this.scheduleModelRetraining();
      }

      return {
        success: true,
        outcomeRecorded: true,
        learningTriggered: recentOutcomes >= 100
      };

    } catch (error) {
      console.error('Outcome learning error:', error);
      throw error;
    }
  }

  /**
   * Get Model Performance Metrics
   */
  async getModelPerformance() {
    try {
      return {
        healthRisk: await this.getHealthRiskModelMetrics(),
        treatmentRecommendation: await this.getTreatmentModelMetrics(),
        vitalTrends: await this.getVitalTrendModelMetrics(),
        lastUpdated: new Date(),
        totalPredictions: await this.getTotalPredictions(),
        accuracy: await this.getOverallAccuracy()
      };
    } catch (error) {
      console.error('Performance metrics error:', error);
      throw error;
    }
  }

  // Helper Methods

  /**
   * Prepare Health Risk Features
   */
  prepareHealthRiskFeatures(patientData) {
    const { age, vitals, medicalHistory, lifestyle } = patientData;
    
    return [
      age || 0,
      vitals?.bloodPressure?.systolic || 120,
      vitals?.bloodPressure?.diastolic || 80,
      vitals?.heartRate?.value || 70,
      vitals?.weight?.value || 70,
      vitals?.height?.value || 170,
      vitals?.bmi?.value || 22,
      vitals?.bloodSugar?.value || 100,
      vitals?.temperature?.value || 36.5,
      vitals?.oxygenSaturation?.value || 98,
      medicalHistory?.diabetes ? 1 : 0,
      medicalHistory?.hypertension ? 1 : 0,
      medicalHistory?.heartDisease ? 1 : 0,
      lifestyle?.smoking ? 1 : 0,
      lifestyle?.exercise || 0
    ];
  }

  /**
   * Prepare Treatment Features
   */
  prepareTreatmentFeatures(requestData) {
    const { symptoms, patientProfile, vitalSigns } = requestData;
    
    const symptomVector = this.encodeSymptoms(symptoms);
    const profileVector = this.encodePatientProfile(patientProfile);
    const vitalVector = this.encodeVitalSigns(vitalSigns);
    
    return [...symptomVector, ...profileVector, ...vitalVector];
  }

  /**
   * Encode Symptoms as Vector
   */
  encodeSymptoms(symptoms) {
    const commonSymptoms = [
      'fever', 'cough', 'headache', 'nausea', 'fatigue',
      'chest_pain', 'shortness_of_breath', 'dizziness',
      'abdominal_pain', 'muscle_pain'
    ];

    return commonSymptoms.map(symptom => 
      symptoms.some(s => s.toLowerCase().includes(symptom)) ? 1 : 0
    );
  }

  /**
   * Encode Patient Profile
   */
  encodePatientProfile(profile) {
    return [
      profile.age || 0,
      profile.gender === 'male' ? 1 : 0,
      profile.weight || 70,
      profile.height || 170,
      profile.chronicConditions?.length || 0
    ];
  }

  /**
   * Encode Vital Signs
   */
  encodeVitalSigns(vitals) {
    if (!vitals) return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    
    return [
      vitals.bloodPressure?.systolic || 120,
      vitals.bloodPressure?.diastolic || 80,
      vitals.heartRate?.value || 70,
      vitals.temperature?.value || 36.5,
      vitals.respiratoryRate || 16,
      vitals.oxygenSaturation?.value || 98,
      vitals.bloodSugar?.value || 100,
      vitals.weight?.value || 70,
      vitals.height?.value || 170,
      vitals.bmi?.value || 22
    ];
  }

  /**
   * Find Possible Conditions
   */
  async findPossibleConditions(symptoms) {
    try {
      // Query medical knowledge base
      const conditions = await MedicalKnowledge.find({
        symptoms: { $in: symptoms }
      }).limit(10);

      // Calculate similarity scores
      return conditions.map(condition => ({
        name: condition.name,
        probability: this.calculateSymptomProbability(symptoms, condition.symptoms),
        severity: condition.severity,
        description: condition.description,
        commonTreatments: condition.treatments
      })).sort((a, b) => b.probability - a.probability);

    } catch (error) {
      console.error('Find possible conditions error:', error);
      return [];
    }
  }

  /**
   * Calculate Symptom Probability
   */
  calculateSymptomProbability(patientSymptoms, conditionSymptoms) {
    const matchingSymptoms = patientSymptoms.filter(symptom =>
      conditionSymptoms.some(cs => 
        cs.toLowerCase().includes(symptom.toLowerCase()) ||
        symptom.toLowerCase().includes(cs.toLowerCase())
      )
    );

    return matchingSymptoms.length / conditionSymptoms.length;
  }

  /**
   * Calculate Urgency Level
   */
  calculateUrgencyLevel(symptoms, severity, duration) {
    const urgentSymptoms = [
      'chest pain', 'difficulty breathing', 'severe headache',
      'high fever', 'severe abdominal pain', 'confusion',
      'severe bleeding', 'loss of consciousness'
    ];

    const hasUrgentSymptom = symptoms.some(symptom =>
      urgentSymptoms.some(urgent => 
        symptom.toLowerCase().includes(urgent.toLowerCase())
      )
    );

    if (hasUrgentSymptom || severity === 'severe') return 'high';
    if (severity === 'moderate' || duration === 'chronic') return 'medium';
    return 'low';
  }

  /**
   * Identify Red Flags
   */
  identifyRedFlags(symptoms) {
    const redFlagSymptoms = [
      'chest pain with shortness of breath',
      'severe headache with vision changes',
      'high fever with stiff neck',
      'severe abdominal pain',
      'difficulty breathing',
      'loss of consciousness',
      'severe bleeding'
    ];

    return symptoms.filter(symptom =>
      redFlagSymptoms.some(redFlag =>
        symptom.toLowerCase().includes(redFlag.toLowerCase())
      )
    );
  }

  /**
   * Determine Specialist Referral
   */
  determineSpecialistReferral(possibleConditions) {
    const specialistMap = {
      'cardiovascular': 'Cardiologist',
      'respiratory': 'Pulmonologist',
      'neurological': 'Neurologist',
      'gastrointestinal': 'Gastroenterologist',
      'endocrine': 'Endocrinologist',
      'psychiatric': 'Psychiatrist',
      'dermatological': 'Dermatologist'
    };

    const topCondition = possibleConditions[0];
    if (topCondition && specialistMap[topCondition.category]) {
      return {
        recommended: true,
        specialist: specialistMap[topCondition.category],
        reason: `Based on symptoms suggesting ${topCondition.name}`
      };
    }

    return { recommended: false };
  }

  /**
   * Get Medication Recommendations
   */
  async getMedicationRecommendations(data) {
    try {
      const { symptoms, patientProfile, contraindications } = data;

      // Use Gemini AI for safe medication recommendations
      const geminiMedRecommendations = await geminiAIService.getMedicationGuidance({
        symptoms,
        patientProfile,
        allergies: contraindications
      });

      return {
        overTheCounter: geminiMedRecommendations.otc || [],
        prescriptionNeeded: geminiMedRecommendations.prescription || [],
        warnings: geminiMedRecommendations.warnings || [],
        interactions: geminiMedRecommendations.interactions || [],
        disclaimer: "Always consult with a healthcare provider before taking any medication."
      };

    } catch (error) {
      console.error('Medication recommendation error:', error);
      return {
        error: 'Unable to provide medication recommendations',
        disclaimer: "Please consult with a healthcare provider for medication advice."
      };
    }
  }

  /**
   * Get Lifestyle Recommendations
   */
  async getLifestyleRecommendations(data) {
    const { symptoms, patientProfile, healthHistory } = data;

    const recommendations = {
      diet: [],
      exercise: [],
      sleep: [],
      stress: [],
      general: []
    };

    // Basic lifestyle recommendations based on common conditions
    if (symptoms.includes('high blood pressure')) {
      recommendations.diet.push('Reduce sodium intake');
      recommendations.exercise.push('30 minutes moderate exercise daily');
    }

    if (symptoms.includes('diabetes')) {
      recommendations.diet.push('Monitor carbohydrate intake');
      recommendations.exercise.push('Regular physical activity');
    }

    if (symptoms.includes('stress') || symptoms.includes('anxiety')) {
      recommendations.stress.push('Practice relaxation techniques');
      recommendations.sleep.push('Maintain regular sleep schedule');
    }

    return recommendations;
  }

  /**
   * Prepare Time Series Data
   */
  prepareTimeSeriesData(healthRecords) {
    const sortedRecords = healthRecords.sort((a, b) => 
      new Date(a.recordDate) - new Date(b.recordDate)
    );

    return sortedRecords.slice(-30).map(record => [
      record.vitals.bloodPressure?.systolic || 120,
      record.vitals.bloodPressure?.diastolic || 80,
      record.vitals.heartRate?.value || 70,
      record.vitals.weight?.value || 70,
      record.vitals.temperature?.value || 36.5,
      record.vitals.bloodSugar?.value || 100,
      record.vitals.oxygenSaturation?.value || 98,
      record.healthScore || 75
    ]);
  }

  /**
   * Initialize Medical Knowledge Base
   */
  async initializeMedicalKnowledge() {
    try {
      // Load medical knowledge from datasets
      const knowledgeCount = await MedicalKnowledge.countDocuments();
      
      if (knowledgeCount === 0) {
        console.log('Loading initial medical knowledge...');
        await medicalDatasetService.loadMedicalDatasets();
      }
    } catch (error) {
      console.error('Medical knowledge initialization error:', error);
    }
  }

  /**
   * Load Symptom Embeddings
   */
  async loadSymptomEmbeddings() {
    // In a real implementation, this would load pre-trained embeddings
    // For now, return a basic mapping
    return {
      'fever': [1, 0, 0, 1, 0],
      'cough': [0, 1, 0, 0, 1],
      'headache': [0, 0, 1, 1, 0],
      'nausea': [1, 1, 0, 0, 0],
      'fatigue': [0, 1, 1, 0, 1]
    };
  }

  /**
   * Load Condition Mappings
   */
  async loadConditionMappings() {
    return {
      'flu': ['fever', 'cough', 'fatigue', 'body aches'],
      'migraine': ['headache', 'nausea', 'light sensitivity'],
      'hypertension': ['headache', 'dizziness', 'chest pain'],
      'diabetes': ['frequent urination', 'excessive thirst', 'fatigue']
    };
  }

  /**
   * Get Treatment Categories
   */
  async getTreatmentCategories() {
    return [
      'rest_and_hydration',
      'over_the_counter_medication',
      'prescription_medication',
      'lifestyle_changes',
      'physical_therapy',
      'specialist_consultation',
      'emergency_care',
      'monitoring_and_followup',
      'alternative_medicine',
      'surgical_intervention'
    ];
  }

  /**
   * Rank Treatments
   */
  rankTreatments(scores, categories) {
    return categories
      .map((category, index) => ({
        category,
        score: scores[index],
        confidence: Math.round(scores[index] * 100)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }
}

// Create and export singleton instance
const aiModelService = new AIModelService();

module.exports = aiModelService;
