const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  optionId: {
    type: String,
    required: true,
    trim: true
  },
  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  score: {
    type: Number,
    default: 0
  },
  riskWeight: {
    type: Number,
    default: 0,
    min: -10,
    max: 10
  },
  followUpQuestions: [{
    questionId: {
      type: String,
      required: true,
      trim: true
    },
    condition: {
      type: String,
      enum: ['equals', 'not_equals', 'greater_than', 'less_than', 'contains'],
      required: true
    }
  }],
  medicalSignificance: {
    type: String,
    trim: true,
    maxlength: 300
  },
  isRedFlag: {
    type: Boolean,
    default: false
  },
  urgencyLevel: {
    type: String,
    enum: ['routine', 'priority', 'urgent', 'emergency'],
    default: 'routine'
  }
}, { _id: false });

const validationRuleSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['required', 'min_length', 'max_length', 'regex', 'range', 'custom']
  },
  value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  errorMessage: {
    type: String,
    required: true,
    trim: true
  }
}, { _id: false });

const conditionalLogicSchema = new mongoose.Schema({
  condition: {
    field: {
      type: String,
      required: true,
      trim: true
    },
    operator: {
      type: String,
      required: true,
      enum: ['equals', 'not_equals', 'greater_than', 'less_than', 'greater_equal', 'less_equal', 'contains', 'not_contains', 'in', 'not_in']
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    }
  },
  action: {
    type: String,
    required: true,
    enum: ['show', 'hide', 'require', 'disable', 'set_value']
  },
  targetValue: {
    type: mongoose.Schema.Types.Mixed
  }
}, { _id: false });

