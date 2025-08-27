import React, { createContext, useContext, useReducer, useEffect } from 'react';

const THEMES = {
  light: {
    name: 'light',
    colors: {
      primary: {
        50: '#f0f9ff',
        100: '#e0f2fe',
        200: '#bae6fd',
        300: '#7dd3fc',
        400: '#38bdf8',
        500: '#0ea5e9',
        600: '#0284c7',
        700: '#0369a1',
        800: '#075985',
        900: '#0c4a6e'
      },
      medical: {
        success: '#10b981',
        warning: '#f59e0b',
        error: '#ef4444',
        info: '#3b82f6',
        critical: '#dc2626',
        normal: '#6b7280'
      },
      background: {
        primary: '#ffffff',
        secondary: '#f8fafc',
        tertiary: '#f1f5f9',
        modal: '#ffffff',
        overlay: 'rgba(0, 0, 0, 0.5)'
      },
      text: {
        primary: '#1f2937',
        secondary: '#6b7280',
        tertiary: '#9ca3af',
        inverse: '#ffffff',
        muted: '#d1d5db'
      },
      border: {
        primary: '#e5e7eb',
        secondary: '#d1d5db',
        focus: '#3b82f6',
        error: '#ef4444',
        success: '#10b981'
      },
      status: {
        excellent: '#10b981',
        good: '#84cc16',
        fair: '#eab308',
        poor: '#f97316',
        critical: '#ef4444'
      }
    },
    shadows: {
      sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
      md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
      lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
      xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)'
    }
  },
  
  dark: {
    name: 'dark',
    colors: {
      primary: {
        50: '#0c1929',
        100: '#1e293b',
        200: '#334155',
        300: '#475569',
        400: '#64748b',
        500: '#94a3b8',
        600: '#cbd5e1',
        700: '#e2e8f0',
        800: '#f1f5f9',
        900: '#f8fafc'
      },
      medical: {
        success: '#059669',
        warning: '#d97706',
        error: '#dc2626',
        info: '#2563eb',
        critical: '#b91c1c',
        normal: '#9ca3af'
      },
      background: {
        primary: '#0f172a',
        secondary: '#1e293b',
        tertiary: '#334155',
        modal: '#1e293b',
        overlay: 'rgba(0, 0, 0, 0.8)'
      },
      text: {
        primary: '#f8fafc',
        secondary: '#cbd5e1',
        tertiary: '#94a3b8',
        inverse: '#1f2937',
        muted: '#64748b'
      },
      border: {
        primary: '#334155',
        secondary: '#475569',
        focus: '#3b82f6',
        error: '#ef4444',
        success: '#10b981'
      },
      status: {
        excellent: '#059669',
        good: '#65a30d',
        fair: '#ca8a04',
        poor: '#ea580c',
        critical: '#dc2626'
      }
    },
    shadows: {
      sm: '0 1px 2px 0 rgb(0 0 0 / 0.3)',
      md: '0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -2px rgb(0 0 0 / 0.3)',
      lg: '0 10px 15px -3px rgb(0 0 0 / 0.3), 0 4px 6px -4px rgb(0 0 0 / 0.3)',
      xl: '0 20px 25px -5px rgb(0 0 0 / 0.3), 0 8px 10px -6px rgb(0 0 0 / 0.3)'
    }
  },
  
  highContrast: {
    name: 'highContrast',
    colors: {
      primary: {
        50: '#ffffff',
        100: '#f5f5f5',
        200: '#e5e5e5',
        300: '#d4d4d4',
        400: '#a3a3a3',
        500: '#737373',
        600: '#525252',
        700: '#404040',
        800: '#262626',
        900: '#000000'
      },
      medical: {
        success: '#008000',
        warning: '#ff8c00',
        error: '#ff0000',
        info: '#0000ff',
        critical: '#8b0000',
        normal: '#000000'
      },
      background: {
        primary: '#ffffff',
        secondary: '#f0f0f0',
        tertiary: '#e0e0e0',
        modal: '#ffffff',
        overlay: 'rgba(0, 0, 0, 0.9)'
      },
      text: {
        primary: '#000000',
        secondary: '#333333',
        tertiary: '#666666',
        inverse: '#ffffff',
        muted: '#999999'
      },
      border: {
        primary: '#000000',
        secondary: '#333333',
        focus: '#0000ff',
        error: '#ff0000',
        success: '#008000'
      },
      status: {
        excellent: '#008000',
        good: '#228b22',
        fair: '#ffa500',
        poor: '#ff4500',
        critical: '#ff0000'
      }
    },
    shadows: {
      sm: '0 1px 2px 0 rgb(0 0 0 / 0.8)',
      md: '0 4px 6px -1px rgb(0 0 0 / 0.8), 0 2px 4px -2px rgb(0 0 0 / 0.8)',
      lg: '0 10px 15px -3px rgb(0 0 0 / 0.8), 0 4px 6px -4px rgb(0 0 0 / 0.8)',
      xl: '0 20px 25px -5px rgb(0 0 0 / 0.8), 0 8px 10px -6px rgb(0 0 0 / 0.8)'
    }
  }
};

