import { healthAPI, geminiAPI, appointmentsAPI, uploadAPI, apiUtils } from './api';
import authService from './authservice';

// Health data types and constants
const VITAL_SIGNS_TYPES = {
  BLOOD_PRESSURE: 'blood_pressure',
  HEART_RATE: 'heart_rate',
  TEMPERATURE: 'temperature',
  WEIGHT: 'weight',
  HEIGHT: 'height',
  OXYGEN_SATURATION: 'oxygen_saturation',
  BLOOD_SUGAR: 'blood_sugar',
  RESPIRATORY_RATE: 'respiratory_rate',
  BMI: 'bmi',
  CHOLESTEROL: 'cholesterol',
  BLOOD_PRESSURE_SYSTOLIC: 'blood_pressure_systolic',
  BLOOD_PRESSURE_DIASTOLIC: 'blood_pressure_diastolic'
};

const HEALTH_RECORD_TYPES = {
  MEDICAL_HISTORY: 'medical_history',
  DIAGNOSIS: 'diagnosis',
  TREATMENT: 'treatment',
  PRESCRIPTION: 'prescription',
  LAB_RESULT: 'lab_result',
  IMAGING: 'imaging',
  VACCINATION: 'vaccination',
  SURGERY: 'surgery',
  ALLERGY: 'allergy',
  FAMILY_HISTORY: 'family_history',
  LIFESTYLE: 'lifestyle',
  MENTAL_HEALTH: 'mental_health'
};

const SYMPTOM_CATEGORIES = {
  GENERAL: 'general',
  CARDIOVASCULAR: 'cardiovascular',
  RESPIRATORY: 'respiratory',
  NEUROLOGICAL: 'neurological',
  GASTROINTESTINAL: 'gastrointestinal',
  MUSCULOSKELETAL: 'musculoskeletal',
  DERMATOLOGICAL: 'dermatological',
  PSYCHOLOGICAL: 'psychological',
  REPRODUCTIVE: 'reproductive',
  ENDOCRINE: 'endocrine',
  UROLOGICAL: 'urological',
  OPHTHALMOLOGICAL: 'ophthalmological',
  ENT: 'ent'
};

const SYMPTOM_SEVERITY = {
  MILD: { level: 1, label: 'Mild', color: '#10b981' },
  MODERATE: { level: 2, label: 'Moderate', color: '#f59e0b' },
  SEVERE: { level: 3, label: 'Severe', color: '#ef4444' },
  CRITICAL: { level: 4, label: 'Critical', color: '#dc2626' }
};

const RISK_LEVELS = {
  LOW: { level: 'low', score: 1, color: '#10b981', priority: 1 },
  MODERATE: { level: 'moderate', score: 2, color: '#eab308', priority: 2 },
  HIGH: { level: 'high', score: 3, color: '#f97316', priority: 3 },
  CRITICAL: { level: 'critical', score: 4, color: '#ef4444', priority: 4 }
};

const MEDICATION_STATUS = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  DISCONTINUED: 'discontinued',
  COMPLETED: 'completed'
};

const CONSULTATION_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  PAUSED: 'paused'
};

// Normal ranges for vital signs
const NORMAL_RANGES = {
  [VITAL_SIGNS_TYPES.BLOOD_PRESSURE]: {
    systolic: { min: 90, max: 120, unit: 'mmHg', optimal: 110 },
    diastolic: { min: 60, max: 80, unit: 'mmHg', optimal: 70 }
  },
  [VITAL_SIGNS_TYPES.HEART_RATE]: { min: 60, max: 100, unit: 'bpm', optimal: 70 },
  [VITAL_SIGNS_TYPES.TEMPERATURE]: { min: 36.1, max: 37.2, unit: '°C', optimal: 36.7 },
  [VITAL_SIGNS_TYPES.OXYGEN_SATURATION]: { min: 95, max: 100, unit: '%', optimal: 98 },
  [VITAL_SIGNS_TYPES.BLOOD_SUGAR]: { 
    fasting: { min: 70, max: 100, unit: 'mg/dL', optimal: 85 },
    random: { min: 70, max: 140, unit: 'mg/dL', optimal: 110 }
  },
  [VITAL_SIGNS_TYPES.RESPIRATORY_RATE]: { min: 12, max: 20, unit: '/min', optimal: 16 },
  [VITAL_SIGNS_TYPES.BMI]: { 
    underweight: { min: 0, max: 18.5 },
    normal: { min: 18.5, max: 24.9 },
    overweight: { min: 25, max: 29.9 },
    obese: { min: 30, max: 50 }
  }
};

// Health metrics scoring
const HEALTH_SCORE_WEIGHTS = {
  vitalSigns: 0.4,
  symptoms: 0.2,
  medicationAdherence: 0.15,
  lifestyle: 0.1,
  mentalHealth: 0.1,
  preventiveCare: 0.05
};

class HealthService {
  constructor() {
    this.cache = new Map();
    this.listeners = [];
    this.aiModelCache = new Map();
    this.realTimeData = new Map();
    this.healthAlerts = [];
    this.syncQueue = [];
    
    // Initialize service
    this.initialize();
  }

  // ============================================================================
  // INITIALIZATION & SETUP
  // ============================================================================

  /**
   * Initialize health service
   */
  async initialize() {
    try {
      // Set up real-time data monitoring
      this.startRealTimeMonitoring();
      
      // Initialize AI model cache
      await this.initializeAIModels();
      
      // Set up periodic health analysis
      this.startPeriodicHealthAnalysis();
      
    } catch (error) {
      console.warn('Health service initialization failed:', error);
    }
  }

  /**
   * Start real-time health monitoring
   */
  startRealTimeMonitoring() {
    // Monitor vital signs changes
    setInterval(() => {
      this.processRealTimeData();
    }, 30000); // Every 30 seconds
    
    // Process sync queue
    setInterval(() => {
      this.processSyncQueue();
    }, 60000); // Every minute
  }

  /**
   * Initialize AI models for health analysis
   */
  async initializeAIModels() {
    try {
      // Pre-load commonly used AI models
      const models = ['symptom_analyzer', 'risk_assessor', 'treatment_recommender'];
      
      for (const model of models) {
        this.aiModelCache.set(model, {
          loaded: true,
          lastUsed: Date.now()
        });
      }
    } catch (error) {
      console.warn('AI model initialization failed:', error);
    }
  }

  /**
   * Start periodic health analysis
   */
  startPeriodicHealthAnalysis() {
    // Run comprehensive health analysis daily
    setInterval(() => {
      if (authService.isAuthenticated()) {
        this.runPeriodicHealthAnalysis();
      }
    }, 24 * 60 * 60 * 1000); // Every 24 hours
  }

