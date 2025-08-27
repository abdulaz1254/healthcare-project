// backend/models/Consultation.js
const mongoose = require('mongoose');

const consultationSchema = new mongoose.Schema({
  // Basic Consultation Information
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  conversationId: {
    type: String,
    required: [true, 'Conversation ID is required'],
    unique: true,
    index: true
  },
  sessionId: {
    type: String,
    index: true
  },
  consultationType: {
    type: String,
    enum: ['ai_consultation', 'diagnostic_assessment', 'symptom_checker', 'follow_up', 'emergency_triage'],
    required: [true, 'Consultation type is required'],
    index: true
  },
  source: {
    type: String,
    enum: ['web_app', 'mobile_app', 'api', 'gemini_ai', 'diagnostic_system', 'chatbot'],
    default: 'gemini_ai',
    index: true
  },
  status: {
    type: String,
    enum: ['initiated', 'in_progress', 'completed', 'abandoned', 'error', 'follow_up_required'],
    default: 'initiated',
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical', 'emergency'],
    default: 'medium',
    index: true
  },

  // Patient Context at Time of Consultation
  patientContext: {
    age: {
      type: Number,
      required: true,
      min: 0,
      max: 150
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      required: true
    },
    location: {
      country: String,
      state: String,
      city: String,
      timezone: String,
      coordinates: {
        latitude: Number,
        longitude: Number
      }
    },
    medicalHistory: [{
      condition: String,
      diagnosedDate: Date,
      status: {
        type: String,
        enum: ['active', 'resolved', 'chronic', 'managed']
      },
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe']
      }
    }],
    currentMedications: [{
      name: String,
      dosage: String,
      frequency: String,
      startDate: Date,
      prescribedBy: String,
      purpose: String
    }],
    allergies: [{
      allergen: String,
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe', 'life-threatening']
      },
      reaction: String
    }],
    riskFactors: [String],
    lifestyle: {
      smoking: {
        type: Boolean,
        default: false
      },
      alcohol: {
        type: String,
        enum: ['never', 'occasionally', 'regularly', 'heavily']
      },
      exercise: {
        type: String,
        enum: ['sedentary', 'light', 'moderate', 'active', 'very_active']
      },
      diet: {
        type: String,
        enum: ['poor', 'fair', 'good', 'excellent']
      }
    }
  },

  // Initial Presentation
  initialPresentation: {
    chiefComplaint: {
      type: String,
      required: [true, 'Chief complaint is required'],
      maxlength: [1000, 'Chief complaint cannot exceed 1000 characters']
    },
    symptoms: [{
      symptom: {
        type: String,
        required: true
      },
      severity: {
        type: Number,
        min: 1,
        max: 10
      },
      duration: String,
      frequency: {
        type: String,
        enum: ['constant', 'intermittent', 'occasional', 'rare']
      },
      triggers: [String],
      alleviatingFactors: [String],
      associatedSymptoms: [String]
    }],
    onsetDescription: {
      type: String,
      maxlength: [500, 'Onset description cannot exceed 500 characters']
    },
    painScale: {
      type: Number,
      min: 0,
      max: 10
    },
    functionalImpact: {
      type: String,
      enum: ['none', 'mild', 'moderate', 'severe', 'unable_to_function']
    },
    urgencyPerception: {
      type: String,
      enum: ['not_urgent', 'somewhat_urgent', 'urgent', 'very_urgent', 'emergency']
    }
  },

  // Vital Signs at Time of Consultation
  vitalSigns: {
    bloodPressure: {
      systolic: {
        type: Number,
        min: 60,
        max: 300
      },
      diastolic: {
        type: Number,
        min: 30,
        max: 200
      },
      measuredAt: Date
    },
    heartRate: {
      value: {
        type: Number,
        min: 30,
        max: 250
      },
      measuredAt: Date
    },
    temperature: {
      value: Number,
      unit: {
        type: String,
        enum: ['celsius', 'fahrenheit'],
        default: 'celsius'
      },
      measuredAt: Date
    },
    respiratoryRate: {
      type: Number,
      min: 8,
      max: 60
    },
    oxygenSaturation: {
      type: Number,
      min: 70,
      max: 100
    },
    weight: {
      value: Number,
      unit: {
        type: String,
        enum: ['kg', 'lbs'],
        default: 'kg'
      }
    },
    height: {
      value: Number,
      unit: {
        type: String,
        enum: ['cm', 'inches'],
        default: 'cm'
      }
    },
    bmi: Number,
    bloodGlucose: {
      value: Number,
      unit: {
        type: String,
        enum: ['mg/dL', 'mmol/L'],
        default: 'mg/dL'
      },
      measuredAt: Date,
      fastingStatus: {
        type: String,
        enum: ['fasting', 'non_fasting', 'post_meal', 'random']
      }
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },

  // AI Analysis and Processing
  aiProcessing: {
    modelVersion: {
      type: String,
      required: true
    },
    processingTime: {
      type: Number // milliseconds
    },
    confidenceScore: {
      type: Number,
      min: 0,
      max: 100
    },
    algorithms: [{
      name: String,
      version: String,
      confidence: Number,
      processingTime: Number
    }],
    dataQuality: {
      completeness: {
        type: Number,
        min: 0,
        max: 100
      },
      consistency: {
        type: Number,
        min: 0,
        max: 100
      },
      reliability: {
        type: Number,
        min: 0,
        max: 100
      }
    },
    learningPhase: {
      type: String,
      enum: ['training', 'validation', 'production']
    }
  },

  // Comprehensive AI Response
  aiResponse: {
    // Primary Assessment
    primaryAssessment: {
      condition: String,
      icdCode: String,
      confidence: {
        type: Number,
        min: 0,
        max: 100
      },
      reasoning: String,
      clinicalBasis: [String]
    },

    // Differential Diagnoses
    differentialDiagnoses: [{
      condition: String,
      icdCode: String,
      probability: {
        type: Number,
        min: 0,
        max: 100
      },
      supportingEvidence: [String],
      contradictingEvidence: [String],
      additionalTestsNeeded: [String]
    }],

    // Risk Assessment
    riskAssessment: {
      overallRisk: {
        type: String,
        enum: ['minimal', 'low', 'moderate', 'high', 'critical']
      },
      riskScore: {
        type: Number,
        min: 0,
        max: 100
      },
      riskFactors: [{
        factor: String,
        impact: {
          type: String,
          enum: ['low', 'moderate', 'high']
        },
        modifiable: Boolean
      }],
      timeToDeterioration: String,
      warningSignsToWatch: [String]
    },

    // Treatment Recommendations
    treatmentRecommendations: {
      immediateActions: [{
        action: String,
        priority: {
          type: String,
          enum: ['low', 'medium', 'high', 'critical']
        },
        timeframe: String,
        rationale: String
      }],
      medications: [{
        name: String,
        genericName: String,
        category: String,
        dosage: String,
        frequency: String,
        duration: String,
        route: {
          type: String,
          enum: ['oral', 'topical', 'intravenous', 'intramuscular', 'sublingual', 'rectal', 'inhalation']
        },
        purpose: String,
        sideEffects: [String],
        contraindications: [String],
        interactions: [String],
        monitoring: [String],
        alternatives: [String],
        cost: {
          generic: String,
          brand: String
        },
        availability: {
          prescription: Boolean,
          otc: Boolean
        }
      }],
      nonPharmacological: [{
        intervention: String,
        instructions: String,
        duration: String,
        frequency: String,
        expectedBenefit: String,
        contraindications: [String],
        modifications: [String]
      }],
      lifestyle: [{
        category: {
          type: String,
          enum: ['diet', 'exercise', 'sleep', 'stress', 'habits']
        },
        recommendation: String,
        rationale: String,
        implementation: String,
        timeline: String,
        measurableGoals: [String]
      }]
    },

    // Monitoring and Follow-up
    monitoringPlan: {
      vitalSigns: [{
        parameter: String,
        frequency: String,
        targetRange: String,
        alertThresholds: {
          low: Number,
          high: Number
        }
      }],
      symptoms: [{
        symptom: String,
        monitoringMethod: String,
        frequency: String,
        reportingCriteria: String
      }],
      followUpSchedule: {
        routine: {
          timeframe: String,
          type: {
            type: String,
            enum: ['ai_follow_up', 'telemedicine', 'in_person', 'phone']
          }
        },
        conditional: [{
          condition: String,
          timeframe: String,
          urgency: String
        }]
      }
    },

    // Diagnostic Tests and Investigations
    recommendedTests: [{
      testName: String,
      type: {
        type: String,
        enum: ['laboratory', 'imaging', 'cardiac', 'pulmonary', 'neurological', 'other']
      },
      urgency: {
        type: String,
        enum: ['stat', 'urgent', 'routine']
      },
      purpose: String,
      expectedResults: String,
      costEstimate: String,
      preparationRequired: String,
      alternatives: [String]
    }],

    // Red Flags and Emergency Indicators
    redFlags: [{
      symptom: String,
      significance: String,
      immediateAction: String,
      timeframe: String
    }],

    // Patient Education
    patientEducation: {
      conditionExplanation: String,
      whatToExpect: String,
      selfCareInstructions: [String],
      whenToSeekHelp: [String],
      preventionMeasures: [String],
      resourceLinks: [String],
      supportGroups: [String]
    },

    // Specialist Referral Recommendations
    referralRecommendations: [{
      specialization: String,
      urgency: {
        type: String,
        enum: ['routine', 'urgent', 'emergent']
      },
      reason: String,
      expectedOutcome: String,
      preparationRequired: [String]
    }],

    // Prognosis
    prognosis: {
      shortTerm: String,
      longTerm: String,
      factors: [String],
      recoveryTimeline: String,
      qualityOfLifeImpact: String
    },

    // Quality Indicators
    qualityMetrics: {
      evidenceStrength: {
        type: String,
        enum: ['strong', 'moderate', 'limited', 'expert_opinion']
      },
      guidelineAdherence: Boolean,
      personalizationScore: {
        type: Number,
        min: 0,
        max: 100
      },
      safetyChecksCompleted: [String],
      uncertaintyAreas: [String]
    }
  },

  // Conversation History and Context
  conversationHistory: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    type: {
      type: String,
      enum: ['user_input', 'ai_response', 'clarification', 'follow_up']
    },
    role: {
      type: String,
      enum: ['patient', 'ai_doctor', 'system']
    },
    content: mongoose.Schema.Types.Mixed,
    metadata: {
      processingTime: Number,
      confidence: Number,
      tokens: Number
    }
  }],

  // Integration with Other Systems
  integrations: {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment'
    },
    diagnosticSessionId: String,
    healthRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HealthRecord'
    },
    questionnaireId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Questionnaire'
    },
    treatmentOutcomeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TreatmentOutcome'
    }
  },

  // User Feedback and Validation
  userFeedback: {
    helpfulnessRating: {
      type: Number,
      min: 1,
      max: 5
    },
    accuracyRating: {
      type: Number,
      min: 1,
      max: 5
    },
    clarityRating: {
      type: Number,
      min: 1,
      max: 5
    },
    completenessRating: {
      type: Number,
      min: 1,
      max: 5
    },
    followedRecommendations: Boolean,
    outcomeAfterTreatment: String,
    improvementLevel: {
      type: Number,
      min: 0,
      max: 100
    },
    sideEffectsExperienced: [String],
    additionalComments: String,
    wouldUseAgain: Boolean,
    wouldRecommendToOthers: Boolean,
    suggestedImprovements: String,
    feedbackDate: {
      type: Date,
      default: Date.now
    }
  },

  // Medical Professional Review
  professionalReview: {
    reviewedBy: {
      doctorId: mongoose.Schema.Types.ObjectId,
      doctorName: String,
      specialization: String,
      licenseNumber: String
    },
    reviewDate: Date,
    accuracyAssessment: {
      type: String,
      enum: ['excellent', 'good', 'adequate', 'poor', 'concerning']
    },
    diagnosticAccuracy: {
      type: Number,
      min: 0,
      max: 100
    },
    treatmentAppropriate: Boolean,
    safetyAssessment: {
      type: String,
      enum: ['very_safe', 'safe', 'acceptable', 'concerning', 'dangerous']
    },
    corrections: [String],
    additionalRecommendations: [String],
    learningPoints: [String],
    approved: Boolean,
    publicVisibility: Boolean,
    internalNotes: String
  },

  // Outcome Tracking
  outcomeTracking: {
    initialOutcome: {
      status: {
        type: String,
        enum: ['improved', 'stable', 'worsened', 'resolved', 'ongoing', 'unknown']
      },
      timeToImprovement: String,
      finalDiagnosis: String,
      treatmentEffectiveness: {
        type: Number,
        min: 0,
        max: 100
      }
    },
    followUpOutcomes: [{
      date: Date,
      status: String,
      notes: String,
      healthScore: Number,
      symptoms: [String],
      medications: [String]
    }],
    longTermOutcome: {
      assessed: Boolean,
      assessmentDate: Date,
      finalStatus: String,
      complications: [String],
      qualityOfLife: {
        type: String,
        enum: ['much_better', 'better', 'same', 'worse', 'much_worse']
      }
    }
  },

  // Analytics and Learning
  analytics: {
    sessionMetrics: {
      totalInteractions: Number,
      sessionDuration: Number, // seconds
      questionsAsked: Number,
      clarificationsNeeded: Number,
      confidenceProgression: [Number],
      userEngagementScore: Number
    },
    performanceMetrics: {
      responseTime: Number,
      accuracy: Number,
      completeness: Number,
      appropriateness: Number,
      safety: Number
    },
    learningImpact: {
      contributesToTraining: Boolean,
      dataQualityScore: Number,
      uniquenessScore: Number,
      teachingValue: Number
    }
  },

  // Compliance and Audit
  compliance: {
    consentGiven: {
      type: Boolean,
      required: true
    },
    consentDate: Date,
    consentVersion: String,
    dataRetentionCategory: {
      type: String,
      enum: ['research', 'quality_improvement', 'regulatory', 'legal']
    },
    anonymizationStatus: {
      type: String,
      enum: ['identified', 'de_identified', 'anonymized']
    },
    auditLog: [{
      action: String,
      timestamp: {
        type: Date,
        default: Date.now
      },
      userId: mongoose.Schema.Types.ObjectId,
      userType: String,
      changes: mongoose.Schema.Types.Mixed,
      ipAddress: String
    }]
  },

  // System and Technical Information
  technical: {
    ipAddress: String,
    userAgent: String,
    deviceInfo: {
      type: String,
      platform: String,
      browser: String,
      version: String
    },
    sessionData: {
      startTime: Date,
      endTime: Date,
      totalDuration: Number,
      interruptions: Number,
      networkQuality: String
    },
    apiVersion: String,
    clientVersion: String,
    serverRegion: String,
    dataCenter: String
  },

  // Quality Assurance
  qualityAssurance: {
    automated: {
      safetyChecks: [{
        checkName: String,
        passed: Boolean,
        details: String
      }],
      consistencyChecks: [{
        checkName: String,
        score: Number,
        issues: [String]
      }],
      completenessScore: Number,
      flaggedForReview: Boolean,
      flagReasons: [String]
    },
    manual: {
      reviewed: Boolean,
      reviewDate: Date,
      reviewer: String,
      qualityScore: Number,
      issues: [String],
      approved: Boolean
    }
  }

}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      // Remove sensitive information from JSON output
      delete ret.technical.ipAddress;
      delete ret.compliance.auditLog;
      delete ret.professionalReview.internalNotes;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Indexes for Performance
