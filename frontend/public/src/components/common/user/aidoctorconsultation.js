// frontend/src/components/user/AIDoctorConsultation.js

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  Send,
  Mic,
  MicOff,
  Camera,
  Video,
  VideoOff,
  Phone,
  PhoneOff,
  FileText,
  Image,
  Paperclip,
  Download,
  Upload,
  Save,
  Share2,
  Copy,
  MoreVertical,
  X,
  Check,
  AlertTriangle,
  Info,
  HelpCircle,
  Settings,
  User,
  Bot,
  Heart,
  Activity,
  Thermometer,
  Scale,
  Eye,
  Brain,
  Stethoscope,
  Pill,
  Syringe,
  Clipboard,
  Calendar,
  Clock,
  Star,
  TrendingUp,
  Shield,
  Zap,
  Target,
  Award,
  BookOpen,
  Search,
  Filter,
  RefreshCw,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Edit,
  Trash2,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  PlayCircle,
  PauseCircle,
  StopCircle,
  Loader,
  CheckCircle,
  XCircle,
  AlertCircle,
  Lightbulb,
  Database,
  Cpu,
  Wifi,
  WifiOff,
  Battery,
  Signal,
  Bluetooth,
  Monitor,
  Smartphone,
  Tablet,
  MapPin,
  Navigation,
  Home,
  Building,
  CreditCard,
  DollarSign
} from 'lucide-react';
import { format, isToday, isYesterday, parseISO, differenceInMinutes } from 'date-fns';

