import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { useApi } from '../../../hooks/useApi';
import { useTheme } from '../../../context/ThemeContext';

// Dashboard Components
import DashboardHeader from '../../common/DashboardHeader';
import StatisticsCards from '../../common/StatisticsCards';
import ChartContainer from '../../common/ChartContainer';
import DataTable from '../../common/DataTable';
import LoadingSpinner from '../../common/LoadingSpinner';
import ErrorMessage from '../../common/ErrorMessage';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import Card from '../../common/Card';

// Hospital specific components
import DoctorManagement from './DoctorManagement';
import AppointmentManager from './AppointmentManager';
import PatientRecords from './PatientRecords';
import HospitalSettings from './HospitalSettings';
import RevenueAnalytics from './RevenueAnalytics';
import ResourceManagement from './ResourceManagement';
import QualityMetrics from './QualityMetrics';
import StaffScheduling from './StaffScheduling';

// Icons
import {
  FiUsers,
  FiCalendar,
  FiActivity,
  FiDollarSign,
  FiTrendingUp,
  FiTrendingDown,
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiUser,
  FiUserPlus,
  FiSettings,
  FiBell,
  FiFilter,
  FiDownload,
  FiRefreshCw,
  FiEye,
  FiEdit,
  FiTrash2,
  FiPlus,
  FiBarChart3,
  FiPieChart,
  FiMapPin,
  FiBed
} from 'react-icons/fi';

// Dashboard tabs configuration
const DASHBOARD_TABS = {
  OVERVIEW: 'overview',
  DOCTORS: 'doctors',
  APPOINTMENTS: 'appointments',
  PATIENTS: 'patients',
  ANALYTICS: 'analytics',
  RESOURCES: 'resources',
  STAFF: 'staff',
  SETTINGS: 'settings'
};

// Time periods for analytics
const TIME_PERIODS = {
  TODAY: 'today',
  WEEK: 'week',
  MONTH: 'month',
  QUARTER: 'quarter',
  YEAR: 'year'
};

// Status types
const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show'
};

const DOCTOR_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ON_LEAVE: 'on_leave',
  BUSY: 'busy'
};

