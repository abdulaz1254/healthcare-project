const mongoose = require('mongoose');

const symptomMappingSchema = new mongoose.Schema({
  symptom: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  synonyms: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  severity: {
    type: String,
    enum: ['mild', 'moderate', 'severe', 'critical'],
    required: true
  },
  commonLocations: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  associatedConditions: [{
    condition: {
      type: String,
      required: true,
      trim: true
    },
    probability: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    confidence: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    }
  }],
  urgencyLevel: {
    type: String,
    enum: ['routine', 'urgent', 'emergency', 'immediate'],
    required: true
  },
  redFlags: [{
    flag: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    action: {
      type: String,
      required: true,
      trim: true
    }
  }]
}, { _id: false });

const conditionInfoSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    index: true
  },
  aliases: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  icd10Code: {
    type: String,
    trim: true,
    uppercase: true,
    match: [/^[A-Z][0-9]{2}(\.[0-9X]{1,3})?$/, 'Please enter a valid ICD-10 code']
  },
  category: {
    type: String,
    required: true,
    enum: [
      'cardiovascular', 'respiratory', 'neurological', 'musculoskeletal',
      'gastrointestinal', 'genitourinary', 'endocrine', 'hematologic',
      'infectious', 'dermatologic', 'psychiatric', 'oncologic',
      'immunologic', 'genetic', 'metabolic', 'toxic', 'traumatic'
    ]
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  commonSymptoms: [symptomMappingSchema],
  riskFactors: [{
    factor: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ['modifiable', 'non_modifiable', 'genetic', 'environmental'],
      required: true
    },
    impact: {
      type: String,
      enum: ['low', 'moderate', 'high', 'very_high'],
      required: true
    },
    description: {
      type: String,
      trim: true
    }
  }],
  prevalence: {
    global: {
      type: Number,
      min: 0,
      max: 100
    },
    byAge: [{
      ageGroup: {
        type: String,
        required: true,
        enum: ['0-18', '19-35', '36-50', '51-65', '65+']
      },
      prevalence: {
        type: Number,
        required: true,
        min: 0,
        max: 100
      }
    }],
    byGender: {
      male: {
        type: Number,
        min: 0,
        max: 100
      },
      female: {
        type: Number,
        min: 0,
        max: 100
      },
      other: {
        type: Number,
        min: 0,
        max: 100
      }
    }
  },
  diagnosticCriteria: [{
    type: {
      type: String,
      required: true,
      enum: ['clinical', 'laboratory', 'imaging', 'genetic', 'biopsy', 'functional']
    },
    test: {
      type: String,
      required: true,
      trim: true
    },
    normalRange: {
      type: String,
      trim: true
    },
    abnormalIndicators: [{
      indicator: {
        type: String,
        required: true,
        trim: true
      },
      significance: {
        type: String,
        required: true,
        trim: true
      }
    }],
    sensitivity: {
      type: Number,
      min: 0,
      max: 100
    },
    specificity: {
      type: Number,
      min: 0,
      max: 100
    },
    isRequired: {
      type: Boolean,
      default: false
    }
  }],
  complications: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    probability: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    timeFrame: {
      type: String,
      enum: ['acute', 'subacute', 'chronic', 'variable'],
      required: true
    },
    severity: {
      type: String,
      enum: ['mild', 'moderate', 'severe', 'life_threatening'],
      required: true
    },
    prevention: {
      type: String,
      trim: true
    },
    management: {
      type: String,
      trim: true
    }
  }],
  prognosis: {
    shortTerm: {
      type: String,
      trim: true
    },
    longTerm: {
      type: String,
      trim: true
    },
    mortalityRate: {
      type: Number,
      min: 0,
      max: 100
    },
    recoveryTime: {
      typical: {
        type: String,
        trim: true
      },
      range: {
        min: {
          type: String,
          trim: true
        },
        max: {
          type: String,
          trim: true
        }
      }
    },
    qualityOfLife: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor', 'severely_impaired'],
      default: 'good'
    }
  }
}, { _id: false });

