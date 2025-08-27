const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// JWT Configuration
const JWT_CONFIG = {
  // JWT Secret Keys (should be in environment variables)
  ACCESS_TOKEN_SECRET: process.env.JWT_ACCESS_SECRET || crypto.randomBytes(64).toString('hex'),
  REFRESH_TOKEN_SECRET: process.env.JWT_REFRESH_SECRET || crypto.randomBytes(64).toString('hex'),
  
  // Token Expiration Times
  ACCESS_TOKEN_EXPIRY: process.env.JWT_ACCESS_EXPIRY || '15m', // 15 minutes
  REFRESH_TOKEN_EXPIRY: process.env.JWT_REFRESH_EXPIRY || '7d', // 7 days
  
  // Token Options
  TOKEN_OPTIONS: {
    issuer: process.env.JWT_ISSUER || 'healthcare-ai-platform',
    audience: process.env.JWT_AUDIENCE || 'healthcare-users'
  }
};

// Password Configuration
const PASSWORD_CONFIG = {
  // Password Requirements
  MIN_LENGTH: 8,
  MAX_LENGTH: 128,
  REQUIRE_UPPERCASE: true,
  REQUIRE_LOWERCASE: true,
  REQUIRE_NUMBERS: true,
  REQUIRE_SYMBOLS: true,
  
  // Bcrypt Configuration
  SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12,
  
  // Password History
  PASSWORD_HISTORY_LIMIT: 5, // Remember last 5 passwords
  PASSWORD_RESET_EXPIRY: 3600000, // 1 hour in milliseconds
  
  // Account Lockout
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_TIME: 900000, // 15 minutes in milliseconds
  
  // Password Regex Pattern
  PASSWORD_REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/
};

// Session Configuration
const SESSION_CONFIG = {
  // Session Settings
  SESSION_SECRET: process.env.SESSION_SECRET || crypto.randomBytes(64).toString('hex'),
  SESSION_NAME: 'healthcareAI.sid',
  SESSION_MAX_AGE: 24 * 60 * 60 * 1000, // 24 hours
  
  // Cookie Settings
  COOKIE_SECURE: process.env.NODE_ENV === 'production',
  COOKIE_HTTP_ONLY: true,
  COOKIE_SAME_SITE: 'strict',
  
  // Session Store Configuration
  STORE_TYPE: process.env.SESSION_STORE || 'memory', // 'redis', 'mongo', 'memory'
  
  // Redis Configuration (if using Redis store)
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: process.env.REDIS_PORT || 6379,
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || '',
  REDIS_DB: process.env.REDIS_DB || 0
};

// OAuth Configuration
const OAUTH_CONFIG = {
  // Google OAuth
  GOOGLE: {
    CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/google/callback',
    SCOPE: ['profile', 'email', 'openid']
  },
  
  // Facebook OAuth
  FACEBOOK: {
    CLIENT_ID: process.env.FACEBOOK_CLIENT_ID,
    CLIENT_SECRET: process.env.FACEBOOK_CLIENT_SECRET,
    REDIRECT_URI: process.env.FACEBOOK_REDIRECT_URI || 'http://localhost:3000/auth/facebook/callback',
    SCOPE: ['email', 'public_profile']
  },
  
  // Microsoft OAuth
  MICROSOFT: {
    CLIENT_ID: process.env.MICROSOFT_CLIENT_ID,
    CLIENT_SECRET: process.env.MICROSOFT_CLIENT_SECRET,
    REDIRECT_URI: process.env.MICROSOFT_REDIRECT_URI || 'http://localhost:3000/auth/microsoft/callback',
    SCOPE: ['User.Read', 'profile', 'email']
  },
  
  // Apple OAuth
  APPLE: {
    CLIENT_ID: process.env.APPLE_CLIENT_ID,
    TEAM_ID: process.env.APPLE_TEAM_ID,
    KEY_ID: process.env.APPLE_KEY_ID,
    PRIVATE_KEY: process.env.APPLE_PRIVATE_KEY,
    REDIRECT_URI: process.env.APPLE_REDIRECT_URI || 'http://localhost:3000/auth/apple/callback',
    SCOPE: ['name', 'email']
  }
};