consultationSchema.index({ userId: 1, createdAt: -1 });
consultationSchema.index({ conversationId: 1 });
consultationSchema.index({ consultationType: 1, status: 1 });
consultationSchema.index({ 'aiResponse.primaryAssessment.condition': 1 });
consultationSchema.index({ 'aiResponse.riskAssessment.overallRisk': 1 });
consultationSchema.index({ 'userFeedback.helpfulnessRating': 1 });
consultationSchema.index({ 'professionalReview.approved': 1 });
consultationSchema.index({ createdAt: -1 });
consultationSchema.index({ priority: 1, status: 1 });

// Text search index
consultationSchema.index({
  'initialPresentation.chiefComplaint': 'text',
  'aiResponse.primaryAssessment.condition': 'text',
  'aiResponse.patientEducation.conditionExplanation': 'text'
});

// Geospatial index for location-based queries
consultationSchema.index({ 'patientContext.location.coordinates': '2dsphere' });

// Virtual Fields
consultationSchema.virtual('overallSatisfactionScore').get(function() {
  const feedback = this.userFeedback;
  if (!feedback) return null;
  
  const ratings = [
    feedback.helpfulnessRating,
    feedback.accuracyRating,
    feedback.clarityRating,
    feedback.completenessRating
  ].filter(rating => rating !== null && rating !== undefined);
  
  if (ratings.length === 0) return null;
  
  return Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 10) / 10;
});

