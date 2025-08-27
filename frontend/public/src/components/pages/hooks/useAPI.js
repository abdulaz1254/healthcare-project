import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './useAuth';

// API Configuration
const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
};

// HTTP Methods
const HTTP_METHODS = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  PATCH: 'PATCH',
  DELETE: 'DELETE'
};

// Error Types
const ERROR_TYPES = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  AUTH_ERROR: 'AUTH_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  RATE_LIMITED: 'RATE_LIMITED',
  CANCELLED: 'CANCELLED'
};

// Cache storage
const apiCache = new Map();

// Request queue for managing concurrent requests
const requestQueue = new Map();

// Custom error class for API errors
class ApiError extends Error {
  constructor(message, type, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.type = type;
    this.status = status;
    this.data = data;
  }
}

// Utility functions
const createCacheKey = (endpoint, options = {}) => {
  const { params, body } = options;
  return `${endpoint}_${JSON.stringify(params || {})}_${JSON.stringify(body || {})}`;
};

const isExpired = (timestamp, duration) => {
  return Date.now() - timestamp > duration;
};

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const sanitizeEndpoint = (endpoint) => {
  return endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
};

// Request interceptor
const requestInterceptor = (config, token) => {
  const headers = {
    'Content-Type': 'application/json',
    ...config.headers
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return {
    ...config,
    headers
  };
};

// Response interceptor
const responseInterceptor = async (response) => {
  const contentType = response.headers.get('content-type');
  
  if (contentType && contentType.includes('application/json')) {
    const data = await response.json();
    
    if (!response.ok) {
      throw new ApiError(
        data.message || 'Request failed',
        getErrorType(response.status),
        response.status,
        data
      );
    }
    
    return data;
  } else if (response.ok) {
    return await response.text();
  } else {
    throw new ApiError(
      'Request failed',
      getErrorType(response.status),
      response.status
    );
  }
};

const getErrorType = (status) => {
  switch (status) {
    case 401:
      return ERROR_TYPES.AUTH_ERROR;
    case 403:
      return ERROR_TYPES.PERMISSION_DENIED;
    case 404:
      return ERROR_TYPES.NOT_FOUND;
    case 422:
      return ERROR_TYPES.VALIDATION_ERROR;
    case 429:
      return ERROR_TYPES.RATE_LIMITED;
    case 500:
    case 502:
    case 503:
    case 504:
      return ERROR_TYPES.SERVER_ERROR;
    default:
      return ERROR_TYPES.NETWORK_ERROR;
  }
};

// Main useApi hook
export const useApi = (options = {}) => {
  const { token, refreshToken, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  
  const abortControllerRef = useRef(null);
  const requestIdRef = useRef(0);
  
  const {
    baseURL = API_CONFIG.BASE_URL,
    timeout = API_CONFIG.TIMEOUT,
    retryAttempts = API_CONFIG.RETRY_ATTEMPTS,
    retryDelay = API_CONFIG.RETRY_DELAY,
    cacheDuration = API_CONFIG.CACHE_DURATION,
    enableCache = false,
    onSuccess,
    onError,
    onStart,
    onComplete
  } = options;

  // Create abort controller for request cancellation
  const createAbortController = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    return abortControllerRef.current;
  };

  // Clear error state
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Clear data state
  const clearData = useCallback(() => {
    setData(null);
  }, []);

  // Reset all state
  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);

  // Make HTTP request with retry logic
  const makeRequest = useCallback(async (endpoint, requestOptions = {}) => {
    const requestId = ++requestIdRef.current;
    const abortController = createAbortController();
    
    const {
      method = HTTP_METHODS.GET,
      body,
      params,
      headers = {},
      useAuth: shouldUseAuth = true,
      skipCache = false,
      ...otherOptions
    } = requestOptions;

    // Build URL with params
    let url = `${baseURL}/${sanitizeEndpoint(endpoint)}`;
    
    if (params && Object.keys(params).length > 0) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
      url += `?${searchParams.toString()}`;
    }

    // Check cache for GET requests
    if (method === HTTP_METHODS.GET && enableCache && !skipCache) {
      const cacheKey = createCacheKey(endpoint, { params, body });
      const cachedData = apiCache.get(cacheKey);
      
      if (cachedData && !isExpired(cachedData.timestamp, cacheDuration)) {
        setData(cachedData.data);
        return cachedData.data;
      }
    }

    // Check if same request is already in progress
    const queueKey = `${method}_${url}_${JSON.stringify(body || {})}`;
    if (requestQueue.has(queueKey)) {
      return requestQueue.get(queueKey);
    }

    const requestPromise = executeRequest();
    requestQueue.set(queueKey, requestPromise);

    async function executeRequest() {
      let attempt = 0;
      let lastError = null;

      while (attempt <= retryAttempts) {
        try {
          // Check if this is still the latest request
          if (requestId !== requestIdRef.current) {
            throw new ApiError('Request cancelled', ERROR_TYPES.CANCELLED, 0);
          }

          if (attempt === 0) {
            setLoading(true);
            setError(null);
            onStart?.();
          }

          // Prepare request config
          const config = requestInterceptor({
            method,
            body: body ? JSON.stringify(body) : undefined,
            headers,
            signal: abortController.signal,
            ...otherOptions
          }, shouldUseAuth ? token : null);

          // Add timeout
          const timeoutId = setTimeout(() => {
            abortController.abort();
          }, timeout);

          // Make the request
          const response = await fetch(url, config);
          clearTimeout(timeoutId);

          // Handle response
          const result = await responseInterceptor(response);

          // Cache successful GET requests
          if (method === HTTP_METHODS.GET && enableCache) {
            const cacheKey = createCacheKey(endpoint, { params, body });
            apiCache.set(cacheKey, {
              data: result,
              timestamp: Date.now()
            });
          }

          setData(result);
          onSuccess?.(result);
          
          return result;

        } catch (err) {
          lastError = err;

          // Don't retry for certain errors
          if (
            err.name === 'AbortError' ||
            err.type === ERROR_TYPES.AUTH_ERROR ||
            err.type === ERROR_TYPES.VALIDATION_ERROR ||
            err.type === ERROR_TYPES.PERMISSION_DENIED ||
            err.type === ERROR_TYPES.CANCELLED
          ) {
            break;
          }

          // Handle auth errors
          if (err.type === ERROR_TYPES.AUTH_ERROR && refreshToken) {
            try {
              await refreshToken();
              // Retry with new token
              continue;
            } catch (refreshError) {
              logout?.();
              break;
            }
          }

          // Wait before retry
          if (attempt < retryAttempts) {
            await delay(retryDelay * Math.pow(2, attempt)); // Exponential backoff
          }
        }
        
        attempt++;
      }

      // All attempts failed
      const finalError = lastError || new ApiError(
        'Request failed after all retry attempts',
        ERROR_TYPES.NETWORK_ERROR,
        0
      );

      setError(finalError);
      onError?.(finalError);
      throw finalError;
    }

    try {
      const result = await requestPromise;
      return result;
    } finally {
      requestQueue.delete(queueKey);
      setLoading(false);
      onComplete?.();
    }
  }, [
    token,
    refreshToken,
    logout,
    baseURL,
    timeout,
    retryAttempts,
    retryDelay,
    cacheDuration,
    enableCache,
    onSuccess,
    onError,
    onStart,
    onComplete
  ]);

  // HTTP method shortcuts
  const get = useCallback((endpoint, options = {}) => {
    return makeRequest(endpoint, { ...options, method: HTTP_METHODS.GET });
  }, [makeRequest]);

  const post = useCallback((endpoint, body, options = {}) => {
    return makeRequest(endpoint, { ...options, method: HTTP_METHODS.POST, body });
  }, [makeRequest]);

  const put = useCallback((endpoint, body, options = {}) => {
    return makeRequest(endpoint, { ...options, method: HTTP_METHODS.PUT, body });
  }, [makeRequest]);

  const patch = useCallback((endpoint, body, options = {}) => {
    return makeRequest(endpoint, { ...options, method: HTTP_METHODS.PATCH, body });
  }, [makeRequest]);

  const del = useCallback((endpoint, options = {}) => {
    return makeRequest(endpoint, { ...options, method: HTTP_METHODS.DELETE });
  }, [makeRequest]);

  // Upload file with progress tracking
  const upload = useCallback(async (endpoint, formData, options = {}) => {
    const { onProgress, ...otherOptions } = options;
    const abortController = createAbortController();

    setLoading(true);
    setError(null);

    try {
      const config = {
        method: HTTP_METHODS.POST,
        body: formData,
        headers: {
          ...(token && { Authorization: `Bearer ${token}` })
        },
        signal: abortController.signal,
        ...otherOptions
      };

      // Add progress tracking if supported
      if (onProgress && config.body instanceof FormData) {
        const xhr = new XMLHttpRequest();
        
        return new Promise((resolve, reject) => {
          xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
              const progress = (event.loaded / event.total) * 100;
              onProgress(progress);
            }
          });

          xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              const result = JSON.parse(xhr.responseText);
              setData(result);
              resolve(result);
            } else {
              const error = new ApiError(
                'Upload failed',
                getErrorType(xhr.status),
                xhr.status
              );
              setError(error);
              reject(error);
            }
          });

          xhr.addEventListener('error', () => {
            const error = new ApiError('Upload failed', ERROR_TYPES.NETWORK_ERROR, 0);
            setError(error);
            reject(error);
          });

          xhr.open('POST', `${baseURL}/${sanitizeEndpoint(endpoint)}`);
          if (token) {
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);
          }
          xhr.send(formData);
        });
      } else {
        const response = await fetch(`${baseURL}/${sanitizeEndpoint(endpoint)}`, config);
        const result = await responseInterceptor(response);
        setData(result);
        return result;
      }
    } catch (err) {
      const error = err instanceof ApiError ? err : new ApiError(
        err.message || 'Upload failed',
        ERROR_TYPES.NETWORK_ERROR,
        0
      );
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [makeRequest, token, baseURL]);

  // Cancel current request
  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  // Clear cache
  const clearCache = useCallback((pattern) => {
    if (pattern) {
      for (const [key] of apiCache) {
        if (key.includes(pattern)) {
          apiCache.delete(key);
        }
      }
    } else {
      apiCache.clear();
    }
  }, []);

  // Get cached data
  const getCachedData = useCallback((endpoint, options = {}) => {
    const cacheKey = createCacheKey(endpoint, options);
    const cachedData = apiCache.get(cacheKey);
    
    if (cachedData && !isExpired(cachedData.timestamp, cacheDuration)) {
      return cachedData.data;
    }
    
    return null;
  }, [cacheDuration]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    // State
    loading,
    error,
    data,
    
    // Request methods
    request: makeRequest,
    get,
    post,
    put,
    patch,
    delete: del,
    upload,
    
    // Utility methods
    cancel,
    clearError,
    clearData,
    reset,
    clearCache,
    getCachedData,
    
    // Error types for comparison
    ERROR_TYPES
  };
};

