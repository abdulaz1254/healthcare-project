import axios from 'axios';

// API Configuration
const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api',
  TIMEOUT: 30000,
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000,
};

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Token management
const tokenManager = {
  getAccessToken: () => {
    const rememberMe = localStorage.getItem('healthcareAI_rememberMe') === 'true';
    const storage = rememberMe ? localStorage : sessionStorage;
    return storage.getItem('healthcareAI_accessToken');
  },
  
  getRefreshToken: () => {
    const rememberMe = localStorage.getItem('healthcareAI_rememberMe') === 'true';
    const storage = rememberMe ? localStorage : sessionStorage;
    return storage.getItem('healthcareAI_refreshToken');
  },
  
  setTokens: (accessToken, refreshToken, rememberMe = false) => {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('healthcareAI_accessToken', accessToken);
    storage.setItem('healthcareAI_refreshToken', refreshToken);
    localStorage.setItem('healthcareAI_rememberMe', rememberMe.toString());
  },
  
  clearTokens: () => {
    localStorage.removeItem('healthcareAI_accessToken');
    localStorage.removeItem('healthcareAI_refreshToken');
    localStorage.removeItem('healthcareAI_rememberMe');
    sessionStorage.removeItem('healthcareAI_accessToken');
    sessionStorage.removeItem('healthcareAI_refreshToken');
  }
};

