import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { healthService } from '../services/healthService';
import { useAuth } from '../hooks/useAuth';

// Initial state
const initialState = {
  // Health Records
  healthRecords: [],
  currentHealthRecord: null,
  
  // Vital Signs
  vitalSigns: {
    bloodPressure: { systolic: null, diastolic: null },
    heartRate: null,
    temperature: null,
    weight: null,
    height: null,
    oxygenSaturation: null,
    bloodSugar: null
  },
  
  // Daily Health Data
  dailyHealthData: [],
  healthTrends: {},
  
  // AI Doctor Consultation
  consultationHistory: [],
  currentConsultation: null,
  aiRecommendations: [],
  
  // Symptoms and Analysis
  symptoms: [],
  currentSymptoms: [],
  riskAssessment: null,
  
  // Medications
  medications: [],
  medicationReminders: [],
  
  // Appointments
  appointments: [],
  availableSlots: [],
  
  // Health Insights
  healthInsights: {
    riskFactors: [],
    recommendations: [],
    trends: {},
    alerts: []
  },
  
  // UI States
  loading: {
    healthRecords: false,
    consultation: false,
    analysis: false,
    appointments: false
  },
  
  errors: {},
  lastUpdated: null
};

// Action types
const HEALTH_ACTION_TYPES = {
  // Loading states
  SET_LOADING: 'SET_LOADING',
  CLEAR_LOADING: 'CLEAR_LOADING',
  
  // Health Records
  FETCH_HEALTH_RECORDS_SUCCESS: 'FETCH_HEALTH_RECORDS_SUCCESS',
  ADD_HEALTH_RECORD_SUCCESS: 'ADD_HEALTH_RECORD_SUCCESS',
  UPDATE_HEALTH_RECORD_SUCCESS: 'UPDATE_HEALTH_RECORD_SUCCESS',
  DELETE_HEALTH_RECORD_SUCCESS: 'DELETE_HEALTH_RECORD_SUCCESS',
  SET_CURRENT_HEALTH_RECORD: 'SET_CURRENT_HEALTH_RECORD',
  
  // Vital Signs
  UPDATE_VITAL_SIGNS: 'UPDATE_VITAL_SIGNS',
  ADD_DAILY_HEALTH_DATA: 'ADD_DAILY_HEALTH_DATA',
  FETCH_HEALTH_TRENDS_SUCCESS: 'FETCH_HEALTH_TRENDS_SUCCESS',
  
  // AI Consultation
  START_CONSULTATION: 'START_CONSULTATION',
  END_CONSULTATION: 'END_CONSULTATION',
  ADD_CONSULTATION_MESSAGE: 'ADD_CONSULTATION_MESSAGE',
  FETCH_CONSULTATION_HISTORY_SUCCESS: 'FETCH_CONSULTATION_HISTORY_SUCCESS',
  SET_AI_RECOMMENDATIONS: 'SET_AI_RECOMMENDATIONS',
  
  // Symptoms and Analysis
  ADD_SYMPTOM: 'ADD_SYMPTOM',
  REMOVE_SYMPTOM: 'REMOVE_SYMPTOM',
  CLEAR_SYMPTOMS: 'CLEAR_SYMPTOMS',
  SET_RISK_ASSESSMENT: 'SET_RISK_ASSESSMENT',
  
  // Medications
  FETCH_MEDICATIONS_SUCCESS: 'FETCH_MEDICATIONS_SUCCESS',
  ADD_MEDICATION_SUCCESS: 'ADD_MEDICATION_SUCCESS',
  UPDATE_MEDICATION_SUCCESS: 'UPDATE_MEDICATION_SUCCESS',
  DELETE_MEDICATION_SUCCESS: 'DELETE_MEDICATION_SUCCESS',
  SET_MEDICATION_REMINDERS: 'SET_MEDICATION_REMINDERS',
  
  // Appointments
  FETCH_APPOINTMENTS_SUCCESS: 'FETCH_APPOINTMENTS_SUCCESS',
  BOOK_APPOINTMENT_SUCCESS: 'BOOK_APPOINTMENT_SUCCESS',
  CANCEL_APPOINTMENT_SUCCESS: 'CANCEL_APPOINTMENT_SUCCESS',
  FETCH_AVAILABLE_SLOTS_SUCCESS: 'FETCH_AVAILABLE_SLOTS_SUCCESS',
  
  // Health Insights
  SET_HEALTH_INSIGHTS: 'SET_HEALTH_INSIGHTS',
  ADD_HEALTH_ALERT: 'ADD_HEALTH_ALERT',
  CLEAR_HEALTH_ALERT: 'CLEAR_HEALTH_ALERT',
  
  // Error handling
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  CLEAR_ALL_ERRORS: 'CLEAR_ALL_ERRORS'
};

