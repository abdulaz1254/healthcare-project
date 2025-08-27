// backend/models/DrugInteraction.js
const mongoose = require('mongoose');

const drugInteractionSchema = new mongoose.Schema({
  // Primary Drug Information
  drug1: {
    name: {
      type: String,
      required: [true, 'Primary drug name is required'],
      trim: true,
      index: true
    },
    genericName: {
      type: String,
      trim: true,
      index: true
    },
    brandNames: [{
      type: String,
      trim: true
    }],
    activeIngredients: [{
      ingredient: String,
      strength: String,
      unit: String
    }],
    drugClass: {
      type: String,
      index: true
    },
    therapeuticCategory: {
      type: String,
      enum: [
        'antibiotics', 'antihypertensives', 'antidiabetics', 'anticoagulants',
        'antidepressants', 'anticonvulsants', 'analgesics', 'anti_inflammatory',
        'cardiovascular', 'respiratory', 'gastrointestinal', 'neurological',
        'psychiatric', 'hormonal', 'immunosuppressants', 'oncology',
        'dermatological', 'ophthalmological', 'otic', 'vitamins_supplements'
      ],
      index: true
    },
    fdaApproved: {
      type: Boolean,
      default: true
    },
    controlledSubstance: {
      schedule: {
        type: String,
        enum: ['I', 'II', 'III', 'IV', 'V', 'none'],
        default: 'none'
      },
      dea: Boolean
    }
  },

  // Interacting Drug Information
  drug2: {
    name: {
      type: String,
      required: [true, 'Interacting drug name is required'],
      trim: true,
      index: true
    },
    genericName: {
      type: String,
      trim: true,
      index: true
    },
    brandNames: [{
      type: String,
      trim: true
    }],
    activeIngredients: [{
      ingredient: String,
      strength: String,
      unit: String
    }],
    drugClass: {
      type: String,
      index: true
    },
    therapeuticCategory: {
      type: String,
      enum: [
        'antibiotics', 'antihypertensives', 'antidiabetics', 'anticoagulants',
        'antidepressants', 'anticonvulsants', 'analgesics', 'anti_inflammatory',
        'cardiovascular', 'respiratory', 'gastrointestinal', 'neurological',
        'psychiatric', 'hormonal', 'immunosuppressants', 'oncology',
        'dermatological', 'ophthalmological', 'otic', 'vitamins_supplements'
      ],
      index: true
    },
    fdaApproved: {
      type: Boolean,
      default: true
    },
    controlledSubstance: {
      schedule: {
        type: String,
        enum: ['I', 'II', 'III', 'IV', 'V', 'none'],
        default: 'none'
      },
      dea: Boolean
    }
  },

  // Interaction Details
  interactionType: {
    type: String,
    enum: [
      'pharmacokinetic', 'pharmacodynamic', 'synergistic', 'antagonistic',
      'additive', 'metabolic', 'absorption', 'distribution', 'elimination',
      'receptor_competition', 'enzyme_induction', 'enzyme_inhibition'
    ],
    required: [true, 'Interaction type is required'],
    index: true
  },

  severity: {
    level: {
      type: String,
      enum: ['minor', 'moderate', 'major', 'contraindicated'],
      required: [true, 'Severity level is required'],
      index: true
    },
    score: {
      type: Number,
      min: 1,
      max: 10,
      required: true
    },
    riskFactors: [{
      factor: String,
      impact: {
        type: String,
        enum: ['low', 'moderate', 'high', 'critical']
      }
    }]
  },

  // Clinical Information
  clinicalSignificance: {
    description: {
      type: String,
      required: [true, 'Clinical description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    mechanism: {
      type: String,
      required: [true, 'Interaction mechanism is required'],
      maxlength: [1500, 'Mechanism description cannot exceed 1500 characters']
    },
    onset: {
      type: String,
      enum: ['immediate', 'rapid', 'delayed', 'variable', 'unknown'],
      required: true
    },
    timeToOnset: {
      minimum: String,
      maximum: String,
      typical: String,
      unit: {
        type: String,
        enum: ['minutes', 'hours', 'days', 'weeks', 'months']
      }
    },
    duration: {
      type: String,
      enum: ['short', 'intermediate', 'long', 'permanent', 'variable']
    },
    reversibility: {
      type: String,
      enum: ['reversible', 'irreversible', 'partially_reversible', 'unknown']
    }
  },

  // Clinical Effects and Symptoms
  clinicalEffects: {
    primaryEffects: [{
      effect: {
        type: String,
        required: true
      },
      frequency: {
        type: String,
        enum: ['rare', 'uncommon', 'common', 'very_common', 'unknown']
      },
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe', 'life_threatening']
      }
    }],
    secondaryEffects: [{
      effect: String,
      frequency: String,
      severity: String
    }],
    adverseReactions: [{
      reaction: String,
      bodySystem: {
        type: String,
        enum: [
          'cardiovascular', 'respiratory', 'nervous', 'gastrointestinal',
          'hepatic', 'renal', 'hematological', 'dermatological',
          'musculoskeletal', 'endocrine', 'psychiatric', 'other'
        ]
      },
      frequency: String,
      severity: String,
      timeToOnset: String
    }],
    warningSignsToWatch: [String],
    emergencyIndicators: [String]
  },

  // Management and Recommendations
  management: {
    recommendation: {
      type: String,
      enum: [
        'avoid_combination', 'use_alternative', 'monitor_closely',
        'adjust_dosage', 'adjust_timing', 'consider_benefits_risks',
        'no_action_needed', 'consult_specialist'
      ],
      required: [true, 'Management recommendation is required'],
      index: true
    },
    specificInstructions: {
      type: String,
      maxlength: [1000, 'Instructions cannot exceed 1000 characters']
    },
    monitoringRequired: [{
      parameter: {
        type: String,
        required: true
      },
      frequency: String,
      method: String,
      targetRange: String,
      alertThresholds: {
        low: mongoose.Schema.Types.Mixed,
        high: mongoose.Schema.Types.Mixed
      }
    }],
    dosageAdjustments: [{
      drug: {
        type: String,
        enum: ['drug1', 'drug2', 'both']
      },
      adjustmentType: {
        type: String,
        enum: ['reduce', 'increase', 'split', 'discontinue', 'alternate']
      },
      percentage: Number,
      newDosage: String,
      rationale: String
    }],
    timingAdjustments: [{
      instruction: String,
      separationTime: String,
      optimalTiming: String
    }],
    alternatives: [{
      forDrug: {
        type: String,
        enum: ['drug1', 'drug2', 'both']
      },
      alternativeDrug: String,
      rationale: String,
      equivalentDosing: String
    }]
  },

  // Patient Population Considerations
  populationFactors: {
    ageConsiderations: {
      pediatric: {
        applicable: Boolean,
        specialConsiderations: String,
        dosageModifications: String
      },
      geriatric: {
        applicable: Boolean,
        specialConsiderations: String,
        increasedRisk: Boolean
      }
    },
    pregnancyLactation: {
      pregnancyCategory: {
        type: String,
        enum: ['A', 'B', 'C', 'D', 'X', 'N/A']
      },
      lactationRisk: {
        type: String,
        enum: ['compatible', 'caution', 'avoid', 'unknown']
      },
      specialConsiderations: String
    },
    renalImpairment: {
      affected: Boolean,
      creatinineClearanceThresholds: [{
        range: String,
        recommendation: String
      }],
      dialysisConsiderations: String
    },
    hepaticImpairment: {
      affected: Boolean,
      childPughConsiderations: [{
        class: {
          type: String,
          enum: ['A', 'B', 'C']
        },
        recommendation: String
      }]
    },
    geneticFactors: [{
      gene: String,
      variant: String,
      impact: String,
      frequency: String,
      ethnicity: String
    }]
  },

  // Evidence and Documentation
  evidence: {
    evidenceLevel: {
      type: String,
      enum: [
        'established', 'probable', 'suspected', 'possible',
        'unlikely', 'theoretical', 'no_known_interaction'
      ],
      required: [true, 'Evidence level is required'],
      index: true
    },
    evidenceQuality: {
      type: String,
      enum: ['high', 'moderate', 'low', 'very_low'],
      required: true
    },
    studyTypes: [{
      type: {
        type: String,
        enum: [
          'randomized_controlled_trial', 'cohort_study', 'case_control',
          'case_series', 'case_report', 'in_vitro', 'animal_study',
          'pharmacokinetic_study', 'expert_opinion'
        ]
      },
      numberOfStudies: Number,
      totalParticipants: Number,
      qualityScore: Number
    }],
    publications: [{
      title: String,
      authors: [String],
      journal: String,
      year: Number,
      pmid: String,
      doi: String,
      studyType: String,
      sampleSize: Number,
      keyFindings: String
    }],
    clinicalTrials: [{
      nctNumber: String,
      title: String,
      phase: String,
      status: String,
      participants: Number
    }],
    regulatoryInformation: [{
      agency: {
        type: String,
        enum: ['FDA', 'EMA', 'Health_Canada', 'TGA', 'PMDA', 'other']
      },
      warningType: {
        type: String,
        enum: ['black_box', 'contraindication', 'warning', 'precaution']
      },
      description: String,
      dateIssued: Date
    }]
  },

  // Pharmacokinetic Details
  pharmacokinetics: {
    affectedParameters: [{
      parameter: {
        type: String,
        enum: ['absorption', 'distribution', 'metabolism', 'elimination', 'bioavailability', 'clearance']
      },
      changeType: {
        type: String,
        enum: ['increase', 'decrease', 'delayed', 'accelerated', 'variable']
      },
      magnitude: {
        foldChange: Number,
        percentageChange: Number,
        description: String
      },
      mechanismDetail: String
    }],
    enzymeInvolvement: [{
      enzyme: {
        type: String,
        enum: [
          'CYP1A2', 'CYP2C9', 'CYP2C19', 'CYP2D6', 'CYP3A4', 'CYP3A5',
          'CYP2B6', 'CYP2C8', 'CYP2E1', 'UGT1A1', 'UGT2B7', 'P_glycoprotein',
          'OATP1B1', 'OATP1B3', 'OCT1', 'OCT2', 'other'
        ]
      },
      role: {
        type: String,
        enum: ['substrate', 'inhibitor', 'inducer']
      },
      affectedDrug: {
        type: String,
        enum: ['drug1', 'drug2', 'both']
      },
      inhibitionType: {
        type: String,
        enum: ['competitive', 'non_competitive', 'irreversible', 'mechanism_based']
      },
      ki_value: String,
      ic50_value: String
    }],
    transporterInvolvement: [{
      transporter: String,
      role: String,
      affectedDrug: String,
      tissueLocation: String
    }]
  },

  // Real-world Data
  realWorldData: {
    reportedCases: {
      totalReports: {
        type: Number,
        default: 0
      },
      seriousAdverseEvents: {
        type: Number,
        default: 0
      },
      hospitalizations: {
        type: Number,
        default: 0
      },
      deaths: {
        type: Number,
        default: 0
      }
    },
    adverseEventReports: [{
      source: {
        type: String,
        enum: ['FAERS', 'VAERS', 'EudraVigilance', 'WHO_VigiBase', 'other']
      },
      reportId: String,
      outcome: String,
      patientAge: Number,
      patientGender: String,
      concomitantMedications: [String],
      medicalHistory: [String],
      narrative: String
    }],
    hospitalData: [{
      institutionType: String,
      incidenceRate: Number,
      totalCases: Number,
      averageLengthOfStay: Number,
      costImpact: Number
    }]
  },

  // Clinical Decision Support
  clinicalDecisionSupport: {
    alertLevel: {
      type: String,
      enum: ['info', 'caution', 'warning', 'critical'],
      required: true,
      index: true
    },
    alertMessage: {
      type: String,
      required: [true, 'Alert message is required'],
      maxlength: [500, 'Alert message cannot exceed 500 characters']
    },
    overrideReasons: [{
      reason: String,
      requiresJustification: Boolean,
      requiresApproval: Boolean,
      approvalLevel: {
        type: String,
        enum: ['pharmacist', 'attending_physician', 'department_head']
      }
    }],
    clinicalPathways: [{
      pathway: String,
      condition: String,
      step: Number,
      instruction: String
    }],
    protocolRecommendations: [{
      protocol: String,
      institution: String,
      recommendation: String,
      lastUpdated: Date
    }]
  },

  // Quality and Validation
  dataQuality: {
    sourceReliability: {
      type: String,
      enum: ['high', 'moderate', 'low', 'unverified'],
      required: true
    },
    lastReviewed: {
      type: Date,
      required: true,
      default: Date.now
    },
    reviewedBy: [{
      reviewerName: String,
      reviewerTitle: String,
      reviewerCredentials: String,
      reviewDate: Date,
      reviewNotes: String
    }],
    validationStatus: {
      type: String,
      enum: ['validated', 'under_review', 'needs_validation', 'deprecated'],
      default: 'needs_validation'
    },
    conflictingInformation: [{
      source: String,
      conflictDescription: String,
      resolution: String
    }],
    updateFrequency: {
      type: String,
      enum: ['real_time', 'daily', 'weekly', 'monthly', 'quarterly', 'annually']
    }
  },

  // System and Metadata
  metadata: {
    dataSource: [{
      source: {
        type: String,
        enum: [
          'FDA_Orange_Book', 'Micromedex', 'Lexicomp', 'Clinical_Pharmacology',
          'DrugBank', 'RxNorm', 'SIDER', 'ChEMBL', 'PubMed', 'ClinicalTrials_gov',
          'expert_curation', 'hospital_system', 'other'
        ]
      },
      version: String,
      lastSync: Date,
      confidence: {
        type: Number,
        min: 0,
        max: 100
      }
    }],
    internalIds: {
      rxcui1: String, // RxNorm Concept Unique Identifier for drug1
      rxcui2: String, // RxNorm Concept Unique Identifier for drug2
      atcCode1: String, // Anatomical Therapeutic Chemical code for drug1
      atcCode2: String, // Anatomical Therapeutic Chemical code for drug2
      drugbankId1: String,
      drugbankId2: String
    },
    externalIds: {
      micromedexId: String,
      lexicompId: String,
      clinicalPharmacologyId: String,
      firstDataBankId: String
    },
    version: {
      type: Number,
      default: 1
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'deprecated', 'under_review'],
      default: 'active',
      index: true
    },
    tags: [String],
    categories: [String]
  },

  // Usage Analytics
  usage: {
    queryCount: {
      type: Number,
      default: 0
    },
    alertsGenerated: {
      type: Number,
      default: 0
    },
    overridesCount: {
      type: Number,
      default: 0
    },
    lastAccessed: Date,
    popularityScore: {
      type: Number,
      default: 0
    },
    clinicalRelevanceScore: {
      type: Number,
      min: 0,
      max: 100
    }
  }

}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      // Remove internal fields from JSON output
      delete ret.usage;
      delete ret.metadata.internalIds;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Compound Indexes for Performance