// Two-Factor Authentication Configuration
const TWO_FA_CONFIG = {
  // TOTP Configuration
  TOTP_WINDOW: 2, // Allow 2 time steps before/after current
  TOTP_STEP: 30, // 30 seconds time step
  TOTP_DIGITS: 6, // 6 digit codes
  TOTP_ALGORITHM: 'SHA1',
  
  // Service Name for TOTP
  SERVICE_NAME: 'Healthcare AI Platform',
  
  // SMS Configuration
  SMS_PROVIDER: process.env.SMS_PROVIDER || 'twilio', // 'twilio', 'aws-sns'
  
  // Twilio Configuration
  TWILIO: {
    ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
    AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
    FROM_NUMBER: process.env.TWILIO_FROM_NUMBER
  },
  
  // AWS SNS Configuration
  AWS_SNS: {
    ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
    SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
    REGION: process.env.AWS_REGION || 'us-east-1'
  },
  
  // Email Configuration for Email-based 2FA
  EMAIL_2FA_EXPIRY: 300000, // 5 minutes
  
  // Backup Codes
  BACKUP_CODES_COUNT: 10,
  BACKUP_CODE_LENGTH: 8
};

// Rate Limiting Configuration
const RATE_LIMIT_CONFIG = {
  // General API Rate Limiting
  GENERAL: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 100, // requests per window
    MESSAGE: 'Too many requests from this IP, please try again later.'
  },
  
  // Login Rate Limiting
  LOGIN: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 5, // login attempts per window
    MESSAGE: 'Too many login attempts from this IP, please try again later.',
    SKIP_SUCCESSFUL_REQUESTS: true
  },
  
  // Registration Rate Limiting
  REGISTER: {
    WINDOW_MS: 60 * 60 * 1000, // 1 hour
    MAX_REQUESTS: 3, // registration attempts per window
    MESSAGE: 'Too many registration attempts from this IP, please try again later.'
  },
  
  // Password Reset Rate Limiting
  PASSWORD_RESET: {
    WINDOW_MS: 60 * 60 * 1000, // 1 hour
    MAX_REQUESTS: 3, // password reset attempts per window
    MESSAGE: 'Too many password reset attempts from this IP, please try again later.'
  },
  
  // AI Consultation Rate Limiting
  AI_CONSULTATION: {
    WINDOW_MS: 60 * 60 * 1000, // 1 hour
    MAX_REQUESTS: 10, // AI consultations per window
    MESSAGE: 'AI consultation limit reached, please try again later.'
  }
};

// Security Headers Configuration
const SECURITY_HEADERS_CONFIG = {
  // CORS Configuration
  CORS: {
    ORIGIN: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
    METHODS: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    ALLOWED_HEADERS: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
    CREDENTIALS: true,
    MAX_AGE: 86400 // 24 hours
  },
  
  // CSP (Content Security Policy)
  CSP: {
    DIRECTIVES: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://api.gemini.com'],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
    }
  },
  
  // Other Security Headers
  HSTS: {
    MAX_AGE: 31536000, // 1 year
    INCLUDE_SUBDOMAINS: true,
    PRELOAD: true
  },
  
  X_FRAME_OPTIONS: 'DENY',
  X_CONTENT_TYPE_OPTIONS: 'nosniff',
  X_XSS_PROTECTION: '1; mode=block',
  REFERRER_POLICY: 'strict-origin-when-cross-origin'
};