consultationSchema.virtual('isHighRisk').get(function() {
  return this.aiResponse?.riskAssessment?.overallRisk === 'high' || 
         this.aiResponse?.riskAssessment?.overallRisk === 'critical';
});

consultationSchema.virtual('requiresUrgentCare').get(function() {
  return this.priority === 'critical' || this.priority === 'emergency' ||
         this.aiResponse?.riskAssessment?.overallRisk === 'critical';
});

consultationSchema.virtual('consultationDuration').get(function() {
  if (this.technical?.sessionData?.startTime && this.technical?.sessionData?.endTime) {
    return Math.round((this.technical.sessionData.endTime - this.technical.sessionData.startTime) / 1000);
  }
  return null;
});

consultationSchema.virtual('averageConfidence').get(function() {
  if (this.aiProcessing?.confidenceScore) {
    return this.aiProcessing.confidenceScore;
  }
  
  // Calculate from differential diagnoses
  const diagnoses = this.aiResponse?.differentialDiagnoses || [];
  if (diagnoses.length === 0) return null;
  
  const totalConfidence = diagnoses.reduce((sum, diagnosis) => sum + (diagnosis.probability || 0), 0);
  return Math.round(totalConfidence / diagnoses.length);
});

consultationSchema.virtual('hasFollowUpNeeded').get(function() {
  return this.status === 'follow_up_required' ||
         this.aiResponse?.monitoringPlan?.followUpSchedule?.routine ||
         this.aiResponse?.referralRecommendations?.length > 0;
});

