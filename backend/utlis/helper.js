// backend/utils/helpers.js

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { format, parseISO, differenceInYears, differenceInDays, addDays, isValid } = require('date-fns');
const validator = require('validator');
const { VITAL_RANGES, BMI_CATEGORIES, HEALTH_STATUS, TIME_FORMATS } = require('./constants');

/**
 * =================
 * PASSWORD UTILITIES
 * =================
 */

/**
 * Hash password using bcrypt
 * @param {string} password - Plain text password
 * @returns {Promise<string>} - Hashed password
 */
const hashPassword = async (password) => {
  try {
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    return await bcrypt.hash(password, saltRounds);
  } catch (error) {
    throw new Error('Password hashing failed');
  }
};

/**
 * Compare password with hash
 * @param {string} password - Plain text password
 * @param {string} hash - Hashed password
 * @returns {Promise<boolean>} - Match result
 */
const comparePassword = async (password, hash) => {
  try {
    return await bcrypt.compare(password, hash);
  } catch (error) {
    return false;
  }
};

/**
 * Generate random password
 * @param {number} length - Password length (default: 12)
 * @returns {string} - Generated password
 */
const generatePassword = (length = 12) => {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  
  // Ensure at least one character from each required set
  password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]; // Uppercase
  password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]; // Lowercase
  password += '0123456789'[Math.floor(Math.random() * 10)]; // Number
  password += '!@#$%^&*'[Math.floor(Math.random() * 8)]; // Special character
  
  // Fill remaining length
  for (let i = password.length; i < length; i++) {
    password += charset[Math.floor(Math.random() * charset.length)];
  }
  
  // Shuffle password
  return password.split('').sort(() => Math.random() - 0.5).join('');
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {object} - Validation result with score and feedback
 */
const validatePasswordStrength = (password) => {
  const result = {
    score: 0,
    feedback: [],
    isValid: false
  };

  if (!password) {
    result.feedback.push('Password is required');
    return result;
  }

  // Length check
  if (password.length < 8) {
    result.feedback.push('Password must be at least 8 characters long');
  } else if (password.length >= 12) {
    result.score += 25;
  } else {
    result.score += 15;
  }

  // Character variety checks
  if (/[a-z]/.test(password)) result.score += 15;
  else result.feedback.push('Password must contain lowercase letters');

  if (/[A-Z]/.test(password)) result.score += 15;
  else result.feedback.push('Password must contain uppercase letters');

  if (/[0-9]/.test(password)) result.score += 15;
  else result.feedback.push('Password must contain numbers');

  if (/[^a-zA-Z0-9]/.test(password)) result.score += 15;
  else result.feedback.push('Password must contain special characters');

  // Additional complexity checks
  if (password.length >= 16) result.score += 10;
  if (/[^a-zA-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) result.score += 5;

  // Common password patterns (reduce score)
  const commonPatterns = ['123', 'abc', 'password', 'qwerty', '111', '000'];
  const lowerPassword = password.toLowerCase();
  commonPatterns.forEach(pattern => {
    if (lowerPassword.includes(pattern)) {
      result.score -= 10;
      result.feedback.push(`Avoid common patterns like '${pattern}'`);
    }
  });

  result.score = Math.max(0, Math.min(100, result.score));
  result.isValid = result.score >= 60 && result.feedback.length === 0;

  return result;
};

/**
 * =================
 * TOKEN UTILITIES
 * =================
 */

/**
 * Generate JWT token
 * @param {object} payload - Token payload
 * @param {string} expiresIn - Token expiry (default: 24h)
 * @returns {string} - JWT token
 */
const generateToken = (payload, expiresIn = '24h') => {
  try {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
  } catch (error) {
    throw new Error('Token generation failed');
  }
};

/**
 * Verify JWT token
 * @param {string} token - JWT token
 * @returns {object} - Decoded token payload
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid token');
  }
};

/**
 * Generate random token
 * @param {number} length - Token length in bytes (default: 32)
 * @returns {string} - Random hex token
 */
const generateRandomToken = (length = 32) => {
  return crypto.randomBytes(length).toString('hex');
};

/**
 * Generate OTP
 * @param {number} length - OTP length (default: 6)
 * @returns {string} - Generated OTP
 */
const generateOTP = (length = 6) => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
};

