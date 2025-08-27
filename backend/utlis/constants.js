// backend/utils/constants.js

/**
 * Application Constants
 * Central configuration for the Healthcare AI Platform
 */

// =================
// API CONFIGURATION
// =================
const API_CONFIG = {
  VERSION: 'v1',
  BASE_PATH: '/api/v1',
  RATE_LIMIT: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 100, // requests per windowMs
    AUTH_MAX_REQUESTS: 5, // login/register attempts per windowMs
    SKIP_SUCCESSFUL_REQUESTS: true
  },
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100
  }
};

// =================
// USER CONSTANTS
// =================
const USER_ROLES = {
  USER: 'user',
  HOSPITAL: 'hospital',
  ADMIN: 'admin',
  DOCTOR: 'doctor'
};

const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
  PENDING_VERIFICATION: 'pending_verification',
  DELETED: 'deleted'
};

const GENDER_OPTIONS = {
  MALE: 'male',
  FEMALE: 'female',
  OTHER: 'other',
  PREFER_NOT_TO_SAY: 'prefer_not_to_say'
};

const AGE_GROUPS = {
  INFANT: 'infant', // 0-2 years
  CHILD: 'child', // 3-12 years
  TEENAGER: 'teenager', // 13-17 years
  ADULT: 'adult', // 18-64 years
  ELDERLY: 'elderly' // 65+ years
};

// =================
// HOSPITAL CONSTANTS
// =================
const HOSPITAL_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
  INACTIVE: 'inactive'
};

const HOSPITAL_TYPES = {
  GOVERNMENT: 'government',
  PRIVATE: 'private',
  NON_PROFIT: 'non_profit',
  SPECIALTY: 'specialty',
  TEACHING: 'teaching'
};

const ACCREDITATION_TYPES = {
  NABH: 'NABH',
  JCI: 'JCI',
  ISO: 'ISO',
  NABL: 'NABL',
  STATE_LICENSE: 'state_license',
  AYUSH: 'AYUSH'
};

// =================
// MEDICAL SPECIALIZATIONS
// =================
const MEDICAL_SPECIALIZATIONS = {
  CARDIOLOGY: 'Cardiology',
  DERMATOLOGY: 'Dermatology',
  ENDOCRINOLOGY: 'Endocrinology',
  GASTROENTEROLOGY: 'Gastroenterology',
  HEMATOLOGY: 'Hematology',
  INTERNAL_MEDICINE: 'Internal Medicine',
  NEPHROLOGY: 'Nephrology',
  NEUROLOGY: 'Neurology',
  ONCOLOGY: 'Oncology',
  ORTHOPEDICS: 'Orthopedics',
  PEDIATRICS: 'Pediatrics',
  PSYCHIATRY: 'Psychiatry',
  PULMONOLOGY: 'Pulmonology',
  RADIOLOGY: 'Radiology',
  RHEUMATOLOGY: 'Rheumatology',
  UROLOGY: 'Urology',
  OBSTETRICS_GYNECOLOGY: 'Obstetrics and Gynecology',
  OPHTHALMOLOGY: 'Ophthalmology',
  ENT: 'ENT (Otorhinolaryngology)',
  ANESTHESIOLOGY: 'Anesthesiology',
  EMERGENCY_MEDICINE: 'Emergency Medicine',
  FAMILY_MEDICINE: 'Family Medicine',
  GENERAL_SURGERY: 'General Surgery',
  PATHOLOGY: 'Pathology',
  PLASTIC_SURGERY: 'Plastic Surgery',
  DENTISTRY: 'Dentistry',
  AYURVEDA: 'Ayurveda',
  HOMEOPATHY: 'Homeopathy',
  PHYSIOTHERAPY: 'Physiotherapy'
};

// =================
// APPOINTMENT CONSTANTS
// =================
const APPOINTMENT_STATUS = {
  SCHEDULED: 'scheduled',
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  RESCHEDULED: 'rescheduled',
  NO_SHOW: 'no_show',
  IN_PROGRESS: 'in_progress'
};

