// backend/utils/validators.js

const { body, param, query, validationResult } = require('express-validator');
const { 
  USER_ROLES, 
  GENDER_OPTIONS, 
  MEDICAL_SPECIALIZATIONS,
  APPOINTMENT_STATUS,
  CONSULTATION_TYPES,
  URGENCY_LEVELS,
  NOTIFICATION_TYPES,
  PAYMENT_METHODS,
  VITAL_SIGNS,
  CONDITION_SEVERITY,
  MEDICATION_TYPES,
  DOSAGE_FREQUENCY
} = require('./constants');
const { isValidEmail, isValidPhone, isValidIndianMobile } = require('./helpers');

/**
 * =================
 * VALIDATION MIDDLEWARE
 * =================
 */

/**
 * Handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array().map(error => ({
        field: error.param,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

/**
 * =================
 * USER VALIDATION RULES
 * =================
 */

/**
 * User registration validation
 */
const validateUserRegistration = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s.'-]+$/)
    .withMessage('Name can only contain letters, spaces, dots, apostrophes, and hyphens'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .isLength({ max: 255 })
    .withMessage('Email must not exceed 255 characters'),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),

  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .custom((value) => {
      if (!isValidPhone(value) && !isValidIndianMobile(value)) {
        throw new Error('Please provide a valid phone number');
      }
      return true;
    }),

  body('dateOfBirth')
    .notEmpty()
    .withMessage('Date of birth is required')
    .isISO8601()
    .withMessage('Please provide a valid date format (YYYY-MM-DD)')
    .custom((value) => {
      const birthDate = new Date(value);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      
      if (birthDate >= today) {
        throw new Error('Date of birth cannot be in the future');
      }
      
      if (age > 150) {
        throw new Error('Please provide a valid date of birth');
      }
      
      return true;
    }),

  body('gender')
    .notEmpty()
    .withMessage('Gender is required')
    .isIn(Object.values(GENDER_OPTIONS))
    .withMessage('Please select a valid gender option'),

  body('address.city')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be between 2 and 50 characters'),

  body('address.state')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('State must be between 2 and 50 characters'),

  body('address.zipCode')
    .optional()
    .trim()
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Please provide a valid 6-digit PIN code'),

  body('emergencyContact.name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Emergency contact name must be between 2 and 50 characters'),

  body('emergencyContact.phone')
    .optional()
    .trim()
    .custom((value) => {
      if (value && !isValidPhone(value) && !isValidIndianMobile(value)) {
        throw new Error('Please provide a valid emergency contact phone number');
      }
      return true;
    }),

  body('height')
    .optional()
    .isFloat({ min: 50, max: 300 })
    .withMessage('Height must be between 50 and 300 cm'),

  body('weight')
    .optional()
    .isFloat({ min: 1, max: 500 })
    .withMessage('Weight must be between 1 and 500 kg'),

  handleValidationErrors
];

/**
 * User login validation
 */
const validateUserLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  body('rememberMe')
    .optional()
    .isBoolean()
    .withMessage('Remember me must be a boolean value'),

  handleValidationErrors
];

/**
 * Password change validation
 */
const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),

  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),

  body('confirmPassword')
    .notEmpty()
    .withMessage('Confirm password is required')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    }),

  handleValidationErrors
];

/**
 * Profile update validation
 */
const validateProfileUpdate = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s.'-]+$/)
    .withMessage('Name can only contain letters, spaces, dots, apostrophes, and hyphens'),

  body('phone')
    .optional()
    .trim()
    .custom((value) => {
      if (value && !isValidPhone(value) && !isValidIndianMobile(value)) {
        throw new Error('Please provide a valid phone number');
      }
      return true;
    }),

  body('gender')
    .optional()
    .isIn(Object.values(GENDER_OPTIONS))
    .withMessage('Please select a valid gender option'),

  body('address.street')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Street address must not exceed 200 characters'),

  body('address.city')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be between 2 and 50 characters'),

  body('address.state')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('State must be between 2 and 50 characters'),

  body('address.zipCode')
    .optional()
    .trim()
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Please provide a valid 6-digit PIN code'),

  body('height')
    .optional()
    .isFloat({ min: 50, max: 300 })
    .withMessage('Height must be between 50 and 300 cm'),

  body('weight')
    .optional()
    .isFloat({ min: 1, max: 500 })
    .withMessage('Weight must be between 1 and 500 kg'),

  body('allergies')
    .optional()
    .isArray()
    .withMessage('Allergies must be an array'),

  body('allergies.*')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Each allergy must be between 2 and 100 characters'),

  body('medicalHistory')
    .optional()
    .isArray()
    .withMessage('Medical history must be an array'),

  body('medicalHistory.*')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Each medical history item must be between 2 and 200 characters'),

  handleValidationErrors
];

