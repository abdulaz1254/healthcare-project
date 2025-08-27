// backend/models/Appointment.js
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  // Basic Appointment Information
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Patient ID is required'],
    index: true
  },
  hospitalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: [true, 'Hospital ID is required'],
    index: true
  },
  hospitalName: {
    type: String,
    required: [true, 'Hospital name is required'],
    trim: true
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'Doctor ID is required'],
    index: true
  },
  doctorName: {
    type: String,
    required: [true, 'Doctor name is required'],
    trim: true
  },
  specialization: {
    type: String,
    required: [true, 'Medical specialization is required'],
    enum: [
      'general_medicine', 'cardiology', 'neurology', 'orthopedics', 
      'pediatrics', 'dermatology', 'psychiatry', 'emergency_medicine',
      'surgery', 'oncology', 'gynecology', 'urology', 'ophthalmology',
      'ent', 'pulmonology', 'gastroenterology', 'endocrinology',
      'nephrology', 'rheumatology', 'hematology', 'infectious_disease',
      'radiology', 'pathology', 'anesthesiology', 'family_medicine'
    ],
    index: true
  },

  // Scheduling Information
  appointmentDate: {
    type: Date,
    required: [true, 'Appointment date is required'],
    index: true,
    validate: {
      validator: function(value) {
        return value >= new Date().setHours(0, 0, 0, 0);
      },
      message: 'Appointment date cannot be in the past'
    }
  },
  appointmentTime: {
    type: String,
    required: [true, 'Appointment time is required'],
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM expected)']
  },
  duration: {
    type: Number,
    default: 30,
    min: [15, 'Minimum appointment duration is 15 minutes'],
    max: [180, 'Maximum appointment duration is 180 minutes']
  },
  timezone: {
    type: String,
    default: 'UTC'
  },

  // Appointment Details
  consultationType: {
    type: String,
    enum: ['in-person', 'video', 'phone'],
    default: 'in-person',
    required: true
  },
  status: {
    type: String,
    enum: ['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show', 'rescheduled'],
    default: 'scheduled',
    required: true,
    index: true
  },
  reason: {
    type: String,
    required: [true, 'Appointment reason is required'],
    minlength: [10, 'Reason must be at least 10 characters'],
    maxlength: [500, 'Reason cannot exceed 500 characters']
  },
  symptoms: [{
    type: String,
    trim: true,
    maxlength: [100, 'Individual symptom cannot exceed 100 characters']
  }],
  urgencyLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'emergency'],
    default: 'medium',
    index: true
  },

  // Patient Information
  patientNotes: {
    type: String,
    maxlength: [1000, 'Patient notes cannot exceed 1000 characters']
  },
  preferredLanguage: {
    type: String,
    default: 'English'
  },
  medicalRecords: [{
    fileName: String,
    filePath: String,
    fileSize: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    fileType: {
      type: String,
      enum: ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx']
    }
  }],

  // AI Integration
  aiRecommendationId: {
    type: String,
    index: true
  },
  diagnosticSessionId: {
    type: String,
    index: true
  },
  aiGeneratedInsights: {
    riskAssessment: {
      level: {
        type: String,
        enum: ['low', 'moderate', 'high', 'critical']
      },
      factors: [String],
      confidence: {
        type: Number,
        min: 0,
        max: 100
      }
    },
    recommendedTests: [String],
    preliminaryDiagnosis: [String],
    preparationInstructions: [String]
  },

  // Status Tracking
  bookedAt: {
    type: Date,
    default: Date.now,
    required: true
  },
  confirmedAt: {
    type: Date,
    index: true
  },
  completedAt: {
    type: Date,
    index: true
  },
  cancelledAt: {
    type: Date,
    index: true
  },
  rescheduledAt: {
    type: Date
  },
  noShowAt: {
    type: Date
  },

  // Cancellation and Rescheduling
  cancellationReason: {
    type: String,
    maxlength: [500, 'Cancellation reason cannot exceed 500 characters']
  },
  cancellationFeedback: {
    type: String,
    maxlength: [1000, 'Cancellation feedback cannot exceed 1000 characters']
  },
  cancelledBy: {
    type: String,
    enum: ['patient', 'hospital', 'doctor', 'system']
  },
  reschedulingReason: {
    type: String,
    maxlength: [500, 'Rescheduling reason cannot exceed 500 characters']
  },
  originalAppointmentDate: Date,
  originalAppointmentTime: String,
  reschedulingHistory: [{
    fromDate: Date,
    fromTime: String,
    toDate: Date,
    toTime: String,
    reason: String,
    rescheduledAt: {
      type: Date,
      default: Date.now
    },
    rescheduledBy: {
      type: String,
      enum: ['patient', 'hospital', 'doctor', 'system']
    }
  }],

  // Financial Information
  fees: {
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [0, 'Consultation fee cannot be negative']
    },
    platformFee: {
      type: Number,
      default: 0,
      min: [0, 'Platform fee cannot be negative']
    },
    additionalCharges: {
      type: Number,
      default: 0,
      min: [0, 'Additional charges cannot be negative']
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative']
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total amount cannot be negative']
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true
    }
  },

  // Payment Information
  paymentStatus: {
    type: String,
    enum: ['pending', 'processing', 'paid', 'failed', 'refunded', 'partially_refunded'],
    default: 'pending',
    index: true
  },
  paymentId: {
    type: String,
    index: true
  },
  paymentMethod: {
    type: String,
    enum: ['credit_card', 'debit_card', 'bank_transfer', 'digital_wallet', 'insurance', 'cash']
  },
  transactionId: String,
  refundId: String,
  refundAmount: {
    type: Number,
    min: 0
  },
  refundReason: String,
  refundedAt: Date,

  // Insurance Information
  insuranceInfo: {
    provider: String,
    policyNumber: String,
    groupNumber: String,
    memberID: String,
    copayAmount: Number,
    coveragePercentage: {
      type: Number,
      min: 0,
      max: 100
    },
    preAuthorizationRequired: {
      type: Boolean,
      default: false
    },
    preAuthorizationNumber: String,
    claimNumber: String
  },

  // Video Call Information
  videoCallInfo: {
    meetingId: String,
    meetingPassword: String,
    joinUrl: String,
    hostUrl: String,
    dialInNumbers: [String],
    meetingCreatedAt: Date,
    callStartedAt: Date,
    callEndedAt: Date,
    callDuration: Number, // in minutes
    callQualityRating: {
      type: Number,
      min: 1,
      max: 5
    },
    technicalIssues: [String]
  },

  // Medical Consultation Details
  consultation: {
    chiefComplaint: String,
    historyOfPresentIllness: String,
    physicalExamination: String,
    vitalSigns: {
      bloodPressure: {
        systolic: Number,
        diastolic: Number
      },
      heartRate: Number,
      temperature: Number,
      respiratoryRate: Number,
      oxygenSaturation: Number,
      weight: Number,
      height: Number,
      bmi: Number
    },
    diagnosis: {
      primary: String,
      secondary: [String],
      differential: [String],
      icdCodes: [String]
    },
    treatmentPlan: String,
    doctorNotes: {
      type: String,
      maxlength: [2000, 'Doctor notes cannot exceed 2000 characters']
    },
    patientCondition: {
      type: String,
      enum: ['stable', 'improving', 'worsening', 'critical', 'discharged']
    }
  },

  // Prescription Information
  prescription: [{
    medication: {
      type: String,
      required: true
    },
    genericName: String,
    dosage: {
      type: String,
      required: true
    },
    strength: String,
    frequency: {
      type: String,
      required: true
    },
    duration: {
      type: String,
      required: true
    },
    quantity: Number,
    refills: {
      type: Number,
      default: 0,
      min: 0,
      max: 12
    },
    instructions: String,
    sideEffects: [String],
    contraindications: [String],
    interactions: [String],
    prescribedAt: {
      type: Date,
      default: Date.now
    },
    pharmacyInstructions: String,
    substitutionAllowed: {
      type: Boolean,
      default: true
    }
  }],

  // Laboratory and Imaging Orders
  labOrders: [{
    testName: String,
    testCode: String,
    instructions: String,
    urgency: {
      type: String,
      enum: ['routine', 'urgent', 'stat']
    },
    orderedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['ordered', 'collected', 'processing', 'completed'],
      default: 'ordered'
    }
  }],

  imagingOrders: [{
    studyType: String,
    bodyPart: String,
    instructions: String,
    contrast: {
      type: Boolean,
      default: false
    },
    urgency: {
      type: String,
      enum: ['routine', 'urgent', 'stat']
    },
    orderedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['ordered', 'scheduled', 'completed'],
      default: 'ordered'
    }
  }],

  // Follow-up Information
  followUp: {
    required: {
      type: Boolean,
      default: false
    },
    recommendedDate: Date,
    reason: String,
    specialization: String,
    instructions: String,
    urgency: {
      type: String,
      enum: ['routine', 'priority', 'urgent']
    },
    scheduledAppointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment'
    }
  },

  // Patient Feedback and Rating
  patientFeedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    doctorRating: {
      type: Number,
      min: 1,
      max: 5
    },
    hospitalRating: {
      type: Number,
      min: 1,
      max: 5
    },
    serviceRating: {
      type: Number,
      min: 1,
      max: 5
    },
    waitTimeRating: {
      type: Number,
      min: 1,
      max: 5
    },
    facilityRating: {
      type: Number,
      min: 1,
      max: 5
    },
    overallExperience: {
      type: String,
      enum: ['excellent', 'very_good', 'good', 'fair', 'poor']
    },
    review: {
      type: String,
      maxlength: [1000, 'Review cannot exceed 1000 characters']
    },
    wouldRecommend: Boolean,
    improvementSuggestions: String,
    serviceAspects: {
      punctuality: {
        type: Number,
        min: 1,
        max: 5
      },
      communication: {
        type: Number,
        min: 1,
        max: 5
      },
      professionalism: {
        type: Number,
        min: 1,
        max: 5
      },
      cleanliness: {
        type: Number,
        min: 1,
        max: 5
      }
    },
    reviewedAt: Date,
    anonymous: {
      type: Boolean,
      default: false
    }
  },

  // Doctor Feedback (Internal)
  doctorFeedback: {
    patientCooperation: {
      type: Number,
      min: 1,
      max: 5
    },
    appointmentPreparation: {
      type: Number,
      min: 1,
      max: 5
    },
    communicationClarity: {
      type: Number,
      min: 1,
      max: 5
    },
    adherenceToInstructions: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor', 'unknown']
    },
    internalNotes: {
      type: String,
      maxlength: [500, 'Internal notes cannot exceed 500 characters']
    },
    flagForFollowUp: Boolean,
    riskFactors: [String]
  },

  // Communication History
  communicationLog: [{
    type: {
      type: String,
      enum: ['email', 'sms', 'call', 'notification', 'reminder']
    },
    direction: {
      type: String,
      enum: ['inbound', 'outbound']
    },
    subject: String,
    message: String,
    recipient: String,
    status: {
      type: String,
      enum: ['sent', 'delivered', 'failed', 'read']
    },
    sentAt: {
      type: Date,
      default: Date.now
    },
    deliveredAt: Date,
    readAt: Date
  }],

  // Reminders and Notifications
  reminders: {
    appointmentReminder: {
      sent24Hours: {
        type: Boolean,
        default: false
      },
      sent2Hours: {
        type: Boolean,
        default: false
      },
      sent30Minutes: {
        type: Boolean,
        default: false
      },
      preparationReminder: {
        type: Boolean,
        default: false
      },
      followUpReminder: {
        type: Boolean,
        default: false
      }
    },
    customReminders: [{
      type: {
        type: String,
        enum: ['medication', 'preparation', 'documents', 'insurance', 'custom']
      },
      message: String,
      scheduledFor: Date,
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: Date
    }]
  },

  // System and Audit Information
  metadata: {
    source: {
      type: String,
      enum: ['web', 'mobile', 'phone', 'walk_in', 'referral', 'ai_recommendation'],
      default: 'web'
    },
    userAgent: String,
    ipAddress: String,
    referralSource: String,
    campaignId: String,
    bookingChannel: String,
    lastModifiedBy: {
      userId: mongoose.Schema.Types.ObjectId,
      userType: {
        type: String,
        enum: ['patient', 'doctor', 'hospital', 'admin', 'system']
      },
      timestamp: {
        type: Date,
        default: Date.now
      }
    },
    version: {
      type: Number,
      default: 1
    }
  },

  // Integration Data
  externalIds: {
    hospitalManagementSystem: String,
    insuranceClaimId: String,
    billingSystemId: String,
    ehrRecordId: String
  },

  // Compliance and Legal
  consentForms: [{
    formType: {
      type: String,
      enum: ['treatment', 'privacy', 'telemedicine', 'billing', 'research']
    },
    consentGiven: {
      type: Boolean,
      required: true
    },
    consentDate: {
      type: Date,
      required: true
    },
    ipAddress: String,
    digitalSignature: String,
    witnessName: String,
    formVersion: String
  }],

  // Quality Metrics
  qualityMetrics: {
    onTimePerformance: Boolean,
    patientWaitTime: Number, // in minutes
    consultationDuration: Number, // in minutes
    documentationCompleteness: {
      type: Number,
      min: 0,
      max: 100
    },
    protocolAdherence: Boolean,
    patientSafetyIncidents: [{
      type: String,
      description: String,
      severity: {
        type: String,
        enum: ['low', 'moderate', 'high', 'critical']
      },
      reportedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },

  // Archive and Retention
  archived: {
    type: Boolean,
    default: false
  },
  archivedAt: Date,
  retentionDate: Date,
  legalHoldFlag: {
    type: Boolean,
    default: false
  }

}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      // Remove sensitive fields from JSON output
      delete ret.paymentId;
      delete ret.transactionId;
      delete ret.doctorFeedback;
      delete ret.metadata.ipAddress;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Compound Indexes for Better Query Performance
appointmentSchema.index({ userId: 1, appointmentDate: 1 });
appointmentSchema.index({ hospitalId: 1, appointmentDate: 1 });
appointmentSchema.index({ doctorId: 1, appointmentDate: 1, appointmentTime: 1 });
appointmentSchema.index({ status: 1, appointmentDate: 1 });
appointmentSchema.index({ paymentStatus: 1 });
appointmentSchema.index({ 'fees.totalAmount': 1 });
appointmentSchema.index({ specialization: 1, appointmentDate: 1 });
appointmentSchema.index({ urgencyLevel: 1, status: 1 });
appointmentSchema.index({ consultationType: 1 });
appointmentSchema.index({ createdAt: -1 });
appointmentSchema.index({ aiRecommendationId: 1 });

// Text search index
appointmentSchema.index({
  reason: 'text',
  'consultation.diagnosis.primary': 'text',
  'consultation.doctorNotes': 'text',
  symptoms: 'text'
});

// Geospatial index for location-based queries (if hospital coordinates are included)
appointmentSchema.index({ 'hospital.coordinates': '2dsphere' });

// Virtual Fields
appointmentSchema.virtual('appointmentDateTime').get(function() {
  if (this.appointmentDate && this.appointmentTime) {
    const [hours, minutes] = this.appointmentTime.split(':');
    const dateTime = new Date(this.appointmentDate);
    dateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    return dateTime;
  }
  return null;
});

appointmentSchema.virtual('isUpcoming').get(function() {
  return this.appointmentDateTime && this.appointmentDateTime > new Date();
});

appointmentSchema.virtual('isPast').get(function() {
  return this.appointmentDateTime && this.appointmentDateTime < new Date();
});

appointmentSchema.virtual('timeUntilAppointment').get(function() {
  if (!this.appointmentDateTime) return null;
  
  const timeDiff = this.appointmentDateTime - new Date();
  if (timeDiff <= 0) return null;
  
  const days = Math.floor(timeDiff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((timeDiff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((timeDiff % (60 * 60 * 1000)) / (60 * 1000));
  
  return { days, hours, minutes, totalMinutes: Math.floor(timeDiff / (60 * 1000)) };
});

appointmentSchema.virtual('referenceNumber').get(function() {
  return this._id.toString().slice(-8).toUpperCase();
});

appointmentSchema.virtual('netAmount').get(function() {
  if (!this.fees) return 0;
  return (this.fees.consultationFee + this.fees.platformFee + this.fees.additionalCharges) - this.fees.discount;
});

appointmentSchema.virtual('hasCompletedConsultation').get(function() {
  return this.status === 'completed' && this.consultation && 
         (this.consultation.diagnosis.primary || this.consultation.doctorNotes);
});

// Instance Methods
appointmentSchema.methods.canBeCancelled = function() {
  if (!this.appointmentDateTime || this.status !== 'scheduled' && this.status !== 'confirmed') {
    return false;
  }
  
  const now = new Date();
  const hoursUntilAppointment = (this.appointmentDateTime - now) / (1000 * 60 * 60);
  
  // Allow cancellation up to 24 hours before appointment
  return hoursUntilAppointment > 24;
};

appointmentSchema.methods.canBeRescheduled = function() {
  return this.canBeCancelled(); // Same logic for now
};

appointmentSchema.methods.generateVideoCallLink = function() {
  if (this.consultationType !== 'video') return null;
  
  // This would integrate with video service provider
  const meetingId = `appointment_${this._id}_${Date.now()}`;
  this.videoCallInfo = {
    meetingId,
    joinUrl: `https://healthcare-ai.com/video-call/${meetingId}`,
    meetingCreatedAt: new Date()
  };
  
  return this.videoCallInfo.joinUrl;
};

appointmentSchema.methods.calculateRefundAmount = function() {
  if (this.paymentStatus !== 'paid') return 0;
  
  const hoursUntilAppointment = this.timeUntilAppointment?.totalMinutes / 60 || 0;
  
  if (hoursUntilAppointment >= 24) {
    return this.fees.totalAmount; // Full refund
  } else if (hoursUntilAppointment >= 2) {
    return this.fees.totalAmount * 0.5; // 50% refund
  } else {
    return 0; // No refund
  }
};

appointmentSchema.methods.updateLastModified = function(userId, userType) {
  this.metadata.lastModifiedBy = {
    userId,
    userType,
    timestamp: new Date()
  };
  this.metadata.version += 1;
};

appointmentSchema.methods.addCommunicationLog = function(type, direction, subject, message, recipient) {
  this.communicationLog.push({
    type,
    direction,
    subject,
    message,
    recipient,
    status: 'sent',
    sentAt: new Date()
  });
};

appointmentSchema.methods.markReminderSent = function(reminderType) {
  if (!this.reminders.appointmentReminder) {
    this.reminders.appointmentReminder = {};
  }
  
  this.reminders.appointmentReminder[reminderType] = true;
};

appointmentSchema.methods.isEligibleForFollowUp = function() {
  return this.status === 'completed' && 
         this.followUp.required && 
         !this.followUp.scheduledAppointmentId;
};

appointmentSchema.methods.calculatePatientSatisfactionScore = function() {
  const feedback = this.patientFeedback;
  if (!feedback || !feedback.rating) return null;
  
  const ratings = [
    feedback.rating,
    feedback.doctorRating,
    feedback.hospitalRating,
    feedback.serviceRating,
    feedback.waitTimeRating,
    feedback.facilityRating
  ].filter(rating => rating !== undefined && rating !== null);
  
  if (ratings.length === 0) return null;
  
  return Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 10) / 10;
};

// Static Methods
appointmentSchema.statics.findUpcoming = function(userId, limit = 10) {
  return this.find({
    userId,
    appointmentDate: { $gte: new Date() },
    status: { $in: ['scheduled', 'confirmed'] }
  })
  .sort({ appointmentDate: 1, appointmentTime: 1 })
  .limit(limit);
};

appointmentSchema.statics.findByDateRange = function(startDate, endDate, additionalQuery = {}) {
  return this.find({
    appointmentDate: {
      $gte: startDate,
      $lte: endDate
    },
    ...additionalQuery
  });
};

appointmentSchema.statics.getHospitalStats = function(hospitalId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        hospitalId: mongoose.Types.ObjectId(hospitalId),
        appointmentDate: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$fees.totalAmount' },
        averageRating: { $avg: '$patientFeedback.rating' }
      }
    }
  ]);
};

