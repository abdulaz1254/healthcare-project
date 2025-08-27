// frontend/src/context/AuthContext.js

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// Initial state
const initialState = {
  user: null,
  hospital: null,
  isAuthenticated: false,
  loading: true,
  error: null,
  userType: null, // 'user' or 'hospital'
  permissions: [],
  preferences: {},
  profile: {},
  sessionData: {},
  loginAttempts: 0,
  lastActivity: null,
  refreshToken: null,
  accessToken: null,
  tokenExpiry: null,
  isRefreshing: false,
  deviceInfo: {},
  loginHistory: [],
  securitySettings: {},
  notifications: {
    enabled: true,
    email: true,
    sms: false,
    push: true,
    marketing: false
  }
};

// Action types
const AUTH_ACTIONS = {
  // Authentication actions
  LOGIN_START: 'LOGIN_START',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  LOGOUT: 'LOGOUT',
  
  // Registration actions
  REGISTER_START: 'REGISTER_START',
  REGISTER_SUCCESS: 'REGISTER_SUCCESS',
  REGISTER_FAILURE: 'REGISTER_FAILURE',
  
  // Token management
  REFRESH_TOKEN_START: 'REFRESH_TOKEN_START',
  REFRESH_TOKEN_SUCCESS: 'REFRESH_TOKEN_SUCCESS',
  REFRESH_TOKEN_FAILURE: 'REFRESH_TOKEN_FAILURE',
  
  // Profile management
  UPDATE_PROFILE_START: 'UPDATE_PROFILE_START',
  UPDATE_PROFILE_SUCCESS: 'UPDATE_PROFILE_SUCCESS',
  UPDATE_PROFILE_FAILURE: 'UPDATE_PROFILE_FAILURE',
  
  // Password management
  CHANGE_PASSWORD_START: 'CHANGE_PASSWORD_START',
  CHANGE_PASSWORD_SUCCESS: 'CHANGE_PASSWORD_SUCCESS',
  CHANGE_PASSWORD_FAILURE: 'CHANGE_PASSWORD_FAILURE',
  
  // Password reset
  RESET_PASSWORD_START: 'RESET_PASSWORD_START',
  RESET_PASSWORD_SUCCESS: 'RESET_PASSWORD_SUCCESS',
  RESET_PASSWORD_FAILURE: 'RESET_PASSWORD_FAILURE',
  
  // Session management
  UPDATE_LAST_ACTIVITY: 'UPDATE_LAST_ACTIVITY',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  EXTEND_SESSION: 'EXTEND_SESSION',
  
  // Error handling
  CLEAR_ERROR: 'CLEAR_ERROR',
  SET_ERROR: 'SET_ERROR',
  
  // Loading states
  SET_LOADING: 'SET_LOADING',
  
  // User type switching
  SWITCH_USER_TYPE: 'SWITCH_USER_TYPE',
  
  // Preferences and settings
  UPDATE_PREFERENCES: 'UPDATE_PREFERENCES',
  UPDATE_NOTIFICATIONS: 'UPDATE_NOTIFICATIONS',
  UPDATE_SECURITY_SETTINGS: 'UPDATE_SECURITY_SETTINGS',
  
  // Device and security
  UPDATE_DEVICE_INFO: 'UPDATE_DEVICE_INFO',
  ADD_LOGIN_HISTORY: 'ADD_LOGIN_HISTORY',
  VERIFY_EMAIL: 'VERIFY_EMAIL',
  VERIFY_PHONE: 'VERIFY_PHONE',
  
  // Two-factor authentication
  ENABLE_2FA: 'ENABLE_2FA',
  DISABLE_2FA: 'DISABLE_2FA',
  VERIFY_2FA: 'VERIFY_2FA',
  
  // Account management
  DEACTIVATE_ACCOUNT: 'DEACTIVATE_ACCOUNT',
  REACTIVATE_ACCOUNT: 'REACTIVATE_ACCOUNT',
  DELETE_ACCOUNT: 'DELETE_ACCOUNT'
};

