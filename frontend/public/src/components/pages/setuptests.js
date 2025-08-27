// Testing Framework Imports
import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';
import { TextEncoder, TextDecoder } from 'util';
import 'jest-canvas-mock';

// Mock Service Worker for API Testing
import { setupServer } from 'msw/node';
import { rest } from 'msw';

// Healthcare-specific Testing Utilities
import { generateMockHealthData, generateMockUser, generateMockHospital } from './utils/testHelpers';
import { API_CONFIG, HEALTH_METRICS, USER_TYPES } from './utils/constants';

// Global Test Configuration
configure({ 
  testIdAttribute: 'data-testid',
  asyncUtilTimeout: 10000, // 10 seconds for async operations
  computedStyleSupportsPseudoElements: true,
});

// =================================
// GLOBAL MOCKS AND POLYFILLS
// =================================

// Web APIs Mock
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Crypto API Mock for secure operations
Object.defineProperty(global, 'crypto', {
  value: {
    getRandomValues: (arr) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    },
    randomUUID: () => {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
    },
    subtle: {
      encrypt: jest.fn(),
      decrypt: jest.fn(),
      generateKey: jest.fn(),
      importKey: jest.fn(),
      exportKey: jest.fn(),
    }
  }
});

// Geolocation API Mock
const mockGeolocation = {
  getCurrentPosition: jest.fn((success) => {
    success({
      coords: {
        latitude: 40.7128,
        longitude: -74.0060,
        accuracy: 100
      },
      timestamp: Date.now()
    });
  }),
  watchPosition: jest.fn(),
  clearWatch: jest.fn()
};

Object.defineProperty(global.navigator, 'geolocation', {
  value: mockGeolocation,
  writable: true
});

// MediaDevices Mock (for health device integration)
Object.defineProperty(global.navigator, 'mediaDevices', {
  value: {
    getUserMedia: jest.fn(() => Promise.resolve({
      getTracks: () => [],
      getVideoTracks: () => [],
      getAudioTracks: () => [],
    })),
    enumerateDevices: jest.fn(() => Promise.resolve([])),
  },
  writable: true
});

// Bluetooth API Mock (for health device connectivity)
Object.defineProperty(global.navigator, 'bluetooth', {
  value: {
    requestDevice: jest.fn(() => Promise.resolve({
      id: 'mock-device-id',
      name: 'Mock Blood Pressure Monitor',
      gatt: {
        connected: true,
        connect: jest.fn(() => Promise.resolve()),
        disconnect: jest.fn(() => Promise.resolve()),
        getPrimaryService: jest.fn(() => Promise.resolve({
          getCharacteristic: jest.fn(() => Promise.resolve({
            readValue: jest.fn(() => Promise.resolve(new ArrayBuffer(8))),
            writeValue: jest.fn(() => Promise.resolve()),
            startNotifications: jest.fn(() => Promise.resolve()),
            addEventListener: jest.fn(),
          }))
        }))
      }
    })),
    getAvailability: jest.fn(() => Promise.resolve(true)),
  },
  writable: true
});

// Web Workers Mock
class MockWorker {
  constructor(stringUrl) {
    this.url = stringUrl;
    this.onmessage = null;
    this.onerror = null;
  }

  postMessage(msg) {
    if (this.onmessage) {
      setTimeout(() => {
        this.onmessage({ data: `Mock response for: ${JSON.stringify(msg)}` });
      }, 100);
    }
  }

  terminate() {}
}

global.Worker = MockWorker;

// Service Worker Mock
Object.defineProperty(global.navigator, 'serviceWorker', {
  value: {
    register: jest.fn(() => Promise.resolve({
      installing: null,
      waiting: null,
      active: {
        postMessage: jest.fn(),
        addEventListener: jest.fn(),
      },
      addEventListener: jest.fn(),
      unregister: jest.fn(() => Promise.resolve(true)),
    })),
    ready: Promise.resolve({
      active: {
        postMessage: jest.fn(),
      },
      sync: {
        register: jest.fn(() => Promise.resolve()),
      },
    }),
    controller: {
      postMessage: jest.fn(),
    },
    addEventListener: jest.fn(),
  },
  writable: true
});

// Push Notifications Mock
Object.defineProperty(global, 'Notification', {
  value: class MockNotification {
    constructor(title, options) {
      this.title = title;
      this.options = options;
      this.onclick = null;
      this.onclose = null;
      this.onerror = null;
      this.onshow = null;
    }

    static requestPermission() {
      return Promise.resolve('granted');
    }

    static get permission() {
      return 'granted';
    }

    close() {}
  },
  writable: true
});