const CONSULTATION_TYPES = {
  IN_PERSON: 'in-person',
  VIDEO_CALL: 'video-call',
  PHONE_CALL: 'phone-call',
  CHAT: 'chat',
  FOLLOW_UP: 'follow-up',
  EMERGENCY: 'emergency'
};

const URGENCY_LEVELS = {
  LOW: 'low',
  NORMAL: 'normal',
  MEDIUM: 'medium',
  HIGH: 'high',
  EMERGENCY: 'emergency',
  CRITICAL: 'critical'
};

const APPOINTMENT_DURATION = {
  SHORT: 15, // minutes
  STANDARD: 30,
  EXTENDED: 45,
  CONSULTATION: 60
};

// =================
// HEALTH RECORD CONSTANTS
// =================
const VITAL_SIGNS = {
  BLOOD_PRESSURE: 'bloodPressure',
  HEART_RATE: 'heartRate',
  TEMPERATURE: 'temperature',
  RESPIRATORY_RATE: 'respiratoryRate',
  OXYGEN_SATURATION: 'oxygenSaturation',
  BLOOD_SUGAR: 'bloodSugar',
  WEIGHT: 'weight',
  HEIGHT: 'height',
  BMI: 'bmi'
};

const VITAL_RANGES = {
  BLOOD_PRESSURE: {
    NORMAL: { systolic: [90, 120], diastolic: [60, 80] },
    ELEVATED: { systolic: [120, 129], diastolic: [60, 80] },
    HIGH_STAGE_1: { systolic: [130, 139], diastolic: [80, 89] },
    HIGH_STAGE_2: { systolic: [140, 180], diastolic: [90, 120] },
    CRISIS: { systolic: [180, 300], diastolic: [120, 200] }
  },
  HEART_RATE: {
    ADULT: { min: 60, max: 100 },
    CHILD: { min: 80, max: 120 },
    ELDERLY: { min: 50, max: 90 }
  },
  TEMPERATURE: {
    NORMAL: { min: 36.1, max: 37.2 },
    FEVER: { min: 37.3, max: 39.0 },
    HIGH_FEVER: { min: 39.1, max: 42.0 }
  },
  BLOOD_SUGAR: {
    NORMAL: { fasting: [70, 100], random: [70, 140] },
    PREDIABETES: { fasting: [100, 125], random: [140, 199] },
    DIABETES: { fasting: [126, 400], random: [200, 600] }
  },
  BMI: {
    UNDERWEIGHT: { min: 0, max: 18.5 },
    NORMAL: { min: 18.5, max: 24.9 },
    OVERWEIGHT: { min: 25, max: 29.9 },
    OBESE: { min: 30, max: 100 }
  }
};

const HEALTH_STATUS = {
  EXCELLENT: 'excellent',
  GOOD: 'good',
  FAIR: 'fair',
  POOR: 'poor',
  CRITICAL: 'critical'
};

// =================
// AI MODEL CONSTANTS
// =================
const AI_RISK_LEVELS = {
  VERY_LOW: 'very_low',
  LOW: 'low',
  MODERATE: 'moderate',
  HIGH: 'high',
  VERY_HIGH: 'very_high',
  CRITICAL: 'critical'
};

const AI_CONFIDENCE_LEVELS = {
  VERY_LOW: 'very_low', // 0-20%
  LOW: 'low', // 21-40%
  MODERATE: 'moderate', // 41-60%
  HIGH: 'high', // 61-80%
  VERY_HIGH: 'very_high' // 81-100%
};

const PREDICTION_TYPES = {
  HEALTH_RISK: 'health_risk',
  CONDITION_PROBABILITY: 'condition_probability',
  TREATMENT_OUTCOME: 'treatment_outcome',
  MEDICATION_ADHERENCE: 'medication_adherence',
  DISEASE_PROGRESSION: 'disease_progression'
};