/**
 * =================
 * HEALTH CALCULATIONS
 * =================
 */

/**
 * Calculate BMI
 * @param {number} weight - Weight in kg
 * @param {number} height - Height in cm
 * @returns {object} - BMI value and category
 */
const calculateBMI = (weight, height) => {
  if (!weight || !height || weight <= 0 || height <= 0) {
    return null;
  }

  const heightInMeters = height / 100;
  const bmi = weight / (heightInMeters * heightInMeters);
  const roundedBMI = Math.round(bmi * 10) / 10;

  let category = 'Unknown';
  if (roundedBMI < 18.5) category = 'Underweight';
  else if (roundedBMI < 25) category = 'Normal';
  else if (roundedBMI < 30) category = 'Overweight';
  else category = 'Obese';

  return {
    value: roundedBMI,
    category: category
  };
};

/**
 * Calculate age from date of birth
 * @param {Date|string} dateOfBirth - Date of birth
 * @returns {number} - Age in years
 */
const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  
  const dob = typeof dateOfBirth === 'string' ? parseISO(dateOfBirth) : dateOfBirth;
  if (!isValid(dob)) return null;
  
  return differenceInYears(new Date(), dob);
};

/**
 * Generate health score based on vital signs
 * @param {object} vitals - Vital signs object
 * @param {array} symptoms - Array of symptoms
 * @returns {number} - Health score (0-100)
 */
const generateHealthScore = (vitals = {}, symptoms = []) => {
  let score = 100;
  let penalties = 0;

  // Blood pressure penalty
  if (vitals.bloodPressure) {
    const { systolic, diastolic } = vitals.bloodPressure;
    if (systolic > 140 || diastolic > 90) penalties += 15;
    else if (systolic > 130 || diastolic > 80) penalties += 8;
    else if (systolic < 90 || diastolic < 60) penalties += 10;
  }

  // Heart rate penalty
  if (vitals.heartRate && vitals.heartRate.value) {
    const hr = vitals.heartRate.value;
    if (hr > 100 || hr < 60) penalties += 10;
    else if (hr > 90 || hr < 65) penalties += 5;
  }

  // Temperature penalty
  if (vitals.temperature && vitals.temperature.value) {
    const temp = vitals.temperature.value;
    if (temp > 38.0 || temp < 36.0) penalties += 12;
    else if (temp > 37.5) penalties += 6;
  }

  // BMI penalty
  if (vitals.bmi && vitals.bmi.value) {
    const bmi = vitals.bmi.value;
    if (bmi > 35 || bmi < 16) penalties += 15;
    else if (bmi > 30 || bmi < 18.5) penalties += 8;
    else if (bmi > 25) penalties += 3;
  }

  // Blood sugar penalty
  if (vitals.bloodSugar && vitals.bloodSugar.value) {
    const bs = vitals.bloodSugar.value;
    if (bs > 200 || bs < 70) penalties += 12;
    else if (bs > 140) penalties += 6;
  }

  // Oxygen saturation penalty
  if (vitals.oxygenSaturation && vitals.oxygenSaturation.value) {
    const oxygen = vitals.oxygenSaturation.value;
    if (oxygen < 90) penalties += 20;
    else if (oxygen < 95) penalties += 10;
  }

  // Symptoms penalty
  const severityMultiplier = {
    'severe': 8,
    'moderate': 5,
    'mild': 2
  };

  symptoms.forEach(symptom => {
    const severity = symptom.severity || 'mild';
    penalties += severityMultiplier[severity] || 2;
  });

  score = Math.max(0, Math.min(100, score - penalties));
  return Math.round(score);
};

/**
 * Analyze vital trends
 * @param {array} healthRecords - Array of health records
 * @returns {object} - Trend analysis
 */