// Request interceptor for adding auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = tokenManager.getAccessToken();
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add request timestamp for debugging
    config.metadata = { startTime: new Date() };
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling auth and errors
apiClient.interceptors.response.use(
  (response) => {
    // Add response time for debugging
    response.config.metadata.endTime = new Date();
    response.duration = response.config.metadata.endTime - response.config.metadata.startTime;
    
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // Handle token expiration
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = tokenManager.getRefreshToken();
        if (refreshToken) {
          const response = await axios.post(`${API_CONFIG.BASE_URL}/auth/refresh`, {
            refreshToken
          });
          
          const { accessToken, refreshToken: newRefreshToken } = response.data;
          const rememberMe = localStorage.getItem('healthcareAI_rememberMe') === 'true';
          
          tokenManager.setTokens(accessToken, newRefreshToken, rememberMe);
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, clear tokens and redirect to login
        tokenManager.clearTokens();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

// Utility function for retrying failed requests
const retryRequest = async (requestFn, maxRetries = API_CONFIG.MAX_RETRIES) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await requestFn();
    } catch (error) {
      if (attempt === maxRetries) {
        throw error;
      }
      
      // Exponential backoff
      const delay = API_CONFIG.RETRY_DELAY * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

// ============================================================================
// AUTHENTICATION API
// ============================================================================

export const authAPI = {
  // User login
  login: async (credentials) => {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
  },
  
  // User registration
  register: async (userData) => {
    const response = await apiClient.post('/auth/register', userData);
    return response.data;
  },
  
  // Hospital registration
  registerHospital: async (hospitalData) => {
    const response = await apiClient.post('/auth/register/hospital', hospitalData);
    return response.data;
  },
  
  // Logout
  logout: async () => {
    const refreshToken = tokenManager.getRefreshToken();
    try {
      await apiClient.post('/auth/logout', { refreshToken });
    } finally {
      tokenManager.clearTokens();
    }
  },
  
  // Refresh token
  refreshToken: async () => {
    const refreshToken = tokenManager.getRefreshToken();
    const response = await apiClient.post('/auth/refresh', { refreshToken });
    return response.data;
  },
  
  // Verify MFA
  verifyMFA: async (token, code, method = 'email') => {
    const response = await apiClient.post('/auth/verify-mfa', { token, code, method });
    return response.data;
  },
  
  // Resend MFA code
  resendMFA: async (email, method = 'email') => {
    const response = await apiClient.post('/auth/resend-mfa', { email, method });
    return response.data;
  },
  
  // Forgot password
  forgotPassword: async (email, userType = 'patient') => {
    const response = await apiClient.post('/auth/forgot-password', { email, userType });
    return response.data;
  },
  
  // Reset password
  resetPassword: async (token, newPassword) => {
    const response = await apiClient.post('/auth/reset-password', { token, newPassword });
    return response.data;
  },
  
  // Change password
  changePassword: async (currentPassword, newPassword) => {
    const response = await apiClient.post('/auth/change-password', {
      currentPassword,
      newPassword
    });
    return response.data;
  },
  
  // Verify email
  verifyEmail: async (token) => {
    const response = await apiClient.post('/auth/verify-email', { token });
    return response.data;
  },
  
  // Update profile
  updateProfile: async (profileData) => {
    const response = await apiClient.put('/auth/profile', profileData);
    return response.data;
  },
  
  // Get current user
  getCurrentUser: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  }
};

// ============================================================================
// HEALTH API
// ============================================================================

export const healthAPI = {
  // Health records
  getHealthRecords: async (params = {}) => {
    const response = await apiClient.get('/health/records', { params });
    return response.data;
  },
  
  addHealthRecord: async (recordData) => {
    const response = await apiClient.post('/health/records', recordData);
    return response.data;
  },
  
  updateHealthRecord: async (recordId, updateData) => {
    const response = await apiClient.put(`/health/records/${recordId}`, updateData);
    return response.data;
  },
  
  deleteHealthRecord: async (recordId) => {
    await apiClient.delete(`/health/records/${recordId}`);
  },
  
  // Vital signs
  addVitalSigns: async (vitalData) => {
    const response = await apiClient.post('/health/vital-signs', vitalData);
    return response.data;
  },
  
  getVitalSigns: async (params = {}) => {
    const response = await apiClient.get('/health/vital-signs', { params });
    return response.data;
  },
  
  // Daily health data
  addDailyHealthData: async (healthData) => {
    const response = await apiClient.post('/health/daily-data', healthData);
    return response.data;
  },
  
  getDailyHealthData: async (params = {}) => {
    const response = await apiClient.get('/health/daily-data', { params });
    return response.data;
  },
  
  // Health trends and analytics
  getHealthTrends: async (timeframe = '30d') => {
    const response = await apiClient.get('/health/trends', { params: { timeframe } });
    return response.data;
  },
  
  analyzeHealthData: async (analysisData) => {
    const response = await apiClient.post('/health/analyze', analysisData);
    return response.data;
  },
  
  // Symptoms
  analyzeSymptoms: async (symptomsData) => {
    const response = await apiClient.post('/health/symptoms/analyze', symptomsData);
    return response.data;
  },
  
  // Medications
  getMedications: async () => {
    const response = await apiClient.get('/health/medications');
    return response.data;
  },
  
  addMedication: async (medicationData) => {
    const response = await apiClient.post('/health/medications', medicationData);
    return response.data;
  },
  
  updateMedication: async (medicationId, updateData) => {
    const response = await apiClient.put(`/health/medications/${medicationId}`, updateData);
    return response.data;
  },
  
  recordMedicationTaken: async (medicationId, takenData) => {
    const response = await apiClient.post(`/health/medications/${medicationId}/taken`, takenData);
    return response.data;
  },
  
  // Health reports
  generateHealthReport: async (reportParams) => {
    const response = await apiClient.post('/health/reports/generate', reportParams);
    return response.data;
  },
  
  // Health predictions
  getHealthPredictions: async (predictionData) => {
    const response = await apiClient.post('/health/predictions', predictionData);
    return response.data;
  }
};

// ============================================================================
// AI CONSULTATION API
// ============================================================================

export const aiConsultationAPI = {
  // Start consultation
  startConsultation: async (consultationData) => {
    const response = await apiClient.post('/health/consultations', consultationData);
    return response.data;
  },
  
  // Send message in consultation
  sendMessage: async (messageData) => {
    const response = await apiClient.post('/health/consultations/message', messageData);
    return response.data;
  },
  
  // Get consultation history
  getConsultationHistory: async (params = {}) => {
    const response = await apiClient.get('/health/consultations', { params });
    return response.data;
  },
  
  // Update consultation
  updateConsultation: async (consultationId, updateData) => {
    const response = await apiClient.put(`/health/consultations/${consultationId}`, updateData);
    return response.data;
  },
  
  // End consultation
  endConsultation: async (consultationId, summary) => {
    const response = await apiClient.put(`/health/consultations/${consultationId}/end`, { summary });
    return response.data;
  },
  
  // Get AI recommendations
  getAIRecommendations: async (consultationId) => {
    const response = await apiClient.get(`/health/consultations/${consultationId}/recommendations`);
    return response.data;
  }
};

// ============================================================================
// APPOINTMENTS API
// ============================================================================

export const appointmentsAPI = {
  // Get appointments
  getAppointments: async (params = {}) => {
    const response = await apiClient.get('/health/appointments', { params });
    return response.data;
  },
  
  // Book appointment
  bookAppointment: async (appointmentData) => {
    const response = await apiClient.post('/health/appointments', appointmentData);
    return response.data;
  },
  
  // Update appointment
  updateAppointment: async (appointmentId, updateData) => {
    const response = await apiClient.put(`/health/appointments/${appointmentId}`, updateData);
    return response.data;
  },
  
  // Cancel appointment
  cancelAppointment: async (appointmentId, reason = '') => {
    const response = await apiClient.put(`/health/appointments/${appointmentId}/cancel`, { reason });
    return response.data;
  },
  
  // Get available slots
  getAvailableSlots: async (hospitalId, doctorId, date) => {
    const response = await apiClient.get('/health/appointments/available-slots', {
      params: { hospitalId, doctorId, date }
    });
    return response.data;
  },
  
  // Update appointment status
  updateAppointmentStatus: async (appointmentId, status) => {
    const response = await apiClient.put(`/health/appointments/${appointmentId}/status`, { status });
    return response.data;
  }
};

// ============================================================================
// HOSPITAL API
// ============================================================================

export const hospitalAPI = {
  // Hospital management
  getHospitals: async (params = {}) => {
    const response = await apiClient.get('/hospitals', { params });
    return response.data;
  },
  
  searchHospitals: async (query, params = {}) => {
    const response = await apiClient.get('/hospitals/search', {
      params: { q: query, ...params }
    });
    return response.data;
  },
  
  getHospitalById: async (hospitalId) => {
    const response = await apiClient.get(`/hospitals/${hospitalId}`);
    return response.data;
  },
  
  verifyHospitalCode: async (code) => {
    const response = await apiClient.get(`/hospitals/verify/${code}`);
    return response.data;
  },
  
  // Hospital dashboard
  getDashboardOverview: async (hospitalId) => {
    const response = await apiClient.get(`/hospital/dashboard/overview`, {
      params: { hospitalId }
    });
    return response.data;
  },
  
  getHospitalAnalytics: async (hospitalId, period = 'month') => {
    const response = await apiClient.get('/hospital/analytics', {
      params: { hospitalId, period }
    });
    return response.data;
  },
  
  // Doctors management
  getDoctors: async (hospitalId, params = {}) => {
    const response = await apiClient.get('/hospital/doctors', {
      params: { hospitalId, ...params }
    });
    return response.data;
  },
  
  addDoctor: async (doctorData) => {
    const response = await apiClient.post('/hospital/doctors', doctorData);
    return response.data;
  },
  
  updateDoctor: async (doctorId, updateData) => {
    const response = await apiClient.put(`/hospital/doctors/${doctorId}`, updateData);
    return response.data;
  },
  
  deleteDoctor: async (doctorId) => {
    await apiClient.delete(`/hospital/doctors/${doctorId}`);
  },
  
  updateDoctorStatus: async (doctorId, status) => {
    const response = await apiClient.put(`/hospital/doctors/${doctorId}/status`, { status });
    return response.data;
  },
  
  // Hospital appointments
  getHospitalAppointments: async (hospitalId, params = {}) => {
    const response = await apiClient.get('/hospital/appointments', {
      params: { hospitalId, ...params }
    });
    return response.data;
  },
  
  // Hospital patients
  getHospitalPatients: async (hospitalId, params = {}) => {
    const response = await apiClient.get('/hospital/patients', {
      params: { hospitalId, ...params }
    });
    return response.data;
  },
  
  // Hospital resources
  getHospitalResources: async (hospitalId) => {
    const response = await apiClient.get('/hospital/resources', {
      params: { hospitalId }
    });
    return response.data;
  },
  
  updateHospitalResources: async (hospitalId, resourcesData) => {
    const response = await apiClient.put(`/hospital/resources`, {
      hospitalId,
      ...resourcesData
    });
    return response.data;
  },
  
  // Hospital notifications
  getHospitalNotifications: async (hospitalId, params = {}) => {
    const response = await apiClient.get('/hospital/notifications', {
      params: { hospitalId, ...params }
    });
    return response.data;
  },
  
  getHospitalAlerts: async (hospitalId, active = true) => {
    const response = await apiClient.get('/hospital/alerts', {
      params: { hospitalId, active }
    });
    return response.data;
  },
  
  // Hospital settings
  getHospitalSettings: async (hospitalId) => {
    const response = await apiClient.get(`/hospital/settings/${hospitalId}`);
    return response.data;
  },
  
  updateHospitalSettings: async (hospitalId, settings) => {
    const response = await apiClient.put(`/hospital/settings/${hospitalId}`, settings);
    return response.data;
  },
  
  // Export data
  exportHospitalData: async (hospitalId, type, format = 'csv', params = {}) => {
    const response = await apiClient.get(`/hospital/export/${type}`, {
      params: { hospitalId, format, ...params },
      responseType: 'blob'
    });
    return response.data;
  },
  
  // Hospital services and facilities
  getHospitalServices: async () => {
    const response = await apiClient.get('/hospitals/services');
    return response.data;
  },
  
  getHospitalFacilities: async () => {
    const response = await apiClient.get('/hospitals/facilities');
    return response.data;
  },
  
  getHospitalSpecialties: async () => {
    const response = await apiClient.get('/hospitals/specialties');
    return response.data;
  }
};

// ============================================================================
// FILE UPLOAD API
// ============================================================================

export const uploadAPI = {
  // Upload hospital documents
  uploadHospitalDocument: async (formData, onProgress = null) => {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    };
    
    if (onProgress) {
      config.onUploadProgress = (progressEvent) => {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(progress);
      };
    }
    
    const response = await apiClient.post('/upload/hospital-document', formData, config);
    return response.data;
  },
  
  // Upload health documents
  uploadHealthDocument: async (formData, onProgress = null) => {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    };
    
    if (onProgress) {
      config.onUploadProgress = (progressEvent) => {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(progress);
      };
    }
    
    const response = await apiClient.post('/upload/health-document', formData, config);
    return response.data;
  },
  
  // Upload profile image
  uploadProfileImage: async (formData, onProgress = null) => {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    };
    
    if (onProgress) {
      config.onUploadProgress = (progressEvent) => {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(progress);
      };
    }
    
    const response = await apiClient.post('/upload/profile-image', formData, config);
    return response.data;
  },
  
  // Delete uploaded file
  deleteUploadedFile: async (fileId) => {
    await apiClient.delete(`/upload/file/${fileId}`);
  }
};

