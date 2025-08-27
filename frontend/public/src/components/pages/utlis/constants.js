// API Configuration
export const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api',
  TIMEOUT: 30000, // 30 seconds
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000, // 1 second
};

// Gemini AI Configuration
export const GEMINI_CONFIG = {
  API_URL: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
  MODEL_NAME: 'gemini-pro',
  MAX_TOKENS: 2048,
  TEMPERATURE: 0.7,
  TOP_P: 0.8,
  TOP_K: 40,
};

// Authentication Constants
export const AUTH_CONSTANTS = {
  TOKEN_KEY: 'healthcare_ai_token',
  USER_KEY: 'healthcare_ai_user',
  REFRESH_TOKEN_KEY: 'healthcare_ai_refresh_token',
  TOKEN_EXPIRY_BUFFER: 5 * 60 * 1000, // 5 minutes in milliseconds
  SESSION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,
};

// User Types
export const USER_TYPES = {
  USER: 'user',
  HOSPITAL: 'hospital',
  ADMIN: 'admin',
  DOCTOR: 'doctor',
};

// User Roles
export const USER_ROLES = {
  PATIENT: 'patient',
  DOCTOR: 'doctor',
  NURSE: 'nurse',
  ADMIN: 'admin',
  HOSPITAL_ADMIN: 'hospital_admin',
  SUPER_ADMIN: 'super_admin',
};

// Health Metrics Constants
export const HEALTH_METRICS = {
  BLOOD_PRESSURE: {
    NORMAL: { systolic: [90, 120], diastolic: [60, 80] },
    ELEVATED: { systolic: [120, 129], diastolic: [60, 80] },
    HIGH_STAGE_1: { systolic: [130, 139], diastolic: [80, 89] },
    HIGH_STAGE_2: { systolic: [140, 999], diastolic: [90, 999] },
    CRISIS: { systolic: [180, 999], diastolic: [120, 999] },
  },
  HEART_RATE: {
    LOW: [0, 60],
    NORMAL: [60, 100],
    HIGH: [100, 999],
  },
  BMI: {
    UNDERWEIGHT: [0, 18.5],
    NORMAL: [18.5, 25],
    OVERWEIGHT: [25, 30],
    OBESE: [30, 999],
  },
  BLOOD_SUGAR: {
    NORMAL_FASTING: [70, 100],
    PREDIABETIC_FASTING: [100, 125],
    DIABETIC_FASTING: [126, 999],
    NORMAL_RANDOM: [70, 140],
    PREDIABETIC_RANDOM: [140, 200],
    DIABETIC_RANDOM: [200, 999],
  },
  TEMPERATURE: {
    LOW: [0, 36.1],
    NORMAL: [36.1, 37.2],
    FEVER: [37.2, 38.3],
    HIGH_FEVER: [38.3, 40],
    HYPERTHERMIA: [40, 999],
  },
};

// Blood Groups
export const BLOOD_GROUPS = [
  'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'
];

// Gender Options
export const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

// Relationship Types for Emergency Contacts
export const RELATIONSHIP_TYPES = [
  { value: 'spouse', label: 'Spouse' },
  { value: 'parent', label: 'Parent' },
  { value: 'child', label: 'Child' },
  { value: 'sibling', label: 'Sibling' },
  { value: 'relative', label: 'Relative' },
  { value: 'friend', label: 'Friend' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'other', label: 'Other' },
];

// Appointment Status
export const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  RESCHEDULED: 'rescheduled',
  NO_SHOW: 'no_show',
};

// Appointment Types
export const APPOINTMENT_TYPES = {
  CONSULTATION: 'consultation',
  FOLLOW_UP: 'follow_up',
  CHECKUP: 'checkup',
  EMERGENCY: 'emergency',
  VACCINATION: 'vaccination',
  SURGERY: 'surgery',
  DIAGNOSTIC: 'diagnostic',
  THERAPY: 'therapy',
};

