// frontend/src/components/common/hospital/HospitalDashboard.js

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  Activity,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  DollarSign,
  Stethoscope,
  Building2,
  Heart,
  UserPlus,
  CalendarPlus,
  FileText,
  Bell,
  Star,
  Award,
  MapPin,
  Phone,
  Mail,
  Globe,
  BarChart3,
  PieChart,
  LineChart,
  RefreshCw,
  Download,
  Filter,
  Search,
  MoreVertical,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  Eye,
  Edit,
  Trash2,
  Plus,
  Ambulance,
  Timer,
  Target,
  Zap,
  Shield,
  ThermometerSun,
  Droplets,
  Wind,
  Clipboard
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Pie, Doughnut } from 'react-chartjs-2';
import { format, subDays, isToday, isTomorrow, parseISO, startOfWeek, endOfWeek } from 'date-fns';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const HospitalDashboard = () => {
  const { hospital, user } = useAuth();
  
  // State management
  const [dashboardData, setDashboardData] = useState({
    overview: {},
    appointments: [],
    doctors: [],
    patients: [],
    revenue: {},
    analytics: {},
    alerts: [],
    recentActivity: []
  });
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('7d'); // 7d, 30d, 90d, 1y
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState('appointments');
  const [showQuickActions, setShowQuickActions] = useState(true);

  // Fetch dashboard data
  useEffect(() => {
    fetchDashboardData();
  }, [selectedPeriod]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Mock API call - replace with actual API
      const mockData = {
        overview: {
          totalDoctors: 24,
          activeDoctors: 20,
          totalPatients: 1247,
          newPatientsToday: 8,
          totalAppointments: 156,
          todayAppointments: 32,
          completedAppointments: 28,
          pendingAppointments: 4,
          totalRevenue: 485000,
          monthlyRevenue: 125000,
          occupancyRate: 78,
          averageRating: 4.6,
          emergencyPatients: 5,
          criticalAlerts: 2
        },
        appointments: {
          today: [
            { id: 1, time: '09:00', patient: 'John Smith', doctor: 'Dr. Johnson', type: 'Cardiology', status: 'completed' },
            { id: 2, time: '09:30', patient: 'Mary Davis', doctor: 'Dr. Chen', type: 'Dermatology', status: 'completed' },
            { id: 3, time: '10:00', patient: 'Robert Wilson', doctor: 'Dr. Johnson', type: 'Cardiology', status: 'in-progress' },
            { id: 4, time: '10:30', patient: 'Lisa Brown', doctor: 'Dr. Rodriguez', type: 'Pediatrics', status: 'scheduled' },
            { id: 5, time: '11:00', patient: 'James Taylor', doctor: 'Dr. Smith', type: 'Orthopedics', status: 'scheduled' }
          ],
          upcoming: [
            { id: 6, time: '14:00', patient: 'Sarah Johnson', doctor: 'Dr. Chen', type: 'Dermatology', status: 'confirmed' },
            { id: 7, time: '14:30', patient: 'Michael Brown', doctor: 'Dr. Johnson', type: 'Cardiology', status: 'confirmed' },
            { id: 8, time: '15:00', patient: 'Emily Davis', doctor: 'Dr. Rodriguez', type: 'Pediatrics', status: 'scheduled' }
          ],
          weeklyStats: [
            { day: 'Mon', appointments: 45, completed: 42 },
            { day: 'Tue', appointments: 38, completed: 35 },
            { day: 'Wed', appointments: 52, completed: 48 },
            { day: 'Thu', appointments: 41, completed: 38 },
            { day: 'Fri', apartments: 47, completed: 44 },
            { day: 'Sat', appointments: 35, completed: 33 },
            { day: 'Sun', appointments: 28, completed: 26 }
          ]
        },
        doctors: {
          topPerformers: [
            { id: 1, name: 'Dr. Sarah Johnson', specialization: 'Cardiology', patients: 156, rating: 4.8, appointments: 45 },
            { id: 2, name: 'Dr. Michael Chen', specialization: 'Dermatology', patients: 132, rating: 4.7, appointments: 38 },
            { id: 3, name: 'Dr. Emily Rodriguez', specialization: 'Pediatrics', patients: 189, rating: 4.9, appointments: 52 }
          ],
          availabilityToday: [
            { id: 1, name: 'Dr. Johnson', status: 'available', nextSlot: '11:30' },
            { id: 2, name: 'Dr. Chen', status: 'busy', nextSlot: '14:30' },
            { id: 3, name: 'Dr. Rodriguez', status: 'available', nextSlot: '12:00' },
            { id: 4, name: 'Dr. Smith', status: 'on-break', nextSlot: '13:00' }
          ]
        },
        revenue: {
          monthly: [
            { month: 'Jan', revenue: 95000, expenses: 45000 },
            { month: 'Feb', revenue: 105000, expenses: 48000 },
            { month: 'Mar', revenue: 118000, expenses: 52000 },
            { month: 'Apr', revenue: 125000, expenses: 55000 },
            { month: 'May', revenue: 132000, expenses: 58000 },
            { month: 'Jun', revenue: 128000, expenses: 56000 }
          ],
          byDepartment: [
            { department: 'Cardiology', revenue: 145000, percentage: 28 },
            { department: 'Orthopedics', revenue: 125000, percentage: 24 },
            { department: 'Pediatrics', revenue: 98000, percentage: 19 },
            { department: 'Dermatology', revenue: 87000, percentage: 17 },
            { department: 'Others', revenue: 62000, percentage: 12 }
          ]
        },
        analytics: {
          patientSatisfaction: {
            average: 4.6,
            trend: 'up',
            distribution: {
              5: 65,
              4: 25,
              3: 8,
              2: 2,
              1: 0
            }
          },
          departmentPerformance: [
            { name: 'Cardiology', efficiency: 92, satisfaction: 4.8, revenue: 145000 },
            { name: 'Orthopedics', efficiency: 88, satisfaction: 4.5, revenue: 125000 },
            { name: 'Pediatrics', efficiency: 95, satisfaction: 4.9, revenue: 98000 },
            { name: 'Dermatology', efficiency: 85, satisfaction: 4.4, revenue: 87000 }
          ]
        },
        alerts: [
          {
            id: 1,
            type: 'critical',
            title: 'Equipment Maintenance Due',
            message: 'MRI Machine #2 requires scheduled maintenance',
            time: '10 minutes ago',
            action: '/equipment/maintenance'
          },
          {
            id: 2,
            type: 'warning',
            title: 'Staff Shortage Alert',
            message: 'Nursing staff shortage in ICU for night shift',
            time: '1 hour ago',
            action: '/staff/scheduling'
          },
          {
            id: 3,
            type: 'info',
            title: 'New Patient Registration',
            message: '5 new patients registered in the last hour',
            time: '2 hours ago',
            action: '/patients/new'
          }
        ],
        recentActivity: [
          {
            id: 1,
            type: 'appointment',
            description: 'Appointment completed by Dr. Johnson',
            patient: 'John Smith',
            time: '5 minutes ago',
            icon: 'calendar'
          },
          {
            id: 2,
            type: 'registration',
            description: 'New patient registered',
            patient: 'Emily Davis',
            time: '15 minutes ago',
            icon: 'user-plus'
          },
          {
            id: 3,
            type: 'payment',
            description: 'Payment received',
            patient: 'Robert Wilson',
            time: '30 minutes ago',
            icon: 'dollar-sign'
          }
        ]
      };

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      setDashboardData(mockData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  // Chart configurations
  const appointmentChartData = {
    labels: dashboardData.appointments?.weeklyStats?.map(stat => stat.day) || [],
    datasets: [
      {
        label: 'Total Appointments',
        data: dashboardData.appointments?.weeklyStats?.map(stat => stat.appointments) || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true
      },
      {
        label: 'Completed',
        data: dashboardData.appointments?.weeklyStats?.map(stat => stat.completed) || [],
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
        fill: true
      }
    ]
  };

  const revenueChartData = {
    labels: dashboardData.revenue?.monthly?.map(item => item.month) || [],
    datasets: [
      {
        label: 'Revenue',
        data: dashboardData.revenue?.monthly?.map(item => item.revenue) || [],
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderRadius: 8
      },
      {
        label: 'Expenses',
        data: dashboardData.revenue?.monthly?.map(item => item.expenses) || [],
        backgroundColor: 'rgba(239, 68, 68, 0.8)',
        borderRadius: 8
      }
    ]
  };

  const departmentRevenueData = {
    labels: dashboardData.revenue?.byDepartment?.map(dept => dept.department) || [],
    datasets: [
      {
        data: dashboardData.revenue?.byDepartment?.map(dept => dept.revenue) || [],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(34, 197, 94, 0.8)',
          'rgba(251, 191, 36, 0.8)',
          'rgba(168, 85, 247, 0.8)',
          'rgba(239, 68, 68, 0.8)'
        ],
        borderWidth: 0
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        }
      },
      x: {
        grid: {
          display: false
        }
      }
    }
  };

  // Get status color for appointments
  const getAppointmentStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'in-progress':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'scheduled':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'confirmed':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get alert icon and color
  const getAlertConfig = (type) => {
    switch (type) {
      case 'critical':
        return { icon: AlertTriangle, color: 'text-red-600 bg-red-100' };
      case 'warning':
        return { icon: Clock, color: 'text-yellow-600 bg-yellow-100' };
      case 'info':
        return { icon: Bell, color: 'text-blue-600 bg-blue-100' };
      default:
        return { icon: Bell, color: 'text-gray-600 bg-gray-100' };
    }
  };

  // Get activity icon
  const getActivityIcon = (type) => {
    switch (type) {
      case 'appointment':
        return Calendar;
      case 'registration':
        return UserPlus;
      case 'payment':
        return DollarSign;
      default:
        return Activity;
    }
  };

  // Render overview statistics
  const renderOverviewStats = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* Today's Appointments */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 hover:shadow-lg transition-shadow duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <Calendar className="w-6 h-6 text-blue-600" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">{dashboardData.overview?.todayAppointments || 0}</p>
            <p className="text-sm text-gray-600">Today's Appointments</p>
          </div>
        </div>
        <div className="flex items-center text-sm">
          <span className="text-green-600 font-medium">
            {dashboardData.overview?.completedAppointments || 0} completed
          </span>
          <span className="text-gray-400 mx-2">•</span>
          <span className="text-yellow-600 font-medium">
            {dashboardData.overview?.pendingAppointments || 0} pending
          </span>
        </div>
      </div>

      {/* Total Patients */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 hover:shadow-lg transition-shadow duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
            <Users className="w-6 h-6 text-green-600" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">{dashboardData.overview?.totalPatients || 0}</p>
            <p className="text-sm text-gray-600">Total Patients</p>
          </div>
        </div>
        <div className="flex items-center text-sm">
          <ArrowUp className="w-4 h-4 text-green-500 mr-1" />
          <span className="text-green-600 font-medium">
            +{dashboardData.overview?.newPatientsToday || 0} today
          </span>
        </div>
      </div>

      {/* Active Doctors */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 hover:shadow-lg transition-shadow duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
            <Stethoscope className="w-6 h-6 text-purple-600" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">{dashboardData.overview?.activeDoctors || 0}</p>
            <p className="text-sm text-gray-600">Active Doctors</p>
          </div>
        </div>
        <div className="flex items-center text-sm">
          <span className="text-gray-600">
            {dashboardData.overview?.totalDoctors || 0} total doctors
          </span>
        </div>
      </div>

      {/* Monthly Revenue */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 hover:shadow-lg transition-shadow duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
            <DollarSign className="w-6 h-6 text-yellow-600" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">
              ₹{((dashboardData.overview?.monthlyRevenue || 0) / 1000).toFixed(0)}K
            </p>
            <p className="text-sm text-gray-600">Monthly Revenue</p>
          </div>
        </div>
        <div className="flex items-center text-sm">
          <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
          <span className="text-green-600 font-medium">+12.5% from last month</span>
        </div>
      </div>
    </div>
  );

  // Render quick actions
  const renderQuickActions = () => (
    <div className="bg-white p-6 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
        <button
          onClick={() => setShowQuickActions(!showQuickActions)}
          className="text-gray-400 hover:text-gray-600"
        >
          {showQuickActions ? <XCircle className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
        </button>
      </div>
      
      {showQuickActions && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            to="/hospital/appointments/book"
            className="flex flex-col items-center p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors duration-200"
          >
            <CalendarPlus className="w-8 h-8 text-blue-600 mb-2" />
            <span className="text-sm font-medium text-blue-900">Book Appointment</span>
          </Link>
          
          <Link
            to="/hospital/doctors/add"
            className="flex flex-col items-center p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors duration-200"
          >
            <UserPlus className="w-8 h-8 text-green-600 mb-2" />
            <span className="text-sm font-medium text-green-900">Add Doctor</span>
          </Link>
          
          <Link
            to="/hospital/emergency"
            className="flex flex-col items-center p-4 bg-red-50 rounded-lg hover:bg-red-100 transition-colors duration-200"
          >
            <Ambulance className="w-8 h-8 text-red-600 mb-2" />
            <span className="text-sm font-medium text-red-900">Emergency</span>
          </Link>
          
          <Link
            to="/hospital/reports"
            className="flex flex-col items-center p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors duration-200"
          >
            <FileText className="w-8 h-8 text-purple-600 mb-2" />
            <span className="text-sm font-medium text-purple-900">Generate Report</span>
          </Link>
        </div>
      )}
    </div>
  );

  // Render today's appointments
  const renderTodaysAppointments = () => (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Today's Appointments</h3>
          <Link
            to="/hospital/appointments"
            className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
          >
            View All
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      </div>
      
      <div className="p-6">
        <div className="space-y-4">
          {dashboardData.appointments?.today?.slice(0, 5).map((appointment) => (
            <div
              key={appointment.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200"
            >
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{appointment.patient}</p>
                  <p className="text-sm text-gray-600">{appointment.doctor} • {appointment.type}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-sm font-medium text-gray-900">{appointment.time}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getAppointmentStatusColor(appointment.status)}`}>
                  {appointment.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // Render charts section
  const renderCharts = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Appointments Chart */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Weekly Appointments</h3>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
        <div className="h-64">
          <Line data={appointmentChartData} options={chartOptions} />
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Revenue Overview</h3>
          <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
            View Details
          </button>
        </div>
        <div className="h-64">
          <Bar data={revenueChartData} options={chartOptions} />
        </div>
      </div>
    </div>
  );

  // Render department performance
  const renderDepartmentPerformance = () => (
    <div className="bg-white p-6 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Department Performance</h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSelectedMetric('efficiency')}
            className={`px-3 py-1 rounded-lg text-sm font-medium ${
              selectedMetric === 'efficiency' 
                ? 'bg-blue-100 text-blue-800' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Efficiency
          </button>
          <button
            onClick={() => setSelectedMetric('satisfaction')}
            className={`px-3 py-1 rounded-lg text-sm font-medium ${
              selectedMetric === 'satisfaction' 
                ? 'bg-blue-100 text-blue-800' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Satisfaction
          </button>
          <button
            onClick={() => setSelectedMetric('revenue')}
            className={`px-3 py-1 rounded-lg text-sm font-medium ${
              selectedMetric === 'revenue' 
                ? 'bg-blue-100 text-blue-800' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Revenue
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {dashboardData.analytics?.departmentPerformance?.map((dept, index) => {
          let value, unit, color;
          
          switch (selectedMetric) {
            case 'efficiency':
              value = dept.efficiency;
              unit = '%';
              color = value >= 90 ? 'green' : value >= 80 ? 'yellow' : 'red';
              break;
            case 'satisfaction':
              value = dept.satisfaction;
              unit = '/5';
              color = value >= 4.5 ? 'green' : value >= 4.0 ? 'yellow' : 'red';
              break;
            case 'revenue':
              value = (dept.revenue / 1000).toFixed(0);
              unit = 'K';
              color = 'blue';
              break;
            default:
              value = dept.efficiency;
              unit = '%';
              color = 'blue';
          }

          return (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full bg-${color}-500`}></div>
                <span className="font-medium text-gray-900">{dept.name}</span>
              </div>
              <div className="flex items-center space-x-4">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div 
                    className={`bg-${color}-500 h-2 rounded-full transition-all duration-300`}
                    style={{ 
                      width: selectedMetric === 'revenue' 
                        ? `${(dept.revenue / Math.max(...dashboardData.analytics.departmentPerformance.map(d => d.revenue))) * 100}%`
                        : selectedMetric === 'satisfaction'
                        ? `${(value / 5) * 100}%`
                        : `${value}%`
                    }}
                  ></div>
                </div>
                <span className="font-semibold text-gray-900 min-w-0">
                  {selectedMetric === 'revenue' ? '₹' : ''}{value}{unit}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // Render alerts and notifications
  const renderAlertsAndNotifications = () => (
    <div className="bg-white p-6 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Alerts & Notifications</h3>
        <Link
          to="/hospital/notifications"
          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
        >
          View All
        </Link>
      </div>
      
      <div className="space-y-4">
        {dashboardData.alerts?.map((alert) => {
          const { icon: Icon, color } = getAlertConfig(alert.type);
          
          return (
            <div
              key={alert.id}
              className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200 cursor-pointer"
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">{alert.title}</p>
                <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                <p className="text-xs text-gray-500 mt-2">{alert.time}</p>
              </div>
              <button className="text-gray-400 hover:text-gray-600">
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  // Render recent activity
  const renderRecentActivity = () => (
    <div className="bg-white p-6 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
        <button
          onClick={handleRefresh}
          className={`p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200 ${refreshing ? 'animate-spin' : ''}`}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
      
      <div className="space-y-4">
        {dashboardData.recentActivity?.map((activity) => {
          const Icon = getActivityIcon(activity.type);
          
          return (
            <div key={activity.id} className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Icon className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                <p className="text-xs text-gray-600">{activity.patient} • {activity.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // Render top doctors
  const renderTopDoctors = () => (
    <div className="bg-white p-6 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Top Performing Doctors</h3>
        <Link
          to="/hospital/doctors"
          className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
        >
          View All
          <ArrowRight className="w-4 h-4 ml-1" />
        </Link>
      </div>
      
      <div className="space-y-4">
        {dashboardData.doctors?.topPerformers?.map((doctor, index) => (
          <div
            key={doctor.id}
            className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200"
          >
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-sm font-bold text-blue-600">#{index + 1}</span>
              </div>
              <div>
                <p className="font-medium text-gray-900">{doctor.name}</p>
                <p className="text-sm text-gray-600">{doctor.specialization}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center space-x-2">
                <Star className="w-4 h-4 text-yellow-400 fill-current" />
                <span className="text-sm font-medium text-gray-900">{doctor.rating}</span>
              </div>
              <p className="text-xs text-gray-600">{doctor.patients} patients</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Hospital Dashboard
          </h1>
          <p className="text-gray-600">
            Welcome back, {user?.name || 'Administrator'}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className={`flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200 ${refreshing ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </button>
        </div>
      </div>

      {/* Overview Statistics */}
      {renderOverviewStats()}

      {/* Quick Actions */}
      {renderQuickActions()}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Charts */}
          {renderCharts()}
          
          {/* Department Performance */}
          {renderDepartmentPerformance()}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Today's Appointments */}
          {renderTodaysAppointments()}
          
          {/* Top Doctors */}
          {renderTopDoctors()}
          
          {/* Alerts */}
                    {renderAlertsAndNotifications()}
          
          {/* Recent Activity */}
          {renderRecentActivity()}
        </div>
      </div>

      {/* Additional Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Revenue Distribution */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Revenue by Department</h3>
            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              View Details
            </button>
          </div>
          <div className="h-64">
            <Doughnut 
              data={departmentRevenueData} 
              options={{
                ...chartOptions,
                plugins: {
                  ...chartOptions.plugins,
                  legend: {
                    position: 'right',
                    labels: {
                      padding: 10,
                      usePointStyle: true,
                      font: {
                        size: 12
                      }
                    }
                  }
                }
              }} 
            />
          </div>
        </div>

        {/* Patient Satisfaction */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Patient Satisfaction</h3>
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-yellow-400 fill-current" />
              <span className="font-semibold text-gray-900">
                {dashboardData.analytics?.patientSatisfaction?.average || 4.6}
              </span>
              <TrendingUp className="w-4 h-4 text-green-500" />
            </div>
          </div>
          
          <div className="space-y-4">
            {Object.entries(dashboardData.analytics?.patientSatisfaction?.distribution || {}).reverse().map(([rating, percentage]) => (
              <div key={rating} className="flex items-center space-x-4">
                <div className="flex items-center space-x-1 w-20">
                  <span className="text-sm font-medium text-gray-700">{rating}</span>
                  <Star className="w-4 h-4 text-yellow-400 fill-current" />
                </div>
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-yellow-400 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
                <span className="text-sm font-medium text-gray-900 w-12 text-right">
                  {percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Performance Metrics */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Operational Metrics</h3>
          <div className="flex items-center space-x-2">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="1y">Last year</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {/* Occupancy Rate */}
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center mb-3">
              <Building2 className="w-8 h-8 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {dashboardData.overview?.occupancyRate || 0}%
            </p>
            <p className="text-sm text-gray-600">Occupancy Rate</p>
          </div>

          {/* Average Rating */}
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-yellow-100 rounded-full flex items-center justify-center mb-3">
              <Star className="w-8 h-8 text-yellow-600 fill-current" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {dashboardData.overview?.averageRating || 0}
            </p>
            <p className="text-sm text-gray-600">Avg Rating</p>
          </div>

          {/* Emergency Patients */}
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center mb-3">
              <Ambulance className="w-8 h-8 text-red-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {dashboardData.overview?.emergencyPatients || 0}
            </p>
            <p className="text-sm text-gray-600">Emergency</p>
          </div>

          {/* Critical Alerts */}
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-orange-100 rounded-full flex items-center justify-center mb-3">
              <AlertTriangle className="w-8 h-8 text-orange-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {dashboardData.overview?.criticalAlerts || 0}
            </p>
            <p className="text-sm text-gray-600">Critical Alerts</p>
          </div>

          {/* Response Time */}
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-3">
              <Timer className="w-8 h-8 text-green-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">12m</p>
            <p className="text-sm text-gray-600">Avg Response</p>
          </div>

          {/* Efficiency Score */}
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-purple-100 rounded-full flex items-center justify-center mb-3">
              <Target className="w-8 h-8 text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">92%</p>
            <p className="text-sm text-gray-600">Efficiency</p>
          </div>
        </div>
      </div>

      {/* Doctor Availability Status */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Doctor Availability - Today</h3>
          <Link
            to="/hospital/doctors/schedule"
            className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
          >
            Manage Schedule
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {dashboardData.doctors?.availabilityToday?.map((doctor) => (
            <div
              key={doctor.id}
              className="p-4 border rounded-lg hover:shadow-md transition-shadow duration-200"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-gray-900">{doctor.name}</p>
                <div className={`w-3 h-3 rounded-full ${
                  doctor.status === 'available' ? 'bg-green-500' :
                  doctor.status === 'busy' ? 'bg-red-500' :
                  doctor.status === 'on-break' ? 'bg-yellow-500' : 'bg-gray-500'
                }`}></div>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                Status: <span className="font-medium capitalize">{doctor.status.replace('-', ' ')}</span>
              </p>
              <p className="text-sm text-gray-600">
                Next Available: <span className="font-medium">{doctor.nextSlot}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Hospital Resources Status */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Resource Status</h3>
          <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
            Manage Resources
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* ICU Beds */}
          <div className="p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <Heart className="w-5 h-5 text-red-600" />
              </div>
              <span className="text-sm font-medium text-red-600">75% Full</span>
            </div>
            <h4 className="font-semibold text-gray-900 mb-1">ICU Beds</h4>
            <p className="text-sm text-gray-600">15 occupied / 20 total</p>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
              <div className="bg-red-500 h-2 rounded-full" style={{ width: '75%' }}></div>
            </div>
          </div>

          {/* General Beds */}
          <div className="p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-sm font-medium text-blue-600">60% Full</span>
            </div>
            <h4 className="font-semibold text-gray-900 mb-1">General Beds</h4>
            <p className="text-sm text-gray-600">120 occupied / 200 total</p>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
              <div className="bg-blue-500 h-2 rounded-full" style={{ width: '60%' }}></div>
            </div>
          </div>

          {/* Equipment Status */}
          <div className="p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 text-green-600" />
              </div>
              <span className="text-sm font-medium text-green-600">95% Active</span>
            </div>
            <h4 className="font-semibold text-gray-900 mb-1">Equipment</h4>
            <p className="text-sm text-gray-600">152 active / 160 total</p>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
              <div className="bg-green-500 h-2 rounded-full" style={{ width: '95%' }}></div>
            </div>
          </div>

          {/* Staff on Duty */}
          <div className="p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <span className="text-sm font-medium text-purple-600">85% Present</span>
            </div>
            <h4 className="font-semibold text-gray-900 mb-1">Staff on Duty</h4>
            <p className="text-sm text-gray-600">102 present / 120 total</p>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
              <div className="bg-purple-500 h-2 rounded-full" style={{ width: '85%' }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Emergency and Critical Care Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Emergency Department Status */}
        <div className="bg-gradient-to-r from-red-50 to-orange-50 p-6 rounded-lg border border-red-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-red-900">Emergency Department</h3>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-red-700">Active</span>
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-red-900">5</p>
              <p className="text-sm text-red-700">Critical</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-900">8</p>
              <p className="text-sm text-orange-700">Moderate</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-900">12</p>
              <p className="text-sm text-yellow-700">Stable</p>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-red-700">Average Wait Time</span>
            <span className="font-semibold text-red-900">18 minutes</span>
          </div>
        </div>

        {/* Critical Care Monitoring */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-blue-900">Critical Care Monitoring</h3>
            <div className="flex items-center space-x-2">
              <Shield className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-700">Monitored</span>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <ThermometerSun className="w-5 h-5 text-orange-500" />
                <span className="text-sm font-medium text-blue-900">Temperature Alerts</span>
              </div>
              <span className="text-sm font-bold text-blue-900">3 Active</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <Heart className="w-5 h-5 text-red-500" />
                <span className="text-sm font-medium text-blue-900">Heart Rate Monitors</span>
              </div>
              <span className="text-sm font-bold text-blue-900">15 Active</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <Wind className="w-5 h-5 text-blue-500" />
                <span className="text-sm font-medium text-blue-900">Ventilator Status</span>
              </div>
              <span className="text-sm font-bold text-blue-900">8 Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-center space-x-4 py-6">
        <Link
          to="/hospital/reports/generate"
          className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
        >
          <FileText className="w-5 h-5 mr-2" />
          Generate Full Report
        </Link>
        
        <Link
          to="/hospital/analytics"
          className="flex items-center px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors duration-200"
        >
          <BarChart3 className="w-5 h-5 mr-2" />
          Detailed Analytics
        </Link>
        
        <button
          onClick={() => window.print()}
          className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
        >
          <Download className="w-5 h-5 mr-2" />
          Print Dashboard
        </button>
      </div>
    </div>
  );
};

export default HospitalDashboard;