const analyzeVitalTrends = (healthRecords) => {
  if (!healthRecords || healthRecords.length < 2) {
    return { insufficient_data: true };
  }

  const sortedRecords = healthRecords.sort((a, b) => 
    new Date(a.recordDate) - new Date(b.recordDate)
  );

  const trends = {};
  const vitals = ['bloodPressure', 'heartRate', 'weight', 'temperature', 'bloodSugar'];

  vitals.forEach(vital => {
    const values = sortedRecords
      .map(record => {
        if (vital === 'bloodPressure') {
          return record.vitals[vital]?.systolic || null;
        }
        return record.vitals[vital]?.value || null;
      })
      .filter(val => val !== null);

    if (values.length >= 2) {
      const first = values[0];
      const last = values[values.length - 1];
      const change = last - first;
      const percentChange = (change / first) * 100;

      let direction = 'stable';
      if (Math.abs(percentChange) > 5) {
        direction = change > 0 ? 'increasing' : 'decreasing';
      }

      trends[vital] = {
        direction,
        change: Math.round(change * 100) / 100,
        percentChange: Math.round(percentChange * 100) / 100,
        dataPoints: values.length
      };
    }
  });

  return trends;
};

/**
 * =================
 * DATE & TIME UTILITIES
 * =================
 */

/**
 * Format date for display
 * @param {Date|string} date - Date to format
 * @param {string} formatStr - Format string (default: 'dd MMM yyyy')
 * @returns {string} - Formatted date
 */
const formatDate = (date, formatStr = 'dd MMM yyyy') => {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(dateObj)) return '';
  
  return format(dateObj, formatStr);
};

/**
 * Format date and time for display
 * @param {Date|string} date - Date to format
 * @param {string} formatStr - Format string (default: 'dd MMM yyyy, HH:mm')
 * @returns {string} - Formatted date and time
 */
const formatDateTime = (date, formatStr = 'dd MMM yyyy, HH:mm') => {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(dateObj)) return '';
  
  return format(dateObj, formatStr);
};

/**
 * Get relative time (e.g., "2 hours ago")
 * @param {Date|string} date - Date to compare
 * @returns {string} - Relative time string
 */
const getRelativeTime = (date) => {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(dateObj)) return '';
  
  const now = new Date();
  const diffMs = now - dateObj;
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 30) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  
  return formatDate(dateObj);
};

/**
 * Check if date is in the future
 * @param {Date|string} date - Date to check
 * @returns {boolean} - True if date is in future
 */
const isFutureDate = (date) => {
  if (!date) return false;
  
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(dateObj)) return false;
  
  return dateObj > new Date();
};

/**
 * Add business days to a date
 * @param {Date} date - Starting date
 * @param {number} days - Number of business days to add
 * @returns {Date} - New date
 */
const addBusinessDays = (date, days) => {
  let result = new Date(date);
  let addedDays = 0;

  while (addedDays < days) {
    result = addDays(result, 1);
    // Skip weekends (Saturday = 6, Sunday = 0)
    if (result.getDay() !== 0 && result.getDay() !== 6) {
      addedDays++;
    }
  }

  return result;
};

/**
 * =================
 * VALIDATION UTILITIES
 * =================
 */

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} - Validation result
 */
const isValidEmail = (email) => {
  return validator.isEmail(email || '');
};

/**
 * Validate phone number (Indian format)
 * @param {string} phone - Phone number to validate
 * @returns {boolean} - Validation result
 */
const isValidPhone = (phone) => {
  const phoneRegex = /^[+]?[1-9][\d]{7,14}$/;
  return phoneRegex.test(phone || '');
};

/**
 * Validate Indian mobile number
 * @param {string} mobile - Mobile number to validate
 * @returns {boolean} - Validation result
 */
const isValidIndianMobile = (mobile) => {
  const indianMobileRegex = /^[6-9]\d{9}$/;
  return indianMobileRegex.test(mobile || '');
};

/**
 * Sanitize HTML input
 * @param {string} input - Input to sanitize
 * @returns {string} - Sanitized input
 */
const sanitizeHtml = (input) => {
  if (!input) return '';
  return validator.escape(input.toString());
};

/**
 * Validate and sanitize name
 * @param {string} name - Name to validate
 * @returns {object} - Validation result
 */
