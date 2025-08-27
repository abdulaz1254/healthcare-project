import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../context/ThemeContext';
import { useApi } from '../../../hooks/useApi';

// Components
import Button from '../../common/Button';
import Input from '../../common/Input';
import LoadingSpinner from '../../common/LoadingSpinner';
import ErrorMessage from '../../common/ErrorMessage';
import SuccessMessage from '../../common/SuccessMessage';
import Modal from '../../common/Modal';
import Card from '../../common/Card';

// Icons
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiBuilding,
  FiShield,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiPhone,
  FiMapPin,
  FiGlobe,
  FiUsers,
  FiActivity,
  FiAward,
  FiHeart,
  FiClock,
  FiStar
} from 'react-icons/fi';

// Hospital login specific constants
const LOGIN_TYPES = {
  HOSPITAL_ADMIN: 'hospital_admin',
  DOCTOR: 'doctor',
  SUPER_ADMIN: 'super_admin'
};

const MFA_METHODS = {
  EMAIL: 'email',
  SMS: 'sms',
  AUTHENTICATOR: 'authenticator'
};

const HOSPITAL_FEATURES = [
  {
    icon: <FiUsers />,
    title: 'Patient Management',
    description: 'Comprehensive patient records and health tracking'
  },
  {
    icon: <FiActivity />,
    title: 'AI Health Analysis',
    description: 'Advanced AI-powered health diagnostics and predictions'
  },
  {
    icon: <FiHeart />,
    title: 'Telemedicine',
    description: 'Remote consultations and virtual care services'
  },
  {
    icon: <FiAward />,
    title: 'Quality Metrics',
    description: 'Track and improve healthcare quality standards'
  }
];

const HospitalLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, verifyMFA, isLoading, errors, mfaRequired, clearError, AUTH_ERRORS } = useAuth();
  const { theme, device } = useTheme();
  const api = useApi();

  // Form state
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    hospitalCode: '',
    loginType: LOGIN_TYPES.HOSPITAL_ADMIN,
    rememberMe: false
  });

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [showHospitalSearch, setShowHospitalSearch] = useState(false);
  const [hospitalSearchResults, setHospitalSearchResults] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState(null);

  // MFA state
  const [mfaStep, setMfaStep] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaMethod, setMfaMethod] = useState(MFA_METHODS.EMAIL);
  const [mfaResendCooldown, setMfaResendCooldown] = useState(0);

  // Password reset state
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Hospital verification state
  const [verifyingHospital, setVerifyingHospital] = useState(false);
  const [hospitalInfo, setHospitalInfo] = useState(null);

  // Refs
  const mfaInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  // Get redirect path from location state
  const from = location.state?.from?.pathname || '/hospital/dashboard';

  // Initialize component
  useEffect(() => {
    // Clear any existing errors
    clearError('login');
    
    // Pre-fill email if provided in state
    if (location.state?.email) {
      setFormData(prev => ({ ...prev, email: location.state.email }));
    }

    // Pre-fill hospital code if provided
    if (location.state?.hospitalCode) {
      setFormData(prev => ({ ...prev, hospitalCode: location.state.hospitalCode }));
    }
  }, [location.state, clearError]);

  // Focus MFA input when MFA step is shown
  useEffect(() => {
    if (mfaStep && mfaInputRef.current) {
      mfaInputRef.current.focus();
    }
  }, [mfaStep]);

  // Handle MFA resend cooldown
  useEffect(() => {
    if (mfaResendCooldown > 0) {
      const timer = setTimeout(() => {
        setMfaResendCooldown(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [mfaResendCooldown]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Clear validation error for this field
    if (validationErrors[name]) {
      setValidationErrors(prev => {
        const { [name]: removed, ...rest } = prev;
        return rest;
      });
    }

    // Clear auth errors
    clearError('login');
  };

  // Validate form data
  const validateForm = () => {
    const errors = {};

    // Email validation
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    // Hospital code validation for hospital admin
    if (formData.loginType === LOGIN_TYPES.HOSPITAL_ADMIN && !formData.hospitalCode.trim()) {
      errors.hospitalCode = 'Hospital code is required';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Search for hospitals
  const searchHospitals = async (query) => {
    if (!query || query.length < 2) {
      setHospitalSearchResults([]);
      return;
    }

    try {
      const results = await api.get('hospitals/search', {
        params: { q: query, limit: 10 }
      });
      setHospitalSearchResults(results);
    } catch (error) {
      console.error('Hospital search failed:', error);
    }
  };

  // Verify hospital code
  const verifyHospitalCode = async (code) => {
    if (!code) return;

    setVerifyingHospital(true);
    try {
      const hospital = await api.get(`hospitals/verify/${code}`);
      setHospitalInfo(hospital);
      setSelectedHospital(hospital);
    } catch (error) {
      setHospitalInfo(null);
      setSelectedHospital(null);
      setValidationErrors(prev => ({
        ...prev,
        hospitalCode: 'Invalid hospital code'
      }));
    } finally {
      setVerifyingHospital(false);
    }
  };

  // Handle hospital code blur
  const handleHospitalCodeBlur = () => {
    if (formData.hospitalCode && formData.hospitalCode !== selectedHospital?.code) {
      verifyHospitalCode(formData.hospitalCode);
    }
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      const loginData = {
        email: formData.email.toLowerCase().trim(),
        password: formData.password,
        userType: 'hospital',
        loginType: formData.loginType,
        ...(formData.hospitalCode && { hospitalCode: formData.hospitalCode }),
        deviceInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          language: navigator.language,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          screenResolution: `${screen.width}x${screen.height}`
        }
      };

      const result = await login(loginData, {
        rememberMe: formData.rememberMe,
        userType: 'hospital'
      });

      if (result.requiresMFA) {
        setMfaStep(true);
        setMfaResendCooldown(60); // 60 second cooldown
      } else {
        // Successful login, redirect will be handled by auth hook
      }

    } catch (error) {
      setLoginAttempts(prev => prev + 1);
      
      // Handle specific error types
      if (error.message.includes('Invalid hospital code')) {
        setValidationErrors(prev => ({
          ...prev,
          hospitalCode: 'Invalid hospital code'
        }));
      } else if (error.message.includes('Account locked')) {
        // Handle account lockout
        setValidationErrors(prev => ({
          ...prev,
          general: error.message
        }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle MFA verification
  const handleMFASubmit = async (e) => {
    e.preventDefault();
    
    if (!mfaCode || mfaCode.length !== 6) {
      setValidationErrors({ mfa: 'Please enter a valid 6-digit code' });
      return;
    }

    setIsSubmitting(true);
    
    try {
      await verifyMFA(mfaCode, mfaMethod);
      // Successful MFA verification, redirect will be handled by auth hook
    } catch (error) {
      setValidationErrors({ mfa: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle MFA resend
  const handleMFAResend = async () => {
    if (mfaResendCooldown > 0) return;

    try {
      await api.post('auth/resend-mfa', {
        email: formData.email,
        method: mfaMethod
      });
      setMfaResendCooldown(60);
    } catch (error) {
      setValidationErrors({ mfa: 'Failed to resend code. Please try again.' });
    }
  };

  // Handle password reset
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    
    if (!resetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail)) {
      setValidationErrors({ reset: 'Please enter a valid email address' });
      return;
    }

    try {
      await api.post('auth/forgot-password', {
        email: resetEmail,
        userType: 'hospital'
      });
      setResetSent(true);
    } catch (error) {
      setValidationErrors({ reset: error.message });
    }
  };

  // Handle login type change
  const handleLoginTypeChange = (type) => {
    setFormData(prev => ({
      ...prev,
      loginType: type,
      hospitalCode: type === LOGIN_TYPES.HOSPITAL_ADMIN ? prev.hospitalCode : ''
    }));
    setSelectedHospital(null);
    setHospitalInfo(null);
  };

  // Render MFA step
  if (mfaRequired || mfaStep) {
    return (
      <div className="hospital-login-container">
        <div className="login-background">
          <div className="background-pattern"></div>
        </div>
        
        <div className="login-content">
          <Card className="mfa-card">
            <div className="mfa-header">
              <FiShield className="mfa-icon" />
              <h2>Multi-Factor Authentication</h2>
              <p>We've sent a verification code to your {mfaMethod === MFA_METHODS.EMAIL ? 'email' : 'phone'}</p>
            </div>

            <form onSubmit={handleMFASubmit} className="mfa-form">
              {/* MFA Method Selection */}
              <div className="mfa-methods">
                <button
                  type="button"
                  className={`method-btn ${mfaMethod === MFA_METHODS.EMAIL ? 'active' : ''}`}
                  onClick={() => setMfaMethod(MFA_METHODS.EMAIL)}
                >
                  <FiMail />
                  Email
                </button>
                <button
                  type="button"
                  className={`method-btn ${mfaMethod === MFA_METHODS.SMS ? 'active' : ''}`}
                  onClick={() => setMfaMethod(MFA_METHODS.SMS)}
                >
                  <FiPhone />
                  SMS
                </button>
              </div>

              {/* MFA Code Input */}
              <Input
                ref={mfaInputRef}
                type="text"
                name="mfaCode"
                placeholder="Enter 6-digit code"
                value={mfaCode}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setMfaCode(value);
                }}
                maxLength={6}
                className="mfa-input"
                error={validationErrors.mfa}
                autoComplete="one-time-code"
              />

              {/* Submit Button */}
              <Button
                type="submit"
                className="btn-primary btn-full-width"
                disabled={isSubmitting || mfaCode.length !== 6}
              >
                {isSubmitting ? <LoadingSpinner size="sm" /> : 'Verify Code'}
              </Button>

              {/* Resend Code */}
              <div className="mfa-resend">
                <button
                  type="button"
                  className="link-button"
                  onClick={handleMFAResend}
                  disabled={mfaResendCooldown > 0}
                >
                  {mfaResendCooldown > 0 
                    ? `Resend code in ${mfaResendCooldown}s`
                    : 'Resend code'
                  }
                </button>
              </div>

              {/* Back to Login */}
              <div className="mfa-back">
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setMfaStep(false);
                    setMfaCode('');
                    setValidationErrors({});
                  }}
                >
                  Back to login
                </button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="hospital-login-container">
      {/* Background */}
      <div className="login-background">
        <div className="background-pattern"></div>
        <div className="background-gradient"></div>
      </div>

      {/* Main Content */}
      <div className="login-content">
        {/* Left Side - Branding & Features */}
        <div className="login-left">
          <div className="brand-section">
            <div className="brand-logo">
              <FiBuilding className="logo-icon" />
              <span className="brand-name">HealthcareAI</span>
            </div>
            <h1 className="brand-title">Hospital Management Platform</h1>
            <p className="brand-subtitle">
              Advanced healthcare management with AI-powered insights for hospitals and medical institutions
            </p>
          </div>

          {/* Features Grid */}
          <div className="features-grid">
            {HOSPITAL_FEATURES.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon">
                  {feature.icon}
                </div>
                <div className="feature-content">
                  <h3 className="feature-title">{feature.title}</h3>
                  <p className="feature-description">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="platform-stats">
            <div className="stat-item">
              <FiBuilding className="stat-icon" />
              <div className="stat-content">
                <span className="stat-number">500+</span>
                <span className="stat-label">Hospitals</span>
              </div>
            </div>
            <div className="stat-item">
              <FiUsers className="stat-icon" />
              <div className="stat-content">
                <span className="stat-number">10,000+</span>
                <span className="stat-label">Healthcare Professionals</span>
              </div>
            </div>
            <div className="stat-item">
              <FiHeart className="stat-icon" />
              <div className="stat-content">
                <span className="stat-number">1M+</span>
                <span className="stat-label">Patients Served</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="login-right">
          <Card className="login-card">
            {/* Login Header */}
            <div className="login-header">
              <h2>Hospital Login</h2>
              <p>Access your hospital management dashboard</p>
            </div>

            {/* Login Type Selection */}
            <div className="login-type-selector">
              <button
                type="button"
                className={`type-btn ${formData.loginType === LOGIN_TYPES.HOSPITAL_ADMIN ? 'active' : ''}`}
                onClick={() => handleLoginTypeChange(LOGIN_TYPES.HOSPITAL_ADMIN)}
              >
                <FiBuilding />
                Hospital Admin
              </button>
              <button
                type="button"
                className={`type-btn ${formData.loginType === LOGIN_TYPES.DOCTOR ? 'active' : ''}`}
                onClick={() => handleLoginTypeChange(LOGIN_TYPES.DOCTOR)}
              >
                <FiUsers />
                Doctor
              </button>
              <button
                type="button"
                className={`type-btn ${formData.loginType === LOGIN_TYPES.SUPER_ADMIN ? 'active' : ''}`}
                onClick={() => handleLoginTypeChange(LOGIN_TYPES.SUPER_ADMIN)}
              >
                <FiShield />
                Super Admin
              </button>
            </div>

            {/* Error Display */}
            {errors.login && (
              <ErrorMessage message={errors.login} onClose={() => clearError('login')} />
            )}

            {validationErrors.general && (
              <ErrorMessage message={validationErrors.general} />
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="login-form" noValidate>
              {/* Hospital Code (for hospital admin only) */}
              {formData.loginType === LOGIN_TYPES.HOSPITAL_ADMIN && (
                <div className="form-group">
                  <Input
                    type="text"
                    name="hospitalCode"
                    label="Hospital Code"
                    placeholder="Enter your hospital code"
                    value={formData.hospitalCode}
                    onChange={handleInputChange}
                    onBlur={handleHospitalCodeBlur}
                    error={validationErrors.hospitalCode}
                    leftIcon={<FiBuilding />}
                    rightIcon={verifyingHospital && <LoadingSpinner size="sm" />}
                    autoComplete="organization"
                    required
                  />
                  
                  {/* Hospital Search Button */}
                  <button
                    type="button"
                    className="hospital-search-btn"
                    onClick={() => setShowHospitalSearch(true)}
                  >
                    <FiGlobe />
                    Find Hospital
                  </button>

                  {/* Hospital Info Display */}
                  {hospitalInfo && (
                    <div className="hospital-info">
                      <div className="hospital-details">
                        <span className="hospital-name">{hospitalInfo.name}</span>
                        <span className="hospital-location">
                          <FiMapPin />
                          {hospitalInfo.city}, {hospitalInfo.state}
                        </span>
                      </div>
                      <FiCheckCircle className="verified-icon" />
                    </div>
                  )}
                </div>
              )}

              {/* Email Input */}
              <div className="form-group">
                <Input
                  type="email"
                  name="email"
                  label="Email Address"
                  placeholder="Enter your email address"
                  value={formData.email}
                  onChange={handleInputChange}
                  error={validationErrors.email}
                  leftIcon={<FiMail />}
                  autoComplete="email"
                  required
                />
              </div>

              {/* Password Input */}
              <div className="form-group">
                <Input
                  ref={passwordInputRef}
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  label="Password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleInputChange}
                  error={validationErrors.password}
                  leftIcon={<FiLock />}
                  rightIcon={
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  }
                  autoComplete="current-password"
                  required
                />
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="form-options">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleInputChange}
                  />
                  <span className="checkbox-custom"></span>
                  Remember me
                </label>

                <button
                  type="button"
                  className="forgot-password-btn"
                  onClick={() => setShowForgotPassword(true)}
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="btn-primary btn-full-width"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <LoadingSpinner size="sm" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>

            {/* Additional Links */}
            <div className="login-footer">
              <div className="divider">
                <span>or</span>
              </div>

              <div className="footer-links">
                <Link to="/hospital/register" className="register-link">
                  Register your hospital
                </Link>
                <Link to="/login" className="patient-link">
                  Patient Login
                </Link>
              </div>

              {/* Security Notice */}
              <div className="security-notice">
                <FiShield className="security-icon" />
                <span>Your data is protected with enterprise-grade security</span>
              </div>
            </div>
          </Card>

          {/* Login Attempts Warning */}
          {loginAttempts >= 3 && (
            <Card className="warning-card">
              <FiAlertCircle className="warning-icon" />
              <div className="warning-content">
                <h4>Multiple Failed Attempts</h4>
                <p>Your account will be temporarily locked after 5 failed attempts for security purposes.</p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Hospital Search Modal */}
      {showHospitalSearch && (
        <Modal
          title="Find Your Hospital"
          onClose={() => setShowHospitalSearch(false)}
          size="md"
        >
          <div className="hospital-search-modal">
            <Input
              type="text"
              placeholder="Search by hospital name or code"
              onChange={(e) => searchHospitals(e.target.value)}
              leftIcon={<FiGlobe />}
              autoFocus
            />

            <div className="search-results">
              {hospitalSearchResults.map((hospital) => (
                <div
                  key={hospital.id}
                  className="hospital-result"
                  onClick={() => {
                    setFormData(prev => ({ ...prev, hospitalCode: hospital.code }));
                    setSelectedHospital(hospital);
                    setHospitalInfo(hospital);
                    setShowHospitalSearch(false);
                  }}
                >
                  <div className="hospital-result-info">
                    <span className="hospital-result-name">{hospital.name}</span>
                    <span className="hospital-result-code">Code: {hospital.code}</span>
                    <span className="hospital-result-location">
                      <FiMapPin />
                      {hospital.city}, {hospital.state}
                    </span>
                  </div>
                  <div className="hospital-result-stats">
                    <span className="stat">
                      <FiStar />
                      {hospital.rating}
                    </span>
                    <span className="stat">
                      <FiUsers />
                      {hospital.doctorCount}+ doctors
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <Modal
          title="Reset Password"
          onClose={() => {
            setShowForgotPassword(false);
            setResetSent(false);
            setResetEmail('');
            setValidationErrors({});
          }}
        >
          {!resetSent ? (
            <form onSubmit={handleForgotPassword} className="forgot-password-form">
              <p>Enter your email address and we'll send you a link to reset your password.</p>
              
              <Input
                type="email"
                placeholder="Enter your email address"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                error={validationErrors.reset}
                leftIcon={<FiMail />}
                autoFocus
                required
              />

              <Button type="submit" className="btn-primary btn-full-width">
                Send Reset Link
              </Button>
            </form>
          ) : (
            <div className="reset-sent">
              <FiCheckCircle className="success-icon" />
              <h3>Reset Link Sent</h3>
              <p>We've sent a password reset link to {resetEmail}</p>
              <Button 
                onClick={() => {
                  setShowForgotPassword(false);
                  setResetSent(false);
                }}
                variant="outline"
              >
                Back to Login
              </Button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default HospitalLogin;
