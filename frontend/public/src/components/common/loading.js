// frontend/src/components/common/Loading.js

import React from 'react';
import PropTypes from 'prop-types';
import { 
  Loader2, 
  Heart, 
  Activity, 
  Stethoscope, 
  Shield, 
  Brain,
  Pulse,
  Clock,
  RefreshCw
} from 'lucide-react';

/**
 * Main Loading Component with multiple variants
 */
const Loading = ({ 
  type = 'spinner',
  size = 'medium',
  message = 'Loading...',
  showMessage = true,
  color = 'primary',
  overlay = false,
  fullscreen = false,
  progress = null,
  className = '',
  children,
  medical = false,
  animate = true
}) => {
  // Size configurations
  const sizeConfig = {
    small: {
      icon: 'w-4 h-4',
      container: 'p-2',
      text: 'text-xs',
      gap: 'gap-1'
    },
    medium: {
      icon: 'w-6 h-6',
      container: 'p-4',
      text: 'text-sm',
      gap: 'gap-2'
    },
    large: {
      icon: 'w-8 h-8',
      container: 'p-6',
      text: 'text-base',
      gap: 'gap-3'
    },
    xlarge: {
      icon: 'w-12 h-12',
      container: 'p-8',
      text: 'text-lg',
      gap: 'gap-4'
    }
  };

  // Color configurations
  const colorConfig = {
    primary: {
      icon: 'text-blue-600',
      text: 'text-gray-700',
      bg: 'bg-white',
      accent: 'text-blue-500'
    },
    secondary: {
      icon: 'text-gray-600',
      text: 'text-gray-600',
      bg: 'bg-gray-50',
      accent: 'text-gray-500'
    },
    success: {
      icon: 'text-green-600',
      text: 'text-green-700',
      bg: 'bg-green-50',
      accent: 'text-green-500'
    },
    warning: {
      icon: 'text-yellow-600',
      text: 'text-yellow-700',
      bg: 'bg-yellow-50',
      accent: 'text-yellow-500'
    },
    danger: {
      icon: 'text-red-600',
      text: 'text-red-700',
      bg: 'bg-red-50',
      accent: 'text-red-500'
    },
    medical: {
      icon: 'text-emerald-600',
      text: 'text-emerald-700',
      bg: 'bg-emerald-50',
      accent: 'text-emerald-500'
    }
  };

  const sizeClasses = sizeConfig[size];
  const colorClasses = colorConfig[medical ? 'medical' : color];

  // Base container classes
  const baseClasses = `
    flex flex-col items-center justify-center
    ${sizeClasses.container}
    ${sizeClasses.gap}
    ${className}
  `;

  // Overlay classes
  const overlayClasses = overlay ? `
    absolute inset-0 z-50
    ${colorClasses.bg} bg-opacity-90
    backdrop-blur-sm
  ` : '';

  // Fullscreen classes
  const fullscreenClasses = fullscreen ? `
    fixed inset-0 z-50
    ${colorClasses.bg} bg-opacity-95
    backdrop-blur-sm
  ` : '';

  // Animation classes
  const animationClasses = animate ? 'animate-pulse' : '';

  // Render different loading types
  const renderLoadingIcon = () => {
    const iconClasses = `${sizeClasses.icon} ${colorClasses.icon}`;
    const animateClasses = animate ? 'animate-spin' : '';

    switch (type) {
      case 'spinner':
        return <Loader2 className={`${iconClasses} ${animateClasses}`} />;
      
      case 'dots':
        return <LoadingDots size={size} color={color} />;
      
      case 'pulse':
        return <LoadingPulse size={size} color={color} medical={medical} />;
      
      case 'bars':
        return <LoadingBars size={size} color={color} />;
      
      case 'medical':
        return <MedicalLoader size={size} color={color} />;
      
      case 'heartbeat':
        return <HeartbeatLoader size={size} color={color} />;
      
      case 'skeleton':
        return <SkeletonLoader size={size} />;
      
      case 'progress':
        return <ProgressLoader size={size} color={color} progress={progress} />;
      
      case 'custom':
        return children || <Loader2 className={`${iconClasses} ${animateClasses}`} />;
      
      default:
        return <Loader2 className={`${iconClasses} ${animateClasses}`} />;
    }
  };

  const containerClasses = `
    ${baseClasses}
    ${overlayClasses}
    ${fullscreenClasses}
    ${animationClasses}
  `;

  return (
    <div className={containerClasses}>
      {renderLoadingIcon()}
      
      {showMessage && message && (
        <p className={`${sizeClasses.text} ${colorClasses.text} font-medium text-center`}>
          {message}
        </p>
      )}
      
      {progress !== null && type !== 'progress' && (
        <div className="mt-2 w-full max-w-xs">
          <div className="bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                medical ? 'bg-emerald-500' : 'bg-blue-500'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            />
          </div>
          <p className={`text-center mt-1 ${sizeClasses.text} ${colorClasses.accent}`}>
            {Math.round(progress)}%
          </p>
        </div>
      )}
    </div>
  );
};

