import { authAPI, apiUtils } from './api';
import { tokenManager } from './api';

// Authentication states
const AUTH_STATES = {
  AUTHENTICATED: 'authenticated',
  UNAUTHENTICATED: 'unauthenticated',
  PENDING: 'pending',
  EXPIRED: 'expired',
  MFA_REQUIRED: 'mfa_required',
  EMAIL_VERIFICATION_REQUIRED: 'email_verification_required',
  ACCOUNT_LOCKED: 'account_locked'
};

// User roles
const USER_ROLES = {
  PATIENT: 'patient',
  DOCTOR: 'doctor',
  HOSPITAL_ADMIN: 'hospital_admin',
  SUPER_ADMIN: 'super_admin',
  NURSE: 'nurse',
  STAFF: 'staff'
};

// Permission levels
const PERMISSIONS = {
  // Patient permissions
  VIEW_OWN_HEALTH_DATA: 'view_own_health_data',
  UPDATE_OWN_PROFILE: 'update_own_profile',
  BOOK_APPOINTMENTS: 'book_appointments',
  CHAT_WITH_AI: 'chat_with_ai',
  VIEW_OWN_APPOINTMENTS: 'view_own_appointments',
  MANAGE_OWN_MEDICATIONS: 'manage_own_medications',
  
  // Healthcare professional permissions
  VIEW_PATIENT_DATA: 'view_patient_data',
  UPDATE_PATIENT_RECORDS: 'update_patient_records',
  MANAGE_APPOINTMENTS: 'manage_appointments',
  PRESCRIBE_MEDICATIONS: 'prescribe_medications',
  ACCESS_MEDICAL_TOOLS: 'access_medical_tools',
  
  // Hospital admin permissions
  MANAGE_DOCTORS: 'manage_doctors',
  MANAGE_HOSPITAL_SETTINGS: 'manage_hospital_settings',
  VIEW_HOSPITAL_ANALYTICS: 'view_hospital_analytics',
  MANAGE_STAFF: 'manage_staff',
  APPROVE_APPOINTMENTS: 'approve_appointments',
  
  // Super admin permissions
  MANAGE_HOSPITALS: 'manage_hospitals',
  MANAGE_SYSTEM_SETTINGS: 'manage_system_settings',
  VIEW_SYSTEM_ANALYTICS: 'view_system_analytics',
  MANAGE_ALL_USERS: 'manage_all_users',
  SYSTEM_ADMINISTRATION: 'system_administration'
};

// Role-based permissions mapping
const ROLE_PERMISSIONS = {
  [USER_ROLES.PATIENT]: [
    PERMISSIONS.VIEW_OWN_HEALTH_DATA,
    PERMISSIONS.UPDATE_OWN_PROFILE,
    PERMISSIONS.BOOK_APPOINTMENTS,
    PERMISSIONS.CHAT_WITH_AI,
    PERMISSIONS.VIEW_OWN_APPOINTMENTS,
    PERMISSIONS.MANAGE_OWN_MEDICATIONS
  ],
  
  [USER_ROLES.DOCTOR]: [
    PERMISSIONS.VIEW_PATIENT_DATA,
    PERMISSIONS.UPDATE_PATIENT_RECORDS,
    PERMISSIONS.MANAGE_APPOINTMENTS,
    PERMISSIONS.PRESCRIBE_MEDICATIONS,
    PERMISSIONS.ACCESS_MEDICAL_TOOLS,
    PERMISSIONS.VIEW_OWN_HEALTH_DATA,
    PERMISSIONS.UPDATE_OWN_PROFILE
  ],
  
  [USER_ROLES.NURSE]: [
    PERMISSIONS.VIEW_PATIENT_DATA,
    PERMISSIONS.UPDATE_PATIENT_RECORDS,
    PERMISSIONS.MANAGE_APPOINTMENTS,
    PERMISSIONS.ACCESS_MEDICAL_TOOLS,
    PERMISSIONS.UPDATE_OWN_PROFILE
  ],
  
  [USER_ROLES.HOSPITAL_ADMIN]: [
    PERMISSIONS.MANAGE_DOCTORS,
    PERMISSIONS.MANAGE_HOSPITAL_SETTINGS,
    PERMISSIONS.VIEW_HOSPITAL_ANALYTICS,
    PERMISSIONS.MANAGE_STAFF,
    PERMISSIONS.APPROVE_APPOINTMENTS,
    PERMISSIONS.VIEW_PATIENT_DATA,
    PERMISSIONS.UPDATE_OWN_PROFILE
  ],
  
  [USER_ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS)
};