// =================
// MEDICAL CONDITIONS
// =================
const CONDITION_CATEGORIES = {
  CARDIOVASCULAR: 'Cardiovascular',
  RESPIRATORY: 'Respiratory',
  ENDOCRINE: 'Endocrine',
  GASTROINTESTINAL: 'Gastrointestinal',
  NEUROLOGICAL: 'Neurological',
  MUSCULOSKELETAL: 'Musculoskeletal',
  DERMATOLOGICAL: 'Dermatological',
  MENTAL_HEALTH: 'Mental Health',
  INFECTIOUS: 'Infectious',
  ONCOLOGY: 'Oncology',
  HEMATOLOGY: 'Hematology',
  REPRODUCTIVE: 'Reproductive',
  UROLOGICAL: 'Urological',
  OPHTHALMOLOGY: 'Ophthalmology',
  ENT: 'ENT',
  DENTAL: 'Dental',
  GENERAL: 'General'
};

const CONDITION_SEVERITY = {
  MILD: 'mild',
  MODERATE: 'moderate',
  SEVERE: 'severe',
  CRITICAL: 'critical'
};

const CONDITION_URGENCY = {
  ROUTINE: 'routine',
  URGENT: 'urgent',
  EMERGENCY: 'emergency',
  IMMEDIATE: 'immediate'
};

// =================
// MEDICATION CONSTANTS
// =================
const MEDICATION_TYPES = {
  TABLET: 'tablet',
  CAPSULE: 'capsule',
  SYRUP: 'syrup',
  INJECTION: 'injection',
  TOPICAL: 'topical',
  INHALER: 'inhaler',
  DROPS: 'drops',
  SPRAY: 'spray',
  SUPPOSITORY: 'suppository'
};

const DOSAGE_FREQUENCY = {
  ONCE_DAILY: 'once_daily',
  TWICE_DAILY: 'twice_daily',
  THREE_TIMES_DAILY: 'three_times_daily',
  FOUR_TIMES_DAILY: 'four_times_daily',
  AS_NEEDED: 'as_needed',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly'
};

const DRUG_INTERACTION_SEVERITY = {
  MINOR: 'minor',
  MODERATE: 'moderate',
  MAJOR: 'major',
  CONTRAINDICATED: 'contraindicated'
};

// =================
// NOTIFICATION CONSTANTS
// =================
const NOTIFICATION_TYPES = {
  APPOINTMENT_REMINDER: 'appointment_reminder',
  APPOINTMENT_CONFIRMATION: 'appointment_confirmation',
  APPOINTMENT_CANCELLATION: 'appointment_cancellation',
  HEALTH_ALERT: 'health_alert',
  MEDICATION_REMINDER: 'medication_reminder',
  REPORT_READY: 'report_ready',
  SYSTEM_UPDATE: 'system_update',
  PROMOTIONAL: 'promotional'
};

const NOTIFICATION_CHANNELS = {
  EMAIL: 'email',
  SMS: 'sms',
  PUSH: 'push',
  IN_APP: 'in_app',
  WHATSAPP: 'whatsapp'
};

const NOTIFICATION_PRIORITY = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent'
};

// =================
// PAYMENT CONSTANTS
// =================
const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
  PARTIALLY_REFUNDED: 'partially_refunded'
};

const PAYMENT_METHODS = {
  CREDIT_CARD: 'credit_card',
  DEBIT_CARD: 'debit_card',
  UPI: 'upi',
  NET_BANKING: 'net_banking',
  WALLET: 'wallet',
  CASH: 'cash',
  INSURANCE: 'insurance'
};

const PAYMENT_TYPES = {
  CONSULTATION: 'consultation',
  DIAGNOSTIC: 'diagnostic',
  MEDICATION: 'medication',
  PROCEDURE: 'procedure',
  SUBSCRIPTION: 'subscription'
};

// =================
// FILE UPLOAD CONSTANTS
// =================
const ALLOWED_FILE_TYPES = {
  IMAGES: ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'],
  DOCUMENTS: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  MEDICAL_REPORTS: ['application/pdf', 'image/jpeg', 'image/png', 'application/dicom'],
  AUDIO: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
  VIDEO: ['video/mp4', 'video/webm', 'video/ogg']
};

const FILE_SIZE_LIMITS = {
  PROFILE_IMAGE: 5 * 1024 * 1024, // 5MB
  MEDICAL_REPORT: 10 * 1024 * 1024, // 10MB
  DOCUMENT: 15 * 1024 * 1024, // 15MB
  VIDEO: 100 * 1024 * 1024, // 100MB
  AUDIO: 25 * 1024 * 1024 // 25MB
};

