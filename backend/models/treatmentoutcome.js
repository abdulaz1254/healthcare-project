const mongoose = require('mongoose');

const symptomAssessmentSchema = new mongoose.Schema({
  symptom: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  baseline: {
    severity: {
      type: Number,
      required: true,
      min: 0,
      max: 10
    },
    frequency: {
      type: String,
      enum: ['never', 'rarely', 'sometimes', 'often', 'always'],
      required: true
    },
    impact: {
      type: String,
      enum: ['none', 'mild', 'moderate', 'severe', 'extreme'],
      required: true
    },
    duration: {
      type: String,
      trim: true
    }
  },
  followUp: [{
    assessmentDate: {
      type: Date,
      required: true
    },
    daysSinceStart: {
      type: Number,
      required: true,
      min: 0
    },
    severity: {
      type: Number,
      required: true,
      min: 0,
      max: 10
    },
    frequency: {
      type: String,
      enum: ['never', 'rarely', 'sometimes', 'often', 'always'],
      required: true
    },
    impact: {
      type: String,
      enum: ['none', 'mild', 'moderate', 'severe', 'extreme'],
      required: true
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500
    }
  }],
  improvement: {
    severityChange: {
      type: Number,
      min: -10,
      max: 10
    },
    frequencyChange: {
      type: String,
      enum: ['much_worse', 'worse', 'no_change', 'better', 'much_better']
    },
    impactChange: {
      type: String,
      enum: ['much_worse', 'worse', 'no_change', 'better', 'much_better']
    },
    overallImprovement: {
      type: Number,
      min: 0,
      max: 100 // Percentage improvement
    }
  }
}, { _id: false });

const biomarkerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: [
      'laboratory', 'imaging', 'vital_signs', 'functional', 'genetic',
      'inflammatory', 'metabolic', 'cardiac', 'renal', 'hepatic'
    ]
  },
  unit: {
    type: String,
    required: true,
    trim: true
  },
  normalRange: {
    min: {
      type: Number
    },
    max: {
      type: Number
    },
    reference: {
      type: String,
      trim: true
    }
  },
  baseline: {
    value: {
      type: Number,
      required: true
    },
    date: {
      type: Date,
      required: true
    },
    interpretation: {
      type: String,
      enum: ['normal', 'below_normal', 'above_normal', 'critical_low', 'critical_high'],
      required: true
    }
  },
  followUp: [{
    value: {
      type: Number,
      required: true
    },
    date: {
      type: Date,
      required: true
    },
    daysSinceStart: {
      type: Number,
      required: true,
      min: 0
    },
    interpretation: {
      type: String,
      enum: ['normal', 'below_normal', 'above_normal', 'critical_low', 'critical_high'],
      required: true
    },
    testMethod: {
      type: String,
      trim: true
    },
    laboratoryName: {
      type: String,
      trim: true
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300
    }
  }],
  trends: {
    direction: {
      type: String,
      enum: ['improving', 'stable', 'worsening', 'fluctuating'],
      default: 'stable'
    },
    percentageChange: {
      type: Number,
      min: -100,
      max: 1000 // Allow for significant increases
    },
    clinicalSignificance: {
      type: String,
      enum: ['not_significant', 'clinically_significant', 'highly_significant'],
      default: 'not_significant'
    },
    targetReached: {
      type: Boolean,
      default: false
    }
  }
}, { _id: false });

const qualityOfLifeSchema = new mongoose.Schema({
  assessmentTool: {
    type: String,
    required: true,
    enum: [
      'sf36', 'eq5d', 'whoqol', 'custom', 'promis', 'dlqi', 'hads',
      'beck_depression', 'gad7', 'patient_global_assessment'
    ]
  },
  domains: [{
    domain: {
      type: String,
      required: true,
      enum: [
        'physical_functioning', 'mental_health', 'social_functioning',
        'role_physical', 'role_emotional', 'vitality', 'bodily_pain',
        'general_health', 'sleep_quality', 'work_productivity'
      ]
    },
    baseline: {
      score: {
        type: Number,
        required: true,
        min: 0,
        max: 100
      },
      date: {
        type: Date,
        required: true
      }
    },
    followUp: [{
      score: {
        type: Number,
        required: true,
        min: 0,
        max: 100
      },
      date: {
        type: Date,
        required: true
      },
      daysSinceStart: {
        type: Number,
        required: true,
        min: 0
      }
    }],
    improvement: {
      scoreChange: {
        type: Number,
        min: -100,
        max: 100
      },
      percentageImprovement: {
        type: Number,
        min: -100,
        max: 500
      },
      clinicallyMeaningful: {
        type: Boolean,
        default: false
      }
    }
  }],
  overallScore: {
    baseline: {
      type: Number,
      min: 0,
      max: 100
    },
    current: {
      type: Number,
      min: 0,
      max: 100
    },
    change: {
      type: Number,
      min: -100,
      max: 100
    },
    interpretation: {
      type: String,
      enum: ['much_worse', 'worse', 'no_change', 'better', 'much_better'],
      default: 'no_change'
    }
  }
}, { _id: false });

const adverseEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  event: {
    type: String,
    required: true,
    trim: true
  },
  severity: {
    type: String,
    required: true,
    enum: ['mild', 'moderate', 'severe', 'life_threatening', 'fatal']
  },
  seriousness: {
    type: String,
    required: true,
    enum: ['non_serious', 'serious']
  },
  onset: {
    date: {
      type: Date,
      required: true
    },
    daysSinceStart: {
      type: Number,
      required: true,
      min: 0
    },
    timeToOnset: {
      type: String,
      trim: true
    }
  },
  duration: {
    type: Number, // in days
    min: 0
  },
  resolved: {
    type: Boolean,
    default: false
  },
  resolutionDate: {
    type: Date
  },
  causality: {
    assessment: {
      type: String,
      required: true,
      enum: ['unrelated', 'unlikely', 'possible', 'probable', 'definite']
    },
    assessor: {
      type: String,
      trim: true
    },
    assessmentDate: {
      type: Date,
      default: Date.now
    },
    reasoning: {
      type: String,
      trim: true,
      maxlength: 500
    }
  },
  outcome: {
    type: String,
    required: true,
    enum: [
      'recovered', 'recovering', 'not_recovered', 'recovered_with_sequelae',
      'fatal', 'unknown'
    ]
  },
  actionTaken: {
    treatmentModification: {
      type: String,
      enum: ['none', 'dose_reduced', 'temporarily_stopped', 'permanently_stopped', 'changed_medication'],
      default: 'none'
    },
    additionalTreatment: {
      type: String,
      trim: true
    },
    hospitalization: {
      required: {
        type: Boolean,
        default: false
      },
      duration: {
        type: Number // in days
      }
    }
  },
  reporting: {
    reportedToAuthority: {
      type: Boolean,
      default: false
    },
    reportNumber: {
      type: String,
      trim: true
    },
    reportDate: {
      type: Date
    },
    authority: {
      type: String,
      trim: true
    }
  },
  relatedMedication: {
    type: String,
    trim: true
  },
  relatedProcedure: {
    type: String,
    trim: true
  },
  systemOrganClass: {
    type: String,
    enum: [
      'gastrointestinal', 'cardiovascular', 'respiratory', 'neurological',
      'dermatological', 'hematological', 'hepatic', 'renal', 'endocrine',
      'psychiatric', 'musculoskeletal', 'reproductive', 'immune', 'metabolic'
    ]
  }
}, { _id: false });

const functionalAssessmentSchema = new mongoose.Schema({
  assessmentType: {
    type: String,
    required: true,
    enum: [
      'activities_daily_living', 'instrumental_activities', 'mobility',
      'cognitive_function', 'work_capacity', 'exercise_tolerance',
      'pain_functional_impact', 'disease_specific'
    ]
  },
  tool: {
    type: String,
    required: true,
    trim: true
  },
  baseline: {
    score: {
      type: Number,
      required: true
    },
    interpretation: {
      type: String,
      required: true,
      enum: ['normal', 'mild_impairment', 'moderate_impairment', 'severe_impairment']
    },
    date: {
      type: Date,
      required: true
    },
    assessor: {
      type: String,
      trim: true
    }
  },
  followUp: [{
    score: {
      type: Number,
      required: true
    },
    interpretation: {
      type: String,
      required: true,
      enum: ['normal', 'mild_impairment', 'moderate_impairment', 'severe_impairment']
    },
    date: {
      type: Date,
      required: true
    },
    daysSinceStart: {
      type: Number,
      required: true,
      min: 0
    },
    assessor: {
      type: String,
      trim: true
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300
    }
  }],
  improvement: {
    scoreChange: {
      type: Number
    },
    functionalChange: {
      type: String,
      enum: ['much_worse', 'worse', 'no_change', 'better', 'much_better']
    },
    clinicallySignificant: {
      type: Boolean,
      default: false
    },
    minimalImportantDifference: {
      type: Number
    }
  }
}, { _id: false });

const adherenceSchema = new mongoose.Schema({
  medicationAdherence: [{
    medication: {
      type: String,
      required: true,
      trim: true
    },
    prescribed: {
      frequency: {
        type: String,
        required: true,
        trim: true
      },
      dosage: {
        type: String,
        required: true,
        trim: true
      },
      duration: {
        type: String,
        required: true,
        trim: true
      }
    },
    actual: {
      adherenceRate: {
        type: Number,
        required: true,
        min: 0,
        max: 100 // Percentage
      },
      missedDoses: {
        type: Number,
        default: 0
      },
      extraDoses: {
        type: Number,
        default: 0
      },
      doseModifications: [{
        date: {
          type: Date,
          required: true
        },
        modification: {
          type: String,
          required: true,
          trim: true
        },
        reason: {
          type: String,
          required: true,
          trim: true
        }
      }]
    },
    measurementMethod: {
      type: String,
      required: true,
      enum: ['self_report', 'pill_count', 'pharmacy_refill', 'electronic_monitoring', 'biomarker']
    },
    barriers: [{
      barrier: {
        type: String,
        required: true,
        enum: [
          'forgetfulness', 'side_effects', 'cost', 'complexity', 'lack_efficacy',
          'cultural_beliefs', 'depression', 'cognitive_impairment', 'physical_limitations'
        ]
      },
      impact: {
        type: String,
        enum: ['minor', 'moderate', 'major'],
        required: true
      },
      intervention: {
        type: String,
        trim: true
      }
    }]
  }],
  lifestyleAdherence: [{
    intervention: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      enum: ['diet', 'exercise', 'smoking_cessation', 'alcohol_reduction', 'sleep_hygiene', 'stress_management']
    },
    target: {
      type: String,
      required: true,
      trim: true
    },
    adherenceRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    measurementMethod: {
      type: String,
      required: true,
      enum: ['self_report', 'diary', 'device_monitoring', 'biomarker', 'observation']
    },
    challenges: [{
      challenge: {
        type: String,
        required: true,
        trim: true
      },
      frequency: {
        type: String,
        enum: ['rarely', 'sometimes', 'often', 'always'],
        required: true
      }
    }]
  }],
  appointmentAdherence: {
    scheduled: {
      type: Number,
      default: 0
    },
    attended: {
      type: Number,
      default: 0
    },
    cancelled: {
      type: Number,
      default: 0
    },
    noShow: {
      type: Number,
      default: 0
    },
    adherenceRate: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  overallAdherence: {
    composite: {
      type: Number,
      min: 0,
      max: 100
    },
    category: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor'],
      default: 'fair'
    }
  }
}, { _id: false });

