import { 
  HEALTH_METRICS, 
  VALIDATION, 
  DATE_FORMATS, 
  SYMPTOM_SEVERITY,
  EMERGENCY_LEVELS,
  HEALTH_RISK_LEVELS,
  PAIN_SCALE,
  BMI_CATEGORIES,
  CHART_COLORS,
  DEFAULT_VALUES
} from './constants';

// ================================
// DATE & TIME UTILITIES
// ================================

/**
 * Format date to display format
 * @param {Date|string} date - Date to format
 * @param {string} format - Format string (default: 'MMM dd, yyyy')
 * @returns {string} Formatted date string
 */
export const formatDate = (date, format = DATE_FORMATS.DISPLAY) => {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) return '';
  
  const options = {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  };
  
  switch (format) {
    case 'short':
      return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    case 'long':
      return dateObj.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    case 'time':
      return dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    case 'datetime':
      return dateObj.toLocaleString('en-US', options);
    default:
      return dateObj.toLocaleDateString('en-US');
  }
};

/**
 * Get relative time (e.g., "2 hours ago", "3 days ago")
 * @param {Date|string} date - Date to compare
 * @returns {string} Relative time string
 */
export const getRelativeTime = (date) => {
  if (!date) return '';
  
  const now = new Date();
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const diffInSeconds = Math.floor((now - dateObj) / 1000);
  
  const intervals = [
    { label: 'year', seconds: 31536000 },
    { label: 'month', seconds: 2592000 },
    { label: 'week', seconds: 604800 },
    { label: 'day', seconds: 86400 },
    { label: 'hour', seconds: 3600 },
    { label: 'minute', seconds: 60 }
  ];
  
  for (const interval of intervals) {
    const count = Math.floor(diffInSeconds / interval.seconds);
    if (count >= 1) {
      return `${count} ${interval.label}${count > 1 ? 's' : ''} ago`;
    }
  }
  
  return 'Just now';
};

/**
 * Calculate age from date of birth
 * @param {Date|string} dateOfBirth - Date of birth
 * @returns {number} Age in years
 */
export const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return 0;
  
  const today = new Date();
  const birthDate = typeof dateOfBirth === 'string' ? new Date(dateOfBirth) : dateOfBirth;
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

/**
 * Check if date is today
 * @param {Date|string} date - Date to check
 * @returns {boolean} True if date is today
 */
export const isToday = (date) => {
  if (!date) return false;
  
  const today = new Date();
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  return today.toDateString() === dateObj.toDateString();
};

/**
 * Get date range for periods (last 7 days, 30 days, etc.)
 * @param {string} period - Period type ('7d', '30d', '90d', '1y')
 * @returns {object} Object with start and end dates
 */
export const getDateRange = (period) => {
  const end = new Date();
  const start = new Date();
  
  switch (period) {
    case '7d':
      start.setDate(start.getDate() - 7);
      break;
    case '30d':
      start.setDate(start.getDate() - 30);
      break;
    case '90d':
      start.setDate(start.getDate() - 90);
      break;
    case '1y':
      start.setFullYear(start.getFullYear() - 1);
      break;
    default:
      start.setDate(start.getDate() - 30);
  }
  
  return { start, end };
};

// ================================
// HEALTH CALCULATIONS
// ================================

/**
 * Calculate BMI (Body Mass Index)
 * @param {number} weight - Weight in kg
 * @param {number} height - Height in cm
 * @returns {object} BMI value and category
 */
export const calculateBMI = (weight, height) => {
  if (!weight || !height || weight <= 0 || height <= 0) {
    return { value: null, category: null, risk: null };
  }
  
  const heightInMeters = height / 100;
  const bmi = weight / (heightInMeters * heightInMeters);
  const bmiValue = Math.round(bmi * 10) / 10;
  
  let category, risk, color;
  
  if (bmiValue < 18.5) {
    category = 'Underweight';
    risk = 'low';
    color = CHART_COLORS.INFO;
  } else if (bmiValue < 25) {
    category = 'Normal';
    risk = 'low';
    color = CHART_COLORS.SUCCESS;
  } else if (bmiValue < 30) {
    category = 'Overweight';
    risk = 'moderate';
    color = CHART_COLORS.WARNING;
  } else {
    category = 'Obese';
    risk = 'high';
    color = CHART_COLORS.DANGER;
  }
  
  return {
    value: bmiValue,
    category,
    risk,
    color
  };
};