// Auth reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_START:
    case AUTH_ACTIONS.REGISTER_START:
    case AUTH_ACTIONS.REFRESH_TOKEN_START:
      return {
        ...state,
        loading: true,
        error: null
      };

    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload.userType === 'user' ? action.payload.user : null,
        hospital: action.payload.userType === 'hospital' ? action.payload.user : null,
        userType: action.payload.userType,
        isAuthenticated: true,
        loading: false,
        error: null,
        accessToken: action.payload.accessToken,
        refreshToken: action.payload.refreshToken,
        tokenExpiry: action.payload.tokenExpiry,
        permissions: action.payload.permissions || [],
        preferences: action.payload.preferences || {},
        profile: action.payload.profile || {},
        sessionData: action.payload.sessionData || {},
        lastActivity: new Date().toISOString(),
        loginAttempts: 0
      };

    case AUTH_ACTIONS.REGISTER_SUCCESS:
      return {
        ...state,
        user: action.payload.userType === 'user' ? action.payload.user : null,
        hospital: action.payload.userType === 'hospital' ? action.payload.user : null,
        userType: action.payload.userType,
        isAuthenticated: action.payload.autoLogin !== false,
        loading: false,
        error: null,
        accessToken: action.payload.accessToken,
        refreshToken: action.payload.refreshToken,
        tokenExpiry: action.payload.tokenExpiry,
        permissions: action.payload.permissions || [],
        preferences: action.payload.preferences || initialState.preferences,
        notifications: action.payload.notifications || initialState.notifications
      };

    case AUTH_ACTIONS.LOGIN_FAILURE:
    case AUTH_ACTIONS.REGISTER_FAILURE:
      return {
        ...state,
        loading: false,
        error: action.payload.message,
        loginAttempts: state.loginAttempts + 1,
        isAuthenticated: false,
        user: null,
        hospital: null,
        userType: null,
        accessToken: null,
        refreshToken: null,
        tokenExpiry: null
      };

    case AUTH_ACTIONS.LOGOUT:
      return {
        ...initialState,
        loading: false,
        loginHistory: [
          {
            type: 'logout',
            timestamp: new Date().toISOString(),
            deviceInfo: state.deviceInfo
          },
          ...state.loginHistory.slice(0, 9)
        ]
      };

    case AUTH_ACTIONS.REFRESH_TOKEN_SUCCESS:
      return {
        ...state,
        accessToken: action.payload.accessToken,
        tokenExpiry: action.payload.tokenExpiry,
        isRefreshing: false,
        lastActivity: new Date().toISOString()
      };

    case AUTH_ACTIONS.REFRESH_TOKEN_FAILURE:
      return {
        ...initialState,
        loading: false,
        error: 'Session expired. Please login again.'
      };

    case AUTH_ACTIONS.UPDATE_PROFILE_SUCCESS:
      const updatedEntity = state.userType === 'user' ? 'user' : 'hospital';
      return {
        ...state,
        [updatedEntity]: {
          ...state[updatedEntity],
          ...action.payload.profile
        },
        profile: {
          ...state.profile,
          ...action.payload.profile
        },
        loading: false,
        error: null
      };

    case AUTH_ACTIONS.UPDATE_PREFERENCES:
      return {
        ...state,
        preferences: {
          ...state.preferences,
          ...action.payload
        }
      };

    case AUTH_ACTIONS.UPDATE_NOTIFICATIONS:
      return {
        ...state,
        notifications: {
          ...state.notifications,
          ...action.payload
        }
      };

    case AUTH_ACTIONS.UPDATE_SECURITY_SETTINGS:
      return {
        ...state,
        securitySettings: {
          ...state.securitySettings,
          ...action.payload
        }
      };

    case AUTH_ACTIONS.UPDATE_LAST_ACTIVITY:
      return {
        ...state,
        lastActivity: new Date().toISOString()
      };

    case AUTH_ACTIONS.SESSION_EXPIRED:
      return {
        ...initialState,
        loading: false,
        error: 'Your session has expired. Please login again.'
      };

    case AUTH_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null
      };

    case AUTH_ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        loading: false
      };

    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: action.payload
      };

    case AUTH_ACTIONS.SWITCH_USER_TYPE:
      return {
        ...state,
        userType: action.payload,
        user: action.payload === 'user' ? state.user : null,
        hospital: action.payload === 'hospital' ? state.hospital : null
      };

    case AUTH_ACTIONS.UPDATE_DEVICE_INFO:
      return {
        ...state,
        deviceInfo: action.payload
      };

    case AUTH_ACTIONS.ADD_LOGIN_HISTORY:
      return {
        ...state,
        loginHistory: [
          action.payload,
          ...state.loginHistory.slice(0, 9)
        ]
      };

    case AUTH_ACTIONS.VERIFY_EMAIL:
      const emailVerifiedEntity = state.userType === 'user' ? 'user' : 'hospital';
      return {
        ...state,
        [emailVerifiedEntity]: {
          ...state[emailVerifiedEntity],
          emailVerified: true,
          emailVerifiedAt: new Date().toISOString()
        }
      };

    case AUTH_ACTIONS.VERIFY_PHONE:
      const phoneVerifiedEntity = state.userType === 'user' ? 'user' : 'hospital';
      return {
        ...state,
        [phoneVerifiedEntity]: {
          ...state[phoneVerifiedEntity],
          phoneVerified: true,
          phoneVerifiedAt: new Date().toISOString()
        }
      };

    case AUTH_ACTIONS.ENABLE_2FA:
      return {
        ...state,
        securitySettings: {
          ...state.securitySettings,
          twoFactorEnabled: true,
          twoFactorMethod: action.payload.method,
          backupCodes: action.payload.backupCodes
        }
      };

    case AUTH_ACTIONS.DISABLE_2FA:
      return {
        ...state,
        securitySettings: {
          ...state.securitySettings,
          twoFactorEnabled: false,
          twoFactorMethod: null,
          backupCodes: null
        }
      };

    default:
      return state;
  }
};