  // ============================================================================
  // HEALTH RECORDS MANAGEMENT
  // ============================================================================

  /**
   * Get health records
   */
  async getHealthRecords(filters = {}) {
    try {
      const {
        type,
        startDate,
        endDate,
        category,
        sortBy = 'date',
        sortOrder = 'desc',
        limit = 50,
        offset = 0
      } = filters;

      const cacheKey = `health_records_${JSON.stringify(filters)}`;
      
      // Check cache
      if (this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey);
        if (Date.now() - cached.timestamp < 5 * 60 * 1000) {
          return cached.data;
        }
      }

      const params = {
        ...(type && { type }),
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        ...(category && { category }),
        sortBy,
        sortOrder,
        limit,
        offset
      };

      const records = await healthAPI.getHealthRecords(params);

      // Enrich records with additional analysis
      const enrichedRecords = await Promise.all(
        records.map(async (record) => {
          try {
            return {
              ...record,
              riskLevel: await this.calculateRecordRiskLevel(record),
              relatedSymptoms: await this.findRelatedSymptoms(record),
              aiInsights: await this.generateRecordInsights(record)
            };
          } catch (enrichmentError) {
            console.warn(`Failed to enrich record ${record.id}:`, enrichmentError);
            return record;
          }
        })
      );

      // Cache results
      this.cache.set(cacheKey, {
        data: enrichedRecords,
        timestamp: Date.now()
      });

      return enrichedRecords;

    } catch (error) {
      throw new Error(`Failed to fetch health records: ${error.message}`);
    }
  }

  /**
   * Add health record
   */
  async addHealthRecord(recordData) {
    try {
      const {
        type,
        title,
        description,
        date = new Date().toISOString(),
        category,
        severity,
        symptoms = [],
        attachments = [],
        medications = [],
        doctorNotes = '',
        followUpRequired = false,
        privateNotes = ''
      } = recordData;

      // Validate required fields
      if (!type || !title) {
        throw new Error('Record type and title are required');
      }

      // AI-enhanced record processing
      const aiAnalysis = await this.analyzeNewRecord(recordData);

      const recordToSave = {
        type,
        title,
        description,
        date,
        category,
        severity,
        symptoms,
        attachments,
        medications,
        doctorNotes,
        followUpRequired,
        privateNotes,
        aiAnalysis,
        userId: authService.currentUser?.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const savedRecord = await healthAPI.addHealthRecord(recordToSave);

      // Trigger health analysis update
      setTimeout(() => {
        this.updateHealthAnalysis();
      }, 1000);

      // Clear relevant cache
      this.clearCache(['health_records', 'health_trends', 'health_analysis']);

      // Notify listeners
      this.notifyListeners('record_added', savedRecord);

      return savedRecord;

    } catch (error) {
      throw new Error(`Failed to add health record: ${error.message}`);
    }
  }

  /**
   * Update health record
   */
  async updateHealthRecord(recordId, updateData) {
    try {
      const updatedRecord = await healthAPI.updateHealthRecord(recordId, {
        ...updateData,
        updatedAt: new Date().toISOString()
      });

      // Clear cache
      this.clearCache(['health_records']);

      // Notify listeners
      this.notifyListeners('record_updated', updatedRecord);

      return updatedRecord;

    } catch (error) {
      throw new Error(`Failed to update health record: ${error.message}`);
    }
  }

  /**
   * Delete health record
   */
  async deleteHealthRecord(recordId) {
    try {
      await healthAPI.deleteHealthRecord(recordId);

      // Clear cache
      this.clearCache(['health_records']);

      // Notify listeners
      this.notifyListeners('record_deleted', { recordId });

    } catch (error) {
      throw new Error(`Failed to delete health record: ${error.message}`);
    }
  }

  // ============================================================================
  // VITAL SIGNS MANAGEMENT
  // ============================================================================

  /**
   * Add vital signs
   */
  async addVitalSigns(vitalSignsData) {
    try {
      const {
        bloodPressure,
        heartRate,
        temperature,
        weight,
        height,
        oxygenSaturation,
        bloodSugar,
        respiratoryRate,
        notes = '',
        measuredAt = new Date().toISOString()
      } = vitalSignsData;

      // Calculate derived metrics
      const derivedMetrics = this.calculateDerivedMetrics(vitalSignsData);

      const vitalSignsToSave = {
        bloodPressure,
        heartRate,
        temperature,
        weight,
        height,
        oxygenSaturation,
        bloodSugar,
        respiratoryRate,
        ...derivedMetrics,
        notes,
        measuredAt,
        userId: authService.currentUser?.id,
        createdAt: new Date().toISOString()
      };

      // AI analysis of vital signs
      const aiAnalysis = await this.analyzeVitalSigns(vitalSignsToSave);
      vitalSignsToSave.aiAnalysis = aiAnalysis;

      const savedVitalSigns = await healthAPI.addVitalSigns(vitalSignsToSave);

      // Check for alerts
      const alerts = this.checkVitalSignsAlerts(savedVitalSigns);
      if (alerts.length > 0) {
        this.processHealthAlerts(alerts);
      }

      // Update real-time data
      this.updateRealTimeVitalSigns(savedVitalSigns);

      // Clear cache
      this.clearCache(['vital_signs', 'health_trends']);

      // Notify listeners
      this.notifyListeners('vital_signs_added', savedVitalSigns);

      return savedVitalSigns;

    } catch (error) {
      throw new Error(`Failed to add vital signs: ${error.message}`);
    }
  }

  /**
   * Get vital signs history
   */
  async getVitalSigns(filters = {}) {
    try {
      const {
        type,
        startDate,
        endDate,
        limit = 100,
        includeAnalysis = true
      } = filters;

      const cacheKey = `vital_signs_${JSON.stringify(filters)}`;
      
      if (this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey);
        if (Date.now() - cached.timestamp < 2 * 60 * 1000) {
          return cached.data;
        }
      }

      const params = {
        ...(type && { type }),
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        limit,
        includeAnalysis
      };

      const vitalSigns = await healthAPI.getVitalSigns(params);

      // Add trend analysis
      const enrichedData = this.addVitalSignsTrends(vitalSigns);

      this.cache.set(cacheKey, {
        data: enrichedData,
        timestamp: Date.now()
      });

      return enrichedData;

    } catch (error) {
      throw new Error(`Failed to fetch vital signs: ${error.message}`);
    }
  }

  /**
   * Calculate derived metrics from vital signs
   */
  calculateDerivedMetrics(vitalSigns) {
    const derived = {};

    // Calculate BMI
    if (vitalSigns.weight && vitalSigns.height) {
      const heightInMeters = vitalSigns.height / 100;
      derived.bmi = Math.round((vitalSigns.weight / (heightInMeters * heightInMeters)) * 10) / 10;
    }

    // Calculate Mean Arterial Pressure (MAP)
    if (vitalSigns.bloodPressure?.systolic && vitalSigns.bloodPressure?.diastolic) {
      const { systolic, diastolic } = vitalSigns.bloodPressure;
      derived.meanArterialPressure = Math.round(((2 * diastolic) + systolic) / 3);
    }

    // Calculate Body Surface Area (BSA)
    if (vitalSigns.weight && vitalSigns.height) {
      derived.bodySurfaceArea = Math.round(
        Math.sqrt((vitalSigns.weight * vitalSigns.height) / 3600) * 100
      ) / 100;
    }

    return derived;
  }

  /**
   * Analyze vital signs with AI
   */
  async analyzeVitalSigns(vitalSigns) {
    try {
      const analysis = await geminiAPI.analyzeHealthWithAI({
        type: 'vital_signs',
        data: vitalSigns,
        normalRanges: NORMAL_RANGES,
        patientHistory: await this.getPatientHealthSummary()
      });

      return {
        overallStatus: analysis.overallStatus,
        abnormalValues: analysis.abnormalValues,
        riskFactors: analysis.riskFactors,
        recommendations: analysis.recommendations,
        alertLevel: analysis.alertLevel
      };

    } catch (error) {
      console.warn('AI vital signs analysis failed:', error);
      return this.getBasicVitalSignsAnalysis(vitalSigns);
    }
  }

  /**
   * Get basic vital signs analysis (fallback)
   */
  getBasicVitalSignsAnalysis(vitalSigns) {
    const analysis = {
      overallStatus: 'normal',
      abnormalValues: [],
      riskFactors: [],
      recommendations: [],
      alertLevel: 'none'
    };

    // Check each vital sign against normal ranges
    Object.entries(vitalSigns).forEach(([key, value]) => {
      if (value && NORMAL_RANGES[key]) {
        const range = NORMAL_RANGES[key];
        
        if (key === VITAL_SIGNS_TYPES.BLOOD_PRESSURE && value.systolic && value.diastolic) {
          if (value.systolic > range.systolic.max || value.diastolic > range.diastolic.max) {
            analysis.abnormalValues.push({
              type: key,
              value: `${value.systolic}/${value.diastolic}`,
              status: 'high',
              concern: 'hypertension'
            });
            analysis.overallStatus = 'concerning';
          }
        } else if (typeof value === 'number') {
          if (value > range.max) {
            analysis.abnormalValues.push({
              type: key,
              value,
              status: 'high',
              range: `${range.min}-${range.max} ${range.unit}`
            });
          } else if (value < range.min) {
            analysis.abnormalValues.push({
              type: key,
              value,
              status: 'low',
              range: `${range.min}-${range.max} ${range.unit}`
            });
          }
        }
      }
    });

    if (analysis.abnormalValues.length > 0) {
      analysis.overallStatus = 'needs_attention';
      analysis.alertLevel = 'medium';
    }

    return analysis;
  }

  // ============================================================================
  // SYMPTOM MANAGEMENT & ANALYSIS
  // ============================================================================

  /**
   * Analyze symptoms with AI
   */
  async analyzeSymptoms(symptomsData) {
    try {
      const {
        symptoms,
        duration,
        severity,
        triggers = [],
        relievingFactors = [],
        associatedSymptoms = [],
        patientHistory = null
      } = symptomsData;

      // Get patient context
      const patientContext = patientHistory || await this.getPatientHealthSummary();

      const analysisData = {
        symptoms,
        duration,
        severity,
        triggers,
        relievingFactors,
        associatedSymptoms,
        patientContext,
        vitalSigns: await this.getLatestVitalSigns(),
        medications: await this.getCurrentMedications(),
        timestamp: new Date().toISOString()
      };

      const analysis = await geminiAPI.analyzeSymptoms(analysisData);

      // Enrich analysis with additional insights
      const enrichedAnalysis = {
        ...analysis,
        riskScore: this.calculateSymptomRiskScore(symptoms, severity),
        urgencyLevel: this.determineUrgencyLevel(analysis),
        recommendedActions: this.getRecommendedActions(analysis),
        followUpNeeded: this.assessFollowUpNeed(analysis),
        relatedConditions: await this.findRelatedConditions(symptoms)
      };

      // Store analysis for future reference
      await this.storeSymptomAnalysis(enrichedAnalysis);

      return enrichedAnalysis;

    } catch (error) {
      throw new Error(`Failed to analyze symptoms: ${error.message}`);
    }
  }

  /**
   * Calculate symptom risk score
   */
  calculateSymptomRiskScore(symptoms, severity) {
    let baseScore = 0;
    
    // Base score from severity
    switch (severity) {
      case SYMPTOM_SEVERITY.MILD.level:
        baseScore = 1;
        break;
      case SYMPTOM_SEVERITY.MODERATE.level:
        baseScore = 2;
        break;
      case SYMPTOM_SEVERITY.SEVERE.level:
        baseScore = 3;
        break;
      case SYMPTOM_SEVERITY.CRITICAL.level:
        baseScore = 4;
        break;
    }

    // Adjust for symptom combination
    const highRiskSymptoms = ['chest_pain', 'difficulty_breathing', 'severe_headache', 'loss_of_consciousness'];
    const hasHighRiskSymptoms = symptoms.some(symptom => 
      highRiskSymptoms.includes(symptom.name?.toLowerCase())
    );

    if (hasHighRiskSymptoms) {
      baseScore += 1;
    }

    // Multiple symptoms increase risk
    if (symptoms.length > 3) {
      baseScore += 0.5;
    }

    return Math.min(baseScore, 4); // Cap at 4
  }

  /**
   * Determine urgency level
   */
  determineUrgencyLevel(analysis) {
    const { possibleConditions = [], riskFactors = [] } = analysis;
    
    const emergencyKeywords = [
      'heart attack', 'stroke', 'anaphylaxis', 'sepsis', 
      'pulmonary embolism', 'acute abdomen'
    ];
    
    const urgentKeywords = [
      'pneumonia', 'appendicitis', 'kidney stones', 
      'severe infection', 'fracture'
    ];

    // Check for emergency conditions
    const hasEmergencyCondition = possibleConditions.some(condition =>
      emergencyKeywords.some(keyword => 
        condition.name?.toLowerCase().includes(keyword.toLowerCase())
      )
    );

    if (hasEmergencyCondition) {
      return 'emergency';
    }

    // Check for urgent conditions
    const hasUrgentCondition = possibleConditions.some(condition =>
      urgentKeywords.some(keyword => 
        condition.name?.toLowerCase().includes(keyword.toLowerCase())
      )
    );

    if (hasUrgentCondition || riskFactors.length > 2) {
      return 'urgent';
    }

    return 'routine';
  }

  /**
   * Get recommended actions based on analysis
   */
  getRecommendedActions(analysis) {
    const actions = [];
    const { urgencyLevel, possibleConditions = [] } = analysis;

    switch (urgencyLevel) {
      case 'emergency':
        actions.push({
          action: 'seek_immediate_care',
          description: 'Seek emergency medical attention immediately',
          priority: 'critical',
          timeframe: 'immediately'
        });
        break;
        
      case 'urgent':
        actions.push({
          action: 'schedule_urgent_appointment',
          description: 'Schedule an urgent appointment with your healthcare provider',
          priority: 'high',
          timeframe: 'within 24 hours'
        });
        break;
        
      default:
        actions.push({
          action: 'monitor_symptoms',
          description: 'Monitor symptoms and schedule routine appointment if they persist',
          priority: 'normal',
          timeframe: 'within 1-2 weeks'
        });
    }

    // Add condition-specific actions
    possibleConditions.forEach(condition => {
      if (condition.recommendedActions) {
        actions.push(...condition.recommendedActions);
      }
    });

    return actions;
  }

  // ============================================================================
  // AI CONSULTATION SYSTEM
  // ============================================================================

  /**
   * Start AI consultation
   */
  async startAIConsultation(consultationData) {
    try {
      const {
        symptoms = [],
        chiefComplaint,
        currentMedications = [],
        allergies = [],
        medicalHistory = [],
        urgencyLevel = 'routine'
      } = consultationData;

      // Get comprehensive patient context
      const patientContext = await this.getComprehensivePatientContext();

      const consultation = {
        id: `consultation_${Date.now()}`,
        userId: authService.currentUser?.id,
        symptoms,
        chiefComplaint,
        currentMedications,
        allergies,
        medicalHistory,
        urgencyLevel,
        patientContext,
        startTime: new Date().toISOString(),
        status: CONSULTATION_STATUS.ACTIVE,
        messages: [],
        aiRecommendations: [],
        followUpActions: []
      };

      // Generate initial AI response
      const initialResponse = await geminiAPI.getAIConsultation({
        ...consultation,
        type: 'initial_assessment'
      });

      consultation.messages.push({
        id: `msg_${Date.now()}`,
        sender: 'ai',
        content: initialResponse.message,
        timestamp: new Date().toISOString(),
        type: 'initial_assessment'
      });

      if (initialResponse.recommendations) {
        consultation.aiRecommendations = initialResponse.recommendations;
      }

      // Store consultation
      await this.storeConsultation(consultation);

      // Notify listeners
      this.notifyListeners('consultation_started', consultation);

      return consultation;

    } catch (error) {
      throw new Error(`Failed to start AI consultation: ${error.message}`);
    }
  }

  /**
   * Send message in AI consultation
   */
  async sendConsultationMessage(consultationId, message, messageType = 'user') {
    try {
      const consultation = await this.getConsultation(consultationId);
      
      if (!consultation || consultation.status !== CONSULTATION_STATUS.ACTIVE) {
        throw new Error('Consultation not found or not active');
      }

      // Add user message
      const userMessage = {
        id: `msg_${Date.now()}`,
        sender: 'user',
        content: message,
        timestamp: new Date().toISOString(),
        type: messageType
      };

      consultation.messages.push(userMessage);

      // Get AI response
      const aiResponse = await geminiAPI.getAIConsultation({
        ...consultation,
        newMessage: userMessage,
        type: 'conversation'
      });

      // Add AI response
      const aiMessage = {
        id: `msg_${Date.now() + 1}`,
        sender: 'ai',
        content: aiResponse.message,
        timestamp: new Date().toISOString(),
        type: 'response',
        analysis: aiResponse.analysis,
        recommendations: aiResponse.recommendations
      };

      consultation.messages.push(aiMessage);

      // Update consultation with new recommendations
      if (aiResponse.recommendations) {
        consultation.aiRecommendations.push(...aiResponse.recommendations);
      }

      if (aiResponse.followUpActions) {
        consultation.followUpActions.push(...aiResponse.followUpActions);
      }

      // Update last activity
      consultation.lastActivity = new Date().toISOString();

      // Store updated consultation
      await this.updateConsultation(consultationId, consultation);

      // Notify listeners
      this.notifyListeners('consultation_message', {
        consultationId,
        userMessage,
        aiMessage
      });

      return {
        userMessage,
        aiMessage,
        recommendations: aiResponse.recommendations,
        followUpActions: aiResponse.followUpActions
      };

    } catch (error) {
      throw new Error(`Failed to send consultation message: ${error.message}`);
    }
  }

  /**
   * End AI consultation
   */
  async endConsultation(consultationId, summary = '') {
    try {
      const consultation = await this.getConsultation(consultationId);
      
      if (!consultation) {
        throw new Error('Consultation not found');
      }

      // Generate consultation summary if not provided
      if (!summary && consultation.messages.length > 0) {
        summary = await this.generateConsultationSummary(consultation);
      }

      const updatedConsultation = {
        ...consultation,
        status: CONSULTATION_STATUS.COMPLETED,
        endTime: new Date().toISOString(),
        summary,
        duration: this.calculateConsultationDuration(consultation)
      };

      // Store final consultation
      await this.updateConsultation(consultationId, updatedConsultation);

      // Process follow-up actions
      if (updatedConsultation.followUpActions.length > 0) {
        await this.processFollowUpActions(updatedConsultation.followUpActions);
      }

      // Update health records with consultation insights
      await this.updateHealthRecordsFromConsultation(updatedConsultation);

      // Notify listeners
      this.notifyListeners('consultation_ended', updatedConsultation);

      return updatedConsultation;

    } catch (error) {
      throw new Error(`Failed to end consultation: ${error.message}`);
    }
  }

  // ============================================================================
  // MEDICATION MANAGEMENT
  // ============================================================================

  /**
   * Get current medications
   */
  async getCurrentMedications() {
    try {
      const medications = await healthAPI.getMedications();
      
      // Filter active medications and enrich with additional data
      const activeMedications = medications
        .filter(med => med.status === MEDICATION_STATUS.ACTIVE)
        .map(med => ({
          ...med,
          adherenceScore: this.calculateMedicationAdherence(med),
          nextDose: this.calculateNextDose(med),
          daysRemaining: this.calculateDaysRemaining(med),
          interactions: this.checkMedicationInteractions(med, medications)
        }));

      return activeMedications;

    } catch (error) {
      throw new Error(`Failed to get current medications: ${error.message}`);
    }
  }

  /**
   * Add medication
   */
  async addMedication(medicationData) {
    try {
      const {
        name,
        dosage,
        frequency,
        route = 'oral',
        startDate = new Date().toISOString(),
        endDate,
        prescribedBy,
        indication,
        instructions = '',
        sideEffects = [],
        reminderEnabled = true,
        reminderTimes = []
      } = medicationData;

      // Check for drug interactions
      const currentMedications = await this.getCurrentMedications();
      const interactions = await this.checkDrugInteractions([
        ...currentMedications.map(med => med.name),
        name
      ]);

      const medication = {
        name,
        dosage,
        frequency,
        route,
        startDate,
        endDate,
        prescribedBy,
        indication,
        instructions,
        sideEffects,
        reminderEnabled,
        reminderTimes,
        status: MEDICATION_STATUS.ACTIVE,
        interactions: interactions.filter(interaction => 
          interaction.medications.includes(name)
        ),
        userId: authService.currentUser?.id,
        createdAt: new Date().toISOString()
      };

      const savedMedication = await healthAPI.addMedication(medication);

      // Set up medication reminders
      if (reminderEnabled && reminderTimes.length > 0) {
        await this.setupMedicationReminders(savedMedication);
      }

      // Clear cache
      this.clearCache(['medications']);

      // Notify listeners
      this.notifyListeners('medication_added', savedMedication);

      return savedMedication;

    } catch (error) {
      throw new Error(`Failed to add medication: ${error.message}`);
    }
  }

  /**
   * Record medication taken
   */
  async recordMedicationTaken(medicationId, takenAt = new Date().toISOString()) {
    try {
      const result = await healthAPI.recordMedicationTaken(medicationId, {
        takenAt,
        userId: authService.currentUser?.id
      });

      // Update adherence tracking
      await this.updateMedicationAdherence(medicationId, takenAt);

      // Notify listeners
      this.notifyListeners('medication_taken', {
        medicationId,
        takenAt,
        adherence: result.adherence
      });

      return result;

    } catch (error) {
      throw new Error(`Failed to record medication taken: ${error.message}`);
    }
  }

  /**
   * Check drug interactions
   */
  async checkDrugInteractions(medications) {
    try {
      const interactions = await geminiAPI.checkDrugInteractions(medications);
      
      return interactions.map(interaction => ({
        ...interaction,
        severityLevel: this.categorizeSeverity(interaction.severity),
        actionRequired: this.determineActionRequired(interaction),
        alternativeSuggestions: interaction.alternatives || []
      }));

    } catch (error) {
      console.warn('Drug interaction check failed:', error);
      return [];
    }
  }

  // ============================================================================
  // HEALTH ANALYTICS & INSIGHTS
  // ============================================================================

  /**
   * Get comprehensive health analysis
   */
  async getHealthAnalysis(timeframe = '30d') {
    try {
      const cacheKey = `health_analysis_${timeframe}`;
      
      if (this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey);
        if (Date.now() - cached.timestamp < 10 * 60 * 1000) {
          return cached.data;
        }
      }

      // Gather comprehensive health data
      const [
        vitalSigns,
        symptoms,
        medications,
        healthRecords,
        sleepData,
        activityData
      ] = await Promise.all([
        this.getVitalSigns({ timeframe }),
        this.getRecentSymptoms(timeframe),
        this.getCurrentMedications(),
        this.getHealthRecords({ timeframe }),
        this.getSleepData(timeframe),
        this.getActivityData(timeframe)
      ]);

      // AI-powered comprehensive analysis
      const analysis = await geminiAPI.analyzeHealthWithAI({
        vitalSigns,
        symptoms,
        medications,
        healthRecords,
        sleepData,
        activityData,
        timeframe,
        analysisType: 'comprehensive'
      });

      // Calculate health score
      const healthScore = this.calculateComprehensiveHealthScore({
        vitalSigns,
        symptoms,
        medications,
        sleepData,
        activityData
      });

      const comprehensiveAnalysis = {
        ...analysis,
        healthScore,
        trends: this.calculateHealthTrends({ vitalSigns, symptoms, timeframe }),
        riskFactors: this.identifyRiskFactors({ vitalSigns, symptoms, medications }),
        recommendations: this.generateHealthRecommendations(analysis),
        progressMetrics: this.calculateProgressMetrics(timeframe),
        alertsAndNotifications: this.generateHealthAlerts(analysis),
        timestamp: new Date().toISOString()
      };

      // Cache results
      this.cache.set(cacheKey, {
        data: comprehensiveAnalysis,
        timestamp: Date.now()
      });

      return comprehensiveAnalysis;

    } catch (error) {
      throw new Error(`Failed to get health analysis: ${error.message}`);
    }
  }

  /**
   * Calculate comprehensive health score
   */
  calculateComprehensiveHealthScore(healthData) {
    let totalScore = 0;
    let totalWeight = 0;

    // Vital signs score (40% weight)
    if (healthData.vitalSigns?.length > 0) {
      const vitalScore = this.calculateVitalSignsScore(healthData.vitalSigns);
      totalScore += vitalScore * HEALTH_SCORE_WEIGHTS.vitalSigns;
      totalWeight += HEALTH_SCORE_WEIGHTS.vitalSigns;
    }

    // Symptoms score (20% weight)
    const symptomsScore = this.calculateSymptomsScore(healthData.symptoms || []);
    totalScore += symptomsScore * HEALTH_SCORE_WEIGHTS.symptoms;
    totalWeight += HEALTH_SCORE_WEIGHTS.symptoms;

    // Medication adherence score (15% weight)
    if (healthData.medications?.length > 0) {
      const adherenceScore = this.calculateOverallAdherenceScore(healthData.medications);
      totalScore += adherenceScore * HEALTH_SCORE_WEIGHTS.medicationAdherence;
      totalWeight += HEALTH_SCORE_WEIGHTS.medicationAdherence;
    }

    // Lifestyle score (10% weight)
    if (healthData.sleepData || healthData.activityData) {
      const lifestyleScore = this.calculateLifestyleScore(healthData);
      totalScore += lifestyleScore * HEALTH_SCORE_WEIGHTS.lifestyle;
      totalWeight += HEALTH_SCORE_WEIGHTS.lifestyle;
    }

    // Final score calculation
    const finalScore = totalWeight > 0 ? Math.round((totalScore / totalWeight) * 100) : 50;

    return {
      overall: finalScore,
      category: this.getHealthScoreCategory(finalScore),
      breakdown: {
        vitalSigns: healthData.vitalSigns?.length > 0 ? this.calculateVitalSignsScore(healthData.vitalSigns) : null,
        symptoms: symptomsScore,
        medicationAdherence: healthData.medications?.length > 0 ? this.calculateOverallAdherenceScore(healthData.medications) : null,
        lifestyle: (healthData.sleepData || healthData.activityData) ? this.calculateLifestyleScore(healthData) : null
      }
    };
  }

    /**
   * Generate health predictions
   */
  async generateHealthPredictions(timeframe = '90d') {
    try {
      // Gather historical data for prediction modeling
      const historicalData = await this.getHistoricalHealthData(timeframe);
      
      const predictionData = {
        vitalSignsTrends: historicalData.vitalSigns,
        symptomPatterns: historicalData.symptoms,
        medicationEffectiveness: historicalData.medications,
        lifestyleFactors: historicalData.lifestyle,
        healthEvents: historicalData.healthEvents,
        timeframe: '30d', // Predict next 30 days
        predictionTypes: [
          'health_score_trend',
          'risk_assessment',
          'medication_adjustments',
          'lifestyle_recommendations',
          'preventive_care_needs'
        ]
      };

      const predictions = await geminiAPI.predictHealthOutcome(predictionData);

      return {
        predictions: predictions.predictions || [],
        confidence: predictions.confidence || 0,
        riskFactors: predictions.riskFactors || [],
        recommendations: predictions.recommendations || [],
        preventiveActions: predictions.preventiveActions || [],
        followUpNeeded: predictions.followUpNeeded || false,
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      throw new Error(`Failed to generate health predictions: ${error.message}`);
    }
  }

  /**
   * Get health trends
   */
  async getHealthTrends(timeframe = '30d') {
    try {
      const cacheKey = `health_trends_${timeframe}`;
      
      if (this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey);
        if (Date.now() - cached.timestamp < 5 * 60 * 1000) {
          return cached.data;
        }
      }

      const trends = await healthAPI.getHealthTrends(timeframe);
      
      // Enrich trends with AI insights
      const enrichedTrends = await this.enrichTrendsWithAI(trends);

      this.cache.set(cacheKey, {
        data: enrichedTrends,
        timestamp: Date.now()
      });

      return enrichedTrends;

    } catch (error) {
      throw new Error(`Failed to get health trends: ${error.message}`);
    }
  }

  /**
   * Generate health report
   */
  async generateHealthReport(reportParams) {
    try {
      const {
        timeframe = '30d',
        includeVitalSigns = true,
        includeSymptoms = true,
        includeMedications = true,
        includeAppointments = false,
        includePredictions = true,
        format = 'comprehensive'
      } = reportParams;

      // Gather all requested data
      const reportData = {};

      if (includeVitalSigns) {
        reportData.vitalSigns = await this.getVitalSigns({ timeframe });
      }

      if (includeSymptoms) {
        reportData.symptoms = await this.getRecentSymptoms(timeframe);
      }

      if (includeMedications) {
        reportData.medications = await this.getCurrentMedications();
        reportData.medicationAdherence = await this.getMedicationAdherence(timeframe);
      }

      if (includeAppointments) {
        reportData.appointments = await appointmentsAPI.getAppointments({
          timeframe,
          includeCompleted: true
        });
      }

      if (includePredictions) {
        reportData.predictions = await this.generateHealthPredictions();
      }

      // Generate comprehensive health analysis
      const analysis = await this.getHealthAnalysis(timeframe);
      reportData.analysis = analysis;

      // Generate report using AI
      const report = await geminiAPI.generateHealthReport({
        ...reportData,
        format,
        timeframe,
        patientInfo: await this.getPatientBasicInfo(),
        generatedAt: new Date().toISOString()
      });

      return {
        ...report,
        metadata: {
          generatedAt: new Date().toISOString(),
          timeframe,
          format,
          dataPoints: Object.keys(reportData).length,
          patientId: authService.currentUser?.id
        }
      };

    } catch (error) {
      throw new Error(`Failed to generate health report: ${error.message}`);
    }
  }

  // ============================================================================
  // HEALTH ALERTS & NOTIFICATIONS
  // ============================================================================

  /**
   * Check vital signs alerts
   */
  checkVitalSignsAlerts(vitalSigns) {
    const alerts = [];

    Object.entries(vitalSigns).forEach(([key, value]) => {
      if (value && NORMAL_RANGES[key]) {
        const range = NORMAL_RANGES[key];
        
        if (key === VITAL_SIGNS_TYPES.BLOOD_PRESSURE && value.systolic && value.diastolic) {
          // Hypertensive crisis
          if (value.systolic > 180 || value.diastolic > 120) {
            alerts.push({
              type: 'critical',
              category: 'vital_signs',
              message: 'Hypertensive crisis detected - seek immediate medical attention',
              vitalSign: key,
              value: `${value.systolic}/${value.diastolic}`,
              priority: 'critical',
              actionRequired: 'immediate_medical_attention'
            });
          }
          // High blood pressure
          else if (value.systolic > 140 || value.diastolic > 90) {
            alerts.push({
              type: 'warning',
              category: 'vital_signs',
              message: 'High blood pressure detected',
              vitalSign: key,
              value: `${value.systolic}/${value.diastolic}`,
              priority: 'high',
              actionRequired: 'consult_healthcare_provider'
            });
          }
        }
        
        // Other vital signs
        else if (typeof value === 'number') {
          if (key === VITAL_SIGNS_TYPES.OXYGEN_SATURATION && value < 90) {
            alerts.push({
              type: 'critical',
              category: 'vital_signs',
              message: 'Critically low oxygen saturation',
              vitalSign: key,
              value,
              priority: 'critical',
              actionRequired: 'immediate_medical_attention'
            });
          }
          else if (key === VITAL_SIGNS_TYPES.HEART_RATE) {
            if (value > 120 || value < 50) {
              alerts.push({
                type: 'warning',
                category: 'vital_signs',
                message: value > 120 ? 'High heart rate detected' : 'Low heart rate detected',
                vitalSign: key,
                value,
                priority: 'high',
                actionRequired: 'monitor_and_consult'
              });
            }
          }
          else if (key === VITAL_SIGNS_TYPES.TEMPERATURE) {
            if (value > 38.5) {
              alerts.push({
                type: 'warning',
                category: 'vital_signs',
                message: 'High fever detected',
                vitalSign: key,
                value,
                priority: 'high',
                actionRequired: 'monitor_and_consult'
              });
            }
          }
        }
      }
    });

    return alerts;
  }

  /**
   * Process health alerts
   */
  async processHealthAlerts(alerts) {
    try {
      for (const alert of alerts) {
        // Store alert
        this.healthAlerts.push({
          ...alert,
          id: `alert_${Date.now()}_${Math.random()}`,
          timestamp: new Date().toISOString(),
          acknowledged: false,
          userId: authService.currentUser?.id
        });

        // Send notifications based on priority
        if (alert.priority === 'critical') {
          await this.sendCriticalAlert(alert);
        } else if (alert.priority === 'high') {
          await this.sendHighPriorityAlert(alert);
        }

        // Log alert for tracking
        this.logHealthEvent('alert_generated', alert);
      }

      // Notify listeners
      this.notifyListeners('health_alerts', alerts);

    } catch (error) {
      console.warn('Failed to process health alerts:', error);
    }
  }

  /**
   * Send critical alert
   */
  async sendCriticalAlert(alert) {
    try {
      // This would integrate with notification service
      // For now, we'll just log and notify listeners
      console.warn('CRITICAL HEALTH ALERT:', alert);
      
      // In a real implementation, this would:
      // - Send push notifications
      // - Send SMS to emergency contacts
      // - Email healthcare providers
      // - Trigger emergency protocols if configured
      
      this.notifyListeners('critical_alert', alert);
    } catch (error) {
      console.error('Failed to send critical alert:', error);
    }
  }

  // ============================================================================
  // DATA SYNCHRONIZATION & REAL-TIME PROCESSING
  // ============================================================================

  /**
   * Process real-time health data
   */
  processRealTimeData() {
    try {
      // Process queued real-time data
      this.realTimeData.forEach((data, key) => {
        if (Date.now() - data.timestamp > 5 * 60 * 1000) {
          // Data older than 5 minutes, process it
          this.processDataPoint(key, data);
          this.realTimeData.delete(key);
        }
      });
    } catch (error) {
      console.warn('Real-time data processing failed:', error);
    }
  }

  /**
   * Update real-time vital signs
   */
  updateRealTimeVitalSigns(vitalSigns) {
    const key = `vital_signs_${Date.now()}`;
    this.realTimeData.set(key, {
      type: 'vital_signs',
      data: vitalSigns,
      timestamp: Date.now()
    });

    // Notify listeners immediately for critical values
    const alerts = this.checkVitalSignsAlerts(vitalSigns);
    if (alerts.some(alert => alert.priority === 'critical')) {
      this.processHealthAlerts(alerts);
    }
  }

  /**
   * Process sync queue
   */
  async processSyncQueue() {
    if (this.syncQueue.length === 0) return;

    try {
      const itemsToSync = this.syncQueue.splice(0, 10); // Process up to 10 items
      
      for (const item of itemsToSync) {
        await this.syncDataItem(item);
      }
    } catch (error) {
      console.warn('Sync queue processing failed:', error);
      // Re-add failed items to queue
      this.syncQueue.unshift(...itemsToSync);
    }
  }

  /**
   * Add item to sync queue
   */
  addToSyncQueue(item) {
    this.syncQueue.push({
      ...item,
      timestamp: Date.now(),
      attempts: 0
    });
  }

  /**
   * Sync data item
   */
  async syncDataItem(item) {
    try {
      switch (item.type) {
        case 'vital_signs':
          await healthAPI.addVitalSigns(item.data);
          break;
        case 'symptom':
          await this.storeSymptomData(item.data);
          break;
        case 'medication_taken':
          await healthAPI.recordMedicationTaken(item.medicationId, item.data);
          break;
        default:
          console.warn('Unknown sync item type:', item.type);
      }
    } catch (error) {
      item.attempts = (item.attempts || 0) + 1;
      if (item.attempts < 3) {
        // Retry up to 3 times
        this.syncQueue.push(item);
      }
      throw error;
    }
  }

  // ============================================================================
  // PERIODIC HEALTH ANALYSIS
  // ============================================================================

  /**
   * Run periodic health analysis
   */
  async runPeriodicHealthAnalysis() {
    try {
      console.log('Running periodic health analysis...');
      
      // Get comprehensive health analysis
      const analysis = await this.getHealthAnalysis('7d');
      
      // Check for significant changes or concerns
      const concerns = this.identifyHealthConcerns(analysis);
      
      if (concerns.length > 0) {
        await this.processHealthConcerns(concerns);
      }
      
      // Update health predictions
      await this.updateHealthPredictions();
      
      // Generate preventive care recommendations
      const preventiveCare = await this.generatePreventiveCareRecommendations();
      
      if (preventiveCare.recommendations.length > 0) {
        this.notifyListeners('preventive_care_recommendations', preventiveCare);
      }
      
      console.log('Periodic health analysis completed');
      
    } catch (error) {
      console.warn('Periodic health analysis failed:', error);
    }
  }

  /**
   * Identify health concerns from analysis
   */
  identifyHealthConcerns(analysis) {
    const concerns = [];
    
    // Check health score decline
    if (analysis.healthScore?.overall < 60) {
      concerns.push({
        type: 'health_score_decline',
        severity: 'medium',
        message: 'Health score has declined below optimal range',
        recommendations: ['Schedule healthcare provider consultation']
      });
    }
    
    // Check for persistent symptoms
    if (analysis.trends?.symptoms?.persistentSymptoms?.length > 0) {
      concerns.push({
        type: 'persistent_symptoms',
        severity: 'medium',
        message: 'Persistent symptoms detected',
        symptoms: analysis.trends.symptoms.persistentSymptoms
      });
    }
    
    // Check medication adherence
    if (analysis.healthScore?.breakdown?.medicationAdherence < 70) {
      concerns.push({
        type: 'poor_medication_adherence',
        severity: 'high',
        message: 'Poor medication adherence detected',
        recommendations: ['Review medication schedule', 'Consider reminder system']
      });
    }
    
    return concerns;
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Get patient health summary
   */
  async getPatientHealthSummary() {
    try {
      const [
        recentVitalSigns,
        currentMedications,
        recentSymptoms,
        chronicConditions
      ] = await Promise.all([
        this.getVitalSigns({ limit: 5 }),
        this.getCurrentMedications(),
        this.getRecentSymptoms('7d'),
        this.getChronicConditions()
      ]);

      return {
        recentVitalSigns,
        currentMedications,
        recentSymptoms,
        chronicConditions,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.warn('Failed to get patient health summary:', error);
      return null;
    }
  }

  /**
   * Get comprehensive patient context
   */
  async getComprehensivePatientContext() {
    try {
      const basicInfo = await this.getPatientBasicInfo();
      const healthSummary = await this.getPatientHealthSummary();
      const allergies = await this.getPatientAllergies();
      const familyHistory = await this.getFamilyHistory();
      
      return {
        basicInfo,
        healthSummary,
        allergies,
        familyHistory,
        preferences: await this.getPatientPreferences()
      };
    } catch (error) {
      console.warn('Failed to get comprehensive patient context:', error);
      return {};
    }
  }

  /**
   * Calculate health trends
   */
  calculateHealthTrends(data) {
    const trends = {};
    
    if (data.vitalSigns && data.vitalSigns.length > 1) {
      trends.vitalSigns = this.calculateVitalSignsTrends(data.vitalSigns);
    }
    
    if (data.symptoms) {
      trends.symptoms = this.calculateSymptomsTrends(data.symptoms, data.timeframe);
    }
    
    return trends;
  }

  /**
   * Calculate vital signs trends
   */
  calculateVitalSignsTrends(vitalSigns) {
    const trends = {};
    const sortedData = vitalSigns.sort((a, b) => new Date(a.measuredAt) - new Date(b.measuredAt));
    
    // Calculate trend for each vital sign type
    Object.values(VITAL_SIGNS_TYPES).forEach(type => {
      const values = sortedData
        .map(vs => this.extractVitalSignValue(vs, type))
        .filter(v => v !== null);
        
      if (values.length > 1) {
        trends[type] = {
          direction: this.calculateTrendDirection(values),
          change: this.calculateTrendChange(values),
          stability: this.calculateTrendStability(values)
        };
      }
    });
    
    return trends;
  }

  /**
   * Extract vital sign value
   */
  extractVitalSignValue(vitalSigns, type) {
    switch (type) {
      case VITAL_SIGNS_TYPES.BLOOD_PRESSURE:
        return vitalSigns.bloodPressure?.systolic || null;
      case VITAL_SIGNS_TYPES.HEART_RATE:
        return vitalSigns.heartRate || null;
      case VITAL_SIGNS_TYPES.TEMPERATURE:
        return vitalSigns.temperature || null;
      case VITAL_SIGNS_TYPES.WEIGHT:
        return vitalSigns.weight || null;
      case VITAL_SIGNS_TYPES.OXYGEN_SATURATION:
        return vitalSigns.oxygenSaturation || null;
      case VITAL_SIGNS_TYPES.BLOOD_SUGAR:
        return vitalSigns.bloodSugar || null;
      default:
        return null;
    }
  }

  /**
   * Calculate trend direction
   */
  calculateTrendDirection(values) {
    if (values.length < 2) return 'stable';
    
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, v) => sum + v, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, v) => sum + v, 0) / secondHalf.length;
    
    const change = ((secondAvg - firstAvg) / firstAvg) * 100;
    
    if (Math.abs(change) < 5) return 'stable';
    return change > 0 ? 'increasing' : 'decreasing';
  }

  /**
   * Get health score category
   */
  getHealthScoreCategory(score) {
    if (score >= 90) return { category: 'excellent', color: '#10b981' };
    if (score >= 70) return { category: 'good', color: '#84cc16' };
    if (score >= 50) return { category: 'fair', color: '#eab308' };
    if (score >= 30) return { category: 'poor', color: '#f97316' };
    return { category: 'critical', color: '#ef4444' };
  }

  /**
   * Log health event
   */
  logHealthEvent(event, data) {
    try {
      const logEntry = {
        event,
        data,
        timestamp: new Date().toISOString(),
        userId: authService.currentUser?.id
      };
      
      // Store in local log (in production, send to analytics service)
      const healthLog = JSON.parse(localStorage.getItem('healthcareAI_healthLog') || '[]');
      healthLog.push(logEntry);
      
      // Keep only last 100 events
      if (healthLog.length > 100) {
        healthLog.splice(0, healthLog.length - 100);
      }
      
      localStorage.setItem('healthcareAI_healthLog', JSON.stringify(healthLog));
    } catch (error) {
      console.warn('Failed to log health event:', error);
    }
  }

  // ============================================================================
  // CACHE MANAGEMENT
  // ============================================================================

  /**
   * Clear cache
   */
  clearCache(keys = null) {
    if (keys) {
      keys.forEach(key => {
        for (const cacheKey of this.cache.keys()) {
          if (cacheKey.includes(key)) {
            this.cache.delete(cacheKey);
          }
        }
      });
    } else {
      this.cache.clear();
    }
  }

  // ============================================================================
  // EVENT LISTENERS
  // ============================================================================

  /**
   * Add event listener
   */
  addEventListener(listener) {
    this.listeners.push(listener);
    
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify listeners
   */
  notifyListeners(event, data) {
    this.listeners.forEach(listener => {
      try {
        listener(event, data);
      } catch (error) {
        console.warn('Health service listener error:', error);
      }
    });
  }

  // ============================================================================
  // PLACEHOLDER METHODS (TO BE IMPLEMENTED)
  // ============================================================================

  async getRecentSymptoms(timeframe) { /* Implementation */ }
  async getChronicConditions() { /* Implementation */ }
  async getPatientAllergies() { /* Implementation */ }
  async getFamilyHistory() { /* Implementation */ }
  async getPatientPreferences() { /* Implementation */ }
  async getPatientBasicInfo() { /* Implementation */ }
  async getSleepData(timeframe) { /* Implementation */ }
  async getActivityData(timeframe) { /* Implementation */ }
  async getHistoricalHealthData(timeframe) { /* Implementation */ }
  async storeConsultation(consultation) { /* Implementation */ }
  async getConsultation(consultationId) { /* Implementation */ }
  async updateConsultation(consultationId, consultation) { /* Implementation */ }
  calculateVitalSignsScore(vitalSigns) { /* Implementation */ }
  calculateSymptomsScore(symptoms) { /* Implementation */ }
  calculateOverallAdherenceScore(medications) { /* Implementation */ }
  calculateLifestyleScore(healthData) { /* Implementation */ }
  // ... other placeholder methods
}

// Create singleton instance
const healthService = new HealthService();

export default healthService;

// Export constants
export {
  VITAL_SIGNS_TYPES,
  HEALTH_RECORD_TYPES,
  SYMPTOM_CATEGORIES,
  SYMPTOM_SEVERITY,
  RISK_LEVELS,
  MEDICATION_STATUS,
  CONSULTATION_STATUS,
  NORMAL_RANGES,
  HEALTH_SCORE_WEIGHTS
};