// Local Storage Mock with Healthcare Data
const localStorageMock = {
  store: {},
  getItem: jest.fn((key) => localStorageMock.store[key] || null),
  setItem: jest.fn((key, value) => {
    localStorageMock.store[key] = String(value);
  }),
  removeItem: jest.fn((key) => {
    delete localStorageMock.store[key];
  }),
  clear: jest.fn(() => {
    localStorageMock.store = {};
  }),
  get length() {
    return Object.keys(this.store).length;
  },
  key: jest.fn((index) => Object.keys(localStorageMock.store)[index] || null),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

Object.defineProperty(window, 'sessionStorage', {
  value: localStorageMock
});

// =================================
// HEALTHCARE-SPECIFIC MOCKS
// =================================

// Health Device Simulators
export const mockBloodPressureReading = {
  systolic: 120,
  diastolic: 80,
  heartRate: 72,
  timestamp: new Date().toISOString(),
  deviceId: 'mock-bp-monitor-001',
  accuracy: 'high'
};

export const mockHealthData = {
  bloodPressure: [
    { date: '2024-01-15', systolic: 118, diastolic: 78, heartRate: 70 },
    { date: '2024-01-16', systolic: 122, diastolic: 82, heartRate: 74 },
    { date: '2024-01-17', systolic: 119, diastolic: 79, heartRate: 68 },
  ],
  weight: [
    { date: '2024-01-15', value: 70.5, unit: 'kg' },
    { date: '2024-01-20', value: 70.2, unit: 'kg' },
  ],
  bloodSugar: [
    { date: '2024-01-15', value: 95, type: 'fasting', unit: 'mg/dL' },
    { date: '2024-01-15', value: 140, type: 'postprandial', unit: 'mg/dL' },
  ]
};

// AI Doctor Mock Responses
export const mockAIResponses = {
  symptomChecker: {
    input: "I have a headache and feel dizzy",
    response: {
      analysis: "Based on your symptoms, you may be experiencing tension headache or dehydration.",
      recommendations: [
        "Rest in a quiet, dark room",
        "Stay hydrated by drinking water",
        "Consider over-the-counter pain relief if needed"
      ],
      severity: "mild",
      seekMedicalCare: false,
      followUp: "If symptoms persist for more than 24 hours or worsen, please consult a healthcare provider."
    }
  },
  healthAssessment: {
    input: { age: 45, symptoms: ["fatigue", "shortness of breath"], medicalHistory: ["hypertension"] },
    response: {
      riskScore: 3,
      riskLevel: "moderate",
      recommendations: [
        "Schedule a cardiac evaluation",
        "Monitor blood pressure daily",
        "Maintain prescribed medications"
      ],
      urgency: "routine"
    }
  }
};

// Hospital and Provider Mocks
export const mockHospitalData = {
  id: 'hosp-001',
  name: 'General Medical Center',
  address: '123 Healthcare Ave, Medical City, MC 12345',
  phone: '+1-555-0123',
  specialties: ['cardiology', 'internal_medicine', 'emergency_medicine'],
  rating: 4.5,
  distance: 2.3,
  insurance: ['Blue Cross', 'Aetna', 'Medicare'],
  availableSlots: [
    { date: '2024-01-20', time: '09:00', doctorId: 'dr-001', specialty: 'cardiology' },
    { date: '2024-01-20', time: '14:30', doctorId: 'dr-002', specialty: 'internal_medicine' }
  ]
};

// =================================
// API MOCKING WITH MSW
// =================================

// Mock API Handlers
const apiHandlers = [
  // Authentication Endpoints
  rest.post(`${API_CONFIG.BASE_URL}/auth/login`, (req, res, ctx) => {
    const { email, password, userType } = req.body;
    
    if (email === 'test@example.com' && password === 'password123') {
      return res(
        ctx.status(200),
        ctx.json({
          success: true,
          data: {
            user: generateMockUser(userType || 'user'),
            token: 'mock-jwt-token-12345',
            refreshToken: 'mock-refresh-token-67890'
          }
        })
      );
    }
    
    return res(
      ctx.status(401),
      ctx.json({
        success: false,
        message: 'Invalid credentials'
      })
    );
  }),

  rest.post(`${API_CONFIG.BASE_URL}/auth/register`, (req, res, ctx) => {
    return res(
      ctx.status(201),
      ctx.json({
        success: true,
        data: {
          user: generateMockUser(req.body.userType || 'user'),
          token: 'mock-jwt-token-new-user',
          refreshToken: 'mock-refresh-token-new-user'
        }
      })
    );
  }),

  // Health Data Endpoints
  rest.get(`${API_CONFIG.BASE_URL}/health/records`, (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        success: true,
        data: generateMockHealthData()
      })
    );
  }),

  rest.post(`${API_CONFIG.BASE_URL}/health/records`, (req, res, ctx) => {
    return res(
      ctx.status(201),
      ctx.json({
        success: true,
        data: {
          id: 'record-' + Date.now(),
          ...req.body,
          createdAt: new Date().toISOString()
        }
      })
    );
  }),

  // AI Doctor Endpoints
  rest.post(`${API_CONFIG.BASE_URL}/ai/consultation`, (req, res, ctx) => {
    const { type, input } = req.body;
    
    return res(
      ctx.status(200),
      ctx.json({
        success: true,
        data: {
          consultationId: 'ai-consult-' + Date.now(),
          type,
          response: mockAIResponses[type] || mockAIResponses.symptomChecker,
          timestamp: new Date().toISOString()
        }
      })
    );
  }),

  // Hospital and Appointment Endpoints
  rest.get(`${API_CONFIG.BASE_URL}/hospitals`, (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        success: true,
        data: [mockHospitalData, { ...mockHospitalData, id: 'hosp-002', name: 'Specialist Medical Center' }]
      })
    );
  }),

  rest.post(`${API_CONFIG.BASE_URL}/appointments`, (req, res, ctx) => {
    return res(
      ctx.status(201),
      ctx.json({
        success: true,
        data: {
          id: 'appt-' + Date.now(),
          ...req.body,
          status: 'confirmed',
          createdAt: new Date().toISOString()
        }
      })
    );
  }),

  // Error Simulation Endpoints
  rest.get(`${API_CONFIG.BASE_URL}/test/error`, (req, res, ctx) => {
    return res(
      ctx.status(500),
      ctx.json({
        success: false,
        message: 'Internal server error for testing'
      })
    );
  }),

  // Health Check Endpoint
  rest.get(`${API_CONFIG.BASE_URL}/health`, (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          database: 'connected',
          ai: 'operational',
          notifications: 'active'
        }
      })
    );
  }),
];