drugInteractionSchema.index({ 'drug1.name': 1, 'drug2.name': 1 });
drugInteractionSchema.index({ 'drug1.genericName': 1, 'drug2.genericName': 1 });
drugInteractionSchema.index({ 'severity.level': 1, 'interactionType': 1 });
drugInteractionSchema.index({ 'evidence.evidenceLevel': 1, 'severity.level': 1 });
drugInteractionSchema.index({ 'drug1.therapeuticCategory': 1, 'drug2.therapeuticCategory': 1 });
drugInteractionSchema.index({ 'metadata.status': 1, 'severity.level': 1 });
drugInteractionSchema.index({ 'clinicalDecisionSupport.alertLevel': 1 });

// Text search index for drug names and descriptions
drugInteractionSchema.index({
  'drug1.name': 'text',
  'drug2.name': 'text',
  'drug1.genericName': 'text',
  'drug2.genericName': 'text',
  'drug1.brandNames': 'text',
  'drug2.brandNames': 'text',
  'clinicalSignificance.description': 'text'
});

// Unique compound index to prevent duplicate interactions
drugInteractionSchema.index(
  { 'drug1.name': 1, 'drug2.name': 1 },
  { unique: true }
);

// Virtual Fields
drugInteractionSchema.virtual('interactionId').get(function() {
  return `${this.drug1.name.toLowerCase().replace(/\s+/g, '_')}_${this.drug2.name.toLowerCase().replace(/\s+/g, '_')}`;
});

