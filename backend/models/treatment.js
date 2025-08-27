const mongoose = require('mongoose');

const medicationSchema = new mongoose.Schema({
  medicationId: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  name: {
    generic: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    brand: [{
      type: String,
      trim: true
    }],
    international: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      country: {
        type: String,
        required: true,
        trim: true
      }
    }]
  },
  category: {
    type: String,
    required: true,
    enum: [
      'antibiotic', 'antiviral', 'antifungal', 'analgesic', 'anti_inflammatory',
      'antihypertensive', 'antidiabetic', 'anticoagulant', 'bronchodilator',
      'corticosteroid', 'antihistamine', 'antacid', 'laxative', 'diuretic',
      'antidepressant', 'anxiolytic', 'antipsychotic', 'anticonvulsant',
      'hormone', 'vitamin', 'supplement', 'vaccine', 'other'
    ]
  },
  classification: {
    atcCode: {
      type: String,
      trim: true,
      uppercase: true,
      match: [/^[A-Z][0-9]{2}[A-Z]{2}[0-9]{2}$/, 'Please enter a valid ATC code']
    },
    therapeuticClass: {
      type: String,
      required: true,
      trim: true
    },
    pharmacologicalClass: {
      type: String,
      trim: true
    },
    chemicalClass: {
      type: String,
      trim: true
    }
  },
  dosage: {
    strength: {
      type: String,
      required: true,
      trim: true
    },
    unit: {
      type: String,
      required: true,
      enum: ['mg', 'g', 'ml', 'l', 'units', 'mcg', 'iu', 'mmol', 'drops', 'puffs', 'patches']
    },
    form: {
      type: String,
      required: true,
      enum: [
        'tablet', 'capsule', 'syrup', 'suspension', 'injection', 'cream',
        'ointment', 'drops', 'spray', 'inhaler', 'patch', 'suppository',
        'gel', 'lotion', 'powder', 'solution', 'emulsion'
      ]
    },
    route: {
      type: String,
      required: true,
      enum: ['oral', 'iv', 'im', 'sc', 'topical', 'inhalation', 'nasal', 'ophthalmic', 'otic', 'rectal', 'vaginal', 'sublingual']
    }
  },
  frequency: {
    timesPerDay: {
      type: Number,
      required: true,
      min: 0.25, // Once every 4 days
      max: 24
    },
    interval: {
      type: String,
      required: true,
      enum: [
        'once_daily', 'twice_daily', 'three_times_daily', 'four_times_daily',
        'every_6_hours', 'every_8_hours', 'every_12_hours', 'weekly',
        'monthly', 'as_needed', 'before_meals', 'after_meals', 'at_bedtime'
      ]
    },
    specificTimes: [{
      type: String,
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
    }],
    withFood: {
      type: String,
      enum: ['required', 'preferred', 'avoid', 'irrelevant'],
      default: 'irrelevant'
    }
  },
  duration: {
    type: {
      type: String,
      required: true,
      enum: ['fixed', 'until_symptoms_resolve', 'chronic', 'as_needed', 'course_completion']
    },
    value: {
      type: Number,
      min: 1
    },
    unit: {
      type: String,
      enum: ['days', 'weeks', 'months', 'years'],
      required: function() {
        return this.duration.type === 'fixed';
      }
    },
    maxDuration: {
      value: {
        type: Number
      },
      unit: {
        type: String,
        enum: ['days', 'weeks', 'months', 'years']
      }
    }
  },
  indications: [{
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
      enum: ['mild', 'moderate', 'severe', 'any'],
      default: 'any'
    },
    lineOfTherapy: {
      type: String,
      enum: ['first_line', 'second_line', 'third_line', 'rescue', 'adjunct'],
      default: 'first_line'
    },
    evidenceLevel: {
      type: String,
      enum: ['established', 'probable', 'possible', 'investigational'],
      default: 'established'
    }
  }],
  contraindications: [{
    type: {
      type: String,
      required: true,
      enum: ['absolute', 'relative']
    },
    condition: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      enum: ['mild', 'moderate', 'severe', 'life_threatening'],
      required: true
    }
  }],
  sideEffects: [{
    effect: {
      type: String,
      required: true,
      trim: true
    },
    frequency: {
      type: String,
      required: true,
      enum: ['very_rare', 'rare', 'uncommon', 'common', 'very_common']
    },
    severity: {
      type: String,
      required: true,
      enum: ['mild', 'moderate', 'severe', 'life_threatening']
    },
    system: {
      type: String,
      enum: [
        'gastrointestinal', 'cardiovascular', 'respiratory', 'neurological',
        'dermatological', 'hematological', 'hepatic', 'renal', 'endocrine',
        'psychiatric', 'musculoskeletal', 'ophthalmic', 'otic', 'other'
      ]
    },
    onset: {
      type: String,
      enum: ['immediate', 'early', 'delayed', 'late'],
      default: 'early'
    },
    reversibility: {
      type: String,
      enum: ['reversible', 'partially_reversible', 'irreversible', 'unknown'],
      default: 'reversible'
    }
  }],
  interactions: [{
    drug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    severity: {
      type: String,
      required: true,
      enum: ['minor', 'moderate', 'major', 'contraindicated']
    },
    mechanism: {
      type: String,
      required: true,
      trim: true
    },
    effect: {
      type: String,
      required: true,
      trim: true
    },
    management: {
      type: String,
      required: true,
      trim: true
    },
    evidence: {
      type: String,
      enum: ['theoretical', 'case_reports', 'studies', 'established'],
      default: 'established'
    }
  }],
  monitoring: [{
    parameter: {
      type: String,
      required: true,
      trim: true
    },
    frequency: {
      type: String,
      required: true,
      trim: true
    },
    normalRange: {
      type: String,
      trim: true
    },
    actionRequired: {
      type: String,
      trim: true
    },
    priority: {
      type: String,
      enum: ['routine', 'important', 'critical'],
      default: 'routine'
    }
  }],
  specialInstructions: [{
    instruction: {
      type: String,
      required: true,
      trim: true
    },
    importance: {
      type: String,
      enum: ['info', 'important', 'critical'],
      default: 'info'
    },
    category: {
      type: String,
      enum: ['administration', 'storage', 'lifestyle', 'monitoring', 'safety'],
      required: true
    }
  }],
  cost: {
    averagePrice: {
      type: Number,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD',
      enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
    },
    priceRange: {
      min: {
        type: Number,
        min: 0
      },
      max: {
        type: Number,
        min: 0
      }
    },
    insuranceCovered: {
      type: Boolean,
      default: true
    }
  }
}, { _id: false });

