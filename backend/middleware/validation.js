const Joi = require('joi');
const validator = require('validator');
const { body, param, query, validationResult } = require('express-validator');

// Custom validation schemas using Joi
const ValidationSchemas = {
  // User Registration Schema
  userRegistration: Joi.object({
    personalInfo: Joi.object({
      firstName: Joi.string()
        .trim()
        .min(1)
        .max(50)
        .pattern(/^[a-zA-Z\s'-]+$/)
        .required()
        .messages({
          'string.pattern.base': 'First name can only contain letters, spaces, hyphens, and apostrophes',
          'string.min': 'First name must be at least 1 character long',
          'string.max': 'First name cannot exceed 50 characters'
        }),
      
      lastName: Joi.string()
        .trim()
        .min(1)
        .max(50)
        .pattern(/^[a-zA-Z\s'-]+$/)
        .required()
        .messages({
          'string.pattern.base': 'Last name can only contain letters, spaces, hyphens, and apostrophes'
        }),
      
      middleName: Joi.string()
        .trim()
        .max(50)
        .pattern(/^[a-zA-Z\s'-]*$/)
        .allow(''),
      
      dateOfBirth: Joi.date()
        .max('now')
        .required()
        .messages({
          'date.max': 'Date of birth cannot be in the future'
        }),
      
      gender: Joi.string()
        .valid('male', 'female', 'other', 'prefer_not_to_say')
        .required(),
      
      maritalStatus: Joi.string()
        .valid('single', 'married', 'divorced', 'widowed', 'separated', 'domestic_partnership')
        .default('single'),
      
      ssn: Joi.string()
        .pattern(/^\d{3}-?\d{2}-?\d{4}$/)
        .messages({
          'string.pattern.base': 'SSN must be in format XXX-XX-XXXX or XXXXXXXXX'
        }),
      
      ethnicity: Joi.string()
        .valid(
          'white', 'black_african_american', 'asian', 'hispanic_latino',
          'native_american', 'pacific_islander', 'mixed', 'other', 'prefer_not_to_say'
        ),
      
      preferredLanguage: Joi.string()
        .valid('en', 'es', 'fr', 'de', 'it', 'pt', 'hi', 'zh', 'ja', 'ar')
        .default('en')
    }).required(),
    
    contactInfo: Joi.object({
      email: Joi.string()
        .email({ tlds: { allow: false } })
        .lowercase()
        .trim()
        .required()
        .messages({
          'string.email': 'Please provide a valid email address'
        }),
      
      phone: Joi.object({
        primary: Joi.string()
          .pattern(/^\+?[\d\s\-\(\)]{10,15}$/)
          .required()
          .messages({
            'string.pattern.base': 'Please provide a valid phone number'
          }),
        
        secondary: Joi.string()
          .pattern(/^\+?[\d\s\-\(\)]{10,15}$/)
          .allow('')
      }).required(),
      
      addresses: Joi.array().items(
        Joi.object({
          type: Joi.string().valid('home', 'work', 'temporary', 'mailing').default('home'),
          street: Joi.string().trim().max(200).required(),
          apartment: Joi.string().trim().max(50).allow(''),
          city: Joi.string().trim().max(100).required(),
          state: Joi.string().trim().max(100).required(),
          zipCode: Joi.string().trim().max(20).required(),
          country: Joi.string().trim().max(100).default('United States'),
          isPrimary: Joi.boolean().default(false)
        })
      ).min(1).required()
    }).required(),
    
    authentication: Joi.object({
      password: Joi.string()
        .min(8)
        .max(128)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .required()
        .messages({
          'string.min': 'Password must be at least 8 characters long',
          'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)'
        }),
      
      confirmPassword: Joi.string()
        .valid(Joi.ref('password'))
        .required()
        .messages({
          'any.only': 'Passwords do not match'
        })
    }).required(),
    
    privacy: Joi.object({
      consent: Joi.object({
        termsOfService: Joi.object({
          accepted: Joi.boolean().valid(true).required(),
          version: Joi.string().required()
        }).required(),
        
        privacyPolicy: Joi.object({
          accepted: Joi.boolean().valid(true).required(),
          version: Joi.string().required()
        }).required(),
        
        hipaaAuthorization: Joi.object({
          accepted: Joi.boolean().valid(true).required()
        }).required()
      }).required()
    }).required()
  }),

  // User Login Schema
  userLogin: Joi.object({
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .lowercase()
      .trim()
      .required(),
    
    password: Joi.string()
      .min(1)
      .required(),
    
    rememberMe: Joi.boolean().default(false),
    
    twoFactorCode: Joi.string()
      .pattern(/^\d{6}$/)
      .when('requiresTwoFactor', { is: true, then: Joi.required() })
      .messages({
        'string.pattern.base': 'Two-factor authentication code must be 6 digits'
      })
  }),

  // Health Record Schema
  healthRecord: Joi.object({
    recordType: Joi.string()
      .valid('daily_check', 'symptom_report', 'medication_update', 'lifestyle_update', 'emergency', 'consultation_followup')
      .default('daily_check'),
    
    vitalSigns: Joi.object({
      systolic: Joi.number().min(70).max(300).when('recordType', {
        is: Joi.valid('daily_check', 'emergency', 'consultation_followup'),
        then: Joi.required()
      }),
      
      diastolic: Joi.number().min(40).max(200).when('systolic', {
        is: Joi.number().required(),
        then: Joi.number().less(Joi.ref('systolic')).required()
      }),
      
      heartRate: Joi.number().min(30).max(250),
      
      temperature: Joi.number().min(95).max(110),
      
      oxygenSaturation: Joi.number().min(70).max(100),
      
      weight: Joi.number().min(1).max(1000),
      
      height: Joi.number().min(30).max(300)
    }),
    
    symptoms: Joi.array().items(
      Joi.object({
        name: Joi.string().trim().required(),
        severity: Joi.string().valid('mild', 'moderate', 'severe', 'critical').default('mild'),
        duration: Joi.string().trim().required(),
        description: Joi.string().max(500).allow(''),
        location: Joi.string().trim().allow(''),
        onset: Joi.date().default('now')
      })
    ),
    
    notes: Joi.string().max(1000).allow('')
  }),

  // Medical History Schema
  medicalHistory: Joi.object({
    condition: Joi.string().trim().required(),
    icd10Code: Joi.string().pattern(/^[A-Z][0-9]{2}(\.[0-9X]{1,3})?$/).uppercase(),
    diagnosedDate: Joi.date().max('now').required(),
    status: Joi.string().valid('active', 'resolved', 'chronic', 'in_remission', 'recurrent').default('active'),
    severity: Joi.string().valid('mild', 'moderate', 'severe', 'critical').default('moderate'),
    notes: Joi.string().max(1000).allow('')
  }),

  // Allergy Schema
  allergy: Joi.object({
    allergen: Joi.string().trim().required(),
    allergenType: Joi.string().valid('medication', 'food', 'environmental', 'latex', 'contrast', 'other').required(),
    severity: Joi.string().valid('mild', 'moderate', 'severe', 'life_threatening').required(),
    reactions: Joi.array().items(
      Joi.object({
        reaction: Joi.string().trim().required(),
        bodySystem: Joi.string().valid('skin', 'respiratory', 'cardiovascular', 'gastrointestinal', 'neurological', 'systemic')
      })
    ).min(1).required(),
    status: Joi.string().valid('active', 'resolved', 'suspected', 'confirmed').default('active')
  }),

  // Appointment Schema
  appointment: Joi.object({
    patientId: Joi.string().required(),
    hospitalId: Joi.string().required(),
    doctorId: Joi.string().required(),
    appointmentType: Joi.string().valid('consultation', 'followup', 'emergency', 'procedure', 'screening').required(),
    specialty: Joi.string().valid(
      'cardiology', 'neurology', 'orthopedics', 'pediatrics', 'gynecology',
      'dermatology', 'psychiatry', 'oncology', 'endocrinology', 'gastroenterology'
    ).required(),
    scheduledDateTime: Joi.date().greater('now').required(),
    duration: Joi.number().min(15).max(480).default(30),
    priority: Joi.string().valid('routine', 'urgent', 'emergency').default('routine'),
    reason: Joi.string().trim().max(500).required(),
    notes: Joi.string().max(1000).allow('')
  }),

  // Hospital Registration Schema
  hospitalRegistration: Joi.object({
    name: Joi.string().trim().max(200).required(),
    type: Joi.string().valid(
      'general_hospital', 'specialty_hospital', 'teaching_hospital',
      'research_hospital', 'rehabilitation_hospital', 'psychiatric_hospital',
      'childrens_hospital', 'maternity_hospital', 'cancer_center',
      'trauma_center', 'clinic', 'medical_center'
    ).required(),
    category: Joi.string().valid('government', 'private', 'trust', 'corporate').required(),
    
    address: Joi.object({
      street: Joi.string().trim().max(200).required(),
      city: Joi.string().trim().max(100).required(),
      state: Joi.string().trim().max(100).required(),
      country: Joi.string().trim().max(100).required(),
      zipCode: Joi.string().trim().max(20).required(),
      coordinates: Joi.object({
        latitude: Joi.number().min(-90).max(90).required(),
        longitude: Joi.number().min(-180).max(180).required()
      }).required()
    }).required(),
    
    contactInfo: Joi.object({
      primaryPhone: Joi.string().pattern(/^\+?[\d\s\-\(\)]{10,15}$/).required(),
      email: Joi.string().email().lowercase().trim().required(),
      website: Joi.string().uri().allow('')
    }).required(),
    
    bedCapacity: Joi.object({
      total: Joi.number().min(1).required(),
      available: Joi.number().min(0).max(Joi.ref('total')).required()
    }).required(),
    
    password: Joi.string().min(8).required()
  }),

  // Treatment Schema
  treatment: Joi.object({
    name: Joi.string().trim().max(200).required(),
    type: Joi.string().valid(
      'pharmacological', 'surgical', 'procedural', 'lifestyle', 'combination',
      'supportive', 'palliative', 'preventive', 'rehabilitative', 'alternative'
    ).required(),
    category: Joi.string().valid(
      'acute_care', 'chronic_management', 'preventive_care', 'emergency_care',
      'rehabilitation', 'palliative_care', 'diagnostic', 'therapeutic'
    ).required(),
    description: Joi.string().trim().max(2000).required(),
    conditions: Joi.array().items(
      Joi.object({
        condition: Joi.string().trim().required(),
        icd10Code: Joi.string().pattern(/^[A-Z][0-9]{2}(\.[0-9X]{1,3})?$/).uppercase(),
        severity: Joi.string().valid('mild', 'moderate', 'severe', 'critical', 'any').default('any')
      })
    ).min(1).required()
  }),

  // AI Consultation Schema
  aiConsultation: Joi.object({
    symptoms: Joi.array().items(Joi.string().trim()).min(1).required(),
    duration: Joi.string().trim(),
    severity: Joi.string().valid('mild', 'moderate', 'severe', 'critical'),
    additionalInfo: Joi.string().max(1000).allow(''),
    requestType: Joi.string().valid('symptoms_only', 'comprehensive', 'followup', 'emergency_assessment').default('symptoms_only'),
    urgency: Joi.string().valid('routine', 'urgent', 'emergency').default('routine')
  }),

  // Questionnaire Response Schema
  questionnaireResponse: Joi.object({
    questionnaireId: Joi.string().required(),
    responses: Joi.array().items(
      Joi.object({
        questionId: Joi.string().required(),
        answer: Joi.alternatives().try(
          Joi.string(),
          Joi.number(),
          Joi.boolean(),
          Joi.array(),
          Joi.object()
        ).required(),
        confidence: Joi.number().min(0).max(100).default(100)
      })
    ).min(1).required(),
    completionTime: Joi.number().min(1).required(),
    isCompleted: Joi.boolean().default(true)
  })
};

// Express-validator based validations
const ExpressValidations = {
  // User ID validation
  validateUserId: [
    param('userId')
      .isMongoId()
      .withMessage('Invalid user ID format'),
  ],

  // Email validation
  validateEmail: [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),
  ],

  // Password validation
  validatePassword: [
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be between 8 and 128 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .withMessage('Password must contain uppercase, lowercase, number, and special character'),
  ],

  // Phone validation
  validatePhone: [
    body('phone')
      .isMobilePhone('any', { strictMode: false })
      .withMessage('Please provide a valid phone number'),
  ],

  // Date validation
  validateDateOfBirth: [
    body('dateOfBirth')
      .isISO8601()
      .toDate()
      .custom((value) => {
        if (value > new Date()) {
          throw new Error('Date of birth cannot be in the future');
        }
        if (value < new Date('1900-01-01')) {
          throw new Error('Date of birth cannot be before 1900');
        }
        return true;
      }),
  ],

  // Vital signs validation
  validateVitalSigns: [
    body('vitalSigns.systolic')
      .optional()
      .isInt({ min: 70, max: 300 })
      .withMessage('Systolic pressure must be between 70 and 300'),
    
    body('vitalSigns.diastolic')
      .optional()
      .isInt({ min: 40, max: 200 })
      .withMessage('Diastolic pressure must be between 40 and 200')
      .custom((value, { req }) => {
        if (req.body.vitalSigns?.systolic && value >= req.body.vitalSigns.systolic) {
          throw new Error('Diastolic pressure must be lower than systolic pressure');
        }
        return true;
      }),
    
    body('vitalSigns.heartRate')
      .optional()
      .isInt({ min: 30, max: 250 })
      .withMessage('Heart rate must be between 30 and 250 bpm'),
  ],

  // Appointment validation
  validateAppointment: [
    body('scheduledDateTime')
      .isISO8601()
      .toDate()
      .custom((value) => {
        const now = new Date();
        const minDate = new Date(now.getTime() + 30 * 60000); // 30 minutes from now
        if (value < minDate) {
          throw new Error('Appointment must be scheduled at least 30 minutes in advance');
        }
        return true;
      }),
    
    body('duration')
      .isInt({ min: 15, max: 480 })
      .withMessage('Appointment duration must be between 15 and 480 minutes'),
  ]
};

// Custom validation functions
const CustomValidations = {
  /**
   * Validate medical record number format
   */
  validateMedicalRecordNumber: (value) => {
    const pattern = /^[A-Z]{2,4}\d{6,12}$/;
    return pattern.test(value);
  },

  /**
   * Validate ICD-10 code format
   */
  validateICD10Code: (value) => {
    const pattern = /^[A-Z][0-9]{2}(\.[0-9X]{1,3})?$/;
    return pattern.test(value);
  },

  /**
   * Validate SSN format
   */
  validateSSN: (value) => {
    const pattern = /^\d{3}-?\d{2}-?\d{4}$/;
    return pattern.test(value);
  },

  /**
   * Validate blood pressure readings
   */
  validateBloodPressure: (systolic, diastolic) => {
    if (typeof systolic !== 'number' || typeof diastolic !== 'number') {
      return { isValid: false, message: 'Blood pressure values must be numbers' };
    }
    
    if (systolic < 70 || systolic > 300) {
      return { isValid: false, message: 'Systolic pressure must be between 70 and 300' };
    }
    
    if (diastolic < 40 || diastolic > 200) {
      return { isValid: false, message: 'Diastolic pressure must be between 40 and 200' };
    }
    
    if (diastolic >= systolic) {
      return { isValid: false, message: 'Diastolic pressure must be lower than systolic pressure' };
    }
    
    return { isValid: true };
  },

  /**
   * Validate age appropriateness for medical data
   */
  validateAgeAppropriate: (dateOfBirth, medicalData) => {
    const age = new Date().getFullYear() - new Date(dateOfBirth).getFullYear();
    const errors = [];

    // Pediatric-specific validations
    if (age < 18) {
      if (medicalData.pregnancyHistory) {
        errors.push('Pregnancy history not appropriate for pediatric patients');
      }
      if (medicalData.occupation) {
        errors.push('Occupation information not typically required for pediatric patients');
      }
    }

    // Adult-specific validations
    if (age >= 18) {
      if (medicalData.parentalConsent && !medicalData.legalGuardian) {
        errors.push('Adult patients do not require parental consent unless legally incapacitated');
      }
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  },

  /**
   * Validate medication dosage format
   */
  validateMedicationDosage: (dosage, unit) => {
    const dosagePattern = /^\d+(\.\d+)?$/;
    const validUnits = ['mg', 'g', 'ml', 'l', 'units', 'mcg', 'iu', 'mmol'];
    
    if (!dosagePattern.test(dosage)) {
      return { isValid: false, message: 'Dosage must be a valid number' };
    }
    
    if (!validUnits.includes(unit.toLowerCase())) {
      return { isValid: false, message: 'Invalid dosage unit' };
    }
    
    return { isValid: true };
  },

  /**
   * Validate emergency contact information completeness
   */
  validateEmergencyContact: (contact) => {
    const required = ['name', 'relationship', 'phone'];
    const missing = required.filter(field => !contact[field] || contact[field].trim() === '');
    
    if (missing.length > 0) {
      return {
        isValid: false,
        message: `Missing required emergency contact fields: ${missing.join(', ')}`
      };
    }
    
    // Validate phone number format
    const phonePattern = /^\+?[\d\s\-\(\)]{10,15}$/;
    if (!phonePattern.test(contact.phone.primary)) {
      return {
        isValid: false,
        message: 'Invalid emergency contact phone number format'
      };
    }
    
    return { isValid: true };
  },

  /**
   * Validate insurance information
   */
  validateInsurance: (insurance) => {
    const required = ['provider', 'policyNumber', 'memberId', 'effectiveDate'];
    const missing = required.filter(field => !insurance[field]);
    
    if (missing.length > 0) {
      return {
        isValid: false,
        message: `Missing required insurance fields: ${missing.join(', ')}`
      };
    }
    
    // Validate effective date
    const effectiveDate = new Date(insurance.effectiveDate);
    if (effectiveDate > new Date()) {
      return {
        isValid: false,
        message: 'Insurance effective date cannot be in the future'
      };
    }
    
    // Validate expiration date if provided
    if (insurance.expirationDate) {
      const expirationDate = new Date(insurance.expirationDate);
      if (expirationDate < effectiveDate) {
        return {
          isValid: false,
          message: 'Insurance expiration date cannot be before effective date'
        };
      }
    }
    
    return { isValid: true };
  }
};

// Sanitization functions
const Sanitizers = {
  /**
   * Sanitize user input to prevent XSS
   */
  sanitizeInput: (input) => {
    if (typeof input !== 'string') return input;
    
    return validator.escape(input.trim());
  },

  /**
   * Sanitize medical text fields
   */
  sanitizeMedicalText: (text) => {
    if (typeof text !== 'string') return text;
    
    // Remove potentially harmful content while preserving medical terminology
    return text
      .trim()
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
      .replace(/javascript:/gi, '') // Remove javascript protocols
      .replace(/on\w+="[^"]*"/gi, '') // Remove event handlers
      .replace(/style="[^"]*"/gi, ''); // Remove style attributes
  },

  /**
   * Sanitize phone numbers
   */
  sanitizePhoneNumber: (phone) => {
    if (typeof phone !== 'string') return phone;
    
    // Remove all non-digit characters except +, spaces, hyphens, and parentheses
    return phone.replace(/[^\d\+\s\-\(\)]/g, '').trim();
  },

  /**
   * Sanitize email addresses
   */
  sanitizeEmail: (email) => {
    if (typeof email !== 'string') return email;
    
    return validator.normalizeEmail(email.toLowerCase().trim()) || email;
  },

  /**
   * Sanitize numeric inputs
   */
  sanitizeNumber: (value, min = null, max = null) => {
    const num = parseFloat(value);
    
    if (isNaN(num)) return null;
    
    if (min !== null && num < min) return min;
    if (max !== null && num > max) return max;
    
    return num;
  }
};

// Validation middleware factory
const createValidationMiddleware = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      const validationErrors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors,
        timestamp: new Date().toISOString()
      });
    }

    // Replace request body with validated and sanitized data
    req.body = value;
    next();
  };
};

// Express-validator error handling middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const validationErrors = errors.array().map(error => ({
      field: error.param,
      message: error.msg,
      value: error.value,
      location: error.location
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: validationErrors,
      timestamp: new Date().toISOString()
    });
  }
  
  next();
};

