import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { useHealth } from '../../../hooks/useHealth';
import { useTheme } from '../../../context/ThemeContext';
import { useApi } from '../../../hooks/useApi';

// Components
import DashboardHeader from '../../common/DashboardHeader';
import StatisticsCards from '../../common/StatisticsCards';
import ChartContainer from '../../common/ChartContainer';
import LoadingSpinner from '../../common/LoadingSpinner';
import ErrorMessage from '../../common/ErrorMessage';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import Card from '../../common/Card';
import ProgressBar from '../../common/ProgressBar';
import Badge from '../../common/Badge';

// Health-specific components
import HealthScoreDisplay from '../../health/HealthScoreDisplay';
import VitalSignsChart from '../../health/VitalSignsChart';
import MedicationTracker from '../../health/MedicationTracker';
import AppointmentCard from '../../health/AppointmentCard';
import SymptomTracker from '../../health/SymptomTracker';
import AIConsultationCard from '../../health/AIConsultationCard';
import HealthInsights from '../../health/HealthInsights';
import QuickActions from '../../common/QuickActions';
import NotificationCenter from '../../common/NotificationCenter';

// Icons
import {
  FiHeart,
  FiActivity,
  FiCalendar,
  FiPill,
  FiTrendingUp,
  FiTrendingDown,
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiUser,
  FiPhone,
  FiMessageSquare,
  FiPlus,
  FiEye,
  FiEdit,
  FiRefreshCw,
  FiDownload,
  FiBell,
  FiSettings,
  FiInfo,
  FiBarChart3,
  FiZap,
  FiShield,
  FiTarget,
  FiAward,
  FiBookOpen,
  FiMap,
  FiCamera,
  FiMic,
  FiVideo,
  FiHeadphones
} from 'react-icons/fi';

// Dashboard sections
const DASHBOARD_SECTIONS = {
  HEALTH_OVERVIEW: 'health_overview',
  VITAL_SIGNS: 'vital_signs',
  MEDICATIONS: 'medications',
  APPOINTMENTS: 'appointments',
  AI_INSIGHTS: 'ai_insights',
  SYMPTOMS: 'symptoms',
  GOALS: 'goals'
};

// Time periods for data analysis
const TIME_PERIODS = {
  TODAY: 'today',
  WEEK: 'week',
  MONTH: 'month',
  THREE_MONTHS: '3months',
  YEAR: 'year'
};

// Health goals categories
const HEALTH_GOALS = {
  WEIGHT_MANAGEMENT: 'weight_management',
  BLOOD_PRESSURE: 'blood_pressure',
  EXERCISE: 'exercise',
  MEDICATION_ADHERENCE: 'medication_adherence',
  SLEEP_QUALITY: 'sleep_quality',
  STRESS_MANAGEMENT: 'stress_management',
  NUTRITION: 'nutrition',
  PREVENTIVE_CARE: 'preventive_care'
};

