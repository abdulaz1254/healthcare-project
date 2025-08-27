import React, { useEffect, useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Context Providers
import { AuthProvider } from './context/authcontext';
import { HealthProvider } from './context/healthcontext';
import { ThemeProvider } from './context/themecontext';

// Custom Hooks
import { useAuth } from './hooks/useAuth';
import { useTheme } from './hooks/useTheme';

// Common Components
import Loading from './components/common/Loading';
import ErrorBoundary from './components/common/ErrorBoundary';
import Navbar from './components/common/Navbar';
import Sidebar from './components/common/Sidebar';

// Route Protection Components
import ProtectedRoute from './components/common/ProtectedRoute';
import PublicRoute from './components/common/PublicRoute';

// Lazy-loaded Page Components
const HomePage = lazy(() => import('./components/pages/HomePage'));
const About = lazy(() => import('./components/pages/About'));
const Contact = lazy(() => import('./components/pages/Contact'));
const TermsOfService = lazy(() => import('./components/pages/TermsOfService'));
const PrivacyPolicy = lazy(() => import('./components/pages/PrivacyPolicy'));

// User Components (Lazy-loaded)
const UserLogin = lazy(() => import('./components/pages/user/UserLogin'));
const UserRegister = lazy(() => import('./components/pages/user/UserRegister'));
const UserDashboard = lazy(() => import('./components/pages/user/UserDashboard'));
const UserProfile = lazy(() => import('./components/pages/user/UserProfile'));
const ForgotPassword = lazy(() => import('./components/pages/user/ForgotPassword'));
const ResetPassword = lazy(() => import('./components/pages/user/ResetPassword'));

// User Feature Components (Lazy-loaded)
const HealthTracker = lazy(() => import('./components/user/HealthTracker'));
const AIDoctorConsultation = lazy(() => import('./components/user/AIDoctorConsultation'));
const SmartDiagnostic = lazy(() => import('./components/user/SmartDiagnostic'));
const TreatmentRecommendations = lazy(() => import('./components/user/TreatmentRecommendations'));
const AppointmentBooking = lazy(() => import('./components/user/AppointmentBooking'));
const FindHospitals = lazy(() => import('./components/user/FindHospitals'));

// Hospital Components (Lazy-loaded)
const HospitalLogin = lazy(() => import('./components/pages/hospital/HospitalLogin'));
const HospitalRegister = lazy(() => import('./components/pages/hospital/HospitalRegister'));
const HospitalDashboard = lazy(() => import('./components/pages/hospital/HospitalDashboard'));

// Hospital Feature Components (Lazy-loaded)
const DoctorManagement = lazy(() => import('./components/hospital/DoctorManagement'));
const AppointmentManager = lazy(() => import('./components/hospital/AppointmentManager'));
const PatientRecords = lazy(() => import('./components/hospital/PatientRecords'));

// Utility Components
import { ROUTES, STORAGE_KEYS, FEATURE_FLAGS } from './utils/constants';
import { storage } from './utils/helpers';

// Global Styles
import './styles/globals.css';
import './styles/components.css';

/**
 * Loading Fallback Component
 */
const LoadingFallback = ({ message = "Loading..." }) => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <Loading message={message} />
  </div>
);

/**
 * App Layout Component
 */