/**
 * Analyze blood pressure readings
 * @param {number} systolic - Systolic pressure
 * @param {number} diastolic - Diastolic pressure
 * @returns {object} Analysis results
 */
export const analyzeBloodPressure = (systolic, diastolic) => {
  if (!systolic || !diastolic) {
    return { category: null, risk: null, color: null, recommendation: null };
  }
  
  let category, risk, color, recommendation;
  
  if (systolic >= 180 || diastolic >= 120) {
    category = 'Hypertensive Crisis';
    risk = 'critical';
    color = CHART_COLORS.DANGER;
    recommendation = 'Seek emergency medical attention immediately';
  } else if (systolic >= 140 || diastolic >= 90) {
    category = 'High Blood Pressure (Stage 2)';
    risk = 'high';
    color = CHART_COLORS.DANGER;
    recommendation = 'Consult your doctor about medication and lifestyle changes';
  } else if (systolic >= 130 || diastolic >= 80) {
    category = 'High Blood Pressure (Stage 1)';
    risk = 'moderate';
    color = CHART_COLORS.WARNING;
    recommendation = 'Lifestyle changes and regular monitoring recommended';
  } else if (systolic >= 120 && diastolic < 80) {
    category = 'Elevated';
    risk = 'moderate';
    color = CHART_COLORS.WARNING;
    recommendation = 'Focus on heart-healthy lifestyle changes';
  } else {
    category = 'Normal';
    risk = 'low';
    color = CHART_COLORS.SUCCESS;
    recommendation = 'Maintain healthy lifestyle habits';
  }
  
  return {
    category,
    risk,
    color,
    recommendation,
    systolic,
    diastolic
  };
};

/**
 * Analyze heart rate
 * @param {number} heartRate - Heart rate in BPM
 * @param {number} age - Age in years
 * @returns {object} Analysis results
 */
export const analyzeHeartRate = (heartRate, age = 30) => {
  if (!heartRate || heartRate <= 0) {
    return { category: null, risk: null, color: null };
  }
  
  let category, risk, color;
  
  if (heartRate < 60) {
    category = 'Bradycardia (Low)';
    risk = 'moderate';
    color = CHART_COLORS.WARNING;
  } else if (heartRate > 100) {
    category = 'Tachycardia (High)';
    risk = 'moderate';
    color = CHART_COLORS.WARNING;
  } else {
    category = 'Normal';
    risk = 'low';
    color = CHART_COLORS.SUCCESS;
  }
  
  // Calculate target heart rate zones
  const maxHeartRate = 220 - age;
  const targetZoneLow = Math.round(maxHeartRate * 0.5);
  const targetZoneHigh = Math.round(maxHeartRate * 0.85);
  
  return {
    category,
    risk,
    color,
    targetZone: `${targetZoneLow} - ${targetZoneHigh} BPM`,
    maxHeartRate
  };
};

/**
 * Analyze blood sugar levels
 * @param {number} value - Blood sugar value in mg/dL
 * @param {string} type - 'fasting' or 'random'
 * @returns {object} Analysis results
 */