// Medical Specialties
export const MEDICAL_SPECIALTIES = [
  { value: 'general_medicine', label: 'General Medicine' },
  { value: 'cardiology', label: 'Cardiology' },
  { value: 'dermatology', label: 'Dermatology' },
  { value: 'endocrinology', label: 'Endocrinology' },
  { value: 'gastroenterology', label: 'Gastroenterology' },
  { value: 'neurology', label: 'Neurology' },
  { value: 'oncology', label: 'Oncology' },
  { value: 'orthopedics', label: 'Orthopedics' },
  { value: 'pediatrics', label: 'Pediatrics' },
  { value: 'psychiatry', label: 'Psychiatry' },
  { value: 'pulmonology', label: 'Pulmonology' },
  { value: 'radiology', label: 'Radiology' },
  { value: 'surgery', label: 'Surgery' },
  { value: 'urology', label: 'Urology' },
  { value: 'gynecology', label: 'Gynecology' },
  { value: 'ophthalmology', label: 'Ophthalmology' },
  { value: 'ent', label: 'ENT (Ear, Nose, Throat)' },
  { value: 'emergency_medicine', label: 'Emergency Medicine' },
];

// Health Record Types
export const HEALTH_RECORD_TYPES = {
  VITAL_SIGNS: 'vital_signs',
  BLOOD_PRESSURE: 'blood_pressure',
  BLOOD_SUGAR: 'blood_sugar',
  WEIGHT: 'weight',
  TEMPERATURE: 'temperature',
  HEART_RATE: 'heart_rate',
  MEDICATION: 'medication',
  SYMPTOM: 'symptom',
  DIAGNOSIS: 'diagnosis',
  LAB_RESULT: 'lab_result',
  VACCINATION: 'vaccination',
  ALLERGY: 'allergy',
  EXERCISE: 'exercise',
  SLEEP: 'sleep',
  MOOD: 'mood',
};

// Priority Levels
export const PRIORITY_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
  CRITICAL: 'critical',
};

// Symptom Severity Levels
export const SYMPTOM_SEVERITY = {
  MILD: { value: 1, label: 'Mild', color: 'green' },
  MODERATE: { value: 2, label: 'Moderate', color: 'yellow' },
  SEVERE: { value: 3, label: 'Severe', color: 'orange' },
  CRITICAL: { value: 4, label: 'Critical', color: 'red' },
};

// Common Symptoms
export const COMMON_SYMPTOMS = [
  'Fever', 'Headache', 'Cough', 'Sore Throat', 'Runny Nose',
  'Nausea', 'Vomiting', 'Diarrhea', 'Constipation', 'Abdominal Pain',
  'Chest Pain', 'Shortness of Breath', 'Dizziness', 'Fatigue',
  'Joint Pain', 'Muscle Pain', 'Back Pain', 'Rash', 'Swelling',
  'Difficulty Sleeping', 'Anxiety', 'Depression', 'Loss of Appetite',
  'Weight Loss', 'Weight Gain', 'Frequent Urination', 'Blurred Vision',
];

// Medication Frequencies
export const MEDICATION_FREQUENCIES = [
  { value: 'once_daily', label: 'Once Daily' },
  { value: 'twice_daily', label: 'Twice Daily' },
  { value: 'three_times_daily', label: 'Three Times Daily' },
  { value: 'four_times_daily', label: 'Four Times Daily' },
  { value: 'as_needed', label: 'As Needed' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

// Time Slots for Appointments
export const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
];

// Days of Week
export const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday', short: 'Sun' },
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
];

// Notification Types
export const NOTIFICATION_TYPES = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
  REMINDER: 'reminder',
  APPOINTMENT: 'appointment',
  MEDICATION: 'medication',
  HEALTH_ALERT: 'health_alert',
};

// AI Consultation Types
export const AI_CONSULTATION_TYPES = {
  SYMPTOM_CHECKER: 'symptom_checker',
  HEALTH_ASSESSMENT: 'health_assessment',
  MEDICATION_GUIDANCE: 'medication_guidance',
  LIFESTYLE_ADVICE: 'lifestyle_advice',
  EMERGENCY_ASSESSMENT: 'emergency_assessment',
  FOLLOW_UP: 'follow_up',
};