drugInteractionSchema.virtual('riskScore').get(function() {
  let score = this.severity.score || 0;
  
  // Adjust based on evidence level
  const evidenceMultipliers = {
    'established': 1.0,
    'probable': 0.8,
    'suspected': 0.6,
    'possible': 0.4,
    'theoretical': 0.2
  };
  
  const multiplier = evidenceMultipliers[this.evidence.evidenceLevel] || 0.5;
  return Math.round(score * multiplier * 10) / 10;
});

drugInteractionSchema.virtual('isHighRisk').get(function() {
  return this.severity.level === 'major' || 
         this.severity.level === 'contraindicated' ||
         this.clinicalDecisionSupport.alertLevel === 'critical';
});

drugInteractionSchema.virtual('requiresMonitoring').get(function() {
  return this.management.monitoringRequired && 
         this.management.monitoringRequired.length > 0;
});

drugInteractionSchema.virtual('hasAlternatives').get(function() {
  return this.management.alternatives && 
         this.management.alternatives.length > 0;
});

drugInteractionSchema.virtual('clinicalRelevance').get(function() {
  const severityWeights = { minor: 1, moderate: 3, major: 7, contraindicated: 10 };
  const evidenceWeights = { established: 10, probable: 8, suspected: 6, possible: 4, theoretical: 2 };
  
  const severityWeight = severityWeights[this.severity.level] || 1;
  const evidenceWeight = evidenceWeights[this.evidence.evidenceLevel] || 1;
  
  return Math.round((severityWeight * evidenceWeight) / 10);
});