const validateName = (name) => {
  const result = { isValid: false, sanitized: '', errors: [] };
  
  if (!name) {
    result.errors.push('Name is required');
    return result;
  }

  const sanitized = name.trim().replace(/\s+/g, ' ');
  
  if (sanitized.length < 2) {
    result.errors.push('Name must be at least 2 characters long');
  }
  
  if (sanitized.length > 50) {
    result.errors.push('Name must not exceed 50 characters');
  }
  
  if (!/^[a-zA-Z\s.'-]+$/.test(sanitized)) {
    result.errors.push('Name can only contain letters, spaces, dots, apostrophes, and hyphens');
  }

  result.sanitized = sanitized;
  result.isValid = result.errors.length === 0;
  
  return result;
};

/**
 * =================
 * GEOGRAPHIC UTILITIES
 * =================
 */

/**
 * Calculate distance between two coordinates (Haversine formula)
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} - Distance in kilometers
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of Earth in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
};

/**
 * Convert degrees to radians
 * @param {number} degrees - Degrees to convert
 * @returns {number} - Radians
 */
const toRadians = (degrees) => {
  return degrees * (Math.PI / 180);
};

/**
 * Get coordinates from address (placeholder for geocoding service)
 * @param {string} address - Address to geocode
 * @returns {Promise<object>} - Coordinates
 */
const geocodeAddress = async (address) => {
  // This would integrate with Google Maps API, MapBox, or similar service
  // For now, return placeholder
  return {
    latitude: 0,
    longitude: 0,
    formatted_address: address
  };
};

/**
 * =================
 * FILE UTILITIES
 * =================
 */

/**
 * Get file extension from filename
 * @param {string} filename - Filename
 * @returns {string} - File extension
 */
const getFileExtension = (filename) => {
  if (!filename) return '';
  return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2);
};

/**
 * Generate unique filename
 * @param {string} originalName - Original filename
 * @returns {string} - Unique filename
 */
const generateUniqueFilename = (originalName) => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  const extension = getFileExtension(originalName);
  return `${timestamp}_${random}.${extension}`;
};

/**
 * Convert bytes to human readable format
 * @param {number} bytes - Bytes
 * @param {number} decimals - Decimal places (default: 2)
 * @returns {string} - Human readable size
 */
const formatFileSize = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

/**
 * =================
 * STRING UTILITIES
 * =================
 */

/**
 * Capitalize first letter of each word
 * @param {string} str - String to capitalize
 * @returns {string} - Capitalized string
 */
const capitalizeWords = (str) => {
  if (!str) return '';
  return str.replace(/\w\S*/g, (txt) =>
    txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
  );
};

/**
 * Generate slug from string
 * @param {string} str - String to convert
 * @returns {string} - Slug
 */
const generateSlug = (str) => {
  if (!str) return '';
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
};

/**
 * Truncate string with ellipsis
 * @param {string} str - String to truncate
 * @param {number} length - Maximum length
 * @returns {string} - Truncated string
 */
const truncateString = (str, length = 100) => {
  if (!str) return '';
  if (str.length <= length) return str;
  return str.substring(0, length).trim() + '...';
};

/**
 * Remove special characters and keep only alphanumeric
 * @param {string} str - String to clean
 * @returns {string} - Cleaned string
 */
const removeSpecialChars = (str) => {
  if (!str) return '';
  return str.replace(/[^a-zA-Z0-9\s]/g, '').trim();
};

/**
 * =================
 * ARRAY UTILITIES
 * =================
 */

/**
 * Remove duplicates from array
 * @param {array} arr - Array with duplicates
 * @returns {array} - Array without duplicates
 */
const removeDuplicates = (arr) => {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr)];
};

/**
 * Chunk array into smaller arrays
 * @param {array} arr - Array to chunk
 * @param {number} size - Chunk size
 * @returns {array} - Array of chunks
 */