// Emergency Severity Levels
export const EMERGENCY_LEVELS = {
  NON_URGENT: {
    level: 1,
    label: 'Non-Urgent',
    color: 'green',
    description: 'Can wait for routine care',
  },
  LESS_URGENT: {
    level: 2,
    label: 'Less Urgent',
    color: 'yellow',
    description: 'Should be seen within hours',
  },
  URGENT: {
    level: 3,
    label: 'Urgent',
    color: 'orange',
    description: 'Should be seen within 1 hour',
  },
  VERY_URGENT: {
    level: 4,
    label: 'Very Urgent',
    color: 'red',
    description: 'Should be seen within 15 minutes',
  },
  CRITICAL: {
    level: 5,
    label: 'Critical',
    color: 'red',
    description: 'Immediate medical attention required',
  },
};

// Insurance Providers (Common ones)
export const INSURANCE_PROVIDERS = [
  'Aetna', 'Anthem', 'Blue Cross Blue Shield', 'Cigna', 'Humana',
  'Kaiser Permanente', 'Medicaid', 'Medicare', 'UnitedHealth',
  'Molina Healthcare', 'Centene', 'WellCare', 'Other',
];

// File Upload Constants
export const FILE_UPLOAD = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'],
  ALLOWED_DOCUMENT_TYPES: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  PROFILE_PICTURE_MAX_SIZE: 5 * 1024 * 1024, // 5MB
};

// Validation Constants
export const VALIDATION = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_REGEX: /^\+?[\d\s\-\(\)]+$/,
  PASSWORD_REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
  NAME_REGEX: /^[a-zA-Z\s'-]{2,50}$/,
  ZIP_CODE_REGEX: /^\d{5}(-\d{4})?$/,
  HEIGHT_RANGE: [50, 250], // cm
  WEIGHT_RANGE: [20, 300], // kg
  AGE_RANGE: [13, 120], // years
};

// Date Formats
export const DATE_FORMATS = {
  DISPLAY: 'MMM dd, yyyy',
  INPUT: 'yyyy-MM-dd',
  TIME: 'HH:mm',
  DATETIME: 'MMM dd, yyyy HH:mm',
  API: 'yyyy-MM-ddTHH:mm:ss.sssZ',
};

// Chart Colors
export const CHART_COLORS = {
  PRIMARY: '#3B82F6',
  SECONDARY: '#10B981',
  WARNING: '#F59E0B',
  DANGER: '#EF4444',
  INFO: '#6366F1',
  SUCCESS: '#059669',
  GRAY: '#6B7280',
  LIGHT_BLUE: '#DBEAFE',
  LIGHT_GREEN: '#D1FAE5',
  LIGHT_RED: '#FEE2E2',
  LIGHT_YELLOW: '#FEF3C7',
};

// Health Risk Levels
export const HEALTH_RISK_LEVELS = {
  LOW: { label: 'Low Risk', color: 'green', score: [0, 30] },
  MODERATE: { label: 'Moderate Risk', color: 'yellow', score: [31, 60] },
  HIGH: { label: 'High Risk', color: 'orange', score: [61, 80] },
  VERY_HIGH: { label: 'Very High Risk', color: 'red', score: [81, 100] },
};

// Common Medications
export const COMMON_MEDICATIONS = [
  'Aspirin', 'Ibuprofen', 'Acetaminophen', 'Lisinopril', 'Metformin',
  'Amlodipine', 'Metoprolol', 'Omeprazole', 'Simvastatin', 'Losartan',
  'Gabapentin', 'Hydrochlorothiazide', 'Sertraline', 'Montelukast',
  'Fluticasone', 'Trazodone', 'Tramadol', 'Citalopram', 'Pantoprazole',
  'Levothyroxine', 'Prednisone', 'Amoxicillin', 'Vitamin D', 'Multivitamin',
];