// RBAC (Role-Based Access Control) Configuration
const RBAC_CONFIG = {
  // User Roles
  ROLES: {
    PATIENT: {
      name: 'patient',
      level: 1,
      permissions: [
        'read:own_profile',
        'update:own_profile',
        'read:own_health_records',
        'create:own_health_records',
        'update:own_health_records',
        'read:own_appointments',
        'create:own_appointments',
        'update:own_appointments',
        'use:ai_consultation',
        'read:own_prescriptions'
      ]
    },
    
    HEALTHCARE_PROVIDER: {
      name: 'healthcare_provider',
      level: 2,
      permissions: [
        'read:patient_profiles',
        'update:patient_profiles',
        'read:health_records',
        'create:health_records',
        'update:health_records',
        'read:appointments',
        'create:appointments',
        'update:appointments',
        'delete:appointments',
        'create:prescriptions',
        'update:prescriptions',
        'read:medical_knowledge',
        'create:treatment_outcomes',
        'update:treatment_outcomes'
      ]
    },
    
    HOSPITAL_ADMIN: {
      name: 'hospital_admin',
      level: 3,
      permissions: [
        'read:hospital_data',
        'update:hospital_data',
        'manage:doctors',
        'manage:appointments',
        'read:analytics',
        'manage:hospital_settings',
        'read:patient_data',
        'manage:staff'
      ]
    },
    
    SYSTEM_ADMIN: {
      name: 'system_admin',
      level: 4,
      permissions: [
        'manage:users',
        'manage:hospitals',
        'manage:system_settings',
        'read:system_analytics',
        'manage:medical_knowledge',
        'manage:treatments',
        'system:maintenance',
        'manage:permissions'
      ]
    },
    
    SUPER_ADMIN: {
      name: 'super_admin',
      level: 5,
      permissions: ['*'] // All permissions
    }
  },
  
  // Resource-based permissions
  RESOURCES: {
    PROFILE: ['read', 'update', 'delete'],
    HEALTH_RECORDS: ['read', 'create', 'update', 'delete'],
    APPOINTMENTS: ['read', 'create', 'update', 'delete'],
    PRESCRIPTIONS: ['read', 'create', 'update', 'delete'],
    AI_CONSULTATION: ['use'],
    MEDICAL_KNOWLEDGE: ['read', 'create', 'update', 'delete'],
    TREATMENTS: ['read', 'create', 'update', 'delete'],
    ANALYTICS: ['read'],
    SYSTEM: ['read', 'update', 'delete', 'maintenance']
  }
};

// API Key Configuration
const API_KEY_CONFIG = {
  // API Key Settings
  KEY_LENGTH: 32,
  KEY_PREFIX: 'hc_', // Healthcare platform prefix
  
  // API Key Types
  TYPES: {
    PUBLIC: {
      name: 'public',
      permissions: ['read:public_data'],
      rate_limit: 1000 // requests per hour
    },
    PRIVATE: {
      name: 'private',
      permissions: ['read:user_data', 'write:user_data'],
      rate_limit: 5000 // requests per hour
    },
    HOSPITAL: {
      name: 'hospital',
      permissions: ['read:patient_data', 'write:patient_data', 'manage:appointments'],
      rate_limit: 10000 // requests per hour
    },
    ADMIN: {
      name: 'admin',
      permissions: ['*'],
      rate_limit: 50000 // requests per hour
    }
  },
  
  // API Key Expiration
  DEFAULT_EXPIRY: 365 * 24 * 60 * 60 * 1000, // 1 year
  
  // API Key Rotation
  ROTATION_WARNING_DAYS: 30, // Warn 30 days before expiry
  AUTO_ROTATION: false
};