// Authentication error types
const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'invalid_credentials',
  ACCOUNT_LOCKED: 'account_locked',
  ACCOUNT_DISABLED: 'account_disabled',
  EMAIL_NOT_VERIFIED: 'email_not_verified',
  PHONE_NOT_VERIFIED: 'phone_not_verified',
  PASSWORD_EXPIRED: 'password_expired',
  MFA_REQUIRED: 'mfa_required',
  MFA_INVALID: 'mfa_invalid',
  SESSION_EXPIRED: 'session_expired',
  NETWORK_ERROR: 'network_error',
  SERVER_ERROR: 'server_error',
  RATE_LIMITED: 'rate_limited',
  WEAK_PASSWORD: 'weak_password',
  PASSWORD_MISMATCH: 'password_mismatch',
  EMAIL_ALREADY_EXISTS: 'email_already_exists',
  INVALID_TOKEN: 'invalid_token'
};

// Password complexity requirements
const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  forbiddenPasswords: ['password', '12345678', 'qwerty123'],
  noPersonalInfo: true
};

// Session configuration
const SESSION_CONFIG = {
  maxLoginAttempts: 5,
  lockoutDuration: 15 * 60 * 1000, // 15 minutes
  sessionTimeout: 24 * 60 * 60 * 1000, // 24 hours
  refreshThreshold: 10 * 60 * 1000, // 10 minutes before expiry
  rememberMeDuration: 30 * 24 * 60 * 60 * 1000 // 30 days
};

class AuthService {
  constructor() {
    this.currentUser = null;
    this.authState = AUTH_STATES.UNAUTHENTICATED;
    this.listeners = [];
    this.refreshTimer = null;
    this.loginAttempts = this.getLoginAttempts();
    this.lastActivity = Date.now();
    
    // Initialize service
    this.initialize();
  }

  // ============================================================================
  // INITIALIZATION & STATE MANAGEMENT
  // ============================================================================

  /**
   * Initialize auth service
   */
  async initialize() {
    try {
      const token = tokenManager.getAccessToken();
      
      if (token && !this.isTokenExpired(token)) {
        // Valid token exists, validate with server
        await this.validateCurrentSession();
      } else {
        // No valid token, check for refresh token
        const refreshToken = tokenManager.getRefreshToken();
        if (refreshToken && !this.isTokenExpired(refreshToken)) {
          await this.refreshSession();
        } else {
          this.setAuthState(AUTH_STATES.UNAUTHENTICATED);
        }
      }
    } catch (error) {
      console.warn('Auth initialization failed:', error);
      this.setAuthState(AUTH_STATES.UNAUTHENTICATED);
      this.clearTokens();
    }
  }

  /**
   * Validate current session with server
   */
  async validateCurrentSession() {
    try {
      const user = await authAPI.getCurrentUser();
      this.setCurrentUser(user);
      this.setAuthState(AUTH_STATES.AUTHENTICATED);
      this.startRefreshTimer();
      this.resetLoginAttempts();
    } catch (error) {
      if (error.response?.status === 401) {
        await this.refreshSession();
      } else {
        throw error;
      }
    }
  }

  /**
   * Refresh authentication session
   */
  async refreshSession() {
    try {
      const tokenData = await authAPI.refreshToken();
      
      tokenManager.setTokens(
        tokenData.accessToken,
        tokenData.refreshToken,
        this.getRememberMe()
      );
      
      const user = await authAPI.getCurrentUser();
      this.setCurrentUser(user);
      this.setAuthState(AUTH_STATES.AUTHENTICATED);
      this.startRefreshTimer();
      
    } catch (error) {
      this.setAuthState(AUTH_STATES.UNAUTHENTICATED);
      this.clearTokens();
      throw error;
    }
  }