const treatmentProtocolSchema = new mongoose.Schema({
  condition: {
    type: String,
    required: true,
    trim: true,
    ref: 'conditionInfo.name'
  },
  severity: {
    type: String,
    enum: ['mild', 'moderate', 'severe', 'critical'],
    required: true
  },
  treatmentType: {
    type: String,
    required: true,
    enum: ['pharmacological', 'surgical', 'lifestyle', 'combination', 'supportive']
  },
  firstLineTherapy: [{
    medication: {
      type: String,
      trim: true
    },
    dosage: {
      amount: {
        type: String,
        required: true,
        trim: true
      },
      frequency: {
        type: String,
        required: true,
        trim: true
      },
      duration: {
        type: String,
        required: true,
        trim: true
      },
      route: {
        type: String,
        enum: ['oral', 'iv', 'im', 'topical', 'inhalation', 'sublingual', 'rectal'],
        required: true
      }
    },
    instructions: {
      type: String,
      trim: true
    },
    contraindications: [{
      type: String,
      trim: true
    }],
    sideEffects: [{
      effect: {
        type: String,
        required: true,
        trim: true
      },
      frequency: {
        type: String,
        enum: ['rare', 'uncommon', 'common', 'very_common'],
        required: true
      },
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe'],
        required: true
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
      targetRange: {
        type: String,
        trim: true
      }
    }]
  }],
  alternativeTherapies: [{
    therapy: {
      type: String,
      required: true,
      trim: true
    },
    indication: {
      type: String,
      required: true,
      trim: true
    },
    effectiveness: {
      type: String,
      enum: ['low', 'moderate', 'high', 'excellent'],
      required: true
    },
    evidenceLevel: {
      type: String,
      enum: ['expert_opinion', 'case_studies', 'controlled_trials', 'systematic_review', 'meta_analysis'],
      required: true
    }
  }],
  lifestyle_modifications: [{
    modification: {
      type: String,
      required: true,
      trim: true
    },
    importance: {
      type: String,
      enum: ['recommended', 'important', 'essential', 'critical'],
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    expectedOutcome: {
      type: String,
      trim: true
    }
  }],
  followUpSchedule: [{
    timepoint: {
      type: String,
      required: true,
      trim: true
    },
    assessments: [{
      type: String,
      required: true,
      trim: true
    }],
    adjustments: [{
      type: String,
      trim: true
    }]
  }],
  emergencyIndicators: [{
    symptom: {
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
      enum: ['urgent', 'immediate', 'emergency'],
      required: true
    }
  }]
}, { _id: false });

const drugInteractionSchema = new mongoose.Schema({
  drug1: {
    name: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    category: {
      type: String,
      trim: true
    }
  },
  drug2: {
    name: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    category: {
      type: String,
      trim: true
    }
  },
  interactionType: {
    type: String,
    required: true,
    enum: ['synergistic', 'antagonistic', 'additive', 'potentiation', 'inhibition']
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
  clinicalEffect: {
    type: String,
    required: true,
    trim: true
  },
  management: {
    type: String,
    required: true,
    trim: true
  },
  alternatives: [{
    drug: {
      type: String,
      required: true,
      trim: true
    },
    rationale: {
      type: String,
      required: true,
      trim: true
    }
  }],
  onsetTime: {
    type: String,
    enum: ['immediate', 'hours', 'days', 'weeks', 'variable']
  },
  documentation: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor'],
    required: true
  }
}, { _id: false });

const clinicalGuidelineSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  organization: {
    type: String,
    required: true,
    trim: true
  },
  version: {
    type: String,
    required: true,
    trim: true
  },
  publishDate: {
    type: Date,
    required: true
  },
  lastUpdate: {
    type: Date,
    required: true
  },
  scope: {
    conditions: [{
      type: String,
      required: true,
      trim: true
    }],
    population: {
      type: String,
      required: true,
      trim: true
    },
    setting: {
      type: String,
      enum: ['primary_care', 'secondary_care', 'tertiary_care', 'emergency', 'community', 'all'],
      required: true
    }
  },
  recommendations: [{
    statement: {
      type: String,
      required: true,
      trim: true
    },
    strengthOfRecommendation: {
      type: String,
      enum: ['strong_for', 'conditional_for', 'conditional_against', 'strong_against'],
      required: true
    },
    qualityOfEvidence: {
      type: String,
      enum: ['very_low', 'low', 'moderate', 'high'],
      required: true
    },
    applicability: {
      type: String,
      trim: true
    },
    exceptions: [{
      type: String,
      trim: true
    }]
  }],
  keyPoints: [{
    type: String,
    required: true,
    trim: true
  }],
  algorithmUrl: {
    type: String,
    trim: true
  },
  references: [{
    title: {
      type: String,
      required: true,
      trim: true
    },
    authors: [{
      type: String,
      required: true,
      trim: true
    }],
    journal: {
      type: String,
      trim: true
    },
    year: {
      type: Number,
      required: true,
      min: 1900,
      max: new Date().getFullYear() + 1
    },
    pmid: {
      type: String,
      trim: true
    },
    doi: {
      type: String,
      trim: true
    }
  }]
}, { _id: false });

