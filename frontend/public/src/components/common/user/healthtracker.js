// frontend/src/components/user/HealthTracker.js

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  Heart,
  Activity,
  Thermometer,
  Scale,
  Droplets,
  Moon,
  Brain,
  Zap,
  Target,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock,
  Plus,
  Minus,
  Edit,
  Trash2,
  Save,
  X,
  Check,
  AlertTriangle,
  Info,
  HelpCircle,
  Download,
  Upload,
  Share2,
  RefreshCw,
  Eye,
  EyeOff,
  Star,
  Award,
  Shield,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  MoreVertical,
  Filter,
  Search,
  Bell,
  BellOff,
  Settings,
  User,
  Camera,
  FileText,
  Image,
  Paperclip,
  MessageSquare,
  Phone,
  Mail,
  Globe,
  MapPin,
  Navigation,
  Smartphone,
  Watch,
  Loader,
  CheckCircle,
  XCircle,
  AlertCircle,
  Lightbulb,
  Database,
  BarChart3,
  LineChart,
  PieChart,
  Grid,
  List,
  Maximize2,
  Minimize2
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
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { 
  format, 
  subDays, 
  subWeeks, 
  subMonths, 
  startOfDay, 
  endOfDay, 
  isToday, 
  isYesterday,
  parseISO,
  differenceInDays,
  addDays,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval
} from 'date-fns';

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