const HospitalDashboard = () => {
  const navigate = useNavigate();
  const { user, hasPermission, PERMISSIONS } = useAuth();
  const api = useApi();
  const { theme, device } = useTheme();

  // State management
  const [activeTab, setActiveTab] = useState(DASHBOARD_TABS.OVERVIEW);
  const [selectedPeriod, setSelectedPeriod] = useState(TIME_PERIODS.MONTH);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState({});

  // Dashboard data state
  const [dashboardData, setDashboardData] = useState({
    overview: {
      totalPatients: 0,
      totalDoctors: 0,
      todayAppointments: 0,
      monthlyRevenue: 0,
      occupancyRate: 0,
      patientSatisfaction: 0
    },
    appointments: {
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      upcoming: [],
      recent: []
    },
    doctors: {
      total: 0,
      active: 0,
      onLeave: 0,
      busy: 0,
      list: [],
      specialties: {}
    },
    patients: {
      total: 0,
      newThisMonth: 0,
      activeToday: 0,
      recent: [],
      demographics: {}
    },
    analytics: {
      revenue: {
        current: 0,
        previous: 0,
        growth: 0,
        breakdown: {}
      },
      performance: {
        avgWaitTime: 0,
        patientSatisfaction: 0,
        doctorUtilization: 0,
        bedOccupancy: 0
      },
      trends: {
        appointments: [],
        revenue: [],
        patients: []
      }
    },
    resources: {
      beds: {
        total: 0,
        occupied: 0,
        available: 0,
        maintenance: 0
      },
      equipment: {
        total: 0,
        functional: 0,
        maintenance: 0,
        faulty: 0
      },
      staff: {
        doctors: 0,
        nurses: 0,
        support: 0,
        onDuty: 0
      }
    },
    notifications: [],
    alerts: []
  });

  // UI state
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [filters, setFilters] = useState({
    specialty: 'all',
    status: 'all',
    dateRange: 'today'
  });

  // Initialize dashboard
  useEffect(() => {
    if (!hasPermission(PERMISSIONS.MANAGE_HOSPITAL_SETTINGS)) {
      navigate('/unauthorized');
      return;
    }

    initializeDashboard();
  }, [hasPermission, navigate]);

  // Refresh data when period changes
  useEffect(() => {
    if (selectedPeriod) {
      fetchAnalytics(selectedPeriod);
    }
  }, [selectedPeriod]);

  // Auto-refresh dashboard data
  useEffect(() => {
    const interval = setInterval(() => {
      refreshDashboard();
    }, 5 * 60 * 1000); // Refresh every 5 minutes

    return () => clearInterval(interval);
  }, []);

  // Initialize dashboard data
  const initializeDashboard = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchOverviewData(),
        fetchAppointmentsData(),
        fetchDoctorsData(),
        fetchPatientsData(),
        fetchResourcesData(),
        fetchNotifications()
      ]);
    } catch (error) {
      setErrors({ general: error.message });
    } finally {
      setLoading(false);
    }
  };

  // Fetch overview statistics
  const fetchOverviewData = async () => {
    try {
      const overview = await api.get('hospital/dashboard/overview', {
        params: { hospitalId: user.hospitalId }
      });

      setDashboardData(prev => ({
        ...prev,
        overview: {
          totalPatients: overview.totalPatients || 0,
          totalDoctors: overview.totalDoctors || 0,
          todayAppointments: overview.todayAppointments || 0,
          monthlyRevenue: overview.monthlyRevenue || 0,
          occupancyRate: overview.occupancyRate || 0,
          patientSatisfaction: overview.patientSatisfaction || 0
        }
      }));
    } catch (error) {
      setErrors(prev => ({ ...prev, overview: error.message }));
    }
  };

  // Fetch appointments data
  const fetchAppointmentsData = async () => {
    try {
      const appointments = await api.get('hospital/appointments', {
        params: { 
          hospitalId: user.hospitalId,
          include: 'stats,upcoming,recent'
        }
      });

      setDashboardData(prev => ({
        ...prev,
        appointments: {
          pending: appointments.stats?.pending || 0,
          confirmed: appointments.stats?.confirmed || 0,
          completed: appointments.stats?.completed || 0,
          cancelled: appointments.stats?.cancelled || 0,
          upcoming: appointments.upcoming || [],
          recent: appointments.recent || []
        }
      }));
    } catch (error) {
      setErrors(prev => ({ ...prev, appointments: error.message }));
    }
  };

  // Fetch doctors data
  const fetchDoctorsData = async () => {
    try {
      const doctors = await api.get('hospital/doctors', {
        params: { 
          hospitalId: user.hospitalId,
          include: 'stats,specialties'
        }
      });

      setDashboardData(prev => ({
        ...prev,
        doctors: {
          total: doctors.stats?.total || 0,
          active: doctors.stats?.active || 0,
          onLeave: doctors.stats?.onLeave || 0,
          busy: doctors.stats?.busy || 0,
          list: doctors.doctors || [],
          specialties: doctors.specialties || {}
        }
      }));
    } catch (error) {
      setErrors(prev => ({ ...prev, doctors: error.message }));
    }
  };

  // Fetch patients data
  const fetchPatientsData = async () => {
    try {
      const patients = await api.get('hospital/patients', {
        params: { 
          hospitalId: user.hospitalId,
          include: 'stats,recent,demographics'
        }
      });

      setDashboardData(prev => ({
        ...prev,
        patients: {
          total: patients.stats?.total || 0,
          newThisMonth: patients.stats?.newThisMonth || 0,
          activeToday: patients.stats?.activeToday || 0,
          recent: patients.recent || [],
          demographics: patients.demographics || {}
        }
      }));
    } catch (error) {
      setErrors(prev => ({ ...prev, patients: error.message }));
    }
  };

  // Fetch analytics data
  const fetchAnalytics = async (period = selectedPeriod) => {
    try {
      const analytics = await api.get('hospital/analytics', {
        params: { 
          hospitalId: user.hospitalId,
          period
        }
      });

      setDashboardData(prev => ({
        ...prev,
        analytics: {
          revenue: {
            current: analytics.revenue?.current || 0,
            previous: analytics.revenue?.previous || 0,
            growth: analytics.revenue?.growth || 0,
            breakdown: analytics.revenue?.breakdown || {}
          },
          performance: {
            avgWaitTime: analytics.performance?.avgWaitTime || 0,
            patientSatisfaction: analytics.performance?.patientSatisfaction || 0,
            doctorUtilization: analytics.performance?.doctorUtilization || 0,
            bedOccupancy: analytics.performance?.bedOccupancy || 0
          },
          trends: {
            appointments: analytics.trends?.appointments || [],
            revenue: analytics.trends?.revenue || [],
            patients: analytics.trends?.patients || []
          }
        }
      }));
    } catch (error) {
      setErrors(prev => ({ ...prev, analytics: error.message }));
    }
  };

  // Fetch resources data
  const fetchResourcesData = async () => {
    try {
      const resources = await api.get('hospital/resources', {
        params: { hospitalId: user.hospitalId }
      });

      setDashboardData(prev => ({
        ...prev,
        resources: {
          beds: {
            total: resources.beds?.total || 0,
            occupied: resources.beds?.occupied || 0,
            available: resources.beds?.available || 0,
            maintenance: resources.beds?.maintenance || 0
          },
          equipment: {
            total: resources.equipment?.total || 0,
            functional: resources.equipment?.functional || 0,
            maintenance: resources.equipment?.maintenance || 0,
            faulty: resources.equipment?.faulty || 0
          },
          staff: {
            doctors: resources.staff?.doctors || 0,
            nurses: resources.staff?.nurses || 0,
            support: resources.staff?.support || 0,
            onDuty: resources.staff?.onDuty || 0
          }
        }
      }));
    } catch (error) {
      setErrors(prev => ({ ...prev, resources: error.message }));
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const notifications = await api.get('hospital/notifications', {
        params: { hospitalId: user.hospitalId, limit: 10 }
      });

      const alerts = await api.get('hospital/alerts', {
        params: { hospitalId: user.hospitalId, active: true }
      });

      setDashboardData(prev => ({
        ...prev,
        notifications: notifications || [],
        alerts: alerts || []
      }));
    } catch (error) {
      setErrors(prev => ({ ...prev, notifications: error.message }));
    }
  };

  // Refresh dashboard data
  const refreshDashboard = useCallback(async () => {
    setRefreshing(true);
    try {
      await initializeDashboard();
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Handle doctor actions
  const handleAddDoctor = () => {
    setSelectedDoctor(null);
    setShowDoctorModal(true);
  };

  const handleEditDoctor = (doctor) => {
    setSelectedDoctor(doctor);
    setShowDoctorModal(true);
  };

  const handleDeleteDoctor = async (doctorId) => {
    if (!window.confirm('Are you sure you want to remove this doctor?')) return;

    try {
      await api.delete(`hospital/doctors/${doctorId}`);
      await fetchDoctorsData();
    } catch (error) {
      setErrors(prev => ({ ...prev, doctorAction: error.message }));
    }
  };

  const handleDoctorStatusChange = async (doctorId, status) => {
    try {
      await api.put(`hospital/doctors/${doctorId}/status`, { status });
      await fetchDoctorsData();
    } catch (error) {
      setErrors(prev => ({ ...prev, doctorAction: error.message }));
    }
  };

  // Handle appointment actions
  const handleViewAppointment = (appointment) => {
    setSelectedAppointment(appointment);
    setShowAppointmentModal(true);
  };

  const handleAppointmentStatusChange = async (appointmentId, status) => {
    try {
      await api.put(`hospital/appointments/${appointmentId}/status`, { status });
      await fetchAppointmentsData();
    } catch (error) {
      setErrors(prev => ({ ...prev, appointmentAction: error.message }));
    }
  };

  // Export data functions
  const exportData = async (type, format = 'csv') => {
    try {
      const response = await api.get(`hospital/export/${type}`, {
        params: { 
          hospitalId: user.hospitalId,
          format,
          period: selectedPeriod
        }
      });

      // Trigger download
      const blob = new Blob([response], { type: `text/${format}` });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hospital_${type}_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setErrors(prev => ({ ...prev, export: error.message }));
    }
  };

  // Statistics cards configuration
  const overviewStats = useMemo(() => [
    {
      title: 'Total Patients',
      value: dashboardData.overview.totalPatients,
      icon: <FiUsers />,
      color: theme.colors.primary[500],
      change: '+12%',
      changeType: 'positive'
    },
    {
      title: 'Total Doctors',
      value: dashboardData.overview.totalDoctors,
      icon: <FiUser />,
      color: theme.colors.medical.info,
      change: '+2',
      changeType: 'positive'
    },
    {
      title: 'Today\'s Appointments',
      value: dashboardData.overview.todayAppointments,
      icon: <FiCalendar />,
      color: theme.colors.medical.warning,
      change: '+8%',
      changeType: 'positive'
    },
    {
      title: 'Monthly Revenue',
      value: `$${dashboardData.overview.monthlyRevenue.toLocaleString()}`,
      icon: <FiDollarSign />,
      color: theme.colors.medical.success,
      change: '+15%',
      changeType: 'positive'
    },
    {
      title: 'Bed Occupancy',
      value: `${dashboardData.overview.occupancyRate}%`,
      icon: <FiBed />,
      color: theme.colors.medical.info,
      change: '-3%',
      changeType: 'negative'
    },
    {
      title: 'Patient Satisfaction',
      value: `${dashboardData.overview.patientSatisfaction}/5`,
      icon: <FiActivity />,
      color: theme.colors.medical.success,
      change: '+0.2',
      changeType: 'positive'
    }
  ], [dashboardData.overview, theme]);

  // Chart configurations
  const appointmentChartConfig = {
    type: 'line',
    data: {
      labels: dashboardData.analytics.trends.appointments.map(item => item.date),
      datasets: [{
        label: 'Appointments',
        data: dashboardData.analytics.trends.appointments.map(item => item.count),
        borderColor: theme.colors.primary[500],
        backgroundColor: theme.colors.primary[100],
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Appointment Trends'
        }
      }
    }
  };

  const revenueChartConfig = {
    type: 'bar',
    data: {
      labels: dashboardData.analytics.trends.revenue.map(item => item.month),
      datasets: [{
        label: 'Revenue',
        data: dashboardData.analytics.trends.revenue.map(item => item.amount),
        backgroundColor: theme.colors.medical.success,
        borderColor: theme.colors.medical.success,
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Revenue Trends'
        }
      }
    }
  };

  // Table configurations
  const doctorsTableConfig = {
    columns: [
      { key: 'name', title: 'Name', sortable: true },
      { key: 'specialty', title: 'Specialty', sortable: true },
      { 
        key: 'status', 
        title: 'Status', 
        render: (status) => (
          <span className={`status-badge status-${status}`}>
            {status.replace('_', ' ').toUpperCase()}
          </span>
        )
      },
      { key: 'patientsToday', title: 'Patients Today', sortable: true },
      { key: 'nextAvailable', title: 'Next Available' },
      {
        key: 'actions',
        title: 'Actions',
        render: (_, doctor) => (
          <div className="action-buttons">
            <Button size="sm" variant="outline" onClick={() => handleEditDoctor(doctor)}>
              <FiEdit />
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleDeleteDoctor(doctor.id)}>
              <FiTrash2 />
            </Button>
          </div>
        )
      }
    ],
    data: dashboardData.doctors.list
  };

  const appointmentsTableConfig = {
    columns: [
      { key: 'patientName', title: 'Patient', sortable: true },
      { key: 'doctorName', title: 'Doctor', sortable: true },
      { key: 'scheduledTime', title: 'Time', sortable: true },
      { 
        key: 'status', 
        title: 'Status',
        render: (status) => (
          <span className={`status-badge status-${status}`}>
            {status.replace('_', ' ').toUpperCase()}
          </span>
        )
      },
      { key: 'type', title: 'Type' },
      {
        key: 'actions',
        title: 'Actions',
        render: (_, appointment) => (
          <div className="action-buttons">
            <Button size="sm" variant="outline" onClick={() => handleViewAppointment(appointment)}>
              <FiEye />
            </Button>
            <select
              onChange={(e) => handleAppointmentStatusChange(appointment.id, e.target.value)}
              defaultValue={appointment.status}
              className="status-select"
            >
              <option value={APPOINTMENT_STATUS.PENDING}>Pending</option>
              <option value={APPOINTMENT_STATUS.CONFIRMED}>Confirmed</option>
              <option value={APPOINTMENT_STATUS.IN_PROGRESS}>In Progress</option>
              <option value={APPOINTMENT_STATUS.COMPLETED}>Completed</option>
              <option value={APPOINTMENT_STATUS.CANCELLED}>Cancelled</option>
            </select>
          </div>
        )
      }
    ],
    data: dashboardData.appointments.upcoming.concat(dashboardData.appointments.recent)
  };

  // Tab navigation
  const tabNavigation = [
    { key: DASHBOARD_TABS.OVERVIEW, label: 'Overview', icon: <FiBarChart3 /> },
    { key: DASHBOARD_TABS.DOCTORS, label: 'Doctors', icon: <FiUsers /> },
    { key: DASHBOARD_TABS.APPOINTMENTS, label: 'Appointments', icon: <FiCalendar /> },
    { key: DASHBOARD_TABS.PATIENTS, label: 'Patients', icon: <FiUser /> },
    { key: DASHBOARD_TABS.ANALYTICS, label: 'Analytics', icon: <FiPieChart /> },
    { key: DASHBOARD_TABS.RESOURCES, label: 'Resources', icon: <FiBed /> },
    { key: DASHBOARD_TABS.STAFF, label: 'Staff', icon: <FiUsers /> },
    { key: DASHBOARD_TABS.SETTINGS, label: 'Settings', icon: <FiSettings /> }
  ];

  if (loading) {
    return (
      <div className="hospital-dashboard loading">
        <LoadingSpinner size="lg" />
        <p>Loading hospital dashboard...</p>
      </div>
    );
  }

  return (
    <div className="hospital-dashboard">
      {/* Dashboard Header */}
      <DashboardHeader
        title={`${user.hospitalName || 'Hospital'} Dashboard`}
        subtitle="Manage your hospital operations efficiently"
        user={user}
        notifications={dashboardData.notifications}
        alerts={dashboardData.alerts}
        onRefresh={refreshDashboard}
        refreshing={refreshing}
      />

      {/* Quick Actions Bar */}
      <div className="quick-actions-bar">
        <div className="actions-left">
          <Button onClick={handleAddDoctor} className="btn-primary">
            <FiUserPlus />
            Add Doctor
          </Button>
          <Button onClick={() => setShowSettingsModal(true)} variant="outline">
            <FiSettings />
            Settings
          </Button>
        </div>
        
        <div className="actions-center">
          {/* Time Period Selector */}
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="period-selector"
          >
            <option value={TIME_PERIODS.TODAY}>Today</option>
            <option value={TIME_PERIODS.WEEK}>This Week</option>
            <option value={TIME_PERIODS.MONTH}>This Month</option>
            <option value={TIME_PERIODS.QUARTER}>This Quarter</option>
            <option value={TIME_PERIODS.YEAR}>This Year</option>
          </select>
        </div>

        <div className="actions-right">
          <Button variant="outline" onClick={() => exportData('overview')}>
            <FiDownload />
            Export
          </Button>
          <Button variant="outline" onClick={refreshDashboard} disabled={refreshing}>
            <FiRefreshCw className={refreshing ? 'spinning' : ''} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Error Display */}
      {Object.keys(errors).length > 0 && (
        <div className="error-container">
          {Object.entries(errors).map(([key, error]) => (
            <ErrorMessage key={key} message={error} onClose={() => {
              setErrors(prev => {
                const { [key]: removed, ...rest } = prev;
                return rest;
              });
            }} />
          ))}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="tab-navigation">
        {tabNavigation.map((tab) => (
          <button
            key={tab.key}
            className={`tab-button ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {/* Overview Tab */}
        {activeTab === DASHBOARD_TABS.OVERVIEW && (
          <div className="overview-tab">
            {/* Statistics Cards */}
            <StatisticsCards stats={overviewStats} />

            {/* Charts Row */}
            <div className="charts-row">
              <div className="chart-container">
                <ChartContainer config={appointmentChartConfig} />
              </div>
              <div className="chart-container">
                <ChartContainer config={revenueChartConfig} />
              </div>
            </div>

            {/* Quick Info Cards */}
            <div className="quick-info-grid">
              {/* Recent Appointments */}
              <Card title="Recent Appointments" icon={<FiCalendar />}>
                <div className="appointment-list">
                  {dashboardData.appointments.recent.slice(0, 5).map((appointment) => (
                    <div key={appointment.id} className="appointment-item">
                      <div className="appointment-info">
                        <span className="patient-name">{appointment.patientName}</span>
                        <span className="doctor-name">Dr. {appointment.doctorName}</span>
                        <span className="appointment-time">{appointment.scheduledTime}</span>
                      </div>
                      <span className={`status-badge status-${appointment.status}`}>
                        {appointment.status}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Active Doctors */}
              <Card title="Doctors on Duty" icon={<FiUsers />}>
                <div className="doctors-list">
                  {dashboardData.doctors.list
                    .filter(doctor => doctor.status === DOCTOR_STATUS.ACTIVE)
                    .slice(0, 5)
                    .map((doctor) => (
                    <div key={doctor.id} className="doctor-item">
                      <div className="doctor-info">
                        <span className="doctor-name">Dr. {doctor.name}</span>
                        <span className="doctor-specialty">{doctor.specialty}</span>
                        <span className="patients-count">{doctor.patientsToday} patients</span>
                      </div>
                      <div className="doctor-status">
                        <span className={`status-indicator status-${doctor.status}`}></span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Resource Status */}
              <Card title="Resource Status" icon={<FiBed />}>
                <div className="resource-status">
                  <div className="resource-item">
                    <span className="resource-label">Beds</span>
                    <div className="resource-bar">
                      <div 
                        className="resource-fill bed-occupancy"
                        style={{ 
                          width: `${(dashboardData.resources.beds.occupied / dashboardData.resources.beds.total) * 100}%` 
                        }}
                      ></div>
                    </div>
                    <span className="resource-text">
                      {dashboardData.resources.beds.occupied}/{dashboardData.resources.beds.total}
                    </span>
                  </div>

                  <div className="resource-item">
                    <span className="resource-label">Equipment</span>
                    <div className="resource-bar">
                      <div 
                        className="resource-fill equipment-status"
                        style={{ 
                          width: `${(dashboardData.resources.equipment.functional / dashboardData.resources.equipment.total) * 100}%` 
                        }}
                      ></div>
                    </div>
                    <span className="resource-text">
                      {dashboardData.resources.equipment.functional}/{dashboardData.resources.equipment.total}
                    </span>
                  </div>

                  <div className="resource-item">
                    <span className="resource-label">Staff on Duty</span>
                    <div className="resource-bar">
                      <div 
                        className="resource-fill staff-status"
                        style={{ 
                          width: `${(dashboardData.resources.staff.onDuty / (dashboardData.resources.staff.doctors + dashboardData.resources.staff.nurses + dashboardData.resources.staff.support)) * 100}%` 
                        }}
                      ></div>
                    </div>
                    <span className="resource-text">
                      {dashboardData.resources.staff.onDuty} on duty
                    </span>
                  </div>
                </div>
              </Card>

              {/* Alerts & Notifications */}
              <Card title="Alerts & Notifications" icon={<FiBell />}>
                <div className="alerts-list">
                  {dashboardData.alerts.slice(0, 3).map((alert) => (
                    <div key={alert.id} className={`alert-item alert-${alert.type}`}>
                      <FiAlertCircle className="alert-icon" />
                      <div className="alert-content">
                        <span className="alert-title">{alert.title}</span>
                        <span className="alert-message">{alert.message}</span>
                        <span className="alert-time">{alert.createdAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Doctors Tab */}
        {activeTab === DASHBOARD_TABS.DOCTORS && (
          <div className="doctors-tab">
            <DoctorManagement 
              doctors={dashboardData.doctors}
              onAddDoctor={handleAddDoctor}
              onEditDoctor={handleEditDoctor}
              onDeleteDoctor={handleDeleteDoctor}
              onStatusChange={handleDoctorStatusChange}
              hospitalId={user.hospitalId}
            />
          </div>
        )}

        {/* Appointments Tab */}
        {activeTab === DASHBOARD_TABS.APPOINTMENTS && (
          <div className="appointments-tab">
            <AppointmentManager
              appointments={dashboardData.appointments}
              onStatusChange={handleAppointmentStatusChange}
              onViewAppointment={handleViewAppointment}
              hospitalId={user.hospitalId}
            />
          </div>
        )}

        {/* Patients Tab */}
        {activeTab === DASHBOARD_TABS.PATIENTS && (
          <div className="patients-tab">
            <PatientRecords
              patients={dashboardData.patients}
              hospitalId={user.hospitalId}
            />
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === DASHBOARD_TABS.ANALYTICS && (
          <div className="analytics-tab">
            <RevenueAnalytics
              analytics={dashboardData.analytics}
              period={selectedPeriod}
              onPeriodChange={setSelectedPeriod}
              hospitalId={user.hospitalId}
            />
          </div>
        )}

        {/* Resources Tab */}
        {activeTab === DASHBOARD_TABS.RESOURCES && (
          <div className="resources-tab">
            <ResourceManagement
              resources={dashboardData.resources}
              hospitalId={user.hospitalId}
            />
          </div>
        )}

        {/* Staff Tab */}
        {activeTab === DASHBOARD_TABS.STAFF && (
          <div className="staff-tab">
            <StaffScheduling
              staff={dashboardData.resources.staff}
              hospitalId={user.hospitalId}
            />
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === DASHBOARD_TABS.SETTINGS && (
          <div className="settings-tab">
            <HospitalSettings
              hospitalId={user.hospitalId}
              onSettingsUpdate={refreshDashboard}
            />
          </div>
        )}
      </div>

      {/* Modals */}
      {showDoctorModal && (
        <Modal
          title={selectedDoctor ? 'Edit Doctor' : 'Add Doctor'}
          onClose={() => setShowDoctorModal(false)}
        >
          <DoctorManagement
            doctor={selectedDoctor}
            onSave={(doctor) => {
              setShowDoctorModal(false);
              fetchDoctorsData();
            }}
            onCancel={() => setShowDoctorModal(false)}
            mode="modal"
          />
        </Modal>
      )}

      {showAppointmentModal && selectedAppointment && (
        <Modal
          title="Appointment Details"
          onClose={() => setShowAppointmentModal(false)}
        >
          <div className="appointment-details">
            <div className="detail-row">
              <span className="label">Patient:</span>
              <span className="value">{selectedAppointment.patientName}</span>
            </div>
            <div className="detail-row">
              <span className="label">Doctor:</span>
              <span className="value">Dr. {selectedAppointment.doctorName}</span>
            </div>
            <div className="detail-row">
              <span className="label">Date & Time:</span>
              <span className="value">{selectedAppointment.scheduledTime}</span>
            </div>
            <div className="detail-row">
              <span className="label">Type:</span>
              <span className="value">{selectedAppointment.type}</span>
            </div>
            <div className="detail-row">
              <span className="label">Status:</span>
              <span className={`status-badge status-${selectedAppointment.status}`}>
                {selectedAppointment.status}
              </span>
            </div>
            {selectedAppointment.notes && (
              <div className="detail-row">
                <span className="label">Notes:</span>
                <span className="value">{selectedAppointment.notes}</span>
              </div>
            )}
          </div>
        </Modal>
      )}

      {showSettingsModal && (
        <Modal
          title="Hospital Settings"
          onClose={() => setShowSettingsModal(false)}
          size="lg"
        >
          <HospitalSettings
            hospitalId={user.hospitalId}
            onSettingsUpdate={() => {
              setShowSettingsModal(false);
              refreshDashboard();
            }}
            mode="modal"
          />
        </Modal>
      )}
    </div>
  );
};

export default HospitalDashboard;