export const analyzeBloodSugar = (value, type = 'random') => {
  if (!value || value <= 0) {
    return { category: null, risk: null, color: null };
  }
  
  let category, risk, color, recommendation;
  
  if (type === 'fasting') {
    if (value < 70) {
      category = 'Low';
      risk = 'moderate';
      color = CHART_COLORS.WARNING;
      recommendation = 'Monitor for hypoglycemia symptoms';
    } else if (value <= 100) {
      category = 'Normal';
      risk = 'low';
      color = CHART_COLORS.SUCCESS;
      recommendation = 'Maintain healthy diet and exercise';
    } else if (value <= 125) {
      category = 'Prediabetes';
      risk = 'moderate';
      color = CHART_COLORS.WARNING;
      recommendation = 'Lifestyle changes recommended';
    } else {
      category = 'Diabetes';
      risk = 'high';
      color = CHART_COLORS.DANGER;
      recommendation = 'Consult healthcare provider';
    }
  } else {
    if (value < 70) {
      category = 'Low';
      risk = 'moderate';
      color = CHART_COLORS.WARNING;
      recommendation = 'Monitor for hypoglycemia symptoms';
    } else if (value <= 140) {
      category = 'Normal';
      risk = 'low';
      color = CHART_COLORS.SUCCESS;
      recommendation = 'Continue healthy lifestyle';
    } else if (value <= 200) {
      category = 'Prediabetes';
      risk = 'moderate';
      color = CHART_COLORS.WARNING;
      recommendation = 'Consider lifestyle modifications';
    } else {
      category = 'Diabetes';
      risk = 'high';
      color = CHART_COLORS.DANGER;
      recommendation = 'Seek medical attention';
    }
  }
  
  return {
    category,
    risk,
    color,
    recommendation,
    value,
    type
  };
};

/**
 * Calculate health risk score based on multiple factors
 * @param {object} healthData - Health data object
 * @returns {object} Risk score and level
 */
export const calculateHealthRiskScore = (healthData) => {
  let score = 0;
  let factors = [];
  
  const {
    age,
    bmi,
    systolicBP,
    diastolicBP,
    heartRate,
    bloodSugar,
    smokingStatus,
    exerciseFrequency,
    medicalConditions = []
  } = healthData;
  
  // Age factor
  if (age > 65) {
    score += 20;
    factors.push('Advanced age');
  } else if (age > 45) {
    score += 10;
    factors.push('Middle age');
  }
  
  // BMI factor
  if (bmi > 30) {
    score += 15;
    factors.push('Obesity');
  } else if (bmi > 25) {
    score += 8;
    factors.push('Overweight');
  }
  
  // Blood pressure factor
  if (systolicBP > 140 || diastolicBP > 90) {
    score += 20;
    factors.push('High blood pressure');
  } else if (systolicBP > 130 || diastolicBP > 80) {
    score += 10;
    factors.push('Elevated blood pressure');
  }
  
  // Heart rate factor
  if (heartRate > 100 || heartRate < 60) {
    score += 5;
    factors.push('Abnormal heart rate');
  }
  
  // Blood sugar factor
  if (bloodSugar > 126) {
    score += 15;
    factors.push('High blood sugar');
  } else if (bloodSugar > 100) {
    score += 8;
    factors.push('Elevated blood sugar');
  }
  
  // Lifestyle factors
  if (smokingStatus === 'current') {
    score += 25;
    factors.push('Smoking');
  } else if (smokingStatus === 'former') {
    score += 5;
    factors.push('Former smoking');
  }
  
  if (exerciseFrequency === 'never') {
    score += 10;
    factors.push('Sedentary lifestyle');
  } else if (exerciseFrequency === 'rarely') {
    score += 5;
    factors.push('Low physical activity');
  }
  
  // Medical conditions
  const highRiskConditions = ['diabetes', 'heart_disease', 'stroke', 'cancer'];
  const moderateRiskConditions = ['hypertension', 'high_cholesterol', 'asthma'];
  
  highRiskConditions.forEach(condition => {
    if (medicalConditions.includes(condition)) {
      score += 20;
      factors.push(condition.replace('_', ' '));
    }
  });
  
  moderateRiskConditions.forEach(condition => {
    if (medicalConditions.includes(condition)) {
      score += 10;
      factors.push(condition.replace('_', ' '));
    }
  });
  
  // Determine risk level
  let riskLevel, color, recommendation;
  
  if (score <= 30) {
    riskLevel = 'Low';
    color = CHART_COLORS.SUCCESS;
    recommendation = 'Continue healthy lifestyle habits';
  } else if (score <= 60) {
    riskLevel = 'Moderate';
    color = CHART_COLORS.WARNING;
    recommendation = 'Consider lifestyle improvements';
  } else if (score <= 80) {
    riskLevel = 'High';
    color = CHART_COLORS.DANGER;
    recommendation = 'Consult healthcare provider';
  } else {
    riskLevel = 'Very High';
    color = CHART_COLORS.DANGER;
    recommendation = 'Immediate medical consultation recommended';
  }
  
  return {
    score: Math.min(score, 100),
    riskLevel,
    color,
    factors,
    recommendation
  };
};

