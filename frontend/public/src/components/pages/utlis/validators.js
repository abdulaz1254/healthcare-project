import { VALIDATION, HEALTH_METRICS, BLOOD_GROUPS, MEDICAL_SPECIALTIES } from './constants';

// ================================
// BASIC FIELD VALIDATORS
// ================================

/**
 * Validate required field
 * @param {any} value - Value to validate
 * @param {string} fieldName - Field name for error message
 * @returns {object} Validation result
 */
export const validateRequired = (value, fieldName = 'Field') => {
  const isEmpty = value === null || 
                  value === undefined || 
                  value === '' || 
                  (Array.isArray(value) && value.length === 0) ||
                  (typeof value === 'object' && Object.keys(value).length === 0);
  
  return {
    isValid: !isEmpty,
    error: isEmpty ? `${fieldName} is required` : null
  };
};

/**
 * Validate string length
 * @param {string} value - String to validate
 * @param {number} min - Minimum length
 * @param {number} max - Maximum length
 * @param {string} fieldName - Field name for error message
 * @returns {object} Validation result
 */
export const validateLength = (value, min = 0, max = Infinity, fieldName = 'Field') => {
  if (!value) {
    return { isValid: true, error: null }; // Allow empty if not required
  }
  
  const length = String(value).length;
  
  if (length < min) {
    return {
      isValid: false,
      error: `${fieldName} must be at least ${min} characters long`
    };
  }
  
  if (length > max) {
    return {
      isValid: false,
      error: `${fieldName} must not exceed ${max} characters`
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate against regex pattern
 * @param {string} value - Value to validate
 * @param {RegExp} pattern - Regex pattern
 * @param {string} errorMessage - Custom error message
 * @returns {object} Validation result
 */
export const validatePattern = (value, pattern, errorMessage) => {
  if (!value) {
    return { isValid: true, error: null };
  }
  
  const isValid = pattern.test(value);
  return {
    isValid,
    error: isValid ? null : errorMessage
  };
};

// ================================
// PERSONAL INFORMATION VALIDATORS
// ================================

/**
 * Validate name (first name, last name)
 * @param {string} name - Name to validate
 * @param {string} fieldName - Field name for error message
 * @returns {object} Validation result
 */
export const validateName = (name, fieldName = 'Name') => {
  const requiredCheck = validateRequired(name, fieldName);
  if (!requiredCheck.isValid) return requiredCheck;
  
  const lengthCheck = validateLength(name, 2, 50, fieldName);
  if (!lengthCheck.isValid) return lengthCheck;
  
  const patternCheck = validatePattern(
    name,
    VALIDATION.NAME_REGEX,
    `${fieldName} can only contain letters, spaces, hyphens, and apostrophes`
  );
  
  return patternCheck;
};

/**
 * Validate email address
 * @param {string} email - Email to validate
 * @returns {object} Validation result
 */
export const validateEmail = (email) => {
  const requiredCheck = validateRequired(email, 'Email');
  if (!requiredCheck.isValid) return requiredCheck;
  
  const normalizedEmail = email.toLowerCase().trim();
  
  const patternCheck = validatePattern(
    normalizedEmail,
    VALIDATION.EMAIL_REGEX,
    'Please enter a valid email address'
  );
  
  if (!patternCheck.isValid) return patternCheck;
  
  // Additional email validations
  if (normalizedEmail.length > 254) {
    return {
      isValid: false,
      error: 'Email address is too long'
    };
  }
  
  // Check for common typos in domains
  const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
  const domain = normalizedEmail.split('@')[1];
  const typos = {
    'gmai.com': 'gmail.com',
    'gmial.com': 'gmail.com',
    'yahooo.com': 'yahoo.com',
    'hotmial.com': 'hotmail.com'
  };
  
  if (typos[domain]) {
    return {
      isValid: false,
      error: `Did you mean ${normalizedEmail.replace(domain, typos[domain])}?`
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate phone number
 * @param {string} phone - Phone number to validate
 * @param {boolean} required - Whether phone is required
 * @returns {object} Validation result
 */
export const validatePhone = (phone, required = false) => {
  if (required) {
    const requiredCheck = validateRequired(phone, 'Phone number');
    if (!requiredCheck.isValid) return requiredCheck;
  }
  
  if (!phone) {
    return { isValid: true, error: null };
  }
  
  // Remove all non-digit characters for validation
  const cleaned = phone.replace(/\D/g, '');
  
  if (cleaned.length < 10) {
    return {
      isValid: false,
      error: 'Phone number must be at least 10 digits'
    };
  }
  
  if (cleaned.length > 15) {
    return {
      isValid: false,
      error: 'Phone number is too long'
    };
  }
  
  // US phone number validation
  if (cleaned.length === 10 || (cleaned.length === 11 && cleaned[0] === '1')) {
    return { isValid: true, error: null };
  }
  
  return {
    isValid: false,
    error: 'Please enter a valid phone number'
  };
};

/**
 * Validate password
 * @param {string} password - Password to validate
 * @param {object} options - Validation options
 * @returns {object} Validation result with strength analysis
 */
export const validatePassword = (password, options = {}) => {
  const {
    minLength = 8,
    maxLength = 128,
    requireUppercase = true,
    requireLowercase = true,
    requireNumbers = true,
    requireSpecialChars = true,
    preventCommonPasswords = true
  } = options;
  
  const requiredCheck = validateRequired(password, 'Password');
  if (!requiredCheck.isValid) return requiredCheck;
  
  const lengthCheck = validateLength(password, minLength, maxLength, 'Password');
  if (!lengthCheck.isValid) return lengthCheck;
  
  const errors = [];
  let score = 0;
  
  // Check uppercase letters
  if (requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('at least one uppercase letter');
  } else if (/[A-Z]/.test(password)) {
    score += 1;
  }
  
  // Check lowercase letters
  if (requireLowercase && !/[a-z]/.test(password)) {
    errors.push('at least one lowercase letter');
  } else if (/[a-z]/.test(password)) {
    score += 1;
  }
  
  // Check numbers
  if (requireNumbers && !/\d/.test(password)) {
    errors.push('at least one number');
  } else if (/\d/.test(password)) {
    score += 1;
  }
  
  // Check special characters
  if (requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('at least one special character (!@#$%^&*(),.?":{}|<>)');
  } else if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    score += 1;
  }
  
  // Check for common passwords
  const commonPasswords = [
    'password', '123456', '123456789', 'qwerty', 'abc123',
    'password123', 'admin', 'letmein', 'welcome', 'monkey',
    'dragon', 'master', 'shadow', 'superman', 'michael'
  ];
  
  if (preventCommonPasswords && commonPasswords.includes(password.toLowerCase())) {
    errors.push('avoid common passwords');
    score = 0;
  }
  
  // Additional strength factors
  if (password.length >= 12) score += 1;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(password)) score += 1;
  if (!/(.)\1{2,}/.test(password)) score += 1; // No repeated characters
  
  const strength = score <= 2 ? 'Weak' : 
                  score <= 4 ? 'Medium' : 
                  score <= 5 ? 'Strong' : 'Very Strong';
  
  return {
    isValid: errors.length === 0,
    error: errors.length > 0 ? `Password must contain ${errors.join(', ')}` : null,
    strength,
    score: Math.min(score, 5),
    suggestions: errors
  };
};

/**
 * Validate password confirmation
 * @param {string} password - Original password
 * @param {string} confirmPassword - Confirmation password
 * @returns {object} Validation result
 */
export const validatePasswordConfirmation = (password, confirmPassword) => {
  const requiredCheck = validateRequired(confirmPassword, 'Password confirmation');
  if (!requiredCheck.isValid) return requiredCheck;
  
  if (password !== confirmPassword) {
    return {
      isValid: false,
      error: 'Passwords do not match'
    };
  }
  
  return { isValid: true, error: null };
};

// ================================
// HEALTH-SPECIFIC VALIDATORS
// ================================

/**
 * Validate date of birth and calculate age
 * @param {string|Date} dateOfBirth - Date of birth
 * @param {number} minAge - Minimum age (default: 13)
 * @param {number} maxAge - Maximum age (default: 120)
 * @returns {object} Validation result with age
 */
export const validateDateOfBirth = (dateOfBirth, minAge = 13, maxAge = 120) => {
  const requiredCheck = validateRequired(dateOfBirth, 'Date of birth');
  if (!requiredCheck.isValid) return requiredCheck;
  
  const birthDate = new Date(dateOfBirth);
  
  if (isNaN(birthDate.getTime())) {
    return {
      isValid: false,
      error: 'Please enter a valid date of birth'
    };
  }
  
  const today = new Date();
  if (birthDate > today) {
    return {
      isValid: false,
      error: 'Date of birth cannot be in the future'
    };
  }
  
  // Calculate age
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  if (age < minAge) {
    return {
      isValid: false,
      error: `You must be at least ${minAge} years old`,
      age
    };
  }
  
  if (age > maxAge) {
    return {
      isValid: false,
      error: `Age cannot exceed ${maxAge} years`,
      age
    };
  }
  
  return {
    isValid: true,
    error: null,
    age
  };
};

/**
 * Validate blood group
 * @param {string} bloodGroup - Blood group to validate
 * @param {boolean} required - Whether blood group is required
 * @returns {object} Validation result
 */
export const validateBloodGroup = (bloodGroup, required = false) => {
  if (required) {
    const requiredCheck = validateRequired(bloodGroup, 'Blood group');
    if (!requiredCheck.isValid) return requiredCheck;
  }
  
  if (!bloodGroup) {
    return { isValid: true, error: null };
  }
  
  if (!BLOOD_GROUPS.includes(bloodGroup)) {
    return {
      isValid: false,
      error: `Invalid blood group. Must be one of: ${BLOOD_GROUPS.join(', ')}`
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate height in centimeters
 * @param {number} height - Height in cm
 * @param {boolean} required - Whether height is required
 * @returns {object} Validation result
 */
export const validateHeight = (height, required = false) => {
  if (required) {
    const requiredCheck = validateRequired(height, 'Height');
    if (!requiredCheck.isValid) return requiredCheck;
  }
  
  if (!height) {
    return { isValid: true, error: null };
  }
  
  const heightNum = Number(height);
  
  if (isNaN(heightNum)) {
    return {
      isValid: false,
      error: 'Height must be a valid number'
    };
  }
  
  const [minHeight, maxHeight] = VALIDATION.HEIGHT_RANGE;
  
  if (heightNum < minHeight || heightNum > maxHeight) {
    return {
      isValid: false,
      error: `Height must be between ${minHeight}cm and ${maxHeight}cm`
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate weight in kilograms
 * @param {number} weight - Weight in kg
 * @param {boolean} required - Whether weight is required
 * @returns {object} Validation result
 */
export const validateWeight = (weight, required = false) => {
  if (required) {
    const requiredCheck = validateRequired(weight, 'Weight');
    if (!requiredCheck.isValid) return requiredCheck;
  }
  
  if (!weight) {
    return { isValid: true, error: null };
  }
  
  const weightNum = Number(weight);
  
  if (isNaN(weightNum)) {
    return {
      isValid: false,
      error: 'Weight must be a valid number'
    };
  }
  
  const [minWeight, maxWeight] = VALIDATION.WEIGHT_RANGE;
  
  if (weightNum < minWeight || weightNum > maxWeight) {
    return {
      isValid: false,
      error: `Weight must be between ${minWeight}kg and ${maxWeight}kg`
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate blood pressure readings
 * @param {number} systolic - Systolic pressure
 * @param {number} diastolic - Diastolic pressure
 * @returns {object} Validation result
 */
export const validateBloodPressure = (systolic, diastolic) => {
  const systolicNum = Number(systolic);
  const diastolicNum = Number(diastolic);
  
  if (!systolic || !diastolic) {
    return {
      isValid: false,
      error: 'Both systolic and diastolic values are required'
    };
  }
  
  if (isNaN(systolicNum) || isNaN(diastolicNum)) {
    return {
      isValid: false,
      error: 'Blood pressure values must be valid numbers'
    };
  }
  
  if (systolicNum < 50 || systolicNum > 300) {
    return {
      isValid: false,
      error: 'Systolic pressure must be between 50 and 300 mmHg'
    };
  }
  
  if (diastolicNum < 30 || diastolicNum > 200) {
    return {
      isValid: false,
      error: 'Diastolic pressure must be between 30 and 200 mmHg'
    };
  }
  
  if (systolicNum <= diastolicNum) {
    return {
      isValid: false,
      error: 'Systolic pressure must be higher than diastolic pressure'
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate heart rate
 * @param {number} heartRate - Heart rate in BPM
 * @returns {object} Validation result
 */
export const validateHeartRate = (heartRate) => {
  const requiredCheck = validateRequired(heartRate, 'Heart rate');
  if (!requiredCheck.isValid) return requiredCheck;
  
  const hrNum = Number(heartRate);
  
  if (isNaN(hrNum)) {
    return {
      isValid: false,
      error: 'Heart rate must be a valid number'
    };
  }
  
  if (hrNum < 30 || hrNum > 250) {
    return {
      isValid: false,
      error: 'Heart rate must be between 30 and 250 BPM'
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate blood sugar level
 * @param {number} bloodSugar - Blood sugar in mg/dL
 * @param {string} type - 'fasting' or 'random'
 * @returns {object} Validation result
 */
export const validateBloodSugar = (bloodSugar, type = 'random') => {
  const requiredCheck = validateRequired(bloodSugar, 'Blood sugar');
  if (!requiredCheck.isValid) return requiredCheck;
  
  const bsNum = Number(bloodSugar);
  
  if (isNaN(bsNum)) {
    return {
      isValid: false,
      error: 'Blood sugar must be a valid number'
    };
  }
  
  if (bsNum < 20 || bsNum > 600) {
    return {
      isValid: false,
      error: 'Blood sugar must be between 20 and 600 mg/dL'
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate temperature
 * @param {number} temperature - Temperature in Celsius
 * @param {string} unit - 'celsius' or 'fahrenheit'
 * @returns {object} Validation result
 */
export const validateTemperature = (temperature, unit = 'celsius') => {
  const requiredCheck = validateRequired(temperature, 'Temperature');
  if (!requiredCheck.isValid) return requiredCheck;
  
  const tempNum = Number(temperature);
  
  if (isNaN(tempNum)) {
    return {
      isValid: false,
      error: 'Temperature must be a valid number'
    };
  }
  
  let minTemp, maxTemp;
  
  if (unit === 'celsius') {
    minTemp = 30;
    maxTemp = 45;
  } else {
    minTemp = 86;
    maxTemp = 113;
  }
  
  if (tempNum < minTemp || tempNum > maxTemp) {
    return {
      isValid: false,
      error: `Temperature must be between ${minTemp}° and ${maxTemp}° ${unit}`
    };
  }
  
  return { isValid: true, error: null };
};

// ================================
// MEDICAL INFORMATION VALIDATORS
// ================================

/**
 * Validate medical specialty
 * @param {string} specialty - Medical specialty
 * @returns {object} Validation result
 */
export const validateMedicalSpecialty = (specialty) => {
  if (!specialty) {
    return { isValid: true, error: null };
  }
  
  const validSpecialties = MEDICAL_SPECIALTIES.map(s => s.value);
  
  if (!validSpecialties.includes(specialty)) {
    return {
      isValid: false,
      error: 'Invalid medical specialty'
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate medication name
 * @param {string} medication - Medication name
 * @returns {object} Validation result
 */
export const validateMedication = (medication) => {
  if (!medication) {
    return { isValid: true, error: null };
  }
  
  const lengthCheck = validateLength(medication, 2, 100, 'Medication name');
  if (!lengthCheck.isValid) return lengthCheck;
  
  // Allow letters, numbers, spaces, hyphens, parentheses
  const medicationPattern = /^[a-zA-Z0-9\s\-\(\)\.]+$/;
  
  if (!medicationPattern.test(medication)) {
    return {
      isValid: false,
      error: 'Medication name contains invalid characters'
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate allergy description
 * @param {string} allergy - Allergy description
 * @returns {object} Validation result
 */
export const validateAllergy = (allergy) => {
  if (!allergy) {
    return { isValid: true, error: null };
  }
  
  const lengthCheck = validateLength(allergy, 2, 100, 'Allergy');
  if (!lengthCheck.isValid) return lengthCheck;
  
  // Allow letters, spaces, hyphens, parentheses, commas
  const allergyPattern = /^[a-zA-Z0-9\s\-\(\)\.,]+$/;
  
  if (!allergyPattern.test(allergy)) {
    return {
      isValid: false,
      error: 'Allergy description contains invalid characters'
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate insurance information
 * @param {string} provider - Insurance provider
 * @param {string} number - Insurance number
 * @returns {object} Validation result
 */
export const validateInsurance = (provider, number) => {
  if (!provider && !number) {
    return { isValid: true, error: null };
  }
  
  if (provider && !number) {
    return {
      isValid: false,
      error: 'Insurance number is required when provider is specified'
    };
  }
  
  if (number && !provider) {
    return {
      isValid: false,
      error: 'Insurance provider is required when number is specified'
    };
  }
  
  if (provider) {
    const providerCheck = validateLength(provider, 2, 50, 'Insurance provider');
    if (!providerCheck.isValid) return providerCheck;
  }
  
  if (number) {
    const numberCheck = validateLength(number, 5, 30, 'Insurance number');
    if (!numberCheck.isValid) return numberCheck;
    
    // Basic format check - alphanumeric with some special characters
    const insurancePattern = /^[a-zA-Z0-9\-_]+$/;
    if (!insurancePattern.test(number)) {
      return {
        isValid: false,
        error: 'Insurance number contains invalid characters'
      };
    }
  }
  
  return { isValid: true, error: null };
};

// ================================
// APPOINTMENT VALIDATORS
// ================================

/**
 * Validate appointment date
 * @param {string|Date} date - Appointment date
 * @returns {object} Validation result
 */
export const validateAppointmentDate = (date) => {
  const requiredCheck = validateRequired(date, 'Appointment date');
  if (!requiredCheck.isValid) return requiredCheck;
  
  const appointmentDate = new Date(date);
  
  if (isNaN(appointmentDate.getTime())) {
    return {
      isValid: false,
      error: 'Please enter a valid appointment date'
    };
  }
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  appointmentDate.setHours(0, 0, 0, 0);
  
  if (appointmentDate < today) {
    return {
      isValid: false,
      error: 'Appointment date cannot be in the past'
    };
  }
  
  // Check if date is too far in the future (e.g., 1 year)
  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() + 1);
  
  if (appointmentDate > maxDate) {
    return {
      isValid: false,
      error: 'Appointment date cannot be more than 1 year in the future'
    };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validate appointment time
 * @param {string} time - Appointment time (HH:MM format)
 * @returns {object} Validation result
 */
export const validateAppointmentTime = (time) => {
  const requiredCheck = validateRequired(time, 'Appointment time');
  if (!requiredCheck.isValid) return requiredCheck;
  
  const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  
  if (!timePattern.test(time)) {
    return {
      isValid: false,
      error: 'Please enter a valid time in HH:MM format'
    };
  }
  
  const [hours, minutes] = time.split(':').map(Number);
  
  // Check business hours (9 AM to 9 PM)
  if (hours < 9 || hours > 21) {
    return {
      isValid: false,
      error: 'Appointments are only available between 9:00 AM and 9:00 PM'
    };
  }
  
  // Check if minutes are in 15-minute intervals
  if (minutes % 15 !== 0) {
    return {
      isValid: false,
      error: 'Please select a time in 15-minute intervals'
    };
  }
  
  return { isValid: true, error: null };
};

// ================================
// FILE UPLOAD VALIDATORS
// ================================

/**
 * Validate file upload
 * @param {File} file - File to validate
 * @param {object} options - Validation options
 * @returns {object} Validation result
 */
export const validateFileUpload = (file, options = {}) => {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB
    allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'],
    required = false
  } = options;
  
  if (required) {
    const requiredCheck = validateRequired(file, 'File');
    if (!requiredCheck.isValid) return requiredCheck;
  }
  
  if (!file) {
    return { isValid: true, error: null };
  }
  
  // Check file size
  if (file.size > maxSize) {
    const maxSizeMB = Math.round(maxSize / (1024 * 1024));
    return {
      isValid: false,
      error: `File size must not exceed ${maxSizeMB}MB`
    };
  }
  
  // Check file type
  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`
    };
  }
  
  return { isValid: true, error: null };
};

// ================================
// COMPOUND VALIDATORS
// ================================

/**
 * Validate complete user profile
 * @param {object} profileData - Profile data to validate
 * @returns {object} Validation result with field-specific errors
 */
export const validateUserProfile = (profileData) => {
  const errors = {};
  const {
    firstName,
    lastName,
    email,
    phone,
    dateOfBirth,
    bloodGroup,
    height,
    weight,
    emergencyContact = {}
  } = profileData;
  
  // Validate required fields
  const firstNameCheck = validateName(firstName, 'First name');
  if (!firstNameCheck.isValid) errors.firstName = firstNameCheck.error;
  
  const lastNameCheck = validateName(lastName, 'Last name');
  if (!lastNameCheck.isValid) errors.lastName = lastNameCheck.error;
  
  const emailCheck = validateEmail(email);
  if (!emailCheck.isValid) errors.email = emailCheck.error;
  
  // Validate optional fields
  if (phone) {
    const phoneCheck = validatePhone(phone);
    if (!phoneCheck.isValid) errors.phone = phoneCheck.error;
  }
  
  if (dateOfBirth) {
    const dobCheck = validateDateOfBirth(dateOfBirth);
    if (!dobCheck.isValid) errors.dateOfBirth = dobCheck.error;
  }
  
  if (bloodGroup) {
    const bgCheck = validateBloodGroup(bloodGroup);
    if (!bgCheck.isValid) errors.bloodGroup = bgCheck.error;
  }
  
  if (height) {
    const heightCheck = validateHeight(height);
    if (!heightCheck.isValid) errors.height = heightCheck.error;
  }
  
  if (weight) {
    const weightCheck = validateWeight(weight);
    if (!weightCheck.isValid) errors.weight = weightCheck.error;
  }
  
  // Validate emergency contact
  if (emergencyContact.phone) {
    const emergencyPhoneCheck = validatePhone(emergencyContact.phone);
    if (!emergencyPhoneCheck.isValid) errors.emergencyPhone = emergencyPhoneCheck.error;
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Validate health record entry
 * @param {object} healthRecord - Health record data
 * @returns {object} Validation result
 */
export const validateHealthRecord = (healthRecord) => {
  const errors = {};
  const { type, value, systolic, diastolic, date, notes } = healthRecord;
  
  // Validate type
  const typeCheck = validateRequired(type, 'Record type');
  if (!typeCheck.isValid) errors.type = typeCheck.error;
  
  // Validate date
  if (date) {
    const recordDate = new Date(date);
    if (isNaN(recordDate.getTime())) {
      errors.date = 'Invalid date format';
    } else if (recordDate > new Date()) {
      errors.date = 'Date cannot be in the future';
    }
  }
  
  // Type-specific validations
  switch (type) {
    case 'blood_pressure':
      const bpCheck = validateBloodPressure(systolic, diastolic);
      if (!bpCheck.isValid) errors.bloodPressure = bpCheck.error;
      break;
      
    case 'heart_rate':
      const hrCheck = validateHeartRate(value);
      if (!hrCheck.isValid) errors.heartRate = hrCheck.error;
      break;
      
    case 'blood_sugar':
      const bsCheck = validateBloodSugar(value);
      if (!bsCheck.isValid) errors.bloodSugar = bsCheck.error;
      break;
      
    case 'weight':
      const weightCheck = validateWeight(value, true);
      if (!weightCheck.isValid) errors.weight = weightCheck.error;
      break;
      
    case 'temperature':
      const tempCheck = validateTemperature(value);
      if (!tempCheck.isValid) errors.temperature = tempCheck.error;
      break;
      
    default:
      if (!value && !systolic && !diastolic) {
        errors.value = 'Value is required';
      }
  }
  
  // Validate notes if provided
  if (notes) {
    const notesCheck = validateLength(notes, 0, 500, 'Notes');
    if (!notesCheck.isValid) errors.notes = notesCheck.error;
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Validate form data against schema
 * @param {object} formData - Form data to validate
 * @param {object} schema - Validation schema
 * @returns {object} Validation result
 */
export const validateFormSchema = (formData, schema) => {
  const errors = {};
  
  for (const [fieldName, rules] of Object.entries(schema)) {
    const value = formData[fieldName];
    
    for (const rule of rules) {
      const { validator, message, ...options } = rule;
      
      let result;
      switch (validator) {
        case 'required':
          result = validateRequired(value, fieldName);
          break;
        case 'email':
          result = validateEmail(value);
          break;
        case 'phone':
          result = validatePhone(value, options.required);
          break;
        case 'password':
          result = validatePassword(value, options);
          break;
        case 'length':
          result = validateLength(value, options.min, options.max, fieldName);
          break;
        case 'pattern':
          result = validatePattern(value, options.pattern, message);
          break;
        default:
          result = { isValid: true, error: null };
      }
      
      if (!result.isValid) {
        errors[fieldName] = message || result.error;
        break; // Stop at first error for this field
      }
    }
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// ================================
// EXPORT ALL VALIDATORS
// ================================

export default {
  // Basic validators
  validateRequired,
  validateLength,
  validatePattern,
  
  // Personal information
  validateName,
  validateEmail,
  validatePhone,
  validatePassword,
  validatePasswordConfirmation,
  
  // Health-specific
  validateDateOfBirth,
  validateBloodGroup,
  validateHeight,
  validateWeight,
  validateBloodPressure,
  validateHeartRate,
  validateBloodSugar,
  validateTemperature,
  
  // Medical information
  validateMedicalSpecialty,
  validateMedication,
  validateAllergy,
  validateInsurance,
  
  // Appointments
  validateAppointmentDate,
  validateAppointmentTime,
  
  // File uploads
  validateFileUpload,
  
  // Compound validators
  validateUserProfile,
  validateHealthRecord,
  validateFormSchema
};