const procedureSchema = new mongoose.Schema({
  procedureId: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: [
      'diagnostic', 'therapeutic', 'surgical', 'interventional',
      'preventive', 'rehabilitative', 'palliative', 'cosmetic'
    ]
  },
  category: {
    type: String,
    required: true,
    enum: [
      'cardiovascular', 'respiratory', 'gastrointestinal', 'neurological',
      'orthopedic', 'urological', 'gynecological', 'dermatological',
      'ophthalmic', 'ent', 'general_surgery', 'emergency', 'radiology',
      'laboratory', 'pathology', 'rehabilitation', 'other'
    ]
  },
  complexity: {
    type: String,
    required: true,
    enum: ['simple', 'moderate', 'complex', 'highly_complex']
  },
  invasiveness: {
    type: String,
    required: true,
    enum: ['non_invasive', 'minimally_invasive', 'invasive', 'highly_invasive']
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  indications: [{
    condition: {
      type: String,
      required: true,
      trim: true
    },
    urgency: {
      type: String,
      enum: ['elective', 'urgent', 'emergent'],
      default: 'elective'
    },
    evidenceLevel: {
      type: String,
      enum: ['established', 'probable', 'possible', 'investigational'],
      default: 'established'
    }
  }],
  contraindications: [{
    type: {
      type: String,
      required: true,
      enum: ['absolute', 'relative']
    },
    condition: {
      type: String,
      required: true,
      trim: true
    },
    reason: {
      type: String,
      required: true,
      trim: true
    }
  }],
  prerequisites: [{
    requirement: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      required: true,
      enum: ['preparation', 'consent', 'lab_test', 'imaging', 'consultation', 'equipment']
    },
    mandatory: {
      type: Boolean,
      default: true
    },
    timeframe: {
      type: String,
      trim: true
    }
  }],
  duration: {
    estimated: {
      type: Number,
      required: true,
      min: 1 // in minutes
    },
    range: {
      min: {
        type: Number,
        min: 1
      },
      max: {
        type: Number,
        min: 1
      }
    }
  },
  anesthesia: {
    type: {
      type: String,
      enum: ['none', 'local', 'regional', 'general', 'sedation'],
      default: 'none'
    },
    agent: {
      type: String,
      trim: true
    },
    duration: {
      type: Number // in minutes
    }
  },
  risks: [{
    risk: {
      type: String,
      required: true,
      trim: true
    },
    probability: {
      type: String,
      required: true,
      enum: ['very_low', 'low', 'moderate', 'high', 'very_high']
    },
    severity: {
      type: String,
      required: true,
      enum: ['minor', 'moderate', 'major', 'catastrophic']
    },
    timeframe: {
      type: String,
      enum: ['immediate', 'early', 'late', 'delayed'],
      default: 'immediate'
    },
    prevention: {
      type: String,
      trim: true
    }
  }],
  recovery: {
    inHospital: {
      duration: {
        type: Number, // in days
        default: 0
      },
      monitoring: [{
        parameter: {
          type: String,
          required: true,
          trim: true
        },
        frequency: {
          type: String,
          required: true,
          trim: true
        }
      }]
    },
    outpatient: {
      restrictedActivity: {
        type: Number, // in days
        default: 0
      },
      fullRecovery: {
        type: Number, // in days
        default: 1
      },
      followUpRequired: {
        type: Boolean,
        default: true
      },
      followUpSchedule: [{
        timepoint: {
          type: String,
          required: true,
          trim: true
        },
        purpose: {
          type: String,
          required: true,
          trim: true
        }
      }]
    }
  },
  alternatives: [{
    procedure: {
      type: String,
      required: true,
      trim: true
    },
    advantages: [{
      type: String,
      trim: true
    }],
    disadvantages: [{
      type: String,
      trim: true
    }],
    applicability: {
      type: String,
      trim: true
    }
  }],
  cost: {
    estimated: {
      type: Number,
      min: 0
    },
    range: {
      min: {
        type: Number,
        min: 0
      },
      max: {
        type: Number,
        min: 0
      }
    },
    currency: {
      type: String,
      default: 'USD'
    },
    includes: [{
      type: String,
      trim: true
    }],
    excludes: [{
      type: String,
      trim: true
    }]
  }
}, { _id: false });