// Instance Methods
drugInteractionSchema.methods.generateAlert = function(patientContext = {}) {
  const alert = {
    interactionId: this._id,
    alertLevel: this.clinicalDecisionSupport.alertLevel,
    message: this.clinicalDecisionSupport.alertMessage,
    severity: this.severity.level,
    drugs: [this.drug1.name, this.drug2.name],
    recommendation: this.management.recommendation,
    requiresAction: this.management.recommendation !== 'no_action_needed'
  };

  // Customize alert based on patient context
  if (patientContext.age && patientContext.age >= 65 && this.populationFactors.ageConsiderations.geriatric.increasedRisk) {
    alert.message += ' (Increased risk in elderly patients)';
    alert.patientSpecificRisk = true;
  }

  if (patientContext.renalImpairment && this.populationFactors.renalImpairment.affected) {
    alert.message += ' (Monitor closely in renal impairment)';
    alert.requiresMonitoring = true;
  }

  return alert;
};

drugInteractionSchema.methods.getManagementPlan = function(patientContext = {}) {
  const plan = {
    primaryRecommendation: this.management.recommendation,
    specificInstructions: this.management.specificInstructions,
    monitoring: this.management.monitoringRequired,
    alternatives: this.management.alternatives
  };

  // Add patient-specific considerations
  if (patientContext.age >= 65 && this.populationFactors.ageConsiderations.geriatric.applicable) {
    plan.geriatricConsiderations = this.populationFactors.ageConsiderations.geriatric.specialConsiderations;
  }

  if (patientContext.pregnancy && this.populationFactors.pregnancyLactation.pregnancyCategory) {
    plan.pregnancyConsiderations = {
      category: this.populationFactors.pregnancyLactation.pregnancyCategory,
      notes: this.populationFactors.pregnancyLactation.specialConsiderations
    };
  }

  return plan;
};