/**
 * =================
 * HOSPITAL VALIDATION RULES
 * =================
 */

/**
 * Hospital registration validation
 */
const validateHospitalRegistration = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Hospital name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Hospital name must be between 2 and 100 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters'),

  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .custom((value) => {
      if (!isValidPhone(value)) {
        throw new Error('Please provide a valid phone number');
      }
      return true;
    }),

  body('address.street')
    .trim()
    .notEmpty()
    .withMessage('Street address is required')
    .isLength({ min: 5, max: 200 })
    .withMessage('Street address must be between 5 and 200 characters'),

  body('address.city')
    .trim()
    .notEmpty()
    .withMessage('City is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be between 2 and 50 characters'),

  body('address.state')
    .trim()
    .notEmpty()
    .withMessage('State is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('State must be between 2 and 50 characters'),

  body('address.zipCode')
    .trim()
    .notEmpty()
    .withMessage('ZIP code is required')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Please provide a valid 6-digit PIN code'),

  body('location.latitude')
    .notEmpty()
    .withMessage('Latitude is required')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),

  body('location.longitude')
    .notEmpty()
    .withMessage('Longitude is required')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180'),

  body('licenseNumber')
    .trim()
    .notEmpty()
    .withMessage('License number is required')
    .isLength({ min: 5, max: 50 })
    .withMessage('License number must be between 5 and 50 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),

  body('services')
    .optional()
    .isArray()
    .withMessage('Services must be an array'),

  body('services.*')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Each service must be between 2 and 100 characters'),

  body('facilities')
    .optional()
    .isArray()
    .withMessage('Facilities must be an array'),

  body('emergencyServices')
    .optional()
    .isBoolean()
    .withMessage('Emergency services must be a boolean value'),

  handleValidationErrors
];

/**
 * Doctor addition validation
 */
const validateDoctorAddition = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Doctor name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Doctor name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s.'-]+$/)
    .withMessage('Doctor name can only contain letters, spaces, dots, apostrophes, and hyphens'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .custom((value) => {
      if (!isValidPhone(value) && !isValidIndianMobile(value)) {
        throw new Error('Please provide a valid phone number');
      }
      return true;
    }),

  body('specialization')
    .notEmpty()
    .withMessage('Specialization is required')
    .isIn(Object.values(MEDICAL_SPECIALIZATIONS))
    .withMessage('Please select a valid medical specialization'),

  body('experience')
    .optional()
    .isInt({ min: 0, max: 50 })
    .withMessage('Experience must be between 0 and 50 years'),

  body('consultationFee')
    .optional()
    .isFloat({ min: 0, max: 50000 })
    .withMessage('Consultation fee must be between 0 and 50000'),

  body('qualifications')
    .optional()
    .isArray()
    .withMessage('Qualifications must be an array'),

  body('qualifications.*')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Each qualification must be between 2 and 100 characters'),

  body('languages')
    .optional()
    .isArray()
    .withMessage('Languages must be an array'),

  body('languages.*')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Each language must be between 2 and 50 characters'),

  handleValidationErrors
];

/**
 * =================
 * APPOINTMENT VALIDATION RULES
 * =================
 */

/**
 * Appointment booking validation
 */