const lifestyleInterventionSchema = new mongoose.Schema({
  interventionId: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: [
      'diet', 'exercise', 'sleep', 'stress_management', 'smoking_cessation',
      'alcohol_reduction', 'weight_management', 'behavior_modification',
      'environmental', 'social_support', 'education', 'self_monitoring'
    ]
  },
  type: {
    type: String,
    required: true,
    enum: ['behavioral', 'dietary', 'physical', 'psychological', 'environmental', 'educational']
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  goals: [{
    goal: {
      type: String,
      required: true,
      trim: true
    },
    measurable: {
      type: String,
      trim: true
    },
    timeframe: {
      type: String,
      trim: true
    },
    priority: {
      type: String,
      enum: ['primary', 'secondary', 'tertiary'],
      default: 'primary'
    }
  }],
  instructions: [{
    step: {
      type: Number,
      required: true,
      min: 1
    },
    instruction: {
      type: String,
      required: true,
      trim: true
    },
    importance: {
      type: String,
      enum: ['essential', 'important', 'recommended', 'optional'],
      default: 'important'
    },
    frequency: {
      type: String,
      trim: true
    }
  }],
  contraindications: [{
    condition: {
      type: String,
      required: true,
      trim: true
    },
    reason: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      enum: ['caution', 'relative', 'absolute'],
      default: 'caution'
    }
  }],
  monitoring: [{
    parameter: {
      type: String,
      required: true,
      trim: true
    },
    method: {
      type: String,
      required: true,
      trim: true
    },
    frequency: {
      type: String,
      required: true,
      trim: true
    },
    targetRange: {
      type: String,
      trim: true
    }
  }],
  expectedOutcomes: [{
    outcome: {
      type: String,
      required: true,
      trim: true
    },
    timeframe: {
      type: String,
      required: true,
      trim: true
    },
    likelihood: {
      type: String,
      enum: ['low', 'moderate', 'high', 'very_high'],
      default: 'moderate'
    },
    measurability: {
      type: String,
      trim: true
    }
  }],
  resources: [{
    type: {
      type: String,
      required: true,
      enum: ['app', 'website', 'book', 'video', 'support_group', 'professional', 'tool']
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    url: {
      type: String,
      trim: true
    },
    cost: {
      type: String,
      enum: ['free', 'low_cost', 'moderate_cost', 'high_cost'],
      default: 'free'
    }
  }],
  barriers: [{
    barrier: {
      type: String,
      required: true,
      trim: true
    },
    solutions: [{
      type: String,
      required: true,
      trim: true
    }],
    likelihood: {
      type: String,
      enum: ['low', 'moderate', 'high'],
      default: 'moderate'
    }
  }]
}, { _id: false });

const monitoringPlanSchema = new mongoose.Schema({
  parameter: {
    type: String,
    required: true,
    trim: true
  },
  method: {
    type: String,
    required: true,
    enum: [
      'clinical_assessment', 'laboratory', 'imaging', 'self_monitoring',
      'device_monitoring', 'questionnaire', 'physical_examination'
    ]
  },
  frequency: {
    type: String,
    required: true,
    trim: true
  },
  targetValues: {
    normal: {
      type: String,
      trim: true
    },
    therapeutic: {
      type: String,
      trim: true
    },
    concerning: {
      type: String,
      trim: true
    },
    critical: {
      type: String,
      trim: true
    }
  },
  actions: [{
    trigger: {
      type: String,
      required: true,
      trim: true
    },
    action: {
      type: String,
      required: true,
      trim: true
    },
    urgency: {
      type: String,
      enum: ['routine', 'prompt', 'urgent', 'immediate'],
      default: 'routine'
    }
  }],
  duration: {
    type: String,
    trim: true
  },
  provider: {
    type: String,
    enum: ['patient', 'caregiver', 'healthcare_provider', 'automated'],
    default: 'healthcare_provider'
  }
}, { _id: false });