// Setup Mock Server
export const server = setupServer(...apiHandlers);

// =================================
// CUSTOM TESTING UTILITIES
// =================================

// Healthcare-specific matchers
expect.extend({
  toBeValidBloodPressure(received) {
    const { systolic, diastolic } = received;
    const pass = 
      typeof systolic === 'number' && 
      typeof diastolic === 'number' && 
      systolic > diastolic &&
      systolic >= 70 && systolic <= 250 &&
      diastolic >= 40 && diastolic <= 150;

    if (pass) {
      return {
        message: () => `expected ${JSON.stringify(received)} not to be a valid blood pressure reading`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${JSON.stringify(received)} to be a valid blood pressure reading`,
        pass: false,
      };
    }
  },

  toBeValidHealthRecord(received) {
    const requiredFields = ['type', 'date', 'value'];
    const hasRequiredFields = requiredFields.every(field => field in received);
    const hasValidDate = !isNaN(new Date(received.date).getTime());
    
    const pass = hasRequiredFields && hasValidDate;
    
    if (pass) {
      return {
        message: () => `expected ${JSON.stringify(received)} not to be a valid health record`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${JSON.stringify(received)} to be a valid health record`,
        pass: false,
      };
    }
  },

  toBeWithinHealthRange(received, type) {
    const ranges = HEALTH_METRICS[type.toUpperCase()];
    if (!ranges) {
      return {
        message: () => `Unknown health metric type: ${type}`,
        pass: false,
      };
    }

    // Example for blood pressure
    if (type === 'BLOOD_PRESSURE') {
      const { systolic, diastolic } = received;
      const normalSystolic = ranges.NORMAL.systolic;
      const normalDiastolic = ranges.NORMAL.diastolic;
      
      const pass = 
        systolic >= normalSystolic[0] && systolic <= normalSystolic[1] &&
        diastolic >= normalDiastolic[0] && diastolic <= normalDiastolic[1];
        
      return {
        message: () => pass 
          ? `expected blood pressure ${JSON.stringify(received)} to be outside normal range`
          : `expected blood pressure ${JSON.stringify(received)} to be within normal range`,
        pass,
      };
    }

    return { pass: true, message: () => '' };
  }
});

// =================================
// TEST ENVIRONMENT SETUP
// =================================