// =================
// DATE & TIME CONSTANTS
// =================
const TIME_FORMATS = {
  DATE_ONLY: 'YYYY-MM-DD',
  TIME_ONLY: 'HH:mm',
  DATE_TIME: 'YYYY-MM-DD HH:mm:ss',
  DISPLAY_DATE: 'DD MMM YYYY',
  DISPLAY_DATE_TIME: 'DD MMM YYYY, HH:mm'
};

const WORKING_DAYS = {
  MONDAY: 'monday',
  TUESDAY: 'tuesday',
  WEDNESDAY: 'wednesday',
  THURSDAY: 'thursday',
  FRIDAY: 'friday',
  SATURDAY: 'saturday',
  SUNDAY: 'sunday'
};

const TIME_ZONES = {
  IST: 'Asia/Kolkata',
  UTC: 'UTC',
  EST: 'America/New_York',
  PST: 'America/Los_Angeles',
  GMT: 'Europe/London'
};

// =================
// VALIDATION CONSTANTS
// =================
const VALIDATION_RULES = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE: /^[+]?[1-9][\d]{7,14}$/,
  PASSWORD: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBERS: true,
    REQUIRE_SPECIAL_CHARS: true
  },
  NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 50,
    PATTERN: /^[a-zA-Z\s.'-]+$/
  },
  AGE: {
    MIN: 0,
    MAX: 150
  },
  CONSULTATION_FEE: {
    MIN: 0,
    MAX: 50000
  }
};

// =================
// ERROR CODES
// =================
const ERROR_CODES = {
  // Authentication Errors
  INVALID_CREDENTIALS: 'AUTH_001',
  TOKEN_EXPIRED: 'AUTH_002',
  TOKEN_INVALID: 'AUTH_003',
  ACCOUNT_SUSPENDED: 'AUTH_004',
  EMAIL_NOT_VERIFIED: 'AUTH_005',
  
  // Validation Errors
  VALIDATION_ERROR: 'VAL_001',
  REQUIRED_FIELD_MISSING: 'VAL_002',
  INVALID_FORMAT: 'VAL_003',
  INVALID_RANGE: 'VAL_004',
  
  // Resource Errors
  RESOURCE_NOT_FOUND: 'RES_001',
  RESOURCE_ALREADY_EXISTS: 'RES_002',
  RESOURCE_CONFLICT: 'RES_003',
  PERMISSION_DENIED: 'RES_004',
  
  // System Errors
  INTERNAL_SERVER_ERROR: 'SYS_001',
  DATABASE_ERROR: 'SYS_002',
  EXTERNAL_SERVICE_ERROR: 'SYS_003',
  RATE_LIMIT_EXCEEDED: 'SYS_004',
  
  // Business Logic Errors
  APPOINTMENT_NOT_AVAILABLE: 'BUS_001',
  DOCTOR_NOT_AVAILABLE: 'BUS_002',
  PAYMENT_FAILED: 'BUS_003',
  INSUFFICIENT_BALANCE: 'BUS_004'
};

// =================
// SUCCESS MESSAGES
// =================
const SUCCESS_MESSAGES = {
  USER_REGISTERED: 'User registered successfully',
  LOGIN_SUCCESSFUL: 'Login successful',
  LOGOUT_SUCCESSFUL: 'Logout successful',
  PASSWORD_UPDATED: 'Password updated successfully',
  PROFILE_UPDATED: 'Profile updated successfully',
  EMAIL_VERIFIED: 'Email verified successfully',
  
  APPOINTMENT_BOOKED: 'Appointment booked successfully',
  APPOINTMENT_CANCELLED: 'Appointment cancelled successfully',
  APPOINTMENT_RESCHEDULED: 'Appointment rescheduled successfully',
  
  HEALTH_RECORD_ADDED: 'Health record added successfully',
  HEALTH_RECORD_UPDATED: 'Health record updated successfully',
  
  PAYMENT_SUCCESSFUL: 'Payment completed successfully',
  REFUND_PROCESSED: 'Refund processed successfully',
  
  EMAIL_SENT: 'Email sent successfully',
  NOTIFICATION_SENT: 'Notification sent successfully'
};