const economicOutcomeSchema = new mongoose.Schema({
  directCosts: {
    medication: {
      baseline: {
        type: Number,
        default: 0
      },
      followUp: [{
        cost: {
          type: Number,
          required: true
        },
        period: {
          type: String,
          required: true,
          trim: true
        },
        date: {
          type: Date,
          required: true
        }
      }],
      totalSaved: {
        type: Number,
        default: 0
      }
    },
    hospitalizations: {
      baseline: {
        frequency: {
          type: Number,
          default: 0
        },
        cost: {
          type: Number,
          default: 0
        }
      },
      followUp: [{
        frequency: {
          type: Number,
          required: true
        },
        cost: {
          type: Number,
          required: true
        },
        period: {
          type: String,
          required: true,
          trim: true
        },
        date: {
          type: Date,
          required: true
        }
      }],
      costReduction: {
        type: Number,
        default: 0
      }
    },
    procedures: {
      baseline: {
        type: Number,
        default: 0
      },
      followUp: {
        type: Number,
        default: 0
      },
      difference: {
        type: Number,
        default: 0
      }
    },
    consultations: {
      baseline: {
        frequency: {
          type: Number,
          default: 0
        },
        cost: {
          type: Number,
          default: 0
        }
      },
      followUp: {
        frequency: {
          type: Number,
          default: 0
        },
        cost: {
          type: Number,
          default: 0
        }
      },
      difference: {
        type: Number,
        default: 0
      }
    }
  },
  indirectCosts: {
    lostProductivity: {
      baseline: {
        workDaysMissed: {
          type: Number,
          default: 0
        },
        estimatedCost: {
          type: Number,
          default: 0
        }
      },
      followUp: {
        workDaysMissed: {
          type: Number,
          default: 0
        },
        estimatedCost: {
          type: Number,
          default: 0
        }
      },
      improvement: {
        type: Number,
        default: 0
      }
    },
    caregiverCosts: {
      baseline: {
        type: Number,
        default: 0
      },
      followUp: {
        type: Number,
        default: 0
      },
      difference: {
        type: Number,
        default: 0
      }
    }
  },
  totalCostImpact: {
    type: Number,
    default: 0
  },
  costEffectiveness: {
    qualityAdjustedLifeYears: {
      type: Number,
      min: 0
    },
    costPerQALY: {
      type: Number,
      min: 0
    },
    incremental: {
      cost: {
        type: Number
      },
      effectiveness: {
        type: Number
      },
      ratio: {
        type: Number
      }
    }
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
  }
}, { _id: false });