// Reducer function
const healthReducer = (state, action) => {
  switch (action.type) {
    case HEALTH_ACTION_TYPES.SET_LOADING:
      return {
        ...state,
        loading: {
          ...state.loading,
          [action.payload.key]: action.payload.value
        }
      };

    case HEALTH_ACTION_TYPES.CLEAR_LOADING:
      return {
        ...state,
        loading: {
          ...state.loading,
          [action.payload]: false
        }
      };

    case HEALTH_ACTION_TYPES.FETCH_HEALTH_RECORDS_SUCCESS:
      return {
        ...state,
        healthRecords: action.payload,
        lastUpdated: new Date().toISOString()
      };

    case HEALTH_ACTION_TYPES.ADD_HEALTH_RECORD_SUCCESS:
      return {
        ...state,
        healthRecords: [...state.healthRecords, action.payload],
        currentHealthRecord: action.payload
      };

    case HEALTH_ACTION_TYPES.UPDATE_HEALTH_RECORD_SUCCESS:
      return {
        ...state,
        healthRecords: state.healthRecords.map(record =>
          record.id === action.payload.id ? action.payload : record
        ),
        currentHealthRecord: action.payload
      };

    case HEALTH_ACTION_TYPES.DELETE_HEALTH_RECORD_SUCCESS:
      return {
        ...state,
        healthRecords: state.healthRecords.filter(record => record.id !== action.payload),
        currentHealthRecord: state.currentHealthRecord?.id === action.payload ? null : state.currentHealthRecord
      };

    case HEALTH_ACTION_TYPES.SET_CURRENT_HEALTH_RECORD:
      return {
        ...state,
        currentHealthRecord: action.payload
      };

    case HEALTH_ACTION_TYPES.UPDATE_VITAL_SIGNS:
      return {
        ...state,
        vitalSigns: {
          ...state.vitalSigns,
          ...action.payload
        }
      };

    case HEALTH_ACTION_TYPES.ADD_DAILY_HEALTH_DATA:
      const newDailyData = [...state.dailyHealthData, action.payload];
      return {
        ...state,
        dailyHealthData: newDailyData.sort((a, b) => new Date(b.date) - new Date(a.date))
      };

    case HEALTH_ACTION_TYPES.FETCH_HEALTH_TRENDS_SUCCESS:
      return {
        ...state,
        healthTrends: action.payload
      };

    case HEALTH_ACTION_TYPES.START_CONSULTATION:
      return {
        ...state,
        currentConsultation: {
          id: action.payload.id,
          startTime: new Date().toISOString(),
          messages: [],
          symptoms: action.payload.symptoms || [],
          status: 'active'
        }
      };

    case HEALTH_ACTION_TYPES.END_CONSULTATION:
      const endedConsultation = {
        ...state.currentConsultation,
        endTime: new Date().toISOString(),
        status: 'completed',
        summary: action.payload.summary
      };
      
      return {
        ...state,
        currentConsultation: null,
        consultationHistory: [endedConsultation, ...state.consultationHistory]
      };

    case HEALTH_ACTION_TYPES.ADD_CONSULTATION_MESSAGE:
      return {
        ...state,
        currentConsultation: {
          ...state.currentConsultation,
          messages: [...(state.currentConsultation?.messages || []), action.payload]
        }
      };

    case HEALTH_ACTION_TYPES.FETCH_CONSULTATION_HISTORY_SUCCESS:
      return {
        ...state,
        consultationHistory: action.payload
      };

    case HEALTH_ACTION_TYPES.SET_AI_RECOMMENDATIONS:
      return {
        ...state,
        aiRecommendations: action.payload
      };

    case HEALTH_ACTION_TYPES.ADD_SYMPTOM:
      const existingSymptom = state.currentSymptoms.find(s => s.name === action.payload.name);
      if (existingSymptom) return state;
      
      return {
        ...state,
        currentSymptoms: [...state.currentSymptoms, action.payload]
      };

    case HEALTH_ACTION_TYPES.REMOVE_SYMPTOM:
      return {
        ...state,
        currentSymptoms: state.currentSymptoms.filter(symptom => symptom.id !== action.payload)
      };

    case HEALTH_ACTION_TYPES.CLEAR_SYMPTOMS:
      return {
        ...state,
        currentSymptoms: []
      };

    case HEALTH_ACTION_TYPES.SET_RISK_ASSESSMENT:
      return {
        ...state,
        riskAssessment: action.payload
      };

    case HEALTH_ACTION_TYPES.FETCH_MEDICATIONS_SUCCESS:
      return {
        ...state,
        medications: action.payload
      };

    case HEALTH_ACTION_TYPES.ADD_MEDICATION_SUCCESS:
      return {
        ...state,
        medications: [...state.medications, action.payload]
      };

    case HEALTH_ACTION_TYPES.UPDATE_MEDICATION_SUCCESS:
      return {
        ...state,
        medications: state.medications.map(med =>
          med.id === action.payload.id ? action.payload : med
        )
      };

    case HEALTH_ACTION_TYPES.DELETE_MEDICATION_SUCCESS:
      return {
        ...state,
        medications: state.medications.filter(med => med.id !== action.payload)
      };

    case HEALTH_ACTION_TYPES.SET_MEDICATION_REMINDERS:
      return {
        ...state,
        medicationReminders: action.payload
      };

    case HEALTH_ACTION_TYPES.FETCH_APPOINTMENTS_SUCCESS:
      return {
        ...state,
        appointments: action.payload
      };

    case HEALTH_ACTION_TYPES.BOOK_APPOINTMENT_SUCCESS:
      return {
        ...state,
        appointments: [...state.appointments, action.payload]
      };

    case HEALTH_ACTION_TYPES.CANCEL_APPOINTMENT_SUCCESS:
      return {
        ...state,
        appointments: state.appointments.map(apt =>
          apt.id === action.payload ? { ...apt, status: 'cancelled' } : apt
        )
      };

    case HEALTH_ACTION_TYPES.FETCH_AVAILABLE_SLOTS_SUCCESS:
      return {
        ...state,
        availableSlots: action.payload
      };

    case HEALTH_ACTION_TYPES.SET_HEALTH_INSIGHTS:
      return {
        ...state,
        healthInsights: {
          ...state.healthInsights,
          ...action.payload
        }
      };

    case HEALTH_ACTION_TYPES.ADD_HEALTH_ALERT:
      return {
        ...state,
        healthInsights: {
          ...state.healthInsights,
          alerts: [...state.healthInsights.alerts, action.payload]
        }
      };

    case HEALTH_ACTION_TYPES.CLEAR_HEALTH_ALERT:
      return {
        ...state,
        healthInsights: {
          ...state.healthInsights,
          alerts: state.healthInsights.alerts.filter(alert => alert.id !== action.payload)
        }
      };

    case HEALTH_ACTION_TYPES.SET_ERROR:
      return {
        ...state,
        errors: {
          ...state.errors,
          [action.payload.key]: action.payload.message
        }
      };

    case HEALTH_ACTION_TYPES.CLEAR_ERROR:
      const { [action.payload]: removed, ...remainingErrors } = state.errors;
      return {
        ...state,
        errors: remainingErrors
      };

    case HEALTH_ACTION_TYPES.CLEAR_ALL_ERRORS:
      return {
        ...state,
        errors: {}
      };

    default:
      return state;
  }
};