const validateAppointmentBooking = [
  body('hospitalId')
    .notEmpty()
    .withMessage('Hospital ID is required')
    .isMongoId()
    .withMessage('Please provide a valid hospital ID'),

  body('doctorId')
    .notEmpty()
    .withMessage('Doctor ID is required')
    .isMongoId()
    .withMessage('Please provide a valid doctor ID'),

  body('appointmentDate')
    .notEmpty()
    .withMessage('Appointment date is required')
    .isISO8601()
    .withMessage('Please provide a valid date format (YYYY-MM-DD)')
    .custom((value) => {
      const appointmentDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (appointmentDate < today) {
        throw new Error('Appointment date cannot be in the past');
      }
      
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 90); // 90 days from now
      
      if (appointmentDate > maxDate) {
        throw new Error('Appointment date cannot be more than 90 days from now');
      }
      
      return true;
    }),

  body('appointmentTime')
    .notEmpty()
    .withMessage('Appointment time is required')
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please provide a valid time format (HH:MM)'),

  body('consultationType')
    .optional()
    .isIn(Object.values(CONSULTATION_TYPES))
    .withMessage('Please select a valid consultation type'),

  body('symptoms')
    .optional()
    .isArray()
    .withMessage('Symptoms must be an array'),

  body('symptoms.*')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Each symptom must be between 2 and 100 characters'),

  body('urgencyLevel')
    .optional()
    .isIn(Object.values(URGENCY_LEVELS))
    .withMessage('Please select a valid urgency level'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters'),

  body('preferredLanguage')
    .optional()
    .isLength({ min: 2, max: 10 })
    .withMessage('Preferred language must be between 2 and 10 characters'),

  handleValidationErrors
];

/**
 * Appointment status update validation
 */
const validateAppointmentStatusUpdate = [
  param('appointmentId')
    .notEmpty()
    .withMessage('Appointment ID is required')
    .isMongoId()
    .withMessage('Please provide a valid appointment ID'),

  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(APPOINTMENT_STATUS))
    .withMessage('Please select a valid appointment status'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters'),

  body('rescheduleDate')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid reschedule date format')
    .custom((value, { req }) => {
      if (req.body.status === 'rescheduled' && !value) {
        throw new Error('Reschedule date is required when status is rescheduled');
      }
      if (value) {
        const rescheduleDate = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (rescheduleDate < today) {
          throw new Error('Reschedule date cannot be in the past');
        }
      }
      return true;
    }),

  body('rescheduleTime')
    .optional()
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please provide a valid reschedule time format (HH:MM)')
    .custom((value, { req }) => {
      if (req.body.status === 'rescheduled' && !value) {
        throw new Error('Reschedule time is required when status is rescheduled');
      }
      return true;
    }),

  handleValidationErrors
];

/**
 * =================
 * HEALTH RECORD VALIDATION RULES
 * =================
 */

/**
 * Health record creation validation
 */
const validateHealthRecord = [
  body('recordDate')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid record date format')
    .custom((value) => {
      if (value) {
        const recordDate = new Date(value);
        const today = new Date();
        
        if (recordDate > today) {
          throw new Error('Record date cannot be in the future');
        }
      }
      return true;
    }),

  body('bloodPressure.systolic')
    .optional()
    .isInt({ min: 50, max: 300 })
    .withMessage('Systolic blood pressure must be between 50 and 300 mmHg'),

  body('bloodPressure.diastolic')
    .optional()
    .isInt({ min: 30, max: 200 })
    .withMessage('Diastolic blood pressure must be between 30 and 200 mmHg')
    .custom((value, { req }) => {
      if (value && req.body.bloodPressure?.systolic && value >= req.body.bloodPressure.systolic) {
        throw new Error('Diastolic pressure must be lower than systolic pressure');
      }
      return true;
    }),

  body('heartRate')
    .optional()
    .isInt({ min: 30, max: 300 })
    .withMessage('Heart rate must be between 30 and 300 bpm'),

  body('weight')
    .optional()
    .isFloat({ min: 0.1, max: 1000 })
    .withMessage('Weight must be between 0.1 and 1000 kg'),

  body('height')
    .optional()
    .isFloat({ min: 10, max: 300 })
    .withMessage('Height must be between 10 and 300 cm'),

  body('temperature')
    .optional()
    .isFloat({ min: 25, max: 50 })
    .withMessage('Temperature must be between 25 and 50 degrees Celsius'),

  body('bloodSugar')
    .optional()
    .isFloat({ min: 10, max: 1000 })
    .withMessage('Blood sugar must be between 10 and 1000 mg/dL'),

  body('oxygenSaturation')
    .optional()
    .isInt({ min: 50, max: 100 })
    .withMessage('Oxygen saturation must be between 50 and 100 percent'),

  body('symptoms')
    .optional()
    .isArray()
    .withMessage('Symptoms must be an array'),

  body('symptoms.*')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Each symptom must be between 2 and 100 characters'),

  body('medications')
    .optional()
    .isArray()
    .withMessage('Medications must be an array'),

  body('medications.*.name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Medication name must be between 2 and 100 characters'),

  body('medications.*.dosage')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Medication dosage must be between 2 and 50 characters'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes must not exceed 1000 characters'),

  body('deviceSource')
    .optional()
    .isIn(['manual', 'device', 'import'])
    .withMessage('Device source must be manual, device, or import'),

  handleValidationErrors
];