// ============================================================================
// GEMINI AI API
// ============================================================================

export const geminiAPI = {
  // AI consultation
  getAIConsultation: async (consultationData) => {
    const response = await apiClient.post('/ai/consultation', consultationData);
    return response.data;
  },
  
  // Health analysis
  analyzeHealthWithAI: async (healthData) => {
    const response = await apiClient.post('/ai/health-analysis', healthData);
    return response.data;
  },
  
  // Symptom analysis
  analyzeSymptoms: async (symptomsData) => {
    const response = await apiClient.post('/ai/symptom-analysis', symptomsData);
    return response.data;
  },
  
  // Treatment recommendations
  getTreatmentRecommendations: async (diagnosisData) => {
    const response = await apiClient.post('/ai/treatment-recommendations', diagnosisData);
    return response.data;
  },
  
  // Risk assessment
  assessHealthRisk: async (riskData) => {
    const response = await apiClient.post('/ai/risk-assessment', riskData);
    return response.data;
  },
  
  // Health predictions
  predictHealthOutcome: async (predictionData) => {
    const response = await apiClient.post('/ai/health-predictions', predictionData);
    return response.data;
  },
  
  // Drug interactions
  checkDrugInteractions: async (medications) => {
    const response = await apiClient.post('/ai/drug-interactions', { medications });
    return response.data;
  },
  
  // Medical Q&A
  askMedicalQuestion: async (question, context = {}) => {
    const response = await apiClient.post('/ai/medical-qa', { question, context });
    return response.data;
  }
};