const medicalKnowledgeSchema = new mongoose.Schema({
  knowledgeId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  version: {
    type: String,
    required: true,
    default: '1.0'
  },
  lastUpdate: {
    type: Date,
    default: Date.now
  },
  dataSource: {
    primary: {
      type: String,
      required: true,
      enum: ['medical_literature', 'clinical_guidelines', 'expert_consensus', 'real_world_evidence', 'ai_generated']
    },
    references: [{
      source: {
        type: String,
        required: true,
        trim: true
      },
      url: {
        type: String,
        trim: true
      },
      reliability: {
        type: String,
        enum: ['high', 'medium', 'low'],
        required: true
      },
      lastVerified: {
        type: Date,
        required: true
      }
    }]
  },
  conditions: [conditionInfoSchema],
  treatmentProtocols: [treatmentProtocolSchema],
  drugInteractions: [drugInteractionSchema],
  clinicalGuidelines: [clinicalGuidelineSchema],
  differentialDiagnosis: [{
    presentingSymptoms: [{
      symptom: {
        type: String,
        required: true,
        trim: true
      },
      weight: {
        type: Number,
        required: true,
        min: 1,
        max: 10
      }
    }],
    possibleConditions: [{
      condition: {
        type: String,
        required: true,
        trim: true
      },
      probability: {
        type: Number,
        required: true,
        min: 0,
        max: 100
      },
      requiredTests: [{
        test: {
          type: String,
          required: true,
          trim: true
        },
        expectedResult: {
          type: String,
          required: true,
          trim: true
        }
      }],
      excludingFactors: [{
        type: String,
        trim: true
      }]
    }],
    clinicalPearls: [{
      type: String,
      trim: true
    }]
  }],
  emergencyProtocols: [{
    condition: {
      type: String,
      required: true,
      trim: true
    },
    triggerSymptoms: [{
      symptom: {
        type: String,
        required: true,
        trim: true
      },
      criticalValue: {
        type: String,
        trim: true
      }
    }],
    immediateActions: [{
      step: {
        type: Number,
        required: true,
        min: 1
      },
      action: {
        type: String,
        required: true,
        trim: true
      },
      timeframe: {
        type: String,
        required: true,
        trim: true
      }
    }],
    medications: [{
      drug: {
        type: String,
        required: true,
        trim: true
      },
      dosage: {
        type: String,
        required: true,
        trim: true
      },
      route: {
        type: String,
        required: true,
        enum: ['iv', 'im', 'oral', 'inhalation', 'sublingual']
      },
      indication: {
        type: String,
        required: true,
        trim: true
      }
    }],
    contraindications: [{
      type: String,
      trim: true
    }],
    followUpCare: {
      type: String,
      trim: true
    }
  }],
  preventiveCare: [{
    ageGroup: {
      type: String,
      required: true,
      enum: ['pediatric', 'adolescent', 'adult', 'elderly', 'all']
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'all'],
      default: 'all'
    },
    screenings: [{
      test: {
        type: String,
        required: true,
        trim: true
      },
      frequency: {
        type: String,
        required: true,
        trim: true
      },
      startAge: {
        type: Number,
        min: 0,
        max: 120
      },
      endAge: {
        type: Number,
        min: 0,
        max: 120
      },
      riskFactors: [{
        type: String,
        trim: true
      }],
      evidenceLevel: {
        type: String,
        enum: ['A', 'B', 'C', 'D', 'I'],
        required: true
      }
    }],
    vaccinations: [{
      vaccine: {
        type: String,
        required: true,
        trim: true
      },
      schedule: {
        type: String,
        required: true,
        trim: true
      },
      contraindications: [{
        type: String,
        trim: true
      }]
    }],
    lifestyleRecommendations: [{
      category: {
        type: String,
        required: true,
        enum: ['diet', 'exercise', 'smoking', 'alcohol', 'sleep', 'stress', 'safety']
      },
      recommendation: {
        type: String,
        required: true,
        trim: true
      },
      evidenceLevel: {
        type: String,
        enum: ['strong', 'moderate', 'weak'],
        required: true
      }
    }]
  }],
  validationStatus: {
    isValidated: {
      type: Boolean,
      default: false
    },
    validatedBy: {
      type: String,
      trim: true
    },
    validationDate: {
      type: Date
    },
    nextReviewDate: {
      type: Date
    },
    confidence: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  usage: {
    totalQueries: {
      type: Number,
      default: 0
    },
    successfulMatches: {
      type: Number,
      default: 0
    },
    lastAccessed: {
      type: Date
    },
    popularConditions: [{
      condition: {
        type: String,
        trim: true
      },
      count: {
        type: Number,
        default: 0
      }
    }]
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  specialty: {
    type: String,
    enum: [
      'general_medicine', 'cardiology', 'neurology', 'oncology', 'pediatrics',
      'psychiatry', 'surgery', 'emergency_medicine', 'family_medicine',
      'internal_medicine', 'dermatology', 'orthopedics', 'gynecology'
    ]
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  createdBy: {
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
medicalKnowledgeSchema.index({ 'conditions.name': 'text', 'conditions.aliases': 'text' });
medicalKnowledgeSchema.index({ 'conditions.category': 1 });
medicalKnowledgeSchema.index({ 'conditions.icd10Code': 1 });
medicalKnowledgeSchema.index({ specialty: 1, isActive: 1 });
medicalKnowledgeSchema.index({ version: 1, lastUpdate: -1 });
medicalKnowledgeSchema.index({ 'drugInteractions.drug1.name': 1, 'drugInteractions.drug2.name': 1 });
medicalKnowledgeSchema.index({ 'treatmentProtocols.condition': 1, 'treatmentProtocols.severity': 1 });

// Virtual fields
medicalKnowledgeSchema.virtual('totalConditions').get(function() {
  return this.conditions ? this.conditions.length : 0;
});

medicalKnowledgeSchema.virtual('totalTreatments').get(function() {
  return this.treatmentProtocols ? this.treatmentProtocols.length : 0;
});

medicalKnowledgeSchema.virtual('accuracyRate').get(function() {
  if (this.usage.totalQueries > 0) {
    return ((this.usage.successfulMatches / this.usage.totalQueries) * 100).toFixed(2);
  }
  return 0;
});

medicalKnowledgeSchema.virtual('daysSinceUpdate').get(function() {
  return Math.floor((new Date() - this.lastUpdate) / (1000 * 60 * 60 * 24));
});

// Pre-save middleware
medicalKnowledgeSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Auto-generate knowledge ID if not provided
  if (!this.knowledgeId) {
    const specialty = this.specialty ? this.specialty.toUpperCase().substring(0, 3) : 'GEN';
    const timestamp = Date.now().toString().slice(-6);
    this.knowledgeId = `MK_${specialty}_${timestamp}`;
  }
  
  // Update version if conditions or treatments are modified
  if (this.isModified('conditions') || this.isModified('treatmentProtocols')) {
    const versionParts = this.version.split('.');
    const minorVersion = parseInt(versionParts[1]) + 1;
    this.version = `${versionParts[0]}.${minorVersion}`;
  }
  
  next();
});

// Static methods
medicalKnowledgeSchema.statics.findByCondition = function(conditionName) {
  return this.findOne({
    'conditions.name': { $regex: new RegExp(conditionName, 'i') },
    isActive: true
  });
};

medicalKnowledgeSchema.statics.findBySymptoms = function(symptoms) {
  return this.find({
    'conditions.commonSymptoms.symptom': { $in: symptoms.map(s => s.toLowerCase()) },
    isActive: true
  });
};

medicalKnowledgeSchema.statics.checkDrugInteraction = function(drug1, drug2) {
  return this.findOne({
    $or: [
      { 'drugInteractions.drug1.name': drug1.toLowerCase(), 'drugInteractions.drug2.name': drug2.toLowerCase() },
      { 'drugInteractions.drug1.name': drug2.toLowerCase(), 'drugInteractions.drug2.name': drug1.toLowerCase() }
    ],
    isActive: true
  });
};

medicalKnowledgeSchema.statics.getTreatmentProtocol = function(condition, severity) {
  return this.findOne({
    'treatmentProtocols.condition': { $regex: new RegExp(condition, 'i') },
    'treatmentProtocols.severity': severity,
    isActive: true
  });
};

medicalKnowledgeSchema.statics.getEmergencyProtocol = function(condition) {
  return this.findOne({
    'emergencyProtocols.condition': { $regex: new RegExp(condition, 'i') },
    isActive: true
  });
};

// Instance methods
medicalKnowledgeSchema.methods.updateUsageStats = function(condition, wasSuccessful) {
  this.usage.totalQueries += 1;
  this.usage.lastAccessed = new Date();
  
  if (wasSuccessful) {
    this.usage.successfulMatches += 1;
  }
  
  if (condition) {
    const existingCondition = this.usage.popularConditions.find(pc => pc.condition === condition);
    if (existingCondition) {
      existingCondition.count += 1;
    } else {
      this.usage.popularConditions.push({ condition, count: 1 });
    }
  }
  
  return this.save();
};

medicalKnowledgeSchema.methods.addCondition = function(conditionData) {
  this.conditions.push(conditionData);
  return this.save();
};

medicalKnowledgeSchema.methods.addTreatmentProtocol = function(protocolData) {
  this.treatmentProtocols.push(protocolData);
  return this.save();
};

medicalKnowledgeSchema.methods.addDrugInteraction = function(interactionData) {
  this.drugInteractions.push(interactionData);
  return this.save();
};

medicalKnowledgeSchema.methods.validateKnowledge = function(validatedBy) {
  this.validationStatus.isValidated = true;
  this.validationStatus.validatedBy = validatedBy;
  this.validationStatus.validationDate = new Date();
  this.validationStatus.nextReviewDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year from now
  return this.save();
};

medicalKnowledgeSchema.methods.getDifferentialDiagnosis = function(symptoms) {
  return this.differentialDiagnosis.filter(dd => {
    return dd.presentingSymptoms.some(ps => 
      symptoms.some(symptom => 
        ps.symptom.toLowerCase().includes(symptom.toLowerCase())
      )
    );
  });
};

medicalKnowledgeSchema.methods.getPreventiveCare = function(ageGroup, gender) {
  return this.preventiveCare.filter(pc => 
    (pc.ageGroup === ageGroup || pc.ageGroup === 'all') &&
    (pc.gender === gender || pc.gender === 'all')
  );
};

// Export the model
module.exports = mongoose.model('MedicalKnowledge', medicalKnowledgeSchema);