// Healthcare-specific validation middleware
const healthcareValidationMiddleware = {
  /**
   * Validate patient medical data
   */
  validatePatientData: (req, res, next) => {
    const { dateOfBirth } = req.body.personalInfo || {};
    const medicalData = req.body.medicalInfo || {};
    
    if (dateOfBirth) {
      const ageValidation = CustomValidations.validateAgeAppropriate(dateOfBirth, medicalData);
      if (!ageValidation.isValid) {
        return res.status(400).json({
          success: false,
          message: 'Age-inappropriate medical data',
          errors: ageValidation.errors,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    next();
  },

  /**
   * Validate emergency contact completeness
   */
  validateEmergencyContacts: (req, res, next) => {
    const { emergencyContacts } = req.body;
    
    if (!emergencyContacts || !Array.isArray(emergencyContacts) || emergencyContacts.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one emergency contact is required',
        timestamp: new Date().toISOString()
      });
    }
    
    // Validate each emergency contact
    for (let i = 0; i < emergencyContacts.length; i++) {
      const contactValidation = CustomValidations.validateEmergencyContact(emergencyContacts[i]);
      if (!contactValidation.isValid) {
        return res.status(400).json({
          success: false,
          message: `Emergency contact ${i + 1}: ${contactValidation.message}`,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    next();
  },

  /**
   * Validate vital signs consistency
   */
  validateVitalSigns: (req, res, next) => {
    const { vitalSigns } = req.body;
    
    if (!vitalSigns) {
      return next();
    }
    
    // Validate blood pressure if both values are provided
    if (vitalSigns.systolic && vitalSigns.diastolic) {
      const bpValidation = CustomValidations.validateBloodPressure(
        vitalSigns.systolic,
        vitalSigns.diastolic
      );
      
      if (!bpValidation.isValid) {
        return res.status(400).json({
          success: false,
          message: bpValidation.message,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    next();
  },

  /**
   * Validate medical history entries
   */
  validateMedicalHistory: (req, res, next) => {
    const { medicalHistory } = req.body;
    
    if (!medicalHistory || !Array.isArray(medicalHistory)) {
      return next();
    }
    
    // Validate ICD-10 codes if provided
    for (let i = 0; i < medicalHistory.length; i++) {
      const entry = medicalHistory[i];
      
      if (entry.icd10Code && !CustomValidations.validateICD10Code(entry.icd10Code)) {
        return res.status(400).json({
          success: false,
          message: `Invalid ICD-10 code format in medical history entry ${i + 1}`,
          timestamp: new Date().toISOString()
        });
      }
      
      // Validate diagnosis date
      if (entry.diagnosedDate && new Date(entry.diagnosedDate) > new Date()) {
        return res.status(400).json({
          success: false,
          message: `Diagnosis date cannot be in the future for medical history entry ${i + 1}`,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    next();
  }
};

// Rate limiting validation
const rateLimitValidation = {
  /**
   * Check if user has exceeded API rate limits
   */
  checkRateLimit: (req, res, next) => {
    const userId = req.user?.id;
    const userTier = req.user?.subscriptions?.planType || 'free';
    const endpoint = req.route?.path;
    
    // This would typically integrate with Redis or similar for rate limiting
    // For now, we'll pass through
    next();
  }
};

// Input sanitization middleware
const sanitizeInputs = (req, res, next) => {
  // Recursively sanitize all string inputs
  const sanitizeObject = (obj) => {
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        if (typeof obj[key] === 'string') {
          obj[key] = Sanitizers.sanitizeInput(obj[key]);
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
          sanitizeObject(obj[key]);
        }
      }
    }
  };
  
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  
  next();
};

module.exports = {
  ValidationSchemas,
  ExpressValidations,
  CustomValidations,
  Sanitizers,
  createValidationMiddleware,
  handleValidationErrors,
  healthcareValidationMiddleware,
  rateLimitValidation,
  sanitizeInputs
};
