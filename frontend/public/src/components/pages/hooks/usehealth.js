import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './useAuth';
import { useApi } from './useAPI';

// Health data types and constants
const VITAL_SIGNS_TYPES = {
  BLOOD_PRESSURE: 'blood_pressure',
  HEART_RATE: 'heart_rate',
  TEMPERATURE: 'temperature',
  WEIGHT: 'weight',
  HEIGHT: 'height',
  OXYGEN_SATURATION: 'oxygen_saturation',
  BLOOD_SUGAR: 'blood_sugar',
  RESPIRATORY_RATE: 'respiratory_rate',
  BMI: 'bmi'
};

const HEALTH_METRICS = {
  EXCELLENT: { min: 90, max: 100, color: '#10b981', label: 'Excellent' },
  GOOD: { min: 70, max: 89, color: '#84cc16', label: 'Good' },
  FAIR: { min: 50, max: 69, color: '#eab308', label: 'Fair' },
  POOR: { min: 30, max: 49, color: '#f97316', label: 'Poor' },
  CRITICAL: { min: 0, max: 29, color: '#ef4444', label: 'Critical' }
};

const SYMPTOM_CATEGORIES = {
  GENERAL: 'general',
  CARDIOVASCULAR: 'cardiovascular',
  RESPIRATORY: 'respiratory',
  NEUROLOGICAL: 'neurological',
  GASTROINTESTINAL: 'gastrointestinal',
  MUSCULOSKELETAL: 'musculoskeletal',
  DERMATOLOGICAL: 'dermatological',
  PSYCHOLOGICAL: 'psychological'
};

const RISK_LEVELS = {
  LOW: { level: 'low', color: '#10b981', priority: 1 },
  MODERATE: { level: 'moderate', color: '#eab308', priority: 2 },
  HIGH: { level: 'high', color: '#f97316', priority: 3 },
  CRITICAL: { level: 'critical', color: '#ef4444', priority: 4 }
};

const CONSULTATION_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  PAUSED: 'paused'
};

const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show'
};

const MEDICATION_STATUS = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  DISCONTINUED: 'discontinued',
  COMPLETED: 'completed'
};

// Normal ranges for vital signs
const NORMAL_RANGES = {
  [VITAL_SIGNS_TYPES.BLOOD_PRESSURE]: {
    systolic: { min: 90, max: 120, unit: 'mmHg' },
    diastolic: { min: 60, max: 80, unit: 'mmHg' }
  },
  [VITAL_SIGNS_TYPES.HEART_RATE]: { min: 60, max: 100, unit: 'bpm' },
  [VITAL_SIGNS_TYPES.TEMPERATURE]: { min: 36.1, max: 37.2, unit: '°C' },
  [VITAL_SIGNS_TYPES.OXYGEN_SATURATION]: { min: 95, max: 100, unit: '%' },
  [VITAL_SIGNS_TYPES.BLOOD_SUGAR]: { min: 70, max: 140, unit: 'mg/dL' },
  [VITAL_SIGNS_TYPES.RESPIRATORY_RATE]: { min: 12, max: 20, unit: '/min' },
  [VITAL_SIGNS_TYPES.BMI]: { min: 18.5, max: 24.9, unit: 'kg/m²' }
};