// Create context
const AuthContext = createContext();

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Initialize auth on app load
  useEffect(() => {
    initializeAuth();
  }, []);

  // Set up token refresh timer
  useEffect(() => {
    if (state.accessToken && state.tokenExpiry) {
      const refreshTimer = setTimeout(() => {
        refreshToken();
      }, new Date(state.tokenExpiry).getTime() - Date.now() - 60000); // Refresh 1 minute before expiry

      return () => clearTimeout(refreshTimer);
    }
  }, [state.accessToken, state.tokenExpiry]);

  // Set up session activity tracking
  useEffect(() => {
    const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    const updateActivity = () => {
      if (state.isAuthenticated) {
        dispatch({ type: AUTH_ACTIONS.UPDATE_LAST_ACTIVITY });
      }
    };

    activityEvents.forEach(event => {
      document.addEventListener(event, updateActivity, true);
    });

    return () => {
      activityEvents.forEach(event => {
        document.removeEventListener(event, updateActivity, true);
      });
    };
  }, [state.isAuthenticated]);

  // Check for session timeout
  useEffect(() => {
    if (state.lastActivity && state.isAuthenticated) {
      const sessionTimeout = setTimeout(() => {
        const timeSinceActivity = Date.now() - new Date(state.lastActivity).getTime();
        if (timeSinceActivity > 30 * 60 * 1000) { // 30 minutes
          dispatch({ type: AUTH_ACTIONS.SESSION_EXPIRED });
          localStorage.removeItem('auth_tokens');
        }
      }, 30 * 60 * 1000);

      return () => clearTimeout(sessionTimeout);
    }
  }, [state.lastActivity, state.isAuthenticated]);

  // Initialize authentication state from localStorage
  const initializeAuth = async () => {
    try {
      const storedTokens = localStorage.getItem('auth_tokens');
      const storedUserType = localStorage.getItem('user_type');
      const storedDeviceInfo = localStorage.getItem('device_info');
      
      if (storedTokens && storedUserType) {
        const tokens = JSON.parse(storedTokens);
        
        // Check if token is expired
        if (tokens.tokenExpiry && new Date(tokens.tokenExpiry) > new Date()) {
          // Verify token with server
          const isValid = await verifyToken(tokens.accessToken);
          
          if (isValid) {
            const userProfile = await fetchUserProfile(tokens.accessToken);
            
            dispatch({
              type: AUTH_ACTIONS.LOGIN_SUCCESS,
              payload: {
                user: userProfile,
                userType: storedUserType,
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
                tokenExpiry: tokens.tokenExpiry,
                permissions: userProfile.permissions,
                preferences: userProfile.preferences,
                profile: userProfile.profile
              }
            });
          } else {
            localStorage.removeItem('auth_tokens');
            localStorage.removeItem('user_type');
          }
        } else {
          localStorage.removeItem('auth_tokens');
          localStorage.removeItem('user_type');
        }
      }

      if (storedDeviceInfo) {
        dispatch({
          type: AUTH_ACTIONS.UPDATE_DEVICE_INFO,
          payload: JSON.parse(storedDeviceInfo)
        });
      } else {
        collectDeviceInfo();
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
    } finally {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
    }
  };

  // Login function
  const login = async (credentials, userType = 'user') => {
    dispatch({ type: AUTH_ACTIONS.LOGIN_START });

    try {
      const deviceInfo = await collectDeviceInfo();
      
      const response = await fetch(`/api/auth/${userType}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...credentials,
          deviceInfo
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // Store tokens and user type
      localStorage.setItem('auth_tokens', JSON.stringify({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        tokenExpiry: data.tokenExpiry
      }));
      localStorage.setItem('user_type', userType);

      // Add login to history
      dispatch({
        type: AUTH_ACTIONS.ADD_LOGIN_HISTORY,
        payload: {
          type: 'login',
          timestamp: new Date().toISOString(),
          deviceInfo,
          location: data.location,
          ipAddress: data.ipAddress
        }
      });

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: {
          user: data.user,
          userType,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          tokenExpiry: data.tokenExpiry,
          permissions: data.permissions,
          preferences: data.preferences,
          profile: data.profile,
          sessionData: data.sessionData
        }
      });

      return { success: true, user: data.user };
    } catch (error) {
      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: { message: error.message }
      });
      return { success: false, error: error.message };
    }
  };

  // Register function
  const register = async (userData, userType = 'user') => {
    dispatch({ type: AUTH_ACTIONS.REGISTER_START });

    try {
      const deviceInfo = await collectDeviceInfo();

      const response = await fetch(`/api/auth/${userType}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...userData,
          deviceInfo
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      // Store tokens if auto-login is enabled
      if (data.accessToken) {
        localStorage.setItem('auth_tokens', JSON.stringify({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          tokenExpiry: data.tokenExpiry
        }));
        localStorage.setItem('user_type', userType);
      }

      dispatch({
        type: AUTH_ACTIONS.REGISTER_SUCCESS,
        payload: {
          user: data.user,
          userType,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          tokenExpiry: data.tokenExpiry,
          permissions: data.permissions,
          preferences: data.preferences,
          autoLogin: data.autoLogin !== false
        }
      });

      return { success: true, user: data.user, requiresVerification: data.requiresVerification };
    } catch (error) {
      dispatch({
        type: AUTH_ACTIONS.REGISTER_FAILURE,
        payload: { message: error.message }
      });
      return { success: false, error: error.message };
    }
  };

  // Logout function
  const logout = async () => {
    try {
      if (state.accessToken) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${state.accessToken}`,
            'Content-Type': 'application/json'
          }
        });
      }
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      localStorage.removeItem('auth_tokens');
      localStorage.removeItem('user_type');
      localStorage.removeItem('device_info');
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
    }
  };

  // Refresh token function
  const refreshToken = async () => {
    if (state.isRefreshing || !state.refreshToken) return;

    dispatch({ type: AUTH_ACTIONS.REFRESH_TOKEN_START });

    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          refreshToken: state.refreshToken
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Token refresh failed');
      }

      localStorage.setItem('auth_tokens', JSON.stringify({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken || state.refreshToken,
        tokenExpiry: data.tokenExpiry
      }));

      dispatch({
        type: AUTH_ACTIONS.REFRESH_TOKEN_SUCCESS,
        payload: {
          accessToken: data.accessToken,
          tokenExpiry: data.tokenExpiry
        }
      });

      return data.accessToken;
    } catch (error) {
      dispatch({ type: AUTH_ACTIONS.REFRESH_TOKEN_FAILURE });
      localStorage.removeItem('auth_tokens');
      localStorage.removeItem('user_type');
      return null;
    }
  };

  // Update profile function
  const updateProfile = async (profileData) => {
    dispatch({ type: AUTH_ACTIONS.UPDATE_PROFILE_START });

    try {
      const response = await fetch(`/api/${state.userType}/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${state.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(profileData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Profile update failed');
      }

      dispatch({
        type: AUTH_ACTIONS.UPDATE_PROFILE_SUCCESS,
        payload: { profile: data.profile }
      });

      return { success: true, profile: data.profile };
    } catch (error) {
      dispatch({
        type: AUTH_ACTIONS.UPDATE_PROFILE_FAILURE,
        payload: { message: error.message }
      });
      return { success: false, error: error.message };
    }
  };

  // Change password function
  const changePassword = async (currentPassword, newPassword) => {
    dispatch({ type: AUTH_ACTIONS.CHANGE_PASSWORD_START });

    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${state.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Password change failed');
      }

      dispatch({ type: AUTH_ACTIONS.CHANGE_PASSWORD_SUCCESS });
      return { success: true };
    } catch (error) {
      dispatch({
        type: AUTH_ACTIONS.CHANGE_PASSWORD_FAILURE,
        payload: { message: error.message }
      });
      return { success: false, error: error.message };
    }
  };

  // Reset password function
  const resetPassword = async (email, userType = 'user') => {
    dispatch({ type: AUTH_ACTIONS.RESET_PASSWORD_START });

    try {
      const response = await fetch(`/api/auth/${userType}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Password reset failed');
      }

      dispatch({ type: AUTH_ACTIONS.RESET_PASSWORD_SUCCESS });
      return { success: true };
    } catch (error) {
      dispatch({
        type: AUTH_ACTIONS.RESET_PASSWORD_FAILURE,
        payload: { message: error.message }
      });
      return { success: false, error: error.message };
    }
  };

  // Verify email function
  const verifyEmail = async (token) => {
    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Email verification failed');
      }

      dispatch({ type: AUTH_ACTIONS.VERIFY_EMAIL });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Verify phone function
  const verifyPhone = async (code) => {
    try {
      const response = await fetch('/api/auth/verify-phone', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${state.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Phone verification failed');
      }

      dispatch({ type: AUTH_ACTIONS.VERIFY_PHONE });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Enable 2FA function
  const enable2FA = async (method = 'app') => {
    try {
      const response = await fetch('/api/auth/2fa/enable', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${state.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ method })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '2FA setup failed');
      }

      dispatch({
        type: AUTH_ACTIONS.ENABLE_2FA,
        payload: {
          method,
          backupCodes: data.backupCodes
        }
      });

      return { success: true, qrCode: data.qrCode, backupCodes: data.backupCodes };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Disable 2FA function
  const disable2FA = async (password) => {
    try {
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${state.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || '2FA disable failed');
      }

      dispatch({ type: AUTH_ACTIONS.DISABLE_2FA });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Update preferences function
  const updatePreferences = (newPreferences) => {
    dispatch({
      type: AUTH_ACTIONS.UPDATE_PREFERENCES,
      payload: newPreferences
    });

    // Persist to server
    if (state.accessToken) {
      fetch(`/api/${state.userType}/preferences`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${state.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newPreferences)
      }).catch(console.error);
    }
  };

  // Update notification settings function
  const updateNotifications = (notificationSettings) => {
    dispatch({
      type: AUTH_ACTIONS.UPDATE_NOTIFICATIONS,
      payload: notificationSettings
    });

    // Persist to server
    if (state.accessToken) {
      fetch(`/api/${state.userType}/notifications`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${state.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(notificationSettings)
      }).catch(console.error);
    }
  };

  // Helper functions
  const verifyToken = async (token) => {
    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  };

  const fetchUserProfile = async (token) => {
    const userType = localStorage.getItem('user_type') || 'user';
    const response = await fetch(`/api/${userType}/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (response.ok) {
      return await response.json();
    }
    throw new Error('Failed to fetch user profile');
  };

  const collectDeviceInfo = async () => {
    const deviceInfo = {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      cookieEnabled: navigator.cookieEnabled,
      onLine: navigator.onLine,
      screenResolution: `${screen.width}x${screen.height}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      timestamp: new Date().toISOString()
    };

    localStorage.setItem('device_info', JSON.stringify(deviceInfo));
    dispatch({ type: AUTH_ACTIONS.UPDATE_DEVICE_INFO, payload: deviceInfo });
    
    return deviceInfo;
  };

  const clearError = () => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  };

  const setError = (error) => {
    dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: error });
  };

  // Check if user has specific permission
  const hasPermission = (permission) => {
    return state.permissions.includes(permission) || state.permissions.includes('admin');
  };

  // Check if user role matches
  const hasRole = (role) => {
    const userEntity = state.userType === 'user' ? state.user : state.hospital;
    return userEntity?.role === role || userEntity?.roles?.includes(role);
  };

  // Get user display name
  const getDisplayName = () => {
    if (state.userType === 'user' && state.user) {
      return state.user.firstName ? `${state.user.firstName} ${state.user.lastName}` : state.user.email;
    }
    if (state.userType === 'hospital' && state.hospital) {
      return state.hospital.name || state.hospital.email;
    }
    return null;
  };

  // Get user avatar
  const getAvatar = () => {
    const userEntity = state.userType === 'user' ? state.user : state.hospital;
    return userEntity?.avatar || userEntity?.profilePicture || null;
  };

  // Check if account needs verification
  const requiresVerification = () => {
    const userEntity = state.userType === 'user' ? state.user : state.hospital;
    return !userEntity?.emailVerified || (userEntity?.phone && !userEntity?.phoneVerified);
  };

  // Context value
  const value = {
    // State
    ...state,
    
    // Actions
    login,
    register,
    logout,
    refreshToken,
    updateProfile,
    changePassword,
    resetPassword,
    verifyEmail,
    verifyPhone,
    enable2FA,
    disable2FA,
    updatePreferences,
    updateNotifications,
    clearError,
    setError,
    
    // Utility functions
    hasPermission,
    hasRole,
    getDisplayName,
    getAvatar,
    requiresVerification,
    
    // Computed properties
    isLoggedIn: state.isAuthenticated,
    currentUser: state.userType === 'user' ? state.user : state.hospital,
    isUser: state.userType === 'user',
    isHospital: state.userType === 'hospital',
    needsEmailVerification: state.isAuthenticated && !((state.userType === 'user' ? state.user : state.hospital)?.emailVerified),
    needsPhoneVerification: state.isAuthenticated && (state.userType === 'user' ? state.user : state.hospital)?.phone && !((state.userType === 'user' ? state.user : state.hospital)?.phoneVerified),
    has2FAEnabled: state.securitySettings?.twoFactorEnabled || false,
    sessionTimeLeft: state.lastActivity ? Math.max(0, 30 * 60 * 1000 - (Date.now() - new Date(state.lastActivity).getTime())) : 0
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Higher-order component for protected routes
export const withAuth = (WrappedComponent, options = {}) => {
  const { requireAuth = true, userType, permissions = [], roles = [] } = options;

  return (props) => {
    const auth = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
      if (requireAuth && !auth.isAuthenticated) {
        navigate('/login');
        return;
      }

      if (userType && auth.userType !== userType) {
        navigate('/unauthorized');
        return;
      }

      if (permissions.length > 0 && !permissions.some(permission => auth.hasPermission(permission))) {
        navigate('/unauthorized');
        return;
      }

      if (roles.length > 0 && !roles.some(role => auth.hasRole(role))) {
        navigate('/unauthorized');
        return;
      }
    }, [auth.isAuthenticated, auth.userType, navigate]);

    if (requireAuth && !auth.isAuthenticated) {
      return null;
    }

    return <WrappedComponent {...props} />;
  };
};

// Route guard component
export const ProtectedRoute = ({ children, userType, permissions = [], roles = [], fallback = null }) => {
  const auth = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth.isAuthenticated) {
      navigate('/login');
      return;
    }

    if (userType && auth.userType !== userType) {
      navigate('/unauthorized');
      return;
    }

    if (permissions.length > 0 && !permissions.some(permission => auth.hasPermission(permission))) {
      navigate('/unauthorized');
      return;
    }

    if (roles.length > 0 && !roles.some(role => auth.hasRole(role))) {
      navigate('/unauthorized');
      return;
    }
  }, [auth.isAuthenticated, auth.userType, navigate]);

  if (!auth.isAuthenticated) {
    return fallback;
  }

  if (userType && auth.userType !== userType) {
    return fallback;
  }

  if (permissions.length > 0 && !permissions.some(permission => auth.hasPermission(permission))) {
    return fallback;
  }

  if (roles.length > 0 && !roles.some(role => auth.hasRole(role))) {
    return fallback;
  }

  return children;
};

export default AuthContext;