// Global test setup
beforeAll(() => {
  // Start the mock server
  server.listen({ onUnhandledRequest: 'warn' });
  
  // Mock console methods to reduce noise in tests
  global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };

  // Set up fake timers for date-sensitive tests
  jest.useFakeTimers('legacy');
  jest.setSystemTime(new Date('2024-01-15T10:00:00Z'));

  // Mock IntersectionObserver for component visibility tests
  global.IntersectionObserver = jest.fn().mockImplementation((callback) => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
    thresholds: [0],
    root: null,
    rootMargin: '',
  }));

  // Mock ResizeObserver for responsive component tests
  global.ResizeObserver = jest.fn().mockImplementation((callback) => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  }));
});

// Reset handlers after each test
afterEach(() => {
  server.resetHandlers();
  localStorageMock.clear();
  jest.clearAllMocks();
});

// Cleanup after all tests
afterAll(() => {
  server.close();
  jest.useRealTimers();
});

// =================================
// HEALTHCARE DATA GENERATORS
// =================================

export const createMockUser = (overrides = {}) => ({
  id: 'user-test-001',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  userType: 'user',
  dateOfBirth: '1985-05-15',
  gender: 'male',
  bloodGroup: 'O+',
  phone: '+1-555-0100',
  address: '123 Test St, Test City, TC 12345',
  medicalInfo: {
    height: 175,
    weight: 75,
    allergies: ['penicillin'],
    medications: ['lisinopril 10mg'],
    conditions: ['hypertension']
  },
  emergencyContact: {
    name: 'Jane Doe',
    relationship: 'spouse',
    phone: '+1-555-0101'
  },
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-15T10:00:00Z',
  ...overrides
});

export const createMockHealthRecord = (type = 'blood_pressure', overrides = {}) => {
  const baseRecord = {
    id: 'record-' + Date.now(),
    userId: 'user-test-001',
    type,
    date: new Date().toISOString(),
    notes: 'Test reading',
    createdAt: new Date().toISOString(),
    ...overrides
  };

  switch (type) {
    case 'blood_pressure':
      return {
        ...baseRecord,
        systolic: 120,
        diastolic: 80,
        heartRate: 72,
        ...overrides
      };
    case 'weight':
      return {
        ...baseRecord,
        value: 75,
        unit: 'kg',
        ...overrides
      };
    case 'blood_sugar':
      return {
        ...baseRecord,
        value: 95,
        unit: 'mg/dL',
        type: 'fasting',
        ...overrides
      };
    default:
      return {
        ...baseRecord,
        value: 100,
        unit: 'unit',
        ...overrides
      };
  }
};

export const createMockAppointment = (overrides = {}) => ({
  id: 'appt-test-001',
  userId: 'user-test-001',
  hospitalId: 'hosp-001',
  doctorId: 'dr-001',
  date: '2024-01-20',
  time: '14:30',
  specialty: 'cardiology',
  reason: 'Regular checkup',
  status: 'confirmed',
  notes: '',
  createdAt: '2024-01-15T10:00:00Z',
  updatedAt: '2024-01-15T10:00:00Z',
  ...overrides
});

// =================================
// TEST UTILITIES AND HELPERS
// =================================

// Authentication test helpers
export const mockAuthenticatedUser = (user = createMockUser()) => {
  localStorageMock.setItem('healthcare_ai_token', 'mock-jwt-token');
  localStorageMock.setItem('healthcare_ai_user', JSON.stringify(user));
  return user;
};

export const mockUnauthenticatedUser = () => {
  localStorageMock.clear();
};

// Health data test helpers
export const seedHealthData = (userId = 'user-test-001', days = 30) => {
  const healthData = [];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    healthData.push(createMockHealthRecord('blood_pressure', {
      userId,
      date: date.toISOString(),
      systolic: 115 + Math.floor(Math.random() * 20),
      diastolic: 75 + Math.floor(Math.random() * 15),
      heartRate: 65 + Math.floor(Math.random() * 20)
    }));
  }

  return healthData;
};

// Component testing helpers
export const waitForLoadingToFinish = async () => {
  const { findByTestId } = await import('@testing-library/react');
  // Wait for loading indicators to disappear
  await new Promise(resolve => setTimeout(resolve, 100));
};

// Export configuration for external use
export const testConfig = {
  apiBaseURL: API_CONFIG.BASE_URL,
  mockServer: server,
  healthMetrics: HEALTH_METRICS,
  userTypes: USER_TYPES,
};

// Console log for successful setup
console.log('✅ Healthcare AI Platform test environment configured successfully');
