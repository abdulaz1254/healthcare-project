const mongoose = require('mongoose');

const vitalSignsSchema = new mongoose.Schema({
  systolic: {
    type: Number,
    required: true,
    min: 70,
    max: 300,
    validate: {
      validator: function(v) {
        return v > 0 && Number.isInteger(v);
      },
      message: 'Systolic pressure must be a positive integer'
    }
  },
  diastolic: {
    type: Number,
    required: true,
    min: 40,
    max: 200,
    validate: {
      validator: function(v) {
        return v > 0 && Number.isInteger(v) && v < this.systolic;
      },
      message: 'Diastolic pressure must be lower than systolic pressure'
    }
  },
  heartRate: {
    type: Number,
    min: 30,
    max: 250,
    validate: {
      validator: function(v) {
        return v > 0 && Number.isInteger(v);
      },
      message: 'Heart rate must be a positive integer'
    }
  },
  temperature: {
    type: Number,
    min: 35.0,
    max: 45.0,
    validate: {
      validator: function(v) {
        return v > 0;
      },
      message: 'Temperature must be positive'
    }
  },
  oxygenSaturation: {
    type: Number,
    min: 70,
    max: 100,
    validate: {
      validator: function(v) {
        return v > 0 && v <= 100;
      },
      message: 'Oxygen saturation must be between 0 and 100'
    }
  },
  weight: {
    type: Number,
    min: 1,
    max: 1000,
    validate: {
      validator: function(v) {
        return v > 0;
      },
      message: 'Weight must be positive'
    }
  },
  height: {
    type: Number,
    min: 30,
    max: 300,
    validate: {
      validator: function(v) {
        return v > 0;
      },
      message: 'Height must be positive'
    }
  }
}, { _id: false });

const symptomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  severity: {
    type: String,
    required: true,
    enum: ['mild', 'moderate', 'severe', 'critical'],
    default: 'mild'
  },
  duration: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    maxlength: 500,
    trim: true
  },
  location: {
    type: String,
    trim: true
  },
  onset: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const medicationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  dosage: {
    type: String,
    required: true,
    trim: true
  },
  frequency: {
    type: String,
    required: true,
    trim: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date
  },
  prescribedBy: {
    type: String,
    trim: true
  },
  purpose: {
    type: String,
    trim: true
  },
  sideEffects: [{
    type: String,
    trim: true
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, { _id: false });

const lifestyleSchema = new mongoose.Schema({
  exerciseLevel: {
    type: String,
    enum: ['sedentary', 'light', 'moderate', 'active', 'very_active'],
    default: 'sedentary'
  },
  sleepHours: {
    type: Number,
    min: 0,
    max: 24,
    validate: {
      validator: function(v) {
        return v >= 0 && v <= 24;
      },
      message: 'Sleep hours must be between 0 and 24'
    }
  },
  sleepQuality: {
    type: String,
    enum: ['poor', 'fair', 'good', 'excellent'],
    default: 'fair'
  },
  smokingStatus: {
    type: String,
    enum: ['never', 'former', 'current', 'occasional'],
    default: 'never'
  },
  alcoholConsumption: {
    type: String,
    enum: ['none', 'occasional', 'moderate', 'heavy'],
    default: 'none'
  },
  dietType: {
    type: String,
    enum: ['regular', 'vegetarian', 'vegan', 'keto', 'low_carb', 'mediterranean', 'other'],
    default: 'regular'
  },
  waterIntake: {
    type: Number,
    min: 0,
    max: 10,
    default: 2
  },
  stressLevel: {
    type: String,
    enum: ['low', 'moderate', 'high', 'very_high'],
    default: 'moderate'
  }
}, { _id: false });

const aiAnalysisSchema = new mongoose.Schema({
  riskLevel: {
    type: String,
    enum: ['low', 'moderate', 'high', 'critical'],
    required: true
  },
  riskFactors: [{
    factor: {
      type: String,
      required: true
    },
    severity: {
      type: String,
      enum: ['low', 'moderate', 'high'],
      required: true
    },
    recommendation: {
      type: String,
      required: true
    }
  }],
  predictions: [{
    condition: {
      type: String,
      required: true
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
  recommendations: [{
    category: {
      type: String,
      enum: ['lifestyle', 'medication', 'monitoring', 'consultation', 'emergency'],
      required: true
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      required: true
    },
    action: {
      type: String,
      required: true
    },
    reasoning: {
      type: String,
      required: true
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
  },
  confidence: {
    type: Number,
    min: 0,
    max: 100,
    required: true
  }
}, { _id: false });

const healthRecordSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  recordDate: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  recordType: {
    type: String,
    enum: ['daily_check', 'symptom_report', 'medication_update', 'lifestyle_update', 'emergency', 'consultation_followup'],
    required: true,
    default: 'daily_check'
  },
  vitalSigns: {
    type: vitalSignsSchema,
    required: function() {
      return ['daily_check', 'emergency', 'consultation_followup'].includes(this.recordType);
    }
  },
  symptoms: [symptomSchema],
  currentMedications: [medicationSchema],
  lifestyle: lifestyleSchema,
  aiAnalysis: aiAnalysisSchema,
  notes: {
    type: String,
    maxlength: 1000,
    trim: true
  },
  emergencyFlag: {
    type: Boolean,
    default: false,
    index: true
  },
  isProcessed: {
    type: Boolean,
    default: false,
    index: true
  },
  processedAt: {
    type: Date
  },
  dataSource: {
    type: String,
    enum: ['manual', 'device', 'integration', 'ai_generated'],
    default: 'manual'
  },
  deviceId: {
    type: String,
    trim: true
  },
  attachments: [{
    fileName: {
      type: String,
      required: true
    },
    fileType: {
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      required: true
    },
    fileUrl: {
      type: String,
      required: true
    },
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }],
  sharePermissions: [{
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital'
    },
    doctorId: {
      type: String
    },
    accessLevel: {
      type: String,
      enum: ['read', 'write', 'full'],
      default: 'read'
    },
    grantedAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date
    }
  }],
  version: {
    type: Number,
    default: 1
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  followUpRequired: {
    type: Boolean,
    default: false
  },
  followUpDate: {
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
healthRecordSchema.index({ userId: 1, recordDate: -1 });
healthRecordSchema.index({ userId: 1, recordType: 1 });
healthRecordSchema.index({ userId: 1, emergencyFlag: 1 });
healthRecordSchema.index({ recordDate: -1, isActive: 1 });
healthRecordSchema.index({ 'aiAnalysis.riskLevel': 1, isActive: 1 });

// Virtual fields
healthRecordSchema.virtual('bmi').get(function() {
  if (this.vitalSigns && this.vitalSigns.weight && this.vitalSigns.height) {
    const heightInMeters = this.vitalSigns.height / 100;
    return (this.vitalSigns.weight / (heightInMeters * heightInMeters)).toFixed(2);
  }
  return null;
});

healthRecordSchema.virtual('bloodPressureCategory').get(function() {
  if (this.vitalSigns && this.vitalSigns.systolic && this.vitalSigns.diastolic) {
    const systolic = this.vitalSigns.systolic;
    const diastolic = this.vitalSigns.diastolic;
    
    if (systolic < 120 && diastolic < 80) return 'normal';
    if (systolic >= 120 && systolic <= 129 && diastolic < 80) return 'elevated';
    if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) return 'stage1';
    if (systolic >= 140 || diastolic >= 90) return 'stage2';
    if (systolic > 180 || diastolic > 120) return 'crisis';
  }
  return 'unknown';
});

healthRecordSchema.virtual('daysSinceRecord').get(function() {
  return Math.floor((new Date() - this.recordDate) / (1000 * 60 * 60 * 24));
});

// Pre-save middleware
healthRecordSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Auto-detect emergency conditions
  if (this.vitalSigns) {
    const { systolic, diastolic, heartRate, temperature, oxygenSaturation } = this.vitalSigns;
    
    if (systolic > 180 || diastolic > 120 || 
        heartRate > 150 || heartRate < 40 ||
        temperature > 39.5 || temperature < 35.0 ||
        oxygenSaturation < 90) {
      this.emergencyFlag = true;
    }
  }
  
  // Check for severe symptoms
  if (this.symptoms && this.symptoms.some(s => s.severity === 'critical' || s.severity === 'severe')) {
    this.emergencyFlag = true;
  }
  
  next();
});

// Static methods
healthRecordSchema.statics.getLatestRecord = function(userId) {
  return this.findOne({ userId, isActive: true }).sort({ recordDate: -1 });
};

healthRecordSchema.statics.getRecordsByDateRange = function(userId, startDate, endDate) {
  return this.find({
    userId,
    isActive: true,
    recordDate: { $gte: startDate, $lte: endDate }
  }).sort({ recordDate: -1 });
};

healthRecordSchema.statics.getEmergencyRecords = function(userId) {
  return this.find({ userId, emergencyFlag: true, isActive: true }).sort({ recordDate: -1 });
};

healthRecordSchema.statics.getUnprocessedRecords = function() {
  return this.find({ isProcessed: false, isActive: true }).sort({ recordDate: 1 });
};

// Instance methods
healthRecordSchema.methods.markAsProcessed = function() {
  this.isProcessed = true;
  this.processedAt = new Date();
  return this.save();
};

healthRecordSchema.methods.addAttachment = function(attachment) {
  this.attachments.push(attachment);
  return this.save();
};

healthRecordSchema.methods.grantAccess = function(hospitalId, doctorId, accessLevel, expiresAt) {
  this.sharePermissions.push({
    hospitalId,
    doctorId,
    accessLevel,
    expiresAt
  });
  return this.save();
};

healthRecordSchema.methods.revokeAccess = function(hospitalId, doctorId) {
  this.sharePermissions = this.sharePermissions.filter(
    permission => !(permission.hospitalId.toString() === hospitalId.toString() && 
                   permission.doctorId === doctorId)
  );
  return this.save();
};

// Export the model
module.exports = mongoose.model('HealthRecord', healthRecordSchema);