// Audit Configuration
const AUDIT_CONFIG = {
  // Enable/Disable Auditing
  ENABLED: process.env.AUDIT_ENABLED === 'true' || true,
  
  // Events to Audit
  EVENTS: {
    USER_LOGIN: true,
    USER_LOGOUT: true,
    USER_REGISTRATION: true,
    PASSWORD_CHANGE: true,
    PROFILE_UPDATE: true,
    HEALTH_RECORD_ACCESS: true,
    HEALTH_RECORD_UPDATE: true,
    APPOINTMENT_CREATE: true,
    APPOINTMENT_UPDATE: true,
    AI_CONSULTATION: true,
    PRESCRIPTION_CREATE: true,
    ADMIN_ACTION: true,
    SYSTEM_ERROR: true,
    SECURITY_VIOLATION: true
  },
  
  // Retention Period
  RETENTION_DAYS: 2555, // 7 years (healthcare compliance)
  
  // Log Levels
  LOG_LEVELS: {
    INFO: 'info',
    WARN: 'warn',
    ERROR: 'error',
    SECURITY: 'security'
  }
};

// Encryption Configuration
const ENCRYPTION_CONFIG = {
  // Field Encryption
  ALGORITHM: 'aes-256-gcm',
  KEY_LENGTH: 32,
  IV_LENGTH: 16,
  TAG_LENGTH: 16,
  
  // Encryption Key (should be in environment variable)
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || crypto.randomBytes(32),
  
  // Fields to Encrypt
  ENCRYPTED_FIELDS: [
    'personalInfo.ssn',
    'medicalInfo.medicalRecordNumber',
    'insurance.policyNumber',
    'insurance.memberId',
    'connectedDevices.apiCredentials.accessToken',
    'connectedDevices.apiCredentials.refreshToken',
    'authentication.twoFactorAuth.secret',
    'authentication.twoFactorAuth.backupCodes'
  ]
};