// Instance Methods
consultationSchema.methods.calculateRiskScore = function() {
  let riskScore = 0;
  
  // Age factor
  if (this.patientContext.age > 65) riskScore += 10;
  else if (this.patientContext.age > 50) riskScore += 5;
  
  // Medical history factor
  const highRiskConditions = ['diabetes', 'heart disease', 'hypertension', 'cancer'];
  const hasHighRiskCondition = this.patientContext.medicalHistory?.some(condition =>
    highRiskConditions.some(risk => condition.condition.toLowerCase().includes(risk))
  );
  if (hasHighRiskCondition) riskScore += 15;
  
  // Symptom severity
  const maxSeverity = Math.max(...(this.initialPresentation.symptoms?.map(s => s.severity) || [0]));
  riskScore += maxSeverity * 2;
  
  // AI assessment factor
  const aiRisk = this.aiResponse?.riskAssessment?.riskScore || 0;
  riskScore += aiRisk * 0.5;
  
  return Math.min(Math.round(riskScore), 100);
};

consultationSchema.methods.generateSummary = function() {
  return {
    consultationId: this.conversationId,
    patientAge: this.patientContext.age,
    patientGender: this.patientContext.gender,
    chiefComplaint: this.initialPresentation.chiefComplaint,
    primaryAssessment: this.aiResponse?.primaryAssessment?.condition,
    riskLevel: this.aiResponse?.riskAssessment?.overallRisk,
    followUpNeeded: this.hasFollowUpNeeded,
    consultationDate: this.createdAt,
    status: this.status
  };
};