const TYPOGRAPHY = {
  fontSizes: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
    '6xl': '3.75rem'
  },
  lineHeights: {
    tight: '1.25',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
    loose: '2'
  },
  fontWeights: {
    thin: '100',
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900'
  }
};

const SPACING = {
  0: '0px',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
  32: '8rem',
  40: '10rem',
  48: '12rem',
  56: '14rem',
  64: '16rem'
};

const ANIMATIONS = {
  durations: {
    fast: '150ms',
    normal: '300ms',
    slow: '500ms',
    slower: '1000ms'
  },
  easings: {
    ease: 'ease',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
    bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)'
  },
  transitions: {
    all: 'all 300ms ease-in-out',
    colors: 'background-color 300ms ease-in-out, border-color 300ms ease-in-out, color 300ms ease-in-out',
    transform: 'transform 300ms ease-in-out',
    opacity: 'opacity 300ms ease-in-out'
  }
};

const BREAKPOINTS = {
  xs: '0px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
};

const initialState = {
  currentTheme: 'light',
  theme: THEMES.light,
  preferences: {
    fontSize: 'base',
    fontFamily: 'system',
    reducedMotion: false,
    highContrast: false,
    colorBlindFriendly: false,
    compactMode: false,
    sidebarCollapsed: false,
    showAnimations: true,
    autoTheme: false,
    systemTheme: false
  },
  layout: {
    sidebar: {
      width: '256px',
      collapsedWidth: '64px',
      isCollapsed: false,
      isPinned: true
    },
    header: {
      height: '64px',
      isFixed: true,
      showBreadcrumbs: true
    },
    content: {
      maxWidth: '1200px',
      padding: '24px',
      cardSpacing: '16px'
    }
  },
  accessibility: {
    screenReader: false,
    keyboardNavigation: true,
    focusRing: true,
    announceChanges: false,
    skipLinks: true
  },
  device: {
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    orientation: 'landscape',
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1200,
    viewportHeight: typeof window !== 'undefined' ? window.innerHeight : 800
  },
  componentThemes: {
    dashboard: 'default',
    charts: 'medical',
    consultation: 'comfortable'
  }
};

const THEME_ACTION_TYPES = {
  SET_THEME: 'SET_THEME',
  SET_PREFERENCE: 'SET_PREFERENCE',
  UPDATE_PREFERENCES: 'UPDATE_PREFERENCES',
  TOGGLE_SIDEBAR: 'TOGGLE_SIDEBAR',
  SET_SIDEBAR_COLLAPSED: 'SET_SIDEBAR_COLLAPSED',
  SET_LAYOUT_SETTING: 'SET_LAYOUT_SETTING',
  UPDATE_ACCESSIBILITY: 'UPDATE_ACCESSIBILITY',
  SET_DEVICE_INFO: 'SET_DEVICE_INFO',
  UPDATE_VIEWPORT: 'UPDATE_VIEWPORT',
  SET_COMPONENT_THEME: 'SET_COMPONENT_THEME',
  RESET_PREFERENCES: 'RESET_PREFERENCES'
};

