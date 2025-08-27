const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const addressSchema = new mongoose.Schema({
  street: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  city: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  state: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  country: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  zipCode: {
    type: String,
    required: true,
    trim: true,
    maxlength: 20
  },
  coordinates: {
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180
    }
  },
  landmark: {
    type: String,
    trim: true,
    maxlength: 200
  }
}, { _id: false });

const contactInfoSchema = new mongoose.Schema({
  primaryPhone: {
    type: String,
    required: true,
    trim: true,
    match: [/^\+?[\d\s\-\(\)]{10,15}$/, 'Please enter a valid phone number']
  },
  secondaryPhone: {
    type: String,
    trim: true,
    match: [/^\+?[\d\s\-\(\)]{10,15}$/, 'Please enter a valid phone number']
  },
  emergencyPhone: {
    type: String,
    required: true,
    trim: true,
    match: [/^\+?[\d\s\-\(\)]{10,15}$/, 'Please enter a valid phone number']
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
  },
  website: {
    type: String,
    trim: true,
    match: [/^https?:\/\/.+/, 'Please enter a valid website URL']
  },
  fax: {
    type: String,
    trim: true
  }
}, { _id: false });

const operatingHoursSchema = new mongoose.Schema({
  day: {
    type: String,
    required: true,
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  },
  isOpen: {
    type: Boolean,
    default: true
  },
  openTime: {
    type: String,
    required: function() { return this.isOpen; },
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
  },
  closeTime: {
    type: String,
    required: function() { return this.isOpen; },
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
  },
  breakStart: {
    type: String,
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
  },
  breakEnd: {
    type: String,
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
  }
}, { _id: false });

const doctorSchema = new mongoose.Schema({
  doctorId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  specialization: [{
    type: String,
    required: true,
    trim: true,
    enum: [
      'cardiology', 'neurology', 'orthopedics', 'pediatrics', 'gynecology', 
      'dermatology', 'psychiatry', 'oncology', 'endocrinology', 'gastroenterology',
      'pulmonology', 'nephrology', 'rheumatology', 'ophthalmology', 'ent',
      'urology', 'anesthesiology', 'radiology', 'pathology', 'emergency_medicine',
      'family_medicine', 'internal_medicine', 'surgery', 'plastic_surgery',
      'dental', 'physiotherapy', 'other'
    ]
  }],
  qualifications: [{
    degree: {
      type: String,
      required: true,
      trim: true
    },
    institution: {
      type: String,
      required: true,
      trim: true
    },
    year: {
      type: Number,
      required: true,
      min: 1950,
      max: new Date().getFullYear()
    }
  }],
  experience: {
    type: Number,
    required: true,
    min: 0,
    max: 60
  },
  licenseNumber: {
    type: String,
    required: true,
    trim: true
  },
  consultationFee: {
    type: Number,
    required: true,
    min: 0
  },
  availability: [{
    day: {
      type: String,
      required: true,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    },
    slots: [{
      startTime: {
        type: String,
        required: true,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
      },
      endTime: {
        type: String,
        required: true,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
      },
      maxPatients: {
        type: Number,
        default: 10,
        min: 1
      }
    }]
  }],
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  profileImage: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  joinedDate: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const serviceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: [
      'diagnostic', 'treatment', 'surgery', 'emergency', 'preventive',
      'rehabilitation', 'consultation', 'laboratory', 'imaging', 'pharmacy'
    ]
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  cost: {
    type: Number,
    min: 0
  },
  duration: {
    type: Number, // in minutes
    min: 1
  }
}, { _id: false });

const facilitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: [
      'icu', 'emergency_room', 'operation_theater', 'laboratory', 'radiology',
      'pharmacy', 'blood_bank', 'dialysis', 'maternity', 'pediatric_ward',
      'general_ward', 'private_rooms', 'cafeteria', 'parking', 'ambulance'
    ]
  },
  capacity: {
    type: Number,
    min: 1
  },
  isOperational: {
    type: Boolean,
    default: true
  },
  equipment: [{
    name: {
      type: String,
      required: true
    },
    model: {
      type: String
    },
    isWorking: {
      type: Boolean,
      default: true
    },
    lastMaintenance: {
      type: Date
    }
  }]
}, { _id: false });

