// frontend/src/components/user/TreatmentRecommendation.js

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import {
  Stethoscope,
  Pill,
  Activity,
  Heart,
  Brain,
  Shield,
  Target,
  Zap,
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  HelpCircle,
  Star,
  Award,
  Lightbulb,
  Database,
  TrendingUp,
  TrendingDown,
  Eye,
  EyeOff,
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
  User,
  Users,
  MapPin,
  Phone,
  Mail,
  MessageSquare,
  Video,
  FileText,
  Image,
  Camera,
  Mic,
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
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  RefreshCw,
  Loader,
  BarChart3,
  LineChart,
  PieChart,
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
  Navigation,
  Compass,
  Layers,
  Sliders,
  Monitor,
  Smartphone,
  Tablet,
  Watch,
  Wifi,
  WifiOff,
  Battery,
  Signal
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar, Doughnut, Pie } from 'react-chartjs-2';
import { format, parseISO, addDays, differenceInDays, isAfter, isBefore } from 'date-fns';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const TreatmentRecommendation = () => {
  const { user } = useAuth();
  const location = useLocation();

  // URL parameters
  const searchParams = new URLSearchParams(location.search);
  const conditionParam = searchParams.get('condition');
  const symptomsParam = searchParams.get('symptoms');

  // State management
  const [selectedCondition, setSelectedCondition] = useState(conditionParam || '');
  const [symptoms, setSymptoms] = useState(symptomsParam ? symptomsParam.split(',') : []);
  const [treatmentPlan, setTreatmentPlan] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // overview, medications, lifestyle, monitoring, progress
  
  // User profile and medical history
  const [userProfile, setUserProfile] = useState({
    age: user?.age || 30,
    gender: user?.gender || 'other',
    weight: user?.weight || 150,
    height: user?.height || 68,
    medicalHistory: user?.medicalHistory || [],
    allergies: user?.allergies || [],
    currentMedications: user?.currentMedications || [],
    insurance: user?.insurance || {},
    preferences: {
      treatmentApproach: 'balanced', // conservative, balanced, aggressive
      communicationStyle: 'detailed', // simple, detailed, technical
      costConcern: 'moderate', // low, moderate, high
      sideEffectTolerance: 'moderate' // low, moderate, high
    }
  });

  // Treatment options and progress tracking
  const [selectedTreatments, setSelectedTreatments] = useState([]);
  const [treatmentProgress, setTreatmentProgress] = useState({});
  const [adherenceData, setAdherenceData] = useState([]);
  const [sideEffects, setSideEffects] = useState([]);
  const [savedPlans, setSavedPlans] = useState([]);

  // UI States
  const [showFilters, setShowFilters] = useState(false);
  const [showDetails, setShowDetails] = useState({});
  const [comparisonMode, setComparisonMode] = useState(false);
  const [selectedForComparison, setSelectedForComparison] = useState([]);
  const [viewMode, setViewMode] = useState('cards'); // cards, table, timeline
  const [notifications, setNotifications] = useState(true);

  // Conditions database
  const medicalConditions = [
    {
      id: 'hypertension',
      name: 'High Blood Pressure (Hypertension)',
      category: 'Cardiovascular',
      severity: 'moderate',
      prevalence: 'common',
      description: 'Chronic condition where blood pressure is consistently elevated',
      symptoms: ['headache', 'dizziness', 'chest_pain', 'shortness_breath'],
      riskFactors: ['age', 'obesity', 'smoking', 'high_sodium', 'stress']
    },
    {
      id: 'diabetes_t2',
      name: 'Type 2 Diabetes',
      category: 'Endocrine',
      severity: 'high',
      prevalence: 'common',
      description: 'Chronic condition affecting blood sugar regulation',
      symptoms: ['frequent_urination', 'increased_thirst', 'fatigue', 'blurred_vision'],
      riskFactors: ['age', 'obesity', 'family_history', 'sedentary_lifestyle']
    },
    {
      id: 'anxiety',
      name: 'Anxiety Disorder',
      category: 'Mental Health',
      severity: 'moderate',
      prevalence: 'common',
      description: 'Mental health condition characterized by excessive worry and fear',
      symptoms: ['anxiety', 'panic_attacks', 'insomnia', 'muscle_tension'],
      riskFactors: ['stress', 'genetics', 'trauma', 'substance_use']
    },
    {
      id: 'depression',
      name: 'Major Depression',
      category: 'Mental Health',
      severity: 'moderate',
      prevalence: 'common',
      description: 'Mental health condition causing persistent sadness and loss of interest',
      symptoms: ['depression', 'fatigue', 'sleep_problems', 'appetite_changes'],
      riskFactors: ['genetics', 'trauma', 'medical_conditions', 'medications']
    },
    {
      id: 'arthritis',
      name: 'Osteoarthritis',
      category: 'Musculoskeletal',
      severity: 'moderate',
      prevalence: 'common',
      description: 'Joint disorder involving breakdown of cartilage',
      symptoms: ['joint_pain', 'stiffness', 'swelling', 'reduced_mobility'],
      riskFactors: ['age', 'obesity', 'joint_injury', 'genetics']
    },
    {
      id: 'asthma',
      name: 'Asthma',
      category: 'Respiratory',
      severity: 'moderate',
      prevalence: 'common',
      description: 'Respiratory condition causing airway inflammation and narrowing',
      symptoms: ['wheezing', 'shortness_breath', 'chest_tightness', 'cough'],
      riskFactors: ['allergies', 'genetics', 'environmental_triggers', 'respiratory_infections']
    }
  ];

  // Initialize component
  useEffect(() => {
    if (conditionParam) {
      generateTreatmentPlan(conditionParam);
    }
    loadSavedPlans();
    loadUserProgress();
  }, [conditionParam]);

  const generateTreatmentPlan = async (condition) => {
    setLoading(true);
    setAnalyzing(true);

    try {
      // Simulate AI analysis
      await new Promise(resolve => setTimeout(resolve, 2000));

      const mockPlan = generateMockTreatmentPlan(condition);
      setTreatmentPlan(mockPlan);
      setRecommendations(mockPlan.recommendations);
      setSelectedTreatments(mockPlan.primaryTreatments.map(t => t.id));

    } catch (error) {
      console.error('Error generating treatment plan:', error);
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  };

  const generateMockTreatmentPlan = (conditionId) => {
    const condition = medicalConditions.find(c => c.id === conditionId) || medicalConditions[0];
    
    const basePlan = {
      condition: condition,
      generatedDate: new Date().toISOString(),
      confidence: 0.85 + Math.random() * 0.1,
      personalizedFor: user?.name || 'Patient',
      planDuration: '12 weeks',
      reviewDate: addDays(new Date(), 84).toISOString()
    };

    // Generate condition-specific treatment plans
    switch (conditionId) {
      case 'hypertension':
        return {
          ...basePlan,
          primaryTreatments: [
            {
              id: 'acei_medication',
              type: 'medication',
              name: 'ACE Inhibitor (Lisinopril)',
              dosage: '10mg once daily',
              duration: '12 weeks',
              effectiveness: 0.88,
              sideEffects: ['dry_cough', 'dizziness', 'fatigue'],
              cost: { monthly: 25, insurance: 5 },
              instructions: 'Take with or without food, preferably at the same time each day',
              monitoring: ['blood_pressure', 'kidney_function', 'potassium'],
              alternatives: ['ARB', 'Calcium Channel Blocker', 'Diuretic']
            },
            {
              id: 'lifestyle_hypertension',
              type: 'lifestyle',
              name: 'DASH Diet & Exercise',
              description: 'Dietary Approaches to Stop Hypertension',
              effectiveness: 0.75,
              components: [
                'Reduce sodium to <2300mg/day',
                'Increase fruits and vegetables',
                '150 minutes moderate exercise/week',
                'Limit alcohol consumption',
                'Maintain healthy weight'
              ],
              timeline: '2-4 weeks to see effects',
              cost: { monthly: 0, setup: 0 }
            }
          ],
          alternativeTreatments: [
            {
              id: 'arb_medication',
              type: 'medication',
              name: 'ARB (Losartan)',
              dosage: '50mg once daily',
              effectiveness: 0.85,
              sideEffects: ['dizziness', 'headache'],
              cost: { monthly: 30, insurance: 8 },
              reasoning: 'Alternative if ACE inhibitor causes cough'
            },
            {
              id: 'calcium_blocker',
              type: 'medication',
              name: 'Calcium Channel Blocker (Amlodipine)',
              dosage: '5mg once daily',
              effectiveness: 0.82,
              sideEffects: ['ankle_swelling', 'flushing'],
              cost: { monthly: 20, insurance: 4 }
            }
          ],
          supportiveTherapies: [
            {
              id: 'stress_management',
              name: 'Stress Reduction Techniques',
              type: 'therapy',
              activities: ['Deep breathing', 'Meditation', 'Yoga', 'Progressive muscle relaxation'],
              frequency: 'Daily, 15-20 minutes',
              effectiveness: 0.65
            },
            {
              id: 'monitoring_bp',
              name: 'Home Blood Pressure Monitoring',
              type: 'monitoring',
              frequency: 'Twice daily',
              equipment: 'Digital blood pressure cuff',
              targets: { systolic: '<130', diastolic: '<80' }
            }
          ]
        };

      case 'diabetes_t2':
        return {
          ...basePlan,
          primaryTreatments: [
            {
              id: 'metformin',
              type: 'medication',
              name: 'Metformin',
              dosage: '500mg twice daily with meals',
              duration: '12+ weeks',
              effectiveness: 0.85,
              sideEffects: ['nausea', 'diarrhea', 'metallic_taste'],
              cost: { monthly: 15, insurance: 3 },
              instructions: 'Take with meals to reduce GI side effects',
              monitoring: ['blood_glucose', 'hba1c', 'kidney_function'],
              alternatives: ['Sulfonylureas', 'SGLT2 inhibitors', 'GLP-1 agonists']
            },
            {
              id: 'diabetes_lifestyle',
              type: 'lifestyle',
              name: 'Diabetes Management Plan',
              effectiveness: 0.80,
              components: [
                'Carbohydrate counting',
                'Regular meal timing',
                '150 minutes exercise/week',
                'Weight management',
                'Blood sugar monitoring'
              ],
              timeline: '4-8 weeks to see improvements',
              cost: { monthly: 50, setup: 200 } // Glucometer, strips
            }
          ],
          alternativeTreatments: [
            {
              id: 'sglt2_inhibitor',
              type: 'medication',
              name: 'SGLT2 Inhibitor (Empagliflozin)',
              dosage: '10mg once daily',
              effectiveness: 0.78,
              sideEffects: ['uti_risk', 'dehydration', 'yeast_infections'],
              cost: { monthly: 120, insurance: 25 },
              reasoning: 'If metformin not tolerated or additional control needed'
            }
          ],
          supportiveTherapies: [
            {
              id: 'diabetes_education',
              name: 'Diabetes Self-Management Education',
              type: 'education',
              components: ['Nutrition counseling', 'Blood sugar monitoring', 'Medication management'],
              duration: '8-session program',
              effectiveness: 0.70
            },
            {
              id: 'glucose_monitoring',
              name: 'Continuous Glucose Monitoring',
              type: 'monitoring',
              frequency: 'Real-time',
              targets: { fasting: '80-130', postmeal: '<180', hba1c: '<7%' }
            }
          ]
        };

      case 'anxiety':
        return {
          ...basePlan,
          primaryTreatments: [
            {
              id: 'cbt_therapy',
              type: 'therapy',
              name: 'Cognitive Behavioral Therapy',
              frequency: 'Weekly sessions for 12-16 weeks',
              effectiveness: 0.82,
              cost: { session: 150, insurance: 30 },
              description: 'Evidence-based psychotherapy for anxiety disorders',
              techniques: ['Thought challenging', 'Exposure therapy', 'Relaxation training'],
              provider: 'Licensed clinical psychologist or therapist'
            },
            {
              id: 'ssri_anxiety',
              type: 'medication',
              name: 'SSRI (Sertraline)',
              dosage: '25mg daily, increase to 50-100mg',
              duration: '12+ weeks',
              effectiveness: 0.75,
              sideEffects: ['nausea', 'headache', 'sexual_dysfunction', 'initial_anxiety'],
              cost: { monthly: 20, insurance: 5 },
              timeToEffect: '4-6 weeks'
            }
          ],
          alternativeTreatments: [
            {
              id: 'snri_anxiety',
              type: 'medication',
              name: 'SNRI (Venlafaxine)',
              effectiveness: 0.73,
              reasoning: 'If SSRI not effective or not tolerated'
            },
            {
              id: 'buspirone',
              type: 'medication',
              name: 'Buspirone',
              effectiveness: 0.65,
              reasoning: 'Non-addictive alternative, fewer sexual side effects'
            }
          ],
          supportiveTherapies: [
            {
              id: 'mindfulness',
              name: 'Mindfulness-Based Stress Reduction',
              type: 'therapy',
              duration: '8-week program',
              effectiveness: 0.68,
              techniques: ['Meditation', 'Body awareness', 'Mindful breathing']
            },
            {
              id: 'lifestyle_anxiety',
              name: 'Anxiety Lifestyle Management',
              type: 'lifestyle',
              components: ['Regular sleep schedule', 'Limit caffeine', 'Regular exercise', 'Stress management']
            }
          ]
        };

      default:
        return {
          ...basePlan,
          primaryTreatments: [],
          alternativeTreatments: [],
          supportiveTherapies: []
        };
    }

    // Add common elements to all plans
    const commonElements = {
      recommendations: [
        {
          id: 'regular_followup',
          type: 'medical_care',
          priority: 'high',
          text: 'Schedule follow-up appointment in 4-6 weeks to monitor treatment response',
          timeline: '4-6 weeks'
        },
        {
          id: 'track_symptoms',
          type: 'monitoring',
          priority: 'medium',
          text: 'Keep a daily symptom diary to track treatment effectiveness',
          timeline: 'Daily'
        },
        {
          id: 'medication_adherence',
          type: 'self_care',
          priority: 'high',
          text: 'Take medications as prescribed and report any concerning side effects',
          timeline: 'Ongoing'
        },
        {
          id: 'lifestyle_changes',
          type: 'lifestyle',
          priority: 'medium',
          text: 'Implement recommended lifestyle modifications gradually',
          timeline: '2-4 weeks'
        }
      ],
      contraindications: identifyContraindications(condition, userProfile),
      interactions: identifyDrugInteractions(userProfile.currentMedications),
      monitoring: generateMonitoringPlan(condition),
      expectedOutcomes: generateExpectedOutcomes(condition),
      warningSigns: generateWarningSigns(condition)
    };

    return { ...basePlan, ...commonElements };
  };

  const identifyContraindications = (condition, profile) => {
    const contraindications = [];
    
    if (profile.allergies.includes('ACE inhibitors')) {
      contraindications.push({
        treatment: 'ACE Inhibitor',
        reason: 'Patient has documented allergy to ACE inhibitors',
        alternative: 'Consider ARB (Angiotensin Receptor Blocker)'
      });
    }

    if (profile.medicalHistory.includes('kidney_disease')) {
      contraindications.push({
        treatment: 'Metformin',
        reason: 'Kidney disease - risk of lactic acidosis',
        alternative: 'Consider insulin or other diabetes medications'
      });
    }

    return contraindications;
  };

  const identifyDrugInteractions = (currentMeds) => {
    const interactions = [];
    
    if (currentMeds.includes('warfarin') && currentMeds.includes('aspirin')) {
      interactions.push({
        medications: ['Warfarin', 'Aspirin'],
        severity: 'major',
        effect: 'Increased bleeding risk',
        management: 'Monitor INR closely, consider alternative'
      });
    }

    return interactions;
  };

  const generateMonitoringPlan = (condition) => {
    const plans = {
      hypertension: [
        { parameter: 'Blood Pressure', frequency: 'Weekly', target: '<130/80 mmHg', method: 'Home monitoring' },
        { parameter: 'Kidney Function', frequency: 'Every 3 months', target: 'Stable creatinine', method: 'Lab test' },
        { parameter: 'Electrolytes', frequency: 'Every 3 months', target: 'Normal K+, Na+', method: 'Lab test' }
      ],
      diabetes_t2: [
        { parameter: 'Blood Glucose', frequency: 'Daily', target: '80-130 mg/dL fasting', method: 'Glucometer' },
        { parameter: 'HbA1c', frequency: 'Every 3 months', target: '<7%', method: 'Lab test' },
        { parameter: 'Weight', frequency: 'Weekly', target: 'Stable or losing', method: 'Scale' }
      ],
      anxiety: [
        { parameter: 'Anxiety Level', frequency: 'Daily', target: 'Decreasing trend', method: 'GAD-7 scale' },
        { parameter: 'Sleep Quality', frequency: 'Daily', target: '7-9 hours', method: 'Sleep diary' },
        { parameter: 'Side Effects', frequency: 'Weekly', target: 'Minimal/tolerable', method: 'Self-report' }
      ]
    };

    return plans[condition.id] || [];
  };

  const generateExpectedOutcomes = (condition) => {
    const outcomes = {
      hypertension: [
        { timeframe: '2-4 weeks', outcome: 'Initial blood pressure reduction (5-10 mmHg)' },
        { timeframe: '6-8 weeks', outcome: 'Target blood pressure achieved (<130/80)' },
        { timeframe: '3 months', outcome: 'Sustained blood pressure control, reduced cardiovascular risk' }
      ],
      diabetes_t2: [
        { timeframe: '2-4 weeks', outcome: 'Improved fasting glucose levels' },
        { timeframe: '6-8 weeks', outcome: 'Better post-meal glucose control' },
        { timeframe: '3 months', outcome: 'HbA1c reduction of 1-2%, weight loss if applicable' }
      ],
      anxiety: [
        { timeframe: '2-4 weeks', outcome: 'Mild reduction in anxiety symptoms' },
        { timeframe: '6-8 weeks', outcome: 'Significant improvement in daily functioning' },
        { timeframe: '3 months', outcome: 'Sustained anxiety management, improved quality of life' }
      ]
    };

    return outcomes[condition.id] || [];
  };

  const generateWarningSigns = (condition) => {
    const signs = {
      hypertension: [
        'Severe headache or dizziness',
        'Chest pain or shortness of breath',
        'Blood pressure >180/120 mmHg',
        'Swelling in legs or feet'
      ],
      diabetes_t2: [
        'Blood sugar >300 mg/dL or <70 mg/dL',
        'Persistent vomiting or inability to eat',
        'Severe dehydration or frequent urination',
        'Ketones in urine (if testing)'
      ],
      anxiety: [
        'Suicidal thoughts or self-harm urges',
        'Severe panic attacks or inability to function',
        'Worsening depression or mood changes',
        'Concerning medication side effects'
      ]
    };

    return signs[condition.id] || [];
  };

  const loadSavedPlans = () => {
    const saved = JSON.parse(localStorage.getItem('savedTreatmentPlans') || '[]');
    setSavedPlans(saved);
  };

  const loadUserProgress = () => {
    // Mock progress data
    const mockProgress = {
      adherence: [
        { date: format(new Date(), 'yyyy-MM-dd'), medications: 0.9, lifestyle: 0.7 },
        { date: format(addDays(new Date(), -1), 'yyyy-MM-dd'), medications: 1.0, lifestyle: 0.8 },
        { date: format(addDays(new Date(), -2), 'yyyy-MM-dd'), medications: 0.8, lifestyle: 0.6 }
      ],
      outcomes: {
        bloodPressure: { current: '125/78', baseline: '145/92', target: '<130/80' },
        symptoms: { current: 3, baseline: 7, target: '<3' },
        qualityOfLife: { current: 7.5, baseline: 5.2, target: '>7' }
      }
    };
    
    setAdherenceData(mockProgress.adherence);
    setTreatmentProgress(mockProgress.outcomes);
  };

  const saveTreatmentPlan = () => {
    if (!treatmentPlan) return;

    const savedPlan = {
      id: `plan_${Date.now()}`,
      ...treatmentPlan,
      savedDate: new Date().toISOString(),
      selectedTreatments,
      userNotes: ''
    };

    const updated = [savedPlan, ...savedPlans.slice(0, 9)];
    setSavedPlans(updated);
    localStorage.setItem('savedTreatmentPlans', JSON.stringify(updated));
  };

  const toggleTreatmentSelection = (treatmentId) => {
    setSelectedTreatments(prev => 
      prev.includes(treatmentId)
        ? prev.filter(id => id !== treatmentId)
        : [...prev, treatmentId]
    );
  };

  const getEffectivenessColor = (effectiveness) => {
    if (effectiveness >= 0.8) return 'text-green-600 bg-green-50 border-green-200';
    if (effectiveness >= 0.6) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getCostColor = (cost) => {
    if (cost <= 50) return 'text-green-600';
    if (cost <= 150) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getTreatmentIcon = (type) => {
    switch (type) {
      case 'medication': return Pill;
      case 'therapy': return Brain;
      case 'lifestyle': return Heart;
      case 'monitoring': return Activity;
      case 'surgery': return Stethoscope;
      default: return Shield;
    }
  };

  // Render treatment overview
  const renderOverview = () => (
    <div className="space-y-6">
      {/* Plan Summary */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Treatment Plan Overview</h3>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">AI Confidence:</span>
            <div className="flex items-center space-x-2">
              <div className="w-24 bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${(treatmentPlan?.confidence || 0) * 100}%` }}
                ></div>
              </div>
              <span className="text-sm font-medium text-gray-900">
                {Math.round((treatmentPlan?.confidence || 0) * 100)}%
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <Stethoscope className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <h4 className="font-semibold text-blue-900">{treatmentPlan?.condition.name}</h4>
            <p className="text-blue-700 text-sm">{treatmentPlan?.condition.category}</p>
          </div>
          
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <Clock className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <h4 className="font-semibold text-green-900">Plan Duration</h4>
            <p className="text-green-700 text-sm">{treatmentPlan?.planDuration}</p>
          </div>
          
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <Target className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <h4 className="font-semibold text-purple-900">Treatment Goals</h4>
            <p className="text-purple-700 text-sm">Symptom control & improved QoL</p>
          </div>
        </div>

        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-start space-x-3">
            <Lightbulb className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-yellow-900 mb-1">Personalized for You</h4>
              <p className="text-yellow-800 text-sm">
                This treatment plan has been tailored based on your age ({userProfile.age}), 
                medical history, current medications, and treatment preferences.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Treatments */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Recommended Treatments</h3>
        <div className="space-y-4">
          {treatmentPlan?.primaryTreatments.map((treatment) => {
            const Icon = getTreatmentIcon(treatment.type);
            const isSelected = selectedTreatments.includes(treatment.id);
            
            return (
              <div key={treatment.id} className={`border rounded-lg p-4 transition-all duration-200 ${
                isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
              }`}>
                <div className="flex items-start space-x-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    isSelected ? 'bg-blue-100' : 'bg-gray-100'
                  }`}>
                    <Icon className={`w-5 h-5 ${isSelected ? 'text-blue-600' : 'text-gray-600'}`} />
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">{treatment.name}</h4>
                        <p className="text-gray-600 text-sm mb-2">{treatment.description || treatment.dosage}</p>
                        
                        {treatment.effectiveness && (
                          <div className="flex items-center space-x-4 text-sm">
                            <div className="flex items-center space-x-2">
                              <span className="text-gray-600">Effectiveness:</span>
                              <span className={`px-2 py-1 rounded-full border text-xs font-medium ${
                                getEffectivenessColor(treatment.effectiveness)
                              }`}>
                                {Math.round(treatment.effectiveness * 100)}%
                              </span>
                            </div>
                            
                            {treatment.cost && (
                              <div className="flex items-center space-x-2">
                                <span className="text-gray-600">Cost:</span>
                                <span className={`font-medium ${getCostColor(treatment.cost.monthly)}`}>
                                  ${treatment.cost.monthly}/month
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setShowDetails(prev => ({ 
                            ...prev, 
                            [treatment.id]: !prev[treatment.id] 
                          }))}
                          className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
                        >
                          {showDetails[treatment.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        
                        <button
                          onClick={() => toggleTreatmentSelection(treatment.id)}
                          className={`px-3 py-1 rounded-full text-sm font-medium transition-colors duration-200 ${
                            isSelected
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Select'}
                        </button>
                      </div>
                    </div>

                    {showDetails[treatment.id] && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {treatment.instructions && (
                            <div>
                              <h5 className="font-medium text-gray-700 mb-2">Instructions</h5>
                              <p className="text-gray-600 text-sm">{treatment.instructions}</p>
                            </div>
                          )}
                          
                          {treatment.sideEffects && (
                            <div>
                              <h5 className="font-medium text-gray-700 mb-2">Possible Side Effects</h5>
                              <ul className="text-gray-600 text-sm space-y-1">
                                {treatment.sideEffects.map((effect, index) => (
                                  <li key={index} className="flex items-center space-x-2">
                                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                                    <span className="capitalize">{effect.replace('_', ' ')}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {treatment.monitoring && (
                            <div>
                              <h5 className="font-medium text-gray-700 mb-2">Required Monitoring</h5>
                              <ul className="text-gray-600 text-sm space-y-1">
                                {treatment.monitoring.map((item, index) => (
                                  <li key={index} className="flex items-center space-x-2">
                                    <Activity className="w-3 h-3 text-blue-500" />
                                    <span className="capitalize">{item.replace('_', ' ')}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {treatment.alternatives && (
                            <div>
                              <h5 className="font-medium text-gray-700 mb-2">Alternatives</h5>
                              <ul className="text-gray-600 text-sm space-y-1">
                                {treatment.alternatives.map((alt, index) => (
                                  <li key={index} className="flex items-center space-x-2">
                                    <ArrowRight className="w-3 h-3 text-gray-400" />
                                    <span>{alt}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Alternative Treatments */}
      {treatmentPlan?.alternativeTreatments && treatmentPlan.alternativeTreatments.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Alternative Options</h3>
          <div className="space-y-3">
            {treatmentPlan.alternativeTreatments.map((treatment) => {
              const Icon = getTreatmentIcon(treatment.type);
              
              return (
                <div key={treatment.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-start space-x-3">
                    <Icon className="w-5 h-5 text-gray-600 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{treatment.name}</h4>
                      <p className="text-gray-600 text-sm mb-2">{treatment.reasoning}</p>
                      <div className="flex items-center space-x-4 text-sm">
                        <span className="text-gray-600">
                          Effectiveness: {Math.round(treatment.effectiveness * 100)}%
                                                <span className="text-gray-600">
                          Effectiveness: {Math.round(treatment.effectiveness * 100)}%
                        </span>
                        {treatment.cost && (
                          <span className={`font-medium ${getCostColor(treatment.cost.monthly)}`}>
                            ${treatment.cost.monthly}/month
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expected Outcomes */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Expected Outcomes</h3>
        <div className="space-y-4">
          {treatmentPlan?.expectedOutcomes.map((outcome, index) => (
            <div key={index} className="flex items-start space-x-4">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-medium text-blue-600">{index + 1}</span>
              </div>
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="font-medium text-gray-900">{outcome.timeframe}</span>
                </div>
                <p className="text-gray-700">{outcome.outcome}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Warning Signs */}
      {treatmentPlan?.warningSigns && treatmentPlan.warningSigns.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-semibold text-red-900 mb-3">Warning Signs - Seek Immediate Medical Attention</h3>
              <ul className="space-y-2">
                {treatmentPlan.warningSigns.map((sign, index) => (
                  <li key={index} className="flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full mt-2 flex-shrink-0"></span>
                    <span className="text-red-800">{sign}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Render medications tab
  const renderMedications = () => (
    <div className="space-y-6">
      {/* Current Medications */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Prescribed Medications</h3>
        
        {selectedTreatments.length === 0 ? (
          <div className="text-center py-8">
            <Pill className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No medications selected yet</p>
            <button
              onClick={() => setActiveTab('overview')}
              className="mt-2 text-blue-600 hover:text-blue-800 font-medium"
            >
              Go back to select treatments
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {treatmentPlan?.primaryTreatments
              .filter(treatment => selectedTreatments.includes(treatment.id) && treatment.type === 'medication')
              .map((medication) => (
                <div key={medication.id} className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900">{medication.name}</h4>
                      <p className="text-gray-600">{medication.dosage}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-600 mb-1">Monthly Cost</div>
                      <div className="font-semibold text-gray-900">
                        ${medication.cost.insurance} <span className="text-gray-500">with insurance</span>
                      </div>
                      <div className="text-sm text-gray-500">${medication.cost.monthly} without</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Instructions */}
                    <div>
                      <h5 className="font-medium text-gray-700 mb-2">Taking Instructions</h5>
                      <p className="text-gray-600 text-sm">{medication.instructions}</p>
                      {medication.timeToEffect && (
                        <p className="text-blue-600 text-sm mt-2">
                          <Clock className="w-4 h-4 inline mr-1" />
                          Effects expected in {medication.timeToEffect}
                        </p>
                      )}
                    </div>

                    {/* Side Effects */}
                    <div>
                      <h5 className="font-medium text-gray-700 mb-2">Common Side Effects</h5>
                      <ul className="text-gray-600 text-sm space-y-1">
                        {medication.sideEffects.map((effect, index) => (
                          <li key={index} className="flex items-center space-x-2">
                            <span className="w-1 h-1 bg-yellow-500 rounded-full"></span>
                            <span className="capitalize">{effect.replace('_', ' ')}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Monitoring */}
                    <div>
                      <h5 className="font-medium text-gray-700 mb-2">Required Monitoring</h5>
                      <ul className="text-gray-600 text-sm space-y-1">
                        {medication.monitoring.map((item, index) => (
                          <li key={index} className="flex items-center space-x-2">
                            <Activity className="w-3 h-3 text-blue-500" />
                            <span className="capitalize">{item.replace('_', ' ')}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Reminders */}
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <Bell className="w-4 h-4 text-blue-600" />
                      <span className="font-medium text-blue-900">Medication Reminders</span>
                    </div>
                    <p className="text-blue-800 text-sm mb-3">
                      Set up reminders to take your medication consistently for best results.
                    </p>
                    <div className="flex space-x-2">
                      <button className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors duration-200">
                        Set Reminder
                      </button>
                      <button className="px-3 py-1 bg-white border border-blue-300 text-blue-600 rounded text-sm hover:bg-blue-50 transition-colors duration-200">
                        Add to Calendar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Drug Interactions */}
      {treatmentPlan?.interactions && treatmentPlan.interactions.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-6 h-6 text-yellow-600 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-semibold text-yellow-900 mb-3">Potential Drug Interactions</h3>
              <div className="space-y-3">
                {treatmentPlan.interactions.map((interaction, index) => (
                  <div key={index} className="p-3 bg-white rounded border border-yellow-300">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        interaction.severity === 'major' ? 'bg-red-100 text-red-800' :
                        interaction.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {interaction.severity} interaction
                      </span>
                    </div>
                    <p className="font-medium text-gray-900 mb-1">
                      {interaction.medications.join(' + ')}
                    </p>
                    <p className="text-gray-700 text-sm mb-2">{interaction.effect}</p>
                    <p className="text-blue-700 text-sm font-medium">
                      Management: {interaction.management}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pharmacy Integration */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Pharmacy Services</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
            <MapPin className="w-6 h-6 text-blue-600 mb-2" />
            <h4 className="font-medium text-gray-900">Find Nearby Pharmacy</h4>
            <p className="text-gray-600 text-sm">Locate pharmacies that accept your insurance</p>
          </div>
          
          <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
            <Phone className="w-6 h-6 text-green-600 mb-2" />
            <h4 className="font-medium text-gray-900">Prescription Delivery</h4>
            <p className="text-gray-600 text-sm">Get medications delivered to your home</p>
          </div>
          
          <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
            <Smartphone className="w-6 h-6 text-purple-600 mb-2" />
            <h4 className="font-medium text-gray-900">Prescription Savings</h4>
            <p className="text-gray-600 text-sm">Find discounts and generic alternatives</p>
          </div>
        </div>
      </div>
    </div>
  );

  // Render lifestyle tab
  const renderLifestyle = () => (
    <div className="space-y-6">
      {/* Lifestyle Interventions */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Lifestyle Recommendations</h3>
        
        {treatmentPlan?.primaryTreatments
          .filter(treatment => treatment.type === 'lifestyle')
          .map((lifestyle) => (
            <div key={lifestyle.id} className="mb-6">
              <div className="flex items-center space-x-3 mb-4">
                <Heart className="w-6 h-6 text-red-500" />
                <h4 className="text-lg font-semibold text-gray-900">{lifestyle.name}</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h5 className="font-medium text-gray-700 mb-3">Recommended Changes</h5>
                  <ul className="space-y-2">
                    {lifestyle.components.map((component, index) => (
                      <li key={index} className="flex items-start space-x-3">
                        <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">{component}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <h5 className="font-medium text-gray-700 mb-3">Implementation Timeline</h5>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <Calendar className="w-4 h-4 text-blue-500" />
                      <span className="text-gray-700">Start: {lifestyle.timeline}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Target className="w-4 h-4 text-purple-500" />
                      <span className="text-gray-700">
                        Expected effectiveness: {Math.round(lifestyle.effectiveness * 100)}%
                      </span>
                    </div>
                    {lifestyle.cost && (
                      <div className="flex items-center space-x-3">
                        <span className="w-4 h-4 text-green-500">$</span>
                        <span className="text-gray-700">
                          Cost: ${lifestyle.cost.monthly}/month
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

        {/* Supportive Therapies */}
        {treatmentPlan?.supportiveTherapies && (
          <div className="mt-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Supportive Therapies</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {treatmentPlan.supportiveTherapies.map((therapy) => (
                <div key={therapy.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Brain className="w-5 h-5 text-purple-600" />
                    <h5 className="font-medium text-gray-900">{therapy.name}</h5>
                  </div>
                  
                  {therapy.activities && (
                    <div className="mb-3">
                      <p className="text-sm text-gray-600 mb-2">Activities:</p>
                      <ul className="text-sm text-gray-700 space-y-1">
                        {therapy.activities.map((activity, index) => (
                          <li key={index} className="flex items-center space-x-2">
                            <span className="w-1 h-1 bg-purple-400 rounded-full"></span>
                            <span>{activity}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {therapy.frequency && (
                    <p className="text-sm text-gray-600">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {therapy.frequency}
                    </p>
                  )}
                  
                  {therapy.effectiveness && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Effectiveness</span>
                        <span className="font-medium">{Math.round(therapy.effectiveness * 100)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                        <div 
                          className="bg-purple-600 h-1.5 rounded-full"
                          style={{ width: `${therapy.effectiveness * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Habit Tracking */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Habit Tracker</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-green-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-green-900">Exercise</span>
              <span className="text-2xl font-bold text-green-600">85%</span>
            </div>
            <div className="w-full bg-green-200 rounded-full h-2">
              <div className="bg-green-600 h-2 rounded-full" style={{ width: '85%' }}></div>
            </div>
            <p className="text-green-700 text-sm mt-1">6 days this week</p>
          </div>
          
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-blue-900">Diet</span>
              <span className="text-2xl font-bold text-blue-600">72%</span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: '72%' }}></div>
            </div>
            <p className="text-blue-700 text-sm mt-1">5 days this week</p>
          </div>
          
          <div className="p-4 bg-purple-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-purple-900">Sleep</span>
              <span className="text-2xl font-bold text-purple-600">90%</span>
            </div>
            <div className="w-full bg-purple-200 rounded-full h-2">
              <div className="bg-purple-600 h-2 rounded-full" style={{ width: '90%' }}></div>
            </div>
            <p className="text-purple-700 text-sm mt-1">7-8 hours daily</p>
          </div>
        </div>
      </div>

      {/* Resources */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Educational Resources</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
            <Video className="w-6 h-6 text-red-600 mb-2" />
            <h4 className="font-medium text-gray-900">Exercise Videos</h4>
            <p className="text-gray-600 text-sm">Safe exercises for your condition</p>
          </div>
          
          <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
            <FileText className="w-6 h-6 text-blue-600 mb-2" />
            <h4 className="font-medium text-gray-900">Nutrition Guide</h4>
            <p className="text-gray-600 text-sm">Meal plans and healthy recipes</p>
          </div>
          
          <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
            <Users className="w-6 h-6 text-green-600 mb-2" />
            <h4 className="font-medium text-gray-900">Support Groups</h4>
            <p className="text-gray-600 text-sm">Connect with others on similar journeys</p>
          </div>
          
          <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
            <Smartphone className="w-6 h-6 text-purple-600 mb-2" />
            <h4 className="font-medium text-gray-900">Mobile Apps</h4>
            <p className="text-gray-600 text-sm">Recommended tracking and wellness apps</p>
          </div>
        </div>
      </div>
    </div>
  );

  // Render monitoring tab
  const renderMonitoring = () => (
    <div className="space-y-6">
      {/* Monitoring Schedule */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Monitoring Schedule</h3>
        
        <div className="space-y-4">
          {treatmentPlan?.monitoring.map((item, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <Activity className="w-5 h-5 text-blue-600" />
                  <h4 className="font-medium text-gray-900">{item.parameter}</h4>
                </div>
                <span className="text-sm text-gray-600">{item.frequency}</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Target: </span>
                  <span className="font-medium text-gray-900">{item.target}</span>
                </div>
                <div>
                  <span className="text-gray-600">Method: </span>
                  <span className="text-gray-700">{item.method}</span>
                </div>
                <div>
                  <button className="text-blue-600 hover:text-blue-800 font-medium">
                    Log Reading
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Progress Charts */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Progress Tracking</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Treatment Adherence Chart */}
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Treatment Adherence</h4>
            <div className="h-64">
              <Line
                data={{
                  labels: adherenceData.map(d => format(parseISO(d.date), 'MM/dd')),
                  datasets: [
                    {
                      label: 'Medications',
                      data: adherenceData.map(d => d.medications * 100),
                      borderColor: 'rgb(59, 130, 246)',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      fill: true
                    },
                    {
                      label: 'Lifestyle',
                      data: adherenceData.map(d => d.lifestyle * 100),
                      borderColor: 'rgb(34, 197, 94)',
                      backgroundColor: 'rgba(34, 197, 94, 0.1)',
                      fill: true
                    }
                  ]
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: {
                      beginAtZero: true,
                      max: 100,
                      title: {
                        display: true,
                        text: 'Adherence %'
                      }
                    }
                  }
                }}
              />
            </div>
          </div>

          {/* Outcome Metrics */}
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Key Outcomes</h4>
            <div className="space-y-4">
              {Object.entries(treatmentProgress).map(([key, value]) => (
                <div key={key} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-gray-900 capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    <span className="text-lg font-bold text-gray-900">{value.current}</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    <span>Baseline: {value.baseline}</span>
                    <span className="mx-2">•</span>
                    <span>Target: {value.target}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Reminders */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Upcoming Reminders</h3>
        
        <div className="space-y-3">
          <div className="flex items-center space-x-4 p-3 bg-blue-50 rounded-lg">
            <Bell className="w-5 h-5 text-blue-600" />
            <div className="flex-1">
              <p className="font-medium text-blue-900">Take morning medication</p>
              <p className="text-blue-700 text-sm">Lisinopril 10mg - Due in 30 minutes</p>
            </div>
            <button className="text-blue-600 hover:text-blue-800 font-medium text-sm">
              Mark Done
            </button>
          </div>
          
          <div className="flex items-center space-x-4 p-3 bg-green-50 rounded-lg">
            <Activity className="w-5 h-5 text-green-600" />
            <div className="flex-1">
              <p className="font-medium text-green-900">Blood pressure check</p>
              <p className="text-green-700 text-sm">Evening reading - Due at 7:00 PM</p>
            </div>
            <button className="text-green-600 hover:text-green-800 font-medium text-sm">
              Log Reading
            </button>
          </div>
          
          <div className="flex items-center space-x-4 p-3 bg-purple-50 rounded-lg">
            <Calendar className="w-5 h-5 text-purple-600" />
            <div className="flex-1">
              <p className="font-medium text-purple-900">Doctor appointment</p>
              <p className="text-purple-700 text-sm">Follow-up visit - Tomorrow at 10:00 AM</p>
            </div>
            <button className="text-purple-600 hover:text-purple-800 font-medium text-sm">
              View Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Render progress tab
  const renderProgress = () => (
    <div className="space-y-6">
      {/* Progress Summary */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Treatment Progress Summary</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <TrendingUp className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-green-900">78%</div>
            <div className="text-green-700 text-sm">Overall Progress</div>
          </div>
          
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <Target className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-blue-900">6/8</div>
            <div className="text-blue-700 text-sm">Goals Achieved</div>
          </div>
          
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <Award className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-purple-900">45</div>
            <div className="text-purple-700 text-sm">Days on Treatment</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Progress Chart */}
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Symptom Improvement</h4>
            <div className="h-48">
              <Line
                data={{
                  labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
                  datasets: [{
                    label: 'Symptom Severity',
                    data: [8, 7, 6, 5, 4, 3],
                    borderColor: 'rgb(239, 68, 68)',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    fill: true
                  }]
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: {
                      beginAtZero: true,
                      max: 10,
                      title: {
                        display: true,
                        text: 'Severity (1-10)'
                      }
                    }
                  }
                }}
              />
            </div>
          </div>

          {/* Milestones */}
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Treatment Milestones</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="text-gray-700">Started treatment plan</span>
                <span className="text-gray-500 text-sm ml-auto">Day 1</span>
              </div>
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="text-gray-700">First symptom improvement</span>
                <span className="text-gray-500 text-sm ml-auto">Day 14</span>
              </div>
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="text-gray-700">Medication adjustment</span>
                <span className="text-gray-500 text-sm ml-auto">Day 21</span>
              </div>
              <div className="flex items-center space-x-3">
                <Clock className="w-5 h-5 text-blue-500" />
                <span className="text-gray-700">Target outcome expected</span>
                <span className="text-gray-500 text-sm ml-auto">Day 84</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Side Effects Tracking */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Side Effects & Tolerability</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-700 mb-3">Reported Side Effects</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2 bg-yellow-50 rounded">
                <span className="text-gray-700">Mild dizziness</span>
                <span className="text-yellow-600 text-sm">Days 3-7</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-green-50 rounded">
                <span className="text-gray-700">Improved energy</span>
                <span className="text-green-600 text-sm">Day 10+</span>
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-700 mb-3">Treatment Satisfaction</h4>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Effectiveness</span>
                  <span>8/10</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-green-600 h-2 rounded-full" style={{ width: '80%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Tolerability</span>
                  <span>7/10</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: '70%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Convenience</span>
                  <span>9/10</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-purple-600 h-2 rounded-full" style={{ width: '90%' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Next Steps */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-start space-x-3">
          <Lightbulb className="w-6 h-6 text-blue-600 flex-shrink-0" />
          <div>
            <h3 className="text-lg font-semibold text-blue-900 mb-2">Next Steps & Recommendations</h3>
            <ul className="space-y-2 text-blue-800">
              <li className="flex items-center space-x-2">
                <ArrowRight className="w-4 h-4" />
                <span>Continue current medication regimen - showing good response</span>
              </li>
              <li className="flex items-center space-x-2">
                <ArrowRight className="w-4 h-4" />
                <span>Schedule follow-up appointment in 4 weeks</span>
              </li>
              <li className="flex items-center space-x-2">
                <ArrowRight className="w-4 h-4" />
                <span>Consider gradual increase in exercise intensity</span>
              </li>
              <li className="flex items-center space-x-2">
                <ArrowRight className="w-4 h-4" />
                <span>Monitor for any new symptoms or side effects</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  // Render main component
  const renderMainContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">
              {analyzing ? 'Analyzing your condition and generating personalized recommendations...' : 'Loading treatment recommendations...'}
            </p>
          </div>
        </div>
      );
    }

        if (!treatmentPlan) {
      return (
        <div className="max-w-4xl mx-auto text-center py-12">
          <div className="bg-white rounded-lg border border-gray-200 p-12">
            <Stethoscope className="w-16 h-16 text-gray-400 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Get Personalized Treatment Recommendations
            </h2>
            <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
              Our AI analyzes your symptoms, medical history, and preferences to provide 
              evidence-based treatment recommendations tailored specifically for you.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="p-4 bg-blue-50 rounded-lg">
                <Brain className="w-8 h-8 text-blue-600 mx-auto mb-3" />
                <h3 className="font-semibold text-blue-900 mb-2">AI-Powered Analysis</h3>
                <p className="text-blue-800 text-sm">
                  Advanced algorithms analyze medical literature and guidelines
                </p>
              </div>
              
              <div className="p-4 bg-green-50 rounded-lg">
                <Target className="w-8 h-8 text-green-600 mx-auto mb-3" />
                <h3 className="font-semibold text-green-900 mb-2">Personalized Plans</h3>
                <p className="text-green-800 text-sm">
                  Treatments customized to your specific needs and preferences
                </p>
              </div>
              
              <div className="p-4 bg-purple-50 rounded-lg">
                <Activity className="w-8 h-8 text-purple-600 mx-auto mb-3" />
                <h3 className="font-semibold text-purple-900 mb-2">Progress Tracking</h3>
                <p className="text-purple-800 text-sm">
                  Monitor your improvement and adjust treatments as needed
                </p>
              </div>
            </div>

            {/* Condition Selection */}
            <div className="text-left mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Select your condition to get started:
              </label>
              <select
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Choose a condition...</option>
                {medicalConditions.map((condition) => (
                  <option key={condition.id} value={condition.id}>
                    {condition.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => selectedCondition && generateTreatmentPlan(selectedCondition)}
              disabled={!selectedCondition || loading}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 font-medium"
            >
              Generate Treatment Plan
            </button>

            <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div className="text-left">
                  <h4 className="font-medium text-yellow-900 mb-1">Important Notice</h4>
                  <p className="text-yellow-800 text-sm">
                    These recommendations are for educational purposes and should not replace 
                    professional medical advice. Always consult with your healthcare provider 
                    before starting any new treatment.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Render tabs content
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'medications':
        return renderMedications();
      case 'lifestyle':
        return renderLifestyle();
      case 'monitoring':
        return renderMonitoring();
      case 'progress':
        return renderProgress();
      default:
        return renderOverview();
    }
  };

  // Main render
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Treatment Recommendations</h1>
              <p className="text-gray-600 mt-1">
                {treatmentPlan 
                  ? `Personalized treatment plan for ${treatmentPlan.condition.name}`
                  : 'AI-powered treatment recommendations tailored for you'
                }
              </p>
            </div>

            {treatmentPlan && (
              <div className="flex items-center space-x-4">
                <button
                  onClick={saveTreatmentPlan}
                  className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                >
                  <Bookmark className="w-4 h-4 mr-2" />
                  Save Plan
                </button>
                
                <button
                  onClick={() => {
                    const planData = JSON.stringify(treatmentPlan, null, 2);
                    const blob = new Blob([planData], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `treatment_plan_${format(new Date(), 'yyyy-MM-dd')}.json`;
                    link.click();
                  }}
                  className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </button>
                
                <button
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: 'Treatment Plan',
                        text: `Treatment recommendations for ${treatmentPlan.condition.name}`,
                        url: window.location.href
                      });
                    } else {
                      navigator.clipboard.writeText(window.location.href);
                      alert('Link copied to clipboard!');
                    }
                  }}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      {treatmentPlan && (
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex space-x-8">
              {[
                { id: 'overview', name: 'Overview', icon: Stethoscope },
                { id: 'medications', name: 'Medications', icon: Pill },
                { id: 'lifestyle', name: 'Lifestyle', icon: Heart },
                { id: 'monitoring', name: 'Monitoring', icon: Activity },
                { id: 'progress', name: 'Progress', icon: TrendingUp }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 flex items-center space-x-2 ${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderMainContent()}
      </div>

      {/* Quick Actions Sidebar */}
      {treatmentPlan && (
        <div className="fixed bottom-4 right-4 z-10">
          <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-4 max-w-sm">
            <h4 className="font-medium text-gray-900 mb-3">Quick Actions</h4>
            <div className="space-y-2">
              <Link
                to="/user/ai-consultation"
                className="flex items-center p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors duration-200"
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                <span className="text-sm">Discuss with AI Doctor</span>
              </Link>
              
              <Link
                to="/user/appointments"
                className="flex items-center p-2 text-green-600 hover:bg-green-50 rounded transition-colors duration-200"
              >
                <Calendar className="w-4 h-4 mr-2" />
                <span className="text-sm">Book Appointment</span>
              </Link>
              
              <Link
                to="/user/find-hospitals"
                className="flex items-center p-2 text-purple-600 hover:bg-purple-50 rounded transition-colors duration-200"
              >
                <MapPin className="w-4 h-4 mr-2" />
                <span className="text-sm">Find Healthcare</span>
              </Link>
              
              <button
                onClick={() => setNotifications(!notifications)}
                className={`w-full flex items-center p-2 rounded transition-colors duration-200 ${
                  notifications ? 'text-blue-600 hover:bg-blue-50' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {notifications ? <Bell className="w-4 h-4 mr-2" /> : <BellOff className="w-4 h-4 mr-2" />}
                <span className="text-sm">
                  {notifications ? 'Disable Reminders' : 'Enable Reminders'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Notice */}
      <div className="fixed bottom-4 left-4 bg-red-600 text-white p-3 rounded-lg shadow-lg max-w-xs z-10">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <div>
            <p className="font-medium text-sm">Emergency?</p>
            <p className="text-xs opacity-90">Call 911 or go to ER immediately</p>
          </div>
          <button
            onClick={() => window.open('tel:911')}
            className="px-2 py-1 bg-white text-red-600 rounded text-xs font-medium hover:bg-gray-100 transition-colors duration-200"
          >
            Call
          </button>
        </div>
      </div>
    </div>
  );
};

export default TreatmentRecommendation;

