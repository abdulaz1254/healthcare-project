// frontend/src/components/user/SmartDiagnostic.js

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  Brain,
  Stethoscope,
  Activity,
  Heart,
  Thermometer,
  Eye,
  Droplets,
  Scale,
  Moon,
  Zap,
  Target,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  HelpCircle,
  Search,
  Filter,
  Plus,
  Minus,
  Edit,
  Trash2,
  Save,
  X,
  Check,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Calendar,
  Clock,
  User,
  MapPin,
  Phone,
  Mail,
  Star,
  Award,
  Shield,
  Lightbulb,
  Database,
  Cpu,
  BarChart3,
  LineChart,
  PieChart,
  TrendingUp,
  TrendingDown,
  Loader,
  RefreshCw,
  Download,
  Upload,
  Share2,
  Copy,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Bell,
  BellOff,
  Settings,
  MoreVertical,
  FileText,
  Image,
  Camera,
  Mic,
  Video,
  MessageSquare,
  Send,
  Paperclip,
  Grid,
  List,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Stop,
  SkipForward,
  SkipBack,
  RotateCcw,
  Layers,
  Sliders,
  Navigation
} from 'lucide-react';
import { format, parseISO, differenceInMinutes, isToday, isYesterday } from 'date-fns';

const SmartDiagnostic = () => {
  const { user } = useAuth();

  // State management
  const [diagnosticSession, setDiagnosticSession] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [responses, setResponses] = useState({});
  const [symptoms, setSymptoms] = useState([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [symptomSeverity, setSymptomSeverity] = useState({});
  const [symptomDuration, setSymptomDuration] = useState({});
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState(null);
  const [confidence, setConfidence] = useState(0);
  const [recommendations, setRecommendations] = useState([]);

  // UI States
  const [activeView, setActiveView] = useState('symptoms'); // symptoms, analysis, results, history
  const [showSymptomSearch, setShowSymptomSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [showDetailedView, setShowDetailedView] = useState(false);
  const [savedDiagnostics, setSavedDiagnostics] = useState([]);

  // Form States
  const [personalInfo, setPersonalInfo] = useState({
    age: user?.age || '',
    gender: user?.gender || '',
    weight: '',
    height: '',
    medicalHistory: [],
    currentMedications: [],
    allergies: [],
    lifestyle: {
      smoking: false,
      drinking: false,
      exercise: '',
      diet: ''
    }
  });

  // Diagnostic Questions
  const diagnosticQuestions = [
    {
      id: 'personal_info',
      title: 'Personal Information',
      description: 'Help us understand your background for better analysis',
      type: 'form',
      required: true
    },
    {
      id: 'symptoms',
      title: 'Current Symptoms',
      description: 'Select all symptoms you are currently experiencing',
      type: 'symptom_selection',
      required: true
    },
    {
      id: 'symptom_details',
      title: 'Symptom Details',
      description: 'Provide more information about your symptoms',
      type: 'severity_duration',
      required: true
    },
    {
      id: 'associated_factors',
      title: 'Associated Factors',
      description: 'What makes your symptoms better or worse?',
      type: 'multiple_choice',
      required: false
    },
    {
      id: 'timeline',
      title: 'Timeline',
      description: 'When did you first notice these symptoms?',
      type: 'timeline',
      required: true
    },
    {
      id: 'additional_info',
      title: 'Additional Information',
      description: 'Any other relevant information',
      type: 'text_area',
      required: false
    }
  ];

  // Common symptoms database
  const commonSymptoms = [
    // General
    { id: 'fever', name: 'Fever', category: 'General', icon: Thermometer },
    { id: 'fatigue', name: 'Fatigue/Tiredness', category: 'General', icon: Activity },
    { id: 'weakness', name: 'General Weakness', category: 'General', icon: Activity },
    { id: 'weight_loss', name: 'Unexplained Weight Loss', category: 'General', icon: Scale },
    { id: 'weight_gain', name: 'Weight Gain', category: 'General', icon: Scale },
    { id: 'chills', name: 'Chills', category: 'General', icon: Thermometer },
    { id: 'sweating', name: 'Excessive Sweating', category: 'General', icon: Droplets },

    // Head & Neurological
    { id: 'headache', name: 'Headache', category: 'Head & Neurological', icon: Brain },
    { id: 'dizziness', name: 'Dizziness', category: 'Head & Neurological', icon: Brain },
    { id: 'confusion', name: 'Confusion', category: 'Head & Neurological', icon: Brain },
    { id: 'memory_loss', name: 'Memory Problems', category: 'Head & Neurological', icon: Brain },
    { id: 'seizures', name: 'Seizures', category: 'Head & Neurological', icon: Brain },
    { id: 'fainting', name: 'Fainting', category: 'Head & Neurological', icon: Brain },

    // Eyes & Vision
    { id: 'blurred_vision', name: 'Blurred Vision', category: 'Eyes & Vision', icon: Eye },
    { id: 'double_vision', name: 'Double Vision', category: 'Eyes & Vision', icon: Eye },
    { id: 'eye_pain', name: 'Eye Pain', category: 'Eyes & Vision', icon: Eye },
    { id: 'light_sensitivity', name: 'Light Sensitivity', category: 'Eyes & Vision', icon: Eye },
    { id: 'vision_loss', name: 'Vision Loss', category: 'Eyes & Vision', icon: Eye },

    // Cardiovascular
    { id: 'chest_pain', name: 'Chest Pain', category: 'Cardiovascular', icon: Heart },
    { id: 'palpitations', name: 'Heart Palpitations', category: 'Cardiovascular', icon: Heart },
    { id: 'shortness_breath', name: 'Shortness of Breath', category: 'Cardiovascular', icon: Heart },
    { id: 'swelling', name: 'Swelling in Legs/Feet', category: 'Cardiovascular', icon: Heart },
    { id: 'irregular_heartbeat', name: 'Irregular Heartbeat', category: 'Cardiovascular', icon: Heart },

    // Respiratory
    { id: 'cough', name: 'Cough', category: 'Respiratory', icon: Activity },
    { id: 'sore_throat', name: 'Sore Throat', category: 'Respiratory', icon: Activity },
    { id: 'runny_nose', name: 'Runny Nose', category: 'Respiratory', icon: Activity },
    { id: 'congestion', name: 'Nasal Congestion', category: 'Respiratory', icon: Activity },
    { id: 'wheezing', name: 'Wheezing', category: 'Respiratory', icon: Activity },

    // Gastrointestinal
    { id: 'nausea', name: 'Nausea', category: 'Gastrointestinal', icon: Activity },
    { id: 'vomiting', name: 'Vomiting', category: 'Gastrointestinal', icon: Activity },
    { id: 'diarrhea', name: 'Diarrhea', category: 'Gastrointestinal', icon: Activity },
    { id: 'constipation', name: 'Constipation', category: 'Gastrointestinal', icon: Activity },
    { id: 'abdominal_pain', name: 'Abdominal Pain', category: 'Gastrointestinal', icon: Activity },
    { id: 'heartburn', name: 'Heartburn', category: 'Gastrointestinal', icon: Activity },

    // Musculoskeletal
    { id: 'joint_pain', name: 'Joint Pain', category: 'Musculoskeletal', icon: Activity },
    { id: 'muscle_pain', name: 'Muscle Pain', category: 'Musculoskeletal', icon: Activity },
    { id: 'back_pain', name: 'Back Pain', category: 'Musculoskeletal', icon: Activity },
    { id: 'neck_pain', name: 'Neck Pain', category: 'Musculoskeletal', icon: Activity },
    { id: 'stiffness', name: 'Joint Stiffness', category: 'Musculoskeletal', icon: Activity },

    // Skin
    { id: 'rash', name: 'Skin Rash', category: 'Skin', icon: Activity },
    { id: 'itching', name: 'Itching', category: 'Skin', icon: Activity },
    { id: 'bruising', name: 'Easy Bruising', category: 'Skin', icon: Activity },
    { id: 'skin_changes', name: 'Skin Color Changes', category: 'Skin', icon: Activity },

    // Sleep & Mental Health
    { id: 'insomnia', name: 'Trouble Sleeping', category: 'Sleep & Mental Health', icon: Moon },
    { id: 'anxiety', name: 'Anxiety', category: 'Sleep & Mental Health', icon: Brain },
    { id: 'depression', name: 'Depression', category: 'Sleep & Mental Health', icon: Brain },
    { id: 'mood_changes', name: 'Mood Changes', category: 'Sleep & Mental Health', icon: Brain },
    { id: 'panic_attacks', name: 'Panic Attacks', category: 'Sleep & Mental Health', icon: Brain }
  ];

  // Initialize component
  useEffect(() => {
    loadSavedDiagnostics();
    setSymptoms(commonSymptoms);
  }, []);

  const loadSavedDiagnostics = () => {
    // Load saved diagnostics from localStorage or API
    const saved = JSON.parse(localStorage.getItem('savedDiagnostics') || '[]');
    setSavedDiagnostics(saved);
  };

  const startNewDiagnostic = () => {
    const newSession = {
      id: `diagnostic_${Date.now()}`,
      startTime: new Date().toISOString(),
      status: 'in_progress',
      currentStep: 0
    };
    
    setDiagnosticSession(newSession);
    setCurrentStep(0);
    setResponses({});
    setSelectedSymptoms([]);
    setSymptomSeverity({});
    setSymptomDuration({});
    setDiagnosticResult(null);
    setActiveView('symptoms');
  };

  const handleStepComplete = (stepData) => {
    const updatedResponses = { ...responses, [diagnosticQuestions[currentStep].id]: stepData };
    setResponses(updatedResponses);

    if (currentStep < diagnosticQuestions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // All steps completed, analyze
      analyzeSymptoms(updatedResponses);
    }
  };

  const analyzeSymptoms = async (allResponses) => {
    setAnalyzing(true);
    setActiveView('analysis');

    try {
      // Simulate AI analysis with realistic delay
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Mock diagnostic analysis
      const mockResult = generateMockDiagnosticResult(allResponses);
      setDiagnosticResult(mockResult);
      setConfidence(mockResult.confidence);
      setRecommendations(mockResult.recommendations);

      // Save diagnostic
      const completedDiagnostic = {
        ...diagnosticSession,
        endTime: new Date().toISOString(),
        status: 'completed',
        responses: allResponses,
        result: mockResult
      };

      const updatedSaved = [completedDiagnostic, ...savedDiagnostics.slice(0, 9)];
      setSavedDiagnostics(updatedSaved);
      localStorage.setItem('savedDiagnostics', JSON.stringify(updatedSaved));

      setActiveView('results');

    } catch (error) {
      console.error('Error analyzing symptoms:', error);
    } finally {
      setAnalyzing(false);
    }
  };

  const generateMockDiagnosticResult = (responses) => {
    const symptoms = responses.symptoms || [];
    const severity = responses.symptom_details?.severity || {};
    
    // Mock diagnostic logic based on symptoms
    let primaryCondition = 'Unknown';
    let confidence = 0.7;
    let urgency = 'routine';
    let possibleConditions = [];
    let recommendations = [];

    if (symptoms.includes('fever') && symptoms.includes('cough')) {
      primaryCondition = 'Upper Respiratory Infection';
      confidence = 0.85;
      urgency = 'moderate';
      possibleConditions = [
        { condition: 'Common Cold', probability: 0.85 },
        { condition: 'Influenza', probability: 0.65 },
        { condition: 'COVID-19', probability: 0.45 }
      ];
      recommendations = [
        { type: 'self_care', text: 'Get plenty of rest and stay hydrated' },
        { type: 'medication', text: 'Consider over-the-counter fever reducers' },
        { type: 'monitoring', text: 'Monitor symptoms for worsening' },
        { type: 'medical_care', text: 'See a doctor if symptoms persist beyond 7 days' }
      ];
    } else if (symptoms.includes('chest_pain') && symptoms.includes('shortness_breath')) {
      primaryCondition = 'Cardiovascular Concern';
      confidence = 0.92;
      urgency = 'urgent';
      possibleConditions = [
        { condition: 'Angina', probability: 0.70 },
        { condition: 'Heart Attack', probability: 0.30 },
        { condition: 'Anxiety', probability: 0.45 }
      ];
      recommendations = [
        { type: 'emergency', text: 'Seek immediate medical attention' },
        { type: 'emergency', text: 'Call 911 if symptoms worsen' },
        { type: 'monitoring', text: 'Do not ignore chest pain' }
      ];
    } else if (symptoms.includes('headache') && symptoms.includes('dizziness')) {
      primaryCondition = 'Tension Headache / Migraine';
      confidence = 0.78;
      urgency = 'routine';
      possibleConditions = [
        { condition: 'Tension Headache', probability: 0.80 },
        { condition: 'Migraine', probability: 0.60 },
        { condition: 'Dehydration', probability: 0.40 }
      ];
      recommendations = [
        { type: 'self_care', text: 'Rest in a quiet, dark room' },
        { type: 'self_care', text: 'Stay hydrated and maintain regular sleep' },
        { type: 'medication', text: 'Over-the-counter pain relievers may help' },
        { type: 'medical_care', text: 'See a doctor if headaches are frequent or severe' }
      ];
    } else if (symptoms.includes('abdominal_pain') && symptoms.includes('nausea')) {
      primaryCondition = 'Gastroenteritis';
      confidence = 0.82;
      urgency = 'moderate';
      possibleConditions = [
        { condition: 'Viral Gastroenteritis', probability: 0.75 },
        { condition: 'Food Poisoning', probability: 0.60 },
        { condition: 'Peptic Ulcer', probability: 0.35 }
      ];
      recommendations = [
        { type: 'self_care', text: 'Stay hydrated with clear fluids' },
        { type: 'diet', text: 'Stick to bland foods (BRAT diet)' },
        { type: 'monitoring', text: 'Monitor for signs of dehydration' },
        { type: 'medical_care', text: 'See a doctor if symptoms persist or worsen' }
      ];
    }

    return {
      primaryCondition,
      confidence,
      urgency,
      possibleConditions,
      recommendations,
      riskFactors: identifyRiskFactors(responses),
      followUpNeeded: urgency !== 'routine',
      estimatedRecoveryTime: getEstimatedRecoveryTime(primaryCondition),
      redFlags: identifyRedFlags(symptoms, severity)
    };
  };

  const identifyRiskFactors = (responses) => {
    const riskFactors = [];
    const personalInfo = responses.personal_info || {};
    
    if (personalInfo.age > 65) riskFactors.push('Advanced age');
    if (personalInfo.medicalHistory?.includes('diabetes')) riskFactors.push('Diabetes');
    if (personalInfo.medicalHistory?.includes('hypertension')) riskFactors.push('High blood pressure');
    if (personalInfo.lifestyle?.smoking) riskFactors.push('Smoking');
    
    return riskFactors;
  };

  const identifyRedFlags = (symptoms, severity) => {
    const redFlags = [];
    
    if (symptoms.includes('chest_pain') && severity.chest_pain >= 8) {
      redFlags.push('Severe chest pain requires immediate evaluation');
    }
    if (symptoms.includes('shortness_breath') && severity.shortness_breath >= 7) {
      redFlags.push('Severe breathing difficulty needs urgent care');
    }
    if (symptoms.includes('confusion') || symptoms.includes('seizures')) {
      redFlags.push('Neurological symptoms require immediate attention');
    }
    
    return redFlags;
  };

  const getEstimatedRecoveryTime = (condition) => {
    const recoveryTimes = {
      'Upper Respiratory Infection': '7-10 days',
      'Tension Headache / Migraine': '2-3 days with treatment',
      'Gastroenteritis': '3-5 days',
      'Cardiovascular Concern': 'Requires medical evaluation'
    };
    
    return recoveryTimes[condition] || 'Varies by condition';
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'urgent': return 'text-red-600 bg-red-50 border-red-200';
      case 'moderate': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'routine': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getRecommendationIcon = (type) => {
    switch (type) {
      case 'emergency': return AlertTriangle;
      case 'medical_care': return Stethoscope;
      case 'medication': return Activity;
      case 'self_care': return Heart;
      case 'monitoring': return Eye;
      case 'diet': return Activity;
      default: return Info;
    }
  };

  const filteredSymptoms = useMemo(() => {
    if (!searchTerm) return commonSymptoms;
    return commonSymptoms.filter(symptom =>
      symptom.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      symptom.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  const groupedSymptoms = useMemo(() => {
    const groups = {};
    filteredSymptoms.forEach(symptom => {
      if (!groups[symptom.category]) {
        groups[symptom.category] = [];
      }
      groups[symptom.category].push(symptom);
    });
    return groups;
  }, [filteredSymptoms]);

  // Render symptom selection step
  const renderSymptomSelection = () => (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Select Your Symptoms</h2>
        <p className="text-gray-600">
          Choose all the symptoms you are currently experiencing. Be as specific as possible for better analysis.
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search symptoms..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Selected Symptoms Summary */}
      {selectedSymptoms.length > 0 && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-medium text-blue-900 mb-2">
            Selected Symptoms ({selectedSymptoms.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {selectedSymptoms.map(symptomId => {
              const symptom = commonSymptoms.find(s => s.id === symptomId);
              return (
                <span
                  key={symptomId}
                  className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center space-x-2"
                >
                  <span>{symptom?.name}</span>
                  <button
                    onClick={() => setSelectedSymptoms(prev => prev.filter(id => id !== symptomId))}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Symptom Categories */}
      <div className="space-y-6">
        {Object.entries(groupedSymptoms).map(([category, symptoms]) => (
          <div key={category} className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{category}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {symptoms.map(symptom => {
                const Icon = symptom.icon;
                const isSelected = selectedSymptoms.includes(symptom.id);
                
                return (
                  <button
                    key={symptom.id}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedSymptoms(prev => prev.filter(id => id !== symptom.id));
                      } else {
                        setSelectedSymptoms(prev => [...prev, symptom.id]);
                      }
                    }}
                    className={`p-3 border rounded-lg text-left transition-all duration-200 ${
                      isSelected
                        ? 'bg-blue-50 border-blue-500 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Icon className={`w-5 h-5 ${isSelected ? 'text-blue-600' : 'text-gray-400'}`} />
                      <span className="font-medium">{symptom.name}</span>
                      {isSelected && <Check className="w-4 h-4 text-blue-600 ml-auto" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Continue Button */}
      <div className="mt-8 flex justify-end">
        <button
          onClick={() => {
            if (selectedSymptoms.length > 0) {
              setActiveView('details');
            }
          }}
          disabled={selectedSymptoms.length === 0}
          className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center"
        >
          Continue to Details
          <ArrowRight className="w-4 h-4 ml-2" />
        </button>
      </div>
    </div>
  );

  // Render symptom details step
  const renderSymptomDetails = () => (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <button
          onClick={() => setActiveView('symptoms')}
          className="flex items-center text-blue-600 hover:text-blue-800 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Symptom Selection
        </button>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Symptom Details</h2>
        <p className="text-gray-600">
          Please provide more information about each symptom for better analysis.
        </p>
      </div>

      <div className="space-y-6">
        {selectedSymptoms.map(symptomId => {
          const symptom = commonSymptoms.find(s => s.id === symptomId);
          const Icon = symptom?.icon || Activity;
          
          return (
            <div key={symptomId} className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center space-x-3 mb-4">
                <Icon className="w-6 h-6 text-blue-600" />
                <h3 className="text-lg font-semibold text-gray-900">{symptom?.name}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Severity */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Severity (1-10)
                  </label>
                  <div className="flex items-center space-x-2">
                    {[...Array(10)].map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setSymptomSeverity(prev => ({ ...prev, [symptomId]: i + 1 }))}
                        className={`w-8 h-8 rounded-full border-2 text-sm font-medium transition-all duration-200 ${
                          symptomSeverity[symptomId] === i + 1
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-gray-300 text-gray-600 hover:border-gray-400'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    {symptomSeverity[symptomId] && (
                      <span>
                        {symptomSeverity[symptomId] <= 3 ? 'Mild' :
                         symptomSeverity[symptomId] <= 6 ? 'Moderate' :
                         symptomSeverity[symptomId] <= 8 ? 'Severe' : 'Very Severe'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Duration */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    How long have you had this symptom?
                  </label>
                  <select
                    value={symptomDuration[symptomId] || ''}
                    onChange={(e) => setSymptomDuration(prev => ({ ...prev, [symptomId]: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select duration</option>
                    <option value="less_than_hour">Less than 1 hour</option>
                    <option value="few_hours">A few hours</option>
                    <option value="today">Started today</option>
                    <option value="yesterday">Started yesterday</option>
                    <option value="few_days">A few days</option>
                    <option value="week">About a week</option>
                    <option value="few_weeks">A few weeks</option>
                    <option value="month">About a month</option>
                    <option value="few_months">A few months</option>
                    <option value="longer">Longer than a few months</option>
                  </select>
                </div>
              </div>

              {/* Additional Questions based on symptom */}
              {symptom?.id === 'chest_pain' && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Where exactly is the chest pain?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Left side', 'Right side', 'Center', 'All over chest'].map(location => (
                      <label key={location} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{location}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {symptom?.id === 'headache' && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Type of headache pain
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Throbbing', 'Sharp', 'Dull ache', 'Pressure', 'Stabbing', 'Burning'].map(type => (
                      <label key={type} className="flex items-center space-x-2">
                        <input
                          type="radio"
                          name={`headache_type_${symptomId}`}
                          className="border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{type}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Continue Button */}
      <div className="mt-8 flex justify-end">
        <button
          onClick={() => {
            const allSeveritiesSet = selectedSymptoms.every(id => symptomSeverity[id]);
            const allDurationsSet = selectedSymptoms.every(id => symptomDuration[id]);
            
            if (allSeveritiesSet && allDurationsSet) {
              const analysisData = {
                symptoms: selectedSymptoms,
                severity: symptomSeverity,
                duration: symptomDuration,
                personalInfo
              };
              analyzeSymptoms({ symptoms: selectedSymptoms, symptom_details: { severity: symptomSeverity, duration: symptomDuration }, personal_info: personalInfo });
            }
          }}
          disabled={!selectedSymptoms.every(id => symptomSeverity[id] && symptomDuration[id])}
          className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center"
        >
          Analyze Symptoms
          <Brain className="w-4 h-4 ml-2" />
        </button>
      </div>
    </div>
  );

  // Render analysis view
  const renderAnalysis = () => (
    <div className="max-w-4xl mx-auto p-6 text-center">
      <div className="bg-white rounded-lg border border-gray-200 p-12">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
          {analyzing ? (
            <Loader className="w-8 h-8 text-blue-600 animate-spin" />
          ) : (
            <Brain className="w-8 h-8 text-blue-600" />
          )}
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          {analyzing ? 'Analyzing Your Symptoms' : 'Analysis Complete'}
        </h2>
        
        <p className="text-gray-600 mb-8">
          {analyzing
            ? 'Our AI is carefully analyzing your symptoms, medical history, and other factors to provide you with the most accurate assessment.'
            : 'Your symptoms have been successfully analyzed.'}
        </p>

        {analyzing && (
          <div className="space-y-4">
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
              <Cpu className="w-4 h-4" />
              <span>Processing symptom patterns...</span>
            </div>
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
              <Database className="w-4 h-4" />
              <span>Comparing with medical knowledge base...</span>
            </div>
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
              <Target className="w-4 h-4" />
              <span>Generating personalized recommendations...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Render diagnostic results
  const renderResults = () => (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Diagnostic Results</h2>
        <p className="text-gray-600">
          Based on your symptoms and information, here's what our AI analysis suggests:
        </p>
      </div>

      {diagnosticResult && (
        <div className="space-y-6">
          {/* Primary Assessment */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Primary Assessment</h3>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">Confidence:</span>
                <div className="w-24 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                    style={{ width: `${confidence * 100}%` }}
                  ></div>
                </div>
                <span className="text-sm font-medium text-gray-900">
                  {Math.round(confidence * 100)}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-3">Most Likely Condition</h4>
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center space-x-3 mb-2">
                    <Stethoscope className="w-5 h-5 text-blue-600" />
                    <span className="text-lg font-semibold text-blue-900">
                      {diagnosticResult.primaryCondition}
                      {diagnosticResult.primaryCondition}
                    </span>
                  </div>
                  <p className="text-sm text-blue-800">
                    Estimated recovery time: {diagnosticResult.estimatedRecoveryTime}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-3">Urgency Level</h4>
                <div className={`p-4 border rounded-lg ${getUrgencyColor(diagnosticResult.urgency)}`}>
                  <div className="flex items-center space-x-3 mb-2">
                    {diagnosticResult.urgency === 'urgent' && <AlertTriangle className="w-5 h-5" />}
                    {diagnosticResult.urgency === 'moderate' && <Clock className="w-5 h-5" />}
                    {diagnosticResult.urgency === 'routine' && <CheckCircle className="w-5 h-5" />}
                    <span className="text-lg font-semibold capitalize">
                      {diagnosticResult.urgency} Care Needed
                    </span>
                  </div>
                  <p className="text-sm">
                    {diagnosticResult.urgency === 'urgent' && 'Seek immediate medical attention'}
                    {diagnosticResult.urgency === 'moderate' && 'Schedule appointment within 1-3 days'}
                    {diagnosticResult.urgency === 'routine' && 'Schedule routine appointment or monitor symptoms'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Red Flags Warning */}
          {diagnosticResult.redFlags && diagnosticResult.redFlags.length > 0 && (
            <div className="bg-red-50 border-l-4 border-red-400 p-6">
              <div className="flex">
                <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0" />
                <div className="ml-3">
                  <h3 className="text-lg font-medium text-red-900 mb-3">⚠️ Important Warnings</h3>
                  <ul className="space-y-2">
                    {diagnosticResult.redFlags.map((flag, index) => (
                      <li key={index} className="text-red-800 text-sm flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 bg-red-400 rounded-full mt-2 flex-shrink-0"></span>
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Possible Conditions */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Possible Conditions</h3>
            <div className="space-y-3">
              {diagnosticResult.possibleConditions.map((condition, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-blue-600">{index + 1}</span>
                    </div>
                    <span className="font-medium text-gray-900">{condition.condition}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${condition.probability * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-gray-600 min-w-[3rem] text-right">
                      {Math.round(condition.probability * 100)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Recommendations</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {diagnosticResult.recommendations.map((rec, index) => {
                const Icon = getRecommendationIcon(rec.type);
                return (
                  <div key={index} className={`p-4 rounded-lg border-l-4 ${
                    rec.type === 'emergency' ? 'bg-red-50 border-red-400' :
                    rec.type === 'medical_care' ? 'bg-blue-50 border-blue-400' :
                    rec.type === 'medication' ? 'bg-purple-50 border-purple-400' :
                    rec.type === 'self_care' ? 'bg-green-50 border-green-400' :
                    'bg-yellow-50 border-yellow-400'
                  }`}>
                    <div className="flex items-start space-x-3">
                      <Icon className={`w-5 h-5 mt-0.5 ${
                        rec.type === 'emergency' ? 'text-red-600' :
                        rec.type === 'medical_care' ? 'text-blue-600' :
                        rec.type === 'medication' ? 'text-purple-600' :
                        rec.type === 'self_care' ? 'text-green-600' :
                        'text-yellow-600'
                      }`} />
                      <p className="text-sm text-gray-700">{rec.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Risk Factors */}
          {diagnosticResult.riskFactors && diagnosticResult.riskFactors.length > 0 && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Risk Factors</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {diagnosticResult.riskFactors.map((factor, index) => (
                  <div key={index} className="flex items-center space-x-3 p-3 bg-orange-50 rounded-lg">
                    <Shield className="w-4 h-4 text-orange-600" />
                    <span className="text-sm text-orange-800">{factor}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Next Steps</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {diagnosticResult.urgency === 'urgent' && (
                <button
                  onClick={() => window.open('tel:911')}
                  className="flex items-center justify-center p-4 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
                >
                  <Phone className="w-5 h-5 mr-2" />
                  Call 911
                </button>
              )}
              
              <Link
                to="/user/find-hospitals"
                className="flex items-center justify-center p-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
              >
                <MapPin className="w-5 h-5 mr-2" />
                Find Hospital
              </Link>
              
              <Link
                to="/user/appointments"
                className="flex items-center justify-center p-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
              >
                <Calendar className="w-5 h-5 mr-2" />
                Book Appointment
              </Link>
              
              <Link
                to="/user/ai-consultation"
                className="flex items-center justify-center p-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors duration-200"
              >
                <MessageSquare className="w-5 h-5 mr-2" />
                AI Consultation
              </Link>
            </div>
          </div>

          {/* Share & Save Options */}
          <div className="bg-gray-50 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900">Share Results</h4>
                <p className="text-sm text-gray-600">Save or share this diagnostic report</p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => {
                    const reportData = JSON.stringify(diagnosticResult, null, 2);
                    navigator.clipboard.writeText(reportData);
                    alert('Report copied to clipboard!');
                  }}
                  className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Report
                </button>
                
                <button
                  onClick={() => {
                    const element = document.createElement('a');
                    const file = new Blob([JSON.stringify(diagnosticResult, null, 2)], { type: 'application/json' });
                    element.href = URL.createObjectURL(file);
                    element.download = `diagnostic_report_${format(new Date(), 'yyyy-MM-dd')}.json`;
                    document.body.appendChild(element);
                    element.click();
                    document.body.removeChild(element);
                  }}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Report
                </button>
              </div>
            </div>
          </div>

          {/* Start New Diagnostic */}
          <div className="text-center">
            <button
              onClick={startNewDiagnostic}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
            >
              Start New Diagnostic
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // Render diagnostic history
  const renderHistory = () => (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Diagnostic History</h2>
          <p className="text-gray-600">Your previous AI diagnostic sessions</p>
        </div>
        <button
          onClick={startNewDiagnostic}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Diagnostic
        </button>
      </div>

      {savedDiagnostics.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Brain className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Diagnostic History</h3>
          <p className="text-gray-600 mb-6">
            You haven't completed any AI diagnostic sessions yet. Start your first one to get personalized health insights.
          </p>
          <button
            onClick={startNewDiagnostic}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
          >
            Start First Diagnostic
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {savedDiagnostics.map((diagnostic) => (
            <div key={diagnostic.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {diagnostic.result?.primaryCondition || 'Diagnostic Session'}
                    </h3>
                    <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                      diagnostic.result?.urgency === 'urgent' ? 'bg-red-100 text-red-800' :
                      diagnostic.result?.urgency === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {diagnostic.result?.urgency || diagnostic.status}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 mb-3">
                    {format(parseISO(diagnostic.startTime), 'MMMM dd, yyyy • h:mm a')}
                  </p>
                  
                  {diagnostic.responses?.symptoms && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {diagnostic.responses.symptoms.slice(0, 5).map(symptomId => {
                        const symptom = commonSymptoms.find(s => s.id === symptomId);
                        return (
                          <span key={symptomId} className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
                            {symptom?.name || symptomId}
                          </span>
                        );
                      })}
                      {diagnostic.responses.symptoms.length > 5 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
                          +{diagnostic.responses.symptoms.length - 5} more
                        </span>
                      )}
                    </div>
                  )}
                  
                  {diagnostic.result && (
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <Target className="w-4 h-4" />
                        <span>Confidence: {Math.round(diagnostic.result.confidence * 100)}%</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4" />
                        <span>
                          Duration: {differenceInMinutes(parseISO(diagnostic.endTime), parseISO(diagnostic.startTime))} min
                        </span>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setDiagnosticResult(diagnostic.result);
                      setActiveView('results');
                    }}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                    title="View Results"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      const reportData = JSON.stringify(diagnostic.result, null, 2);
                      navigator.clipboard.writeText(reportData);
                      alert('Report copied to clipboard!');
                    }}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                    title="Copy Report"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this diagnostic?')) {
                        const updated = savedDiagnostics.filter(d => d.id !== diagnostic.id);
                        setSavedDiagnostics(updated);
                        localStorage.setItem('savedDiagnostics', JSON.stringify(updated));
                      }
                    }}
                    className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors duration-200"
                    title="Delete Diagnostic"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Render welcome screen
  const renderWelcome = () => (
    <div className="max-w-4xl mx-auto p-6 text-center">
      <div className="bg-white rounded-lg border border-gray-200 p-12">
        <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Brain className="w-10 h-10 text-blue-600" />
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Smart AI Diagnostic Assistant
        </h1>
        
        <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
          Get preliminary health assessments powered by advanced AI. Our system analyzes your symptoms 
          and provides evidence-based insights to help guide your healthcare decisions.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="p-6 bg-blue-50 rounded-lg">
            <Stethoscope className="w-8 h-8 text-blue-600 mx-auto mb-3" />
            <h3 className="font-semibold text-blue-900 mb-2">Comprehensive Analysis</h3>
            <p className="text-blue-800 text-sm">
              Advanced AI analyzes your symptoms against extensive medical databases
            </p>
          </div>
          
          <div className="p-6 bg-green-50 rounded-lg">
            <Shield className="w-8 h-8 text-green-600 mx-auto mb-3" />
            <h3 className="font-semibold text-green-900 mb-2">Privacy First</h3>
            <p className="text-green-800 text-sm">
              Your health information is encrypted and never shared without permission
            </p>
          </div>
          
          <div className="p-6 bg-purple-50 rounded-lg">
            <Target className="w-8 h-8 text-purple-600 mx-auto mb-3" />
            <h3 className="font-semibold text-purple-900 mb-2">Personalized Results</h3>
            <p className="text-purple-800 text-sm">
              Get tailored recommendations based on your unique health profile
            </p>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-left">
              <h4 className="font-medium text-yellow-900 mb-2">Important Disclaimer</h4>
              <p className="text-yellow-800 text-sm">
                This AI diagnostic tool provides preliminary assessments for educational purposes only. 
                It is not a substitute for professional medical advice, diagnosis, or treatment. 
                Always consult with qualified healthcare providers for medical concerns.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={startNewDiagnostic}
          className="px-8 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium text-lg"
        >
          Start AI Diagnostic
        </button>

        {savedDiagnostics.length > 0 && (
          <div className="mt-6">
            <button
              onClick={() => setActiveView('history')}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              View Diagnostic History ({savedDiagnostics.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );

  // Main render
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Smart Diagnostic</h1>
                <p className="text-sm text-gray-600">AI-powered health assessment</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Navigation */}
              <nav className="flex space-x-1">
                <button
                  onClick={() => setActiveView('welcome')}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                    activeView === 'welcome'
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Home
                </button>
                {savedDiagnostics.length > 0 && (
                  <button
                    onClick={() => setActiveView('history')}
                    className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                      activeView === 'history'
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    History
                  </button>
                )}
              </nav>

              {/* Help */}
              <button
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                title="Help & Information"
              >
                <HelpCircle className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="py-8">
        {!diagnosticSession && activeView === 'welcome' && renderWelcome()}
        {!diagnosticSession && activeView === 'history' && renderHistory()}
        {diagnosticSession && activeView === 'symptoms' && renderSymptomSelection()}
        {diagnosticSession && activeView === 'details' && renderSymptomDetails()}
        {activeView === 'analysis' && renderAnalysis()}
        {activeView === 'results' && renderResults()}
      </div>

      {/* Emergency Footer */}
      <div className="fixed bottom-4 left-4 right-4 bg-red-600 text-white p-4 rounded-lg shadow-lg z-40 max-w-md mx-auto">
        <div className="flex items-center space-x-3">
          <AlertTriangle className="w-6 h-6 flex-shrink-0" />
          <div>
            <p className="font-semibold text-sm">Medical Emergency?</p>
            <p className="text-xs opacity-90">Don't use this tool - call 911 immediately</p>
          </div>
          <button
            onClick={() => window.open('tel:911')}
            className="px-3 py-1 bg-white text-red-600 rounded text-sm font-medium hover:bg-gray-100 transition-colors duration-200"
          >
            Call 911
          </button>
        </div>
      </div>
    </div>
  );
};

export default SmartDiagnostic;