// ================================
// DATA FORMATTING & VALIDATION
// ================================

/**
 * Format phone number
 * @param {string} phoneNumber - Raw phone number
 * @returns {string} Formatted phone number
 */
export const formatPhoneNumber = (phoneNumber) => {
  if (!phoneNumber) return '';
  
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  } else if (cleaned.length === 11 && cleaned[0] === '1') {
    return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  
  return phoneNumber;
};

/**
 * Validate email address
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid
 */
export const isValidEmail = (email) => {
  return VALIDATION.EMAIL_REGEX.test(email);
};

/**
 * Validate phone number
 * @param {string} phone - Phone number to validate
 * @returns {boolean} True if valid
 */
export const isValidPhone = (phone) => {
  if (!phone) return false;
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length >= 10 && cleaned.length <= 15;
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {object} Validation result with score and feedback
 */
export const validatePasswordStrength = (password) => {
  if (!password) return { score: 0, feedback: ['Password is required'], isValid: false };
  
  let score = 0;
  const feedback = [];
  
  // Length check
  if (password.length >= 8) {
    score += 1;
  } else {
    feedback.push('At least 8 characters');
  }
  
  // Uppercase check
  if (/[A-Z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('One uppercase letter');
  }
  
  // Lowercase check
  if (/[a-z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('One lowercase letter');
  }
  
  // Number check
  if (/\d/.test(password)) {
    score += 1;
  } else {
    feedback.push('One number');
  }
  
  // Special character check
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    score += 1;
  } else {
    feedback.push('One special character');
  }
  
  return {
    score,
    feedback,
    isValid: score >= 4,
    strength: score <= 2 ? 'Weak' : score <= 3 ? 'Medium' : score <= 4 ? 'Strong' : 'Very Strong'
  };
};

// ================================
// TEXT & STRING UTILITIES
// ================================

/**
 * Capitalize first letter of each word
 * @param {string} text - Text to capitalize
 * @returns {string} Capitalized text
 */
export const capitalizeWords = (text) => {
  if (!text) return '';
  return text.replace(/\w\S*/g, (txt) => 
    txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
  );
};

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

/**
 * Generate initials from name
 * @param {string} name - Full name
 * @returns {string} Initials
 */
export const getInitials = (name) => {
  if (!name) return '';
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .join('')
    .substring(0, 2);
};

/**
 * Format file size
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// ================================
// ARRAY & OBJECT UTILITIES
// ================================

/**
 * Deep clone an object
 * @param {object} obj - Object to clone
 * @returns {object} Cloned object
 */
export const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(item => deepClone(item));
  
  const cloned = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      cloned[key] = deepClone(obj[key]);
    }
  }
  return cloned;
};

/**
 * Group array by key
 * @param {array} array - Array to group
 * @param {string} key - Key to group by
 * @returns {object} Grouped object
 */
export const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const group = item[key];
    result[group] = result[group] || [];
    result[group].push(item);
    return result;
  }, {});
};

/**
 * Sort array by date
 * @param {array} array - Array to sort
 * @param {string} dateField - Date field name
 * @param {string} order - 'asc' or 'desc'
 * @returns {array} Sorted array
 */
export const sortByDate = (array, dateField, order = 'desc') => {
  return [...array].sort((a, b) => {
    const dateA = new Date(a[dateField]);
    const dateB = new Date(b[dateField]);
    return order === 'desc' ? dateB - dateA : dateA - dateB;
  });
};

/**
 * Remove duplicates from array
 * @param {array} array - Array with duplicates
 * @param {string} key - Key to check for uniqueness (optional)
 * @returns {array} Array without duplicates
 */