const insuranceSchema = new mongoose.Schema({
  provider: {
    type: String,
    required: true,
    trim: true
  },
  planTypes: [{
    type: String,
    trim: true
  }],
  coverage: {
    type: String,
    enum: ['full', 'partial', 'emergency_only'],
    default: 'partial'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { _id: false });

const hospitalSchema = new mongoose.Schema({
  hospitalId: {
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
  type: {
    type: String,
    required: true,
    enum: [
      'general_hospital', 'specialty_hospital', 'teaching_hospital', 
      'research_hospital', 'rehabilitation_hospital', 'psychiatric_hospital',
      'childrens_hospital', 'maternity_hospital', 'cancer_center', 
      'trauma_center', 'clinic', 'medical_center'
    ]
  },
  category: {
    type: String,
    required: true,
    enum: ['government', 'private', 'trust', 'corporate']
  },
  address: {
    type: addressSchema,
    required: true
  },
  contactInfo: {
    type: contactInfoSchema,
    required: true
  },
  operatingHours: {
    type: [operatingHoursSchema],
    required: true,
    validate: {
      validator: function(v) {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        const providedDays = v.map(oh => oh.day);
        return days.every(day => providedDays.includes(day));
      },
      message: 'All 7 days of the week must be specified'
    }
  },
  is24x7: {
    type: Boolean,
    default: false
  },
  hasEmergency: {
    type: Boolean,
    default: true
  },
  bedCapacity: {
    total: {
      type: Number,
      required: true,
      min: 1
    },
    available: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function(v) {
          return v <= this.bedCapacity.total;
        },
        message: 'Available beds cannot exceed total capacity'
      }
    },
    icu: {
      type: Number,
      default: 0,
      min: 0
    },
    emergency: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  doctors: [doctorSchema],
  services: [serviceSchema],
  facilities: [facilitySchema],
  acceptedInsurance: [insuranceSchema],
  accreditation: [{
    organization: {
      type: String,
      required: true,
      trim: true
    },
    certificate: {
      type: String,
      required: true,
      trim: true
    },
    validFrom: {
      type: Date,
      required: true
    },
    validUntil: {
      type: Date,
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  rating: {
    overall: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    cleanliness: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    staff: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    facilities: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    totalReviews: {
      type: Number,
      default: 0
    }
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    caption: {
      type: String,
      trim: true
    },
    type: {
      type: String,
      enum: ['exterior', 'interior', 'facility', 'ward', 'equipment', 'staff'],
      default: 'interior'
    }
  }],
  password: {
    type: String,
    required: true,
    minlength: 8,
    select: false
  },
  lastPasswordChange: {
    type: Date,
    default: Date.now
  },
  accountStatus: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'under_review', 'rejected'],
    default: 'under_review'
  },
  verificationStatus: {
    isVerified: {
      type: Boolean,
      default: false
    },
    verifiedBy: {
      type: String,
      trim: true
    },
    verifiedAt: {
      type: Date
    },
    documents: [{
      type: {
        type: String,
        enum: ['license', 'registration', 'tax_certificate', 'accreditation', 'other'],
        required: true
      },
      fileName: {
        type: String,
        required: true
      },
      fileUrl: {
        type: String,
        required: true
      },
      uploadDate: {
        type: Date,
        default: Date.now
      },
      status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
      }
    }]
  },
  partnershipLevel: {
    type: String,
    enum: ['basic', 'premium', 'enterprise'],
    default: 'basic'
  },
  commissionRate: {
    type: Number,
    default: 5,
    min: 0,
    max: 50
  },
  paymentMethods: [{
    type: String,
    enum: ['cash', 'card', 'upi', 'insurance', 'emi'],
    required: true
  }],
  emergencyContacts: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    designation: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      trim: true
    }
  }],
  aiIntegration: {
    isEnabled: {
      type: Boolean,
      default: false
    },
    apiKey: {
      type: String,
      trim: true,
      select: false
    },
    supportedFeatures: [{
      type: String,
      enum: ['appointment_booking', 'patient_triage', 'diagnosis_support', 'treatment_recommendations']
    }],
    lastSync: {
      type: Date
    }
  },
  statistics: {
    totalAppointments: {
      type: Number,
      default: 0
    },
    completedAppointments: {
      type: Number,
      default: 0
    },
    cancelledAppointments: {
      type: Number,
      default: 0
    },
    averageWaitTime: {
      type: Number,
      default: 0 // in minutes
    },
    patientSatisfaction: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  socialMedia: {
    facebook: {
      type: String,
      trim: true
    },
    twitter: {
      type: String,
      trim: true
    },
    instagram: {
      type: String,
      trim: true
    },
    linkedin: {
      type: String,
      trim: true
    }
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  lastLogin: {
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
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.aiIntegration.apiKey;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Indexes for better performance
hospitalSchema.index({ 'address.coordinates': '2dsphere' }); // For location-based queries
hospitalSchema.index({ name: 'text', 'doctors.name': 'text', 'services.name': 'text' });
hospitalSchema.index({ type: 1, category: 1 });
hospitalSchema.index({ accountStatus: 1, isActive: 1 });
hospitalSchema.index({ 'doctors.specialization': 1 });
hospitalSchema.index({ 'services.category': 1 });
hospitalSchema.index({ partnershipLevel: 1 });

// Virtual fields
hospitalSchema.virtual('occupancyRate').get(function() {
  if (this.bedCapacity.total > 0) {
    return (((this.bedCapacity.total - this.bedCapacity.available) / this.bedCapacity.total) * 100).toFixed(2);
  }
  return 0;
});

hospitalSchema.virtual('totalDoctors').get(function() {
  return this.doctors.filter(doctor => doctor.isActive).length;
});

hospitalSchema.virtual('averageConsultationFee').get(function() {
  const activeDoctors = this.doctors.filter(doctor => doctor.isActive);
  if (activeDoctors.length > 0) {
    const total = activeDoctors.reduce((sum, doctor) => sum + doctor.consultationFee, 0);
    return (total / activeDoctors.length).toFixed(2);
  }
  return 0;
});

hospitalSchema.virtual('isCurrentlyOpen').get(function() {
  if (this.is24x7) return true;
  
  const now = new Date();
  const currentDay = now.toLocaleLowerCase().substring(0, 3) + now.toLocaleLowerCase().substring(3);
  const currentTime = now.toTimeString().substring(0, 5);
  
  const todayHours = this.operatingHours.find(oh => oh.day === currentDay);
  if (!todayHours || !todayHours.isOpen) return false;
  
  return currentTime >= todayHours.openTime && currentTime <= todayHours.closeTime;
});

// Pre-save middleware
hospitalSchema.pre('save', async function(next) {
  // Hash password if modified
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
    this.lastPasswordChange = new Date();
  }
  
  // Update timestamps
  this.updatedAt = new Date();
  
  // Ensure available beds don't exceed total capacity
  if (this.bedCapacity.available > this.bedCapacity.total) {
    this.bedCapacity.available = this.bedCapacity.total;
  }
  
  // Auto-generate hospital ID if not provided
  if (!this.hospitalId) {
    const prefix = this.type.toUpperCase().substring(0, 3);
    const timestamp = Date.now().toString().slice(-6);
    this.hospitalId = `${prefix}${timestamp}`;
  }
  
  next();
});

// Static methods
hospitalSchema.statics.findNearby = function(longitude, latitude, maxDistance = 10000) {
  return this.find({
    'address.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: maxDistance
      }
    },
    isActive: true,
    accountStatus: 'active'
  });
};