const chunkArray = (arr, size) => {
  if (!Array.isArray(arr)) return [];
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

/**
 * Shuffle array elements
 * @param {array} arr - Array to shuffle
 * @returns {array} - Shuffled array
 */
const shuffleArray = (arr) => {
  if (!Array.isArray(arr)) return [];
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/**
 * =================
 * NUMBER UTILITIES
 * =================
 */

/**
 * Format number with Indian number system (lakhs, crores)
 * @param {number} num - Number to format
 * @returns {string} - Formatted number
 */
const formatIndianNumber = (num) => {
  if (!num) return '0';
  return num.toLocaleString('en-IN');
};

/**
 * Generate random number within range
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} - Random number
 */
const randomNumber = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Round number to specified decimal places
 * @param {number} num - Number to round
 * @param {number} decimals - Decimal places
 * @returns {number} - Rounded number
 */
const roundToDecimals = (num, decimals = 2) => {
  return Math.round((num + Number.EPSILON) * Math.pow(10, decimals)) / Math.pow(10, decimals);
};

/**
 * =================
 * ERROR HANDLING UTILITIES
 * =================
 */

/**
 * Create standardized error response
 * @param {string} message - Error message
 * @param {string} code - Error code
 * @param {number} statusCode - HTTP status code
 * @param {object} details - Additional error details
 * @returns {object} - Error response object
 */
const createErrorResponse = (message, code = 'GENERAL_ERROR', statusCode = 500, details = {}) => {
  return {
    success: false,
    error: {
      message,
      code,
      statusCode,
      timestamp: new Date().toISOString(),
      ...details
    }
  };
};

/**
 * Create standardized success response
 * @param {any} data - Response data
 * @param {string} message - Success message
 * @param {object} meta - Additional metadata
 * @returns {object} - Success response object
 */
const createSuccessResponse = (data, message = 'Success', meta = {}) => {
  return {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
    ...meta
  };
};

/**
 * =================
 * MEDICAL UTILITIES
 * =================
 */

/**
 * Classify blood pressure
 * @param {number} systolic - Systolic pressure
 * @param {number} diastolic - Diastolic pressure
 * @returns {object} - BP classification
 */
const classifyBloodPressure = (systolic, diastolic) => {
  if (systolic < 90 || diastolic < 60) {
    return { category: 'Low', level: 'hypotension', color: 'blue' };
  } else if (systolic < 120 && diastolic < 80) {
    return { category: 'Normal', level: 'normal', color: 'green' };
  } else if (systolic < 130 && diastolic < 80) {
    return { category: 'Elevated', level: 'elevated', color: 'yellow' };
  } else if (systolic < 140 || diastolic < 90) {
    return { category: 'High Stage 1', level: 'hypertension_1', color: 'orange' };
  } else if (systolic < 180 || diastolic < 120) {
    return { category: 'High Stage 2', level: 'hypertension_2', color: 'red' };
  } else {
    return { category: 'Crisis', level: 'crisis', color: 'darkred' };
  }
};

/**
 * Get age group from age
 * @param {number} age - Age in years
 * @returns {string} - Age group
 */
const getAgeGroup = (age) => {
  if (age < 0) return 'Unknown';
  if (age <= 2) return 'Infant';
  if (age <= 12) return 'Child';
  if (age <= 17) return 'Teenager';
  if (age <= 64) return 'Adult';
  return 'Elderly';
};

/**
 * =================
 * EXPORT ALL HELPERS
 * =================
 */
module.exports = {
  // Password utilities
  hashPassword,
  comparePassword,
  generatePassword,
  validatePasswordStrength,
  
  // Token utilities
  generateToken,
  verifyToken,
  generateRandomToken,
  generateOTP,
  
  // Health calculations
  calculateBMI,
  calculateAge,
  generateHealthScore,
  analyzeVitalTrends,
  classifyBloodPressure,
  getAgeGroup,
  
  // Date & time utilities
  formatDate,
  formatDateTime,
  getRelativeTime,
  isFutureDate,
  addBusinessDays,
  
  // Validation utilities
  isValidEmail,
  isValidPhone,
  isValidIndianMobile,
  sanitizeHtml,
  validateName,
  
  // Geographic utilities
  calculateDistance,
  toRadians,
  geocodeAddress,
  
  // File utilities
  getFileExtension,
  generateUniqueFilename,
  formatFileSize,
  
  // String utilities
  capitalizeWords,
  generateSlug,
  truncateString,
  removeSpecialChars,
  
  // Array utilities
  removeDuplicates,
  chunkArray,
  shuffleArray,
  
  // Number utilities
  formatIndianNumber,
  randomNumber,
  roundToDecimals,
  
  // Error handling
  createErrorResponse,
  createSuccessResponse
};