// Common Allergies
export const COMMON_ALLERGIES = [
  'Penicillin', 'Sulfa drugs', 'NSAIDs', 'Aspirin', 'Codeine',
  'Peanuts', 'Tree nuts', 'Shellfish', 'Fish', 'Eggs', 'Milk',
  'Soy', 'Wheat', 'Sesame', 'Latex', 'Pollen', 'Dust mites',
  'Pet dander', 'Mold', 'Bee stings', 'Contrast dye',
];

// Medical Conditions
export const MEDICAL_CONDITIONS = [
  'Diabetes Type 1', 'Diabetes Type 2', 'Hypertension', 'Heart Disease',
  'High Cholesterol', 'Asthma', 'COPD', 'Arthritis', 'Osteoporosis',
  'Depression', 'Anxiety', 'Thyroid Disease', 'Kidney Disease',
  'Liver Disease', 'Cancer', 'Stroke', 'Epilepsy', 'Migraine',
  'Sleep Apnea', 'Obesity', 'Anemia', 'Allergic Rhinitis',
];

// Lab Test Types
export const LAB_TEST_TYPES = [
  'Complete Blood Count (CBC)', 'Basic Metabolic Panel', 'Lipid Panel',
  'Liver Function Tests', 'Kidney Function Tests', 'Thyroid Function Tests',
  'Hemoglobin A1C', 'Vitamin D', 'Vitamin B12', 'Iron Studies',
  'Urinalysis', 'Pregnancy Test', 'COVID-19 Test', 'Flu Test',
  'Strep Test', 'Blood Culture', 'Urine Culture', 'PSA',
];

// Exercise Types
export const EXERCISE_TYPES = [
  'Walking', 'Running', 'Cycling', 'Swimming', 'Weight Training',
  'Yoga', 'Pilates', 'Dancing', 'Tennis', 'Golf', 'Basketball',
  'Soccer', 'Hiking', 'Climbing', 'Aerobics', 'Stretching',
];

// Sleep Quality Levels
export const SLEEP_QUALITY = [
  { value: 1, label: 'Very Poor' },
  { value: 2, label: 'Poor' },
  { value: 3, label: 'Fair' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Excellent' },
];

// Mood Levels
export const MOOD_LEVELS = [
  { value: 1, label: 'Very Sad', emoji: '😢' },
  { value: 2, label: 'Sad', emoji: '😞' },
  { value: 3, label: 'Neutral', emoji: '😐' },
  { value: 4, label: 'Happy', emoji: '😊' },
  { value: 5, label: 'Very Happy', emoji: '😄' },
];

// Stress Levels
export const STRESS_LEVELS = [
  { value: 1, label: 'Very Low', color: 'green' },
  { value: 2, label: 'Low', color: 'lightgreen' },
  { value: 3, label: 'Moderate', color: 'yellow' },
  { value: 4, label: 'High', color: 'orange' },
  { value: 5, label: 'Very High', color: 'red' },
];

// Pain Scale
export const PAIN_SCALE = [
  { value: 0, label: 'No Pain', color: 'green' },
  { value: 1, label: 'Minimal', color: 'green' },
  { value: 2, label: 'Mild', color: 'lightgreen' },
  { value: 3, label: 'Uncomfortable', color: 'yellow' },
  { value: 4, label: 'Moderate', color: 'yellow' },
  { value: 5, label: 'Distracting', color: 'orange' },
  { value: 6, label: 'Distressing', color: 'orange' },
  { value: 7, label: 'Unmanageable', color: 'red' },
  { value: 8, label: 'Intense', color: 'red' },
  { value: 9, label: 'Severe', color: 'darkred' },
  { value: 10, label: 'Unable to Move', color: 'darkred' },
];

// Application States
export const APP_STATES = {
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
  IDLE: 'idle',
};

// Storage Keys
export const STORAGE_KEYS = {
  THEME: 'healthcare_ai_theme',
  LANGUAGE: 'healthcare_ai_language',
  SIDEBAR_COLLAPSED: 'healthcare_ai_sidebar_collapsed',
  USER_PREFERENCES: 'healthcare_ai_user_preferences',
  HEALTH_REMINDERS: 'healthcare_ai_health_reminders',
  OFFLINE_DATA: 'healthcare_ai_offline_data',
};

// Feature Flags
export const FEATURE_FLAGS = {
  AI_DOCTOR_ENABLED: true,
  APPOINTMENT_BOOKING_ENABLED: true,
  HEALTH_TRACKING_ENABLED: true,
  TELEMEDICINE_ENABLED: false,
  PRESCRIPTION_ENABLED: false,
  INSURANCE_INTEGRATION_ENABLED: false,
  WEARABLE_INTEGRATION_ENABLED: false,
};

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  SERVER_ERROR: 'Server error. Please try again later.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  NOT_FOUND: 'The requested resource was not found.',
  TIMEOUT: 'Request timed out. Please try again.',
  UNKNOWN_ERROR: 'An unknown error occurred. Please try again.',
};