/**
 * =================
 * AI ANALYSIS VALIDATION RULES
 * =================
 */

/**
 * AI health analysis validation
 */
const validateAIHealthAnalysis = [
  body('symptoms')
    .notEmpty()
    .withMessage('Symptoms are required for analysis')
    .isArray({ min: 1 })
    .withMessage('At least one symptom must be provided'),

  body('symptoms.*')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Each symptom must be between 2 and 100 characters'),

  body('duration')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Duration must be between 2 and 50 characters'),

  body('severity')
    .optional()
    .isIn(Object.values(CONDITION_SEVERITY))
    .withMessage('Please select a valid severity level'),

  body('concerns')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Concerns must not exceed 500 characters'),

  handleValidationErrors
];

/**
 * =================
 * QUERY PARAMETER VALIDATION
 * =================
 */

/**
 * Pagination validation
 */
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),

  query('sortBy')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Sort field must be between 1 and 50 characters'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  handleValidationErrors
];

/**
 * Search validation
 */
const validateSearch = [
  query('q')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters'),

  query('category')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Category must be between 2 and 50 characters'),

  query('specialization')
    .optional()
    .isIn(Object.values(MEDICAL_SPECIALIZATIONS))
    .withMessage('Please select a valid medical specialization'),

  query('location')
    .optional()
    .matches(/^-?([1-8]?[0-9]\.{1}\d{1,6}$|90\.{1}0{1,6}$),-?((([1-9]?[0-9]|1[0-7][0-9])\.{1}\d{1,6}$)|180\.{1}0{1,6}$)/)
    .withMessage('Location must be in format: latitude,longitude'),

  query('radius')
    .optional()
    .isFloat({ min: 1, max: 200 })
    .withMessage('Radius must be between 1 and 200 km'),

  handleValidationErrors
];

/**
 * Date range validation
 */
const validateDateRange = [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be in valid ISO 8601 format'),

  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be in valid ISO 8601 format')
    .custom((value, { req }) => {
      if (value && req.query.startDate) {
        const startDate = new Date(req.query.startDate);
        const endDate = new Date(value);
        
        if (endDate < startDate) {
          throw new Error('End date must be after start date');
        }
        
        const daysDiff = (endDate - startDate) / (1000 * 60 * 60 * 24);
        if (daysDiff > 365) {
          throw new Error('Date range cannot exceed 365 days');
        }
      }
      return true;
    }),

  handleValidationErrors
];

/**
 * =================
 * PARAM VALIDATION
 * =================
 */

/**
 * MongoDB ID validation
 */
const validateMongoId = (paramName = 'id') => [
  param(paramName)
    .notEmpty()
    .withMessage(`${paramName} is required`)
    .isMongoId()
    .withMessage(`Please provide a valid ${paramName}`),
  
  handleValidationErrors
];

/**
 * =================
 * FILE UPLOAD VALIDATION
 * =================
 */

/**
 * Image upload validation
 */
const validateImageUpload = [
  body('purpose')
    .optional()
    .isIn(['profile', 'medical_report', 'prescription'])
    .withMessage('Please specify a valid upload purpose'),

  // File validation would be handled by multer middleware
  // This is for additional metadata validation

  handleValidationErrors
];