  // ============================================================================
  // AUTHENTICATION METHODS
  // ============================================================================

  /**
   * User login
   */
  async login(credentials, options = {}) {
    try {
      const { rememberMe = false, userType = 'patient' } = options;
      
      // Check login attempts
      if (this.isAccountLocked()) {
        throw new Error('Account temporarily locked due to multiple failed login attempts');
      }

      this.setAuthState(AUTH_STATES.PENDING);

      const loginData = {
        ...credentials,
        userType,
        deviceInfo: this.getDeviceInfo(),
        lastActivity: new Date().toISOString()
      };

      const response = await authAPI.login(loginData);

      // Handle MFA requirement
      if (response.requiresMFA) {
        this.setAuthState(AUTH_STATES.MFA_REQUIRED);
        return {
          requiresMFA: true,
          mfaToken: response.mfaToken,
          mfaMethods: response.availableMethods || ['email']
        };
      }

      // Handle email verification requirement
      if (response.requiresEmailVerification) {
        this.setAuthState(AUTH_STATES.EMAIL_VERIFICATION_REQUIRED);
        return {
          requiresEmailVerification: true,
          email: credentials.email
        };
      }

      // Successful login
      await this.handleSuccessfulLogin(response, rememberMe);
      
      return {
        success: true,
        user: this.currentUser,
        redirectPath: this.getRedirectPath(this.currentUser)
      };

    } catch (error) {
      this.handleLoginError(error);
      throw error;
    }
  }