// Success Messages
export const SUCCESS_MESSAGES = {
  PROFILE_UPDATED: 'Profile updated successfully!',
  APPOINTMENT_BOOKED: 'Appointment booked successfully!',
  HEALTH_DATA_SAVED: 'Health data saved successfully!',
  MESSAGE_SENT: 'Message sent successfully!',
  PASSWORD_CHANGED: 'Password changed successfully!',
  DATA_EXPORTED: 'Data exported successfully!',
};

// Routes
export const ROUTES = {
  HOME: '/',
  USER_LOGIN: '/user/login',
  USER_REGISTER: '/user/register',
  USER_DASHBOARD: '/user/dashboard',
  USER_PROFILE: '/user/profile',
  HOSPITAL_LOGIN: '/hospital/login',
  HOSPITAL_REGISTER: '/hospital/register',
  HOSPITAL_DASHBOARD: '/hospital/dashboard',
  HEALTH_TRACKER: '/health-tracker',
  AI_DOCTOR: '/ai-doctor',
  APPOINTMENTS: '/appointments',
  HOSPITALS: '/hospitals',
  TERMS: '/terms',
  PRIVACY: '/privacy',
  ABOUT: '/about',
  CONTACT: '/contact',
};

// Default Values
export const DEFAULT_VALUES = {
  PAGINATION_LIMIT: 10,
  SEARCH_DEBOUNCE_DELAY: 500,
  NOTIFICATION_TIMEOUT: 5000,
  CHART_ANIMATION_DURATION: 1000,
  MAX_RETRY_ATTEMPTS: 3,
  DEFAULT_LOCATION_RADIUS: 25, // km
};

export default {
  API_CONFIG,
  GEMINI_CONFIG,
  AUTH_CONSTANTS,
  USER_TYPES,
  USER_ROLES,
  HEALTH_METRICS,
  BLOOD_GROUPS,
  GENDER_OPTIONS,
  RELATIONSHIP_TYPES,
  APPOINTMENT_STATUS,
  APPOINTMENT_TYPES,
  MEDICAL_SPECIALTIES,
  HEALTH_RECORD_TYPES,
  PRIORITY_LEVELS,
  SYMPTOM_SEVERITY,
  COMMON_SYMPTOMS,
  MEDICATION_FREQUENCIES,
  TIME_SLOTS,
  DAYS_OF_WEEK,
  NOTIFICATION_TYPES,
  AI_CONSULTATION_TYPES,
  EMERGENCY_LEVELS,
  INSURANCE_PROVIDERS,
  FILE_UPLOAD,
  VALIDATION,
  DATE_FORMATS,
  CHART_COLORS,
  HEALTH_RISK_LEVELS,
  COMMON_MEDICATIONS,
  COMMON_ALLERGIES,
  MEDICAL_CONDITIONS,
  LAB_TEST_TYPES,
  EXERCISE_TYPES,
  SLEEP_QUALITY,
  MOOD_LEVELS,
  STRESS_LEVELS,
  PAIN_SCALE,
  APP_STATES,
  STORAGE_KEYS,
  FEATURE_FLAGS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  ROUTES,
  DEFAULT_VALUES,
};