// ============================================================================
// NOTIFICATION API
// ============================================================================

export const notificationAPI = {
  // Get notifications
  getNotifications: async (params = {}) => {
    const response = await apiClient.get('/notifications', { params });
    return response.data;
  },
  
  // Mark notification as read
  markAsRead: async (notificationId) => {
    const response = await apiClient.put(`/notifications/${notificationId}/read`);
    return response.data;
  },
  
  // Mark all notifications as read
  markAllAsRead: async () => {
    const response = await apiClient.put('/notifications/read-all');
    return response.data;
  },
  
  // Delete notification
  deleteNotification: async (notificationId) => {
    await apiClient.delete(`/notifications/${notificationId}`);
  },
  
  // Update notification preferences
  updateNotificationPreferences: async (preferences) => {
    const response = await apiClient.put('/notifications/preferences', preferences);
    return response.data;
  }
};

// ============================================================================
// ADMIN API
// ============================================================================

export const adminAPI = {
  // System analytics
  getSystemAnalytics: async (params = {}) => {
    const response = await apiClient.get('/admin/analytics', { params });
    return response.data;
  },
  
  // User management
  getUsers: async (params = {}) => {
    const response = await apiClient.get('/admin/users', { params });
    return response.data;
  },
  
  updateUserStatus: async (userId, status) => {
    const response = await apiClient.put(`/admin/users/${userId}/status`, { status });
    return response.data;
  },
  
  // Hospital management
  getHospitalApplications: async (params = {}) => {
    const response = await apiClient.get('/admin/hospital-applications', { params });
    return response.data;
  },
  
  approveHospital: async (applicationId, approvalData) => {
    const response = await apiClient.put(`/admin/hospital-applications/${applicationId}/approve`, approvalData);
    return response.data;
  },
  
  rejectHospital: async (applicationId, rejectionData) => {
    const response = await apiClient.put(`/admin/hospital-applications/${applicationId}/reject`, rejectionData);
    return response.data;
  },
  
  // System settings
  getSystemSettings: async () => {
    const response = await apiClient.get('/admin/settings');
    return response.data;
  },
  
  updateSystemSettings: async (settings) => {
    const response = await apiClient.put('/admin/settings', settings);
    return response.data;
  }
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

export const apiUtils = {
  // Handle API errors
  handleError: (error) => {
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      switch (status) {
        case 400:
          return { type: 'validation', message: data.message || 'Invalid request data' };
        case 401:
          return { type: 'auth', message: 'Authentication required' };
        case 403:
          return { type: 'permission', message: 'Permission denied' };
        case 404:
          return { type: 'notFound', message: 'Resource not found' };
        case 429:
          return { type: 'rateLimit', message: 'Too many requests. Please try again later.' };
        case 500:
          return { type: 'server', message: 'Internal server error' };
        default:
          return { type: 'unknown', message: data.message || 'An error occurred' };
      }
    } else if (error.request) {
      // Network error
      return { type: 'network', message: 'Network error. Please check your connection.' };
    } else {
      // Other error
      return { type: 'unknown', message: error.message || 'An unexpected error occurred' };
    }
  },
  
  // Build query string from object
  buildQueryString: (params) => {
    const queryParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        queryParams.append(key, value.toString());
      }
    });
    
    return queryParams.toString();
  },
  
  // Download file from blob response
  downloadFile: (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
  
  // Format file size
  formatFileSize: (bytes) => {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },
  
  // Validate file type
  validateFileType: (file, allowedTypes) => {
    return allowedTypes.includes(file.type) || allowedTypes.some(type => 
      file.name.toLowerCase().endsWith(type.replace('*', ''))
    );
  },
  
  // Create cancel token source
  createCancelTokenSource: () => {
    return axios.CancelToken.source();
  }
};

