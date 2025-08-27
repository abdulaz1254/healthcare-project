import { useState, useEffect, useCallback, useContext, createContext } from 'react';
import { useNavigate } from 'react-router-dom';

// Auth Context
const AuthContext = createContext();

// Token management utilities
const TOKEN_STORAGE_KEY = 'healthcareAI_accessToken';
const REFRESH_TOKEN_STORAGE_KEY = 'healthcareAI_refreshToken';
const USER_STORAGE_KEY = 'healthcareAI_user';
const REMEMBER_ME_KEY = 'healthcareAI_rememberMe';

// Auth configuration
const AUTH_CONFIG = {
  API_BASE_URL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api',
  TOKEN_REFRESH_THRESHOLD: 5 * 60 * 1000, // 5 minutes before expiry
  SESSION_CHECK_INTERVAL: 30 * 1000, // 30 seconds
  MAX_RETRY_ATTEMPTS: 3,
  LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
};

// User roles and permissions
const USER_ROLES = {
  PATIENT: 'patient',
  DOCTOR: 'doctor',
  HOSPITAL_ADMIN: 'hospital_admin',
  SUPER_ADMIN: 'super_admin'
};

const PERMISSIONS = {
  // Patient permissions
  VIEW_OWN_HEALTH_DATA: 'view_own_health_data',
  UPDATE_OWN_PROFILE: 'update_own_profile',
  BOOK_APPOINTMENTS: 'book_appointments',
  CHAT_WITH_AI: 'chat_with_ai',
  
  // Doctor permissions
  VIEW_PATIENT_DATA: 'view_patient_data',
  UPDATE_PATIENT_RECORDS: 'update_patient_records',
  MANAGE_APPOINTMENTS: 'manage_appointments',
  PRESCRIBE_MEDICATIONS: 'prescribe_medications',
  
  // Hospital admin permissions
  MANAGE_DOCTORS: 'manage_doctors',
  MANAGE_HOSPITAL_SETTINGS: 'manage_hospital_settings',
  VIEW_HOSPITAL_ANALYTICS: 'view_hospital_analytics',
  MANAGE_APPOINTMENTS_BULK: 'manage_appointments_bulk',
  
  // Super admin permissions
  MANAGE_HOSPITALS: 'manage_hospitals',
  MANAGE_SYSTEM_SETTINGS: 'manage_system_settings',
  VIEW_SYSTEM_ANALYTICS: 'view_system_analytics',
  MANAGE_ALL_USERS: 'manage_all_users'
};

// Role-based permissions mapping
const ROLE_PERMISSIONS = {
  [USER_ROLES.PATIENT]: [
    PERMISSIONS.VIEW_OWN_HEALTH_DATA,
    PERMISSIONS.UPDATE_OWN_PROFILE,
    PERMISSIONS.BOOK_APPOINTMENTS,
    PERMISSIONS.CHAT_WITH_AI
  ],
  [USER_ROLES.DOCTOR]: [
    PERMISSIONS.VIEW_PATIENT_DATA,
    PERMISSIONS.UPDATE_PATIENT_RECORDS,
    PERMISSIONS.MANAGE_APPOINTMENTS,
    PERMISSIONS.PRESCRIBE_MEDICATIONS,
    PERMISSIONS.VIEW_OWN_HEALTH_DATA,
    PERMISSIONS.UPDATE_OWN_PROFILE
  ],
  [USER_ROLES.HOSPITAL_ADMIN]: [
    PERMISSIONS.MANAGE_DOCTORS,
    PERMISSIONS.MANAGE_HOSPITAL_SETTINGS,
    PERMISSIONS.VIEW_HOSPITAL_ANALYTICS,
    PERMISSIONS.MANAGE_APPOINTMENTS_BULK,
    PERMISSIONS.VIEW_PATIENT_DATA,
    PERMISSIONS.UPDATE_OWN_PROFILE
  ],
  [USER_ROLES.SUPER_ADMIN]: [
    ...Object.values(PERMISSIONS)
  ]
};

// Auth error types
const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  PHONE_NOT_VERIFIED: 'PHONE_NOT_VERIFIED',
  PASSWORD_EXPIRED: 'PASSWORD_EXPIRED',
  MFA_REQUIRED: 'MFA_REQUIRED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  NETWORK_ERROR: 'NETWORK_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  RATE_LIMITED: 'RATE_LIMITED'
};