/**
 * =================
 * NOTIFICATION VALIDATION
 * =================
 */

/**
 * Notification preferences validation
 */
const validateNotificationPreferences = [
  body('emailNotifications')
    .optional()
    .isBoolean()
    .withMessage('Email notifications must be a boolean value'),

  body('smsNotifications')
    .optional()
    .isBoolean()
    .withMessage('SMS notifications must be a boolean value'),

  body('pushNotifications')
    .optional()
    .isBoolean()
    .withMessage('Push notifications must be a boolean value'),

  body('appointmentReminders')
    .optional()
    .isBoolean()
    .withMessage('Appointment reminders must be a boolean value'),

  body('healthAlerts')
    .optional()
    .isBoolean()
    .withMessage('Health alerts must be a boolean value'),

  body('marketingEmails')
    .optional()
    .isBoolean()
    .withMessage('Marketing emails must be a boolean value'),

  handleValidationErrors
];

/**
 * =================
 * PAYMENT VALIDATION
 * =================
 */

/**
 * Payment validation
 */
const validatePayment = [
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 1, max: 100000 })
    .withMessage('Amount must be between 1 and 100000'),

  body('paymentMethod')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(Object.values(PAYMENT_METHODS))
    .withMessage('Please select a valid payment method'),

  body('appointmentId')
    .optional()
    .isMongoId()
    .withMessage('Please provide a valid appointment ID'),

  body('currency')
    .optional()
    .isIn(['INR', 'USD'])
    .withMessage('Currency must be INR or USD'),

  handleValidationErrors
];

/**
 * =================
 * FEEDBACK VALIDATION
 * =================
 */

/**
 * Feedback/Review validation
 */
const validateFeedback = [
  body('rating')
    .notEmpty()
    .withMessage('Rating is required')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),

  body('review')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Review must not exceed 1000 characters'),

  body('appointmentId')
    .notEmpty()
    .withMessage('Appointment ID is required')
    .isMongoId()
    .withMessage('Please provide a valid appointment ID'),

  handleValidationErrors
];

/**
 * =================
 * CUSTOM VALIDATORS
 * =================
 */

/**
 * Validate Indian PIN code
 */
const validateIndianPincode = (value) => {
  const pincodeRegex = /^[1-9][0-9]{5}$/;
  return pincodeRegex.test(value);
};

/**
 * Validate medical license number
 */
const validateMedicalLicense = (value) => {
  // This would be more specific based on Indian medical council requirements
  const licenseRegex = /^[A-Z]{2}[0-9]{4}[A-Z]{2}[0-9]{4}$/;
  return licenseRegex.test(value) || value.length >= 5;
};

/**
 * Validate time slot format
 */
const validateTimeSlot = (value) => {
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(value);
};

/**
 * Validate coordinates
 */
const validateCoordinates = (lat, lng) => {
  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);
  
  return (
    !isNaN(latitude) && 
    !isNaN(longitude) && 
    latitude >= -90 && 
    latitude <= 90 && 
    longitude >= -180 && 
    longitude <= 180
  );
};

/**
 * =================
 * EXPORT ALL VALIDATORS
 * =================
 */
module.exports = {
  // Middleware
  handleValidationErrors,
  
  // User validations
  validateUserRegistration,
  validateUserLogin,
  validatePasswordChange,
  validateProfileUpdate,
  
  // Hospital validations
  validateHospitalRegistration,
  validateDoctorAddition,
  
  // Appointment validations
  validateAppointmentBooking,
  validateAppointmentStatusUpdate,
  
  // Health record validations
  validateHealthRecord,
  
  // AI analysis validations
  validateAIHealthAnalysis,
  
  // Query validations
  validatePagination,
  validateSearch,
  validateDateRange,
  
  // Parameter validations
  validateMongoId,
  
  // File upload validations
  validateImageUpload,
  
  // Notification validations
  validateNotificationPreferences,
  
  // Payment validations
  validatePayment,
  
  // Feedback validations
  validateFeedback,
  
  // Custom validators
  validateIndianPincode,
  validateMedicalLicense,
  validateTimeSlot,
  validateCoordinates
};