consultationSchema.methods.addToConversationHistory = function(type, role, content, metadata = {}) {
  this.conversationHistory.push({
    type,
    role,
    content,
    metadata,
    timestamp: new Date()
  });
};

consultationSchema.methods.updateStatus = function(newStatus, reason = '') {
  const previousStatus = this.status;
  this.status = newStatus;
  
  // Add audit log entry
  this.compliance.auditLog.push({
    action: `Status changed from ${previousStatus} to ${newStatus}`,
    timestamp: new Date(),
    changes: {
      previousStatus,
      newStatus,
      reason
    }
  });
  
  // Update session end time if completing
  if (newStatus === 'completed' && this.technical?.sessionData) {
    this.technical.sessionData.endTime = new Date();
    this.technical.sessionData.totalDuration = this.consultationDuration;
  }
};

consultationSchema.methods.addUserFeedback = function(feedbackData) {
  this.userFeedback = {
    ...this.userFeedback,
    ...feedbackData,
    feedbackDate: new Date()
  };
  
  // Trigger learning algorithm update
  this.analytics.learningImpact.contributesToTraining = true;
  this.analytics.learningImpact.dataQualityScore = this.calculateDataQualityScore();
};

consultationSchema.methods.calculateDataQualityScore = function() {
  let score = 0;
  
  // Completeness of initial data
  if (this.initialPresentation.symptoms?.length > 0) score += 20;
  if (this.vitalSigns.bloodPressure?.systolic) score += 15;
  if (this.patientContext.medicalHistory?.length > 0) score += 15;
  
  // Quality of AI response
  if (this.aiResponse?.primaryAssessment?.condition) score += 20;
  if (this.aiResponse?.treatmentRecommendations?.medications?.length > 0) score += 10;
  
  // User feedback availability
  if (this.userFeedback?.helpfulnessRating) score += 20;
  
  return Math.min(score, 100);
};