const UserDashboard = () => {
  const navigate = useNavigate();
  const { user, hasPermission, PERMISSIONS } = useAuth();
  const {
    healthScore,
    vitalSigns,
    currentSymptoms,
    medications,
    upcomingAppointments,
    healthInsights,
    healthAlerts,
    fetchHealthRecords,
    addDailyHealthData,
    analyzeHealthData,
    startConsultation,
    loading,
    errors,
    clearError
  } = useHealth();
  const { theme, device } = useTheme();
  const api = useApi();

  // State management
  const [selectedPeriod, setSelectedPeriod] = useState(TIME_PERIODS.WEEK);
  const [activeDashboardSections, setActiveDashboardSections] = useState([
    DASHBOARD_SECTIONS.HEALTH_OVERVIEW,
    DASHBOARD_SECTIONS.VITAL_SIGNS,
    DASHBOARD_SECTIONS.APPOINTMENTS,
    DASHBOARD_SECTIONS.MEDICATIONS
  ]);
  const [refreshing, setRefreshing] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [selectedHealthGoal, setSelectedHealthGoal] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    healthMetrics: null,
    recentActivities: [],
    healthGoals: [],
    recommendations: [],
    todaysSchedule: [],
    emergencyContacts: [],
    notifications: []
  });

  // Modal states
  const [showVitalSignsModal, setShowVitalSignsModal] = useState(false);
  const [showSymptomsModal, setShowSymptomsModal] = useState(false);
  const [showMedicationModal, setShowMedicationModal] = useState(false);
  const [showHealthGoalsModal, setShowHealthGoalsModal] = useState(false);
  const [showAIConsultationModal, setShowAIConsultationModal] = useState(false);

  // Initialize dashboard
  useEffect(() => {
    if (!hasPermission(PERMISSIONS.VIEW_OWN_HEALTH_DATA)) {
      navigate('/unauthorized');
      return;
    }

    initializeDashboard();
  }, [hasPermission, navigate]);

  // Auto-refresh dashboard data
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshDashboardData();
      }
    }, 5 * 60 * 1000); // Every 5 minutes when tab is visible

    return () => clearInterval(interval);
  }, []);

  // Update dashboard when period changes
  useEffect(() => {
    if (selectedPeriod) {
      fetchPeriodData(selectedPeriod);
    }
  }, [selectedPeriod]);

  // Initialize dashboard data
  const initializeDashboard = async () => {
    try {
      setRefreshing(true);
      
      await Promise.all([
        fetchDashboardMetrics(),
        fetchRecentActivities(),
        fetchHealthGoals(),
        fetchTodaysSchedule(),
        fetchNotifications(),
        fetchEmergencyContacts()
      ]);

    } catch (error) {
      console.error('Dashboard initialization failed:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Fetch dashboard metrics
  const fetchDashboardMetrics = async () => {
    try {
      const [healthMetrics, insights] = await Promise.all([
        api.get('health/dashboard-metrics'),
        api.get('health/insights')
      ]);

      setDashboardData(prev => ({
        ...prev,
        healthMetrics,
        insights
      }));
    } catch (error) {
      console.error('Failed to fetch dashboard metrics:', error);
    }
  };

  // Fetch recent activities
  const fetchRecentActivities = async () => {
    try {
      const activities = await api.get('health/recent-activities', {
        params: { limit: 10 }
      });

      setDashboardData(prev => ({
        ...prev,
        recentActivities: activities
      }));
    } catch (error) {
      console.error('Failed to fetch recent activities:', error);
    }
  };

  // Fetch health goals
  const fetchHealthGoals = async () => {
    try {
      const goals = await api.get('health/goals');

      setDashboardData(prev => ({
        ...prev,
        healthGoals: goals
      }));
    } catch (error) {
      console.error('Failed to fetch health goals:', error);
    }
  };

  // Fetch today's schedule
  const fetchTodaysSchedule = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [appointments, medications, reminders] = await Promise.all([
        api.get('appointments', { params: { date: today } }),
        api.get('medications/todays-doses'),
        api.get('health/reminders', { params: { date: today } })
      ]);

      const schedule = [
        ...appointments.map(apt => ({ type: 'appointment', ...apt })),
        ...medications.map(med => ({ type: 'medication', ...med })),
        ...reminders.map(rem => ({ type: 'reminder', ...rem }))
      ].sort((a, b) => new Date(a.scheduledTime || a.time) - new Date(b.scheduledTime || b.time));

      setDashboardData(prev => ({
        ...prev,
        todaysSchedule: schedule
      }));
    } catch (error) {
      console.error('Failed to fetch today\'s schedule:', error);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const notifications = await api.get('notifications', {
        params: { limit: 5, unread: true }
      });

      setDashboardData(prev => ({
        ...prev,
        notifications
      }));
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  // Fetch emergency contacts
  const fetchEmergencyContacts = async () => {
    try {
      const contacts = await api.get('user/emergency-contacts');

      setDashboardData(prev => ({
        ...prev,
        emergencyContacts: contacts
      }));
    } catch (error) {
      console.error('Failed to fetch emergency contacts:', error);
    }
  };

  // Refresh dashboard data
  const refreshDashboardData = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        analyzeHealthData(),
        fetchDashboardMetrics(),
        fetchNotifications()
      ]);
    } catch (error) {
      console.error('Dashboard refresh failed:', error);
    } finally {
      setRefreshing(false);
    }
  }, [analyzeHealthData]);

  // Fetch data for specific period
  const fetchPeriodData = async (period) => {
    try {
      const periodData = await api.get(`health/period-data/${period}`);
      
      setDashboardData(prev => ({
        ...prev,
        periodData
      }));
    } catch (error) {
      console.error(`Failed to fetch ${period} data:`, error);
    }
  };

  // Handle quick actions
  const handleQuickAction = (action) => {
    switch (action) {
      case 'add_vital_signs':
        setShowVitalSignsModal(true);
        break;
      case 'log_symptoms':
        setShowSymptomsModal(true);
        break;
      case 'take_medication':
        setShowMedicationModal(true);
        break;
      case 'book_appointment':
        navigate('/appointments/book');
        break;
      case 'ai_consultation':
        setShowAIConsultationModal(true);
        break;
      case 'emergency_call':
        handleEmergencyCall();
        break;
      default:
        console.log('Unknown quick action:', action);
    }
    setShowQuickActions(false);
  };

  // Handle emergency call
  const handleEmergencyCall = () => {
    const emergencyNumber = dashboardData.emergencyContacts[0]?.phone || '911';
    window.location.href = `tel:${emergencyNumber}`;
  };

  // Start AI consultation
  const handleStartAIConsultation = async (symptoms = []) => {
    try {
      const consultation = await startConsultation(symptoms);
      navigate(`/ai-consultation/${consultation.id}`);
    } catch (error) {
      console.error('Failed to start AI consultation:', error);
    }
  };

  // Calculate health statistics
  const healthStats = useMemo(() => {
    const stats = [];

    // Health Score
    if (healthScore) {
      stats.push({
        title: 'Health Score',
        value: healthScore,
        suffix: '/100',
        icon: <FiHeart />,
        color: healthScore >= 80 ? theme.colors.medical.success : 
               healthScore >= 60 ? theme.colors.medical.warning : 
               theme.colors.medical.error,
        change: dashboardData.healthMetrics?.healthScoreChange || 0,
        changeType: (dashboardData.healthMetrics?.healthScoreChange || 0) >= 0 ? 'positive' : 'negative'
      });
    }

    // Blood Pressure
    if (vitalSigns?.bloodPressure) {
      const { systolic, diastolic } = vitalSigns.bloodPressure;
      stats.push({
        title: 'Blood Pressure',
        value: `${systolic}/${diastolic}`,
        suffix: 'mmHg',
        icon: <FiActivity />,
        color: systolic <= 120 && diastolic <= 80 ? theme.colors.medical.success : theme.colors.medical.warning,
        status: systolic <= 120 && diastolic <= 80 ? 'Normal' : 'Elevated'
      });
    }

    // Upcoming Appointments
    stats.push({
      title: 'Upcoming Appointments',
      value: upcomingAppointments?.length || 0,
      icon: <FiCalendar />,
      color: theme.colors.primary[500],
      action: () => navigate('/appointments')
    });

    // Medications
    stats.push({
      title: 'Active Medications',
      value: medications?.length || 0,
      icon: <FiPill />,
      color: theme.colors.medical.info,
      adherence: dashboardData.healthMetrics?.medicationAdherence
    });

    return stats;
  }, [healthScore, vitalSigns, upcomingAppointments, medications, dashboardData, theme]);

  // Today's schedule items
  const todaysScheduleItems = useMemo(() => {
    return dashboardData.todaysSchedule.map(item => {
      const time = new Date(item.scheduledTime || item.time).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });

      switch (item.type) {
        case 'appointment':
          return {
            id: item.id,
            time,
            title: `Appointment with Dr. ${item.doctorName}`,
            subtitle: item.type || 'Medical Consultation',
            icon: <FiCalendar />,
            color: theme.colors.primary[500],
            status: item.status,
            action: () => navigate(`/appointments/${item.id}`)
          };

        case 'medication':
          return {
            id: item.id,
            time,
            title: item.medicationName,
            subtitle: `${item.dosage} - ${item.route}`,
            icon: <FiPill />,
            color: theme.colors.medical.info,
            taken: item.taken,
            action: () => recordMedicationTaken(item.id)
          };

        case 'reminder':
          return {
            id: item.id,
            time,
            title: item.title,
            subtitle: item.description,
            icon: <FiBell />,
            color: theme.colors.medical.warning,
            completed: item.completed
          };

        default:
          return item;
      }
    });
  }, [dashboardData.todaysSchedule, theme, navigate]);

  // Quick actions configuration
  const quickActions = [
    {
      id: 'add_vital_signs',
      title: 'Add Vital Signs',
      icon: <FiActivity />,
      color: theme.colors.medical.info,
      description: 'Record blood pressure, heart rate, etc.'
    },
    {
      id: 'log_symptoms',
      title: 'Log Symptoms',
      icon: <FiAlertCircle />,
      color: theme.colors.medical.warning,
      description: 'Track how you\'re feeling today'
    },
    {
      id: 'ai_consultation',
      title: 'AI Consultation',
      icon: <FiMessageSquare />,
      color: theme.colors.primary[500],
      description: 'Chat with AI doctor'
    },
    {
      id: 'book_appointment',
      title: 'Book Appointment',
      icon: <FiCalendar />,
      color: theme.colors.medical.success,
      description: 'Schedule with a healthcare provider'
    },
    {
      id: 'take_medication',
      title: 'Take Medication',
      icon: <FiPill />,
      color: theme.colors.medical.info,
      description: 'Mark medication as taken'
    },
    {
      id: 'emergency_call',
      title: 'Emergency Call',
      icon: <FiPhone />,
      color: theme.colors.medical.error,
      description: 'Call emergency services'
    }
  ];

  if (loading.healthRecords) {
    return (
      <div className="user-dashboard loading">
        <LoadingSpinner size="lg" />
        <p>Loading your health dashboard...</p>
      </div>
    );
  }

  return (
    <div className="user-dashboard">
      {/* Dashboard Header */}
      <DashboardHeader
        title={`Welcome back, ${user.firstName || 'User'}!`}
        subtitle="Here's your health overview for today"
        user={user}
        notifications={dashboardData.notifications}
        onRefresh={refreshDashboardData}
        refreshing={refreshing}
      />

      {/* Quick Actions Floating Button */}
      <div className="quick-actions-fab">
        <Button
          onClick={() => setShowQuickActions(true)}
          className="fab-primary"
          size="lg"
        >
          <FiPlus />
        </Button>
      </div>

      {/* Error Display */}
      {Object.keys(errors).length > 0 && (
        <div className="error-container">
          {Object.entries(errors).map(([key, error]) => (
            <ErrorMessage 
              key={key} 
              message={error} 
              onClose={() => clearError(key)} 
            />
          ))}
        </div>
      )}

      {/* Health Alerts */}
      {healthAlerts && healthAlerts.length > 0 && (
        <div className="health-alerts-container">
          {healthAlerts.map((alert) => (
            <div key={alert.id} className={`health-alert ${alert.type}`}>
              <div className="alert-icon">
                {alert.priority === 'critical' ? <FiAlertCircle /> : <FiInfo />}
              </div>
              <div className="alert-content">
                <h4 className="alert-title">{alert.message}</h4>
                {alert.actionRequired && (
                  <Button size="sm" variant="outline" className="alert-action">
                    {alert.actionText || 'Take Action'}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Dashboard Content */}
      <div className="dashboard-content">
        {/* Statistics Cards */}
        <div className="stats-section">
          <StatisticsCards stats={healthStats} />
        </div>

        {/* Dashboard Grid */}
        <div className="dashboard-grid">
          {/* Health Overview Section */}
          {activeDashboardSections.includes(DASHBOARD_SECTIONS.HEALTH_OVERVIEW) && (
            <div className="dashboard-section health-overview">
              <Card className="health-overview-card">
                <div className="card-header">
                  <h3 className="card-title">Health Overview</h3>
                  <div className="card-actions">
                    <select
                      value={selectedPeriod}
                      onChange={(e) => setSelectedPeriod(e.target.value)}
                      className="period-selector"
                    >
                      <option value={TIME_PERIODS.TODAY}>Today</option>
                      <option value={TIME_PERIODS.WEEK}>This Week</option>
                      <option value={TIME_PERIODS.MONTH}>This Month</option>
                      <option value={TIME_PERIODS.THREE_MONTHS}>3 Months</option>
                      <option value={TIME_PERIODS.YEAR}>This Year</option>
                    </select>
                  </div>
                </div>
                
                <div className="health-overview-content">
                  <div className="health-score-section">
                    <HealthScoreDisplay
                      score={healthScore}
                      trend={dashboardData.healthMetrics?.scoreChange}
                      insights={healthInsights}
                    />
                  </div>

                  <div className="health-insights-section">
                    <HealthInsights
                      insights={healthInsights}
                      recommendations={dashboardData.recommendations}
                      onActionClick={(action) => handleQuickAction(action)}
                    />
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Today's Schedule */}
          <div className="dashboard-section todays-schedule">
            <Card>
              <div className="card-header">
                <h3 className="card-title">
                  <FiClock />
                  Today's Schedule
                </h3>
                <span className="schedule-count">
                  {todaysScheduleItems.length} items
                </span>
              </div>

              <div className="schedule-list">
                {todaysScheduleItems.length > 0 ? (
                  todaysScheduleItems.map((item) => (
                    <div key={item.id} className="schedule-item">
                      <div className="schedule-time">
                        {item.time}
                      </div>
                      <div className="schedule-icon" style={{ color: item.color }}>
                        {item.icon}
                      </div>
                      <div className="schedule-content">
                        <div className="schedule-title">{item.title}</div>
                        <div className="schedule-subtitle">{item.subtitle}</div>
                      </div>
                      <div className="schedule-actions">
                        {item.taken !== undefined && (
                          <Button
                            size="sm"
                            variant={item.taken ? "success" : "outline"}
                            onClick={item.action}
                            disabled={item.taken}
                          >
                            {item.taken ? <FiCheckCircle /> : <FiClock />}
                          </Button>
                        )}
                        {item.status && (
                          <Badge variant={item.status === 'confirmed' ? 'success' : 'warning'}>
                            {item.status}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-schedule">
                    <p>No items scheduled for today</p>
                    <Button onClick={() => navigate('/appointments/book')} size="sm">
                      Schedule Appointment
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Vital Signs Chart */}
          {activeDashboardSections.includes(DASHBOARD_SECTIONS.VITAL_SIGNS) && (
            <div className="dashboard-section vital-signs-section">
              <Card>
                <div className="card-header">
                  <h3 className="card-title">
                    <FiActivity />
                    Vital Signs Trends
                  </h3>
                  <Button
                    size="sm"
                    onClick={() => setShowVitalSignsModal(true)}
                  >
                    <FiPlus />
                    Add Data
                  </Button>
                </div>

                <VitalSignsChart
                  data={vitalSigns}
                  period={selectedPeriod}
                  onAddData={() => setShowVitalSignsModal(true)}
                />
              </Card>
            </div>
          )}

          {/* Medications Section */}
          {activeDashboardSections.includes(DASHBOARD_SECTIONS.MEDICATIONS) && (
            <div className="dashboard-section medications-section">
              <Card>
                <div className="card-header">
                  <h3 className="card-title">
                    <FiPill />
                    Medications
                  </h3>
                  <Link to="/medications" className="view-all-link">
                    View All
                  </Link>
                </div>

                <MedicationTracker
                  medications={medications}
                  onTakeMedication={(medicationId) => recordMedicationTaken(medicationId)}
                  onAddMedication={() => setShowMedicationModal(true)}
                  compact={true}
                />
              </Card>
            </div>
          )}

          {/* Appointments Section */}
          {activeDashboardSections.includes(DASHBOARD_SECTIONS.APPOINTMENTS) && (
            <div className="dashboard-section appointments-section">
              <Card>
                <div className="card-header">
                  <h3 className="card-title">
                    <FiCalendar />
                    Upcoming Appointments
                  </h3>
                  <Link to="/appointments" className="view-all-link">
                    View All
                  </Link>
                </div>

                <div className="appointments-list">
                  {upcomingAppointments && upcomingAppointments.length > 0 ? (
                    upcomingAppointments.slice(0, 3).map((appointment) => (
                      <AppointmentCard
                        key={appointment.id}
                        appointment={appointment}
                        onView={() => navigate(`/appointments/${appointment.id}`)}
                        onCancel={(id) => cancelAppointment(id)}
                        compact={true}
                      />
                    ))
                  ) : (
                    <div className="no-appointments">
                      <p>No upcoming appointments</p>
                      <Button onClick={() => navigate('/appointments/book')}>
                        Book Appointment
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* AI Insights Section */}
          {activeDashboardSections.includes(DASHBOARD_SECTIONS.AI_INSIGHTS) && (
            <div className="dashboard-section ai-insights-section">
              <Card>
                <div className="card-header">
                  <h3 className="card-title">
                    <FiZap />
                    AI Health Insights
                  </h3>
                  <Button
                    size="sm"
                    onClick={() => setShowAIConsultationModal(true)}
                  >
                    <FiMessageSquare />
                    Consult AI
                  </Button>
                </div>

                <AIConsultationCard
                  insights={healthInsights}
                  recommendations={dashboardData.recommendations}
                  onStartConsultation={handleStartAIConsultation}
                  compact={true}
                />
              </Card>
            </div>
          )}

          {/* Symptoms Tracking */}
          {activeDashboardSections.includes(DASHBOARD_SECTIONS.SYMPTOMS) && (
            <div className="dashboard-section symptoms-section">
              <Card>
                <div className="card-header">
                  <h3 className="card-title">
                    <FiAlertCircle />
                    Recent Symptoms
                  </h3>
                  <Button
                    size="sm"
                    onClick={() => setShowSymptomsModal(true)}
                  >
                    <FiPlus />
                    Log Symptom
                  </Button>
                </div>

                <SymptomTracker
                  symptoms={currentSymptoms}
                  onAddSymptom={() => setShowSymptomsModal(true)}
                  onAnalyzeSymptoms={() => analyzeHealthData()}
                  compact={true}
                />
              </Card>
            </div>
          )}

          {/* Health Goals */}
          {activeDashboardSections.includes(DASHBOARD_SECTIONS.GOALS) && (
            <div className="dashboard-section health-goals-section">
              <Card>
                <div className="card-header">
                  <h3 className="card-title">
                    <FiTarget />
                    Health Goals
                  </h3>
                  <Button
                    size="sm"
                    onClick={() => setShowHealthGoalsModal(true)}
                  >
                    <FiPlus />
                    Add Goal
                  </Button>
                </div>

                <div className="health-goals-grid">
                  {dashboardData.healthGoals && dashboardData.healthGoals.length > 0 ? (
                    dashboardData.healthGoals.slice(0, 4).map((goal) => (
                      <div key={goal.id} className="health-goal-card">
                        <div className="goal-header">
                          <h4 className="goal-title">{goal.title}</h4>
                          <Badge variant={goal.status === 'on_track' ? 'success' : 'warning'}>
                            {goal.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        
                        <div className="goal-progress">
                          <ProgressBar 
                            value={goal.progress}
                            max={100}
                            color={goal.progress >= 80 ? 'success' : goal.progress >= 50 ? 'warning' : 'error'}
                          />
                          <span className="progress-text">{goal.progress}% Complete</span>
                        </div>

                        <div className="goal-target">
                          <span className="goal-current">{goal.currentValue} {goal.unit}</span>
                          <span className="goal-separator">of</span>
                          <span className="goal-target-value">{goal.targetValue} {goal.unit}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-goals">
                      <p>Set health goals to track your progress</p>
                      <Button onClick={() => setShowHealthGoalsModal(true)}>
                        Create Goal
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* Recent Activity Feed */}
          <div className="dashboard-section activity-feed">
            <Card>
              <div className="card-header">
                <h3 className="card-title">
                  <FiActivity />
                  Recent Activity
                </h3>
                <Link to="/activity" className="view-all-link">
                  View All
                </Link>
              </div>

              <div className="activity-list">
                {dashboardData.recentActivities.length > 0 ? (
                  dashboardData.recentActivities.slice(0, 5).map((activity) => (
                    <div key={activity.id} className="activity-item">
                      <div className="activity-icon" style={{ color: activity.color }}>
                        {activity.icon}
                      </div>
                      <div className="activity-content">
                        <div className="activity-title">{activity.title}</div>
                        <div className="activity-description">{activity.description}</div>
                        <div className="activity-time">{activity.timeAgo}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-activity">
                    <p>No recent activity</p>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Emergency Contacts */}
          <div className="dashboard-section emergency-contacts">
            <Card>
              <div className="card-header">
                <h3 className="card-title">
                  <FiShield />
                  Emergency Contacts
                </h3>
                <Link to="/profile/emergency-contacts" className="edit-link">
                  <FiEdit />
                  Edit
                </Link>
              </div>

              <div className="emergency-contacts-list">
                {dashboardData.emergencyContacts.length > 0 ? (
                  dashboardData.emergencyContacts.slice(0, 3).map((contact) => (
                    <div key={contact.id} className="emergency-contact">
                      <div className="contact-info">
                        <div className="contact-name">{contact.name}</div>
                        <div className="contact-relationship">{contact.relationship}</div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.location.href = `tel:${contact.phone}`}
                      >
                        <FiPhone />
                        Call
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="no-contacts">
                    <p>Add emergency contacts for quick access</p>
                    <Button onClick={() => navigate('/profile/emergency-contacts')}>
                      Add Contacts
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Quick Actions Modal */}
      {showQuickActions && (
        <Modal
          title="Quick Actions"
          onClose={() => setShowQuickActions(false)}
          size="md"
        >
          <QuickActions
            actions={quickActions}
            onActionClick={handleQuickAction}
            onClose={() => setShowQuickActions(false)}
          />
        </Modal>
      )}

      {/* Vital Signs Modal */}
      {showVitalSignsModal && (
        <Modal
          title="Add Vital Signs"
          onClose={() => setShowVitalSignsModal(false)}
          size="lg"
        >
          {/* Vital Signs Form Component would go here */}
          <div className="modal-placeholder">
            <p>Vital Signs Form Component</p>
            <Button onClick={() => setShowVitalSignsModal(false)}>
              Close
            </Button>
          </div>
        </Modal>
      )}

      {/* Symptoms Modal */}
      {showSymptomsModal && (
        <Modal
          title="Log Symptoms"
          onClose={() => setShowSymptomsModal(false)}
          size="lg"
        >
          {/* Symptom Logging Form Component would go here */}
          <div className="modal-placeholder">
            <p>Symptom Logging Form Component</p>
            <Button onClick={() => setShowSymptomsModal(false)}>
              Close
            </Button>
          </div>
        </Modal>
      )}

      {/* AI Consultation Modal */}
      {showAIConsultationModal && (
        <Modal
          title="Start AI Consultation"
          onClose={() => setShowAIConsultationModal(false)}
          size="lg"
        >
          <div className="ai-consultation-start">
            <p>Describe your symptoms or health concerns to start a consultation with our AI doctor.</p>
            <Button
              onClick={() => handleStartAIConsultation(currentSymptoms)}
              className="btn-primary"
            >
              Start Consultation
            </Button>
          </div>
        </Modal>
      )}

      {/* Health Goals Modal */}
      {showHealthGoalsModal && (
        <Modal
          title="Health Goals"
          onClose={() => setShowHealthGoalsModal(false)}
          size="lg"
        >
          {/* Health Goals Management Component would go here */}
          <div className="modal-placeholder">
            <p>Health Goals Management Component</p>
            <Button onClick={() => setShowHealthGoalsModal(false)}>
              Close
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default UserDashboard;
