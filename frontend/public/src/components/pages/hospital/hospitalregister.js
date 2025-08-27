import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../context/ThemeContext';
import { useApi } from '../../../hooks/useApi';

// Components
import Button from '../../common/Button';
import Input from '../../common/Input';
import Select from '../../common/Select';
import TextArea from '../../common/TextArea';
import FileUpload from '../../common/FileUpload';
import LoadingSpinner from '../../common/LoadingSpinner';
import ErrorMessage from '../../common/ErrorMessage';
import SuccessMessage from '../../common/SuccessMessage';
import ProgressBar from '../../common/ProgressBar';
import Modal from '../../common/Modal';
import Card from '../../common/Card';
import Checkbox from '../../common/Checkbox';

// Icons
import {
  FiBuilding,
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiGlobe,
  FiLock,
  FiEye,
  FiEyeOff,
  FiUpload,
  FiCheck,
  FiAlertCircle,
  FiInfo,
  FiArrowRight,
  FiArrowLeft,
  FiShield,
  FiFileText,
  FiCreditCard,
  FiCalendar,
  FiUsers,
  FiActivity,
  FiAward,
  FiHeart,
  FiClock,
  FiDollarSign,
  FiBed,
  FiTool,
  FiCamera,
  FiCheckCircle
} from 'react-icons/fi';

// Registration steps
const REGISTRATION_STEPS = {
  HOSPITAL_INFO: 'hospital_info',
  ADMIN_DETAILS: 'admin_details',
  VERIFICATION: 'verification',
  SUBSCRIPTION: 'subscription',
  CONFIRMATION: 'confirmation'
};

// Hospital types
const HOSPITAL_TYPES = [
  { value: 'general', label: 'General Hospital' },
  { value: 'specialty', label: 'Specialty Hospital' },
  { value: 'teaching', label: 'Teaching Hospital' },
  { value: 'research', label: 'Research Hospital' },
  { value: 'rehabilitation', label: 'Rehabilitation Center' },
  { value: 'psychiatric', label: 'Psychiatric Hospital' },
  { value: 'children', label: 'Children\'s Hospital' },
  { value: 'maternity', label: 'Maternity Hospital' },
  { value: 'cardiac', label: 'Cardiac Center' },
  { value: 'cancer', label: 'Cancer Center' },
  { value: 'orthopedic', label: 'Orthopedic Hospital' },
  { value: 'eye', label: 'Eye Hospital' },
  { value: 'dental', label: 'Dental Hospital' },
  { value: 'emergency', label: 'Emergency Care Center' },
  { value: 'urgent_care', label: 'Urgent Care Center' },
  { value: 'clinic', label: 'Multi-Specialty Clinic' }
];

// Hospital sizes
const HOSPITAL_SIZES = [
  { value: 'small', label: 'Small (1-50 beds)', beds: '1-50' },
  { value: 'medium', label: 'Medium (51-200 beds)', beds: '51-200' },
  { value: 'large', label: 'Large (201-500 beds)', beds: '201-500' },
  { value: 'extra_large', label: 'Extra Large (500+ beds)', beds: '500+' }
];

// Subscription plans
const SUBSCRIPTION_PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    price: 299,
    period: 'month',
    features: [
      'Up to 100 patients',
      'Basic AI diagnostics',
      '5 doctors',
      'Standard support',
      'Basic analytics'
    ],
    popular: false
  },
  {
    id: 'professional',
    name: 'Professional',
    price: 599,
    period: 'month',
    features: [
      'Up to 500 patients',
      'Advanced AI diagnostics',
      '20 doctors',
      'Priority support',
      'Advanced analytics',
      'Telemedicine',
      'Custom integrations'
    ],
    popular: true
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 1299,
    period: 'month',
    features: [
      'Unlimited patients',
      'Full AI suite',
      'Unlimited doctors',
      '24/7 dedicated support',
      'Real-time analytics',
      'White-label solution',
      'API access',
      'Custom development'
    ],
    popular: false
  }
];

// Countries and states (simplified for demo)
const COUNTRIES = [
  { value: 'US', label: 'United States' },
  { value: 'CA', label: 'Canada' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'AU', label: 'Australia' },
  { value: 'DE', label: 'Germany' },
  { value: 'FR', label: 'France' },
  { value: 'IN', label: 'India' },
  { value: 'JP', label: 'Japan' }
];

const US_STATES = [
  { value: 'AL', label: 'Alabama' },
  { value: 'AK', label: 'Alaska' },
  { value: 'AZ', label: 'Arizona' },
  { value: 'AR', label: 'Arkansas' },
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'CT', label: 'Connecticut' },
  { value: 'DE', label: 'Delaware' },
  { value: 'FL', label: 'Florida' },
  { value: 'GA', label: 'Georgia' },
  // Add more states as needed
];