/**
 * Loading Dots Component
 */
const LoadingDots = ({ size, color }) => {
  const sizeMap = {
    small: 'w-1 h-1',
    medium: 'w-2 h-2',
    large: 'w-3 h-3',
    xlarge: 'w-4 h-4'
  };

  const colorMap = {
    primary: 'bg-blue-600',
    secondary: 'bg-gray-600',
    success: 'bg-green-600',
    warning: 'bg-yellow-600',
    danger: 'bg-red-600',
    medical: 'bg-emerald-600'
  };

  const dotSize = sizeMap[size];
  const dotColor = colorMap[color];

  return (
    <div className="flex space-x-1">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`${dotSize} ${dotColor} rounded-full animate-bounce`}
          style={{
            animationDelay: `${i * 0.1}s`,
            animationDuration: '0.6s'
          }}
        />
      ))}
    </div>
  );
};

/**
 * Loading Pulse Component
 */
const LoadingPulse = ({ size, color, medical }) => {
  const sizeMap = {
    small: 'w-8 h-8',
    medium: 'w-12 h-12',
    large: 'w-16 h-16',
    xlarge: 'w-20 h-20'
  };

  const colorMap = {
    primary: 'border-blue-600',
    secondary: 'border-gray-600',
    success: 'border-green-600',
    warning: 'border-yellow-600',
    danger: 'border-red-600',
    medical: 'border-emerald-600'
  };

  const pulseSize = sizeMap[size];
  const pulseColor = colorMap[medical ? 'medical' : color];

  return (
    <div className="relative">
      <div className={`${pulseSize} ${pulseColor} border-4 rounded-full animate-ping opacity-75`} />
      <div className={`absolute inset-0 ${pulseSize} ${pulseColor} border-4 rounded-full`} />
      {medical && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Heart className="w-1/2 h-1/2 text-emerald-600" />
        </div>
      )}
    </div>
  );
};

/**
 * Loading Bars Component
 */
const LoadingBars = ({ size, color }) => {
  const heightMap = {
    small: ['h-2', 'h-3', 'h-4', 'h-3', 'h-2'],
    medium: ['h-4', 'h-6', 'h-8', 'h-6', 'h-4'],
    large: ['h-6', 'h-8', 'h-10', 'h-8', 'h-6'],
    xlarge: ['h-8', 'h-10', 'h-12', 'h-10', 'h-8']
  };

  const colorMap = {
    primary: 'bg-blue-600',
    secondary: 'bg-gray-600',
    success: 'bg-green-600',
    warning: 'bg-yellow-600',
    danger: 'bg-red-600',
    medical: 'bg-emerald-600'
  };

  const heights = heightMap[size];
  const barColor = colorMap[color];

  return (
    <div className="flex items-end space-x-1">
      {heights.map((height, i) => (
        <div
          key={i}
          className={`w-1 ${height} ${barColor} rounded-full animate-pulse`}
          style={{
            animationDelay: `${i * 0.1}s`,
            animationDuration: '1s'
          }}
        />
      ))}
    </div>
  );
};

/**
 * Medical-themed Loader
 */
const MedicalLoader = ({ size, color }) => {
  const iconMap = {
    small: 'w-4 h-4',
    medium: 'w-6 h-6',
    large: 'w-8 h-8',
    xlarge: 'w-12 h-12'
  };

  const iconSize = iconMap[size];
  const icons = [Heart, Activity, Stethoscope, Shield, Brain];
  const [currentIcon, setCurrentIcon] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIcon((prev) => (prev + 1) % icons.length);
    }, 800);

    return () => clearInterval(interval);
  }, [icons.length]);

  const CurrentIcon = icons[currentIcon];

  return (
    <div className="relative">
      <div className="animate-spin">
        <div className={`${iconSize} rounded-full border-2 border-emerald-200 border-t-emerald-600`} />
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <CurrentIcon className={`${iconSize} text-emerald-600 animate-pulse`} />
      </div>
    </div>
  );
};

/**
 * Heartbeat Loader
 */