const treatmentSchema = new mongoose.Schema({
  treatmentId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
    index: 'text'
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  type: {
    type: String,
    required: true,
    enum: [
      'pharmacological', 'surgical', 'procedural', 'lifestyle', 'combination',
      'supportive', 'palliative', 'preventive', 'rehabilitative', 'alternative'
    ]
  },
  category: {
    type: String,
    required: true,
    enum: [
      'acute_care', 'chronic_management', 'preventive_care', 'emergency_care',
      'rehabilitation', 'palliative_care', 'diagnostic', 'therapeutic'
    ]
  },
  conditions: [{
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
      enum: ['mild', 'moderate', 'severe', 'critical', 'any'],
      default: 'any'
    },
    stage: {
      type: String,
      trim: true
    },
    primaryIndication: {
      type: Boolean,
      default: true
    }
  }],
  targetPopulation: {
    ageGroups: [{
      type: String,
      enum: ['pediatric', 'adolescent', 'adult', 'elderly', 'all'],
      required: true
    }],
    gender: [{
      type: String,
      enum: ['male', 'female', 'other', 'all']
    }],
    comorbidities: [{
      condition: {
        type: String,
        trim: true
      },
      impact: {
        type: String,
        enum: ['contraindicated', 'caution', 'modify_dose', 'monitor_closely'],
        default: 'monitor_closely'
      }
    }],
    specialPopulations: [{
      population: {
        type: String,
        enum: ['pregnancy', 'breastfeeding', 'renal_impairment', 'hepatic_impairment', 'immunocompromised'],
        required: true
      },
      recommendation: {
        type: String,
        required: true,
        trim: true
      }
    }]
  },
  medications: [medicationSchema],
  procedures: [procedureSchema],
  lifestyleInterventions: [lifestyleInterventionSchema],
  protocolSteps: [{
    step: {
      type: Number,
      required: true,
      min: 1
    },
    phase: {
      type: String,
      enum: ['initiation', 'maintenance', 'monitoring', 'adjustment', 'discontinuation'],
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    duration: {
      type: String,
      trim: true
    },
    prerequisites: [{
      type: String,
      trim: true
    }],
    actions: [{
      action: {
        type: String,
        required: true,
        trim: true
      },
      timing: {
        type: String,
        trim: true
      },
      provider: {
        type: String,
        enum: ['patient', 'caregiver', 'nurse', 'physician', 'specialist', 'pharmacist'],
        default: 'physician'
      }
    }],
    outcomes: [{
      expectedOutcome: {
        type: String,
        required: true,
        trim: true
      },
      criteria: {
        type: String,
        required: true,
        trim: true
      },
      nextStep: {
        type: String,
        trim: true
      }
    }]
  }],
  monitoringPlan: [monitoringPlanSchema],
  successCriteria: [{
    criterion: {
      type: String,
      required: true,
      trim: true
    },
    measurement: {
      type: String,
      required: true,
      trim: true
    },
    timeframe: {
      type: String,
      required: true,
      trim: true
    },
    target: {
      type: String,
      required: true,
      trim: true
    }
  }],
  alternatives: [{
    treatmentId: {
      type: String,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    reason: {
      type: String,
      required: true,
      trim: true
    },
    advantages: [{
      type: String,
      trim: true
    }],
    disadvantages: [{
      type: String,
      trim: true
    }],
    switchingCriteria: {
      type: String,
      trim: true
    }
  }],
  contraindications: [{
    type: {
      type: String,
      required: true,
      enum: ['absolute', 'relative']
    },
    condition: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    alternative: {
      type: String,
      trim: true
    }
  }],
  warnings: [{
    warning: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      required: true,
      enum: ['info', 'caution', 'warning', 'critical']
    },
    population: {
      type: String,
      trim: true
    },
    action: {
      type: String,
      trim: true
    }
  }],
  evidenceBase: {
    qualityOfEvidence: {
      type: String,
      required: true,
      enum: ['very_low', 'low', 'moderate', 'high']
    },
    strengthOfRecommendation: {
      type: String,
      required: true,
      enum: ['strong_for', 'conditional_for', 'conditional_against', 'strong_against']
    },
    guidelines: [{
      organization: {
        type: String,
        required: true,
        trim: true
      },
      guideline: {
        type: String,
        required: true,
        trim: true
      },
      year: {
        type: Number,
        required: true,
        min: 2000,
        max: new Date().getFullYear() + 1
      },
      url: {
        type: String,
        trim: true
      }
    }],
    keyStudies: [{
      title: {
        type: String,
        required: true,
        trim: true
      },
      authors: [{
        type: String,
        trim: true
      }],
      journal: {
        type: String,
        trim: true
      },
      year: {
        type: Number,
        required: true
      },
      pmid: {
        type: String,
        trim: true
      },
      doi: {
        type: String,
        trim: true
      },
      studyType: {
        type: String,
        enum: ['rct', 'cohort', 'case_control', 'case_series', 'review', 'meta_analysis'],
        required: true
      }
    }]
  },
  outcomes: {
    efficacy: {
      primaryEndpoint: {
        type: String,
        trim: true
      },
      secondaryEndpoints: [{
        type: String,
        trim: true
      }],
      responseRate: {
        type: Number,
        min: 0,
        max: 100
      },
      timeToResponse: {
        type: String,
        trim: true
      }
    },
    safety: {
      commonSideEffects: [{
        effect: {
          type: String,
          required: true,
          trim: true
        },
        frequency: {
          type: Number,
          min: 0,
          max: 100
        }
      }],
      seriousAdverseEvents: [{
        event: {
          type: String,
          required: true,
          trim: true
        },
        frequency: {
          type: Number,
          min: 0,
          max: 100
        }
      }],
      mortalityRate: {
        type: Number,
        min: 0,
        max: 100
      }
    },
    qualityOfLife: {
      improvement: {
        type: String,
        enum: ['significant', 'moderate', 'minimal', 'none', 'decline'],
        default: 'moderate'
      },
      domains: [{
        domain: {
          type: String,
          required: true,
          trim: true
        },
        impact: {
          type: String,
          enum: ['positive', 'neutral', 'negative'],
          required: true
        }
      }]
    }
  },
  cost: {
    directCosts: {
      medication: {
        type: Number,
        min: 0
      },
      procedures: {
        type: Number,
        min: 0
      },
      hospitalization: {
        type: Number,
        min: 0
      },
      monitoring: {
        type: Number,
        min: 0
      }
    },
    indirectCosts: {
      lostProductivity: {
        type: Number,
        min: 0
      },
      caregiverTime: {
        type: Number,
        min: 0
      }
    },
    costEffectiveness: {
      qaly: {
        type: Number,
        min: 0
      },
      costPerQaly: {
        type: Number,
        min: 0
      },
      comparison: {
        type: String,
        trim: true
      }
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  usage: {
    totalPrescribed: {
      type: Number,
      default: 0
    },
    successfulOutcomes: {
      type: Number,
      default: 0
    },
    adverseEvents: {
      type: Number,
      default: 0
    },
    patientSatisfaction: {
      average: {
        type: Number,
        min: 0,
        max: 10,
        default: 0
      },
      responses: {
        type: Number,
        default: 0
      }
    },
    lastPrescribed: {
      type: Date
    }
  },
  aiRecommendation: {
    confidence: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    reasoning: {
      type: String,
      trim: true
    },
    alternativesConsidered: [{
      treatment: {
        type: String,
        trim: true
      },
      reason: {
        type: String,
        trim: true
      }
    }],
    riskBenefitRatio: {
      type: String,
      enum: ['very_favorable', 'favorable', 'balanced', 'unfavorable', 'very_unfavorable'],
      default: 'balanced'
    },
    personalizedFactors: [{
      factor: {
        type: String,
        required: true,
        trim: true
      },
      impact: {
        type: String,
        required: true,
        trim: true
      }
    }]
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  status: {
    type: String,
    enum: ['draft', 'under_review', 'approved', 'published', 'archived'],
    default: 'draft',
    index: true
  },
  version: {
    type: String,
    required: true,
    default: '1.0'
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
  lastReviewDate: {
    type: Date
  },
  nextReviewDate: {
    type: Date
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
treatmentSchema.index({ name: 'text', description: 'text', tags: 'text' });
treatmentSchema.index({ type: 1, category: 1, status: 1 });
treatmentSchema.index({ 'conditions.condition': 1, 'conditions.severity': 1 });
treatmentSchema.index({ 'targetPopulation.ageGroups': 1 });
treatmentSchema.index({ 'medications.name.generic': 1 });
treatmentSchema.index({ 'procedures.category': 1 });
treatmentSchema.index({ 'evidenceBase.qualityOfEvidence': 1, 'evidenceBase.strengthOfRecommendation': 1 });

// Virtual fields
treatmentSchema.virtual('totalMedications').get(function() {
  return this.medications ? this.medications.length : 0;
});

treatmentSchema.virtual('totalProcedures').get(function() {
  return this.procedures ? this.procedures.length : 0;
});

treatmentSchema.virtual('totalLifestyleInterventions').get(function() {
  return this.lifestyleInterventions ? this.lifestyleInterventions.length : 0;
});

treatmentSchema.virtual('successRate').get(function() {
  if (this.usage.totalPrescribed > 0) {
    return ((this.usage.successfulOutcomes / this.usage.totalPrescribed) * 100).toFixed(2);
  }
  return 0;
});

treatmentSchema.virtual('adverseEventRate').get(function() {
  if (this.usage.totalPrescribed > 0) {
    return ((this.usage.adverseEvents / this.usage.totalPrescribed) * 100).toFixed(2);
  }
  return 0;
});

treatmentSchema.virtual('estimatedTotalCost').get(function() {
  let total = 0;
  if (this.cost.directCosts) {
    total += (this.cost.directCosts.medication || 0) +
             (this.cost.directCosts.procedures || 0) +
             (this.cost.directCosts.hospitalization || 0) +
             (this.cost.directCosts.monitoring || 0);
  }
  if (this.cost.indirectCosts) {
    total += (this.cost.indirectCosts.lostProductivity || 0) +
             (this.cost.indirectCosts.caregiverTime || 0);
  }
  return total.toFixed(2);
});

treatmentSchema.virtual('riskLevel').get(function() {
  // Calculate based on contraindications, warnings, and adverse event rate
  let risk = 0;
  
  if (this.contraindications) {
    risk += this.contraindications.filter(c => c.type === 'absolute').length * 3;
    risk += this.contraindications.filter(c => c.type === 'relative').length * 1;
  }
  
  if (this.warnings) {
    risk += this.warnings.filter(w => w.severity === 'critical').length * 2;
    risk += this.warnings.filter(w => w.severity === 'warning').length * 1;
  }
  
  if (risk >= 8) return 'high';
  if (risk >= 4) return 'moderate';
  return 'low';
});

treatmentSchema.virtual('daysSinceLastReview').get(function() {
  if (this.lastReviewDate) {
    return Math.floor((new Date() - this.lastReviewDate) / (1000 * 60 * 60 * 24));
  }
  return null;
});

// Pre-save middleware
treatmentSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Auto-generate treatment ID if not provided
  if (!this.treatmentId) {
    const type = this.type.toUpperCase().substring(0, 3);
    const category = this.category.toUpperCase().substring(0, 3);
    const timestamp = Date.now().toString().slice(-6);
    this.treatmentId = `T_${type}_${category}_${timestamp}`;
  }
  
  // Update version if critical components are modified
  if (this.isModified('medications') || this.isModified('procedures') || 
      this.isModified('protocolSteps') || this.isModified('contraindications')) {
    const versionParts = this.version.split('.');
    const minorVersion = parseInt(versionParts[1]) + 1;
    this.version = `${versionParts[0]}.${minorVersion}`;
  }
  
  // Set next review date if not set (1 year from now)
  if (!this.nextReviewDate) {
    this.nextReviewDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  }
  
  // Validate medication interactions
  if (this.medications && this.medications.length > 1) {
    this.checkMedicationInteractions();
  }
  
  // Auto-calculate AI recommendation confidence based on evidence
  if (this.evidenceBase) {
    this.updateAIConfidence();
  }
  
  next();
});

// Static methods
treatmentSchema.statics.findByCondition = function(condition, severity) {
  const query = {
    'conditions.condition': { $regex: new RegExp(condition, 'i') },
    status: 'published',
    isActive: true
  };
  
  if (severity) {
    query['conditions.severity'] = { $in: [severity, 'any'] };
  }
  
  return this.find(query).sort({ 
    'evidenceBase.qualityOfEvidence': -1,
    'usage.successfulOutcomes': -1 
  });
};

treatmentSchema.statics.findByMedication = function(medicationName) {
  return this.find({
    $or: [
      { 'medications.name.generic': { $regex: new RegExp(medicationName, 'i') } },
      { 'medications.name.brand': { $regex: new RegExp(medicationName, 'i') } }
    ],
    status: 'published',
    isActive: true
  });
};

treatmentSchema.statics.findByPopulation = function(ageGroup, gender, comorbidities) {
  const query = {
    'targetPopulation.ageGroups': { $in: [ageGroup, 'all'] },
    status: 'published',
    isActive: true
  };
  
  if (gender && gender !== 'all') {
    query['targetPopulation.gender'] = { $in: [gender, 'all'] };
  }
  
  if (comorbidities && comorbidities.length > 0) {
    query['targetPopulation.comorbidities.condition'] = { $nin: comorbidities };
  }
  
  return this.find(query);
};

treatmentSchema.statics.searchTreatments = function(searchTerm) {
  return this.find(
    { 
      $text: { $search: searchTerm },
      status: 'published',
      isActive: true
    },
    { score: { $meta: 'textScore' } }
  ).sort({ 
    score: { $meta: 'textScore' },
    'usage.successfulOutcomes': -1 
  });
};

treatmentSchema.statics.getRecommendations = function(patientProfile) {
  const { condition, age, gender, severity, comorbidities, allergies } = patientProfile;
  
  let query = {
    'conditions.condition': { $regex: new RegExp(condition, 'i') },
    status: 'published',
    isActive: true
  };
  
  // Age group filtering
  const ageGroup = age < 18 ? 'pediatric' : age < 65 ? 'adult' : 'elderly';
  query['targetPopulation.ageGroups'] = { $in: [ageGroup, 'all'] };
  
  // Gender filtering
  if (gender) {
    query['targetPopulation.gender'] = { $in: [gender, 'all'] };
  }
  
  // Severity filtering
  if (severity) {
    query['conditions.severity'] = { $in: [severity, 'any'] };
  }
  
  // Exclude contraindicated treatments based on comorbidities
  if (comorbidities && comorbidities.length > 0) {
    query['contraindications.condition'] = { $nin: comorbidities };
  }
  
  // Exclude allergic medications
  if (allergies && allergies.length > 0) {
    query['medications.name.generic'] = { $nin: allergies.map(a => a.toLowerCase()) };
    query['medications.name.brand'] = { $nin: allergies };
  }
  
  return this.find(query)
    .sort({ 
      'evidenceBase.qualityOfEvidence': -1,
      'aiRecommendation.confidence': -1,
      'usage.successfulOutcomes': -1 
    })
    .limit(10);
};

treatmentSchema.statics.getAlternatives = function(treatmentId) {
  return this.findById(treatmentId)
    .then(treatment => {
      if (!treatment) return [];
      
      return this.find({
        'conditions.condition': { $in: treatment.conditions.map(c => c.condition) },
        _id: { $ne: treatment._id },
        status: 'published',
        isActive: true
      }).limit(5);
    });
};

// Instance methods
treatmentSchema.methods.addUsage = function(outcome) {
  this.usage.totalPrescribed += 1;
  this.usage.lastPrescribed = new Date();
  
  if (outcome === 'success') {
    this.usage.successfulOutcomes += 1;
  } else if (outcome === 'adverse_event') {
    this.usage.adverseEvents += 1;
  }
  
  return this.save();
};

treatmentSchema.methods.updatePatientSatisfaction = function(rating) {
  const currentTotal = this.usage.patientSatisfaction.average * this.usage.patientSatisfaction.responses;
  this.usage.patientSatisfaction.responses += 1;
  this.usage.patientSatisfaction.average = 
    ((currentTotal + rating) / this.usage.patientSatisfaction.responses).toFixed(2);
  
  return this.save();
};

treatmentSchema.methods.checkContraindications = function(patientConditions) {
  const contraindications = [];
  
  this.contraindications.forEach(contra => {
    if (patientConditions.some(condition => 
        condition.toLowerCase().includes(contra.condition.toLowerCase()))) {
      contraindications.push({
        type: contra.type,
        condition: contra.condition,
        description: contra.description,
        alternative: contra.alternative
      });
    }
  });
  
  return contraindications;
};

treatmentSchema.methods.checkMedicationInteractions = function() {
  const interactions = [];
  const medications = this.medications;
  
  for (let i = 0; i < medications.length; i++) {
    for (let j = i + 1; j < medications.length; j++) {
      const med1 = medications[i];
      const med2 = medications[j];
      
      // Check for interactions between medications in this treatment
      med1.interactions.forEach(interaction => {
        if (interaction.drug.toLowerCase() === med2.name.generic.toLowerCase()) {
          interactions.push({
            drug1: med1.name.generic,
            drug2: med2.name.generic,
            severity: interaction.severity,
            effect: interaction.effect,
            management: interaction.management
          });
        }
      });
    }
  }
  
  return interactions;
};

treatmentSchema.methods.generatePatientInstructions = function(patientProfile) {
  const instructions = {
    medications: [],
    procedures: [],
    lifestyle: [],
    monitoring: [],
    warnings: []
  };
  
  // Medication instructions
  this.medications.forEach(med => {
    instructions.medications.push({
      name: med.name.generic,
      dosage: med.dosage.strength,
      frequency: med.frequency.interval,
      duration: `${med.duration.value} ${med.duration.unit}`,
      instructions: med.specialInstructions.map(si => si.instruction),
      sideEffects: med.sideEffects
        .filter(se => se.frequency === 'common' || se.frequency === 'very_common')
        .map(se => se.effect)
    });
  });
  
  // Procedure instructions
  this.procedures.forEach(proc => {
    instructions.procedures.push({
      name: proc.name,
      preparation: proc.prerequisites
        .filter(p => p.type === 'preparation')
        .map(p => p.requirement),
      recovery: {
        duration: proc.recovery.outpatient.restrictedActivity,
        restrictions: proc.recovery.outpatient.followUpSchedule.map(f => f.purpose)
      }
    });
  });
  
  // Lifestyle instructions
  this.lifestyleInterventions.forEach(lifestyle => {
    instructions.lifestyle.push({
      category: lifestyle.category,
      goals: lifestyle.goals.map(g => g.goal),
      instructions: lifestyle.instructions
        .sort((a, b) => a.step - b.step)
        .map(i => i.instruction)
    });
  });
  
  // Monitoring instructions
  this.monitoringPlan.forEach(monitor => {
    instructions.monitoring.push({
      parameter: monitor.parameter,
      frequency: monitor.frequency,
      method: monitor.method,
      targets: monitor.targetValues
    });
  });
  
  // Relevant warnings
  this.warnings.forEach(warning => {
    if (!warning.population || 
        patientProfile.age < 18 && warning.population.includes('pediatric') ||
        patientProfile.age >= 18 && warning.population.includes('adult')) {
      instructions.warnings.push({
        warning: warning.warning,
        severity: warning.severity,
        action: warning.action
      });
    }
  });
  
  return instructions;
};

treatmentSchema.methods.calculatePersonalizedRisk = function(patientProfile) {
  let riskScore = 0;
  const riskFactors = [];
  
  // Age-related risks
  if (patientProfile.age > 65) {
    riskScore += 2;
    riskFactors.push('Advanced age may increase risk of side effects');
  } else if (patientProfile.age < 18) {
    riskScore += 1;
    riskFactors.push('Pediatric population requires careful monitoring');
  }
  
  // Comorbidity risks
  if (patientProfile.comorbidities) {
    patientProfile.comorbidities.forEach(comorbidity => {
      const relevantComorbidity = this.targetPopulation.comorbidities
        .find(c => c.condition.toLowerCase().includes(comorbidity.toLowerCase()));
      
      if (relevantComorbidity) {
        switch (relevantComorbidity.impact) {
          case 'contraindicated':
            riskScore += 10;
            riskFactors.push(`Contraindicated due to ${comorbidity}`);
            break;
          case 'caution':
            riskScore += 3;
            riskFactors.push(`Use with caution due to ${comorbidity}`);
            break;
          case 'modify_dose':
            riskScore += 2;
            riskFactors.push(`Dose modification required due to ${comorbidity}`);
            break;
          case 'monitor_closely':
            riskScore += 1;
            riskFactors.push(`Close monitoring required due to ${comorbidity}`);
            break;
        }
      }
    });
  }
  
  // Medication-specific risks
  this.medications.forEach(med => {
    const highRiskSideEffects = med.sideEffects
      .filter(se => se.severity === 'severe' || se.severity === 'life_threatening');
    riskScore += highRiskSideEffects.length;
  });
  
  // Determine risk level
  let riskLevel;
  if (riskScore >= 10) riskLevel = 'very_high';
  else if (riskScore >= 7) riskLevel = 'high';
  else if (riskScore >= 4) riskLevel = 'moderate';
  else if (riskScore >= 2) riskLevel = 'low';
  else riskLevel = 'very_low';
  
  return {
    riskLevel,
    riskScore,
    riskFactors,
    recommendations: this.generateRiskBasedRecommendations(riskLevel, riskFactors)
  };
};

treatmentSchema.methods.generateRiskBasedRecommendations = function(riskLevel, riskFactors) {
  const recommendations = [];
  
  switch (riskLevel) {
    case 'very_high':
      recommendations.push('Consider alternative treatment options');
      recommendations.push('Specialist consultation strongly recommended');
      recommendations.push('Intensive monitoring required');
      break;
    case 'high':
      recommendations.push('Close monitoring required');
      recommendations.push('Consider specialist consultation');
      recommendations.push('Discuss risks and benefits with patient');
      break;
    case 'moderate':
      recommendations.push('Regular monitoring recommended');
      recommendations.push('Patient education on warning signs');
      recommendations.push('Follow-up appointment scheduling');
      break;
    case 'low':
      recommendations.push('Standard monitoring protocol');
      recommendations.push('Patient education on treatment goals');
      break;
    case 'very_low':
      recommendations.push('Routine follow-up as scheduled');
      recommendations.push('Patient self-monitoring where appropriate');
      break;
  }
  
  return recommendations;
};

treatmentSchema.methods.updateAIConfidence = function() {
  let confidence = 50; // Base confidence
  
  // Evidence quality impact
  switch (this.evidenceBase.qualityOfEvidence) {
    case 'high': confidence += 30; break;
    case 'moderate': confidence += 20; break;
    case 'low': confidence += 10; break;
    case 'very_low': confidence += 0; break;
  }
  
  // Recommendation strength impact
  switch (this.evidenceBase.strengthOfRecommendation) {
    case 'strong_for': confidence += 20; break;
    case 'conditional_for': confidence += 10; break;
    case 'conditional_against': confidence -= 10; break;
    case 'strong_against': confidence -= 20; break;
  }
  
  // Usage statistics impact
  if (this.usage.totalPrescribed > 100) {
    const successRate = (this.usage.successfulOutcomes / this.usage.totalPrescribed) * 100;
    confidence += (successRate - 70) * 0.2; // Adjust based on success rate vs 70% baseline
  }
  
  // Ensure confidence is within valid range
  this.aiRecommendation.confidence = Math.max(0, Math.min(100, confidence));
};

treatmentSchema.methods.getFollowUpSchedule = function() {
  const schedule = [];
  
  // Extract follow-up from protocol steps
  this.protocolSteps.forEach(step => {
    step.outcomes.forEach(outcome => {
      if (outcome.nextStep) {
        schedule.push({
          phase: step.phase,
          timepoint: step.duration,
          purpose: outcome.expectedOutcome,
          action: outcome.nextStep
        });
      }
    });
  });
  
  // Extract follow-up from procedures
  this.procedures.forEach(proc => {
    if (proc.recovery.outpatient.followUpSchedule) {
      proc.recovery.outpatient.followUpSchedule.forEach(followUp => {
        schedule.push({
          procedure: proc.name,
          timepoint: followUp.timepoint,
          purpose: followUp.purpose,
          action: 'Clinical assessment'
        });
      });
    }
  });
  
  return schedule.sort((a, b) => {
    // Simple sorting by timepoint (you might want to implement more sophisticated sorting)
    return a.timepoint.localeCompare(b.timepoint);
  });
};

treatmentSchema.methods.validateForPatient = function(patientProfile) {
  const validation = {
    isValid: true,
    warnings: [],
    contraindications: [],
    modifications: []
  };
  
  // Check contraindications
  const contraindications = this.checkContraindications(patientProfile.conditions || []);
  validation.contraindications = contraindications;
  
  if (contraindications.some(c => c.type === 'absolute')) {
    validation.isValid = false;
  }
  
  // Check age appropriateness
  const patientAge = patientProfile.age;
  const ageGroup = patientAge < 18 ? 'pediatric' : 
                   patientAge < 65 ? 'adult' : 'elderly';
  
  if (!this.targetPopulation.ageGroups.includes(ageGroup) && 
      !this.targetPopulation.ageGroups.includes('all')) {
    validation.warnings.push(`Treatment not typically used in ${ageGroup} population`);
  }
  
  // Check for special populations
  if (patientProfile.pregnancy && patientProfile.gender === 'female') {
    const pregnancyInfo = this.targetPopulation.specialPopulations
      .find(sp => sp.population === 'pregnancy');
    if (pregnancyInfo) {
      validation.modifications.push(pregnancyInfo.recommendation);
    } else {
      validation.warnings.push('Safety in pregnancy not established');
    }
  }
  
  // Check renal/hepatic impairment
  if (patientProfile.renalImpairment) {
    const renalInfo = this.targetPopulation.specialPopulations
      .find(sp => sp.population === 'renal_impairment');
    if (renalInfo) {
      validation.modifications.push(renalInfo.recommendation);
    }
  }
  
  if (patientProfile.hepaticImpairment) {
    const hepaticInfo = this.targetPopulation.specialPopulations
      .find(sp => sp.population === 'hepatic_impairment');
    if (hepaticInfo) {
      validation.modifications.push(hepaticInfo.recommendation);
    }
  }
  
  return validation;
};

treatmentSchema.methods.publish = function(publishedBy) {
  this.status = 'published';
  this.lastModifiedBy = publishedBy;
  this.lastReviewDate = new Date();
  return this.save();
};

treatmentSchema.methods.archive = function(archivedBy, reason) {
  this.status = 'archived';
  this.isActive = false;
  this.lastModifiedBy = archivedBy;
  
  // Add archive reason to tags for tracking
  if (reason) {
    this.tags.push(`archived:${reason}`);
  }
  
  return this.save();
};

// Export the model
module.exports = mongoose.model('Treatment', treatmentSchema);