// Create context
const HealthContext = createContext();

// Health Context Provider
export const HealthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(healthReducer, initialState);
  const { user } = useAuth();

  // Helper function for handling async operations
  const handleAsyncOperation = async (operation, loadingKey, errorKey) => {
    try {
      dispatch({ type: HEALTH_ACTION_TYPES.SET_LOADING, payload: { key: loadingKey, value: true } });
      dispatch({ type: HEALTH_ACTION_TYPES.CLEAR_ERROR, payload: errorKey });
      
      const result = await operation();
      return result;
    } catch (error) {
      dispatch({
        type: HEALTH_ACTION_TYPES.SET_ERROR,
        payload: { key: errorKey, message: error.message }
      });
      throw error;
    } finally {
      dispatch({ type: HEALTH_ACTION_TYPES.CLEAR_LOADING, payload: loadingKey });
    }
  };

  // Health Records Actions
  const fetchHealthRecords = async () => {
    return handleAsyncOperation(
      () => healthService.getHealthRecords(),
      'healthRecords',
      'fetchHealthRecords'
    ).then(records => {
      dispatch({ type: HEALTH_ACTION_TYPES.FETCH_HEALTH_RECORDS_SUCCESS, payload: records });
      return records;
    });
  };

  const addHealthRecord = async (recordData) => {
    return handleAsyncOperation(
      () => healthService.addHealthRecord(recordData),
      'healthRecords',
      'addHealthRecord'
    ).then(record => {
      dispatch({ type: HEALTH_ACTION_TYPES.ADD_HEALTH_RECORD_SUCCESS, payload: record });
      return record;
    });
  };

  const updateHealthRecord = async (recordId, updateData) => {
    return handleAsyncOperation(
      () => healthService.updateHealthRecord(recordId, updateData),
      'healthRecords',
      'updateHealthRecord'
    ).then(record => {
      dispatch({ type: HEALTH_ACTION_TYPES.UPDATE_HEALTH_RECORD_SUCCESS, payload: record });
      return record;
    });
  };

  const deleteHealthRecord = async (recordId) => {
    return handleAsyncOperation(
      () => healthService.deleteHealthRecord(recordId),
      'healthRecords',
      'deleteHealthRecord'
    ).then(() => {
      dispatch({ type: HEALTH_ACTION_TYPES.DELETE_HEALTH_RECORD_SUCCESS, payload: recordId });
    });
  };

  // Vital Signs Actions
  const updateVitalSigns = (vitalSigns) => {
    dispatch({ type: HEALTH_ACTION_TYPES.UPDATE_VITAL_SIGNS, payload: vitalSigns });
  };

  const addDailyHealthData = async (healthData) => {
    return handleAsyncOperation(
      () => healthService.addDailyHealthData(healthData),
      'analysis',
      'addDailyHealthData'
    ).then(data => {
      dispatch({ type: HEALTH_ACTION_TYPES.ADD_DAILY_HEALTH_DATA, payload: data });
      
      // Trigger health analysis after adding data
      analyzeHealthData();
      
      return data;
    });
  };

  const fetchHealthTrends = async (timeframe = '30d') => {
    return handleAsyncOperation(
      () => healthService.getHealthTrends(timeframe),
      'analysis',
      'fetchHealthTrends'
    ).then(trends => {
      dispatch({ type: HEALTH_ACTION_TYPES.FETCH_HEALTH_TRENDS_SUCCESS, payload: trends });
      return trends;
    });
  };

  // AI Consultation Actions
  const startConsultation = async (symptoms = []) => {
    const consultationId = `consultation_${Date.now()}`;
    dispatch({
      type: HEALTH_ACTION_TYPES.START_CONSULTATION,
      payload: { id: consultationId, symptoms }
    });
    return consultationId;
  };

  const sendConsultationMessage = async (message, isUser = true) => {
    const messageData = {
      id: `msg_${Date.now()}`,
      content: message,
      sender: isUser ? 'user' : 'ai',
      timestamp: new Date().toISOString()
    };

    dispatch({ type: HEALTH_ACTION_TYPES.ADD_CONSULTATION_MESSAGE, payload: messageData });

    if (isUser) {
      // Get AI response
      try {
        const aiResponse = await healthService.getAIConsultationResponse({
          message,
          symptoms: state.currentSymptoms,
          vitalSigns: state.vitalSigns,
          healthHistory: state.healthRecords
        });

        const aiMessageData = {
          id: `msg_${Date.now() + 1}`,
          content: aiResponse.message,
          sender: 'ai',
          timestamp: new Date().toISOString(),
          recommendations: aiResponse.recommendations,
          riskAssessment: aiResponse.riskAssessment
        };

        dispatch({ type: HEALTH_ACTION_TYPES.ADD_CONSULTATION_MESSAGE, payload: aiMessageData });

        if (aiResponse.recommendations) {
          dispatch({ type: HEALTH_ACTION_TYPES.SET_AI_RECOMMENDATIONS, payload: aiResponse.recommendations });
        }

        if (aiResponse.riskAssessment) {
          dispatch({ type: HEALTH_ACTION_TYPES.SET_RISK_ASSESSMENT, payload: aiResponse.riskAssessment });
        }

        return aiResponse;
      } catch (error) {
        console.error('Failed to get AI response:', error);
      }
    }

    return messageData;
  };

  const endConsultation = async (summary = '') => {
    if (!state.currentConsultation) return;

    try {
      await healthService.saveConsultation(state.currentConsultation);
      dispatch({ type: HEALTH_ACTION_TYPES.END_CONSULTATION, payload: { summary } });
    } catch (error) {
      console.error('Failed to save consultation:', error);
    }
  };

  const fetchConsultationHistory = async () => {
    return handleAsyncOperation(
      () => healthService.getConsultationHistory(),
      'consultation',
      'fetchConsultationHistory'
    ).then(history => {
      dispatch({ type: HEALTH_ACTION_TYPES.FETCH_CONSULTATION_HISTORY_SUCCESS, payload: history });
      return history;
    });
  };

  // Symptoms Actions
  const addSymptom = (symptom) => {
    const symptomData = {
      id: `symptom_${Date.now()}`,
      ...symptom,
      addedAt: new Date().toISOString()
    };
    dispatch({ type: HEALTH_ACTION_TYPES.ADD_SYMPTOM, payload: symptomData });
  };

  const removeSymptom = (symptomId) => {
    dispatch({ type: HEALTH_ACTION_TYPES.REMOVE_SYMPTOM, payload: symptomId });
  };

  const clearSymptoms = () => {
    dispatch({ type: HEALTH_ACTION_TYPES.CLEAR_SYMPTOMS });
  };

  // Health Analysis
  const analyzeHealthData = async () => {
    return handleAsyncOperation(
      () => healthService.analyzeHealthData({
        vitalSigns: state.vitalSigns,
        dailyData: state.dailyHealthData,
        symptoms: state.currentSymptoms,
        medications: state.medications
      }),
      'analysis',
      'analyzeHealthData'
    ).then(analysis => {
      dispatch({ type: HEALTH_ACTION_TYPES.SET_HEALTH_INSIGHTS, payload: analysis });
      
      if (analysis.riskAssessment) {
        dispatch({ type: HEALTH_ACTION_TYPES.SET_RISK_ASSESSMENT, payload: analysis.riskAssessment });
      }

      // Add alerts for high-risk conditions
      if (analysis.alerts && analysis.alerts.length > 0) {
        analysis.alerts.forEach(alert => {
          dispatch({ type: HEALTH_ACTION_TYPES.ADD_HEALTH_ALERT, payload: alert });
        });
      }

      return analysis;
    });
  };

  // Medications Actions
  const fetchMedications = async () => {
    return handleAsyncOperation(
      () => healthService.getMedications(),
      'healthRecords',
      'fetchMedications'
    ).then(medications => {
      dispatch({ type: HEALTH_ACTION_TYPES.FETCH_MEDICATIONS_SUCCESS, payload: medications });
      return medications;
    });
  };

  const addMedication = async (medicationData) => {
    return handleAsyncOperation(
      () => healthService.addMedication(medicationData),
      'healthRecords',
      'addMedication'
    ).then(medication => {
      dispatch({ type: HEALTH_ACTION_TYPES.ADD_MEDICATION_SUCCESS, payload: medication });
      return medication;
    });
  };

  // Appointments Actions
  const fetchAppointments = async () => {
    return handleAsyncOperation(
      () => healthService.getAppointments(),
      'appointments',
      'fetchAppointments'
    ).then(appointments => {
      dispatch({ type: HEALTH_ACTION_TYPES.FETCH_APPOINTMENTS_SUCCESS, payload: appointments });
      return appointments;
    });
  };

  const bookAppointment = async (appointmentData) => {
    return handleAsyncOperation(
      () => healthService.bookAppointment(appointmentData),
      'appointments',
      'bookAppointment'
    ).then(appointment => {
      dispatch({ type: HEALTH_ACTION_TYPES.BOOK_APPOINTMENT_SUCCESS, payload: appointment });
      return appointment;
    });
  };

  const cancelAppointment = async (appointmentId) => {
    return handleAsyncOperation(
      () => healthService.cancelAppointment(appointmentId),
      'appointments',
      'cancelAppointment'
    ).then(() => {
      dispatch({ type: HEALTH_ACTION_TYPES.CANCEL_APPOINTMENT_SUCCESS, payload: appointmentId });
    });
  };

  const fetchAvailableSlots = async (hospitalId, doctorId, date) => {
    return handleAsyncOperation(
      () => healthService.getAvailableSlots(hospitalId, doctorId, date),
      'appointments',
      'fetchAvailableSlots'
    ).then(slots => {
      dispatch({ type: HEALTH_ACTION_TYPES.FETCH_AVAILABLE_SLOTS_SUCCESS, payload: slots });
      return slots;
    });
  };

  // Error handling
  const clearError = (errorKey) => {
    dispatch({ type: HEALTH_ACTION_TYPES.CLEAR_ERROR, payload: errorKey });
  };

  const clearAllErrors = () => {
    dispatch({ type: HEALTH_ACTION_TYPES.CLEAR_ALL_ERRORS });
  };

  // Initialize health data on user login
  useEffect(() => {
    if (user) {
      fetchHealthRecords();
      fetchMedications();
      fetchAppointments();
      fetchConsultationHistory();
      fetchHealthTrends();
    }
  }, [user]);

  // Auto-analyze health data when vital signs change
  useEffect(() => {
    if (state.vitalSigns && Object.values(state.vitalSigns).some(value => value !== null)) {
      const debounceTimeout = setTimeout(() => {
        analyzeHealthData();
      }, 2000);

      return () => clearTimeout(debounceTimeout);
    }
  }, [state.vitalSigns]);

  // Context value
  const contextValue = {
    // State
    ...state,
    
    // Health Records
    fetchHealthRecords,
    addHealthRecord,
    updateHealthRecord,
    deleteHealthRecord,
    setCurrentHealthRecord: (record) => 
      dispatch({ type: HEALTH_ACTION_TYPES.SET_CURRENT_HEALTH_RECORD, payload: record }),
    
    // Vital Signs & Daily Data
    updateVitalSigns,
    addDailyHealthData,
    fetchHealthTrends,
    
    // AI Consultation
    startConsultation,
    sendConsultationMessage,
    endConsultation,
    fetchConsultationHistory,
    
    // Symptoms
    addSymptom,
    removeSymptom,
    clearSymptoms,
    
    // Health Analysis
    analyzeHealthData,
    
    // Medications
    fetchMedications,
    addMedication,
    
    // Appointments
    fetchAppointments,
    bookAppointment,
    cancelAppointment,
    fetchAvailableSlots,
    
    // Error handling
    clearError,
    clearAllErrors
  };

  return (
    <HealthContext.Provider value={contextValue}>
      {children}
    </HealthContext.Provider>
  );
};

// Custom hook to use health context
export const useHealth = () => {
  const context = useContext(HealthContext);
  if (!context) {
    throw new Error('useHealth must be used within a HealthProvider');
  }
  return context;
};

export default HealthContext;
