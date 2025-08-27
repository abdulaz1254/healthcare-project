/** @type {import('tailwindcss').Config} */
const { fontFamily } = require('tailwindcss/defaultTheme');
const colors = require('tailwindcss/colors');

module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './public/index.html',
    './src/components/**/*.{js,jsx,ts,tsx}',
    './src/pages/**/*.{js,jsx,ts,tsx}',
    './src/layouts/**/*.{js,jsx,ts,tsx}',
    './node_modules/@headlessui/react/**/*.js',
    './node_modules/@heroicons/react/**/*.js',
  ],
  
  darkMode: 'class', // Enable dark mode with class strategy
  
  theme: {
    extend: {
      // ================================
      // HEALTHCARE COLOR PALETTE
      // ================================
      colors: {
        // Primary Healthcare Blues
        primary: {
          50: '#eff6ff',
          100: '#dbeafe', 
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6', // Main brand color
          600: '#2563eb', // Darker brand
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        
        // Healthcare Green (Success, Healthy)
        health: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981', // Main health green
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
          950: '#022c22',
        },
        
        // Medical Red (Alerts, Critical)
        medical: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444', // Alert red
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
          950: '#450a0a',
        },
        
        // Healthcare Warning (Amber/Orange)
        warning: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b', // Warning amber
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
        },
        
        // Clinical Purple (AI, Technology)
        clinical: {
          50: '#faf5ff',
          100: '#f3e8ff',
          200: '#e9d5ff',
          300: '#d8b4fe',
          400: '#c084fc',
          500: '#a855f7', // AI purple
          600: '#9333ea',
          700: '#7c3aed',
          800: '#6b21a8',
          900: '#581c87',
          950: '#3b0764',
        },
        
        // Healthcare Neutral Grays
        healthcare: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b', // Main gray
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
        
        // Blood Pressure Specific Colors
        bp: {
          normal: '#10b981',      // Green for normal BP
          elevated: '#f59e0b',    // Amber for elevated
          high1: '#f97316',      // Orange for stage 1 hypertension
          high2: '#ef4444',      // Red for stage 2 hypertension
          crisis: '#dc2626',     // Dark red for hypertensive crisis
        },
        
        // Heart Rate Colors
        hr: {
          low: '#3b82f6',        // Blue for bradycardia
          normal: '#10b981',     // Green for normal
          high: '#ef4444',       // Red for tachycardia
        },
        
        // BMI Status Colors
        bmi: {
          underweight: '#6366f1', // Indigo
          normal: '#10b981',      // Green
          overweight: '#f59e0b',  // Amber
          obese: '#ef4444',       // Red
        },
        
        // Chart Colors for Health Data
        chart: {
          line1: '#3b82f6',      // Blue
          line2: '#10b981',      // Green
          line3: '#f59e0b',      // Amber
          line4: '#ef4444',      // Red
          line5: '#8b5cf6',      // Purple
          line6: '#06b6d4',      // Cyan
          area1: 'rgba(59, 130, 246, 0.1)',   // Blue area
          area2: 'rgba(16, 185, 129, 0.1)',   // Green area
          area3: 'rgba(245, 158, 11, 0.1)',   // Amber area
        }
      },
      
      // ================================
      // TYPOGRAPHY FOR HEALTHCARE
      // ================================
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['JetBrains Mono', 'Monaco', 'Cascadia Code', 'Segoe UI Mono', 'Roboto Mono', 'Oxygen Mono', 'Ubuntu Monospace', 'Source Code Pro', 'Fira Mono', 'Droid Sans Mono', 'Courier New', 'monospace'],
        medical: ['Source Sans Pro', 'system-ui', 'sans-serif'], // Professional medical font
        display: ['Cal Sans', 'Inter', 'system-ui', 'sans-serif'], // For headings
      },
      
      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1rem' }],
        'sm': ['0.875rem', { lineHeight: '1.25rem' }],
        'base': ['1rem', { lineHeight: '1.5rem' }],
        'lg': ['1.125rem', { lineHeight: '1.75rem' }],
        'xl': ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
        '5xl': ['3rem', { lineHeight: '1' }],
        '6xl': ['3.75rem', { lineHeight: '1' }],
        '7xl': ['4.5rem', { lineHeight: '1' }],
        '8xl': ['6rem', { lineHeight: '1' }],
        '9xl': ['8rem', { lineHeight: '1' }],
        // Medical specific sizes
        'medical-xs': ['0.6875rem', { lineHeight: '1rem' }], // For small medical text
        'medical-sm': ['0.8125rem', { lineHeight: '1.125rem' }], // For medical labels
        'vital-lg': ['1.375rem', { lineHeight: '1.5rem', fontWeight: '600' }], // For vital signs
        'reading-xl': ['1.75rem', { lineHeight: '1.75rem', fontWeight: '700' }], // For health readings
      },
      
      // ================================
      // SPACING FOR HEALTHCARE UI
      // ================================
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '26': '6.5rem',
        '30': '7.5rem',
        '34': '8.5rem',
        '38': '9.5rem',
        '42': '10.5rem',
        '46': '11.5rem',
        '50': '12.5rem',
        '54': '13.5rem',
        '58': '14.5rem',
        '62': '15.5rem',
        '66': '16.5rem',
        '70': '17.5rem',
        '74': '18.5rem',
        '78': '19.5rem',
        '82': '20.5rem',
        '86': '21.5rem',
        '90': '22.5rem',
        '94': '23.5rem',
        '98': '24.5rem',
        '102': '25.5rem',
        '106': '26.5rem',
        '110': '27.5rem',
        '114': '28.5rem',
        '118': '29.5rem',
        '122': '30.5rem',
        '126': '31.5rem',
        '130': '32.5rem',
        // Medical device specific spacing
        'device-sm': '2.75rem',  // 44px - Touch target for medical devices
        'device-md': '3rem',     // 48px - Standard medical button
        'device-lg': '3.5rem',   // 56px - Large medical touch target
        'card-padding': '1.5rem', // Standard card padding
        'section-gap': '3rem',    // Section spacing
      },
      
      // ================================
      // HEALTHCARE ANIMATIONS
      // ================================
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'fade-out': 'fadeOut 0.5s ease-in-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'slide-in-up': 'slideInUp 0.3s ease-out',
        'slide-in-down': 'slideInDown 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'scale-out': 'scaleOut 0.2s ease-in',
        'bounce-subtle': 'bounceSubtle 0.6s ease-in-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pulse-health': 'pulseHealth 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'heartbeat': 'heartbeat 1.5s ease-in-out infinite',
        'breathing': 'breathing 4s ease-in-out infinite',
        'blood-flow': 'bloodFlow 2s linear infinite',
        'vital-pulse': 'vitalPulse 1s ease-in-out infinite',
        'loading-dots': 'loadingDots 1.4s ease-in-out infinite both',
        'skeleton': 'skeleton 1.5s ease-in-out infinite alternate',
      },
      
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        fadeOut: {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' }
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' }
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' }
        },
        slideInUp: {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        },
        slideInDown: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' }
        },
        scaleOut: {
          '0%': { transform: 'scale(1)', opacity: '1' },
          '100%': { transform: 'scale(0.9)', opacity: '0' }
        },
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' }
        },
        pulseHealth: {
          '0%, 100%': { 
            boxShadow: '0 0 0 0 rgba(16, 185, 129, 0.4)',
            transform: 'scale(1)'
          },
          '50%': { 
            boxShadow: '0 0 0 10px rgba(16, 185, 129, 0)',
            transform: 'scale(1.05)'
          }
        },
        heartbeat: {
          '0%, 50%, 100%': { transform: 'scale(1)' },
          '25%': { transform: 'scale(1.1)' },
          '75%': { transform: 'scale(1.05)' }
        },
        breathing: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.02)' }
        },
        bloodFlow: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' }
        },
        vitalPulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' }
        },
        loadingDots: {
          '0%, 80%, 100%': { transform: 'scale(0)' },
          '40%': { transform: 'scale(1)' }
        },
        skeleton: {
          '0%': { backgroundColor: '#f1f5f9' },
          '100%': { backgroundColor: '#e2e8f0' }
        }
      },
      
      // ================================
      // HEALTHCARE SHADOWS & EFFECTS
      // ================================
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        'card-hover': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        'medical': '0 2px 8px 0 rgba(37, 99, 235, 0.1)',
        'medical-hover': '0 4px 12px 0 rgba(37, 99, 235, 0.15)',
        'health': '0 2px 8px 0 rgba(16, 185, 129, 0.1)',
        'health-hover': '0 4px 12px 0 rgba(16, 185, 129, 0.15)',
        'danger': '0 2px 8px 0 rgba(239, 68, 68, 0.1)',
        'danger-hover': '0 4px 12px 0 rgba(239, 68, 68, 0.15)',
        'vital': '0 0 0 1px rgba(59, 130, 246, 0.1), 0 2px 4px 0 rgba(59, 130, 246, 0.1)',
        'glow': '0 0 20px rgba(59, 130, 246, 0.3)',
        'glow-green': '0 0 20px rgba(16, 185, 129, 0.3)',
        'glow-red': '0 0 20px rgba(239, 68, 68, 0.3)',
        'inner': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
        'outline': '0 0 0 3px rgba(59, 130, 246, 0.1)',
        'outline-health': '0 0 0 3px rgba(16, 185, 129, 0.1)',
        'outline-danger': '0 0 0 3px rgba(239, 68, 68, 0.1)',
      },
      
      // ================================
      // HEALTHCARE BORDER RADIUS
      // ================================
      borderRadius: {
        'card': '0.75rem',    // 12px
        'medical': '0.5rem',  // 8px
        'device': '1rem',     // 16px - For medical device UI
        'panel': '1.25rem',   // 20px - For dashboard panels
      },
      
      // ================================
      // HEALTHCARE GRADIENTS
      // ================================
      backgroundImage: {
        'gradient-healthcare': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'gradient-medical': 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
        'gradient-health': 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        'gradient-danger': 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        'gradient-warning': 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        'gradient-clinical': 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
        'gradient-vital': 'linear-gradient(45deg, #3b82f6, #06b6d4)',
        'gradient-bp': 'linear-gradient(90deg, #10b981 0%, #f59e0b 50%, #ef4444 100%)',
        'gradient-pulse': 'linear-gradient(135deg, #ff6b6b, #4ecdc4)',
        'mesh-healthcare': 'radial-gradient(at 40% 20%, #3b82f6 0px, transparent 50%), radial-gradient(at 80% 0%, #10b981 0px, transparent 50%), radial-gradient(at 0% 50%, #8b5cf6 0px, transparent 50%)',
      },
      
      // ================================
      // HEALTHCARE BREAKPOINTS
      // ================================
      screens: {
        'xs': '475px',
        'tablet': '640px',
        'laptop': '1024px',
        'desktop': '1280px',
        'medical-tablet': '768px',   // Medical tablet breakpoint
        'medical-desktop': '1440px', // Large medical displays
        'kiosk': '1920px',          // Medical kiosk displays
      },
      
      // ================================
      // HEALTHCARE Z-INDEX LAYERS
      // ================================
      zIndex: {
        'dropdown': '1000',
        'sticky': '1020',
        'fixed': '1030',
        'modal-backdrop': '1040',
        'modal': '1050',
        'popover': '1060',
        'tooltip': '1070',
        'toast': '1080',
        'medical-alert': '1090',
        'emergency': '9999',
      },
      
      // ================================
      // HEALTHCARE ASPECT RATIOS
      // ================================
      aspectRatio: {
        'medical-card': '4/3',
        'chart': '16/9',
        'vital-display': '3/2',
        'device-screen': '5/4',
      },
      
      // ================================
      // HEALTHCARE BLUR EFFECTS
      // ================================
      backdropBlur: {
        'medical': '8px',
        'glass': '12px',
        'privacy': '16px', // For privacy overlays
      },
      
      // ================================
      // HEALTHCARE TRANSITIONS
      // ================================
      transitionDuration: {
        '400': '400ms',
        '600': '600ms',
        '800': '800ms',
        '900': '900ms',
        '1200': '1200ms',
      },
      
      transitionTimingFunction: {
        'medical': 'cubic-bezier(0.4, 0, 0.2, 1)',
        'health': 'cubic-bezier(0.25, 0.8, 0.25, 1)',
        'bounce-soft': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
      },
      
      // ================================
      // HEALTHCARE CONTENT STYLES
      // ================================
      typography: (theme) => ({
        DEFAULT: {
          css: {
            color: theme('colors.gray.700'),
            maxWidth: 'none',
            a: {
              color: theme('colors.primary.600'),
              '&:hover': {
                color: theme('colors.primary.700'),
              },
            },
            'h1, h2, h3, h4, h5, h6': {
              color: theme('colors.gray.900'),
              fontWeight: '600',
            },
            'code': {
              color: theme('colors.pink.600'),
              backgroundColor: theme('colors.gray.100'),
              padding: '0.2em 0.4em',
              borderRadius: '0.375rem',
              fontSize: '0.875em',
            },
            'blockquote': {
              borderLeftColor: theme('colors.primary.500'),
              backgroundColor: theme('colors.primary.50'),
              padding: '1rem',
              borderRadius: '0.5rem',
            },
          },
        },
        medical: {
          css: {
            fontSize: '0.875rem',
            lineHeight: '1.5',
            color: theme('colors.healthcare.700'),
            'h1, h2, h3, h4, h5, h6': {
              fontFamily: theme('fontFamily.medical').join(', '),
              color: theme('colors.healthcare.900'),
            },
          },
        },
      }),
    },
  },
  
  // ================================
  // TAILWIND PLUGINS
  // ================================
  plugins: [
    require('@tailwindcss/forms')({
      strategy: 'class', // Use class strategy for forms
    }),
    require('@tailwindcss/typography'),
    require('@tailwindcss/aspect-ratio'),
    
    // Custom Healthcare Plugin
    function({ addUtilities, addComponents, theme }) {
      // Healthcare-specific utility classes
      addUtilities({
        '.text-balance': {
          'text-wrap': 'balance',
        },
        '.bg-glass': {
          'background': 'rgba(255, 255, 255, 0.1)',
          'backdrop-filter': 'blur(10px)',
          'border': '1px solid rgba(255, 255, 255, 0.2)',
        },
        '.bg-glass-dark': {
          'background': 'rgba(0, 0, 0, 0.1)',
          'backdrop-filter': 'blur(10px)',
          'border': '1px solid rgba(255, 255, 255, 0.1)',
        },
        '.scrollbar-hide': {
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
          '&::-webkit-scrollbar': {
            display: 'none',
          },
        },
        '.scrollbar-thin': {
          'scrollbar-width': 'thin',
          'scrollbar-color': `${theme('colors.gray.400')} ${theme('colors.gray.200')}`,
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: theme('colors.gray.200'),
            borderRadius: '3px',
          },
          '&::-webkit-scrollbar-thumb': {
            background: theme('colors.gray.400'),
            borderRadius: '3px',
          },
          '&::-webkit-scrollbar-thumb:hover': {
            background: theme('colors.gray.500'),
          },
        },
      });
      
      // Healthcare component classes
      addComponents({
        '.btn-medical': {
          '@apply px-4 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors duration-200': {},
        },
        '.btn-health': {
          '@apply px-4 py-2 bg-health-600 text-white font-semibold rounded-lg shadow-md hover:bg-health-700 focus:outline-none focus:ring-2 focus:ring-health-500 focus:ring-offset-2 transition-colors duration-200': {},
        },
        '.btn-danger': {
          '@apply px-4 py-2 bg-medical-600 text-white font-semibold rounded-lg shadow-md hover:bg-medical-700 focus:outline-none focus:ring-2 focus:ring-medical-500 focus:ring-offset-2 transition-colors duration-200': {},
        },
        '.card-medical': {
          '@apply bg-white rounded-xl shadow-card border border-gray-200 p-6 hover:shadow-card-hover transition-shadow duration-200': {},
        },
        '.card-glass': {
          '@apply bg-glass rounded-xl backdrop-blur-sm border border-white/20 p-6': {},
        },
        '.vital-card': {
          '@apply bg-white rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md transition-all duration-200': {},
        },
        '.health-metric': {
          '@apply text-2xl font-bold text-healthcare-900 leading-none': {},
        },
        '.health-label': {
          '@apply text-sm font-medium text-healthcare-600 uppercase tracking-wide': {},
        },
        '.status-normal': {
          '@apply text-health-600 bg-health-50 border-health-200': {},
        },
        '.status-warning': {
          '@apply text-warning-600 bg-warning-50 border-warning-200': {},
        },
        '.status-danger': {
          '@apply text-medical-600 bg-medical-50 border-medical-200': {},
        },
        '.bp-normal': {
          '@apply text-bp-normal bg-green-50 border-green-200': {},
        },
        '.bp-elevated': {
          '@apply text-bp-elevated bg-amber-50 border-amber-200': {},
        },
        '.bp-high': {
          '@apply text-bp-high2 bg-red-50 border-red-200': {},
        },
        '.loading-spinner': {
          '@apply animate-spin rounded-full border-2 border-gray-300 border-t-primary-600': {},
        },
      });
    },
    
    // Custom Animation Delays Plugin
    function({ addUtilities }) {
      const delays = {};
      for (let i = 0; i <= 20; i++) {
        delays[`.animation-delay-${i * 100}`] = {
          'animation-delay': `${i * 100}ms`,
        };
      }
      addUtilities(delays);
    },
  ],
  
  // ================================
  // SAFELIST FOR DYNAMIC CLASSES
  // ================================
  safelist: [
    // Blood pressure status classes
    'bg-bp-normal',
    'bg-bp-elevated', 
    'bg-bp-high1',
    'bg-bp-high2',
    'bg-bp-crisis',
    'text-bp-normal',
    'text-bp-elevated',
    'text-bp-high1',
    'text-bp-high2', 
    'text-bp-crisis',
    
    // Heart rate classes
    'bg-hr-low',
    'bg-hr-normal',
    'bg-hr-high',
    'text-hr-low',
    'text-hr-normal',
    'text-hr-high',
    
    // BMI classes
    'bg-bmi-underweight',
    'bg-bmi-normal',
    'bg-bmi-overweight',
    'bg-bmi-obese',
    'text-bmi-underweight',
    'text-bmi-normal',
    'text-bmi-overweight',
    'text-bmi-obese',
    
    // Animation delays
    ...Array.from({ length: 21 }, (_, i) => `animation-delay-${i * 100}`),
    
    // Chart colors
    'bg-chart-line1',
    'bg-chart-line2', 
    'bg-chart-line3',
    'bg-chart-line4',
    'bg-chart-line5',
    'bg-chart-line6',
    
    // Grid columns for responsive layouts
    'grid-cols-1',
    'grid-cols-2',
    'grid-cols-3',
    'grid-cols-4',
    'grid-cols-5',
    'grid-cols-6',
    'md:grid-cols-2',
    'md:grid-cols-3',
    'md:grid-cols-4',
    'lg:grid-cols-3',
    'lg:grid-cols-4',
    'lg:grid-cols-5',
    'xl:grid-cols-4',
    'xl:grid-cols-5',
    'xl:grid-cols-6',
  ],
};