const treatmentOutcomeSchema = new mongoose.Schema({
  outcomeId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  treatmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Treatment',
    required: true,
    index: true
  },
  hospitalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    index: true
  },
  treatmentDetails: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      required: true,
      enum: [
        'pharmacological', 'surgical', 'procedural', 'lifestyle', 'combination',
        'supportive', 'palliative', 'preventive', 'rehabilitative'
      ]
    },
    indication: {
      condition: {
        type: String,
        required: true,
        trim: true
      },
      icd10Code: {
        type: String,
        trim: true,
        uppercase: true
      },
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe', 'critical'],
        required: true
      }
    },
    startDate: {
      type: Date,
      required: true,
      index: true
    },
    endDate: {
      type: Date
    },
    duration: {
      planned: {
        type: Number, // in days
        required: true
      },
      actual: {
        type: Number // in days
      }
    },
    status: {
      type: String,
      required: true,
      enum: ['active', 'completed', 'discontinued', 'modified', 'failed'],
      default: 'active'
    }
  },
  primaryOutcome: {
    measure: {
      type: String,
      required: true,
      trim: true
    },
    baseline: {
      value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
      },
      date: {
        type: Date,
        required: true
      },
      assessor: {
        type: String,
        trim: true
      }
    },
    target: {
      value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
      },
      timeframe: {
        type: String,
        required: true,
        trim: true
      }
    },
    followUp: [{
      value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
      },
      date: {
        type: Date,
        required: true
      },
      daysSinceStart: {
        type: Number,
        required: true,
        min: 0
      },
      assessor: {
        type: String,
        trim: true
      },
      method: {
        type: String,
        trim: true
      }
    }],
    achieved: {
      type: Boolean,
      default: false
    },
    timeToAchievement: {
      type: Number // in days
    },
    percentageImprovement: {
      type: Number,
      min: -100,
      max: 1000
    }
  },
  secondaryOutcomes: [{
    measure: {
      type: String,
      required: true,
      trim: true
    },
    baseline: {
      value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
      },
      date: {
        type: Date,
        required: true
      }
    },
    followUp: [{
      value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
      },
      date: {
        type: Date,
        required: true
      },
      daysSinceStart: {
        type: Number,
        required: true,
        min: 0
      }
    }],
    improvement: {
      type: String,
      enum: ['significant', 'moderate', 'minimal', 'none', 'worsened'],
      default: 'none'
    }
  }],
  symptomAssessments: [symptomAssessmentSchema],
  biomarkers: [biomarkerSchema],
  qualityOfLife: qualityOfLifeSchema,
  functionalAssessments: [functionalAssessmentSchema],
  adverseEvents: [adverseEventSchema],
  adherence: adherenceSchema,
  economicOutcomes: economicOutcomeSchema,
  patientSatisfaction: {
    overallSatisfaction: {
      score: {
        type: Number,
        min: 0,
        max: 10
      },
      date: {
        type: Date
      }
    },
    treatmentEffectiveness: {
      score: {
        type: Number,
        min: 0,
        max: 10
      },
      comments: {
        type: String,
        trim: true,
        maxlength: 500
      }
    },
    sideEffectTolerance: {
      score: {
        type: Number,
        min: 0,
        max: 10
      },
      comments: {
        type: String,
        trim: true,
        maxlength: 500
      }
    },
    treatmentConvenience: {
      score: {
        type: Number,
        min: 0,
        max: 10
      }
    },
    recommendationLikelihood: {
      score: {
        type: Number,
        min: 0,
        max: 10
      }
    },
    qualitativeComments: [{
      category: {
        type: String,
        enum: ['positive', 'negative', 'suggestion', 'concern'],
        required: true
      },
      comment: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
      },
      date: {
        type: Date,
        default: Date.now
      }
    }]
  },
  clinicalAssessment: {
    physicianGlobalAssessment: {
      baseline: {
        type: String,
        enum: ['excellent', 'very_good', 'good', 'fair', 'poor'],
        required: true
      },
      followUp: [{
        assessment: {
          type: String,
          enum: ['excellent', 'very_good', 'good', 'fair', 'poor'],
          required: true
        },
        date: {
          type: Date,
          required: true
        },
        assessor: {
          type: String,
          trim: true
        }
      }],
      improvement: {
        type: String,
        enum: ['marked_improvement', 'moderate_improvement', 'slight_improvement', 'no_change', 'worsened']
      }
    },
    treatmentResponse: {
      type: String,
      enum: ['excellent', 'good', 'partial', 'minimal', 'none', 'intolerant'],
      default: 'none'
    },
    clinicalBenefit: {
      type: String,
      enum: ['high', 'moderate', 'low', 'none', 'harmful'],
      default: 'none'
    },
    recommendationForContinuation: {
      type: String,
      enum: ['strongly_recommend', 'recommend', 'neutral', 'not_recommend', 'strongly_not_recommend']
    },
    reasonForDiscontinuation: {
      type: String,
      enum: ['treatment_completed', 'lack_efficacy', 'adverse_events', 'patient_choice', 'lost_followup', 'other'],
      trim: true
    },
    alternativeTreatmentConsidered: {
      type: Boolean,
      default: false
    }
  },
  longTermOutcomes: {
    survivalData: {
      overallSurvival: {
        type: Number // in months
      },
      progressionFreeSurvival: {
        type: Number // in months
      },
      diseaseFreeSurvival: {
        type: Number // in months
      }
    },
    chronicEffects: [{
      effect: {
        type: String,
        required: true,
        trim: true
      },
      onset: {
        type: Date
      },
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe'],
        required: true
      },
      management: {
        type: String,
        trim: true
      }
    }],
    functionalStatus: {
      independenceLevel: {
        type: String,
        enum: ['independent', 'modified_independent', 'supervised', 'minimal_assist', 'moderate_assist', 'maximal_assist', 'total_assist']
      },
      workCapacity: {
        type: String,
        enum: ['full_capacity', 'reduced_capacity', 'unable_to_work', 'retired', 'not_applicable']
      }
    },
    recurrance: {
      occurred: {
        type: Boolean,
        default: false
      },
      date: {
        type: Date
      },
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe']
      },
      timeToRecurrence: {
        type: Number // in days
      }
    }
  },
  dataQuality: {
    completeness: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    missingData: [{
      field: {
        type: String,
        required: true,
        trim: true
      },
      reason: {
        type: String,
        enum: ['patient_unavailable', 'technical_issue', 'not_applicable', 'refused', 'lost_followup'],
        required: true
      }
    }],
    dataSource: {
      type: String,
      enum: ['electronic_health_record', 'patient_reported', 'caregiver_reported', 'physician_assessment', 'mixed'],
      required: true
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    },
    dataCollector: {
      type: String,
      trim: true
    }
  },
  aiAnalysis: {
    outcomePrediction: {
      predictedSuccess: {
        type: Number,
        min: 0,
        max: 100
      },
      actualSuccess: {
        type: Number,
        min: 0,
        max: 100
      },
      predictionAccuracy: {
        type: Number,
        min: 0,
        max: 100
      },
      factors: [{
        factor: {
          type: String,
          required: true,
          trim: true
        },
        impact: {
          type: String,
          enum: ['positive', 'negative', 'neutral'],
          required: true
        },
        weight: {
          type: Number,
          min: 0,
          max: 1
        }
      }]
    },
    patternRecognition: {
      responsePattern: {
        type: String,
        enum: ['rapid_responder', 'gradual_responder', 'delayed_responder', 'non_responder', 'partial_responder'],
        default: 'non_responder'
      },
      similarPatients: [{
        patientId: {
          type: String,
          trim: true
        },
        similarity: {
          type: Number,
          min: 0,
          max: 100
        },
        outcome: {
          type: String,
          trim: true
        }
      }],
      riskFactors: [{
        factor: {
          type: String,
          required: true,
          trim: true
        },
        riskLevel: {
          type: String,
          enum: ['low', 'moderate', 'high'],
          required: true
        }
      }]
    },
    recommendations: [{
      type: {
        type: String,
        enum: ['continue_treatment', 'modify_treatment', 'discontinue_treatment', 'add_treatment', 'monitor_closely'],
        required: true
      },
      rationale: {
        type: String,
        required: true,
        trim: true
      },
      confidence: {
        type: Number,
        min: 0,
        max: 100,
        required: true
      },
      urgency: {
        type: String,
        enum: ['low', 'moderate', 'high', 'urgent'],
        default: 'moderate'
      }
    }],
    modelVersion: {
      type: String,
      required: true,
      default: '1.0'
    },
    analysisDate: {
      type: Date,
      default: Date.now
    }
  },
  followUpSchedule: [{
    scheduledDate: {
      type: Date,
      required: true
    },
    purpose: {
      type: String,
      required: true,
      trim: true
    },
    completed: {
      type: Boolean,
      default: false
    },
    completedDate: {
      type: Date
    },
    findings: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    nextAction: {
      type: String,
      trim: true
    }
  }],
  studyParticipation: {
    isPartOfStudy: {
      type: Boolean,
      default: false
    },
    studyName: {
      type: String,
      trim: true
    },
    studyPhase: {
      type: String,
      enum: ['phase_1', 'phase_2', 'phase_3', 'phase_4', 'real_world_evidence'],
      trim: true
    },
    consentDate: {
      type: Date
    },
    withdrawalDate: {
      type: Date
    }
  },
  privacy: {
    consentForDataUse: {
      type: Boolean,
      required: true,
      default: false
    },
    consentDate: {
      type: Date
    },
    dataRetentionPeriod: {
      type: Number, // in years
      default: 7
    },
    anonymized: {
      type: Boolean,
      default: false
    },
    sharedWithResearchers: {
      type: Boolean,
      default: false
    }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  status: {
    type: String,
    enum: ['active', 'completed', 'incomplete', 'lost_followup', 'withdrawn'],
    default: 'active',
    index: true
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  createdBy: {
    type: String,
    required: true,
    trim: true
  },
  lastModifiedBy: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
treatmentOutcomeSchema.index({ patientId: 1, treatmentId: 1 });
treatmentOutcomeSchema.index({ 'treatmentDetails.startDate': -1 });
treatmentOutcomeSchema.index({ 'treatmentDetails.type': 1, 'treatmentDetails.status': 1 });
treatmentOutcomeSchema.index({ 'clinicalAssessment.treatmentResponse': 1 });
treatmentOutcomeSchema.index({ 'adverseEvents.severity': 1, 'adverseEvents.resolved': 1 });
treatmentOutcomeSchema.index({ 'aiAnalysis.patternRecognition.responsePattern': 1 });

// Virtual fields
treatmentOutcomeSchema.virtual('treatmentDurationDays').get(function() {
  if (this.treatmentDetails.endDate) {
    return Math.floor((this.treatmentDetails.endDate - this.treatmentDetails.startDate) / (1000 * 60 * 60 * 24));
  }
  return Math.floor((new Date() - this.treatmentDetails.startDate) / (1000 * 60 * 60 * 24));
});

treatmentOutcomeSchema.virtual('overallImprovement').get(function() {
  if (this.primaryOutcome && this.primaryOutcome.percentageImprovement !== undefined) {
    return this.primaryOutcome.percentageImprovement;
  }
  return 0;
});

treatmentOutcomeSchema.virtual('totalAdverseEvents').get(function() {
  return this.adverseEvents ? this.adverseEvents.length : 0;
});

treatmentOutcomeSchema.virtual('seriousAdverseEvents').get(function() {
  return this.adverseEvents ? 
    this.adverseEvents.filter(ae => ae.seriousness === 'serious').length : 0;
});

treatmentOutcomeSchema.virtual('adherenceScore').get(function() {
  return this.adherence && this.adherence.overallAdherence ? 
    this.adherence.overallAdherence.composite : 0;
});

treatmentOutcomeSchema.virtual('qualityOfLifeImprovement').get(function() {
  return this.qualityOfLife && this.qualityOfLife.overallScore ? 
    this.qualityOfLife.overallScore.change : 0;
});

treatmentOutcomeSchema.virtual('treatmentSuccess').get(function() {
  // Define success based on multiple criteria
  let successScore = 0;
  
  // Primary outcome achievement
  if (this.primaryOutcome && this.primaryOutcome.achieved) {
    successScore += 40;
  }
  
  // Treatment response
  if (this.clinicalAssessment && this.clinicalAssessment.treatmentResponse) {
    const responseMap = {
      'excellent': 30,
      'good': 20,
      'partial': 10,
      'minimal': 5,
      'none': 0,
      'intolerant': -10
    };
    successScore += responseMap[this.clinicalAssessment.treatmentResponse] || 0;
  }
  
  // Adherence
  if (this.adherenceScore >= 80) successScore += 15;
  else if (this.adherenceScore >= 60) successScore += 10;
  else if (this.adherenceScore >= 40) successScore += 5;
    // Quality of life improvement
  if (this.qualityOfLifeImprovement > 10) successScore += 15;
  else if (this.qualityOfLifeImprovement > 5) successScore += 10;
  else if (this.qualityOfLifeImprovement > 0) successScore += 5;
  
  // Serious adverse events penalty
  if (this.seriousAdverseEvents > 0) successScore -= (this.seriousAdverseEvents * 10);
  
  // Normalize to 0-100 scale
  successScore = Math.max(0, Math.min(100, successScore));
  
  if (successScore >= 80) return 'excellent';
  if (successScore >= 65) return 'good';
  if (successScore >= 50) return 'moderate';
  if (successScore >= 35) return 'poor';
  return 'failed';
});

treatmentOutcomeSchema.virtual('riskBenefitRatio').get(function() {
  const benefits = this.overallImprovement || 0;
  const risks = (this.seriousAdverseEvents * 20) + (this.totalAdverseEvents * 5);
  
  if (risks === 0) return benefits > 0 ? 'highly_favorable' : 'neutral';
  
  const ratio = benefits / risks;
  if (ratio >= 5) return 'highly_favorable';
  if (ratio >= 2) return 'favorable';
  if (ratio >= 1) return 'balanced';
  if (ratio >= 0.5) return 'unfavorable';
  return 'highly_unfavorable';
});

treatmentOutcomeSchema.virtual('followUpCompliance').get(function() {
  if (!this.followUpSchedule || this.followUpSchedule.length === 0) return 100;
  
  const completed = this.followUpSchedule.filter(f => f.completed).length;
  return ((completed / this.followUpSchedule.length) * 100).toFixed(2);
});

// Pre-save middleware
treatmentOutcomeSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Auto-generate outcome ID if not provided
  if (!this.outcomeId) {
    const treatmentType = this.treatmentDetails.type.toUpperCase().substring(0, 3);
    const timestamp = Date.now().toString().slice(-6);
    this.outcomeId = `TO_${treatmentType}_${timestamp}`;
  }
  
  // Calculate data completeness
  this.calculateDataCompleteness();
  
  // Update primary outcome achievement status
  if (this.primaryOutcome && this.primaryOutcome.followUp.length > 0) {
    this.checkPrimaryOutcomeAchievement();
  }
  
  // Update treatment status based on duration and outcomes
  this.updateTreatmentStatus();
  
  // Calculate adherence scores
  this.calculateOverallAdherence();
  
  // Auto-resolve adverse events if resolution date is set
  this.updateAdverseEventStatus();
  
  next();
});