// =================
// SYSTEM CONFIGURATION
// =================
const SYSTEM_CONFIG = {
  DEFAULT_PAGINATION_LIMIT: 20,
  MAX_PAGINATION_LIMIT: 100,
  DEFAULT_SEARCH_RADIUS: 50, // km
  MAX_SEARCH_RADIUS: 200, // km
  SESSION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_RESET_EXPIRY: 15 * 60 * 1000, // 15 minutes
  EMAIL_VERIFICATION_EXPIRY: 24 * 60 * 60 * 1000, // 24 hours
  
  AI_MODEL: {
    CONFIDENCE_THRESHOLD: 0.7,
    MAX_PREDICTIONS: 10,
    HEALTH_RISK_THRESHOLD: 0.6,
    SYMPTOM_MATCH_THRESHOLD: 0.5
  },
  
  APPOINTMENT: {
    MIN_BOOKING_TIME: 1 * 60 * 60 * 1000, // 1 hour ahead
    MAX_BOOKING_DAYS: 90, // 90 days ahead
    CANCELLATION_WINDOW: 24 * 60 * 60 * 1000, // 24 hours
    REMINDER_TIMES: [24 * 60 * 60 * 1000, 2 * 60 * 60 * 1000] // 24h and 2h before
  },
  
  HEALTH_MONITORING: {
    ALERT_THRESHOLDS: {
      BP_HIGH: 180,
      BP_LOW: 90,
      HR_HIGH: 120,
      HR_LOW: 50,
      TEMP_HIGH: 39.0,
      TEMP_LOW: 35.0
    }
  }
};

// =================
// THIRD PARTY INTEGRATIONS
// =================
const INTEGRATIONS = {
  GEMINI_API: {
    MODEL_NAME: 'gemini-pro',
    MAX_TOKENS: 2048,
    TEMPERATURE: 0.7
  },
  
  PAYMENT_GATEWAYS: {
    RAZORPAY: 'razorpay',
    STRIPE: 'stripe',
    PAYTM: 'paytm',
    PAYPAL: 'paypal'
  },
  
  SMS_PROVIDERS: {
    TWILIO: 'twilio',
    AWS_SNS: 'aws_sns',
    MSG91: 'msg91'
  },
  
  EMAIL_PROVIDERS: {
    SENDGRID: 'sendgrid',
    AWS_SES: 'aws_ses',
    MAILGUN: 'mailgun',
    SMTP: 'smtp'
  },
  
  CLOUD_STORAGE: {
    AWS_S3: 'aws_s3',
    GOOGLE_CLOUD: 'google_cloud',
    AZURE_BLOB: 'azure_blob',
    CLOUDINARY: 'cloudinary'
  }
};

// =================
// FEATURE FLAGS
// =================
const FEATURE_FLAGS = {
  AI_RECOMMENDATIONS: 'ai_recommendations',
  VIDEO_CONSULTATION: 'video_consultation',
  PAYMENT_GATEWAY: 'payment_gateway',
  SMS_NOTIFICATIONS: 'sms_notifications',
  PUSH_NOTIFICATIONS: 'push_notifications',
  HEALTH_MONITORING: 'health_monitoring',
  PRESCRIPTION_MANAGEMENT: 'prescription_management',
  INSURANCE_INTEGRATION: 'insurance_integration',
  TELEMEDICINE: 'telemedicine',
  APPOINTMENT_REMINDERS: 'appointment_reminders'
};

// =================
// LOCALIZATION
// =================
const SUPPORTED_LANGUAGES = {
  ENGLISH: 'en',
  HINDI: 'hi',
  BENGALI: 'bn',
  TELUGU: 'te',
  MARATHI: 'mr',
  TAMIL: 'ta',
  GUJARATI: 'gu',
  KANNADA: 'kn',
  ODIA: 'or',
  PUNJABI: 'pa',
  MALAYALAM: 'ml',
  ASSAMESE: 'as'
};