  /**
   * Handle successful login
   */
  async handleSuccessfulLogin(response, rememberMe) {
    const { accessToken, refreshToken, user } = response;

    // Store tokens
    tokenManager.setTokens(accessToken, refreshToken, rememberMe);
    
    // Set user data
    this.setCurrentUser(user);
    this.setAuthState(AUTH_STATES.AUTHENTICATED);
    
    // Reset login attempts
    this.resetLoginAttempts();
    
    // Start refresh timer
    this.startRefreshTimer();
    
    // Update last activity
    this.updateLastActivity();
    
    // Store remember me preference
    localStorage.setItem('healthcareAI_rememberMe', rememberMe.toString());
    
    // Log successful login
    this.logAuthEvent('login_success', { 
      userId: user.id, 
      userType: user.userType,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Handle login error
   */
  handleLoginError(error) {
    this.setAuthState(AUTH_STATES.UNAUTHENTICATED);
    
    // Increment login attempts for certain errors
    const errorMessage = error.message || '';
    if (errorMessage.includes('Invalid credentials') || errorMessage.includes('password')) {
      this.incrementLoginAttempts();
    }
    
    // Log failed login attempt
    this.logAuthEvent('login_failed', {
      error: error.message,
      attempts: this.loginAttempts,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Verify MFA code
   */
  async verifyMFA(mfaToken, code, method = 'email') {
    try {
      this.setAuthState(AUTH_STATES.PENDING);
      
      const response = await authAPI.verifyMFA(mfaToken, code, method);
      
      const rememberMe = this.getRememberMe();
      await this.handleSuccessfulLogin(response, rememberMe);
      
      return {
        success: true,
        user: this.currentUser
      };
      
    } catch (error) {
      this.setAuthState(AUTH_STATES.MFA_REQUIRED);
      throw error;
    }
  }

  /**
   * Resend MFA code
   */
  async resendMFA(email, method = 'email') {
    try {
      await authAPI.resendMFA(email, method);
      return { success: true };
    } catch (error) {
      throw error;
    }
  }

  /**
   * User registration
   */
  async register(userData, userType = 'patient') {
    try {
      // Validate password
      this.validatePassword(userData.password, userData);
      
      // Validate password confirmation
      if (userData.password !== userData.confirmPassword) {
        throw new Error('Passwords do not match');
      }

      const registrationData = {
        ...userData,
        userType,
        registrationSource: 'web',
        agreedToTerms: userData.agreedToTerms || false,
        agreedToPrivacy: userData.agreedToPrivacy || false,
        deviceInfo: this.getDeviceInfo()
      };

      const response = await authAPI.register(registrationData);

      // Handle different registration outcomes
      if (response.requiresEmailVerification) {
        return {
          success: true,
          requiresEmailVerification: true,
          email: userData.email,
          message: 'Please check your email to verify your account'
        };
      }

      if (response.requiresApproval) {
        return {
          success: true,
          requiresApproval: true,
          message: 'Your account has been submitted for approval'
        };
      }

      // Auto-login after registration if no verification needed
      if (response.accessToken) {
        await this.handleSuccessfulLogin(response, false);
      }

      return {
        success: true,
        user: response.user || this.currentUser
      };

    } catch (error) {
      this.logAuthEvent('registration_failed', {
        error: error.message,
        userType,
        timestamp: new Date().toISOString()
      });
      throw error;
    }
  }

  /**
   * Hospital registration
   */
  async registerHospital(hospitalData) {
    try {
      // Validate admin password
      this.validatePassword(hospitalData.admin.password, hospitalData.admin);
      
      const response = await authAPI.registerHospital({
        ...hospitalData,
        registrationSource: 'web',
        deviceInfo: this.getDeviceInfo()
      });

      return {
        success: true,
        requiresApproval: response.requiresApproval || true,
        registrationId: response.registrationId,
        message: response.message || 'Hospital registration submitted for approval'
      };

    } catch (error) {
      this.logAuthEvent('hospital_registration_failed', {
        error: error.message,
        hospitalName: hospitalData.hospitalName,
        timestamp: new Date().toISOString()
      });
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(clearRememberMe = true) {
    try {
      // Log logout event
      this.logAuthEvent('logout', {
        userId: this.currentUser?.id,
        timestamp: new Date().toISOString()
      });

      // Call logout API
      await authAPI.logout();
      
    } catch (error) {
      console.warn('Logout API call failed:', error);
    } finally {
      // Clear local state regardless of API success
      this.performLogout(clearRememberMe);
    }
  }

  /**
   * Perform logout cleanup
   */
  performLogout(clearRememberMe = true) {
    // Stop refresh timer
    this.stopRefreshTimer();
    
    // Clear tokens
    this.clearTokens();
    
    // Clear remember me if requested
    if (clearRememberMe) {
      localStorage.removeItem('healthcareAI_rememberMe');
    }
    
    // Reset state
    this.setCurrentUser(null);
    this.setAuthState(AUTH_STATES.UNAUTHENTICATED);
    this.resetLoginAttempts();
    
    // Notify listeners
    this.notifyListeners('logout');
  }

  // ============================================================================
  // PASSWORD MANAGEMENT
  // ============================================================================

  /**
   * Change password
   */
  async changePassword(currentPassword, newPassword) {
    try {
      // Validate new password
      this.validatePassword(newPassword, this.currentUser);
      
      await authAPI.changePassword(currentPassword, newPassword);
      
      // Log password change
      this.logAuthEvent('password_changed', {
        userId: this.currentUser?.id,
        timestamp: new Date().toISOString()
      });
      
      return { success: true, message: 'Password changed successfully' };
      
    } catch (error) {
      throw error;
    }
  }

  /**
   * Request password reset
   */
  async forgotPassword(email, userType = 'patient') {
    try {
      await authAPI.forgotPassword(email, userType);
      
      return { 
        success: true, 
        message: 'Password reset instructions sent to your email' 
      };
      
    } catch (error) {
      throw error;
    }
  }

  /**
   * Reset password with token
   */
  async resetPassword(token, newPassword) {
    try {
      // Validate new password
      this.validatePassword(newPassword);
      
      await authAPI.resetPassword(token, newPassword);
      
      return { 
        success: true, 
        message: 'Password reset successfully. Please log in with your new password.' 
      };
      
    } catch (error) {
      throw error;
    }
  }

  /**
   * Validate password strength
   */
  validatePassword(password, userData = {}) {
    const errors = [];
    
    // Length check
    if (password.length < PASSWORD_REQUIREMENTS.minLength) {
      errors.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters long`);
    }
    
    if (password.length > PASSWORD_REQUIREMENTS.maxLength) {
      errors.push(`Password must be no more than ${PASSWORD_REQUIREMENTS.maxLength} characters long`);
    }
    
    // Complexity checks
    if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (PASSWORD_REQUIREMENTS.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    
    if (PASSWORD_REQUIREMENTS.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }
    
    // Forbidden passwords
    if (PASSWORD_REQUIREMENTS.forbiddenPasswords.includes(password.toLowerCase())) {
      errors.push('This password is too common. Please choose a different password.');
    }
    
    // Personal info check
    if (PASSWORD_REQUIREMENTS.noPersonalInfo && userData) {
      const personalInfo = [
        userData.firstName,
        userData.lastName,
        userData.email?.split('@')[0]
      ].filter(Boolean);
      
      for (const info of personalInfo) {
        if (info && password.toLowerCase().includes(info.toLowerCase())) {
          errors.push('Password should not contain personal information');
          break;
        }
      }
    }
    
    if (errors.length > 0) {
      throw new Error(errors.join('. '));
    }
    
    return true;
  }

  // ============================================================================
  // EMAIL VERIFICATION
  // ============================================================================

  /**
   * Verify email address
   */
  async verifyEmail(token) {
    try {
      const response = await authAPI.verifyEmail(token);
      
      // Auto-login after email verification if tokens provided
      if (response.accessToken) {
        await this.handleSuccessfulLogin(response, false);
      }
      
      return { 
        success: true, 
        message: 'Email verified successfully' 
      };
      
    } catch (error) {
      throw error;
    }
  }

  /**
   * Resend verification email
   */
  async resendVerificationEmail(email) {
    try {
      await authAPI.resendVerificationEmail(email);
      
      return { 
        success: true, 
        message: 'Verification email sent' 
      };
      
    } catch (error) {
      throw error;
    }
  }

  // ============================================================================
  // PROFILE MANAGEMENT
  // ============================================================================

  /**
   * Update user profile
   */
  async updateProfile(profileData) {
    try {
      const updatedUser = await authAPI.updateProfile(profileData);
      
      // Update local user data
      this.setCurrentUser(updatedUser);
      
      // Log profile update
      this.logAuthEvent('profile_updated', {
        userId: this.currentUser.id,
        timestamp: new Date().toISOString()
      });
      
      return updatedUser;
      
    } catch (error) {
      throw error;
    }
  }

  /**
   * Upload profile image
   */
  async uploadProfileImage(imageFile) {
    try {
      const formData = new FormData();
      formData.append('profileImage', imageFile);
      
      const response = await authAPI.uploadProfileImage(formData);
      
      // Update user with new image URL
      this.setCurrentUser({
        ...this.currentUser,
        profileImage: response.imageUrl
      });
      
      return response;
      
    } catch (error) {
      throw error;
    }
  }

  // ============================================================================
  // PERMISSION & ROLE MANAGEMENT
  // ============================================================================

  /**
   * Check if user has specific permission
   */
  hasPermission(permission) {
    if (!this.currentUser || !this.isAuthenticated()) {
      return false;
    }
    
    const userPermissions = ROLE_PERMISSIONS[this.currentUser.role] || [];
    return userPermissions.includes(permission);
  }

  /**
   * Check if user has any of the specified permissions
   */
  hasAnyPermission(permissions) {
    return permissions.some(permission => this.hasPermission(permission));
  }

  /**
   * Check if user has all specified permissions
   */
  hasAllPermissions(permissions) {
    return permissions.every(permission => this.hasPermission(permission));
  }

  /**
   * Check if user has specific role
   */
  hasRole(role) {
    return this.currentUser?.role === role;
  }

  /**
   * Check if user has any of specified roles
   */
  hasAnyRole(roles) {
    return roles.includes(this.currentUser?.role);
  }

  /**
   * Get user permissions
   */
  getUserPermissions() {
    if (!this.currentUser) return [];
    return ROLE_PERMISSIONS[this.currentUser.role] || [];
  }

  // ============================================================================
  // SESSION MANAGEMENT
  // ============================================================================

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return this.authState === AUTH_STATES.AUTHENTICATED && 
           this.currentUser !== null && 
           !this.isTokenExpired(tokenManager.getAccessToken());
  }

  /**
   * Check if token is expired
   */
  isTokenExpired(token) {
    if (!token) return true;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const now = Date.now() / 1000;
      return payload.exp < now;
    } catch {
      return true;
    }
  }

  /**
   * Get token expiry time
   */
  getTokenExpiryTime(token) {
    if (!token) return null;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000;
    } catch {
      return null;
    }
  }

  /**
   * Start automatic token refresh
   */
  startRefreshTimer() {
    this.stopRefreshTimer();
    
    const token = tokenManager.getAccessToken();
    if (!token) return;
    
    const expiryTime = this.getTokenExpiryTime(token);
    if (!expiryTime) return;
    
    const refreshTime = expiryTime - SESSION_CONFIG.refreshThreshold;
    const timeUntilRefresh = refreshTime - Date.now();
    
    if (timeUntilRefresh > 0) {
      this.refreshTimer = setTimeout(() => {
        this.refreshSession().catch(error => {
          console.warn('Auto token refresh failed:', error);
          this.performLogout(false);
        });
      }, timeUntilRefresh);
    }
  }

  /**
   * Stop refresh timer
   */
  stopRefreshTimer() {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  /**
   * Update last activity timestamp
   */
  updateLastActivity() {
    this.lastActivity = Date.now();
  }

  /**
   * Check session timeout
   */
  checkSessionTimeout() {
    const timeSinceActivity = Date.now() - this.lastActivity;
    
    if (timeSinceActivity > SESSION_CONFIG.sessionTimeout) {
      this.performLogout(false);
      return false;
    }
    
    return true;
  }

  // ============================================================================
  // LOGIN ATTEMPTS & SECURITY
  // ============================================================================

  /**
   * Check if account is locked
   */
  isAccountLocked() {
    const lockoutData = this.getLockoutData();
    
    if (!lockoutData) return false;
    
    const { attempts, timestamp } = lockoutData;
    const timeSinceLockout = Date.now() - timestamp;
    
    // Reset lockout if duration has passed
    if (timeSinceLockout > SESSION_CONFIG.lockoutDuration) {
      this.resetLoginAttempts();
      return false;
    }
    
    return attempts >= SESSION_CONFIG.maxLoginAttempts;
  }

  /**
   * Get login attempts count
   */
  getLoginAttempts() {
    try {
      const data = localStorage.getItem('healthcareAI_loginAttempts');
      return data ? JSON.parse(data) : { count: 0, timestamp: Date.now() };
    } catch {
      return { count: 0, timestamp: Date.now() };
    }
  }

  /**
   * Increment login attempts
   */
  incrementLoginAttempts() {
    this.loginAttempts = {
      count: this.loginAttempts.count + 1,
      timestamp: Date.now()
    };
    
    localStorage.setItem('healthcareAI_loginAttempts', JSON.stringify(this.loginAttempts));
    
    // Check if account should be locked
    if (this.loginAttempts.count >= SESSION_CONFIG.maxLoginAttempts) {
      this.setAccountLocked();
    }
  }

  /**
   * Reset login attempts
   */
  resetLoginAttempts() {
    this.loginAttempts = { count: 0, timestamp: Date.now() };
    localStorage.removeItem('healthcareAI_loginAttempts');
    localStorage.removeItem('healthcareAI_accountLocked');
  }

  /**
   * Set account locked
   */
  setAccountLocked() {
    const lockoutData = {
      attempts: this.loginAttempts.count,
      timestamp: Date.now()
    };
    
    localStorage.setItem('healthcareAI_accountLocked', JSON.stringify(lockoutData));
    this.setAuthState(AUTH_STATES.ACCOUNT_LOCKED);
  }

  /**
   * Get lockout data
   */
  getLockoutData() {
    try {
      const data = localStorage.getItem('healthcareAI_accountLocked');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Get device information
   */
  getDeviceInfo() {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      cookieEnabled: navigator.cookieEnabled,
      onLine: navigator.onLine,
      screenResolution: `${screen.width}x${screen.height}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get redirect path based on user role
   */
  getRedirectPath(user) {
    if (!user) return '/';
    
    switch (user.role) {
      case USER_ROLES.PATIENT:
        return '/dashboard';
      case USER_ROLES.DOCTOR:
        return '/doctor/dashboard';
      case USER_ROLES.HOSPITAL_ADMIN:
        return '/hospital/dashboard';
      case USER_ROLES.SUPER_ADMIN:
        return '/admin/dashboard';
      case USER_ROLES.NURSE:
        return '/nurse/dashboard';
      case USER_ROLES.STAFF:
        return '/staff/dashboard';
      default:
        return user.userType === 'hospital' ? '/hospital/dashboard' : '/dashboard';
    }
  }

  /**
   * Get remember me preference
   */
  getRememberMe() {
    return localStorage.getItem('healthcareAI_rememberMe') === 'true';
  }

  /**
   * Clear all tokens
   */
  clearTokens() {
    tokenManager.clearTokens();
  }

  /**
   * Set current user
   */
  setCurrentUser(user) {
    this.currentUser = user;
    
    if (user) {
      // Store user data
      const storage = this.getRememberMe() ? localStorage : sessionStorage;
      storage.setItem('healthcareAI_user', JSON.stringify(user));
    } else {
      // Clear user data
      localStorage.removeItem('healthcareAI_user');
      sessionStorage.removeItem('healthcareAI_user');
    }
    
    this.notifyListeners('userChanged', user);
  }

  /**
   * Set authentication state
   */
  setAuthState(state) {
    const previousState = this.authState;
    this.authState = state;
    
    if (previousState !== state) {
      this.notifyListeners('stateChanged', { previousState, currentState: state });
    }
  }

  /**
   * Log authentication event
   */
  logAuthEvent(event, data = {}) {
    try {
      // Store auth events for debugging/analytics
      const authLog = JSON.parse(localStorage.getItem('healthcareAI_authLog') || '[]');
      
      authLog.push({
        event,
        ...data,
        timestamp: new Date().toISOString()
      });
      
      // Keep only last 50 events
      if (authLog.length > 50) {
        authLog.splice(0, authLog.length - 50);
      }
      
      localStorage.setItem('healthcareAI_authLog', JSON.stringify(authLog));
    } catch (error) {
      console.warn('Failed to log auth event:', error);
    }
  }

  /**
   * Get authentication log
   */
  getAuthLog() {
    try {
      return JSON.parse(localStorage.getItem('healthcareAI_authLog') || '[]');
    } catch {
      return [];
    }
  }

  // ============================================================================
  // EVENT LISTENERS
  // ============================================================================

  /**
   * Add event listener
   */
  addEventListener(listener) {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Remove event listener
   */
  removeEventListener(listener) {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Notify all listeners
   */
  notifyListeners(event, data = null) {
    this.listeners.forEach(listener => {
      try {
        listener(event, data);
      } catch (error) {
        console.warn('Auth listener error:', error);
      }
    });
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================

  /**
   * Get current authentication state
   */
  getAuthState() {
    return {
      isAuthenticated: this.isAuthenticated(),
      user: this.currentUser,
      state: this.authState,
      permissions: this.getUserPermissions(),
      loginAttempts: this.loginAttempts.count,
      isAccountLocked: this.isAccountLocked()
    };
  }

  /**
   * Check authentication status
   */
  checkAuth() {
    if (!this.isAuthenticated()) {
      return false;
    }
    
    // Check session timeout
    return this.checkSessionTimeout();
  }

  /**
   * Force logout all sessions
   */
  async forceLogoutAllSessions() {
    try {
      await authAPI.logoutAllSessions();
      this.performLogout(true);
      return { success: true };
    } catch (error) {
      throw error;
    }
  }
}

// Create singleton instance
const authService = new AuthService();

// Export service instance and constants
export default authService;

export {
  AUTH_STATES,
  USER_ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  AUTH_ERRORS,
  PASSWORD_REQUIREMENTS,
  SESSION_CONFIG
};