// Hook for making a single API call with automatic loading state
export const useApiCall = (endpoint, options = {}) => {
  const api = useApi(options);
  const [hasRun, setHasRun] = useState(false);
  
  const {
    immediate = false,
    dependencies = [],
    method = HTTP_METHODS.GET,
    body,
    params,
    ...otherOptions
  } = options;

  // Execute the API call
  const execute = useCallback(async (overrideOptions = {}) => {
    const finalOptions = {
      method,
      body,
      params,
      ...otherOptions,
      ...overrideOptions
    };
    
    setHasRun(true);
    return await api.request(endpoint, finalOptions);
  }, [api.request, endpoint, method, body, params, otherOptions]);

  // Auto-execute on mount or dependency change
  useEffect(() => {
    if (immediate && (!hasRun || dependencies.length > 0)) {
      execute();
    }
  }, [immediate, execute, hasRun, ...dependencies]);

  return {
    ...api,
    execute,
    hasRun
  };
};

// Hook for handling paginated API calls
export const usePaginatedApi = (endpoint, options = {}) => {
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [items, setItems] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  
  const {
    pageSize = 20,
    accumulate = false, // Whether to accumulate results or replace
    ...apiOptions
  } = options;

  const api = useApi({
    ...apiOptions,
    onSuccess: (data) => {
      const { 
        data: newItems = [], 
        totalPages: total = 0, 
        totalItems: totalCount = 0,
        currentPage = page,
        hasMore: more = false
      } = data;

      setTotalPages(total);
      setTotalItems(totalCount);
      setHasMore(more || currentPage < total);

      if (accumulate && page > 1) {
        setItems(prev => [...prev, ...newItems]);
      } else {
        setItems(newItems);
      }

      apiOptions.onSuccess?.(data);
    }
  });

  const fetchPage = useCallback(async (pageNum = 1) => {
    setPage(pageNum);
    return await api.get(endpoint, {
      params: {
        page: pageNum,
        limit: pageSize,
        ...apiOptions.params
      }
    });
  }, [api.get, endpoint, pageSize, apiOptions.params]);

  const nextPage = useCallback(async () => {
    if (hasMore) {
      return await fetchPage(page + 1);
    }
  }, [fetchPage, page, hasMore]);

  const prevPage = useCallback(async () => {
    if (page > 1) {
      return await fetchPage(page - 1);
    }
  }, [fetchPage, page]);

  const refresh = useCallback(async () => {
    setItems([]);
    return await fetchPage(1);
  }, [fetchPage]);

  return {
    ...api,
    items,
    page,
    totalPages,
    totalItems,
    hasMore,
    fetchPage,
    nextPage,
    prevPage,
    refresh,
    setPage
  };
};

export default useApi;
