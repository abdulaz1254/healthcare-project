// frontend/src/components/common/ErrorBoundary.js

import React from 'react';
import PropTypes from 'prop-types';
import { AlertTriangle, RefreshCw, Home, Bug, Mail } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      retryCount: 0,
      isRetrying: false
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { 
      hasError: true,
      errorId: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  }

  componentDidCatch(error, errorInfo) {
    // Log error details
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo
    });

    // Log error to external service in production
    if (process.env.NODE_ENV === 'production') {
      this.logErrorToService(error, errorInfo);
    }

    // Track error analytics
    this.trackError(error, errorInfo);
  }

  logErrorToService = (error, errorInfo) => {
    // Integration with error logging services like Sentry, LogRocket, etc.
    try {
      const errorReport = {
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent,
        userId: this.getUserId(),
        errorId: this.state.errorId,
        buildVersion: process.env.REACT_APP_VERSION || 'unknown'
      };

      // Example: Send to your error logging endpoint
      fetch('/api/v1/errors/log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(errorReport),
      }).catch(err => {
        console.error('Failed to log error to service:', err);
      });

    } catch (loggingError) {
      console.error('Error in error logging:', loggingError);
    }
  };

  trackError = (error, errorInfo) => {
    // Analytics tracking for error monitoring
    try {
      // Example: Google Analytics or custom analytics
      if (window.gtag) {
        window.gtag('event', 'exception', {
          description: error.message,
          fatal: true,
          error_id: this.state.errorId
        });
      }

      // Custom analytics tracking
      if (window.analytics) {
        window.analytics.track('Application Error', {
          errorMessage: error.message,
          errorStack: error.stack,
          component: errorInfo.componentStack.split('\n')[1],
          errorId: this.state.errorId
        });
      }
    } catch (trackingError) {
      console.error('Error in error tracking:', trackingError);
    }
  };

  getUserId = () => {
    // Get user ID from localStorage, Redux store, or context
    try {
      const userString = localStorage.getItem('user');
      if (userString) {
        const user = JSON.parse(userString);
        return user.id || user._id || 'anonymous';
      }
      return 'anonymous';
    } catch (e) {
      return 'anonymous';
    }
  };

  handleRetry = async () => {
    this.setState({ isRetrying: true });

    try {
      // Add a small delay to prevent immediate re-error
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      this.setState(prevState => ({
        hasError: false,
        error: null,
        errorInfo: null,
        retryCount: prevState.retryCount + 1,
        isRetrying: false
      }));
    } catch (retryError) {
      console.error('Error during retry:', retryError);
      this.setState({ isRetrying: false });
    }
  };

  handleGoHome = () => {
    // Clear error state and navigate to home
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0
    });
    
    // Navigate to home page
    window.location.href = '/';
  };

  handleReportError = () => {
    const { error, errorInfo, errorId } = this.state;
    
    const errorReport = {
      errorId,
      message: error?.message || 'Unknown error',
      stack: error?.stack || 'No stack trace available',
      component: errorInfo?.componentStack || 'Unknown component',
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent
    };

    // Create mailto link with error details
    const subject = `Healthcare AI Platform - Error Report (${errorId})`;
    const body = `
Error Details:
--------------
Error ID: ${errorReport.errorId}
Message: ${errorReport.message}
Timestamp: ${errorReport.timestamp}
URL: ${errorReport.url}
User Agent: ${errorReport.userAgent}

Stack Trace:
${errorReport.stack}

Component Stack:
${errorReport.component}

Please describe what you were doing when this error occurred:
[Please add your description here]
    `.trim();

    const mailtoLink = `mailto:support@healthcare-ai.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink);
  };

  getErrorSeverity = () => {
    const { error } = this.state;
    
    if (!error) return 'medium';
    
    // Classify error severity based on error type/message
    const criticalErrors = [
      'ChunkLoadError',
      'TypeError: Cannot read property',
      'ReferenceError',
      'Network Error'
    ];
    
    const errorMessage = error.message || error.toString();
    
    if (criticalErrors.some(criticalError => errorMessage.includes(criticalError))) {
      return 'high';
    }
    
    if (errorMessage.includes('Warning') || errorMessage.includes('Deprecated')) {
      return 'low';
    }
    
    return 'medium';
  };

  renderErrorDetails = () => {
    const { error, errorInfo, errorId } = this.state;
    const { showErrorDetails } = this.props;
    
    if (!showErrorDetails || process.env.NODE_ENV === 'production') {
      return null;
    }
    
    return (
      <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <div className="flex items-center mb-2">
          <Bug className="h-4 w-4 text-gray-500 mr-2" />
          <span className="text-sm font-medium text-gray-700">Error Details</span>
          <span className="ml-2 px-2 py-1 bg-gray-200 text-gray-600 text-xs rounded">
            {errorId}
          </span>
        </div>
        
        <div className="space-y-3 text-sm">
          <div>
            <h4 className="font-medium text-gray-700 mb-1">Error Message:</h4>
            <p className="text-red-600 font-mono bg-red-50 p-2 rounded border">
              {error?.message || 'Unknown error occurred'}
            </p>
          </div>
          
          {error?.stack && (
            <div>
              <h4 className="font-medium text-gray-700 mb-1">Stack Trace:</h4>
              <pre className="text-xs text-gray-600 bg-white p-2 rounded border overflow-x-auto max-h-32">
                {error.stack}
              </pre>
            </div>
          )}
          
          {errorInfo?.componentStack && (
            <div>
              <h4 className="font-medium text-gray-700 mb-1">Component Stack:</h4>
              <pre className="text-xs text-gray-600 bg-white p-2 rounded border overflow-x-auto max-h-32">
                {errorInfo.componentStack}
              </pre>
            </div>
          )}
        </div>
      </div>
    );
  };

  renderFallbackUI = () => {
    const { retryCount, isRetrying } = this.state;
    const { fallback: CustomFallback, title, message } = this.props;
    const severity = this.getErrorSeverity();
    
    // If custom fallback is provided, use it
    if (CustomFallback) {
      return <CustomFallback onRetry={this.handleRetry} onGoHome={this.handleGoHome} />;
    }

    const severityConfig = {
      high: {
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        iconColor: 'text-red-500',
        titleColor: 'text-red-800',
        textColor: 'text-red-700'
      },
      medium: {
        bgColor: 'bg-yellow-50',
        borderColor: 'border-yellow-200',
        iconColor: 'text-yellow-500',
        titleColor: 'text-yellow-800',
        textColor: 'text-yellow-700'
      },
      low: {
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        iconColor: 'text-blue-500',
        titleColor: 'text-blue-800',
        textColor: 'text-blue-700'
      }
    };

    const config = severityConfig[severity];

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className={`${config.bgColor} ${config.borderColor} border-l-4 p-6 rounded-lg shadow-sm`}>
            {/* Error Icon and Title */}
            <div className="flex items-center mb-4">
              <AlertTriangle className={`h-8 w-8 ${config.iconColor} mr-3`} />
              <div>
                <h2 className={`text-lg font-semibold ${config.titleColor}`}>
                  {title || 'Oops! Something went wrong'}
                </h2>
                <p className={`text-sm ${config.textColor} mt-1`}>
                  Error ID: {this.state.errorId}
                </p>
              </div>
            </div>

            {/* Error Message */}
            <div className="mb-6">
              <p className={`text-sm ${config.textColor} leading-relaxed`}>
                {message || 
                  'We encountered an unexpected error while loading this page. ' +
                  'Our team has been notified and is working to fix this issue.'
                }
              </p>
              
              {retryCount > 0 && (
                <p className="text-xs text-gray-600 mt-2">
                  Retry attempts: {retryCount}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={this.handleRetry}
                disabled={isRetrying}
                className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                {isRetrying ? (
                  <>
                    <RefreshCw className="animate-spin -ml-1 mr-2 h-4 w-4" />
                    Retrying...
                  </>
                ) : (
                  <>
                    <RefreshCw className="-ml-1 mr-2 h-4 w-4" />
                    Try Again
                  </>
                )}
              </button>

              <button
                onClick={this.handleGoHome}
                className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                <Home className="-ml-1 mr-2 h-4 w-4" />
                Go Home
              </button>
            </div>

            {/* Report Error Button */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <button
                onClick={this.handleReportError}
                className="w-full inline-flex items-center justify-center px-3 py-2 border border-gray-300 text-xs font-medium rounded-md text-gray-600 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                <Mail className="-ml-1 mr-2 h-3 w-3" />
                Report This Error
              </button>
            </div>

            {/* Helpful Information */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="text-xs text-gray-600 space-y-1">
                <p>
                  <strong>What can you do?</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Try refreshing the page</li>
                  <li>Check your internet connection</li>
                  <li>Clear your browser cache and cookies</li>
                  <li>Try using a different browser</li>
                  <li>Contact support if the problem persists</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Error Details for Development */}
          {this.renderErrorDetails()}

          {/* Additional Help Links */}
          <div className="text-center">
            <div className="text-xs text-gray-500 space-x-4">
              <a 
                href="/help" 
                className="hover:text-blue-600 transition-colors duration-200"
              >
                Help Center
              </a>
              <span>•</span>
              <a 
                href="/contact" 
                className="hover:text-blue-600 transition-colors duration-200"
              >
                Contact Support
              </a>
              <span>•</span>
              <a 
                href="/status" 
                className="hover:text-blue-600 transition-colors duration-200"
              >
                System Status
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  };

  render() {
    if (this.state.hasError) {
      return this.renderFallbackUI();
    }

    return this.props.children;
  }
}

ErrorBoundary.propTypes = {
  children: PropTypes.node.isRequired,
  fallback: PropTypes.elementType,
  title: PropTypes.string,
  message: PropTypes.string,
  showErrorDetails: PropTypes.bool,
  onError: PropTypes.func
};

ErrorBoundary.defaultProps = {
  fallback: null,
  title: '',
  message: '',
  showErrorDetails: process.env.NODE_ENV === 'development',
  onError: null
};

export default ErrorBoundary;

// HOC for wrapping components with error boundary
export const withErrorBoundary = (Component, errorBoundaryProps = {}) => {
  const WrappedComponent = (props) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );
  
  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  
  return WrappedComponent;
};

// Custom hook for error handling in functional components
export const useErrorHandler = () => {
  const handleError = React.useCallback((error, errorInfo = {}) => {
    // Manual error reporting for functional components
    console.error('Manual error reported:', error, errorInfo);
    
    // Log to external service
    if (process.env.NODE_ENV === 'production') {
      const errorReport = {
        message: error.message || error.toString(),
        stack: error.stack || 'No stack trace',
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent,
        ...errorInfo
      };

      fetch('/api/v1/errors/log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(errorReport),
      }).catch(err => {
        console.error('Failed to log error:', err);
      });
    }
  }, []);

  return { handleError };
};

// Specific error boundaries for different sections
export const AppErrorBoundary = ({ children }) => (
  <ErrorBoundary
    title="Application Error"
    message="The Healthcare AI application has encountered an error. Please try refreshing the page."
    showErrorDetails={process.env.NODE_ENV === 'development'}
  >
    {children}
  </ErrorBoundary>
);

export const RouteErrorBoundary = ({ children }) => (
  <ErrorBoundary
    title="Page Loading Error"
    message="There was an error loading this page. Please try navigating to a different page or refresh your browser."
    showErrorDetails={false}
  >
    {children}
  </ErrorBoundary>
);

export const ComponentErrorBoundary = ({ children, componentName }) => (
  <ErrorBoundary
    title={`${componentName} Error`}
    message={`There was an error in the ${componentName} component. The rest of the application should continue to work normally.`}
    showErrorDetails={false}
  >
    {children}
  </ErrorBoundary>
);

// Error boundary for async components
export class AsyncErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      isLoading: false
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, isLoading: false };
  }

  componentDidCatch(error, errorInfo) {
    console.error('AsyncErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Failed to Load Component
            </h3>
            <p className="text-gray-600 mb-4">
              This component failed to load. Please try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