// Custom hook for health management
export const useHealth = () => {
  const { user, isAuthenticated, hasPermission, PERMISSIONS } = useAuth();
  const api = useApi();

  // Health Records State
  const [healthRecords, setHealthRecords] = useState([]);
  const [currentHealthRecord, setCurrentHealthRecord] = useState(null);
  const [healthRecordsLoading, setHealthRecordsLoading] = useState(false);

  // Vital Signs State
  const [vitalSigns, setVitalSigns] = useState({
    [VITAL_SIGNS_TYPES.BLOOD_PRESSURE]: { systolic: null, diastolic: null },
    [VITAL_SIGNS_TYPES.HEART_RATE]: null,
    [VITAL_SIGNS_TYPES.TEMPERATURE]: null,
    [VITAL_SIGNS_TYPES.WEIGHT]: null,
    [VITAL_SIGNS_TYPES.HEIGHT]: null,
    [VITAL_SIGNS_TYPES.OXYGEN_SATURATION]: null,
    [VITAL_SIGNS_TYPES.BLOOD_SUGAR]: null,
    [VITAL_SIGNS_TYPES.RESPIRATORY_RATE]: null,
    [VITAL_SIGNS_TYPES.BMI]: null
  });

  // Daily Health Data State
  const [dailyHealthData, setDailyHealthData] = useState([]);
  const [healthTrends, setHealthTrends] = useState({});
  const [healthAnalytics, setHealthAnalytics] = useState(null);

  // AI Consultation State
  const [consultationHistory, setConsultationHistory] = useState([]);
  const [currentConsultation, setCurrentConsultation] = useState(null);
  const [consultationLoading, setConsultationLoading] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState([]);

  // Symptoms State
  const [symptoms, setSymptoms] = useState([]);
  const [currentSymptoms, setCurrentSymptoms] = useState([]);
  const [symptomAnalysis, setSymptomAnalysis] = useState(null);

  // Risk Assessment State
  const [riskAssessment, setRiskAssessment] = useState(null);
  const [healthAlerts, setHealthAlerts] = useState([]);
  const [healthScore, setHealthScore] = useState(null);

  // Medications State
  const [medications, setMedications] = useState([]);
  const [medicationReminders, setMedicationReminders] = useState([]);
  const [medicationAdherence, setMedicationAdherence] = useState({});

  // Appointments State
  const [appointments, setAppointments] = useState([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [appointmentLoading, setAppointmentLoading] = useState(false);

  // Health Insights State
  const [healthInsights, setHealthInsights] = useState({
    recommendations: [],
    trends: {},
    predictions: [],
    riskFactors: []
  });

  // Loading states
  const [loading, setLoading] = useState({
    healthRecords: false,
    vitalSigns: false,
    consultation: false,
    analysis: false,
    appointments: false,
    medications: false
  });

  // Error state
  const [errors, setErrors] = useState({});

  // Refs for cleanup
  const analysisTimeoutRef = useRef(null);
  const consultationIntervalRef = useRef(null);

  // Initialize health data
  useEffect(() => {
    if (isAuthenticated && user) {
      initializeHealthData();
    }
  }, [isAuthenticated, user]);

  // Auto-analyze health data when vital signs change
  useEffect(() => {
    if (Object.values(vitalSigns).some(value => value !== null && value !== undefined)) {
      if (analysisTimeoutRef.current) {
        clearTimeout(analysisTimeoutRef.current);
      }
      
      analysisTimeoutRef.current = setTimeout(() => {
        analyzeHealthData();
      }, 2000);
    }

    return () => {
      if (analysisTimeoutRef.current) {
        clearTimeout(analysisTimeoutRef.current);
      }
    };
  }, [vitalSigns]);

  // Initialize health data
  const initializeHealthData = async () => {
    try {
      await Promise.all([
        fetchHealthRecords(),
        fetchMedications(),
        fetchAppointments(),
        fetchConsultationHistory(),
        fetchHealthTrends()
      ]);
    } catch (error) {
      console.error('Failed to initialize health data:', error);
    }
  };

  // Helper function for setting loading state
  const setLoadingState = (key, value) => {
    setLoading(prev => ({ ...prev, [key]: value }));
  };

  // Helper function for setting errors
  const setError = (key, error) => {
    setErrors(prev => ({ ...prev, [key]: error.message || error }));
  };

  // Helper function for clearing errors
  const clearError = (key) => {
    setErrors(prev => {
      const { [key]: removed, ...rest } = prev;
      return rest;
    });
  };

  // ===============================
  // HEALTH RECORDS MANAGEMENT
  // ===============================

  const fetchHealthRecords = async () => {
    if (!hasPermission(PERMISSIONS.VIEW_OWN_HEALTH_DATA)) return;

    setLoadingState('healthRecords', true);
    clearError('healthRecords');

    try {
      const records = await api.get('health/records');
      setHealthRecords(records);
      return records;
    } catch (error) {
      setError('healthRecords', error);
      throw error;
    } finally {
      setLoadingState('healthRecords', false);
    }
  };

  const addHealthRecord = async (recordData) => {
    if (!hasPermission(PERMISSIONS.VIEW_OWN_HEALTH_DATA)) {
      throw new Error('Permission denied');
    }

    setLoadingState('healthRecords', true);
    clearError('healthRecords');

    try {
      const newRecord = await api.post('health/records', recordData);
      setHealthRecords(prev => [newRecord, ...prev]);
      setCurrentHealthRecord(newRecord);
      
      // Trigger health analysis after adding record
      setTimeout(() => analyzeHealthData(), 1000);
      
      return newRecord;
    } catch (error) {
      setError('healthRecords', error);
      throw error;
    } finally {
      setLoadingState('healthRecords', false);
    }
  };

  const updateHealthRecord = async (recordId, updateData) => {
    if (!hasPermission(PERMISSIONS.VIEW_OWN_HEALTH_DATA)) {
      throw new Error('Permission denied');
    }

    setLoadingState('healthRecords', true);
    clearError('healthRecords');

    try {
      const updatedRecord = await api.put(`health/records/${recordId}`, updateData);
      setHealthRecords(prev => 
        prev.map(record => record.id === recordId ? updatedRecord : record)
      );
      
      if (currentHealthRecord?.id === recordId) {
        setCurrentHealthRecord(updatedRecord);
      }
      
      return updatedRecord;
    } catch (error) {
      setError('healthRecords', error);
      throw error;
    } finally {
      setLoadingState('healthRecords', false);
    }
  };

  const deleteHealthRecord = async (recordId) => {
    if (!hasPermission(PERMISSIONS.VIEW_OWN_HEALTH_DATA)) {
      throw new Error('Permission denied');
    }

    setLoadingState('healthRecords', true);
    clearError('healthRecords');

    try {
      await api.delete(`health/records/${recordId}`);
      setHealthRecords(prev => prev.filter(record => record.id !== recordId));
      
      if (currentHealthRecord?.id === recordId) {
        setCurrentHealthRecord(null);
      }
    } catch (error) {
      setError('healthRecords', error);
      throw error;
    } finally {
      setLoadingState('healthRecords', false);
    }
  };

  // ===============================
  // VITAL SIGNS MANAGEMENT
  // ===============================

  const updateVitalSign = (type, value) => {
    setVitalSigns(prev => ({
      ...prev,
      [type]: value
    }));

    // Calculate BMI if height and weight are available
    if ((type === VITAL_SIGNS_TYPES.HEIGHT || type === VITAL_SIGNS_TYPES.WEIGHT)) {
      const height = type === VITAL_SIGNS_TYPES.HEIGHT ? value : prev[VITAL_SIGNS_TYPES.HEIGHT];
      const weight = type === VITAL_SIGNS_TYPES.WEIGHT ? value : prev[VITAL_SIGNS_TYPES.WEIGHT];
      
      if (height && weight) {
        const heightInMeters = height / 100;
        const bmi = weight / (heightInMeters * heightInMeters);
        setVitalSigns(current => ({
          ...current,
          [VITAL_SIGNS_TYPES.BMI]: Math.round(bmi * 10) / 10
        }));
      }
    }
  };

  const updateBloodPressure = (systolic, diastolic) => {
    setVitalSigns(prev => ({
      ...prev,
      [VITAL_SIGNS_TYPES.BLOOD_PRESSURE]: { systolic, diastolic }
    }));
  };

  const addDailyHealthData = async (healthData) => {
    setLoadingState('vitalSigns', true);
    clearError('vitalSigns');

    try {
      const dataWithTimestamp = {
        ...healthData,
        timestamp: new Date().toISOString(),
        userId: user.id
      };

      const savedData = await api.post('health/daily-data', dataWithTimestamp);
      
      setDailyHealthData(prev => [savedData, ...prev.slice(0, 29)]); // Keep last 30 entries
      
      // Update current vital signs
      Object.keys(healthData).forEach(key => {
        if (vitalSigns.hasOwnProperty(key)) {
          updateVitalSign(key, healthData[key]);
        }
      });

      return savedData;
    } catch (error) {
      setError('vitalSigns', error);
      throw error;
    } finally {
      setLoadingState('vitalSigns', false);
    }
  };

  const getVitalSignStatus = (type, value) => {
    const normalRange = NORMAL_RANGES[type];
    if (!normalRange || value === null || value === undefined) return null;

    if (type === VITAL_SIGNS_TYPES.BLOOD_PRESSURE) {
      const { systolic, diastolic } = value;
      const systolicNormal = systolic >= normalRange.systolic.min && systolic <= normalRange.systolic.max;
      const diastolicNormal = diastolic >= normalRange.diastolic.min && diastolic <= normalRange.diastolic.max;
      
      if (systolicNormal && diastolicNormal) return 'normal';
      if (systolic > normalRange.systolic.max || diastolic > normalRange.diastolic.max) return 'high';
      return 'low';
    }

    if (value >= normalRange.min && value <= normalRange.max) return 'normal';
    if (value > normalRange.max) return 'high';
    return 'low';
  };

  // ===============================
  // HEALTH TRENDS & ANALYTICS
  // ===============================

  const fetchHealthTrends = async (timeframe = '30d') => {
    setLoadingState('analysis', true);
    clearError('healthTrends');

    try {
      const trends = await api.get('health/trends', { params: { timeframe } });
      setHealthTrends(trends);
      return trends;
    } catch (error) {
      setError('healthTrends', error);
      throw error;
    } finally {
      setLoadingState('analysis', false);
    }
  };

  const analyzeHealthData = async () => {
    setLoadingState('analysis', true);
    clearError('analysis');

    try {
      const analysisData = {
        vitalSigns,
        symptoms: currentSymptoms,
        medications: medications.filter(med => med.status === MEDICATION_STATUS.ACTIVE),
        dailyData: dailyHealthData.slice(0, 7), // Last 7 days
        healthHistory: healthRecords.slice(0, 10) // Last 10 records
      };

      const analysis = await api.post('health/analyze', analysisData);
      
      setHealthAnalytics(analysis);
      setRiskAssessment(analysis.riskAssessment);
      setHealthScore(analysis.healthScore);
      setHealthInsights(analysis.insights);
      
      // Update alerts
      if (analysis.alerts && analysis.alerts.length > 0) {
        setHealthAlerts(prev => [
          ...analysis.alerts.filter(alert => 
            !prev.some(existing => existing.id === alert.id)
          ),
          ...prev
        ]);
      }

      return analysis;
    } catch (error) {
      setError('analysis', error);
      throw error;
    } finally {
      setLoadingState('analysis', false);
    }
  };

  // ===============================
  // AI CONSULTATION MANAGEMENT
  // ===============================

  const startConsultation = async (initialSymptoms = []) => {
    if (!hasPermission(PERMISSIONS.CHAT_WITH_AI)) {
      throw new Error('Permission denied');
    }

    setConsultationLoading(true);
    clearError('consultation');

    try {
      const consultationData = {
        userId: user.id,
        symptoms: initialSymptoms,
        vitalSigns,
        startTime: new Date().toISOString(),
        status: CONSULTATION_STATUS.ACTIVE
      };

      const consultation = await api.post('health/consultations', consultationData);
      
      setCurrentConsultation(consultation);
      setCurrentSymptoms(initialSymptoms);
      
      // Start consultation monitoring
      if (consultationIntervalRef.current) {
        clearInterval(consultationIntervalRef.current);
      }
      
      consultationIntervalRef.current = setInterval(() => {
        // Auto-save consultation every 30 seconds
        if (consultation.messages && consultation.messages.length > 0) {
          updateConsultation(consultation.id, { messages: consultation.messages });
        }
      }, 30000);

      return consultation;
    } catch (error) {
      setError('consultation', error);
      throw error;
    } finally {
      setConsultationLoading(false);
    }
  };

  const sendConsultationMessage = async (message, messageType = 'user') => {
    if (!currentConsultation) {
      throw new Error('No active consultation');
    }

    clearError('consultation');

    try {
      const messageData = {
        consultationId: currentConsultation.id,
        content: message,
        type: messageType,
        timestamp: new Date().toISOString()
      };

      if (messageType === 'user') {
        // Send user message and get AI response
        const response = await api.post('health/consultations/message', {
          ...messageData,
          context: {
            symptoms: currentSymptoms,
            vitalSigns,
            healthHistory: healthRecords.slice(0, 5),
            medications: medications.filter(med => med.status === MEDICATION_STATUS.ACTIVE)
          }
        });

        const updatedConsultation = {
          ...currentConsultation,
          messages: [...(currentConsultation.messages || []), response.userMessage, response.aiMessage],
          lastActivity: new Date().toISOString()
        };

        setCurrentConsultation(updatedConsultation);

        // Update AI recommendations if provided
        if (response.recommendations) {
          setAiRecommendations(prev => [...response.recommendations, ...prev]);
        }

        // Update risk assessment if provided
        if (response.riskAssessment) {
          setRiskAssessment(response.riskAssessment);
        }

        return response;
      }
    } catch (error) {
      setError('consultation', error);
      throw error;
    }
  };

  const endConsultation = async (summary = '') => {
    if (!currentConsultation) return;

    setConsultationLoading(true);
    clearError('consultation');

    try {
      const endedConsultation = {
        ...currentConsultation,
        endTime: new Date().toISOString(),
        status: CONSULTATION_STATUS.COMPLETED,
        summary
      };

      await api.put(`health/consultations/${currentConsultation.id}`, endedConsultation);
      
      setConsultationHistory(prev => [endedConsultation, ...prev]);
      setCurrentConsultation(null);
      
      // Clear consultation monitoring
      if (consultationIntervalRef.current) {
        clearInterval(consultationIntervalRef.current);
        consultationIntervalRef.current = null;
      }

      return endedConsultation;
    } catch (error) {
      setError('consultation', error);
      throw error;
    } finally {
      setConsultationLoading(false);
    }
  };

  const fetchConsultationHistory = async () => {
    setLoadingState('consultation', true);
    clearError('consultationHistory');

    try {
      const history = await api.get('health/consultations');
      setConsultationHistory(history);
      return history;
    } catch (error) {
      setError('consultationHistory', error);
      throw error;
    } finally {
      setLoadingState('consultation', false);
    }
  };

  const updateConsultation = async (consultationId, updateData) => {
    try {
      const updatedConsultation = await api.put(`health/consultations/${consultationId}`, updateData);
      
      if (currentConsultation?.id === consultationId) {
        setCurrentConsultation(updatedConsultation);
      }
      
      setConsultationHistory(prev =>
        prev.map(consultation =>
          consultation.id === consultationId ? updatedConsultation : consultation
        )
      );

      return updatedConsultation;
    } catch (error) {
      setError('consultation', error);
      throw error;
    }
  };

  // ===============================
  // SYMPTOMS MANAGEMENT
  // ===============================

  const addSymptom = (symptom) => {
    const symptomWithId = {
      id: `symptom_${Date.now()}`,
      ...symptom,
      addedAt: new Date().toISOString()
    };

    setCurrentSymptoms(prev => {
      const existingIndex = prev.findIndex(s => s.name === symptom.name);
      if (existingIndex !== -1) {
        // Update existing symptom
        const updated = [...prev];
        updated[existingIndex] = { ...updated[existingIndex], ...symptomWithId };
        return updated;
      }
      return [...prev, symptomWithId];
    });

    // Trigger symptom analysis
    setTimeout(() => analyzeSymptoms([...currentSymptoms, symptomWithId]), 1000);
  };

  const removeSymptom = (symptomId) => {
    setCurrentSymptoms(prev => prev.filter(symptom => symptom.id !== symptomId));
  };

  const updateSymptom = (symptomId, updates) => {
    setCurrentSymptoms(prev =>
      prev.map(symptom =>
        symptom.id === symptomId ? { ...symptom, ...updates } : symptom
      )
    );
  };

  const clearSymptoms = () => {
    setCurrentSymptoms([]);
    setSymptomAnalysis(null);
  };

  const analyzeSymptoms = async (symptomsToAnalyze = currentSymptoms) => {
    if (symptomsToAnalyze.length === 0) return;

    try {
      const analysis = await api.post('health/symptoms/analyze', {
        symptoms: symptomsToAnalyze,
        vitalSigns,
        healthHistory: healthRecords.slice(0, 5)
      });

      setSymptomAnalysis(analysis);
      
      // Update risk assessment based on symptoms
      if (analysis.riskLevel) {
        setRiskAssessment(prev => ({
          ...prev,
          symptomRisk: analysis.riskLevel,
          lastUpdated: new Date().toISOString()
        }));
      }

      return analysis;
    } catch (error) {
      setError('symptoms', error);
      throw error;
    }
  };

  // ===============================
  // MEDICATIONS MANAGEMENT
  // ===============================

  const fetchMedications = async () => {
    setLoadingState('medications', true);
    clearError('medications');

    try {
      const meds = await api.get('health/medications');
      setMedications(meds);
      
      // Set up medication reminders
      const reminders = meds
        .filter(med => med.status === MEDICATION_STATUS.ACTIVE && med.reminderEnabled)
        .map(med => ({
          medicationId: med.id,
          medicationName: med.name,
          times: med.schedule || [],
          lastTaken: med.lastTaken
        }));
      
      setMedicationReminders(reminders);
      return meds;
    } catch (error) {
      setError('medications', error);
      throw error;
    } finally {
      setLoadingState('medications', false);
    }
  };

  const addMedication = async (medicationData) => {
    setLoadingState('medications', true);
    clearError('medications');

    try {
      const newMedication = await api.post('health/medications', {
        ...medicationData,
        userId: user.id,
        status: MEDICATION_STATUS.ACTIVE,
        addedAt: new Date().toISOString()
      });

      setMedications(prev => [newMedication, ...prev]);
      
      // Add reminder if enabled
      if (newMedication.reminderEnabled) {
        setMedicationReminders(prev => [...prev, {
          medicationId: newMedication.id,
          medicationName: newMedication.name,
          times: newMedication.schedule || [],
          lastTaken: null
        }]);
      }

      return newMedication;
    } catch (error) {
      setError('medications', error);
      throw error;
    } finally {
      setLoadingState('medications', false);
    }
  };

  const updateMedication = async (medicationId, updateData) => {
    try {
      const updatedMedication = await api.put(`health/medications/${medicationId}`, updateData);
      
      setMedications(prev =>
        prev.map(med => med.id === medicationId ? updatedMedication : med)
      );

      return updatedMedication;
    } catch (error) {
      setError('medications', error);
      throw error;
    }
  };

  const recordMedicationTaken = async (medicationId, takenAt = new Date().toISOString()) => {
    try {
      const result = await api.post(`health/medications/${medicationId}/taken`, {
        takenAt,
        userId: user.id
      });

      // Update medication last taken time
      setMedications(prev =>
        prev.map(med => 
          med.id === medicationId 
            ? { ...med, lastTaken: takenAt }
            : med
        )
      );

      // Update adherence tracking
      setMedicationAdherence(prev => ({
        ...prev,
        [medicationId]: {
          ...prev[medicationId],
          lastTaken: takenAt,
          totalTaken: (prev[medicationId]?.totalTaken || 0) + 1
        }
      }));

      return result;
    } catch (error) {
      setError('medications', error);
      throw error;
    }
  };

  // ===============================
  // APPOINTMENTS MANAGEMENT
  // ===============================

  const fetchAppointments = async () => {
    if (!hasPermission(PERMISSIONS.BOOK_APPOINTMENTS)) return;

    setLoadingState('appointments', true);
    clearError('appointments');

    try {
      const appointments = await api.get('health/appointments');
      setAppointments(appointments);
      
      // Filter upcoming appointments
      const now = new Date();
      const upcoming = appointments.filter(apt => 
        new Date(apt.scheduledTime) > now && 
        apt.status === APPOINTMENT_STATUS.CONFIRMED
      );
      setUpcomingAppointments(upcoming);

      return appointments;
    } catch (error) {
      setError('appointments', error);
      throw error;
    } finally {
      setLoadingState('appointments', false);
    }
  };

  const bookAppointment = async (appointmentData) => {
    if (!hasPermission(PERMISSIONS.BOOK_APPOINTMENTS)) {
      throw new Error('Permission denied');
    }

    setAppointmentLoading(true);
    clearError('appointments');

    try {
      const appointment = await api.post('health/appointments', {
        ...appointmentData,
        patientId: user.id,
        status: APPOINTMENT_STATUS.PENDING,
        bookedAt: new Date().toISOString()
      });

      setAppointments(prev => [appointment, ...prev]);
      
      if (appointment.status === APPOINTMENT_STATUS.CONFIRMED) {
        setUpcomingAppointments(prev => [appointment, ...prev]);
      }

      return appointment;
    } catch (error) {
      setError('appointments', error);
      throw error;
    } finally {
      setAppointmentLoading(false);
    }
  };

  const cancelAppointment = async (appointmentId, reason = '') => {
    setAppointmentLoading(true);
    clearError('appointments');

    try {
      const cancelledAppointment = await api.put(`health/appointments/${appointmentId}/cancel`, {
        reason,
        cancelledAt: new Date().toISOString()
      });

      setAppointments(prev =>
        prev.map(apt => 
          apt.id === appointmentId 
            ? { ...apt, status: APPOINTMENT_STATUS.CANCELLED, cancellationReason: reason }
            : apt
        )
      );

      setUpcomingAppointments(prev => 
        prev.filter(apt => apt.id !== appointmentId)
      );

      return cancelledAppointment;
    } catch (error) {
      setError('appointments', error);
      throw error;
    } finally {
      setAppointmentLoading(false);
    }
  };

  const fetchAvailableSlots = async (hospitalId, doctorId, date) => {
    setAppointmentLoading(true);
    clearError('appointments');

    try {
      const slots = await api.get('health/appointments/available-slots', {
        params: { hospitalId, doctorId, date }
      });

      setAvailableSlots(slots);
      return slots;
    } catch (error) {
      setError('appointments', error);
      throw error;
    } finally {
      setAppointmentLoading(false);
    }
  };

  // ===============================
  // HEALTH INSIGHTS & PREDICTIONS
  // ===============================

  const generateHealthReport = async (timeframe = '1m') => {
    setLoadingState('analysis', true);
    clearError('healthReport');

    try {
      const reportData = {
        timeframe,
        includeVitalSigns: true,
        includeSymptoms: true,
        includeMedications: true,
        includeAppointments: true,
        includePredictions: true
      };

      const report = await api.post('health/reports/generate', reportData);
      return report;
    } catch (error) {
      setError('healthReport', error);
      throw error;
    } finally {
      setLoadingState('analysis', false);
    }
  };

  const getHealthPredictions = async () => {
    try {
      const predictions = await api.post('health/predictions', {
        vitalSigns,
        healthHistory: healthRecords,
        lifestyle: user.lifestyle || {},
        genetics: user.genetics || {}
      });

      setHealthInsights(prev => ({
        ...prev,
        predictions: predictions.predictions || []
      }));

      return predictions;
    } catch (error) {
      setError('predictions', error);
      throw error;
    }
  };

  // ===============================
  // UTILITY FUNCTIONS
  // ===============================

  const calculateHealthScore = () => {
    if (!vitalSigns || !healthAnalytics) return null;

    const scores = [];
    
    // Vital signs score (40% weight)
    Object.entries(vitalSigns).forEach(([type, value]) => {
      if (value && type !== VITAL_SIGNS_TYPES.BMI) {
        const status = getVitalSignStatus(type, value);
        switch (status) {
          case 'normal': scores.push(100); break;
          case 'high':
          case 'low': scores.push(70); break;
          default: scores.push(50);
        }
      }
    });

    // Symptom score (20% weight)
    const symptomScore = currentSymptoms.length === 0 ? 100 : 
      Math.max(0, 100 - (currentSymptoms.length * 15));
    scores.push(symptomScore);

    // Medication adherence score (20% weight)
    const adherenceScores = Object.values(medicationAdherence);
    const avgAdherence = adherenceScores.length > 0 
      ? adherenceScores.reduce((sum, med) => sum + (med.adherenceRate || 0), 0) / adherenceScores.length
      : 100;
    scores.push(avgAdherence);

    // Overall health score
    const totalScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    return Math.round(totalScore);
  };

  const getHealthScoreCategory = (score) => {
    if (score >= 90) return HEALTH_METRICS.EXCELLENT;
    if (score >= 70) return HEALTH_METRICS.GOOD;
    if (score >= 50) return HEALTH_METRICS.FAIR;
    if (score >= 30) return HEALTH_METRICS.POOR;
    return HEALTH_METRICS.CRITICAL;
  };

  const dismissHealthAlert = (alertId) => {
    setHealthAlerts(prev => prev.filter(alert => alert.id !== alertId));
  };

  const clearAllErrors = () => {
    setErrors({});
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (analysisTimeoutRef.current) {
        clearTimeout(analysisTimeoutRef.current);
      }
      if (consultationIntervalRef.current) {
        clearInterval(consultationIntervalRef.current);
      }
    };
  }, []);

  // Return hook interface
  return {
    // State
    healthRecords,
    currentHealthRecord,
    vitalSigns,
    dailyHealthData,
    healthTrends,
    healthAnalytics,
    consultationHistory,
    currentConsultation,
    aiRecommendations,
    symptoms,
    currentSymptoms,
    symptomAnalysis,
    riskAssessment,
    healthAlerts,
    healthScore: healthScore || calculateHealthScore(),
    medications,
    medicationReminders,
    medicationAdherence,
    appointments,
    upcomingAppointments,
    availableSlots,
    healthInsights,
    loading,
    errors,
    consultationLoading,
    appointmentLoading,

    // Health Records
    fetchHealthRecords,
    addHealthRecord,
    updateHealthRecord,
    deleteHealthRecord,
    setCurrentHealthRecord,

    // Vital Signs
    updateVitalSign,
    updateBloodPressure,
    addDailyHealthData,
    getVitalSignStatus,

    // Health Analysis
    fetchHealthTrends,
    analyzeHealthData,
    generateHealthReport,
    getHealthPredictions,

    // AI Consultation
    startConsultation,
    sendConsultationMessage,
    endConsultation,
    fetchConsultationHistory,
    updateConsultation,

    // Symptoms
    addSymptom,
    removeSymptom,
    updateSymptom,
    clearSymptoms,
    analyzeSymptoms,

    // Medications
    fetchMedications,
    addMedication,
    updateMedication,
    recordMedicationTaken,

    // Appointments
    fetchAppointments,
    bookAppointment,
    cancelAppointment,
    fetchAvailableSlots,

    // Utilities
    calculateHealthScore,
    getHealthScoreCategory,
    dismissHealthAlert,
    clearError,
    clearAllErrors,

    // Constants
    VITAL_SIGNS_TYPES,
    HEALTH_METRICS,
    SYMPTOM_CATEGORIES,
    RISK_LEVELS,
    CONSULTATION_STATUS,
    APPOINTMENT_STATUS,
    MEDICATION_STATUS,
    NORMAL_RANGES
  };
};

export default useHealth;