drugInteractionSchema.methods.checkContraindication = function(patientProfile = {}) {
  if (this.severity.level === 'contraindicated') {
    return {
      contraindicated: true,
      reason: this.clinicalSignificance.description,
      alternatives: this.management.alternatives
    };
  }

  // Check patient-specific contraindications
  const contraindications = [];

  if (patientProfile.pregnancy && this.populationFactors.pregnancyLactation.pregnancyCategory === 'X') {
    contraindications.push('Contraindicated in pregnancy');
  }

  if (patientProfile.severeRenalImpairment && 
      this.populationFactors.renalImpairment.creatinineClearanceThresholds?.some(t => 
        t.recommendation.toLowerCase().includes('avoid'))) {
    contraindications.push('Contraindicated in severe renal impairment');
  }

  return {
    contraindicated: contraindications.length > 0,
    reasons: contraindications,
    alternatives: contraindications.length > 0 ? this.management.alternatives : []
  };
};

drugInteractionSchema.methods.updateUsageStats = function() {
  this.usage.queryCount += 1;
  this.usage.lastAccessed = new Date();
  this.usage.popularityScore = Math.min(this.usage.queryCount * 0.1, 100);
  return this.save();
};

drugInteractionSchema.methods.generatePatientEducation = function() {
  return {
    interactionDescription: this.clinicalSignificance.description,
    whatToWatch: this.clinicalEffects.warningSignsToWatch,
    whenToSeekHelp: this.clinicalEffects.emergencyIndicators,
    managementTips: this.management.specificInstructions,
    monitoringNeeded: this.management.monitoringRequired?.map(m => m.parameter),
    alternatives: this.management.alternatives?.map(a => ({
      drug: a.alternativeDrug,
      reason: a.rationale
    }))
  };
};