appointmentSchema.statics.getDoctorPerformance = function(hospitalId, doctorId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        hospitalId: mongoose.Types.ObjectId(hospitalId),
        doctorId: mongoose.Types.ObjectId(doctorId),
        appointmentDate: { $gte: startDate, $lte: endDate },
        status: 'completed'
      }
    },
    {
      $group: {
        _id: null,
        totalAppointments: { $sum: 1 },
        averageRating: { $avg: '$patientFeedback.doctorRating' },
        totalRevenue: { $sum: '$fees.consultationFee' },
        averageConsultationTime: { $avg: '$qualityMetrics.consultationDuration' }
      }
    }
  ]);
};

appointmentSchema.statics.findConflicts = function(hospitalId, doctorId, appointmentDate, appointmentTime, excludeId = null) {
  const query = {
    hospitalId,
    doctorId,
    appointmentDate: new Date(appointmentDate),
    appointmentTime,
    status: { $in: ['scheduled', 'confirmed'] }
  };
  
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  
  return this.find(query);
};

// Pre-save Middleware
appointmentSchema.pre('save', function(next) {
  // Calculate total amount if not provided
  if (this.fees && !this.fees.totalAmount) {
    this.fees.totalAmount = (this.fees.consultationFee || 0) + 
                           (this.fees.platformFee || 0) + 
                           (this.fees.additionalCharges || 0) - 
                           (this.fees.discount || 0);
  }
  
  // Set timezone if not provided
  if (!this.timezone) {
    this.timezone = 'UTC';
  }
  
  // Auto-calculate BMI if height and weight are provided
  if (this.consultation?.vitalSigns?.weight && this.consultation?.vitalSigns?.height) {
    const heightInMeters = this.consultation.vitalSigns.height / 100;
    this.consultation.vitalSigns.bmi = Math.round((this.consultation.vitalSigns.weight / (heightInMeters * heightInMeters)) * 10) / 10;
  }
  
  // Set retention date (7 years for medical records)
  if (!this.retentionDate) {
    this.retentionDate = new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000));
  }
  
  next();
});