const HospitalRegister = () => {
  const navigate = useNavigate();
  const { register, isLoading } = useAuth();
  const { theme, device } = useTheme();
  const api = useApi();

  // Step management
  const [currentStep, setCurrentStep] = useState(REGISTRATION_STEPS.HOSPITAL_INFO);
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [stepProgress, setStepProgress] = useState(0);

  // Form data state
  const [formData, setFormData] = useState({
    // Hospital Information
    hospitalName: '',
    hospitalType: '',
    hospitalSize: '',
    establishedYear: '',
    licenseNumber: '',
    taxId: '',
    website: '',
    description: '',
    
    // Address Information
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'US'
    },
    
    // Contact Information
    phone: '',
    fax: '',
    emergencyPhone: '',
    
    // Hospital Administrator Details
    admin: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      position: '',
      department: '',
      password: '',
      confirmPassword: ''
    },
    
    // Services and Facilities
    services: [],
    facilities: [],
    specialties: [],
    
    // Operational Details
    operatingHours: {
      weekdays: { open: '06:00', close: '22:00' },
      weekends: { open: '08:00', close: '20:00' },
      is24Hours: false
    },
    
    // Staff Information
    staffCounts: {
      doctors: '',
      nurses: '',
      supportStaff: '',
      adminStaff: ''
    },
    
    // Subscription
    selectedPlan: 'professional',
    billingCycle: 'monthly',
    
    // Verification Documents
    documents: {
      hospitalLicense: null,
      businessRegistration: null,
      taxCertificate: null,
      insuranceCertificate: null,
      administratorId: null
    },
    
    // Agreements
    agreements: {
      termsOfService: false,
      privacyPolicy: false,
      hipaaCompliance: false,
      dataProcessing: false
    }
  });

  // UI State
  const [validationErrors, setValidationErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [availableServices, setAvailableServices] = useState([]);
  const [availableFacilities, setAvailableFacilities] = useState([]);
  const [availableSpecialties, setAvailableSpecialties] = useState([]);
  const [documentUploading, setDocumentUploading] = useState({});
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [registrationData, setRegistrationData] = useState(null);

  // Refs
  const fileInputRefs = useRef({});

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Update progress based on current step
  useEffect(() => {
    const steps = Object.values(REGISTRATION_STEPS);
    const currentIndex = steps.indexOf(currentStep);
    setStepProgress((currentIndex + 1) / steps.length * 100);
  }, [currentStep]);

  // Load services, facilities, and specialties
  const loadInitialData = async () => {
    try {
      const [services, facilities, specialties] = await Promise.all([
        api.get('hospitals/services'),
        api.get('hospitals/facilities'),
        api.get('hospitals/specialties')
      ]);

      setAvailableServices(services);
      setAvailableFacilities(facilities);
      setAvailableSpecialties(specialties);
    } catch (error) {
      console.error('Failed to load initial data:', error);
    }
  };

  // Handle input changes
  const handleInputChange = useCallback((name, value) => {
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    // Clear validation error
    if (validationErrors[name]) {
      setValidationErrors(prev => {
        const { [name]: removed, ...rest } = prev;
        return rest;
      });
    }
  }, [validationErrors]);

  // Handle checkbox changes for arrays
  const handleCheckboxArrayChange = (name, value, checked) => {
    setFormData(prev => {
      const currentArray = prev[name] || [];
      if (checked) {
        return {
          ...prev,
          [name]: [...currentArray, value]
        };
      } else {
        return {
          ...prev,
          [name]: currentArray.filter(item => item !== value)
        };
      }
    });
  };

  // Handle file upload
  const handleFileUpload = async (documentType, file) => {
    setDocumentUploading(prev => ({ ...prev, [documentType]: true }));
    
    try {
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);
      uploadFormData.append('type', documentType);
      uploadFormData.append('hospitalName', formData.hospitalName);

      const uploadResult = await api.post('upload/hospital-document', uploadFormData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setFormData(prev => ({
        ...prev,
        documents: {
          ...prev.documents,
          [documentType]: uploadResult
        }
      }));

    } catch (error) {
      setValidationErrors(prev => ({
        ...prev,
        [`documents.${documentType}`]: error.message
      }));
    } finally {
      setDocumentUploading(prev => ({ ...prev, [documentType]: false }));
    }
  };

  // Validation functions
  const validateHospitalInfo = () => {
    const errors = {};

    if (!formData.hospitalName.trim()) {
      errors.hospitalName = 'Hospital name is required';
    }

    if (!formData.hospitalType) {
      errors.hospitalType = 'Hospital type is required';
    }

    if (!formData.hospitalSize) {
      errors.hospitalSize = 'Hospital size is required';
    }

    if (!formData.licenseNumber.trim()) {
      errors.licenseNumber = 'License number is required';
    }

    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required';
    } else if (!/^\+?[\d\s\-\(\)]+$/.test(formData.phone)) {
      errors.phone = 'Please enter a valid phone number';
    }

    if (!formData.address.street.trim()) {
      errors['address.street'] = 'Street address is required';
    }

    if (!formData.address.city.trim()) {
      errors['address.city'] = 'City is required';
    }

    if (!formData.address.state) {
      errors['address.state'] = 'State is required';
    }

    if (!formData.address.zipCode.trim()) {
      errors['address.zipCode'] = 'ZIP code is required';
    }

    return errors;
  };

  const validateAdminDetails = () => {
    const errors = {};

    if (!formData.admin.firstName.trim()) {
      errors['admin.firstName'] = 'First name is required';
    }

    if (!formData.admin.lastName.trim()) {
      errors['admin.lastName'] = 'Last name is required';
    }

    if (!formData.admin.email.trim()) {
      errors['admin.email'] = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.admin.email)) {
      errors['admin.email'] = 'Please enter a valid email address';
    }

    if (!formData.admin.password) {
      errors['admin.password'] = 'Password is required';
    } else if (formData.admin.password.length < 8) {
      errors['admin.password'] = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/.test(formData.admin.password)) {
      errors['admin.password'] = 'Password must contain uppercase, lowercase, number, and special character';
    }

    if (!formData.admin.confirmPassword) {
      errors['admin.confirmPassword'] = 'Please confirm your password';
    } else if (formData.admin.password !== formData.admin.confirmPassword) {
      errors['admin.confirmPassword'] = 'Passwords do not match';
    }

    return errors;
  };

  const validateDocuments = () => {
    const errors = {};
    const requiredDocs = ['hospitalLicense', 'businessRegistration', 'administratorId'];

    requiredDocs.forEach(docType => {
      if (!formData.documents[docType]) {
        errors[`documents.${docType}`] = 'This document is required';
      }
    });

    return errors;
  };

  const validateAgreements = () => {
    const errors = {};
    const requiredAgreements = ['termsOfService', 'privacyPolicy', 'hipaaCompliance'];

    requiredAgreements.forEach(agreement => {
      if (!formData.agreements[agreement]) {
        errors[`agreements.${agreement}`] = 'This agreement must be accepted';
      }
    });

    return errors;
  };

  // Step navigation
  const goToNextStep = () => {
    let errors = {};

    switch (currentStep) {
      case REGISTRATION_STEPS.HOSPITAL_INFO:
        errors = validateHospitalInfo();
        break;
      case REGISTRATION_STEPS.ADMIN_DETAILS:
        errors = validateAdminDetails();
        break;
      case REGISTRATION_STEPS.VERIFICATION:
        errors = validateDocuments();
        break;
      case REGISTRATION_STEPS.SUBSCRIPTION:
        // Subscription validation if needed
        break;
    }

    setValidationErrors(errors);

    if (Object.keys(errors).length === 0) {
      setCompletedSteps(prev => new Set([...prev, currentStep]));
      
      const steps = Object.values(REGISTRATION_STEPS);
      const currentIndex = steps.indexOf(currentStep);
      if (currentIndex < steps.length - 1) {
        setCurrentStep(steps[currentIndex + 1]);
      }
    }
  };

  const goToPreviousStep = () => {
    const steps = Object.values(REGISTRATION_STEPS);
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]);
    }
  };

  // Handle final registration
  const handleRegistration = async () => {
    const agreementErrors = validateAgreements();
    setValidationErrors(agreementErrors);

    if (Object.keys(agreementErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const registrationData = {
        ...formData,
        userType: 'hospital',
        registrationType: 'hospital_admin'
      };

      const result = await register(registrationData, 'hospital');

      setRegistrationData(result);
      setRegistrationComplete(true);
      setCurrentStep(REGISTRATION_STEPS.CONFIRMATION);

    } catch (error) {
      setValidationErrors({
        registration: error.message
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step components
  const renderHospitalInfoStep = () => (
    <div className="registration-step">
      <div className="step-header">
        <h2>Hospital Information</h2>
        <p>Tell us about your hospital or medical facility</p>
      </div>

      <div className="form-grid">
        {/* Hospital Name */}
        <div className="form-group full-width">
          <Input
            label="Hospital/Facility Name"
            name="hospitalName"
            value={formData.hospitalName}
            onChange={(e) => handleInputChange('hospitalName', e.target.value)}
            error={validationErrors.hospitalName}
            placeholder="Enter hospital name"
            leftIcon={<FiBuilding />}
            required
          />
        </div>

        {/* Hospital Type and Size */}
        <div className="form-group">
          <Select
            label="Hospital Type"
            name="hospitalType"
            value={formData.hospitalType}
            onChange={(value) => handleInputChange('hospitalType', value)}
            options={HOSPITAL_TYPES}
            error={validationErrors.hospitalType}
            placeholder="Select hospital type"
            required
          />
        </div>

        <div className="form-group">
          <Select
            label="Hospital Size"
            name="hospitalSize"
            value={formData.hospitalSize}
            onChange={(value) => handleInputChange('hospitalSize', value)}
            options={HOSPITAL_SIZES}
            error={validationErrors.hospitalSize}
            placeholder="Select hospital size"
            required
          />
        </div>

        {/* License and Tax Information */}
        <div className="form-group">
          <Input
            label="Medical License Number"
            name="licenseNumber"
            value={formData.licenseNumber}
            onChange={(e) => handleInputChange('licenseNumber', e.target.value)}
            error={validationErrors.licenseNumber}
            placeholder="Enter license number"
            leftIcon={<FiFileText />}
            required
          />
        </div>

        <div className="form-group">
          <Input
            label="Tax ID / EIN"
            name="taxId"
            value={formData.taxId}
            onChange={(e) => handleInputChange('taxId', e.target.value)}
            placeholder="Enter tax ID"
            leftIcon={<FiCreditCard />}
          />
        </div>

        {/* Established Year and Website */}
        <div className="form-group">
          <Input
            label="Established Year"
            name="establishedYear"
            type="number"
            value={formData.establishedYear}
            onChange={(e) => handleInputChange('establishedYear', e.target.value)}
            placeholder="YYYY"
            leftIcon={<FiCalendar />}
            min="1800"
            max={new Date().getFullYear()}
          />
        </div>

        <div className="form-group">
          <Input
            label="Website"
            name="website"
            value={formData.website}
            onChange={(e) => handleInputChange('website', e.target.value)}
            placeholder="https://www.yourhospital.com"
            leftIcon={<FiGlobe />}
          />
        </div>

        {/* Contact Information */}
        <div className="form-group">
          <Input
            label="Main Phone Number"
            name="phone"
            value={formData.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            error={validationErrors.phone}
            placeholder="+1 (555) 123-4567"
            leftIcon={<FiPhone />}
            required
          />
        </div>

        <div className="form-group">
          <Input
            label="Emergency Phone"
            name="emergencyPhone"
            value={formData.emergencyPhone}
            onChange={(e) => handleInputChange('emergencyPhone', e.target.value)}
            placeholder="+1 (555) 123-4567"
            leftIcon={<FiPhone />}
          />
        </div>

        {/* Address Information */}
        <div className="form-group full-width">
          <Input
            label="Street Address"
            name="address.street"
            value={formData.address.street}
            onChange={(e) => handleInputChange('address.street', e.target.value)}
            error={validationErrors['address.street']}
            placeholder="Enter street address"
            leftIcon={<FiMapPin />}
            required
          />
        </div>

        <div className="form-group">
          <Input
            label="City"
            name="address.city"
            value={formData.address.city}
            onChange={(e) => handleInputChange('address.city', e.target.value)}
            error={validationErrors['address.city']}
            placeholder="Enter city"
            required
          />
        </div>

        <div className="form-group">
          <Select
            label="State/Province"
            name="address.state"
            value={formData.address.state}
            onChange={(value) => handleInputChange('address.state', value)}
            options={US_STATES}
            error={validationErrors['address.state']}
            placeholder="Select state"
            required
          />
        </div>

        <div className="form-group">
          <Input
            label="ZIP/Postal Code"
            name="address.zipCode"
            value={formData.address.zipCode}
            onChange={(e) => handleInputChange('address.zipCode', e.target.value)}
            error={validationErrors['address.zipCode']}
            placeholder="12345"
            required
          />
        </div>

        <div className="form-group">
          <Select
            label="Country"
            name="address.country"
            value={formData.address.country}
            onChange={(value) => handleInputChange('address.country', value)}
            options={COUNTRIES}
          />
        </div>

        {/* Description */}
        <div className="form-group full-width">
          <TextArea
            label="Hospital Description"
            name="description"
            value={formData.description}
            onChange={(e) => handleInputChange('description', e.target.value)}
            placeholder="Brief description of your hospital and services"
            rows={4}
          />
        </div>
      </div>
    </div>
  );

  const renderAdminDetailsStep = () => (
    <div className="registration-step">
      <div className="step-header">
        <h2>Administrator Details</h2>
        <p>Information about the hospital administrator who will manage the account</p>
      </div>

      <div className="form-grid">
        {/* Name */}
        <div className="form-group">
          <Input
            label="First Name"
            name="admin.firstName"
            value={formData.admin.firstName}
            onChange={(e) => handleInputChange('admin.firstName', e.target.value)}
            error={validationErrors['admin.firstName']}
            placeholder="Enter first name"
            leftIcon={<FiUser />}
            required
          />
        </div>

        <div className="form-group">
          <Input
            label="Last Name"
            name="admin.lastName"
            value={formData.admin.lastName}
            onChange={(e) => handleInputChange('admin.lastName', e.target.value)}
            error={validationErrors['admin.lastName']}
            placeholder="Enter last name"
            leftIcon={<FiUser />}
            required
          />
        </div>

        {/* Contact Information */}
        <div className="form-group">
          <Input
            label="Email Address"
            name="admin.email"
            type="email"
            value={formData.admin.email}
            onChange={(e) => handleInputChange('admin.email', e.target.value)}
            error={validationErrors['admin.email']}
            placeholder="admin@hospital.com"
            leftIcon={<FiMail />}
            required
          />
        </div>

        <div className="form-group">
          <Input
            label="Phone Number"
            name="admin.phone"
            value={formData.admin.phone}
            onChange={(e) => handleInputChange('admin.phone', e.target.value)}
            placeholder="+1 (555) 123-4567"
            leftIcon={<FiPhone />}
          />
        </div>

        {/* Position Information */}
        <div className="form-group">
          <Input
            label="Position/Title"
            name="admin.position"
            value={formData.admin.position}
            onChange={(e) => handleInputChange('admin.position', e.target.value)}
            placeholder="Hospital Administrator"
            leftIcon={<FiUser />}
          />
        </div>

        <div className="form-group">
          <Input
            label="Department"
            name="admin.department"
            value={formData.admin.department}
            onChange={(e) => handleInputChange('admin.department', e.target.value)}
            placeholder="Administration"
            leftIcon={<FiBuilding />}
          />
        </div>

        {/* Password */}
        <div className="form-group">
          <Input
            label="Password"
            name="admin.password"
            type={showPassword ? 'text' : 'password'}
            value={formData.admin.password}
            onChange={(e) => handleInputChange('admin.password', e.target.value)}
            error={validationErrors['admin.password']}
            placeholder="Enter password"
            leftIcon={<FiLock />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="password-toggle"
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            }
            required
          />
        </div>

        <div className="form-group">
          <Input
            label="Confirm Password"
            name="admin.confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            value={formData.admin.confirmPassword}
            onChange={(e) => handleInputChange('admin.confirmPassword', e.target.value)}
            error={validationErrors['admin.confirmPassword']}
            placeholder="Confirm password"
            leftIcon={<FiLock />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="password-toggle"
              >
                {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            }
            required
          />
        </div>

        {/* Staff Information */}
        <div className="form-section full-width">
          <h3>Staff Information</h3>
          <div className="staff-grid">
            <div className="form-group">
              <Input
                label="Number of Doctors"
                name="staffCounts.doctors"
                type="number"
                value={formData.staffCounts.doctors}
                onChange={(e) => handleInputChange('staffCounts.doctors', e.target.value)}
                placeholder="0"
                leftIcon={<FiUsers />}
                min="0"
              />
            </div>

            <div className="form-group">
              <Input
                label="Number of Nurses"
                name="staffCounts.nurses"
                type="number"
                value={formData.staffCounts.nurses}
                onChange={(e) => handleInputChange('staffCounts.nurses', e.target.value)}
                placeholder="0"
                leftIcon={<FiUsers />}
                min="0"
              />
            </div>

            <div className="form-group">
              <Input
                label="Support Staff"
                name="staffCounts.supportStaff"
                type="number"
                value={formData.staffCounts.supportStaff}
                onChange={(e) => handleInputChange('staffCounts.supportStaff', e.target.value)}
                placeholder="0"
                leftIcon={<FiUsers />}
                min="0"
              />
            </div>

            <div className="form-group">
              <Input
                label="Admin Staff"
                name="staffCounts.adminStaff"
                type="number"
                value={formData.staffCounts.adminStaff}
                onChange={(e) => handleInputChange('staffCounts.adminStaff', e.target.value)}
                placeholder="0"
                leftIcon={<FiUsers />}
                min="0"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderVerificationStep = () => (
    <div className="registration-step">
      <div className="step-header">
        <h2>Document Verification</h2>
        <p>Upload required documents for hospital verification</p>
      </div>

      <div className="documents-grid">
        {/* Hospital License */}
        <div className="document-upload-section">
          <h3>Hospital License <span className="required">*</span></h3>
          <p>Upload your current medical facility license</p>
          
          <FileUpload
            onFileSelect={(file) => handleFileUpload('hospitalLicense', file)}
            accept=".pdf,.jpg,.jpeg,.png"
            loading={documentUploading.hospitalLicense}
            error={validationErrors['documents.hospitalLicense']}
            file={formData.documents.hospitalLicense}
          />
        </div>

        {/* Business Registration */}
        <div className="document-upload-section">
          <h3>Business Registration <span className="required">*</span></h3>
          <p>Upload business registration certificate</p>
          
          <FileUpload
            onFileSelect={(file) => handleFileUpload('businessRegistration', file)}
            accept=".pdf,.jpg,.jpeg,.png"
            loading={documentUploading.businessRegistration}
            error={validationErrors['documents.businessRegistration']}
            file={formData.documents.businessRegistration}
          />
        </div>

        {/* Tax Certificate */}
        <div className="document-upload-section">
          <h3>Tax Certificate</h3>
          <p>Upload tax registration certificate (optional)</p>
          
          <FileUpload
            onFileSelect={(file) => handleFileUpload('taxCertificate', file)}
            accept=".pdf,.jpg,.jpeg,.png"
            loading={documentUploading.taxCertificate}
            error={validationErrors['documents.taxCertificate']}
            file={formData.documents.taxCertificate}
          />
        </div>

        {/* Insurance Certificate */}
        <div className="document-upload-section">
          <h3>Insurance Certificate</h3>
          <p>Upload professional liability insurance certificate</p>
          
          <FileUpload
            onFileSelect={(file) => handleFileUpload('insuranceCertificate', file)}
            accept=".pdf,.jpg,.jpeg,.png"
            loading={documentUploading.insuranceCertificate}
            error={validationErrors['documents.insuranceCertificate']}
            file={formData.documents.insuranceCertificate}
          />
        </div>

        {/* Administrator ID */}
        <div className="document-upload-section">
          <h3>Administrator ID <span className="required">*</span></h3>
          <p>Upload photo ID of the hospital administrator</p>
          
          <FileUpload
            onFileSelect={(file) => handleFileUpload('administratorId', file)}
            accept=".pdf,.jpg,.jpeg,.png"
            loading={documentUploading.administratorId}
            error={validationErrors['documents.administratorId']}
            file={formData.documents.administratorId}
          />
        </div>
      </div>

      <div className="verification-notice">
        <FiInfo className="notice-icon" />
        <div className="notice-content">
          <h4>Verification Process</h4>
          <p>All uploaded documents will be reviewed by our team within 2-3 business days. You will receive an email notification once the verification is complete.</p>
        </div>
      </div>
    </div>
  );

  const renderSubscriptionStep = () => (
    <div className="registration-step">
      <div className="step-header">
        <h2>Choose Your Plan</h2>
        <p>Select the subscription plan that best fits your hospital's needs</p>
      </div>

      <div className="subscription-plans">
        {SUBSCRIPTION_PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`plan-card ${formData.selectedPlan === plan.id ? 'selected' : ''} ${plan.popular ? 'popular' : ''}`}
            onClick={() => handleInputChange('selectedPlan', plan.id)}
          >
            {plan.popular && <div className="popular-badge">Most Popular</div>}
            
            <div className="plan-header">
              <h3>{plan.name}</h3>
              <div className="plan-price">
                <span className="price">${plan.price}</span>
                <span className="period">/{plan.period}</span>
              </div>
            </div>

            <div className="plan-features">
              {plan.features.map((feature, index) => (
                <div key={index} className="feature-item">
                  <FiCheck className="feature-icon" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <div className="plan-select">
              {formData.selectedPlan === plan.id ? (
                <div className="selected-indicator">
                  <FiCheckCircle />
                  Selected
                </div>
              ) : (
                <Button variant="outline" onClick={() => handleInputChange('selectedPlan', plan.id)}>
                  Select Plan
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="billing-cycle">
        <h3>Billing Cycle</h3>
        <div className="cycle-options">
          <label className="cycle-option">
            <input
              type="radio"
              name="billingCycle"
              value="monthly"
              checked={formData.billingCycle === 'monthly'}
              onChange={(e) => handleInputChange('billingCycle', e.target.value)}
            />
            <span>Monthly Billing</span>
          </label>
          <label className="cycle-option">
            <input
              type="radio"
              name="billingCycle"
              value="yearly"
              checked={formData.billingCycle === 'yearly'}
              onChange={(e) => handleInputChange('billingCycle', e.target.value)}
            />
            <span>Yearly Billing (Save 20%)</span>
          </label>
        </div>
      </div>

      <div className="plan-summary">
        <h3>Plan Summary</h3>
        <div className="summary-details">
          <div className="summary-item">
            <span>Selected Plan:</span>
            <strong>{SUBSCRIPTION_PLANS.find(p => p.id === formData.selectedPlan)?.name}</strong>
          </div>
          <div className="summary-item">
            <span>Billing Cycle:</span>
            <strong>{formData.billingCycle === 'yearly' ? 'Yearly (20% off)' : 'Monthly'}</strong>
          </div>
          <div className="summary-item total">
            <span>Total:</span>
            <strong>
              ${formData.billingCycle === 'yearly' 
                ? Math.round(SUBSCRIPTION_PLANS.find(p => p.id === formData.selectedPlan)?.price * 12 * 0.8)
                : SUBSCRIPTION_PLANS.find(p => p.id === formData.selectedPlan)?.price}
              /{formData.billingCycle === 'yearly' ? 'year' : 'month'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );

  const renderConfirmationStep = () => {
    if (registrationComplete && registrationData) {
      return (
        <div className="registration-step">
          <div className="success-container">
            <FiCheckCircle className="success-icon" />
            <h2>Registration Submitted Successfully!</h2>
            
            {registrationData.requiresApproval ? (
              <div className="approval-pending">
                <h3>Approval Pending</h3>
                <p>Your hospital registration has been submitted for review. Our team will verify your documents and approve your account within 2-3 business days.</p>
                                <div className="next-steps">
                  <h4>What happens next?</h4>
                  <div className="steps-list">
                    <div className="step-item">
                      <div className="step-number">1</div>
                      <div className="step-content">
                        <strong>Document Review</strong>
                        <p>Our team will verify all uploaded documents</p>
                      </div>
                    </div>
                    <div className="step-item">
                      <div className="step-number">2</div>
                      <div className="step-content">
                        <strong>Account Approval</strong>
                        <p>You'll receive an email once your account is approved</p>
                      </div>
                    </div>
                    <div className="step-item">
                      <div className="step-number">3</div>
                      <div className="step-content">
                        <strong>Platform Access</strong>
                        <p>Start using the healthcare management platform</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="contact-info">
                  <h4>Need Help?</h4>
                  <p>If you have any questions, please contact our support team:</p>
                  <div className="contact-details">
                    <div className="contact-item">
                      <FiMail />
                      <span>support@healthcareai.com</span>
                    </div>
                    <div className="contact-item">
                      <FiPhone />
                      <span>+1 (555) 123-4567</span>
                    </div>
                  </div>
                </div>

                <div className="registration-details">
                  <h4>Registration Details</h4>
                  <div className="details-grid">
                    <div className="detail-item">
                      <span className="label">Hospital Name:</span>
                      <span className="value">{formData.hospitalName}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Administrator:</span>
                      <span className="value">{formData.admin.firstName} {formData.admin.lastName}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Email:</span>
                      <span className="value">{formData.admin.email}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Selected Plan:</span>
                      <span className="value">{SUBSCRIPTION_PLANS.find(p => p.id === formData.selectedPlan)?.name}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Registration ID:</span>
                      <span className="value">{registrationData.registrationId}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="auto-approval">
                <h3>Account Created Successfully!</h3>
                <p>Your account has been automatically approved. You can now log in to your dashboard.</p>
                
                <Button
                  onClick={() => navigate('/hospital/login', {
                    state: { email: formData.admin.email }
                  })}
                  className="btn-primary"
                >
                  Go to Login
                </Button>
              </div>
            )}

            <div className="action-buttons">
              <Button
                onClick={() => navigate('/hospital/login')}
                variant="outline"
              >
                Back to Login
              </Button>
              <Button
                onClick={() => navigate('/')}
                variant="outline"
              >
                Go to Homepage
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="registration-step">
        <div className="step-header">
          <h2>Review & Confirm</h2>
          <p>Please review your information and accept the terms to complete registration</p>
        </div>

        {/* Registration Summary */}
        <div className="registration-summary">
          <div className="summary-section">
            <h3>Hospital Information</h3>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="label">Name:</span>
                <span className="value">{formData.hospitalName}</span>
              </div>
              <div className="summary-item">
                <span className="label">Type:</span>
                <span className="value">{HOSPITAL_TYPES.find(t => t.value === formData.hospitalType)?.label}</span>
              </div>
              <div className="summary-item">
                <span className="label">Size:</span>
                <span className="value">{HOSPITAL_SIZES.find(s => s.value === formData.hospitalSize)?.label}</span>
              </div>
              <div className="summary-item">
                <span className="label">Address:</span>
                <span className="value">
                  {formData.address.street}, {formData.address.city}, {formData.address.state} {formData.address.zipCode}
                </span>
              </div>
            </div>
          </div>

          <div className="summary-section">
            <h3>Administrator</h3>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="label">Name:</span>
                <span className="value">{formData.admin.firstName} {formData.admin.lastName}</span>
              </div>
              <div className="summary-item">
                <span className="label">Email:</span>
                <span className="value">{formData.admin.email}</span>
              </div>
              <div className="summary-item">
                <span className="label">Position:</span>
                <span className="value">{formData.admin.position || 'Hospital Administrator'}</span>
              </div>
            </div>
          </div>

          <div className="summary-section">
            <h3>Subscription Plan</h3>
            <div className="plan-summary-card">
              <div className="plan-info">
                <h4>{SUBSCRIPTION_PLANS.find(p => p.id === formData.selectedPlan)?.name}</h4>
                <div className="plan-pricing">
                  <span className="price">
                    ${formData.billingCycle === 'yearly' 
                      ? Math.round(SUBSCRIPTION_PLANS.find(p => p.id === formData.selectedPlan)?.price * 12 * 0.8)
                      : SUBSCRIPTION_PLANS.find(p => p.id === formData.selectedPlan)?.price}
                  </span>
                  <span className="period">/{formData.billingCycle === 'yearly' ? 'year' : 'month'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Terms and Agreements */}
        <div className="agreements-section">
          <h3>Terms and Agreements</h3>
          
          <div className="agreement-item">
            <Checkbox
              checked={formData.agreements.termsOfService}
              onChange={(checked) => handleInputChange('agreements.termsOfService', checked)}
              error={validationErrors['agreements.termsOfService']}
            />
            <label>
              I agree to the <Link to="/terms" target="_blank">Terms of Service</Link>
              <span className="required">*</span>
            </label>
          </div>

          <div className="agreement-item">
            <Checkbox
              checked={formData.agreements.privacyPolicy}
              onChange={(checked) => handleInputChange('agreements.privacyPolicy', checked)}
              error={validationErrors['agreements.privacyPolicy']}
            />
            <label>
              I agree to the <Link to="/privacy" target="_blank">Privacy Policy</Link>
              <span className="required">*</span>
            </label>
          </div>

          <div className="agreement-item">
            <Checkbox
              checked={formData.agreements.hipaaCompliance}
              onChange={(checked) => handleInputChange('agreements.hipaaCompliance', checked)}
              error={validationErrors['agreements.hipaaCompliance']}
            />
            <label>
              I acknowledge HIPAA compliance requirements and agree to maintain patient data security standards
              <span className="required">*</span>
            </label>
          </div>

          <div className="agreement-item">
            <Checkbox
              checked={formData.agreements.dataProcessing}
              onChange={(checked) => handleInputChange('agreements.dataProcessing', checked)}
            />
            <label>
              I consent to data processing for healthcare analytics and AI model training (anonymized)
            </label>
          </div>
        </div>

        {/* Error Display */}
        {validationErrors.registration && (
          <ErrorMessage message={validationErrors.registration} />
        )}

        {/* Submit Button */}
        <div className="submit-section">
          <Button
            onClick={handleRegistration}
            disabled={isSubmitting}
            className="btn-primary btn-large"
          >
            {isSubmitting ? (
              <>
                <LoadingSpinner size="sm" />
                Processing Registration...
              </>
            ) : (
              <>
                <FiCheckCircle />
                Complete Registration
              </>
            )}
          </Button>
        </div>
      </div>
    );
  };

  // Step progress indicator
  const renderStepIndicator = () => {
    const steps = [
      { key: REGISTRATION_STEPS.HOSPITAL_INFO, label: 'Hospital Info', icon: <FiBuilding /> },
      { key: REGISTRATION_STEPS.ADMIN_DETAILS, label: 'Admin Details', icon: <FiUser /> },
      { key: REGISTRATION_STEPS.VERIFICATION, label: 'Verification', icon: <FiFileText /> },
      { key: REGISTRATION_STEPS.SUBSCRIPTION, label: 'Subscription', icon: <FiCreditCard /> },
      { key: REGISTRATION_STEPS.CONFIRMATION, label: 'Confirmation', icon: <FiCheckCircle /> }
    ];

    return (
      <div className="step-indicator">
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${stepProgress}%` }}
          ></div>
        </div>
        
        <div className="steps">
          {steps.map((step, index) => (
            <div
              key={step.key}
              className={`step-item ${
                currentStep === step.key ? 'current' : 
                completedSteps.has(step.key) ? 'completed' : ''
              }`}
              onClick={() => {
                if (completedSteps.has(step.key) || currentStep === step.key) {
                  setCurrentStep(step.key);
                }
              }}
            >
              <div className="step-icon">
                {completedSteps.has(step.key) ? <FiCheck /> : step.icon}
              </div>
              <span className="step-label">{step.label}</span>
              <span className="step-number">{index + 1}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Main render
  return (
    <div className="hospital-register-container">
      {/* Background */}
      <div className="register-background">
        <div className="background-pattern"></div>
        <div className="background-gradient"></div>
      </div>

      {/* Header */}
      <div className="register-header">
        <div className="brand-section">
          <Link to="/" className="brand-logo">
            <FiBuilding className="logo-icon" />
            <span className="brand-name">HealthcareAI</span>
          </Link>
          <div className="header-info">
            <h1>Hospital Registration</h1>
            <p>Join our network of healthcare providers</p>
          </div>
        </div>

        <div className="header-actions">
          <span className="login-prompt">Already have an account?</span>
          <Link to="/hospital/login" className="login-link">
            Sign In
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="register-content">
        <div className="register-container">
          {/* Step Indicator */}
          {!registrationComplete && renderStepIndicator()}

          {/* Step Content */}
          <div className="step-content">
            <Card className="registration-card">
              {currentStep === REGISTRATION_STEPS.HOSPITAL_INFO && renderHospitalInfoStep()}
              {currentStep === REGISTRATION_STEPS.ADMIN_DETAILS && renderAdminDetailsStep()}
              {currentStep === REGISTRATION_STEPS.VERIFICATION && renderVerificationStep()}
              {currentStep === REGISTRATION_STEPS.SUBSCRIPTION && renderSubscriptionStep()}
              {currentStep === REGISTRATION_STEPS.CONFIRMATION && renderConfirmationStep()}
            </Card>
          </div>

          {/* Navigation Buttons */}
          {!registrationComplete && (
            <div className="navigation-buttons">
              <Button
                onClick={goToPreviousStep}
                variant="outline"
                disabled={currentStep === REGISTRATION_STEPS.HOSPITAL_INFO}
              >
                <FiArrowLeft />
                Previous
              </Button>

              {currentStep !== REGISTRATION_STEPS.CONFIRMATION ? (
                <Button
                  onClick={goToNextStep}
                  className="btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    <>
                      Next
                      <FiArrowRight />
                    </>
                  )}
                </Button>
              ) : null}
            </div>
          )}
        </div>

        {/* Help Section */}
        <div className="help-section">
          <Card className="help-card">
            <FiInfo className="help-icon" />
            <div className="help-content">
              <h3>Need Help?</h3>
              <p>Our team is here to assist you with the registration process</p>
              <div className="help-contacts">
                <a href="mailto:support@healthcareai.com" className="help-link">
                  <FiMail />
                  Email Support
                </a>
                <a href="tel:+15551234567" className="help-link">
                  <FiPhone />
                  Call Us
                </a>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <div className="register-footer">
        <div className="footer-content">
          <div className="footer-links">
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/help">Help Center</Link>
            <Link to="/contact">Contact Us</Link>
          </div>
          <div className="footer-security">
            <FiShield className="security-icon" />
            <span>Your data is protected with enterprise-grade security</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalRegister;

                