const AppLayout = ({ children, showSidebar = false }) => {
  const { theme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    storage.get(STORAGE_KEYS.SIDEBAR_COLLAPSED, false)
  );

  const handleSidebarToggle = () => {
    const newState = !sidebarCollapsed;
    setSidebarCollapsed(newState);
    storage.set(STORAGE_KEYS.SIDEBAR_COLLAPSED, newState);
  };

  return (
    <div className={`min-h-screen bg-gray-50 ${theme === 'dark' ? 'dark' : ''}`}>
      {isAuthenticated && <Navbar onSidebarToggle={handleSidebarToggle} />}
      
      <div className="flex">
        {isAuthenticated && showSidebar && (
          <Sidebar 
            collapsed={sidebarCollapsed}
            userType={user?.userType}
          />
        )}
        
        <main className={`flex-1 transition-all duration-300 ${
          isAuthenticated ? 'pt-16' : ''
        } ${isAuthenticated && showSidebar ? 
          (sidebarCollapsed ? 'ml-16' : 'ml-64') : ''
        }`}>
          <div className="container mx-auto px-4 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

/**
 * App Content Component
 */
const AppContent = () => {
  const { isAuthenticated, user, loading } = useAuth();
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Check for stored user preferences
        const userPreferences = storage.get(STORAGE_KEYS.USER_PREFERENCES);
        if (userPreferences) {
          // Apply user preferences
          document.documentElement.setAttribute('data-theme', userPreferences.theme || 'light');
        }

        // Initialize any required services
        await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate initialization

        setAppReady(true);
      } catch (error) {
        console.error('App initialization error:', error);
        toast.error('Failed to initialize application');
        setAppReady(true); // Continue anyway
      }
    };

    initializeApp();
  }, []);

  if (loading || !appReady) {
    return <LoadingFallback message="Initializing Healthcare AI Platform..." />;
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={
        <AppLayout>
          <Suspense fallback={<LoadingFallback />}>
            <HomePage />
          </Suspense>
        </AppLayout>
      } />

      <Route path="/about" element={
        <AppLayout>
          <Suspense fallback={<LoadingFallback />}>
            <About />
          </Suspense>
        </AppLayout>
      } />

      <Route path="/contact" element={
        <AppLayout>
          <Suspense fallback={<LoadingFallback />}>
            <Contact />
          </Suspense>
        </AppLayout>
      } />

      <Route path="/terms" element={
        <AppLayout>
          <Suspense fallback={<LoadingFallback />}>
            <TermsOfService />
          </Suspense>
        </AppLayout>
      } />

      <Route path="/privacy" element={
        <AppLayout>
          <Suspense fallback={<LoadingFallback />}>
            <PrivacyPolicy />
          </Suspense>
        </AppLayout>
      } />

      {/* User Authentication Routes */}
      <Route path="/user/login" element={
        <PublicRoute>
          <AppLayout>
            <Suspense fallback={<LoadingFallback />}>
              <UserLogin />
            </Suspense>
          </AppLayout>
        </PublicRoute>
      } />

      <Route path="/user/register" element={
        <PublicRoute>
          <AppLayout>
            <Suspense fallback={<LoadingFallback />}>
              <UserRegister />
            </Suspense>
          </AppLayout>
        </PublicRoute>
      } />

      <Route path="/user/forgot-password" element={
        <PublicRoute>
          <AppLayout>
            <Suspense fallback={<LoadingFallback />}>
              <ForgotPassword />
            </Suspense>
          </AppLayout>
        </PublicRoute>
      } />

      <Route path="/user/reset-password/:token" element={
        <PublicRoute>
          <AppLayout>
            <Suspense fallback={<LoadingFallback />}>
              <ResetPassword />
            </Suspense>
          </AppLayout>
        </PublicRoute>
      } />

      {/* Protected User Routes */}
      <Route path="/user/dashboard" element={
        <ProtectedRoute allowedUserTypes={['user']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <UserDashboard />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/user/profile" element={
        <ProtectedRoute allowedUserTypes={['user']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <UserProfile />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Health Features Routes */}
      <Route path="/health-tracker" element={
        <ProtectedRoute allowedUserTypes={['user']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <HealthTracker />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/ai-doctor" element={
        <ProtectedRoute allowedUserTypes={['user']} featureFlag={FEATURE_FLAGS.AI_DOCTOR_ENABLED}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <AIDoctorConsultation />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/smart-diagnostic" element={
        <ProtectedRoute allowedUserTypes={['user']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <SmartDiagnostic />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/treatment-recommendations" element={
        <ProtectedRoute allowedUserTypes={['user']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <TreatmentRecommendations />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/appointments" element={
        <ProtectedRoute allowedUserTypes={['user']} featureFlag={FEATURE_FLAGS.APPOINTMENT_BOOKING_ENABLED}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <AppointmentBooking />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/hospitals" element={
        <ProtectedRoute allowedUserTypes={['user']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <FindHospitals />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Hospital Authentication Routes */}
      <Route path="/hospital/login" element={
        <PublicRoute>
          <AppLayout>
            <Suspense fallback={<LoadingFallback />}>
              <HospitalLogin />
            </Suspense>
          </AppLayout>
        </PublicRoute>
      } />

      <Route path="/hospital/register" element={
        <PublicRoute>
          <AppLayout>
            <Suspense fallback={<LoadingFallback />}>
              <HospitalRegister />
            </Suspense>
          </AppLayout>
        </PublicRoute>
      } />

      {/* Protected Hospital Routes */}
      <Route path="/hospital/dashboard" element={
        <ProtectedRoute allowedUserTypes={['hospital']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <HospitalDashboard />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/hospital/doctors" element={
        <ProtectedRoute allowedUserTypes={['hospital']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <DoctorManagement />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/hospital/appointments" element={
        <ProtectedRoute allowedUserTypes={['hospital']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <AppointmentManager />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/hospital/patients" element={
        <ProtectedRoute allowedUserTypes={['hospital']}>
          <AppLayout showSidebar={true}>
            <Suspense fallback={<LoadingFallback />}>
              <PatientRecords />
            </Suspense>
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Redirect Routes */}
      <Route path="/login" element={<Navigate to="/user/login" replace />} />
      <Route path="/register" element={<Navigate to="/user/register" replace />} />
      <Route path="/dashboard" element={
        <Navigate to={
          isAuthenticated 
            ? user?.userType === 'hospital' 
              ? '/hospital/dashboard' 
              : '/user/dashboard'
            : '/user/login'
        } replace />
      } />

      {/* 404 Not Found Route */}
      <Route path="*" element={
        <AppLayout>
          <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <div className="mb-8">
                <div className="text-9xl font-bold text-gray-300">404</div>
                <h1 className="text-3xl font-bold text-gray-900 mt-4">Page Not Found</h1>
                <p className="text-gray-600 mt-2">
                  The page you're looking for doesn't exist or has been moved.
                </p>
              </div>
              <div className="space-x-4">
                <button
                  onClick={() => window.history.back()}
                  className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition duration-200"
                >
                  Go Back
                </button>
                <button
                  onClick={() => window.location.href = '/'}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
                >
                  Go Home
                </button>
              </div>
            </div>
          </div>
        </AppLayout>
      } />
    </Routes>
  );
};

/**
 * Network Status Component
 */
const NetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Connection restored');
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.error('Connection lost. Some features may not work.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOnline) {
    return (
      <div className="fixed top-16 left-0 right-0 bg-yellow-500 text-white text-center py-2 z-50">
        <span className="text-sm font-medium">
          ⚠️ You are currently offline. Some features may not be available.
        </span>
      </div>
    );
  }

  return null;
};

/**
 * App Update Notification
 */
const AppUpdateNotification = () => {
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);

  useEffect(() => {
    const checkForUpdates = () => {
      // Check if service worker has updates available
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          setShowUpdatePrompt(true);
        });
      }
    };

    checkForUpdates();
  }, []);

  const handleUpdate = () => {
    window.location.reload();
  };

  if (showUpdatePrompt) {
    return (
      <div className="fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm">
        <h4 className="font-semibold mb-2">Update Available</h4>
        <p className="text-sm mb-3">A new version of the app is available.</p>
        <div className="flex space-x-2">
          <button
            onClick={handleUpdate}
            className="px-3 py-1 bg-white text-blue-600 rounded text-sm font-medium hover:bg-gray-100"
          >
            Update Now
          </button>
          <button
            onClick={() => setShowUpdatePrompt(false)}
            className="px-3 py-1 bg-blue-700 text-white rounded text-sm hover:bg-blue-800"
          >
            Later
          </button>
        </div>
      </div>
    );
  }

  return null;
};

/**
 * Performance Monitoring
 */
const PerformanceMonitor = () => {
  useEffect(() => {
    // Log performance metrics
    if (typeof window !== 'undefined' && window.performance) {
      const logPerformanceMetrics = () => {
        const perfData = performance.getEntriesByType('navigation')[0];
        if (perfData) {
          console.log('App Performance Metrics:', {
            loadTime: perfData.loadEventEnd - perfData.loadEventStart,
            domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
            networkLatency: perfData.responseStart - perfData.requestStart,
          });
        }
      };

      // Log after initial load
      setTimeout(logPerformanceMetrics, 2000);

      // Track Core Web Vitals
      if ('web-vitals' in window) {
        import('web-vitals').then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
          getCLS(console.log);
          getFID(console.log);
          getFCP(console.log);
          getLCP(console.log);
          getTTFB(console.log);
        });
      }
    }
  }, []);

  return null;
};

/**
 * Main App Component
 */
const App = () => {
  const [appError, setAppError] = useState(null);

  useEffect(() => {
    // Global error handler
    const handleUnhandledError = (event) => {
      console.error('Unhandled error:', event.error);
      setAppError(event.error);
      toast.error('An unexpected error occurred');
    };

    const handleUnhandledRejection = (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      toast.error('A network error occurred');
    };

    window.addEventListener('error', handleUnhandledError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleUnhandledError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  if (appError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8">
          <div className="text-6xl text-red-500 mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Something went wrong
          </h1>
          <p className="text-gray-600 mb-6">
            We're sorry, but something unexpected happened.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Router>
        <ThemeProvider>
          <AuthProvider>
            <HealthProvider>
              <div className="App">
                {/* Performance Monitoring */}
                <PerformanceMonitor />
                
                {/* Network Status */}
                <NetworkStatus />
                
                {/* App Update Notification */}
                <AppUpdateNotification />
                
                {/* Main App Content */}
                <AppContent />
                
                {/* Toast Notifications */}
                <ToastContainer
                  position="top-right"
                  autoClose={5000}
                  hideProgressBar={false}
                  newestOnTop={false}
                  closeOnClick
                  rtl={false}
                  pauseOnFocusLoss
                  draggable
                  pauseOnHover
                  theme="light"
                  className="z-50"
                />
              </div>
            </HealthProvider>
          </AuthProvider>
        </ThemeProvider>
      </Router>
    </ErrorBoundary>
  );
};

export default App;
