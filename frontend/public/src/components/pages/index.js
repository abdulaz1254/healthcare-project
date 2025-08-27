import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// Main App Component
import App from './app';

// Redux Store Configuration
import { store, persistor } from './store/store';

// Service Worker Registration
import { registerSW } from './utils/serviceWorker';

// Global Styles
import './styles/globals.css';
import './styles/components.css';
import './styles/animations.css';
import './styles/healthcare-theme.css';

// Error Tracking
import { initErrorTracking, logError } from './utils/errorTracking';

// Performance Monitoring
import { initPerformanceMonitoring } from './utils/performance';

// Analytics
import { initAnalytics } from './utils/analytics';

// Constants and Configuration
import { API_CONFIG, FEATURE_FLAGS, STORAGE_KEYS } from './utils/constants';
import { storage } from './utils/helpers';

// Polyfills for older browsers
import 'core-js/stable';
import 'regenerator-runtime/runtime';

/**
 * React Query Configuration
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
      onError: (error) => {
        console.error('React Query Error:', error);
        logError(error, { context: 'ReactQuery' });
      },
    },
    mutations: {
      retry: 1,
      onError: (error) => {
        console.error('React Query Mutation Error:', error);
        logError(error, { context: 'ReactQueryMutation' });
      },
    },
  },
});

/**
 * Loading Component for Suspense and Initial Load
 */
const LoadingScreen = ({ message = "Loading HealthAI Platform..." }) => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900">
    <div className="text-center">
      {/* Animated Logo */}
      <div className="mb-8">
        <div className="relative">
          <div className="w-24 h-24 mx-auto bg-white bg-opacity-20 rounded-full flex items-center justify-center backdrop-blur-sm border border-white border-opacity-30">
            <svg
              className="w-12 h-12 text-white animate-pulse"
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          
          {/* Pulsing Rings */}
          <div className="absolute inset-0 rounded-full border-2 border-white opacity-30 animate-ping"></div>
          <div className="absolute inset-0 rounded-full border-2 border-white opacity-20 animate-ping animation-delay-1000"></div>
        </div>
      </div>

      {/* Loading Text */}
      <h1 className="text-3xl font-bold text-white mb-4">HealthAI</h1>
      <p className="text-lg text-blue-200 mb-8">{message}</p>

      {/* Loading Progress Bar */}
      <div className="w-64 mx-auto">
        <div className="bg-white bg-opacity-20 rounded-full h-2 backdrop-blur-sm">
          <div className="bg-gradient-to-r from-blue-400 to-green-400 h-2 rounded-full animate-pulse"></div>
        </div>
      </div>

      {/* Loading Dots */}
      <div className="flex justify-center mt-6 space-x-2">
        <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-white rounded-full animate-bounce animation-delay-200"></div>
        <div className="w-2 h-2 bg-white rounded-full animate-bounce animation-delay-400"></div>
      </div>

      {/* Health-themed Icons */}
      <div className="flex justify-center mt-8 space-x-8 opacity-60">
        <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center animate-pulse">
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 2L3 7v11h4v-6h6v6h4V7l-7-5z"/>
          </svg>
        </div>
        <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center animate-pulse animation-delay-500">
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
          </svg>
        </div>
        <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center animate-pulse animation-delay-1000">
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
      </div>
    </div>
  </div>
);

/**
 * Error Boundary for React Query
 */
class QueryErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ error, errorInfo });
    logError(error, { context: 'QueryErrorBoundary', errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center p-8 max-w-md">
            <div className="text-6xl text-red-500 mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Something went wrong
            </h1>
            <p className="text-gray-600 mb-6">
              We're sorry, but there was an error loading the application. 
              This has been reported to our team.
            </p>
            <div className="space-y-4">
              <button
                onClick={() => window.location.reload()}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition duration-200"
              >
                Reload Application
              </button>
              <button
                onClick={() => this.setState({ hasError: false })}
                className="w-full px-6 py-3 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition duration-200"
              >
                Try Again
              </button>
            </div>
            
            {/* Error Details (Development Only) */}
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="mt-6 text-left">
                <summary className="cursor-pointer text-sm text-gray-500 mb-2">
                  Error Details (Development)
                </summary>
                <pre className="text-xs bg-gray-100 p-4 rounded overflow-auto max-h-48">
                  {this.state.error.toString()}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * App Providers Wrapper
 */
const AppProviders = ({ children }) => {
  return (
    <Provider store={store}>
      <PersistGate loading={<LoadingScreen message="Restoring your session..." />} persistor={persistor}>
        <HelmetProvider>
          <QueryClientProvider client={queryClient}>
            <QueryErrorBoundary>
              {children}
              {/* React Query Devtools (Development Only) */}
              {process.env.NODE_ENV === 'development' && (
                <ReactQueryDevtools
                  initialIsOpen={false}
                  position="bottom-right"
                  toggleButtonProps={{
                    style: {
                      marginLeft: '5px',
                      transform: 'scale(0.8)',
                      transformOrigin: 'bottom right',
                    }
                  }}
                />
              )}
            </QueryErrorBoundary>
          </QueryClientProvider>
        </HelmetProvider>
      </PersistGate>
    </Provider>
  );
};

/**
 * Browser Compatibility Check
 */
const checkBrowserCompatibility = () => {
  const isCompatible = {
    localStorage: (() => {
      try {
        localStorage.setItem('test', 'test');
        localStorage.removeItem('test');
        return true;
      } catch (e) {
        return false;
      }
    })(),
    fetch: typeof fetch !== 'undefined',
    promise: typeof Promise !== 'undefined',
    arrow: (() => {
      try {
        eval('() => {}');
        return true;
      } catch (e) {
        return false;
      }
    })(),
    modules: typeof Symbol !== 'undefined'
  };

  const incompatibleFeatures = Object.keys(isCompatible).filter(key => !isCompatible[key]);
  
  if (incompatibleFeatures.length > 0) {
    const message = `Your browser doesn't support some required features: ${incompatibleFeatures.join(', ')}. Please update your browser for the best experience.`;
    console.warn(message);
    
    // Show browser upgrade notice
    if (typeof document !== 'undefined') {
      const upgradeNotice = document.createElement('div');
      upgradeNotice.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        background: #f59e0b;
        color: white;
        padding: 12px;
        text-align: center;
        font-family: system-ui, sans-serif;
        font-size: 14px;
        z-index: 9999;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      `;
      upgradeNotice.innerHTML = `
        <strong>Browser Update Required:</strong> 
        For the best HealthAI experience, please update your browser. 
        <a href="https://browsehappy.com/" target="_blank" style="color: white; text-decoration: underline;">
          Learn more
        </a>
        <button onclick="this.parentElement.remove()" style="float: right; background: none; border: none; color: white; font-size: 18px; cursor: pointer; padding: 0 8px;">×</button>
      `;
      document.body.insertBefore(upgradeNotice, document.body.firstChild);
    }
  }

  return incompatibleFeatures.length === 0;
};

/**
 * Initialize Application Services
 */
const initializeApp = async () => {
  try {
    console.log('🚀 Initializing HealthAI Platform...');

    // Check browser compatibility
    const isCompatible = checkBrowserCompatibility();
    if (!isCompatible) {
      console.warn('Browser compatibility issues detected');
    }

    // Initialize error tracking
    if (FEATURE_FLAGS.ERROR_TRACKING_ENABLED) {
      await initErrorTracking();
      console.log('✅ Error tracking initialized');
    }

    // Initialize performance monitoring
    if (FEATURE_FLAGS.PERFORMANCE_MONITORING_ENABLED) {
      await initPerformanceMonitoring();
      console.log('✅ Performance monitoring initialized');
    }

    // Initialize analytics
    if (FEATURE_FLAGS.ANALYTICS_ENABLED && process.env.NODE_ENV === 'production') {
      await initAnalytics();
      console.log('✅ Analytics initialized');
    }

    // Register service worker for PWA functionality
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      try {
        await registerSW();
        console.log('✅ Service worker registered');
      } catch (error) {
        console.warn('Service worker registration failed:', error);
      }
    }

    // Set up global error handlers
    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      logError(new Error(event.reason), { context: 'UnhandledPromiseRejection' });
    });

    window.addEventListener('error', (event) => {
      console.error('Global error:', event.error);
      logError(event.error, { context: 'GlobalError' });
    });

    // Check for application updates
    if (FEATURE_FLAGS.AUTO_UPDATE_CHECK && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (storage.get(STORAGE_KEYS.AUTO_RELOAD_ON_UPDATE, false)) {
          window.location.reload();
        }
      });
    }

    // Performance monitoring for initial load
    if (typeof performance !== 'undefined') {
      window.addEventListener('load', () => {
        setTimeout(() => {
          const perfData = performance.getEntriesByType('navigation')[0];
          if (perfData) {
            console.log('📊 Performance Metrics:', {
              loadTime: Math.round(perfData.loadEventEnd - perfData.loadEventStart),
              domContentLoaded: Math.round(perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart),
              networkLatency: Math.round(perfData.responseStart - perfData.requestStart),
              renderTime: Math.round(perfData.domComplete - perfData.domLoading)
            });
          }
        }, 0);
      });
    }

    console.log('🎉 HealthAI Platform initialized successfully!');
    
  } catch (error) {
    console.error('Failed to initialize app:', error);
    logError(error, { context: 'AppInitialization' });
  }
};

/**
 * Environment Configuration Display (Development Only)
 */
const displayEnvironmentInfo = () => {
  if (process.env.NODE_ENV === 'development') {
    console.group('🏥 HealthAI Platform - Development Info');
    console.log('Environment:', process.env.NODE_ENV);
    console.log('API Base URL:', API_CONFIG.BASE_URL);
    console.log('Feature Flags:', FEATURE_FLAGS);
    console.log('Build Date:', new Date().toISOString());
    console.log('React Version:', React.version);
    console.groupEnd();
  }
};

/**
 * Health Check API Endpoint Test
 */
const performHealthCheck = async () => {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 5000,
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ API Health Check: OK', data);
      return true;
    } else {
      console.warn('⚠️ API Health Check: Failed', response.status);
      return false;
    }
  } catch (error) {
    console.warn('⚠️ API Health Check: Error', error.message);
    return false;
  }
};

/**
 * Main Application Initialization and Rendering
 */
const initAndRenderApp = async () => {
  // Display environment information
  displayEnvironmentInfo();

  // Get the root DOM element
  const container = document.getElementById('root');
  
  if (!container) {
    throw new Error('Root element not found. Make sure you have a div with id="root" in your HTML.');
  }

  // Create React root
  const root = createRoot(container);

  try {
    // Show initial loading screen
    root.render(<LoadingScreen message="Initializing platform..." />);

    // Initialize application services
    await initializeApp();

    // Perform API health check (non-blocking)
    performHealthCheck().catch(error => {
      console.warn('API health check failed:', error);
    });

    // Add a small delay to show loading screen
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Render the main application
    root.render(
      <React.StrictMode>
        <AppProviders>
          <App />
        </AppProviders>
      </React.StrictMode>
    );

    console.log('🚀 HealthAI Platform rendered successfully!');

  } catch (error) {
    console.error('Failed to render app:', error);
    
    // Render error screen
    root.render(
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-center p-8 max-w-md">
          <div className="text-6xl text-red-500 mb-4">❌</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Failed to Load Application
          </h1>
          <p className="text-gray-600 mb-6">
            We're sorry, but we couldn't load the HealthAI platform. 
            Please try refreshing the page.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition duration-200"
          >
            Refresh Page
          </button>
          
          {process.env.NODE_ENV === 'development' && (
            <details className="mt-6 text-left">
              <summary className="cursor-pointer text-sm text-gray-500 mb-2">
                Error Details (Development)
              </summary>
              <pre className="text-xs bg-gray-100 p-4 rounded overflow-auto">
                {error.toString()}
                {error.stack}
              </pre>
            </details>
          )}
        </div>
      </div>
    );

    // Log error to tracking service
    logError(error, { context: 'AppRender', fatal: true });
  }
};

/**
 * DOM Content Loaded Handler
 */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAndRenderApp);
} else {
  initAndRenderApp();
}

/**
 * Hot Module Replacement (Development Only)
 */
if (process.env.NODE_ENV === 'development' && module.hot) {
  module.hot.accept('./app', () => {
    console.log('🔄 Hot reloading App component...');
    const NextApp = require('./app').default;
    
    const container = document.getElementById('root');
    const root = createRoot(container);
    
    root.render(
      <React.StrictMode>
        <AppProviders>
          <NextApp />
        </AppProviders>
      </React.StrictMode>
    );
  });
}

/**
 * Export for testing purposes
 */
export {
  AppProviders,
  LoadingScreen,
  QueryErrorBoundary,
  checkBrowserCompatibility,
  initializeApp,
  performHealthCheck
};

// Default export (not typically used in index files, but useful for testing)
export default initAndRenderApp;