const COUNTRIES = {
  INDIA: 'IN',
  USA: 'US',
  UK: 'GB',
  CANADA: 'CA',
  AUSTRALIA: 'AU'
};

const INDIAN_STATES = {
  ANDHRA_PRADESH: 'Andhra Pradesh',
  ARUNACHAL_PRADESH: 'Arunachal Pradesh',
  ASSAM: 'Assam',
  BIHAR: 'Bihar',
  CHHATTISGARH: 'Chhattisgarh',
  GOA: 'Goa',
  GUJARAT: 'Gujarat',
  HARYANA: 'Haryana',
  HIMACHAL_PRADESH: 'Himachal Pradesh',
  JHARKHAND: 'Jharkhand',
  KARNATAKA: 'Karnataka',
  KERALA: 'Kerala',
  MADHYA_PRADESH: 'Madhya Pradesh',
  MAHARASHTRA: 'Maharashtra',
  MANIPUR: 'Manipur',
  MEGHALAYA: 'Meghalaya',
  MIZORAM: 'Mizoram',
  NAGALAND: 'Nagaland',
  ODISHA: 'Odisha',
  PUNJAB: 'Punjab',
  RAJASTHAN: 'Rajasthan',
  SIKKIM: 'Sikkim',
  TAMIL_NADU: 'Tamil Nadu',
  TELANGANA: 'Telangana',
  TRIPURA: 'Tripura',
  UTTAR_PRADESH: 'Uttar Pradesh',
  UTTARAKHAND: 'Uttarakhand',
  WEST_BENGAL: 'West Bengal',
  DELHI: 'Delhi',
  JAMMU_KASHMIR: 'Jammu & Kashmir',
  LADAKH: 'Ladakh',
  CHANDIGARH: 'Chandigarh',
  DADRA_NAGAR_HAVELI: 'Dadra & Nagar Haveli',
  DAMAN_DIU: 'Daman & Diu',
  LAKSHADWEEP: 'Lakshadweep',
  PUDUCHERRY: 'Puducherry',
  ANDAMAN_NICOBAR: 'Andaman & Nicobar Islands'
};

// =================
// EXPORT ALL CONSTANTS
// =================
module.exports = {
  // Configuration
  API_CONFIG,
  SYSTEM_CONFIG,
  FEATURE_FLAGS,
  
  // User Management
  USER_ROLES,
  USER_STATUS,
  GENDER_OPTIONS,
  AGE_GROUPS,
  
  // Hospital Management
  HOSPITAL_STATUS,
  HOSPITAL_TYPES,
  ACCREDITATION_TYPES,
  MEDICAL_SPECIALIZATIONS,
  
  // Appointments
  APPOINTMENT_STATUS,
  CONSULTATION_TYPES,
  URGENCY_LEVELS,
  APPOINTMENT_DURATION,
  
  // Health Records
  VITAL_SIGNS,
  VITAL_RANGES,
  HEALTH_STATUS,
  
  // AI & ML
  AI_RISK_LEVELS,
  AI_CONFIDENCE_LEVELS,
  PREDICTION_TYPES,
  
  // Medical Data
  CONDITION_CATEGORIES,
  CONDITION_SEVERITY,
  CONDITION_URGENCY,
  
  // Medications
  MEDICATION_TYPES,
  DOSAGE_FREQUENCY,
  DRUG_INTERACTION_SEVERITY,
  
  // Notifications
  NOTIFICATION_TYPES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_PRIORITY,
  
  // Payments
  PAYMENT_STATUS,
  PAYMENT_METHODS,
  PAYMENT_TYPES,
  
  // File Management
  ALLOWED_FILE_TYPES,
  FILE_SIZE_LIMITS,
  
  // Date & Time
  TIME_FORMATS,
  WORKING_DAYS,
  TIME_ZONES,
  
  // Validation
  VALIDATION_RULES,
  
  // Error Handling
  ERROR_CODES,
  SUCCESS_MESSAGES,
  
  // Integrations
  INTEGRATIONS,
  
  // Localization
  SUPPORTED_LANGUAGES,
  COUNTRIES,
  INDIAN_STATES
};