consultationSchema.methods.requiresProfessionalReview = function() {
  return this.isHighRisk ||
         this.requiresUrgentCare ||
         this.aiProcessing?.confidenceScore < 70 ||
         this.userFeedback?.accuracyRating < 3;
};

consultationSchema.methods.generatePatientReport = function() {
  return {
    patientInfo: {
      consultationDate: this.createdAt,
      consultationId: this.conversationId,
      consultationType: this.consultationType
    },
    assessment: {
      primaryCondition: this.aiResponse?.primaryAssessment?.condition,
      confidence: this.aiResponse?.primaryAssessment?.confidence,
      riskLevel: this.aiResponse?.riskAssessment?.overallRisk
    },
    recommendations: {
      immediate: this.aiResponse?.treatmentRecommendations?.immediateActions?.slice(0, 3),
      medications: this.aiResponse?.treatmentRecommendations?.medications,
      lifestyle: this.aiResponse?.treatmentRecommendations?.lifestyle
    },
    followUp: {
      required: this.hasFollowUpNeeded,
      timeline: this.aiResponse?.monitoringPlan?.followUpSchedule?.routine?.timeframe,
      warningSignsToWatch: this.aiResponse?.riskAssessment?.warningSignsToWatch
    },
    education: {
      conditionExplanation: this.aiResponse?.patientEducation?.conditionExplanation,
      selfCareInstructions: this.aiResponse?.patientEducation?.selfCareInstructions,
      whenToSeekHelp: this.aiResponse?.patientEducation?.whenToSeekHelp
    },
    disclaimer: "This AI consultation is for informational purposes only and does not replace professional medical advice."
  };
};

// Static Methods
consultationSchema.statics.findByRiskLevel = function(riskLevel, limit = 50) {
  return this.find({
    'aiResponse.riskAssessment.overallRisk': riskLevel,
    status: 'completed'
  })
  .sort({ createdAt: -1 })
  .limit(limit);
};