// Post-save Middleware
appointmentSchema.post('save', function(doc) {
  // Emit events for real-time updates
  if (this.wasNew) {
    // New appointment created
    process.nextTick(() => {
      require('../services/eventService').emit('appointment:created', doc);
    });
  } else if (this.isModified('status')) {
    // Status changed
    process.nextTick(() => {
      require('../services/eventService').emit('appointment:status_changed', {
        appointment: doc,
        previousStatus: this.getUpdate()?.$set?.status
      });
    });
  }
});

// Pre-remove Middleware
appointmentSchema.pre('remove', function(next) {
  // Archive instead of delete for compliance
  this.archived = true;
  this.archivedAt = new Date();
  next();
});

// Query Middleware
appointmentSchema.pre(/^find/, function(next) {
  // Exclude archived appointments by default
  if (!this.getQuery().archived) {
    this.where({ archived: { $ne: true } });
  }
  next();
});

// Validation
appointmentSchema.path('appointmentDate').validate(function(value) {
  // Don't allow appointments more than 6 months in advance
  const sixMonthsFromNow = new Date();
  sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);
  return value <= sixMonthsFromNow;
}, 'Appointments cannot be scheduled more than 6 months in advance');

appointmentSchema.path('fees.totalAmount').validate(function(value) {
  // Ensure total amount matches calculated amount
  const calculatedTotal = (this.fees.consultationFee || 0) + 
                         (this.fees.platformFee || 0) + 
                         (this.fees.additionalCharges || 0) - 
                         (this.fees.discount || 0);
  return Math.abs(value - calculatedTotal) < 0.01; // Allow for minor floating point differences
}, 'Total amount must match the sum of all fees minus discounts');

// Export the model
module.exports = mongoose.model('Appointment', appointmentSchema);