hospitalSchema.statics.findBySpecialization = function(specialization) {
  return this.find({
    'doctors.specialization': specialization,
    'doctors.isActive': true,
    isActive: true,
    accountStatus: 'active'
  });
};

hospitalSchema.statics.findByService = function(serviceCategory) {
  return this.find({
    'services.category': serviceCategory,
    'services.isAvailable': true,
    isActive: true,
    accountStatus: 'active'
  });
};

hospitalSchema.statics.searchHospitals = function(searchTerm) {
  return this.find(
    { $text: { $search: searchTerm } },
    { score: { $meta: 'textScore' } }
  ).sort({ score: { $meta: 'textScore' } });
};

// Instance methods
hospitalSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

hospitalSchema.methods.addDoctor = function(doctorData) {
  this.doctors.push(doctorData);
  return this.save();
};

hospitalSchema.methods.removeDoctor = function(doctorId) {
  this.doctors = this.doctors.filter(doctor => doctor.doctorId !== doctorId);
  return this.save();
};

hospitalSchema.methods.updateBedAvailability = function(availableBeds) {
  if (availableBeds <= this.bedCapacity.total) {
    this.bedCapacity.available = availableBeds;
    return this.save();
  }
  throw new Error('Available beds cannot exceed total capacity');
};

hospitalSchema.methods.addService = function(serviceData) {
  this.services.push(serviceData);
  return this.save();
};

hospitalSchema.methods.updateRating = function(newRating) {
  const currentTotal = this.rating.overall * this.rating.totalReviews;
  this.rating.totalReviews += 1;
  this.rating.overall = ((currentTotal + newRating) / this.rating.totalReviews).toFixed(2);
  return this.save();
};

hospitalSchema.methods.getDoctorsBySpecialization = function(specialization) {
  return this.doctors.filter(doctor => 
    doctor.isActive && 
    doctor.specialization.includes(specialization)
  );
};

hospitalSchema.methods.getAvailableDoctors = function(day, time) {
  return this.doctors.filter(doctor => {
    if (!doctor.isActive) return false;
    
    const dayAvailability = doctor.availability.find(avail => avail.day === day);
    if (!dayAvailability) return false;
    
    return dayAvailability.slots.some(slot => 
      time >= slot.startTime && time <= slot.endTime
    );
  });
};

hospitalSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save();
};

// Export the model
module.exports = mongoose.model('Hospital', hospitalSchema);