const questionSchema = new mongoose.Schema({
  questionId: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  type: {
    type: String,
    required: true,
    enum: [
      'single_choice', 'multiple_choice', 'text', 'number', 'date', 'time',
      'datetime', 'boolean', 'scale', 'slider', 'file_upload', 'signature',
      'pain_scale', 'body_map', 'symptom_duration', 'medication_list'
    ]
  },
  category: {
    type: String,
    required: true,
    enum: [
      'demographics', 'medical_history', 'current_symptoms', 'pain_assessment',
      'lifestyle', 'medications', 'allergies', 'family_history', 'social_history',
      'review_of_systems', 'mental_health', 'emergency_assessment'
    ]
  },
  subcategory: {
    type: String,
    trim: true
  },
  options: [optionSchema],
  validation: [validationRuleSchema],
  conditionalLogic: [conditionalLogicSchema],
  isRequired: {
    type: Boolean,
    default: false
  },
  placeholder: {
    type: String,
    trim: true,
    maxlength: 200
  },
  helpText: {
    type: String,
    trim: true,
    maxlength: 500
  },
  order: {
    type: Number,
    required: true,
    min: 1
  },
  section: {
    type: String,
    required: true,
    trim: true
  },
  subsection: {
    type: String,
    trim: true
  },
  medicalContext: {
    relatedConditions: [{
      condition: {
        type: String,
        required: true,
        trim: true
      },
      relevance: {
        type: String,
        enum: ['high', 'medium', 'low'],
        required: true
      }
    }],
    clinicalSignificance: {
      type: String,
      trim: true,
      maxlength: 500
    },
    redFlagSymptoms: [{
      symptom: {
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
  },
  scoring: {
    method: {
      type: String,
      enum: ['sum', 'weighted', 'categorical', 'binary', 'custom'],
      default: 'sum'
    },
    weight: {
      type: Number,
      default: 1
    },
    maxScore: {
      type: Number
    },
    minScore: {
      type: Number
    }
  },
  displayRules: {
    showIf: {
      type: conditionalLogicSchema
    },
    hideIf: {
      type: conditionalLogicSchema
    },
    requiredIf: {
      type: conditionalLogicSchema
    }
  },
  dataType: {
    type: String,
    enum: ['string', 'number', 'boolean', 'date', 'array', 'object'],
    default: 'string'
  },
  constraints: {
    minValue: {
      type: Number
    },
    maxValue: {
      type: Number
    },
    minDate: {
      type: Date
    },
    maxDate: {
      type: Date
    },
    allowedFileTypes: [{
      type: String,
      trim: true
    }],
    maxFileSize: {
      type: Number // in bytes
    }
  },
  aiProcessing: {
    extractKeywords: {
      type: Boolean,
      default: false
    },
    sentimentAnalysis: {
      type: Boolean,
      default: false
    },
    riskAssessment: {
      type: Boolean,
      default: true
    },
    symptomMapping: {
      type: Boolean,
      default: true
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { _id: false });

const scoringRuleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  conditions: [{
    field: {
      type: String,
      required: true,
      trim: true
    },
    operator: {
      type: String,
      required: true,
      enum: ['equals', 'not_equals', 'greater_than', 'less_than', 'contains', 'in_range']
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    weight: {
      type: Number,
      default: 1
    }
  }],
  scoreCalculation: {
    method: {
      type: String,
      required: true,
      enum: ['sum', 'average', 'weighted_sum', 'max', 'min', 'custom_formula']
    },
    formula: {
      type: String,
      trim: true
    }
  },
  resultInterpretation: [{
    range: {
      min: {
        type: Number,
        required: true
      },
      max: {
        type: Number,
        required: true
      }
    },
    interpretation: {
      type: String,
      required: true,
      trim: true
    },
    riskLevel: {
      type: String,
      required: true,
      enum: ['very_low', 'low', 'moderate', 'high', 'very_high', 'critical']
    },
    recommendations: [{
      type: String,
      trim: true
    }],
    followUpAction: {
      type: String,
      enum: ['none', 'routine_followup', 'urgent_consultation', 'emergency_referral'],
      default: 'none'
    }
  }]
}, { _id: false });

const responseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  answers: [{
    questionId: {
      type: String,
      required: true,
      trim: true
    },
    answer: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    score: {
      type: Number,
      default: 0
    },
    answeredAt: {
      type: Date,
      default: Date.now
    },
    timeSpent: {
      type: Number, // in seconds
      default: 0
    },
    confidence: {
      type: Number,
      min: 0,
      max: 100,
      default: 100
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500
    }
  }],
  totalScore: {
    type: Number,
    default: 0
  },
  categoryScores: [{
    category: {
      type: String,
      required: true
    },
    score: {
      type: Number,
      required: true
    },
    maxPossibleScore: {
      type: Number,
      required: true
    },
    percentage: {
      type: Number,
      required: true
    }
  }],
  riskAssessment: {
    overallRisk: {
      type: String,
      enum: ['very_low', 'low', 'moderate', 'high', 'very_high', 'critical'],
      required: true
    },
    riskFactors: [{
      factor: {
        type: String,
        required: true,
        trim: true
      },
      severity: {
        type: String,
        enum: ['low', 'moderate', 'high'],
        required: true
      },
      questions: [{
        type: String,
        trim: true
      }]
    }],
    redFlags: [{
      flag: {
        type: String,
        required: true,
        trim: true
      },
      questionId: {
        type: String,
        required: true,
        trim: true
      },
      answer: {
        type: mongoose.Schema.Types.Mixed,
        required: true
      },
      urgency: {
        type: String,
        enum: ['urgent', 'emergency', 'immediate'],
        required: true
      }
    }],
    recommendations: [{
      type: String,
      trim: true
    }],
    nextAction: {
      type: String,
      enum: ['self_care', 'monitor', 'consultation', 'urgent_care', 'emergency'],
      required: true
    }
  },
  completionTime: {
    type: Number, // in seconds
    required: true
  },
  completionRate: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date
  },
  startedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const questionnaireSchema = new mongoose.Schema({
  questionnaireId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  title: {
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
    maxlength: 1000
  },
  version: {
    type: String,
    required: true,
    default: '1.0'
  },
  type: {
    type: String,
    required: true,
    enum: [
      'initial_assessment', 'symptom_checker', 'health_screening', 'mental_health',
      'pain_assessment', 'follow_up', 'pre_consultation', 'post_consultation',
      'medication_review', 'lifestyle_assessment', 'risk_assessment', 'emergency_triage'
    ]
  },
  category: {
    type: String,
    required: true,
    enum: [
      'general_health', 'cardiology', 'neurology', 'mental_health', 'pediatrics',
      'gynecology', 'orthopedics', 'dermatology', 'gastroenterology', 'respiratory',
      'endocrinology', 'urology', 'oncology', 'emergency', 'preventive_care'
    ]
  },
  targetAudience: {
    ageGroups: [{
      type: String,
      enum: ['pediatric', 'adolescent', 'adult', 'elderly'],
      required: true
    }],
    conditions: [{
      type: String,
      trim: true
    }],
    riskFactors: [{
      type: String,
      trim: true
    }],
    demographics: {
      gender: [{
        type: String,
        enum: ['male', 'female', 'other', 'all']
      }],
      ethnicities: [{
        type: String,
        trim: true
      }]
    }
  },
  questions: [questionSchema],
  sections: [{
    sectionId: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    order: {
      type: Number,
      required: true,
      min: 1
    },
    isRequired: {
      type: Boolean,
      default: false
    },
    estimatedTime: {
      type: Number, // in minutes
      default: 5
    }
  }],
  scoringRules: [scoringRuleSchema],
  responses: [responseSchema],
  configuration: {
    allowSaveAndResume: {
      type: Boolean,
      default: true
    },
    randomizeQuestions: {
      type: Boolean,
      default: false
    },
    allowSkipQuestions: {
      type: Boolean,
      default: false
    },
    showProgress: {
      type: Boolean,
      default: true
    },
    timeLimit: {
      type: Number, // in minutes
      default: 0 // 0 means no limit
    },
    maxAttempts: {
      type: Number,
      default: 1
    },
    requireAuthentication: {
      type: Boolean,
      default: true
    },
    collectMetadata: {
      type: Boolean,
      default: true
    }
  },
  aiIntegration: {
    enableAI: {
      type: Boolean,
      default: true
    },
    aiModel: {
      type: String,
      default: 'gemini',
      enum: ['gemini', 'custom', 'hybrid']
    },
    processingRules: [{
      trigger: {
        type: String,
        required: true,
        enum: ['on_answer', 'on_section_complete', 'on_complete', 'on_red_flag']
      },
      action: {
        type: String,
        required: true,
        enum: ['risk_assessment', 'generate_recommendations', 'trigger_alert', 'adaptive_questioning']
      },
      parameters: {
        type: mongoose.Schema.Types.Mixed
      }
    }],
    adaptiveQuestioning: {
      enabled: {
        type: Boolean,
        default: false
      },
      algorithms: [{
        type: String,
        enum: ['risk_based', 'symptom_driven', 'ml_prediction']
      }]
    }
  },
  validation: {
    isValidated: {
      type: Boolean,
      default: false
    },
    validatedBy: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      credentials: {
        type: String,
        required: true,
        trim: true
      },
      validationDate: {
        type: Date,
        required: true
      },
      comments: {
        type: String,
        trim: true
      }
    }],
    clinicalEvidence: [{
      source: {
        type: String,
        required: true,
        trim: true
      },
      evidenceLevel: {
        type: String,
        enum: ['expert_opinion', 'case_studies', 'cohort_studies', 'rct', 'systematic_review', 'meta_analysis'],
        required: true
      },
      url: {
        type: String,
        trim: true
      }
    }],
    lastReviewDate: {
      type: Date
    },
    nextReviewDate: {
      type: Date
    }
  },
  analytics: {
    totalResponses: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0
    },
    averageCompletionTime: {
      type: Number,
      default: 0
    },
    dropoffPoints: [{
      questionId: {
        type: String,
        trim: true
      },
      dropoffCount: {
        type: Number,
        default: 0
      }
    }],
    riskDistribution: [{
      riskLevel: {
        type: String,
        enum: ['very_low', 'low', 'moderate', 'high', 'very_high', 'critical']
      },
      count: {
        type: Number,
        default: 0
      },
      percentage: {
        type: Number,
        default: 0
      }
    }],
    lastAnalyzed: {
      type: Date
    }
  },
  privacy: {
    dataRetentionPeriod: {
      type: Number, // in days
      default: 2555 // 7 years
    },
    anonymizeAfter: {
      type: Number, // in days
      default: 365
    },
    allowDataExport: {
      type: Boolean,
      default: true
    },
    requireConsent: {
      type: Boolean,
      default: true
    }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  language: {
    type: String,
    default: 'en',
    enum: ['en', 'es', 'fr', 'de', 'it', 'pt', 'hi', 'zh', 'ja', 'ar']
  },
  translations: [{
    language: {
      type: String,
      required: true,
      enum: ['en', 'es', 'fr', 'de', 'it', 'pt', 'hi', 'zh', 'ja', 'ar']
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
    questions: [{
      questionId: {
        type: String,
        required: true,
        trim: true
      },
      text: {
        type: String,
        required: true,
        trim: true
      },
      description: {
        type: String,
        trim: true
      },
      options: [{
        optionId: {
          type: String,
          required: true,
          trim: true
        },
        text: {
          type: String,
          required: true,
          trim: true
        }
      }]
    }]
  }],
  status: {
    type: String,
    enum: ['draft', 'review', 'approved', 'published', 'archived'],
    default: 'draft',
    index: true
  },
  publishDate: {
    type: Date
  },
  expiryDate: {
    type: Date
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
questionnaireSchema.index({ type: 1, category: 1, status: 1 });
questionnaireSchema.index({ 'targetAudience.ageGroups': 1, 'targetAudience.conditions': 1 });
questionnaireSchema.index({ 'responses.userId': 1, 'responses.completedAt': -1 });
questionnaireSchema.index({ title: 'text', description: 'text', tags: 'text' });
questionnaireSchema.index({ version: 1, createdAt: -1 });

// Virtual fields
questionnaireSchema.virtual('totalQuestions').get(function() {
  return this.questions ? this.questions.filter(q => q.isActive).length : 0;
});

questionnaireSchema.virtual('totalSections').get(function() {
  return this.sections ? this.sections.length : 0;
});

questionnaireSchema.virtual('estimatedCompletionTime').get(function() {
  if (this.sections && this.sections.length > 0) {
    return this.sections.reduce((total, section) => total + section.estimatedTime, 0);
  }
  return Math.ceil(this.totalQuestions * 0.5); // Estimate 30 seconds per question
});

questionnaireSchema.virtual('averageScore').get(function() {
  if (this.responses && this.responses.length > 0) {
    const completedResponses = this.responses.filter(r => r.isCompleted);
    if (completedResponses.length > 0) {
      const totalScore = completedResponses.reduce((sum, r) => sum + r.totalScore, 0);
      return (totalScore / completedResponses.length).toFixed(2);
    }
  }
  return 0;
});

questionnaireSchema.virtual('isExpired').get(function() {
  return this.expiryDate && this.expiryDate < new Date();
});

// Pre-save middleware
questionnaireSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Auto-generate questionnaire ID if not provided
  if (!this.questionnaireId) {
    const prefix = this.type.toUpperCase().substring(0, 3);
    const category = this.category.toUpperCase().substring(0, 3);
    const timestamp = Date.now().toString().slice(-6);
    this.questionnaireId = `Q_${prefix}_${category}_${timestamp}`;
  }
  
  // Update version if questions are modified
  if (this.isModified('questions') && this.status === 'published') {
    const versionParts = this.version.split('.');
    const minorVersion = parseInt(versionParts[1]) + 1;
    this.version = `${versionParts[0]}.${minorVersion}`;
  }
  
  // Set publish date when status changes to published
  if (this.isModified('status') && this.status === 'published' && !this.publishDate) {
    this.publishDate = new Date();
  }
  
  // Ensure question order is sequential
  if (this.questions && this.questions.length > 0) {
    this.questions.forEach((question, index) => {
      if (!question.order || question.order === 0) {
        question.order = index + 1;
      }
    });
  }
  
  next();
});

// Static methods
questionnaireSchema.statics.findByType = function(type, category) {
  const query = { type, status: 'published', isActive: true };
  if (category) query.category = category;
  return this.find(query).sort({ version: -1, createdAt: -1 });
};

questionnaireSchema.statics.findByAudience = function(ageGroup, conditions) {
  return this.find({
    'targetAudience.ageGroups': ageGroup,
    'targetAudience.conditions': { $in: conditions },
    status: 'published',
    isActive: true
  });
};

questionnaireSchema.statics.searchQuestionnaires = function(searchTerm) {
  return this.find(
    { 
      $text: { $search: searchTerm },
      status: 'published',
      isActive: true
    },
    { score: { $meta: 'textScore' } }
  ).sort({ score: { $meta: 'textScore' } });
};

questionnaireSchema.statics.getActiveQuestionnaires = function() {
  return this.find({
    status: 'published',
    isActive: true,
    $or: [
      { expiryDate: { $exists: false } },
      { expiryDate: { $gt: new Date() } }
    ]
  });
};

// Instance methods
questionnaireSchema.methods.addResponse = function(responseData) {
  this.responses.push(responseData);
  this.analytics.totalResponses += 1;
  
  if (responseData.isCompleted) {
    this.updateCompletionRate();
    this.updateAverageCompletionTime(responseData.completionTime);
    this.updateRiskDistribution(responseData.riskAssessment.overallRisk);
  }
  
  return this.save();
};

questionnaireSchema.methods.updateCompletionRate = function() {
  const totalResponses = this.responses.length;
  const completedResponses = this.responses.filter(r => r.isCompleted).length;
  this.analytics.completionRate = totalResponses > 0 ? 
    ((completedResponses / totalResponses) * 100).toFixed(2) : 0;
};

questionnaireSchema.methods.updateAverageCompletionTime = function(newTime) {
  const completedResponses = this.responses.filter(r => r.isCompleted);
  const totalTime = completedResponses.reduce((sum, r) => sum + r.completionTime, 0);
  this.analytics.averageCompletionTime = Math.round(totalTime / completedResponses.length);
};

questionnaireSchema.methods.updateRiskDistribution = function(riskLevel) {
  let riskEntry = this.analytics.riskDistribution.find(rd => rd.riskLevel === riskLevel);
  if (riskEntry) {
    riskEntry.count += 1;
  } else {
    this.analytics.riskDistribution.push({ riskLevel, count: 1, percentage: 0 });
  }
  
  // Recalculate percentages
  const totalCompleted = this.responses.filter(r => r.isCompleted).length;
  this.analytics.riskDistribution.forEach(rd => {
    rd.percentage = ((rd.count / totalCompleted) * 100).toFixed(2);
  });
};

questionnaireSchema.methods.getQuestionByCategory = function(category) {
  return this.questions.filter(q => q.category === category && q.isActive);
};

questionnaireSchema.methods.getUserResponse = function(userId) {
  return this.responses.find(r => r.userId.toString() === userId.toString());
};

questionnaireSchema.methods.calculateScore = function(answers) {
  let totalScore = 0;
  const categoryScores = new Map();
  
  answers.forEach(answer => {
    const question = this.questions.find(q => q.questionId === answer.questionId);
    if (question) {
      let questionScore = 0;
      
      if (question.type === 'single_choice' || question.type === 'multiple_choice') {
        const option = question.options.find(opt => opt.optionId === answer.answer);
        if (option) {
          questionScore = option.score || 0;
        }
      } else if (question.type === 'scale' || question.type === 'number') {
        questionScore = parseFloat(answer.answer) || 0;
      }
      
      // Apply question weight
      questionScore *= (question.scoring.weight || 1);
      totalScore += questionScore;
      
      // Category scoring
      const category = question.category;
      if (!categoryScores.has(category)) {
        categoryScores.set(category, { score: 0, maxScore: 0, count: 0 });
      }
      const catScore = categoryScores.get(category);
      catScore.score += questionScore;
      catScore.maxScore += (question.scoring.maxScore || 10) * (question.scoring.weight || 1);
      catScore.count += 1;
    }
  });
  
  return {
    totalScore,
    categoryScores: Array.from(categoryScores.entries()).map(([category, data]) => ({
      category,
      score: data.score,
      maxPossibleScore: data.maxScore,
      percentage: data.maxScore > 0 ? ((data.score / data.maxScore) * 100).toFixed(2) : 0
    }))
  };
};

questionnaireSchema.methods.assessRisk = function(answers) {
  const redFlags = [];
  const riskFactors = [];
  let overallRiskScore = 0;
  
  answers.forEach(answer => {
    const question = this.questions.find(q => q.questionId === answer.questionId);
    if (question) {
      // Check for red flags
      if (question.type === 'single_choice' || question.type === 'multiple_choice') {
        const option = question.options.find(opt => opt.optionId === answer.answer);
        if (option && option.isRedFlag) {
          redFlags.push({
            flag: option.text,
            questionId: question.questionId,
            answer: answer.answer,
            urgency: option.urgencyLevel
          });
        }
        if (option) {
          overallRiskScore += option.riskWeight || 0;
        }
      }
      
      // Identify risk factors
      if (question.medicalContext && question.medicalContext.relatedConditions) {
        question.medicalContext.relatedConditions.forEach(condition => {
          if (condition.relevance === 'high') {
            riskFactors.push({
              factor: condition.condition,
              severity: 'high',
              questions: [question.questionId]
            });
          }
        });
      }
    }
  });
  
  // Determine overall risk level
  let overallRisk = 'low';
  if (redFlags.length > 0) {
    overallRisk = 'critical';
  } else if (overallRiskScore > 15) {
    overallRisk = 'very_high';
  } else if (overallRiskScore > 10) {
    overallRisk = 'high';
  } else if (overallRiskScore > 5) {
    overallRisk = 'moderate';
  } else if (overallRiskScore > 0) {
    overallRisk = 'low';
  } else {
    overallRisk = 'very_low';
  }
  
  // Generate recommendations and next action
  const recommendations = this.generateRecommendations(overallRisk, redFlags, riskFactors);
  const nextAction = this.determineNextAction(overallRisk, redFlags);
  
  return {
    overallRisk,
    riskFactors,
    redFlags,
    recommendations,
    nextAction
  };
};

questionnaireSchema.methods.generateRecommendations = function(riskLevel, redFlags, riskFactors) {
  const recommendations = [];
  
  if (redFlags.length > 0) {
    recommendations.push('Seek immediate medical attention due to concerning symptoms');
  }
  
  switch (riskLevel) {
    case 'very_low':
      recommendations.push('Continue current health practices', 'Regular check-ups as scheduled');
      break;
    case 'low':
      recommendations.push('Monitor symptoms', 'Consider lifestyle modifications');
      break;
    case 'moderate':
      recommendations.push('Schedule consultation with healthcare provider', 'Monitor symptoms closely');
      break;
    case 'high':
      recommendations.push('Urgent consultation recommended', 'Consider specialist referral');
      break;
    case 'very_high':
    case 'critical':
      recommendations.push('Immediate medical evaluation required', 'Do not delay seeking care');
      break;
  }
  
  return recommendations;
};

questionnaireSchema.methods.determineNextAction = function(riskLevel, redFlags) {
  if (redFlags.some(flag => flag.urgency === 'emergency' || flag.urgency === 'immediate')) {
    return 'emergency';
  }
  
  switch (riskLevel) {
    case 'very_low':
    case 'low':
      return 'self_care';
    case 'moderate':
      return 'consultation';
    case 'high':
      return 'urgent_care';
    case 'very_high':
    case 'critical':
      return 'emergency';
    default:
      return 'monitor';
  }
};

questionnaireSchema.methods.publish = function(publishedBy) {
  this.status = 'published';
  this.publishDate = new Date();
  this.lastModifiedBy = publishedBy;
  return this.save();
};

questionnaireSchema.methods.archive = function(archivedBy) {
  this.status = 'archived';
  this.isActive = false;
  this.lastModifiedBy = archivedBy;
  return this.save();
};

// Export the model
module.exports = mongoose.model('Questionnaire', questionnaireSchema);