// Static methods
treatmentOutcomeSchema.statics.findByTreatment = function(treatmentId, status) {
  const query = { treatmentId, isActive: true };
  if (status) query['treatmentDetails.status'] = status;
  
  return this.find(query).sort({ 'treatmentDetails.startDate': -1 });
};

treatmentOutcomeSchema.statics.findByPatient = function(patientId, limit = 10) {
  return this.find({ patientId, isActive: true })
    .sort({ 'treatmentDetails.startDate': -1 })
    .limit(limit)
    .populate('treatmentId', 'name type category');
};

treatmentOutcomeSchema.statics.getSuccessRateByTreatment = function(treatmentId) {
  return this.aggregate([
    { $match: { treatmentId: mongoose.Types.ObjectId(treatmentId), isActive: true } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        successful: {
          $sum: {
            $cond: [
              { $in: ['$clinicalAssessment.treatmentResponse', ['excellent', 'good']] },
              1,
              0
            ]
          }
        }
      }
    },
    {
      $project: {
        successRate: {
          $cond: [
            { $eq: ['$total', 0] },
            0,
            { $multiply: [{ $divide: ['$successful', '$total'] }, 100] }
          ]
        }
      }
    }
  ]);
};

treatmentOutcomeSchema.statics.getAdverseEventProfile = function(treatmentId) {
  return this.aggregate([
    { $match: { treatmentId: mongoose.Types.ObjectId(treatmentId), isActive: true } },
    { $unwind: '$adverseEvents' },
    {
      $group: {
        _id: {
          event: '$adverseEvents.event',
          severity: '$adverseEvents.severity'
        },
        count: { $sum: 1 },
        frequency: { $avg: { $cond: ['$adverseEvents.resolved', 1, 0] } }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

treatmentOutcomeSchema.statics.getOutcomesByCondition = function(condition, severity) {
  const query = { 
    'treatmentDetails.indication.condition': { $regex: new RegExp(condition, 'i') },
    isActive: true
  };
  
  if (severity) {
    query['treatmentDetails.indication.severity'] = severity;
  }
  
  return this.find(query).select({
    'treatmentDetails': 1,
    'primaryOutcome': 1,
    'clinicalAssessment.treatmentResponse': 1,
    'adverseEvents.severity': 1
  });
};

treatmentOutcomeSchema.statics.getRealWorldEvidence = function(treatmentId, timeframe = 365) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - timeframe);
  
  return this.aggregate([
    {
      $match: {
        treatmentId: mongoose.Types.ObjectId(treatmentId),
        'treatmentDetails.startDate': { $gte: cutoffDate },
        isActive: true
      }
    },
    {
      $group: {
        _id: null,
        totalPatients: { $sum: 1 },
        averageAge: { $avg: '$patientId.age' },
        successfulOutcomes: {
          $sum: {
            $cond: [
              { $in: ['$clinicalAssessment.treatmentResponse', ['excellent', 'good']] },
              1,
              0
            ]
          }
        },
        totalAdverseEvents: { $sum: { $size: '$adverseEvents' } },
        averageAdherence: { $avg: '$adherence.overallAdherence.composite' },
        averageQoLImprovement: { $avg: '$qualityOfLife.overallScore.change' }
      }
    }
  ]);
};

// Instance methods
treatmentOutcomeSchema.methods.addSymptomAssessment = function(symptomData) {
  const existingSymptom = this.symptomAssessments.find(sa => sa.symptom === symptomData.symptom);
  
  if (existingSymptom) {
    existingSymptom.followUp.push({
      assessmentDate: symptomData.assessmentDate,
      daysSinceStart: this.calculateDaysSinceStart(symptomData.assessmentDate),
      severity: symptomData.severity,
      frequency: symptomData.frequency,
      impact: symptomData.impact,
      notes: symptomData.notes
    });
    
    // Update improvement metrics
    this.updateSymptomImprovement(existingSymptom);
  } else {
    this.symptomAssessments.push(symptomData);
  }
  
  return this.save();
};

treatmentOutcomeSchema.methods.addBiomarkerResult = function(biomarkerData) {
  const existingBiomarker = this.biomarkers.find(b => b.name === biomarkerData.name);
  
  if (existingBiomarker) {
    existingBiomarker.followUp.push({
      value: biomarkerData.value,
      date: biomarkerData.date,
      daysSinceStart: this.calculateDaysSinceStart(biomarkerData.date),
      interpretation: biomarkerData.interpretation,
      testMethod: biomarkerData.testMethod,
      laboratoryName: biomarkerData.laboratoryName,
      notes: biomarkerData.notes
    });
    
    // Update trends
    this.updateBiomarkerTrends(existingBiomarker);
  } else {
    this.biomarkers.push(biomarkerData);
  }
  
  return this.save();
};

treatmentOutcomeSchema.methods.recordAdverseEvent = function(eventData) {
  // Auto-generate event ID
  if (!eventData.eventId) {
    eventData.eventId = `AE_${Date.now().toString().slice(-8)}`;
  }
  
  // Calculate days since treatment start
  eventData.onset.daysSinceStart = this.calculateDaysSinceStart(eventData.onset.date);
  
  this.adverseEvents.push(eventData);
  
  // Trigger safety alert if serious
  if (eventData.seriousness === 'serious' || eventData.severity === 'life_threatening') {
    this.triggerSafetyAlert(eventData);
  }
  
  return this.save();
};

treatmentOutcomeSchema.methods.updatePrimaryOutcome = function(value, date, assessor, method) {
  this.primaryOutcome.followUp.push({
    value: value,
    date: date || new Date(),
    daysSinceStart: this.calculateDaysSinceStart(date || new Date()),
    assessor: assessor,
    method: method
  });
  
  // Check if target is achieved
  this.checkPrimaryOutcomeAchievement();
  
  return this.save();
};

treatmentOutcomeSchema.methods.calculateDaysSinceStart = function(date) {
  const startDate = this.treatmentDetails.startDate;
  const targetDate = new Date(date);
  return Math.floor((targetDate - startDate) / (1000 * 60 * 60 * 24));
};

treatmentOutcomeSchema.methods.checkPrimaryOutcomeAchievement = function() {
  if (!this.primaryOutcome.followUp || this.primaryOutcome.followUp.length === 0) {
    return;
  }
  
  const latestValue = this.primaryOutcome.followUp[this.primaryOutcome.followUp.length - 1].value;
  const targetValue = this.primaryOutcome.target.value;
  const baselineValue = this.primaryOutcome.baseline.value;
  
  // Simple comparison - can be made more sophisticated based on measure type
  if (typeof latestValue === 'number' && typeof targetValue === 'number') {
    this.primaryOutcome.achieved = latestValue >= targetValue;
    
    if (typeof baselineValue === 'number') {
      this.primaryOutcome.percentageImprovement = 
        ((latestValue - baselineValue) / Math.abs(baselineValue)) * 100;
    }
    
    // Calculate time to achievement
    if (this.primaryOutcome.achieved && !this.primaryOutcome.timeToAchievement) {
      const achievementDate = this.primaryOutcome.followUp[this.primaryOutcome.followUp.length - 1].date;
      this.primaryOutcome.timeToAchievement = this.calculateDaysSinceStart(achievementDate);
    }
  }
};

treatmentOutcomeSchema.methods.updateSymptomImprovement = function(symptomAssessment) {
  if (symptomAssessment.followUp.length === 0) return;
  
  const baseline = symptomAssessment.baseline;
  const latest = symptomAssessment.followUp[symptomAssessment.followUp.length - 1];
  
  // Calculate severity change
  symptomAssessment.improvement.severityChange = baseline.severity - latest.severity;
  
  // Calculate frequency change
  const frequencyMap = { never: 0, rarely: 1, sometimes: 2, often: 3, always: 4 };
  const baselineFreq = frequencyMap[baseline.frequency];
  const latestFreq = frequencyMap[latest.frequency];
  
  if (latestFreq < baselineFreq - 1) symptomAssessment.improvement.frequencyChange = 'much_better';
  else if (latestFreq < baselineFreq) symptomAssessment.improvement.frequencyChange = 'better';
  else if (latestFreq === baselineFreq) symptomAssessment.improvement.frequencyChange = 'no_change';
  else if (latestFreq > baselineFreq + 1) symptomAssessment.improvement.frequencyChange = 'much_worse';
  else symptomAssessment.improvement.frequencyChange = 'worse';
  
  // Calculate overall improvement percentage
  const severityImprovement = (symptomAssessment.improvement.severityChange / baseline.severity) * 100;
  const frequencyImprovement = ((baselineFreq - latestFreq) / baselineFreq) * 100;
  symptomAssessment.improvement.overallImprovement = (severityImprovement + frequencyImprovement) / 2;
};

treatmentOutcomeSchema.methods.updateBiomarkerTrends = function(biomarker) {
  if (biomarker.followUp.length < 2) return;
  
  const values = biomarker.followUp.map(f => f.value).slice(-5); // Last 5 values
  const trend = this.calculateTrend(values);
  
  biomarker.trends.direction = trend;
  
  // Calculate percentage change from baseline
  const baseline = biomarker.baseline.value;
  const latest = biomarker.followUp[biomarker.followUp.length - 1].value;
  biomarker.trends.percentageChange = ((latest - baseline) / Math.abs(baseline)) * 100;
  
  // Check if target range is reached
  if (biomarker.normalRange && biomarker.normalRange.min && biomarker.normalRange.max) {
    biomarker.trends.targetReached = latest >= biomarker.normalRange.min && latest <= biomarker.normalRange.max;
  }
  
  // Determine clinical significance
  if (Math.abs(biomarker.trends.percentageChange) > 50) {
    biomarker.trends.clinicalSignificance = 'highly_significant';
  } else if (Math.abs(biomarker.trends.percentageChange) > 20) {
    biomarker.trends.clinicalSignificance = 'clinically_significant';
  } else {
    biomarker.trends.clinicalSignificance = 'not_significant';
  }
};

treatmentOutcomeSchema.methods.calculateTrend = function(values) {
  if (values.length < 2) return 'stable';
  
  let increasing = 0;
  let decreasing = 0;
  
  for (let i = 1; i < values.length; i++) {
    if (values[i] > values[i-1]) increasing++;
    else if (values[i] < values[i-1]) decreasing++;
  }
  
  const total = values.length - 1;
  if (increasing / total > 0.7) return 'improving';
  if (decreasing / total > 0.7) return 'worsening';
  if (Math.abs(increasing - decreasing) / total < 0.3) return 'fluctuating';
  return 'stable';
};

treatmentOutcomeSchema.methods.calculateDataCompleteness = function() {
  const requiredFields = [
    'primaryOutcome.baseline',
    'treatmentDetails',
    'patientSatisfaction.overallSatisfaction'
  ];
  
  const optionalFields = [
    'symptomAssessments',
    'biomarkers',
    'qualityOfLife',
    'functionalAssessments',
    'adherence'
  ];
  
  let completedRequired = 0;
  let completedOptional = 0;
  
  // Check required fields
  requiredFields.forEach(field => {
    if (this.get(field)) completedRequired++;
  });
  
  // Check optional fields
  optionalFields.forEach(field => {
    const value = this.get(field);
    if (value && (Array.isArray(value) ? value.length > 0 : Object.keys(value).length > 0)) {
      completedOptional++;
    }
  });
  
  const totalFields = requiredFields.length + optionalFields.length;
  const completedFields = completedRequired + completedOptional;
  
  this.dataQuality.completeness = ((completedFields / totalFields) * 100).toFixed(2);
};

treatmentOutcomeSchema.methods.updateTreatmentStatus = function() {
  const now = new Date();
  const startDate = this.treatmentDetails.startDate;
  const plannedDuration = this.treatmentDetails.duration.planned;
  const actualDays = Math.floor((now - startDate) / (1000 * 60 * 60 * 24));
  
  // Auto-complete treatment if planned duration is exceeded
  if (actualDays >= plannedDuration && this.treatmentDetails.status === 'active') {
    this.treatmentDetails.status = 'completed';
    this.treatmentDetails.endDate = now;
    this.treatmentDetails.duration.actual = actualDays;
  }
  
  // Check for treatment failure based on lack of response
  if (actualDays > (plannedDuration * 0.5) && 
      this.clinicalAssessment.treatmentResponse === 'none' &&
      this.treatmentDetails.status === 'active') {
    this.clinicalAssessment.treatmentResponse = 'minimal';
  }
};

treatmentOutcomeSchema.methods.calculateOverallAdherence = function() {
  if (!this.adherence) return;
  
  let totalAdherence = 0;
  let count = 0;
  
  // Medication adherence
  if (this.adherence.medicationAdherence && this.adherence.medicationAdherence.length > 0) {
    const medAdherence = this.adherence.medicationAdherence.reduce(
      (sum, med) => sum + med.actual.adherenceRate, 0
    ) / this.adherence.medicationAdherence.length;
    totalAdherence += medAdherence;
    count++;
  }
  
  // Lifestyle adherence
  if (this.adherence.lifestyleAdherence && this.adherence.lifestyleAdherence.length > 0) {
    const lifestyleAdherence = this.adherence.lifestyleAdherence.reduce(
      (sum, lifestyle) => sum + lifestyle.adherenceRate, 0
    ) / this.adherence.lifestyleAdherence.length;
    totalAdherence += lifestyleAdherence;
    count++;
  }
  
  // Appointment adherence
  if (this.adherence.appointmentAdherence && this.adherence.appointmentAdherence.scheduled > 0) {
    totalAdherence += this.adherence.appointmentAdherence.adherenceRate;
    count++;
  }
  
  if (count > 0) {
    this.adherence.overallAdherence.composite = (totalAdherence / count).toFixed(2);
    
    // Categorize adherence
    const composite = this.adherence.overallAdherence.composite;
    if (composite >= 90) this.adherence.overallAdherence.category = 'excellent';
    else if (composite >= 80) this.adherence.overallAdherence.category = 'good';
    else if (composite >= 60) this.adherence.overallAdherence.category = 'fair';
    else this.adherence.overallAdherence.category = 'poor';
  }
};

treatmentOutcomeSchema.methods.updateAdverseEventStatus = function() {
  this.adverseEvents.forEach(ae => {
    if (ae.resolutionDate && !ae.resolved) {
      ae.resolved = true;
      ae.duration = Math.floor((ae.resolutionDate - ae.onset.date) / (1000 * 60 * 60 * 24));
    }
  });
};

treatmentOutcomeSchema.methods.triggerSafetyAlert = function(eventData) {
  // This method would typically send alerts to healthcare providers
  // For now, we'll just log the event and mark it for review
  console.log(`SAFETY ALERT: Serious adverse event reported - ${eventData.event}`);
  
  // Add to tags for easy identification
  if (!this.tags.includes('safety_alert')) {
    this.tags.push('safety_alert');
  }
};

treatmentOutcomeSchema.methods.generateOutcomeReport = function() {
  const report = {
    summary: {
      treatmentName: this.treatmentDetails.name,
      duration: this.treatmentDurationDays,
      status: this.treatmentDetails.status,
      overallSuccess: this.treatmentSuccess,
      riskBenefitRatio: this.riskBenefitRatio
    },
    effectiveness: {
      primaryOutcomeAchieved: this.primaryOutcome.achieved,
      percentageImprovement: this.primaryOutcome.percentageImprovement,
      treatmentResponse: this.clinicalAssessment.treatmentResponse,
      qualityOfLifeChange: this.qualityOfLifeImprovement
    },
    safety: {
      totalAdverseEvents: this.totalAdverseEvents,
      seriousAdverseEvents: this.seriousAdverseEvents,
      resolved: this.adverseEvents.filter(ae => ae.resolved).length,
      ongoing: this.adverseEvents.filter(ae => !ae.resolved).length
    },
    adherence: {
      overallScore: this.adherenceScore,
      category: this.adherence?.overallAdherence?.category,
      followUpCompliance: this.followUpCompliance
    },
    patientSatisfaction: {
      overall: this.patientSatisfaction.overallSatisfaction?.score,
      effectiveness: this.patientSatisfaction.treatmentEffectiveness?.score,
      tolerance: this.patientSatisfaction.sideEffectTolerance?.score,
      convenience: this.patientSatisfaction.treatmentConvenience?.score
    },
    recommendations: this.aiAnalysis?.recommendations || []
  };
  
  return report;
};

treatmentOutcomeSchema.methods.scheduleFollowUp = function(followUpData) {
  this.followUpSchedule.push({
    scheduledDate: followUpData.scheduledDate,
    purpose: followUpData.purpose,
    completed: false
  });
  
  return this.save();
};

treatmentOutcomeSchema.methods.completeFollowUp = function(scheduleId, findings, nextAction) {
  const followUp = this.followUpSchedule.id(scheduleId);
  if (followUp) {
    followUp.completed = true;
    followUp.completedDate = new Date();
    followUp.findings = findings;
    followUp.nextAction = nextAction;
  }
  
  return this.save();
};

treatmentOutcomeSchema.methods.exportForResearch = function(anonymize = true) {
  const data = this.toObject();
  
  if (anonymize) {
    // Remove identifying information
    delete data.patientId;
    delete data.hospitalId;
    delete data.createdBy;
    delete data.lastModifiedBy;
    delete data.dataQuality.dataCollector;
    
    // Anonymize dates (keep relative timing)
    const baseDate = new Date('2020-01-01');
    const startDate = this.treatmentDetails.startDate;
    
    data.treatmentDetails.startDate = baseDate;
    if (data.treatmentDetails.endDate) {
      const daysDiff = Math.floor((data.treatmentDetails.endDate - startDate) / (1000 * 60 * 60 * 24));
      data.treatmentDetails.endDate = new Date(baseDate.getTime() + (daysDiff * 24 * 60 * 60 * 1000));
    }
  }
  
  return data;
};

// Export the model
module.exports = mongoose.model('TreatmentOutcome', treatmentOutcomeSchema);