// Static Methods
drugInteractionSchema.statics.findInteraction = function(drug1, drug2) {
  // Check both directions since A-B interaction is same as B-A
  return this.findOne({
    $or: [
      { 
        $and: [
          { $or: [{ 'drug1.name': new RegExp(drug1, 'i') }, { 'drug1.genericName': new RegExp(drug1, 'i') }] },
          { $or: [{ 'drug2.name': new RegExp(drug2, 'i') }, { 'drug2.genericName': new RegExp(drug2, 'i') }] }
        ]
      },
      { 
        $and: [
          { $or: [{ 'drug1.name': new RegExp(drug2, 'i') }, { 'drug1.genericName': new RegExp(drug2, 'i') }] },
          { $or: [{ 'drug2.name': new RegExp(drug1, 'i') }, { 'drug2.genericName': new RegExp(drug1, 'i') }] }
        ]
      }
    ],
    'metadata.status': 'active'
  });
};

drugInteractionSchema.statics.checkMultipleDrugs = function(drugList) {
  const interactions = [];
  const promises = [];

  for (let i = 0; i < drugList.length; i++) {
    for (let j = i + 1; j < drugList.length; j++) {
      promises.push(
        this.findInteraction(drugList[i], drugList[j]).then(interaction => {
          if (interaction) {
            interactions.push({
              drug1: drugList[i],
              drug2: drugList[j],
              interaction: interaction
            });
          }
        })
      );
    }
  }

  return Promise.all(promises).then(() => interactions);
};