const HeartbeatLoader = ({ size, color }) => {
  const sizeMap = {
    small: 'w-6 h-6',
    medium: 'w-8 h-8',
    large: 'w-10 h-10',
    xlarge: 'w-12 h-12'
  };

  const heartSize = sizeMap[size];

  return (
    <div className="flex items-center space-x-2">
      <Heart 
        className={`${heartSize} text-red-500 animate-pulse`}
        style={{ animationDuration: '1s' }}
      />
      <div className="flex space-x-1">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="w-1 h-4 bg-red-500 animate-pulse"
            style={{
              animationDelay: `${i * 0.1}s`,
              animationDuration: '1s',
              height: i === 2 ? '20px' : i === 1 || i === 3 ? '16px' : '8px'
            }}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * Skeleton Loader
 */
const SkeletonLoader = ({ size }) => {
  const heightMap = {
    small: 'h-16',
    medium: 'h-24',
    large: 'h-32',
    xlarge: 'h-40'
  };

  const containerHeight = heightMap[size];

  return (
    <div className={`w-full max-w-sm ${containerHeight} space-y-3`}>
      <div className="animate-pulse">
        <div className="flex space-x-4">
          <div className="rounded-full bg-gray-300 h-10 w-10" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-4 bg-gray-300 rounded w-3/4" />
            <div className="space-y-2">
              <div className="h-4 bg-gray-300 rounded" />
              <div className="h-4 bg-gray-300 rounded w-5/6" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Progress Loader
 */
const ProgressLoader = ({ size, color, progress = 0 }) => {
  const widthMap = {
    small: 'w-32',
    medium: 'w-48',
    large: 'w-64',
    xlarge: 'w-80'
  };

  const colorMap = {
    primary: 'bg-blue-500',
    secondary: 'bg-gray-500',
    success: 'bg-green-500',
    warning: 'bg-yellow-500',
    danger: 'bg-red-500',
    medical: 'bg-emerald-500'
  };

  const containerWidth = widthMap[size];
  const progressColor = colorMap[color];
  const safeProgress = Math.max(0, Math.min(100, progress));

  return (
    <div className={`${containerWidth}`}>
      <div className="bg-gray-200 rounded-full h-2 mb-2">
        <div 
          className={`h-2 rounded-full transition-all duration-300 ${progressColor}`}
          style={{ width: `${safeProgress}%` }}
        />
      </div>
      <div className="flex items-center justify-center">
        <Clock className="w-4 h-4 text-gray-500 mr-2" />
        <span className="text-sm text-gray-600">{Math.round(safeProgress)}% Complete</span>
      </div>
    </div>
  );
};

/**
 * Specific Loading Components for Different Scenarios
 */

// Page Loading
export const PageLoading = ({ message = "Loading page..." }) => (
  <Loading
    type="medical"
    size="large"
    message={message}
    fullscreen
    medical
  />
);

// Component Loading
export const ComponentLoading = ({ message = "Loading..." }) => (
  <Loading
    type="spinner"
    size="medium"
    message={message}
    className="py-8"
  />
);

// Button Loading
export const ButtonLoading = ({ size = "small" }) => (
  <Loading
    type="spinner"
    size={size}
    showMessage={false}
    className="p-0"
  />
);

// Form Loading
export const FormLoading = ({ message = "Processing..." }) => (
  <Loading
    type="spinner"
    size="medium"
    message={message}
    overlay
    className="rounded-lg"
  />
);

// Data Loading
export const DataLoading = ({ message = "Loading data..." }) => (
  <Loading
    type="dots"
    size="medium"
    message={message}
    className="py-12"
  />
);

// Medical Analysis Loading
export const AnalysisLoading = ({ progress, message = "Analyzing health data..." }) => (
  <Loading
    type="medical"
    size="large"
    message={message}
    progress={progress}
    medical
    className="py-8"
  />
);

// Appointment Loading
export const AppointmentLoading = ({ message = "Booking appointment..." }) => (
  <Loading
    type="heartbeat"
    size="medium"
    message={message}
    className="py-6"
    medical
  />
);

// Upload Loading
export const UploadLoading = ({ progress = 0, message = "Uploading..." }) => (
  <Loading
    type="progress"
    size="medium"
    message={message}
    progress={progress}
    className="py-4"
  />
);

// Loading with Custom Content
export const CustomLoading = ({ children, ...props }) => (
  <Loading type="custom" {...props}>
    {children}
  </Loading>
);

// Loading Overlay HOC
export const withLoading = (WrappedComponent) => {
  return ({ isLoading, loadingProps = {}, ...props }) => {
    if (isLoading) {
      return <ComponentLoading {...loadingProps} />;
    }
    return <WrappedComponent {...props} />;
  };
};

// Loading Hook
export const useLoading = (initialState = false) => {
  const [isLoading, setIsLoading] = React.useState(initialState);

  const startLoading = React.useCallback(() => setIsLoading(true), []);
  const stopLoading = React.useCallback(() => setIsLoading(false), []);
  const toggleLoading = React.useCallback(() => setIsLoading(prev => !prev), []);

  return {
    isLoading,
    startLoading,
    stopLoading,
    toggleLoading
  };
};

// PropTypes
Loading.propTypes = {
  type: PropTypes.oneOf([
    'spinner', 'dots', 'pulse', 'bars', 'medical', 
    'heartbeat', 'skeleton', 'progress', 'custom'
  ]),
  size: PropTypes.oneOf(['small', 'medium', 'large', 'xlarge']),
  message: PropTypes.string,
  showMessage: PropTypes.bool,
  color: PropTypes.oneOf(['primary', 'secondary', 'success', 'warning', 'danger', 'medical']),
  overlay: PropTypes.bool,
  fullscreen: PropTypes.bool,
  progress: PropTypes.number,
  className: PropTypes.string,
  children: PropTypes.node,
  medical: PropTypes.bool,
  animate: PropTypes.bool
};

export default Loading;