// Utility functions
const getStorageMethod = (rememberMe) => {
  return rememberMe ? localStorage : sessionStorage;
};

const isTokenExpired = (token) => {
  if (!token) return true;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const now = Date.now() / 1000;
    return payload.exp < now;
  } catch {
    return true;
  }
};

const getTokenExpiryTime = (token) => {
  if (!token) return null;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000; // Convert to milliseconds
  } catch {
    return null;
  }
};

const shouldRefreshToken = (token) => {
  const expiryTime = getTokenExpiryTime(token);
  if (!expiryTime) return false;
  
  const now = Date.now();
  const timeUntilExpiry = expiryTime - now;
  
  return timeUntilExpiry <= AUTH_CONFIG.TOKEN_REFRESH_THRESHOLD;
};

// Custom hook for authentication
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [lockoutEndTime, setLockoutEndTime] = useState(null);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaToken, setMfaToken] = useState(null);
  const [sessionCheckInterval, setSessionCheckInterval] = useState(null);
  const [errors, setErrors] = useState({});
  
  const navigate = useNavigate();

  // Initialize auth state from storage
  useEffect(() => {
    initializeAuth();
  }, []);

  // Set up session monitoring
  useEffect(() => {
    if (isAuthenticated && token) {
      const interval = setInterval(() => {
        checkSessionValidity();
      }, AUTH_CONFIG.SESSION_CHECK_INTERVAL);
      
      setSessionCheckInterval(interval);
      
      return () => {
        if (interval) clearInterval(interval);
      };
    }
  }, [isAuthenticated, token]);

  // Initialize authentication state
  const initializeAuth = async () => {
    setIsLoading(true);
    
    try {
      const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === 'true';
      const storage = getStorageMethod(rememberMe);
      
      const storedToken = storage.getItem(TOKEN_STORAGE_KEY);
      const storedRefreshToken = storage.getItem(REFRESH_TOKEN_STORAGE_KEY);
      const storedUser = storage.getItem(USER_STORAGE_KEY);
      
      if (storedToken && storedUser) {
        if (isTokenExpired(storedToken)) {
          if (storedRefreshToken && !isTokenExpired(storedRefreshToken)) {
            // Try to refresh the token
            await refreshAccessToken(storedRefreshToken);
          } else {
            // Both tokens expired, clear auth state
            await logout(false);
          }
        } else {
          // Token is valid, restore auth state
          setToken(storedToken);
          setRefreshToken(storedRefreshToken);
          setUser(JSON.parse(storedUser));
          setIsAuthenticated(true);
          
          // Check if token needs refresh soon
          if (shouldRefreshToken(storedToken) && storedRefreshToken) {
            refreshAccessToken(storedRefreshToken);
          }
        }
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
      await logout(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Check session validity
  const checkSessionValidity = useCallback(async () => {
    if (!token || !isAuthenticated) return;
    
    if (isTokenExpired(token)) {
      if (refreshToken && !isTokenExpired(refreshToken)) {
        await refreshAccessToken();
      } else {
        await logout();
      }
    } else if (shouldRefreshToken(token) && refreshToken) {
      await refreshAccessToken();
    }
  }, [token, refreshToken, isAuthenticated]);

  // Login function
  const login = async (credentials, options = {}) => {
    const { 
      rememberMe = false, 
      userType = 'patient',
      skipMFA = false 
    } = options;

    // Check if account is locked
    if (lockoutEndTime && Date.now() < lockoutEndTime) {
      const remainingTime = Math.ceil((lockoutEndTime - Date.now()) / 60000);
      throw new Error(`Account locked. Try again in ${remainingTime} minutes.`);
    }

    setIsLoading(true);
    clearError('login');

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...credentials,
          userType,
          rememberMe
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle specific error cases
        if (data.code === AUTH_ERRORS.ACCOUNT_LOCKED) {
          setLockoutEndTime(Date.now() + AUTH_CONFIG.LOCKOUT_DURATION);
        } else if (data.code === AUTH_ERRORS.MFA_REQUIRED) {
          setMfaRequired(true);
          setMfaToken(data.mfaToken);
          return { requiresMFA: true, mfaToken: data.mfaToken };
        }
        
        // Increment login attempts for invalid credentials
        if (data.code === AUTH_ERRORS.INVALID_CREDENTIALS) {
          const newAttempts = loginAttempts + 1;
          setLoginAttempts(newAttempts);
          
          if (newAttempts >= AUTH_CONFIG.MAX_RETRY_ATTEMPTS) {
            setLockoutEndTime(Date.now() + AUTH_CONFIG.LOCKOUT_DURATION);
          }
        }
        
        throw new Error(data.message || 'Login failed');
      }

      // Successful login
      const { accessToken, refreshToken: newRefreshToken, user: userData } = data;
      
      // Store auth data
      const storage = getStorageMethod(rememberMe);
      storage.setItem(TOKEN_STORAGE_KEY, accessToken);
      storage.setItem(REFRESH_TOKEN_STORAGE_KEY, newRefreshToken);
      storage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
      localStorage.setItem(REMEMBER_ME_KEY, rememberMe.toString());

      // Update state
      setToken(accessToken);
      setRefreshToken(newRefreshToken);
      setUser(userData);
      setIsAuthenticated(true);
      setLoginAttempts(0);
      setLockoutEndTime(null);
      setMfaRequired(false);
      setMfaToken(null);

      // Navigate based on user role
      const redirectPath = getRedirectPath(userData.role, userData.userType);
      navigate(redirectPath);

      return { success: true, user: userData };

    } catch (error) {
      setError('login', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // MFA verification
  const verifyMFA = async (code, method = 'totp') => {
    if (!mfaToken) {
      throw new Error('MFA token not found. Please restart login process.');
    }

    setIsLoading(true);
    clearError('mfa');

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/verify-mfa`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mfaToken,
          code,
          method
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'MFA verification failed');
      }

      const { accessToken, refreshToken: newRefreshToken, user: userData } = data;
      const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === 'true';
      
      // Store auth data
      const storage = getStorageMethod(rememberMe);
      storage.setItem(TOKEN_STORAGE_KEY, accessToken);
      storage.setItem(REFRESH_TOKEN_STORAGE_KEY, newRefreshToken);
      storage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));

      // Update state
      setToken(accessToken);
      setRefreshToken(newRefreshToken);
      setUser(userData);
      setIsAuthenticated(true);
      setMfaRequired(false);
      setMfaToken(null);

      // Navigate based on user role
      const redirectPath = getRedirectPath(userData.role, userData.userType);
      navigate(redirectPath);

      return { success: true, user: userData };

    } catch (error) {
      setError('mfa', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Register function
  const register = async (userData, userType = 'patient') => {
    setIsLoading(true);
    clearError('register');

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...userData,
          userType
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      // For hospitals, might require admin approval
      if (userType === 'hospital' && data.requiresApproval) {
        return { 
          success: true, 
          requiresApproval: true, 
          message: 'Registration submitted for approval' 
        };
      }

      // For patients, might require email verification
      if (data.requiresVerification) {
        return { 
          success: true, 
          requiresVerification: true, 
          message: 'Please check your email to verify your account' 
        };
      }

      return { success: true, user: data.user };

    } catch (error) {
      setError('register', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Refresh access token
  const refreshAccessToken = async (providedRefreshToken = null) => {
    const tokenToUse = providedRefreshToken || refreshToken;
    
    if (!tokenToUse || isTokenExpired(tokenToUse)) {
      await logout();
      return null;
    }

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refreshToken: tokenToUse
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        await logout();
        throw new Error(data.message || 'Token refresh failed');
      }

      const { accessToken, refreshToken: newRefreshToken } = data;
      const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === 'true';
      const storage = getStorageMethod(rememberMe);

      // Update stored tokens
      storage.setItem(TOKEN_STORAGE_KEY, accessToken);
      if (newRefreshToken) {
        storage.setItem(REFRESH_TOKEN_STORAGE_KEY, newRefreshToken);
        setRefreshToken(newRefreshToken);
      }

      setToken(accessToken);
      
      return accessToken;

    } catch (error) {
      console.error('Token refresh failed:', error);
      await logout();
      throw error;
    }
  };

  // Logout function
  const logout = async (navigate_to_login = true) => {
    setIsLoading(true);

    try {
      // Call logout endpoint if we have a token
      if (token) {
        await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            refreshToken
          }),
        });
      }
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      // Clear all auth data regardless of API call success
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(REMEMBER_ME_KEY);
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      sessionStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      sessionStorage.removeItem(USER_STORAGE_KEY);

      // Clear state
      setToken(null);
      setRefreshToken(null);
      setUser(null);
      setIsAuthenticated(false);
      setMfaRequired(false);
      setMfaToken(null);
      setErrors({});

      // Clear session check interval
      if (sessionCheckInterval) {
        clearInterval(sessionCheckInterval);
        setSessionCheckInterval(null);
      }

      setIsLoading(false);

      // Navigate to login page
      if (navigate_to_login) {
        navigate('/login');
      }
    }
  };

  // Update user profile
  const updateProfile = async (profileData) => {
    if (!isAuthenticated || !token) {
      throw new Error('User not authenticated');
    }

    setIsLoading(true);
    clearError('updateProfile');

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Profile update failed');
      }

      // Update user data in storage and state
      const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === 'true';
      const storage = getStorageMethod(rememberMe);
      const updatedUser = { ...user, ...data.user };
      
      storage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);

      return updatedUser;

    } catch (error) {
      setError('updateProfile', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Change password
  const changePassword = async (currentPassword, newPassword) => {
    if (!isAuthenticated || !token) {
      throw new Error('User not authenticated');
    }

    setIsLoading(true);
    clearError('changePassword');

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword,
          newPassword
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Password change failed');
      }

      return { success: true, message: 'Password changed successfully' };

    } catch (error) {
      setError('changePassword', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot password
  const forgotPassword = async (email, userType = 'patient') => {
    setIsLoading(true);
    clearError('forgotPassword');

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, userType }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Password reset request failed');
      }

      return { success: true, message: 'Password reset email sent' };

    } catch (error) {
      setError('forgotPassword', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Reset password
  const resetPassword = async (token, newPassword) => {
    setIsLoading(true);
    clearError('resetPassword');

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Password reset failed');
      }

      return { success: true, message: 'Password reset successfully' };

    } catch (error) {
      setError('resetPassword', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Verify email
  const verifyEmail = async (verificationToken) => {
    setIsLoading(true);
    clearError('verifyEmail');

    try {
      const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/auth/verify-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: verificationToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Email verification failed');
      }

      return { success: true, message: 'Email verified successfully' };

    } catch (error) {
      setError('verifyEmail', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Permission checking functions
  const hasPermission = useCallback((permission) => {
    if (!user || !user.role) return false;
    
    const rolePermissions = ROLE_PERMISSIONS[user.role] || [];
    return rolePermissions.includes(permission);
  }, [user]);

  const hasRole = useCallback((role) => {
    return user?.role === role;
  }, [user]);

  const hasAnyRole = useCallback((roles) => {
    return roles.some(role => user?.role === role);
  }, [user]);

  // Get redirect path based on user role
  const getRedirectPath = (role, userType) => {
    switch (role) {
      case USER_ROLES.PATIENT:
        return '/dashboard';
      case USER_ROLES.DOCTOR:
        return '/doctor/dashboard';
      case USER_ROLES.HOSPITAL_ADMIN:
        return '/hospital/dashboard';
      case USER_ROLES.SUPER_ADMIN:
        return '/admin/dashboard';
      default:
        return userType === 'hospital' ? '/hospital/dashboard' : '/dashboard';
    }
  };

  // Error management
  const setError = (key, message) => {
    setErrors(prev => ({ ...prev, [key]: message }));
  };

  const clearError = (key) => {
    setErrors(prev => {
      const { [key]: removed, ...rest } = prev;
      return rest;
    });
  };

  const clearAllErrors = () => {
    setErrors({});
  };

  // Context value
  const contextValue = {
    // State
    user,
    token,
    refreshToken,
    isLoading,
    isAuthenticated,
    mfaRequired,
    errors,
    loginAttempts,
    lockoutEndTime,
    
    // Auth methods
    login,
    register,
    logout,
    verifyMFA,
    refreshToken: refreshAccessToken,
    
    // Profile management
    updateProfile,
    changePassword,
    
    // Password reset
    forgotPassword,
    resetPassword,
    
    // Email verification
    verifyEmail,
    
    // Permission methods
    hasPermission,
    hasRole,
    hasAnyRole,
    
    // Utility methods
    getRedirectPath,
    clearError,
    clearAllErrors,
    
    // Constants
    USER_ROLES,
    PERMISSIONS,
    AUTH_ERRORS
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export default useAuth;