consultationSchema.statics.getAnalytics = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        status: 'completed'
      }
    },
    {
      $group: {
        _id: null,
        totalConsultations: { $sum: 1 },
        averageConfidence: { $avg: '$aiProcessing.confidenceScore' },
        averageSatisfaction: { $avg: '$userFeedback.helpfulnessRating' },
        highRiskCases: {
          $sum: {
            $cond: [
              { $in: ['$aiResponse.riskAssessment.overallRisk', ['high', 'critical']] },
              1,
              0
            ]
          }
        },
        commonConditions: { $push: '$aiResponse.primaryAssessment.condition' }
      }
    }
  ]);
};

consultationSchema.statics.findSimilarCases = function(symptoms, age, gender, limit = 10) {
  return this.find({
    'patientContext.age': { $gte: age - 10, $lte: age + 10 },
    'patientContext.gender': gender,
    'initialPresentation.symptoms.symptom': { $in: symptoms },
    status: 'completed'
  })
  .sort({ 'aiProcessing.confidenceScore': -1 })
  .limit(limit)
  .select('aiResponse.primaryAssessment aiResponse.treatmentRecommendations createdAt');
};

consultationSchema.statics.getQualityMetrics = function(timeframe = 30) {
  const startDate = new Date(Date.now() - timeframe * 24 * 60 * 60 * 1000);
  
  return this.aggregate([
    { $match: { createdAt: { $gte: startDate }, status: 'completed' } },
    {
      $group: {
        _id: null,
        totalConsultations: { $sum: 1 },
        averageProcessingTime: { $avg: '$aiProcessing.processingTime' },
        averageConfidence: { $avg: '$aiProcessing.confidenceScore' },
        averageUserSatisfaction: { $avg: '$userFeedback.helpfulnessRating' },
        professionallyReviewed: {
          $sum: { $cond: ['$professionalReview.reviewed', 1, 0] }
        },
        approvedByProfessional: {
          $sum: { $cond: ['$professionalReview.approved', 1, 0] }
        },
        highRiskCases: {
          $sum: {
            $cond: [
              { $in: ['$aiResponse.riskAssessment.overallRisk', ['high', 'critical']] },
              1,
              0
            ]
          }
        }
      }
    }
  ]);
};

// Pre-save Middleware
consultationSchema.pre('save', function(next) {
  // Calculate BMI if height and weight are provided
  if (this.vitalSigns.weight?.value && this.vitalSigns.height?.value) {
    const weightKg = this.vitalSigns.weight.unit === 'lbs' 
      ? this.vitalSigns.weight.value * 0.453592 
      : this.vitalSigns.weight.value;
    
    const heightM = this.vitalSigns.height.unit === 'inches' 
      ? this.vitalSigns.height.value * 0.0254 
      : this.vitalSigns.height.value / 100;
    
    this.vitalSigns.bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  }
  
  // Update data quality metrics
  if (this.isModified()) {
    this.analytics.learningImpact.dataQualityScore = this.calculateDataQualityScore();
  }
  
  next();
});

// Post-save Middleware
consultationSchema.post('save', function(doc) {
  // Emit events for real-time processing
  if (this.wasNew) {
    process.nextTick(() => {
      require('../services/eventService').emit('consultation:created', doc);
    });
  }
  
  // Trigger quality assurance if high risk
  if (this.isHighRisk && !this.qualityAssurance.automated.flaggedForReview) {
    process.nextTick(() => {
      require('../services/qualityAssuranceService').reviewConsultation(this._id);
    });
  }
});

// Query Middleware
consultationSchema.pre(/^find/, function(next) {
  // Default to exclude sensitive audit information
  this.select('-compliance.auditLog -technical.ipAddress');
  next();
});

// Validation
consultationSchema.path('aiProcessing.confidenceScore').validate(function(value) {
  return value >= 0 && value <= 100;
}, 'Confidence score must be between 0 and 100');

consultationSchema.path('userFeedback.helpfulnessRating').validate(function(value) {
  return !value || (value >= 1 && value <= 5);
}, 'Rating must be between 1 and 5');

// Export the model
module.exports = mongoose.model('Consultation', consultationSchema);