const HealthTracker = () => {
  const { user } = useAuth();

  // State management
  const [healthData, setHealthData] = useState([]);
  const [selectedMetric, setSelectedMetric] = useState('bloodPressure');
  const [timeRange, setTimeRange] = useState('7d'); // 7d, 30d, 90d, 1y
  const [viewMode, setViewMode] = useState('chart'); // chart, list, summary
  const [loading, setLoading] = useState(true);
  const [addingEntry, setAddingEntry] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  
  // Form state
  const [newEntry, setNewEntry] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    time: format(new Date(), 'HH:mm'),
    bloodPressure: { systolic: '', diastolic: '' },
    heartRate: '',
    weight: '',
    temperature: '',
    bloodSugar: '',
    oxygenSaturation: '',
    sleep: { hours: '', quality: '' },
    mood: '',
    symptoms: [],
    medications: [],
    notes: ''
  });

  // UI States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [goals, setGoals] = useState({});
  const [insights, setInsights] = useState([]);
  const [alerts, setAlerts] = useState([]);

  // Health metrics configuration
  const healthMetrics = [
    {
      id: 'bloodPressure',
      name: 'Blood Pressure',
      icon: Heart,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      unit: 'mmHg',
      normalRange: { min: '90/60', max: '120/80' },
      description: 'Systolic/Diastolic pressure'
    },
    {
      id: 'heartRate',
      name: 'Heart Rate',
      icon: Activity,
      color: 'text-pink-600',
      bgColor: 'bg-pink-50',
      unit: 'bpm',
      normalRange: { min: 60, max: 100 },
      description: 'Beats per minute'
    },
    {
      id: 'weight',
      name: 'Weight',
      icon: Scale,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      unit: 'lbs',
      normalRange: { min: null, max: null },
      description: 'Body weight'
    },
    {
      id: 'temperature',
      name: 'Temperature',
      icon: Thermometer,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      unit: '°F',
      normalRange: { min: 97.0, max: 99.5 },
      description: 'Body temperature'
    },
    {
      id: 'bloodSugar',
      name: 'Blood Sugar',
      icon: Droplets,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      unit: 'mg/dL',
      normalRange: { min: 70, max: 140 },
      description: 'Glucose level'
    },
    {
      id: 'oxygenSaturation',
      name: 'Oxygen Saturation',
      icon: Zap,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-50',
      unit: '%',
      normalRange: { min: 95, max: 100 },
      description: 'Blood oxygen level'
    },
    {
      id: 'sleep',
      name: 'Sleep',
      icon: Moon,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      unit: 'hours',
      normalRange: { min: 7, max: 9 },
      description: 'Sleep duration and quality'
    },
    {
      id: 'mood',
      name: 'Mood',
      icon: Brain,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      unit: '/10',
      normalRange: { min: 6, max: 10 },
      description: 'Emotional well-being'
    }
  ];

  // Initialize component
  useEffect(() => {
    loadHealthData();
    loadUserGoals();
    loadInsights();
  }, [timeRange]);

  const loadHealthData = async () => {
    setLoading(true);
    try {
      // Mock health data - replace with actual API
      const mockData = generateMockHealthData();
      setHealthData(mockData);
      analyzeHealthData(mockData);
    } catch (error) {
      console.error('Error loading health data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateMockHealthData = () => {
    const data = [];
    const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : timeRange === '90d' ? 90 : 365;
    
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(new Date(), i);
      
      // Generate realistic health data with some variations
      const baseData = {
        id: `entry_${i}`,
        date: date.toISOString(),
        bloodPressure: {
          systolic: 115 + Math.floor(Math.random() * 20),
          diastolic: 75 + Math.floor(Math.random() * 15)
        },
        heartRate: 65 + Math.floor(Math.random() * 25),
        weight: 150 + (Math.random() - 0.5) * 10,
        temperature: 98.0 + (Math.random() * 2),
        bloodSugar: 90 + Math.floor(Math.random() * 40),
        oxygenSaturation: 96 + Math.floor(Math.random() * 4),
        sleep: {
          hours: 6.5 + Math.random() * 2.5,
          quality: Math.floor(Math.random() * 10) + 1
        },
        mood: Math.floor(Math.random() * 10) + 1,
        symptoms: Math.random() > 0.7 ? ['Headache', 'Fatigue'].slice(0, Math.floor(Math.random() * 2) + 1) : [],
        medications: Math.random() > 0.5 ? ['Aspirin 81mg', 'Vitamin D'].slice(0, Math.floor(Math.random() * 2) + 1) : [],
        notes: Math.random() > 0.8 ? 'Feeling good today' : ''
      };

      data.push(baseData);
    }

    return data;
  };

  const loadUserGoals = () => {
    // Load user health goals from localStorage or API
    const savedGoals = JSON.parse(localStorage.getItem('healthGoals') || '{}');
    setGoals({
      bloodPressure: { systolic: 120, diastolic: 80 },
      heartRate: { min: 60, max: 100 },
      weight: 150,
      temperature: 98.6,
      bloodSugar: 100,
      oxygenSaturation: 98,
      sleep: 8,
      mood: 8,
      ...savedGoals
    });
  };

  const loadInsights = () => {
    // Generate AI-powered health insights
    const mockInsights = [
      {
        id: 1,
        type: 'trend',
        title: 'Blood Pressure Trending Down',
        message: 'Your blood pressure has improved by 8% over the last month. Keep up the great work!',
        icon: TrendingDown,
        color: 'text-green-600',
        priority: 'positive'
      },
      {
        id: 2,
        type: 'goal',
        title: 'Sleep Goal Achievement',
        message: 'You\'ve met your sleep goal 6 out of 7 days this week. Excellent consistency!',
        icon: Target,
        color: 'text-blue-600',
        priority: 'achievement'
      },
      {
        id: 3,
        type: 'alert',
        title: 'Heart Rate Variability',
        message: 'Your resting heart rate has been slightly elevated. Consider discussing with your doctor.',
        icon: AlertTriangle,
        color: 'text-yellow-600',
        priority: 'attention'
      }
    ];
    
    setInsights(mockInsights);
  };

  const analyzeHealthData = (data) => {
    // Analyze data for alerts and recommendations
    const recentData = data.slice(-7); // Last 7 days
    const newAlerts = [];

    // Check for concerning patterns
    const avgBP = recentData.reduce((sum, entry) => sum + entry.bloodPressure.systolic, 0) / recentData.length;
    if (avgBP > 140) {
      newAlerts.push({
        id: 'bp_high',
        type: 'warning',
        message: 'Your average blood pressure has been elevated this week.',
        action: 'Consider scheduling a check-up with your doctor.'
      });
    }

    const avgSleep = recentData.reduce((sum, entry) => sum + entry.sleep.hours, 0) / recentData.length;
    if (avgSleep < 6) {
      newAlerts.push({
        id: 'sleep_low',
        type: 'info',
        message: 'You\'re averaging less than 6 hours of sleep per night.',
        action: 'Try to establish a consistent bedtime routine.'
      });
    }

    setAlerts(newAlerts);
  };

  const addHealthEntry = async () => {
    try {
      const entry = {
        id: `entry_${Date.now()}`,
        date: new Date(`${newEntry.date}T${newEntry.time}`).toISOString(),
        ...newEntry,
        bloodPressure: {
          systolic: parseInt(newEntry.bloodPressure.systolic) || null,
          diastolic: parseInt(newEntry.bloodPressure.diastolic) || null
        },
        heartRate: parseInt(newEntry.heartRate) || null,
        weight: parseFloat(newEntry.weight) || null,
        temperature: parseFloat(newEntry.temperature) || null,
        bloodSugar: parseInt(newEntry.bloodSugar) || null,
        oxygenSaturation: parseInt(newEntry.oxygenSaturation) || null,
        sleep: {
          hours: parseFloat(newEntry.sleep.hours) || null,
          quality: parseInt(newEntry.sleep.quality) || null
        },
        mood: parseInt(newEntry.mood) || null
      };

      const updatedData = [...healthData, entry].sort((a, b) => new Date(a.date) - new Date(b.date));
      setHealthData(updatedData);
      analyzeHealthData(updatedData);
      
      // Reset form
      setNewEntry({
        date: format(new Date(), 'yyyy-MM-dd'),
        time: format(new Date(), 'HH:mm'),
        bloodPressure: { systolic: '', diastolic: '' },
        heartRate: '',
        weight: '',
        temperature: '',
        bloodSugar: '',
        oxygenSaturation: '',
        sleep: { hours: '', quality: '' },
        mood: '',
        symptoms: [],
        medications: [],
        notes: ''
      });
      
      setShowAddModal(false);
      setAddingEntry(false);
      
    } catch (error) {
      console.error('Error adding health entry:', error);
    }
  };

  const deleteHealthEntry = (entryId) => {
    if (window.confirm('Are you sure you want to delete this entry?')) {
      const updatedData = healthData.filter(entry => entry.id !== entryId);
      setHealthData(updatedData);
      analyzeHealthData(updatedData);
    }
  };

  const exportHealthData = () => {
    const csvData = healthData.map(entry => ({
      Date: format(parseISO(entry.date), 'yyyy-MM-dd'),
      'Blood Pressure': entry.bloodPressure.systolic && entry.bloodPressure.diastolic 
        ? `${entry.bloodPressure.systolic}/${entry.bloodPressure.diastolic}` 
        : '',
      'Heart Rate': entry.heartRate || '',
      Weight: entry.weight || '',
      Temperature: entry.temperature || '',
      'Blood Sugar': entry.bloodSugar || '',
      'Oxygen Saturation': entry.oxygenSaturation || '',
      'Sleep Hours': entry.sleep.hours || '',
      'Sleep Quality': entry.sleep.quality || '',
      Mood: entry.mood || '',
      Symptoms: entry.symptoms.join('; '),
      Medications: entry.medications.join('; '),
      Notes: entry.notes || ''
    }));

    // Convert to CSV
    const headers = Object.keys(csvData[0]).join(',');
    const rows = csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','));
    const csvContent = [headers, ...rows].join('\n');

    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `health_data_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
  };

  // Get chart data for selected metric
  const getChartData = () => {
    const metric = healthMetrics.find(m => m.id === selectedMetric);
    const filteredData = healthData.filter(entry => {
      const entryDate = parseISO(entry.date);
      const cutoffDate = timeRange === '7d' ? subDays(new Date(), 7) :
                        timeRange === '30d' ? subDays(new Date(), 30) :
                        timeRange === '90d' ? subDays(new Date(), 90) :
                        subDays(new Date(), 365);
      return entryDate >= cutoffDate;
    });

    const labels = filteredData.map(entry => format(parseISO(entry.date), 'MMM dd'));
    let datasets = [];

    switch (selectedMetric) {
      case 'bloodPressure':
        datasets = [
          {
            label: 'Systolic',
            data: filteredData.map(entry => entry.bloodPressure.systolic),
            borderColor: 'rgb(239, 68, 68)',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            fill: true,
            tension: 0.4
          },
          {
            label: 'Diastolic',
            data: filteredData.map(entry => entry.bloodPressure.diastolic),
            borderColor: 'rgb(59, 130, 246)',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            fill: true,
            tension: 0.4
          }
        ];
        break;
      case 'sleep':
        datasets = [
          {
            label: 'Hours',
            data: filteredData.map(entry => entry.sleep.hours),
            borderColor: 'rgb(99, 102, 241)',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            fill: true,
            tension: 0.4
          }
        ];
        break;
      default:
        datasets = [
          {
            label: metric.name,
            data: filteredData.map(entry => entry[selectedMetric]),
            borderColor: 'rgb(34, 197, 94)',
            backgroundColor: 'rgba(34, 197, 94, 0.1)',
            fill: true,
            tension: 0.4
          }
        ];
    }

    return { labels, datasets };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 20
        }
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        }
      },
      x: {
        grid: {
          display: false
        }
      }
    },
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false
    }
  };

  // Get current metric info
  const getCurrentMetric = () => {
    return healthMetrics.find(m => m.id === selectedMetric);
  };

  const getLatestValue = (metric) => {
    const latest = healthData[healthData.length - 1];
    if (!latest) return null;
    
    switch (metric) {
      case 'bloodPressure':
        return latest.bloodPressure.systolic && latest.bloodPressure.diastolic 
          ? `${latest.bloodPressure.systolic}/${latest.bloodPressure.diastolic}`
          : null;
      case 'sleep':
        return latest.sleep.hours ? `${latest.sleep.hours.toFixed(1)} hrs` : null;
      default:
        return latest[metric];
    }
  };

  const getTrend = (metric) => {
    if (healthData.length < 2) return 'stable';
    
    const recent = healthData.slice(-7);
    if (recent.length < 2) return 'stable';
    
    let values = [];
    switch (metric) {
      case 'bloodPressure':
        values = recent.map(entry => entry.bloodPressure.systolic);
        break;
      case 'sleep':
        values = recent.map(entry => entry.sleep.hours);
        break;
      default:
        values = recent.map(entry => entry[metric]).filter(v => v !== null);
    }
    
    if (values.length < 2) return 'stable';
    
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    
    const change = ((secondAvg - firstAvg) / firstAvg) * 100;
    
    if (Math.abs(change) < 5) return 'stable';
    return change > 0 ? 'up' : 'down';
  };

  // Render metric cards
  const renderMetricCards = () => (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      {healthMetrics.map((metric) => {
        const Icon = metric.icon;
        const latestValue = getLatestValue(metric.id);
        const trend = getTrend(metric.id);
        
        return (
          <button
            key={metric.id}
            onClick={() => setSelectedMetric(metric.id)}
            className={`p-4 rounded-lg border transition-all duration-200 text-left ${
              selectedMetric === metric.id
                ? `${metric.bgColor} border-current ${metric.color}`
                : 'bg-white border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Icon className={`w-5 h-5 ${selectedMetric === metric.id ? metric.color : 'text-gray-400'}`} />
              <div className="flex items-center space-x-1">
                {trend === 'up' && <TrendingUp className="w-4 h-4 text-green-500" />}
                {trend === 'down' && <TrendingDown className="w-4 h-4 text-red-500" />}
                {trend === 'stable' && <div className="w-4 h-4 rounded-full bg-gray-300" />}
              </div>
            </div>
            <p className="text-sm font-medium text-gray-900 mb-1">{metric.name}</p>
            <p className="text-lg font-bold text-gray-900">
              {latestValue || '--'} {latestValue && metric.unit}
            </p>
            <p className="text-xs text-gray-600 mt-1">{metric.description}</p>
          </button>
        );
      })}
    </div>
  );

  // Render chart view
  const renderChartView = () => (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {getCurrentMetric()?.name} Trends
          </h3>
          <p className="text-gray-600">
            {timeRange === '7d' ? 'Last 7 days' :
             timeRange === '30d' ? 'Last 30 days' :
             timeRange === '90d' ? 'Last 90 days' : 'Last year'}
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>
      
      <div className="h-64 md:h-80">
        <Line data={getChartData()} options={chartOptions} />
      </div>
    </div>
  );

  // Render recent entries list
  const renderRecentEntries = () => (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Recent Entries</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Entry
        </button>
      </div>
      
      <div className="space-y-4">
        {healthData.slice(-5).reverse().map((entry) => (
          <div key={entry.id} className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="font-medium text-gray-900">
                    {format(parseISO(entry.date), 'MMM dd, yyyy')}
                  </span>
                  <span className="text-gray-600">
                    {format(parseISO(entry.date), 'h:mm a')}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  {entry.bloodPressure.systolic && entry.bloodPressure.diastolic && (
                    <div className="flex items-center space-x-2">
                      <Heart className="w-4 h-4 text-red-500" />
                      <span>{entry.bloodPressure.systolic}/{entry.bloodPressure.diastolic}</span>
                    </div>
                  )}
                  
                  {entry.heartRate && (
                    <div className="flex items-center space-x-2">
                      <Activity className="w-4 h-4 text-pink-500" />
                      <span>{entry.heartRate} bpm</span>
                    </div>
                  )}
                  
                  {entry.weight && (
                    <div className="flex items-center space-x-2">
                      <Scale className="w-4 h-4 text-blue-500" />
                      <span>{entry.weight} lbs</span>
                    </div>
                  )}
                  
                  {entry.sleep.hours && (
                    <div className="flex items-center space-x-2">
                      <Moon className="w-4 h-4 text-indigo-500" />
                      <span>{entry.sleep.hours.toFixed(1)} hrs</span>
                    </div>
                  )}
                </div>
                
                {entry.notes && (
                  <p className="text-gray-600 text-sm mt-2 italic">"{entry.notes}"</p>
                )}
              </div>
              
              <div className="flex items-center space-x-2 ml-4">
                <button
                  onClick={() => setEditingEntry(entry)}
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteHealthEntry(entry.id)}
                  className="p-1 text-gray-400 hover:text-red-600 transition-colors duration-200"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
        
        {healthData.length === 0 && (
          <div className="text-center py-8">
            <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-gray-900 mb-2">No health data yet</h4>
            <p className="text-gray-600 mb-6">Start tracking your health metrics to see insights and trends</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              Add Your First Entry
            </button>
          </div>
        )}
      </div>
    </div>
  );

  // Render insights panel
  const renderInsights = () => (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Health Insights</h3>
      
      {insights.length === 0 ? (
        <p className="text-gray-600 text-center py-4">
          Add more health data to get personalized insights
        </p>
      ) : (
        <div className="space-y-4">
          {insights.map((insight) => {
            const Icon = insight.icon;
            return (
              <div
                key={insight.id}
                className={`p-4 rounded-lg border-l-4 ${
                  insight.priority === 'positive' ? 'bg-green-50 border-green-400' :
                  insight.priority === 'achievement' ? 'bg-blue-50 border-blue-400' :
                  'bg-yellow-50 border-yellow-400'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <Icon className={`w-5 h-5 mt-0.5 ${insight.color}`} />
                  <div>
                    <h4 className="font-medium text-gray-900">{insight.title}</h4>
                    <p className="text-gray-700 text-sm mt-1">{insight.message}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // Render alerts
  const renderAlerts = () => (
    alerts.length > 0 && (
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Health Alerts</h3>
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-3 rounded-lg border-l-4 ${
                alert.type === 'warning' ? 'bg-red-50 border-red-400' :
                alert.type === 'info' ? 'bg-blue-50 border-blue-400' :
                'bg-yellow-50 border-yellow-400'
              }`}
            >
              <div className="flex items-start space-x-3">
                <AlertTriangle className={`w-4 h-4 mt-0.5 ${
                  alert.type === 'warning' ? 'text-red-500' :
                  alert.type === 'info' ? 'text-blue-500' :
                  'text-yellow-500'
                }`} />
                <div>
                  <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                  <p className="text-xs text-gray-600 mt-1">{alert.action}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  );

  // Render add entry modal
  const renderAddEntryModal = () => (
    showAddModal && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Add Health Entry</h2>
            <button
              onClick={() => setShowAddModal(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Date and Time */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                <input
                  type="date"
                  value={newEntry.date}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Time</label>
                <input
                  type="time"
                  value={newEntry.time}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, time: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Blood Pressure */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Blood Pressure (mmHg)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Systolic"
                    value={newEntry.bloodPressure.systolic}
                    onChange={(e) => setNewEntry(prev => ({
                      ...prev,
                      bloodPressure: { ...prev.bloodPressure, systolic: e.target.value }
                    }))}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <input
                    type="number"
                    placeholder="Diastolic"
                    value={newEntry.bloodPressure.diastolic}
                    onChange={(e) => setNewEntry(prev => ({
                      ...prev,
                      bloodPressure: { ...prev.bloodPressure, diastolic: e.target.value }
                    }))}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Heart Rate */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Heart Rate (bpm)
                </label>
                <input
                  type="number"
                  value={newEntry.heartRate}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, heartRate: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Weight */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Weight (lbs)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={newEntry.weight}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, weight: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Temperature */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Temperature (°F)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={newEntry.temperature}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, temperature: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Blood Sugar */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Blood Sugar (mg/dL)
                </label>
                <input
                  type="number"
                  value={newEntry.bloodSugar}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, bloodSugar: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Oxygen Saturation */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Oxygen Saturation (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={newEntry.oxygenSaturation}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, oxygenSaturation: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Sleep */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Sleep</label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <input
                      type="number"
                      step="0.5"
                      placeholder="Hours"
                      value={newEntry.sleep.hours}
                      onChange={(e) => setNewEntry(prev => ({
                        ...prev,
                        sleep: { ...prev.sleep, hours: e.target.value }
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <select
                      value={newEntry.sleep.quality}
                      onChange={(e) => setNewEntry(prev => ({
                        ...prev,
                        sleep: { ...prev.sleep, quality: e.target.value }
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Quality (1-10)</option>
                      {[...Array(10)].map((_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1} - {i < 3 ? 'Poor' : i < 6 ? 'Fair' : i < 8 ? 'Good' : 'Excellent'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Mood */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mood (1-10)
                </label>
                <select
                  value={newEntry.mood}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, mood: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select mood</option>
                  {[...Array(10)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1} - {i < 3 ? 'Very Low' : i < 5 ? 'Low' : i < 7 ? 'Neutral' : i < 9 ? 'Good' : 'Excellent'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Symptoms */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Symptoms (if any)
                </label>
                <input
                  type="text"
                  placeholder="e.g., headache, fatigue, nausea (comma separated)"
                  value={newEntry.symptoms.join(', ')}
                  onChange={(e) => setNewEntry(prev => ({
                    ...prev,
                    symptoms: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Medications */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Medications Taken
                </label>
                <input
                  type="text"
                  placeholder="e.g., Aspirin 81mg, Vitamin D (comma separated)"
                  value={newEntry.medications.join(', ')}
                  onChange={(e) => setNewEntry(prev => ({
                    ...prev,
                    medications: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Notes */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="Any additional observations or notes..."
                  value={newEntry.notes}
                  onChange={(e) => setNewEntry(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end space-x-4 mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={addHealthEntry}
                disabled={addingEntry}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                {addingEntry ? (
                  <div className="flex items-center">
                    <Loader className="w-4 h-4 animate-spin mr-2" />
                    Adding...
                  </div>
                ) : (
                  'Add Entry'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  );

  // Render goals section
  const renderGoals = () => (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Health Goals</h3>
        <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
          Edit Goals
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-4 bg-red-50 rounded-lg border border-red-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Heart className="w-4 h-4 text-red-600" />
              <span className="font-medium text-red-900">Blood Pressure</span>
            </div>
            <Target className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-sm text-red-800">
            Goal: {goals.bloodPressure?.systolic}/{goals.bloodPressure?.diastolic} mmHg
          </p>
          <p className="text-xs text-red-600 mt-1">
            Current: {getLatestValue('bloodPressure') || 'No data'}
          </p>
        </div>

        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Scale className="w-4 h-4 text-blue-600" />
              <span className="font-medium text-blue-900">Weight</span>
            </div>
            <Target className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-sm text-blue-800">Goal: {goals.weight} lbs</p>
          <p className="text-xs text-blue-600 mt-1">
            Current: {getLatestValue('weight') || 'No data'} lbs
          </p>
        </div>

        <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Moon className="w-4 h-4 text-indigo-600" />
              <span className="font-medium text-indigo-900">Sleep</span>
            </div>
            <Target className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-sm text-indigo-800">Goal: {goals.sleep} hours/night</p>
          <p className="text-xs text-indigo-600 mt-1">
            Recent avg: {healthData.length > 0 ? 
              (healthData.slice(-7).reduce((sum, entry) => sum + (entry.sleep.hours || 0), 0) / 7).toFixed(1)
              : '0'} hrs
          </p>
        </div>
      </div>
    </div>
  );

  // Render summary stats
  const renderSummaryStats = () => {
    const recentData = healthData.slice(-30); // Last 30 days
    
    const stats = {
      totalEntries: healthData.length,
      entriesThisMonth: recentData.length,
      avgBP: recentData.length > 0 ? 
        Math.round(recentData.reduce((sum, entry) => sum + entry.bloodPressure.systolic, 0) / recentData.length) :
        0,
      avgSleep: recentData.length > 0 ?
        (recentData.reduce((sum, entry) => sum + (entry.sleep.hours || 0), 0) / recentData.length).toFixed(1) :
        0,
      daysTracked: new Set(recentData.map(entry => format(parseISO(entry.date), 'yyyy-MM-dd'))).size,
      consistency: recentData.length > 0 ? Math.round((new Set(recentData.map(entry => format(parseISO(entry.date), 'yyyy-MM-dd'))).size / 30) * 100) : 0
    };

    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200 text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Database className="w-6 h-6 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.totalEntries}</div>
          <div className="text-sm text-gray-600">Total Entries</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200 text-center">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Calendar className="w-6 h-6 text-green-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.daysTracked}</div>
          <div className="text-sm text-gray-600">Days This Month</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200 text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Target className="w-6 h-6 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.consistency}%</div>
          <div className="text-sm text-gray-600">Consistency</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200 text-center">
          <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <TrendingUp className="w-6 h-6 text-yellow-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{insights.length}</div>
          <div className="text-sm text-gray-600">Active Insights</div>
        </div>
      </div>
    );
  };

  // Render device integration section
  const renderDeviceIntegration = () => (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Device Integration</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
          <div className="flex items-center space-x-3">
            <Watch className="w-8 h-8 text-blue-600" />
            <div>
              <p className="font-medium text-gray-900">Apple Watch</p>
              <p className="text-sm text-gray-600">Sync heart rate, activity</p>
            </div>
          </div>
          <button className="w-full mt-3 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors duration-200">
            Connect
          </button>
        </div>

        <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
          <div className="flex items-center space-x-3">
            <Activity className="w-8 h-8 text-green-600" />
            <div>
              <p className="font-medium text-gray-900">Fitbit</p>
              <p className="text-sm text-gray-600">Sync steps, sleep, weight</p>
            </div>
          </div>
          <button className="w-full mt-3 px-4 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors duration-200">
            Connect
          </button>
        </div>

        <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
          <div className="flex items-center space-x-3">
            <Smartphone className="w-8 h-8 text-purple-600" />
            <div>
              <p className="font-medium text-gray-900">Google Fit</p>
              <p className="text-sm text-gray-600">Sync all health metrics</p>
            </div>
          </div>
          <button className="w-full mt-3 px-4 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors duration-200">
            Connect
          </button>
        </div>
      </div>
      
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start space-x-2">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium">Automatic Data Sync</p>
            <p>Connect your devices to automatically import health data and get more accurate insights.</p>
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
          <Loader className="w-12 w-12 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading your health data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Health Tracker</h1>
              <p className="text-gray-600 mt-1">
                Monitor your health metrics and track your wellness journey
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setNotifications(!notifications)}
                className={`p-2 rounded-lg transition-colors duration-200 ${
                  notifications ? 'text-blue-600 bg-blue-50' : 'text-gray-400 hover:text-gray-600'
                }`}
                title={notifications ? 'Disable notifications' : 'Enable notifications'}
              >
                {notifications ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
              </button>
              
              <button
                onClick={exportHealthData}
                className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </button>
              
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Entry
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Alerts */}
        {renderAlerts()}

        {/* Summary Stats */}
        {renderSummaryStats()}

        {/* Health Insights */}
        {renderInsights()}

        {/* Goals */}
        {renderGoals()}

        {/* Metric Cards */}
        {renderMetricCards()}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chart and Data */}
          <div className="lg:col-span-2">
            {healthData.length > 0 ? (
              <div className="space-y-6">
                {renderChartView()}
                
                {/* View Toggle */}
                <div className="flex items-center justify-center space-x-2">
                  <div className="flex border border-gray-300 rounded-lg">
                    <button
                      onClick={() => setViewMode('chart')}
                      className={`px-4 py-2 text-sm font-medium ${
                        viewMode === 'chart'
                          ? 'bg-blue-50 text-blue-600 border-blue-200'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <LineChart className="w-4 h-4 mr-2" />
                      Chart View
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`px-4 py-2 text-sm font-medium border-l border-gray-300 ${
                        viewMode === 'list'
                          ? 'bg-blue-50 text-blue-600 border-blue-200'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <List className="w-4 h-4 mr-2" />
                      List View
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <Activity className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Start Your Health Journey
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  Begin tracking your health metrics to unlock personalized insights, 
                  trends analysis, and wellness recommendations.
                </p>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
                >
                  Add Your First Entry
                </button>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Recent Entries */}
            {renderRecentEntries()}
            
            {/* Device Integration */}
            {renderDeviceIntegration()}
            
            {/* Quick Actions */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link
                  to="/user/ai-consultation"
                  className="flex items-center p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors duration-200"
                >
                  <MessageSquare className="w-5 h-5 text-blue-600 mr-3" />
                  <span className="font-medium text-blue-900">Discuss with AI Doctor</span>
                </Link>
                
                <Link
                  to="/user/appointments"
                  className="flex items-center p-3 bg-green-50 rounded-lg hover:bg-green-100 transition-colors duration-200"
                >
                  <Calendar className="w-5 h-5 text-green-600 mr-3" />
                  <span className="font-medium text-green-900">Book Appointment</span>
                </Link>
                
                <Link
                  to="/user/find-hospitals"
                  className="flex items-center p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors duration-200"
                >
                  <MapPin className="w-5 h-5 text-purple-600 mr-3" />
                  <span className="font-medium text-purple-900">Find Healthcare</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Entry Modal */}
      {renderAddEntryModal()}

      {/* Health Tips Footer */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-t border-blue-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Lightbulb className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                Daily Health Tip
              </h3>
              <p className="text-blue-800 mb-4">
                Consistency is key to effective health tracking. Try to log your metrics 
                at the same time each day for the most accurate trends and insights.
              </p>
              <div className="flex items-center space-x-4">
                <Link
                  to="/user/ai-consultation"
                  className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                >
                  Get Personalized Tips →
                </Link>
                <button className="text-blue-600 hover:text-blue-800 font-medium text-sm">
                  Learn More About Health Tracking
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthTracker;