const AIDoctorConsultation = () => {
  const { user } = useAuth();
  
  // State management
  const [consultationHistory, setConsultationHistory] = useState([]);
  const [currentConsultation, setCurrentConsultation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [aiStatus, setAiStatus] = useState('online');
  
  // Consultation state
  const [consultationStep, setConsultationStep] = useState('symptoms'); // symptoms, analysis, recommendations, appointment
  const [symptoms, setSymptoms] = useState([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [symptomSeverity, setSymptomSeverity] = useState({});
  const [symptomDuration, setSymptomDuration] = useState({});
  const [personalInfo, setPersonalInfo] = useState({
    age: user?.age || '',
    gender: user?.gender || '',
    weight: '',
    height: '',
    medicalHistory: [],
    allergies: [],
    currentMedications: []
  });
  
  // AI Analysis results
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [riskLevel, setRiskLevel] = useState('low');
  const [confidence, setConfidence] = useState(0);
  
  // UI State
  const [activeTab, setActiveTab] = useState('chat');
  const [showSymptomChecker, setShowSymptomChecker] = useState(false);
  const [showPersonalInfo, setShowPersonalInfo] = useState(false);
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  
  // Refs
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const videoRef = useRef(null);

  // Initialize component
  useEffect(() => {
    initializeConsultation();
    loadConsultationHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeConsultation = () => {
    setLoading(true);
    
    // Initialize with welcome message
    const welcomeMessage = {
      id: 1,
      type: 'ai',
      content: `Hello ${user?.name || 'there'}! I'm your AI Health Assistant. I'm here to help you understand your symptoms and provide preliminary health guidance.

**What I can help you with:**
• Symptom analysis and possible causes
• General health recommendations
• When to seek medical care
• Find nearby healthcare facilities
• Connect you with real doctors

**Important:** I provide information for educational purposes only and cannot replace professional medical advice.

How are you feeling today? What symptoms would you like to discuss?`,
      timestamp: new Date().toISOString(),
      confidence: 1.0,
      category: 'welcome'
    };

    setMessages([welcomeMessage]);
    setCurrentConsultation({
      id: Date.now(),
      startTime: new Date().toISOString(),
      status: 'active',
      type: 'ai-consultation'
    });
    
    setLoading(false);
  };

  const loadConsultationHistory = async () => {
    try {
      // Mock consultation history
      const mockHistory = [
        {
          id: 1,
          date: new Date(Date.now() - 86400000).toISOString(),
          symptoms: ['Headache', 'Fatigue'],
          diagnosis: 'Tension headache',
          recommendations: ['Rest', 'Hydration', 'Over-the-counter pain relief'],
          status: 'completed',
          followUpNeeded: false
        },
        {
          id: 2,
          date: new Date(Date.now() - 259200000).toISOString(),
          symptoms: ['Cough', 'Sore throat'],
          diagnosis: 'Upper respiratory infection',
          recommendations: ['Rest', 'Warm liquids', 'See doctor if symptoms worsen'],
          status: 'completed',
          followUpNeeded: true
        }
      ];
      
      setConsultationHistory(mockHistory);
    } catch (error) {
      console.error('Error loading consultation history:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || sending) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setSending(true);
    setIsTyping(true);

    try {
      // Simulate AI processing
      setTimeout(async () => {
        const aiResponse = await generateAIResponse(inputMessage);
        setMessages(prev => [...prev, aiResponse]);
        setIsTyping(false);
        setSending(false);
        
        // Process response for symptoms and analysis
        await processAIResponse(aiResponse);
      }, 1500 + Math.random() * 1500);
    } catch (error) {
      console.error('Error sending message:', error);
      setSending(false);
      setIsTyping(false);
    }
  };

  const generateAIResponse = async (userInput) => {
    const lowerInput = userInput.toLowerCase();
    let response = '';
    let confidence = 0.8;
    let category = 'general';
    
    // Symptom-related responses
    if (lowerInput.includes('headache') || lowerInput.includes('head pain')) {
      response = `I understand you're experiencing headaches. Let me help you analyze this symptom.

**Questions to better understand your headache:**
1. Where exactly is the pain located? (forehead, temples, back of head, etc.)
2. How would you rate the pain on a scale of 1-10?
3. How long have you been experiencing this?
4. Is it constant or does it come and go?
5. What makes it better or worse?

**Possible causes of headaches:**
• **Tension headaches** - Most common, often caused by stress or muscle tension
• **Migraines** - Usually one-sided, may include nausea or light sensitivity
• **Cluster headaches** - Severe pain around one eye
• **Sinus headaches** - Associated with sinus congestion

**When to seek immediate care:**
⚠️ Sudden, severe headache unlike any you've had before
⚠️ Headache with fever, stiff neck, confusion
⚠️ Headache after a head injury
⚠️ Headache with vision changes or weakness

Would you like to provide more details about your headache so I can give more specific guidance?`;
      confidence = 0.9;
      category = 'symptom_analysis';
    }
    else if (lowerInput.includes('fever') || lowerInput.includes('temperature')) {
      response = `Fever can be concerning, and I'm here to help you understand what it might mean.

**About your fever:**
• What's your current temperature?
• How long have you had the fever?
• Any other symptoms accompanying the fever?

**Fever classifications:**
• **Low-grade**: 99-100.4°F (37.2-38°C)
• **Moderate**: 100.4-102.2°F (38-39°C)  
• **High**: 102.2-104°F (39-40°C)
• **Very high**: Above 104°F (40°C)

**Common causes:**
• Viral infections (cold, flu)
• Bacterial infections
• Inflammatory conditions
• Medication reactions

**When to seek immediate care:**
🚨 Temperature above 103°F (39.4°C)
🚨 Fever with difficulty breathing
🚨 Severe headache with fever
🚨 Persistent vomiting
🚨 Signs of dehydration

**Self-care measures:**
• Rest and stay hydrated
• Use acetaminophen or ibuprofen as directed
• Cool compress on forehead
• Light clothing and cool environment

Please monitor your temperature and symptoms closely. If you're concerned or symptoms worsen, consider contacting a healthcare provider.`;
      confidence = 0.92;
      category = 'symptom_analysis';
    }
    else if (lowerInput.includes('chest pain') || lowerInput.includes('heart')) {
      response = `Chest pain is a symptom that requires careful evaluation. I want to help you understand what you're experiencing.

**⚠️ IMPORTANT: If you're having severe chest pain, especially with shortness of breath, sweating, nausea, or pain radiating to your arm, jaw, or back, please call emergency services immediately.**

**For non-emergency chest pain, let's gather more information:**
1. Where exactly is the pain located?
2. What does it feel like? (sharp, dull, pressure, burning)
3. How long does it last?
4. What triggers it? (movement, breathing, eating)
5. What helps relieve it?

**Possible causes:**
• **Muscle strain** - From exercise or movement
• **Acid reflux** - Burning sensation, often after eating
• **Anxiety** - May include rapid heartbeat, sweating
• **Costochondritis** - Inflammation of chest wall cartilage
• **Respiratory** - Related to coughing or lung irritation

**Serious causes that need immediate attention:**
🚨 Heart attack
🚨 Pulmonary embolism  
🚨 Pneumonia
🚨 Aortic dissection

**When to call 911:**
• Crushing or squeezing chest pain
• Pain with shortness of breath
• Pain radiating to arm, jaw, or back
• Accompanied by sweating, nausea, dizziness

Even if it seems minor, chest pain often warrants medical evaluation. Would you like help finding nearby urgent care or emergency facilities?`;
      confidence = 0.95;
      category = 'urgent_symptom';
    }
    else if (lowerInput.includes('cough') || lowerInput.includes('cold')) {
      response = `Coughing can have many causes. Let me help you understand your symptoms better.

**Tell me more about your cough:**
• Is it dry or producing mucus/phlegm?
• What color is the mucus (if any)?
• How long have you been coughing?
• Any other symptoms? (fever, sore throat, congestion)
• What triggers the cough?

**Types of coughs:**
• **Dry cough** - No mucus, often irritating
• **Productive cough** - Brings up mucus or phlegm
• **Chronic cough** - Lasting more than 8 weeks

**Common causes:**
• **Viral infections** - Cold, flu (most common)
• **Bacterial infections** - May need antibiotics
• **Allergies** - Often with sneezing, runny nose
• **Asthma** - May worsen at night or with activity
• **Acid reflux** - Often worse when lying down

**Home remedies:**
• Stay hydrated (warm liquids help)
• Honey (for ages 1+ years)
• Humidifier or steam from shower
• Rest and avoid irritants

**See a doctor if:**
⚠️ Cough lasts more than 3 weeks
⚠️ Coughing up blood
⚠️ High fever (>101.3°F)
⚠️ Difficulty breathing
⚠️ Chest pain with coughing

Most coughs from viral infections resolve in 7-10 days. Are you experiencing any concerning symptoms along with your cough?`;
      confidence = 0.88;
      category = 'symptom_analysis';
    }
    else if (lowerInput.includes('stomach') || lowerInput.includes('nausea') || lowerInput.includes('vomit')) {
      response = `Stomach issues can be uncomfortable. Let me help you understand what might be causing your symptoms.

**About your stomach symptoms:**
• Are you experiencing nausea, vomiting, or both?
• Any abdominal pain? Where exactly?
• How long have you had these symptoms?
• Any diarrhea or constipation?
• Recent food or travel history?

**Common causes:**
• **Viral gastroenteritis** - "Stomach bug" 
• **Food poisoning** - Usually starts 1-6 hours after eating
• **Motion sickness** - Related to travel or movement
• **Medication side effects**
• **Stress or anxiety**
• **Pregnancy** - Morning sickness

**Self-care measures:**
• Rest and stay hydrated
• BRAT diet (Bananas, Rice, Applesauce, Toast)
• Small, frequent sips of clear fluids
• Avoid dairy, caffeine, alcohol
• Ginger may help with nausea

**Seek medical care if:**
🚨 Signs of severe dehydration
🚨 Blood in vomit or stool
🚨 Severe abdominal pain
🚨 High fever with vomiting
🚨 Can't keep fluids down for 24+ hours
🚨 Symptoms of appendicitis (pain starting around navel, moving to lower right)

Most stomach bugs resolve in 24-48 hours. Are you able to keep fluids down? Any severe pain?`;
      confidence = 0.87;
      category = 'symptom_analysis';
    }
    else if (lowerInput.includes('appointment') || lowerInput.includes('doctor') || lowerInput.includes('hospital')) {
      response = `I can help you find healthcare providers and book appointments! Based on our conversation, here are your options:

**Recommended next steps:**
${riskLevel === 'high' ? '🚨 **Urgent care recommended** - Your symptoms may need immediate attention' : 
  riskLevel === 'medium' ? '⚠️ **Schedule appointment soon** - Your symptoms should be evaluated by a healthcare provider' :
  '✅ **Routine care** - Consider scheduling a check-up when convenient'}

**Healthcare options:**
🏥 **Emergency Room** - For life-threatening conditions
🚑 **Urgent Care** - For non-emergency issues that need same-day care  
👩‍⚕️ **Primary Care Doctor** - For routine care and follow-up
🩺 **Specialist** - For specific conditions requiring specialized care

**I can help you:**
• Find nearby healthcare facilities
• Understand what type of care you need
• Prepare questions for your doctor
• Book appointments with our partner providers

Would you like me to:
1. Find nearby healthcare facilities
2. Help you book an appointment
3. Prepare a summary of our conversation for your doctor
4. Connect you with a telemedicine consultation`;
      confidence = 0.9;
      category = 'appointment_booking';
    }
    else if (lowerInput.includes('medication') || lowerInput.includes('medicine') || lowerInput.includes('drug')) {
      response = `I can provide general information about medications, but always consult with a healthcare provider or pharmacist for specific advice.

**Medication Information:**
⚠️ **Important**: Never take medications not prescribed for you or exceed recommended doses.

**Common over-the-counter options:**
• **Pain/Fever**: Acetaminophen (Tylenol), Ibuprofen (Advil, Motrin)
• **Allergies**: Antihistamines (Benadryl, Claritin, Zyrtec)
• **Cold symptoms**: Decongestants, cough suppressants
• **Stomach issues**: Antacids, anti-diarrheal medications

**Before taking any medication:**
• Check for allergies
• Review current medications for interactions
• Follow dosage instructions carefully
• Consider your medical conditions

**Drug interactions to be aware of:**
• Blood thinners with pain relievers
• Multiple medications with acetaminophen
• Certain supplements with prescription drugs

**When to consult a pharmacist:**
• Questions about over-the-counter medications
• Potential drug interactions
• Proper dosing for your age/weight
• Side effects you're experiencing

Would you like information about a specific medication or symptom treatment? Remember, this is for educational purposes only - always verify with a healthcare professional.`;
      confidence = 0.85;
      category = 'medication_info';
    }
    else {
      // General health response
      response = `Thank you for sharing that information. I'm here to help you with your health concerns.

To provide you with the most helpful guidance, could you tell me:
• What specific symptoms are you experiencing?
• How long have you had these symptoms?
• How severe would you rate them (1-10)?
• Anything that makes them better or worse?

**I can help with:**
✅ Symptom analysis and possible causes
✅ When to seek medical care
✅ Home care recommendations  
✅ Finding healthcare providers
✅ Preparing for doctor visits

**Some common areas I assist with:**
• Cold and flu symptoms
• Headaches and migraines  
• Digestive issues
• Skin conditions
• Anxiety and stress
• Sleep problems
• General wellness questions

Feel free to describe what's bothering you, and I'll do my best to provide helpful information and guidance.`;
      confidence = 0.7;
      category = 'general';
    }

    return {
      id: Date.now() + 1,
      type: 'ai',
      content: response,
      timestamp: new Date().toISOString(),
      confidence: confidence,
      category: category,
      suggestions: generateSuggestions(category)
    };
  };

  const processAIResponse = async (response) => {
    // Extract symptoms mentioned in the conversation
    const mentionedSymptoms = extractSymptoms(response.content);
    if (mentionedSymptoms.length > 0) {
      setSelectedSymptoms(prev => [...new Set([...prev, ...mentionedSymptoms])]);
    }

    // Update risk level based on response category
    if (response.category === 'urgent_symptom') {
      setRiskLevel('high');
    } else if (response.category === 'symptom_analysis') {
      setRiskLevel('medium');
    }

    setConfidence(response.confidence);
  };

  const extractSymptoms = (content) => {
    const symptomKeywords = [
      'headache', 'fever', 'cough', 'nausea', 'vomiting', 'diarrhea',
      'chest pain', 'shortness of breath', 'fatigue', 'dizziness',
      'sore throat', 'runny nose', 'congestion', 'muscle pain'
    ];
    
    const found = [];
    symptomKeywords.forEach(symptom => {
      if (content.toLowerCase().includes(symptom)) {
        found.push(symptom);
      }
    });
    
    return found;
  };

  const generateSuggestions = (category) => {
    const suggestionMap = {
      'symptom_analysis': [
        'How severe are your symptoms?',
        'What helps relieve your symptoms?', 
        'Any other symptoms I should know about?',
        'Should I see a doctor?'
      ],
      'urgent_symptom': [
        'Find nearest emergency room',
        'Should I call an ambulance?',
        'What should I do right now?',
        'Book urgent care appointment'
      ],
      'appointment_booking': [
        'Find doctors near me',
        'Book an appointment',
        'What questions should I ask my doctor?',
        'Prepare visit summary'
      ],
      'medication_info': [
        'Are there any drug interactions?',
        'What are the side effects?',
        'How should I take this medication?',
        'Are there alternatives?'
      ],
      'general': [
        'I have a headache',
        'I feel nauseous', 
        'I have a fever',
        'I need to see a doctor'
      ]
    };

    return suggestionMap[category] || suggestionMap.general;
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      
      const chunks = [];
      mediaRecorderRef.current.ondataavailable = (event) => {
        chunks.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(chunks, { type: 'audio/wav' });
        // Here you would typically send the audio to a speech-to-text service
        console.log('Audio recorded:', audioBlob);
        setInputMessage(prev => prev + ' [Voice message recorded]');
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting voice recording:', error);
      alert('Unable to access microphone. Please check your browser permissions.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const formatMessageTime = (timestamp) => {
    const date = parseISO(timestamp);
    if (isToday(date)) return format(date, 'HH:mm');
    if (isYesterday(date)) return `Yesterday ${format(date, 'HH:mm')}`;
    return format(date, 'MMM dd, HH:mm');
  };

  const getRiskColor = (risk) => {
    switch (risk) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';  
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Render symptom checker
  const renderSymptomChecker = () => (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Symptom Checker</h3>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select your symptoms:
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {[
              'Headache', 'Fever', 'Cough', 'Sore throat', 'Fatigue', 'Nausea',
              'Vomiting', 'Diarrhea', 'Chest pain', 'Shortness of breath',
              'Dizziness', 'Muscle pain', 'Joint pain', 'Rash', 'Congestion',
              'Loss of appetite', 'Chills', 'Sweating'
            ].map((symptom) => (
              <label key={symptom} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={selectedSymptoms.includes(symptom.toLowerCase())}
                  onChange={(e) => {
                    const symptomLower = symptom.toLowerCase();
                    if (e.target.checked) {
                      setSelectedSymptoms(prev => [...prev, symptomLower]);
                    } else {
                      setSelectedSymptoms(prev => prev.filter(s => s !== symptomLower));
                    }
                  }}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">{symptom}</span>
              </label>
            ))}
          </div>
        </div>

        {selectedSymptoms.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">Rate severity of selected symptoms:</h4>
            {selectedSymptoms.map((symptom) => (
              <div key={symptom} className="flex items-center space-x-4 mb-2">
                <span className="text-sm text-gray-700 w-24 capitalize">{symptom}:</span>
                <div className="flex space-x-2">
                  {[1, 2, 3, 4, 5].map((severity) => (
                    <button
                      key={severity}
                      onClick={() => setSymptomSeverity(prev => ({ ...prev, [symptom]: severity }))}
                      className={`w-8 h-8 rounded text-xs font-medium transition-colors duration-200 ${
                        symptomSeverity[symptom] === severity
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {severity}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-gray-500">
                  {symptomSeverity[symptom] >= 4 ? 'Severe' : 
                   symptomSeverity[symptom] >= 3 ? 'Moderate' : 
                   symptomSeverity[symptom] >= 2 ? 'Mild' : 'Very mild'}
                </span>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => {
            const symptomText = selectedSymptoms.join(', ');
            setInputMessage(`I'm experiencing the following symptoms: ${symptomText}. Can you help me understand what this might be?`);
            setShowSymptomChecker(false);
          }}
          disabled={selectedSymptoms.length === 0}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
        >
          Analyze Symptoms
        </button>
      </div>
    </div>
  );

  // Render personal info form
  const renderPersonalInfoForm = () => (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Health Information</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Age</label>
          <input
            type="number"
            value={personalInfo.age}
            onChange={(e) => setPersonalInfo(prev => ({ ...prev, age: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
          <select
            value={personalInfo.gender}
            onChange={(e) => setPersonalInfo(prev => ({ ...prev, gender: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Weight (lbs)</label>
          <input
            type="number"
            value={personalInfo.weight}
            onChange={(e) => setPersonalInfo(prev => ({ ...prev, weight: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Height (inches)</label>
          <input
            type="number"
            value={personalInfo.height}
            onChange={(e) => setPersonalInfo(prev => ({ ...prev, height: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Medical Conditions</label>
          <textarea
            value={personalInfo.medicalHistory.join(', ')}
            onChange={(e) => setPersonalInfo(prev => ({ 
              ...prev, 
              medicalHistory: e.target.value.split(',').map(s => s.trim()).filter(s => s) 
            }))}
            placeholder="List any chronic conditions, previous surgeries, etc."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Allergies</label>
          <textarea
            value={personalInfo.allergies.join(', ')}
            onChange={(e) => setPersonalInfo(prev => ({ 
              ...prev, 
              allergies: e.target.value.split(',').map(s => s.trim()).filter(s => s) 
            }))}
            placeholder="List any known allergies to medications, foods, etc."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={2}
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Current Medications</label>
          <textarea
            value={personalInfo.currentMedications.join(', ')}
            onChange={(e) => setPersonalInfo(prev => ({ 
              ...prev, 
              currentMedications: e.target.value.split(',').map(s => s.trim()).filter(s => s) 
            }))}
            placeholder="List current medications and dosages"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={2}
          />
        </div>
      </div>

      <div className="flex space-x-3 mt-6">
        <button
          onClick={() => {
            setInputMessage(`Here's my health information: Age: ${personalInfo.age}, Gender: ${personalInfo.gender}, Medical history: ${personalInfo.medicalHistory.join(', ')}, Allergies: ${personalInfo.allergies.join(', ')}, Current medications: ${personalInfo.currentMedications.join(', ')}. Please consider this in your analysis.`);
            setShowPersonalInfo(false);
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
        >
          Submit Information
        </button>
        <button
          onClick={() => setShowPersonalInfo(false)}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors duration-200"
        >
          Cancel
        </button>
      </div>
    </div>
  );

  // Render chat interface
  const renderChat = () => (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto py-6 px-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex mb-6 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex max-w-[80%] ${message.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Avatar */}
                <div className={`flex-shrink-0 ${message.type === 'user' ? 'ml-3' : 'mr-3'}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    message.type === 'user' 
                      ? 'bg-blue-600' 
                      : 'bg-gradient-to-r from-green-500 to-blue-600'
                  }`}>
                    {message.type === 'user' ? (
                      <User className="w-5 h-5 text-white" />
                    ) : (
                      <Bot className="w-5 h-5 text-white" />
                    )}
                  </div>
                </div>

                {/* Message Content */}
                <div className={`rounded-2xl px-4 py-3 ${
                  message.type === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-900 shadow-sm'
                }`}>
                  <div className="whitespace-pre-wrap">{message.content}</div>
                  
                  {/* AI Message Metadata */}
                  {message.type === 'ai' && message.confidence && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-1">
                            <Target className="w-3 h-3" />
                            <span>Confidence: {Math.round(message.confidence * 100)}%</span>
                          </div>
                          {message.category && (
                            <div className="flex items-center space-x-1">
                              <Brain className="w-3 h-3" />
                              <span className="capitalize">{message.category.replace('_', ' ')}</span>
                            </div>
                          )}
                        </div>
                        <span>{formatMessageTime(message.timestamp)}</span>
                      </div>

                      {/* Quick suggestions */}
                      {message.suggestions && message.suggestions.length > 0 && (
                        <div className="mt-3">
                          <p className="text-xs text-gray-500 mb-2">Quick responses:</p>
                          <div className="flex flex-wrap gap-2">
                            {message.suggestions.slice(0, 3).map((suggestion, index) => (
                              <button
                                key={index}
                                onClick={() => setInputMessage(suggestion)}
                                className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors duration-200"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* User message timestamp */}
                  {message.type === 'user' && (
                    <div className="mt-2 text-right">
                      <span className="text-xs text-blue-200">{formatMessageTime(message.timestamp)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

                   {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start mb-6">
              <div className="flex mr-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-green-500 to-blue-600 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3 shadow-sm">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                  <span className="text-sm text-gray-600">AI is analyzing...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 px-6 py-4">
        <div className="max-w-4xl mx-auto">
          {/* Quick Action Buttons */}
          <div className="flex items-center justify-center space-x-3 mb-4">
            <button
              onClick={() => setShowSymptomChecker(!showSymptomChecker)}
              className="flex items-center px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors duration-200"
            >
              <Stethoscope className="w-4 h-4 mr-2" />
              Symptom Checker
            </button>
            <button
              onClick={() => setShowPersonalInfo(!showPersonalInfo)}
              className="flex items-center px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors duration-200"
            >
              <User className="w-4 h-4 mr-2" />
              Health Info
            </button>
            <button
              onClick={() => setInputMessage('I need to find a doctor near me')}
              className="flex items-center px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors duration-200"
            >
              <MapPin className="w-4 h-4 mr-2" />
              Find Doctor
            </button>
            <button
              onClick={() => setInputMessage('Can you prepare a summary for my doctor visit?')}
              className="flex items-center px-4 py-2 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors duration-200"
            >
              <FileText className="w-4 h-4 mr-2" />
              Visit Summary
            </button>
          </div>

          {/* Input Field */}
          <div className="flex items-end space-x-4">
            {/* Attachment Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-gray-500 hover:text-gray-700 transition-colors duration-200"
              title="Attach file"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            {/* Message Input */}
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Describe your symptoms or ask a health question..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={Math.min(inputMessage.split('\n').length, 4)}
              />
            </div>

            {/* Voice Recording Button */}
            <button
              onMouseDown={startVoiceRecording}
              onMouseUp={stopVoiceRecording}
              onMouseLeave={stopVoiceRecording}
              className={`p-3 rounded-lg transition-colors duration-200 ${
                isRecording
                  ? 'bg-red-100 text-red-600 animate-pulse'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="Hold to record voice message"
            >
              {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Send Button */}
            <button
              onClick={sendMessage}
              disabled={!inputMessage.trim() || sending}
              className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {sending ? (
                <Loader className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Quick Suggestions */}
          <div className="flex items-center space-x-2 mt-3">
            <span className="text-sm text-gray-500">Quick:</span>
            <button
              onClick={() => setInputMessage('I have a headache')}
              className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors duration-200"
            >
              I have a headache
            </button>
            <button
              onClick={() => setInputMessage('I feel nauseous')}
              className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors duration-200"
            >
              I feel nauseous
            </button>
            <button
              onClick={() => setInputMessage('I have a fever')}
              className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors duration-200"
            >
              I have a fever
            </button>
            <button
              onClick={() => setInputMessage('Should I see a doctor?')}
              className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors duration-200"
            >
              Should I see a doctor?
            </button>
          </div>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.doc,.docx,.txt"
          className="hidden"
          onChange={(e) => {
            // Handle file uploads
            const files = Array.from(e.target.files);
            console.log('Files selected:', files);
            // Add logic to upload and process files
          }}
        />
      </div>
    </div>
  );

  // Render consultation history
  const renderConsultationHistory = () => (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Consultation History</h2>
      
      {consultationHistory.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Clipboard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No consultation history</h3>
          <p className="text-gray-600 mb-6">Start your first AI consultation to track your health journey</p>
          <button
            onClick={() => setActiveTab('chat')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            Start New Consultation
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {consultationHistory.map((consultation) => (
            <div key={consultation.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Health Consultation
                    </h3>
                    <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                      consultation.status === 'completed' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {consultation.status}
                    </span>
                    {consultation.followUpNeeded && (
                      <span className="px-3 py-1 text-sm font-medium bg-orange-100 text-orange-800 rounded-full">
                        Follow-up needed
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 mb-2">
                    {format(parseISO(consultation.date), 'MMM dd, yyyy • HH:mm')}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      // View detailed consultation
                      console.log('View consultation:', consultation);
                    }}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                    title="View details"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => {
                      // Share consultation
                      console.log('Share consultation:', consultation);
                    }}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                    title="Share"
                  >
                    <Share2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Symptoms</h4>
                  <div className="flex flex-wrap gap-1">
                    {consultation.symptoms.map((symptom, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full"
                      >
                        {symptom}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Assessment</h4>
                  <p className="text-sm text-gray-900">{consultation.diagnosis}</p>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Recommendations</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {consultation.recommendations.slice(0, 2).map((rec, index) => (
                      <li key={index} className="flex items-center space-x-2">
                        <CheckCircle className="w-3 h-3 text-green-500 flex-shrink-0" />
                        <span>{rec}</span>
                      </li>
                    ))}
                    {consultation.recommendations.length > 2 && (
                      <li className="text-xs text-gray-500">
                        +{consultation.recommendations.length - 2} more
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <span>Duration: {Math.floor(Math.random() * 20) + 5} minutes</span>
                  <span>•</span>
                  <span>AI Confidence: {Math.floor(Math.random() * 20) + 80}%</span>
                </div>
                <div className="flex items-center space-x-2">
                  {consultation.followUpNeeded && (
                    <button className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors duration-200">
                      Schedule Follow-up
                    </button>
                  )}
                  <button className="px-4 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200 transition-colors duration-200">
                    View Full Report
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Render health dashboard
  const renderHealthDashboard = () => (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Health Dashboard</h2>
        <button
          onClick={() => setActiveTab('chat')}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Consultation
        </button>
      </div>

      {/* Health Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getRiskColor(riskLevel)}`}>
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Health Status</h3>
              <p className="text-sm text-gray-600 capitalize">{riskLevel} risk level</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Overall Assessment</span>
              <span className="font-medium text-gray-900">{Math.round(confidence * 100)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full ${
                  riskLevel === 'high' ? 'bg-red-500' :
                  riskLevel === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${confidence * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Consultations</h3>
              <p className="text-sm text-gray-600">This month</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total Sessions</span>
              <span className="font-medium text-gray-900">{consultationHistory.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Avg Duration</span>
              <span className="font-medium text-gray-900">12 mins</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Symptoms Tracked</h3>
              <p className="text-sm text-gray-600">Last 30 days</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Active Symptoms</span>
              <span className="font-medium text-gray-900">{selectedSymptoms.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Resolved</span>
              <span className="font-medium text-gray-900">8</span>
            </div>
          </div>
        </div>
      </div>

      {/* Current Symptoms */}
      {selectedSymptoms.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Symptoms</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {selectedSymptoms.map((symptom, index) => (
              <div key={index} className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900 capitalize">{symptom}</h4>
                  <span className={`text-sm px-2 py-1 rounded-full ${
                    symptomSeverity[symptom] >= 4 ? 'bg-red-100 text-red-800' :
                    symptomSeverity[symptom] >= 3 ? 'bg-orange-100 text-orange-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {symptomSeverity[symptom] >= 4 ? 'Severe' :
                     symptomSeverity[symptom] >= 3 ? 'Moderate' : 'Mild'}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  Severity: {symptomSeverity[symptom] || 'Not rated'}/5
                </p>
                <p className="text-sm text-gray-600">
                  Duration: {symptomDuration[symptom] || 'Not specified'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <button
          onClick={() => {
            setActiveTab('chat');
            setShowSymptomChecker(true);
          }}
          className="p-6 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow duration-200 text-left"
        >
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
            <Stethoscope className="w-5 h-5 text-blue-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Symptom Checker</h3>
          <p className="text-sm text-gray-600">Analyze your symptoms with AI</p>
        </button>

        <button className="p-6 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow duration-200 text-left">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mb-3">
            <Calendar className="w-5 h-5 text-green-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Book Appointment</h3>
          <p className="text-sm text-gray-600">Schedule with nearby doctors</p>
        </button>

        <button className="p-6 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow duration-200 text-left">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mb-3">
            <Pill className="w-5 h-5 text-purple-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Medication Info</h3>
          <p className="text-sm text-gray-600">Check drug interactions</p>
        </button>

        <button className="p-6 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow duration-200 text-left">
          <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center mb-3">
            <MapPin className="w-5 h-5 text-orange-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Find Healthcare</h3>
          <p className="text-sm text-gray-600">Locate nearby facilities</p>
        </button>
      </div>

      {/* AI Health Tips */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-start space-x-4">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Lightbulb className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-blue-900 mb-2">AI Health Tip</h3>
            <p className="text-blue-800 mb-4">
              Based on your recent consultations, consider maintaining a symptom diary. 
              Tracking patterns can help identify triggers and improve treatment outcomes.
            </p>
            <button className="text-blue-600 hover:text-blue-800 font-medium text-sm">
              Learn more about symptom tracking →
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Main render
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Initializing AI Health Assistant...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">AI Health Assistant</h1>
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${aiStatus === 'online' ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                  <span className="text-sm text-gray-600">AI {aiStatus}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Navigation Tabs */}
              <nav className="flex space-x-4">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                    activeTab === 'chat'
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Chat
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                    activeTab === 'history'
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  History
                </button>
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                    activeTab === 'dashboard'
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Dashboard
                </button>
              </nav>

              {/* Settings */}
              <button
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                title="Settings"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto">
        {/* Expandable Panels */}
        {showSymptomChecker && renderSymptomChecker()}
        {showPersonalInfo && renderPersonalInfoForm()}

        {/* Tab Content */}
        {activeTab === 'chat' && (
          <div className="h-screen-minus-header">
            {renderChat()}
          </div>
        )}
        {activeTab === 'history' && renderConsultationHistory()}
        {activeTab === 'dashboard' && renderHealthDashboard()}
      </div>

      {/* Emergency Banner */}
      {riskLevel === 'high' && (
        <div className="fixed bottom-4 left-4 right-4 bg-red-600 text-white p-4 rounded-lg shadow-lg z-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-6 h-6" />
              <div>
                <p className="font-semibold">High-risk symptoms detected</p>
                <p className="text-sm">Consider seeking immediate medical attention</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button className="px-4 py-2 bg-white text-red-600 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors duration-200">
                Find ER
              </button>
              <button className="px-4 py-2 bg-red-700 text-white rounded-lg text-sm font-medium hover:bg-red-800 transition-colors duration-200">
                Call 911
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIDoctorConsultation;