const themeReducer = (state, action) => {
  switch (action.type) {
    case THEME_ACTION_TYPES.SET_THEME:
      const newTheme = THEMES[action.payload] || THEMES.light;
      return {
        ...state,
        currentTheme: action.payload,
        theme: newTheme
      };

    case THEME_ACTION_TYPES.SET_PREFERENCE:
      const updatedPreferences = {
        ...state.preferences,
        [action.payload.key]: action.payload.value
      };
      
      let updatedState = {
        ...state,
        preferences: updatedPreferences
      };
      
      if (action.payload.key === 'highContrast' && action.payload.value) {
        updatedState.currentTheme = 'highContrast';
        updatedState.theme = THEMES.highContrast;
      }
      
      return updatedState;

    case THEME_ACTION_TYPES.UPDATE_PREFERENCES:
      return {
        ...state,
        preferences: {
          ...state.preferences,
          ...action.payload
        }
      };

    case THEME_ACTION_TYPES.TOGGLE_SIDEBAR:
      return {
        ...state,
        layout: {
          ...state.layout,
          sidebar: {
            ...state.layout.sidebar,
            isCollapsed: !state.layout.sidebar.isCollapsed
          }
        }
      };

    case THEME_ACTION_TYPES.SET_SIDEBAR_COLLAPSED:
      return {
        ...state,
        layout: {
          ...state.layout,
          sidebar: {
            ...state.layout.sidebar,
            isCollapsed: action.payload
          }
        }
      };

    case THEME_ACTION_TYPES.SET_LAYOUT_SETTING:
      return {
        ...state,
        layout: {
          ...state.layout,
          [action.payload.section]: {
            ...state.layout[action.payload.section],
            ...action.payload.settings
          }
        }
      };

    case THEME_ACTION_TYPES.UPDATE_ACCESSIBILITY:
      return {
        ...state,
        accessibility: {
          ...state.accessibility,
          ...action.payload
        }
      };

    case THEME_ACTION_TYPES.SET_DEVICE_INFO:
      return {
        ...state,
        device: {
          ...state.device,
          ...action.payload
        }
      };

    case THEME_ACTION_TYPES.UPDATE_VIEWPORT:
      const { width, height } = action.payload;
      return {
        ...state,
        device: {
          ...state.device,
          viewportWidth: width,
          viewportHeight: height,
          isMobile: width < 768,
          isTablet: width >= 768 && width < 1024,
          isDesktop: width >= 1024
        }
      };

    case THEME_ACTION_TYPES.SET_COMPONENT_THEME:
      return {
        ...state,
        componentThemes: {
          ...state.componentThemes,
          [action.payload.component]: action.payload.theme
        }
      };

    case THEME_ACTION_TYPES.RESET_PREFERENCES:
      return {
        ...state,
        preferences: initialState.preferences,
        layout: initialState.layout,
        accessibility: initialState.accessibility
      };

    default:
      return state;
  }
};

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [state, dispatch] = useReducer(themeReducer, initialState);

  useEffect(() => {
    const savedPreferences = localStorage.getItem('healthcareAI_themePreferences');
    if (savedPreferences) {
      try {
        const preferences = JSON.parse(savedPreferences);
        dispatch({ type: THEME_ACTION_TYPES.UPDATE_PREFERENCES, payload: preferences });
        
        if (preferences.currentTheme) {
          setTheme(preferences.currentTheme);
        }
      } catch (error) {
        console.error('Failed to load theme preferences:', error);
      }
    }
  }, []);

  useEffect(() => {
    const preferencesToSave = {
      ...state.preferences,
      currentTheme: state.currentTheme
    };
    
    localStorage.setItem('healthcareAI_themePreferences', JSON.stringify(preferencesToSave));
  }, [state.preferences, state.currentTheme]);

  useEffect(() => {
    const handleResize = () => {
      dispatch({
        type: THEME_ACTION_TYPES.UPDATE_VIEWPORT,
        payload: {
          width: window.innerWidth,
          height: window.innerHeight
        }
      });
    };

    const handleOrientationChange = () => {
      setTimeout(() => {
        handleResize();
        dispatch({
          type: THEME_ACTION_TYPES.SET_DEVICE_INFO,
          payload: {
            orientation: window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'
          }
        });
      }, 100);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);
    
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  useEffect(() => {
    if (state.preferences.autoTheme) {
      const hour = new Date().getHours();
      const shouldUseDarkTheme = hour < 6 || hour > 18;
      const autoTheme = shouldUseDarkTheme ? 'dark' : 'light';
      
      if (state.currentTheme !== autoTheme) {
        setTheme(autoTheme);
      }
    }
  }, [state.preferences.autoTheme]);

  useEffect(() => {
    if (state.preferences.systemTheme && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      
      const handleSystemThemeChange = (e) => {
        setTheme(e.matches ? 'dark' : 'light');
      };
      
      mediaQuery.addListener(handleSystemThemeChange);
      
      handleSystemThemeChange(mediaQuery);
      
      return () => mediaQuery.removeListener(handleSystemThemeChange);
    }
  }, [state.preferences.systemTheme]);

  useEffect(() => {
    const root = document.documentElement;
    const theme = state.theme;
    
    Object.entries(theme.colors).forEach(([category, colors]) => {
      if (typeof colors === 'object') {
        Object.entries(colors).forEach(([key, value]) => {
          root.style.setProperty(`--color-${category}-${key}`, value);
        });
      } else {
        root.style.setProperty(`--color-${category}`, colors);
      }
    });
    
    Object.entries(theme.shadows).forEach(([key, value]) => {
      root.style.setProperty(`--shadow-${key}`, value);
    });
    
    Object.entries(TYPOGRAPHY.fontSizes).forEach(([key, value]) => {
      root.style.setProperty(`--font-size-${key}`, value);
    });
    
    Object.entries(SPACING).forEach(([key, value]) => {
      root.style.setProperty(`--spacing-${key}`, value);
    });
    
    Object.entries(ANIMATIONS.durations).forEach(([key, value]) => {
      root.style.setProperty(`--duration-${key}`, value);
    });
    
    document.body.className = `theme-${state.currentTheme}`;
    
    if (state.preferences.reducedMotion) {
      document.body.classList.add('reduce-motion');
    } else {
      document.body.classList.remove('reduce-motion');
    }
    
    if (state.preferences.highContrast) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }
    
  }, [state.theme, state.currentTheme, state.preferences]);

  const setTheme = (themeName) => {
    if (THEMES[themeName]) {
      dispatch({ type: THEME_ACTION_TYPES.SET_THEME, payload: themeName });
    }
  };

  const toggleTheme = () => {
    const newTheme = state.currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  };

  const setPreference = (key, value) => {
    dispatch({
      type: THEME_ACTION_TYPES.SET_PREFERENCE,
      payload: { key, value }
    });
  };

  const updatePreferences = (preferences) => {
    dispatch({ type: THEME_ACTION_TYPES.UPDATE_PREFERENCES, payload: preferences });
  };

  const toggleSidebar = () => {
    dispatch({ type: THEME_ACTION_TYPES.TOGGLE_SIDEBAR });
  };

  const setSidebarCollapsed = (collapsed) => {
    dispatch({ type: THEME_ACTION_TYPES.SET_SIDEBAR_COLLAPSED, payload: collapsed });
  };

  const setLayoutSetting = (section, settings) => {
    dispatch({
      type: THEME_ACTION_TYPES.SET_LAYOUT_SETTING,
      payload: { section, settings }
    });
  };

  const updateAccessibility = (settings) => {
    dispatch({ type: THEME_ACTION_TYPES.UPDATE_ACCESSIBILITY, payload: settings });
  };

  const setComponentTheme = (component, theme) => {
    dispatch({
      type: THEME_ACTION_TYPES.SET_COMPONENT_THEME,
      payload: { component, theme }
    });
  };

  const resetPreferences = () => {
    dispatch({ type: THEME_ACTION_TYPES.RESET_PREFERENCES });
    localStorage.removeItem('healthcareAI_themePreferences');
  };

  const getColorValue = (colorPath) => {
    const paths = colorPath.split('.');
    let value = state.theme.colors;
    
    for (const path of paths) {
      value = value?.[path];
    }
    
    return value || '#000000';
  };

  const getSpacing = (size) => SPACING[size] || size;
  
  const getFontSize = (size) => TYPOGRAPHY.fontSizes[size] || size;
  
  const getBreakpoint = (size) => BREAKPOINTS[size] || size;
  
  const isResponsive = (breakpoint) => {
    return state.device.viewportWidth >= parseInt(BREAKPOINTS[breakpoint]);
  };

  const contextValue = {
    ...state,
    availableThemes: Object.keys(THEMES),
    typography: TYPOGRAPHY,
    spacing: SPACING,
    animations: ANIMATIONS,
    breakpoints: BREAKPOINTS,
    setTheme,
    toggleTheme,
    setPreference,
    updatePreferences,
    toggleSidebar,
    setSidebarCollapsed,
    setLayoutSetting,
    updateAccessibility,
    setComponentTheme,
    resetPreferences,
    getColorValue,
    getSpacing,
    getFontSize,
    getBreakpoint,
    isResponsive
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const withTheme = (Component) => {
  return function ThemedComponent(props) {
    const theme = useTheme();
    return <Component {...props} theme={theme} />;
  };
};

export const themeUtils = {
  hexToRgb: (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  },
  
  rgbToHsl: (r, g, b) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }

    return [h * 360, s * 100, l * 100];
  },
  
  generateColorVariants: (baseColor, steps = 9) => {
    return {};
  }
};

export default ThemeContext;