// ============================================================================
// WEBSOCKET CONNECTION (for real-time features)
// ============================================================================

export const websocketManager = {
  connection: null,
  
  connect: (url, options = {}) => {
    if (websocketManager.connection) {
      websocketManager.connection.close();
    }
    
    const token = tokenManager.getAccessToken();
    const wsUrl = `${url}?token=${token}`;
    
    websocketManager.connection = new WebSocket(wsUrl);
    
    websocketManager.connection.onopen = (event) => {
      console.log('WebSocket connected');
      options.onOpen?.(event);
    };
    
    websocketManager.connection.onmessage = (event) => {
      const data = JSON.parse(event.data);
      options.onMessage?.(data);
    };
    
    websocketManager.connection.onclose = (event) => {
      console.log('WebSocket disconnected');
      options.onClose?.(event);
    };
    
    websocketManager.connection.onerror = (error) => {
      console.error('WebSocket error:', error);
      options.onError?.(error);
    };
    
    return websocketManager.connection;
  },
  
  disconnect: () => {
    if (websocketManager.connection) {
      websocketManager.connection.close();
      websocketManager.connection = null;
    }
  },
  
  send: (data) => {
    if (websocketManager.connection?.readyState === WebSocket.OPEN) {
      websocketManager.connection.send(JSON.stringify(data));
    }
  }
};

// Export default API client
export default apiClient;

// Export all API modules
export {
  apiClient,
  tokenManager,
  API_CONFIG,
  retryRequest
};