export const removeDuplicates = (array, key = null) => {
  if (!key) {
    return [...new Set(array)];
  }
  
  const seen = new Set();
  return array.filter(item => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
};

// ================================
// HEALTH DATA UTILITIES
// ================================

/**
 * Generate health summary from records
 * @param {array} healthRecords - Array of health records
 * @returns {object} Health summary
 */
export const generateHealthSummary = (healthRecords) => {
  if (!healthRecords || healthRecords.length === 0) {
    return {
      totalRecords: 0,
      averageBP: null,
      averageHeartRate: null,
      latestBMI: null,
      riskFactors: []
    };
  }
  
  const bpRecords = healthRecords.filter(record => record.type === 'blood_pressure');
  const hrRecords = healthRecords.filter(record => record.type === 'heart_rate');
  const weightRecords = healthRecords.filter(record => record.type === 'weight');
  
  // Calculate averages
  const averageBP = bpRecords.length > 0 ? {
    systolic: Math.round(bpRecords.reduce((sum, r) => sum + r.systolic, 0) / bpRecords.length),
    diastolic: Math.round(bpRecords.reduce((sum, r) => sum + r.diastolic, 0) / bpRecords.length)
  } : null;
  
  const averageHeartRate = hrRecords.length > 0 
    ? Math.round(hrRecords.reduce((sum, r) => sum + r.value, 0) / hrRecords.length)
    : null;
  
  // Get latest BMI
  const latestWeight = weightRecords.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  const latestBMI = latestWeight ? calculateBMI(latestWeight.value, latestWeight.height) : null;
  
  // Identify risk factors
  const riskFactors = [];
  if (averageBP && (averageBP.systolic > 130 || averageBP.diastolic > 80)) {
    riskFactors.push('Elevated Blood Pressure');
  }
  if (averageHeartRate && (averageHeartRate > 100 || averageHeartRate < 60)) {
    riskFactors.push('Abnormal Heart Rate');
  }
  if (latestBMI && latestBMI.risk !== 'low') {
    riskFactors.push(`BMI: ${latestBMI.category}`);
  }
  
  return {
    totalRecords: healthRecords.length,
    averageBP,
    averageHeartRate,
    latestBMI,
    riskFactors,
    lastUpdate: healthRecords[0]?.date
  };
};

/**
 * Calculate medication adherence
 * @param {array} medicationLogs - Array of medication logs
 * @param {number} prescribedDoses - Number of prescribed doses
 * @returns {object} Adherence statistics
 */
export const calculateMedicationAdherence = (medicationLogs, prescribedDoses) => {
  if (!medicationLogs || medicationLogs.length === 0 || !prescribedDoses) {
    return { percentage: 0, status: 'No data', color: CHART_COLORS.GRAY };
  }
  
  const takenDoses = medicationLogs.filter(log => log.taken).length;
  const percentage = Math.round((takenDoses / prescribedDoses) * 100);
  
  let status, color;
  if (percentage >= 95) {
    status = 'Excellent';
    color = CHART_COLORS.SUCCESS;
  } else if (percentage >= 80) {
    status = 'Good';
    color = CHART_COLORS.PRIMARY;
  } else if (percentage >= 60) {
    status = 'Fair';
    color = CHART_COLORS.WARNING;
  } else {
    status = 'Poor';
    color = CHART_COLORS.DANGER;
  }
  
  return {
    percentage,
    takenDoses,
    prescribedDoses,
    status,
    color
  };
};

// ================================
// LOCATION & DISTANCE UTILITIES
// ================================

/**
 * Calculate distance between two coordinates
 * @param {number} lat1 - Latitude 1
 * @param {number} lon1 - Longitude 1
 * @param {number} lat2 - Latitude 2
 * @param {number} lon2 - Longitude 2
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c;
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
};

/**
 * Get current user location
 * @returns {Promise} Promise that resolves with coordinates
 */
export const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  });
};

// ================================
// CHART & VISUALIZATION UTILITIES
// ================================

/**
 * Prepare data for blood pressure chart
 * @param {array} bpRecords - Blood pressure records
 * @param {number} days - Number of days to show
 * @returns {object} Chart data
 */