// Utility Functions
const AuthUtils = {
  /**
   * Generate JWT Access Token
   */
  generateAccessToken: (payload) => {
    return jwt.sign(
      payload,
      JWT_CONFIG.ACCESS_TOKEN_SECRET,
      {
        expiresIn: JWT_CONFIG.ACCESS_TOKEN_EXPIRY,
        issuer: JWT_CONFIG.TOKEN_OPTIONS.issuer,
        audience: JWT_CONFIG.TOKEN_OPTIONS.audience
      }
    );
  },

  /**
   * Generate JWT Refresh Token
   */
  generateRefreshToken: (payload) => {
    return jwt.sign(
      payload,
      JWT_CONFIG.REFRESH_TOKEN_SECRET,
      {
        expiresIn: JWT_CONFIG.REFRESH_TOKEN_EXPIRY,
        issuer: JWT_CONFIG.TOKEN_OPTIONS.issuer,
        audience: JWT_CONFIG.TOKEN_OPTIONS.audience
      }
    );
  },

  /**
   * Verify JWT Access Token
   */
  verifyAccessToken: (token) => {
    try {
      return jwt.verify(token, JWT_CONFIG.ACCESS_TOKEN_SECRET, {
        issuer: JWT_CONFIG.TOKEN_OPTIONS.issuer,
        audience: JWT_CONFIG.TOKEN_OPTIONS.audience
      });
    } catch (error) {
      throw new Error('Invalid access token');
    }
  },

  /**
   * Verify JWT Refresh Token
   */
  verifyRefreshToken: (token) => {
    try {
      return jwt.verify(token, JWT_CONFIG.REFRESH_TOKEN_SECRET, {
        issuer: JWT_CONFIG.TOKEN_OPTIONS.issuer,
        audience: JWT_CONFIG.TOKEN_OPTIONS.audience
      });
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  },

  /**
   * Generate Password Reset Token
   */
  generatePasswordResetToken: () => {
    return crypto.randomBytes(32).toString('hex');
  },

  /**
   * Generate Email Verification Token
   */
  generateEmailVerificationToken: () => {
    return crypto.randomBytes(32).toString('hex');
  },

  /**
   * Generate API Key
   */
  generateApiKey: (type = 'private') => {
    const randomBytes = crypto.randomBytes(API_KEY_CONFIG.KEY_LENGTH);
    const key = API_KEY_CONFIG.KEY_PREFIX + randomBytes.toString('hex');
    return key;
  },

  /**
   * Hash Password
   */
  hashPassword: async (password) => {
    const bcrypt = require('bcryptjs');
    return await bcrypt.hash(password, PASSWORD_CONFIG.SALT_ROUNDS);
  },

  /**
   * Compare Password
   */
  comparePassword: async (password, hashedPassword) => {
    const bcrypt = require('bcryptjs');
    return await bcrypt.compare(password, hashedPassword);
  },

  /**
   * Validate Password Strength
   */
  validatePassword: (password) => {
    const errors = [];

    if (password.length < PASSWORD_CONFIG.MIN_LENGTH) {
      errors.push(`Password must be at least ${PASSWORD_CONFIG.MIN_LENGTH} characters long`);
    }

    if (password.length > PASSWORD_CONFIG.MAX_LENGTH) {
      errors.push(`Password must be no more than ${PASSWORD_CONFIG.MAX_LENGTH} characters long`);
    }

    if (PASSWORD_CONFIG.REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (PASSWORD_CONFIG.REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (PASSWORD_CONFIG.REQUIRE_NUMBERS && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (PASSWORD_CONFIG.REQUIRE_SYMBOLS && !/[@$!%*?&]/.test(password)) {
      errors.push('Password must contain at least one special character (@$!%*?&)');
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  },

  /**
   * Generate 2FA Backup Codes
   */
  generateBackupCodes: (count = TWO_FA_CONFIG.BACKUP_CODES_COUNT) => {
    const codes = [];
    for (let i = 0; i < count; i++) {
      const code = crypto.randomBytes(TWO_FA_CONFIG.BACKUP_CODE_LENGTH / 2).toString('hex').toUpperCase();
      codes.push(code);
    }
    return codes;
  },

  /**
   * Check if user has permission
   */
  hasPermission: (userRole, resource, action) => {
    const role = RBAC_CONFIG.ROLES[userRole.toUpperCase()];
    if (!role) return false;

    // Super admin has all permissions
    if (role.permissions.includes('*')) return true;

    // Check specific permission
    const permission = `${action}:${resource}`;
    return role.permissions.includes(permission);
  },

  /**
   * Encrypt Sensitive Data
   */
  encryptData: (data) => {
    const cipher = crypto.createCipher(ENCRYPTION_CONFIG.ALGORITHM, ENCRYPTION_CONFIG.ENCRYPTION_KEY);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  },

  /**
   * Decrypt Sensitive Data
   */
  decryptData: (encryptedData) => {
    const decipher = crypto.createDecipher(ENCRYPTION_CONFIG.ALGORITHM, ENCRYPTION_CONFIG.ENCRYPTION_KEY);
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  },

  /**
   * Generate Session ID
   */
  generateSessionId: () => {
    return crypto.randomBytes(32).toString('hex');
  },

  /**
   * Create Audit Log Entry
   */
  createAuditLog: (event, userId, details = {}) => {
    if (!AUDIT_CONFIG.ENABLED || !AUDIT_CONFIG.EVENTS[event]) {
      return null;
    }

    return {
      event: event,
      userId: userId,
      timestamp: new Date(),
      ipAddress: details.ipAddress,
      userAgent: details.userAgent,
      resource: details.resource,
      action: details.action,
      result: details.result,
      metadata: details.metadata || {}
    };
  }
};

module.exports = {
  JWT_CONFIG,
  PASSWORD_CONFIG,
  SESSION_CONFIG,
  OAUTH_CONFIG,
  TWO_FA_CONFIG,
  RATE_LIMIT_CONFIG,
  SECURITY_HEADERS_CONFIG,
  RBAC_CONFIG,
  API_KEY_CONFIG,
  AUDIT_CONFIG,
  ENCRYPTION_CONFIG,
  AuthUtils
};