drugInteractionSchema.statics.getHighRiskInteractions = function(severity = 'major') {
  return this.find({
    'severity.level': { $in: [severity, 'contraindicated'] },
    'metadata.status': 'active'
  })
  .sort({ 'severity.score': -1, 'usage.popularityScore': -1 })
  .limit(100);
};

drugInteractionSchema.statics.searchByDrug = function(drugName, options = {}) {
  const query = {
    $or: [
      { 'drug1.name': new RegExp(drugName, 'i') },
      { 'drug1.genericName': new RegExp(drugName, 'i') },
      { 'drug1.brandNames': new RegExp(drugName, 'i') },
      { 'drug2.name': new RegExp(drugName, 'i') },
      { 'drug2.genericName': new RegExp(drugName, 'i') },
      { 'drug2.brandNames': new RegExp(drugName, 'i') }
    ],
    'metadata.status': 'active'
  };

  if (options.severity) {
    query['severity.level'] = options.severity;
  }

  if (options.evidenceLevel) {
    query['evidence.evidenceLevel'] = options.evidenceLevel;
  }

  return this.find(query)
    .sort({ 'severity.score': -1, 'evidence.evidenceLevel': 1 })
    .limit(options.limit || 50);
};

drugInteractionSchema.statics.getAnalytics = function(timeframe = 30) {
  const startDate = new Date(Date.now() - timeframe * 24 * 60 * 60 * 1000);

  return this.aggregate([
    { $match: { 'metadata.status': 'active' } },
    {
      $group: {
        _id: '$severity.level',
        count: { $sum: 1 },
        averageScore: { $avg: '$severity.score' },
        totalQueries: { $sum: '$usage.queryCount' },
        totalAlerts: { $sum: '$usage.alertsGenerated' }
      }
    },
    { $sort: { '_id': 1 } }
  ]);
};

// Pre-save Middleware
drugInteractionSchema.pre('save', function(next) {
  // Ensure drug names are in consistent format
  if (this.drug1.name) {
    this.drug1.name = this.drug1.name.trim();
  }
  if (this.drug2.name) {
    this.drug2.name = this.drug2.name.trim();
  }

  // Update clinical relevance score
  if (this.isModified('severity') || this.isModified('evidence')) {
    this.usage.clinicalRelevanceScore = this.clinicalRelevance;
  }

  // Set last reviewed date if validation status changes
  if (this.isModified('dataQuality.validationStatus')) {
    this.dataQuality.lastReviewed = new Date();
  }

  next();
});

// Post-save Middleware
drugInteractionSchema.post('save', function(doc) {
  // Emit events for cache invalidation or real-time updates
  if (this.wasNew || this.isModified('severity') || this.isModified('management')) {
    process.nextTick(() => {
      require('../services/eventService').emit('drug_interaction:updated', {
        interactionId: doc._id,
        drugs: [doc.drug1.name, doc.drug2.name],
        severity: doc.severity.level
      });
    });
  }
});

// Query Middleware
drugInteractionSchema.pre(/^find/, function(next) {
  // Default to only active interactions
  if (!this.getQuery()['metadata.status']) {
    this.where({ 'metadata.status': 'active' });
  }
  next();
});

// Validation
drugInteractionSchema.path('severity.score').validate(function(value) {
  const severityMappings = { minor: [1, 3], moderate: [4, 6], major: [7, 9], contraindicated: [10, 10] };
  const range = severityMappings[this.severity.level];
  return range && value >= range[0] && value <= range[1];
}, 'Severity score must match severity level');

drugInteractionSchema.path('drug1.name').validate(function(value) {
  return value !== this.drug2.name;
}, 'Drug1 and Drug2 cannot be the same');

// Export the model
module.exports = mongoose.model('DrugInteraction', drugInteractionSchema);