export const prepareBPChartData = (bpRecords, days = 30) => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const filteredRecords = bpRecords.filter(record => {
    const recordDate = new Date(record.date);
    return recordDate >= startDate && recordDate <= endDate;
  });
  
  const sortedRecords = sortByDate(filteredRecords, 'date', 'asc');
  
  return {
    labels: sortedRecords.map(record => formatDate(record.date, 'short')),
    datasets: [
      {
        label: 'Systolic',
        data: sortedRecords.map(record => record.systolic),
        borderColor: CHART_COLORS.DANGER,
        backgroundColor: CHART_COLORS.LIGHT_RED,
        tension: 0.1
      },
      {
        label: 'Diastolic',
        data: sortedRecords.map(record => record.diastolic),
        borderColor: CHART_COLORS.PRIMARY,
        backgroundColor: CHART_COLORS.LIGHT_BLUE,
        tension: 0.1
      }
    ]
  };
};

/**
 * Generate color based on value and thresholds
 * @param {number} value - Value to evaluate
 * @param {object} thresholds - Threshold object with ranges
 * @returns {string} Color code
 */
export const getColorByValue = (value, thresholds) => {
  if (!value || !thresholds) return CHART_COLORS.GRAY;
  
  if (value >= thresholds.critical) return CHART_COLORS.DANGER;
  if (value >= thresholds.high) return CHART_COLORS.WARNING;
  if (value >= thresholds.normal) return CHART_COLORS.SUCCESS;
  return CHART_COLORS.INFO;
};

// ================================
// API & ERROR HANDLING UTILITIES
// ================================

/**
 * Handle API errors consistently
 * @param {Error} error - Error object
 * @returns {object} Formatted error response
 */
export const handleAPIError = (error) => {
  console.error('API Error:', error);
  
  if (error.response) {
    // Server responded with error status
    return {
      message: error.response.data?.message || 'Server error occurred',
      status: error.response.status,
      type: 'server_error'
    };
  } else if (error.request) {
    // Request was made but no response
    return {
      message: 'Network error. Please check your connection.',
      status: 0,
      type: 'network_error'
    };
  } else {
    // Something else happened
    return {
      message: error.message || 'An unexpected error occurred',
      status: 0,
      type: 'unknown_error'
    };
  }
};

/**
 * Debounce function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Retry function with exponential backoff
 * @param {Function} fn - Function to retry
 * @param {number} maxRetries - Maximum retry attempts
 * @param {number} delay - Initial delay in milliseconds
 * @returns {Promise} Promise that resolves with function result
 */
export const retryWithBackoff = async (fn, maxRetries = 3, delay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
    }
  }
};

// ================================
// STORAGE UTILITIES
// ================================

/**
 * Safe localStorage operations
 */
export const storage = {
  get: (key, defaultValue = null) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return defaultValue;
    }
  },
  
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Error writing to localStorage:', error);
      return false;
    }
  },
  
  remove: (key) => {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Error removing from localStorage:', error);
      return false;
    }
  },
  
  clear: () => {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Error clearing localStorage:', error);
      return false;
    }
  }
};

// ================================
// EXPORT DEFAULT HELPERS OBJECT
// ================================

export default {
  // Date & Time
  formatDate,
  getRelativeTime,
  calculateAge,
  isToday,
  getDateRange,
  
  // Health Calculations
  calculateBMI,
  analyzeBloodPressure,
  analyzeHeartRate,
  analyzeBloodSugar,
  calculateHealthRiskScore,
  
  // Data Formatting & Validation
  formatPhoneNumber,
  isValidEmail,
  isValidPhone,
  validatePasswordStrength,
  
  // Text & String Utilities
  capitalizeWords,
  truncateText,
  getInitials,
  formatFileSize,
  
  // Array & Object Utilities
  deepClone,
  groupBy,
  sortByDate,
  removeDuplicates,
  
  // Health Data Utilities
  generateHealthSummary,
  calculateMedicationAdherence,
  
  // Location & Distance
  calculateDistance,
  getCurrentLocation,
  
  // Chart & Visualization
  prepareBPChartData,
  getColorByValue,
  
  // API & Error Handling
  handleAPIError,
  debounce,
  retryWithBackoff,
  
  // Storage
  storage
};
