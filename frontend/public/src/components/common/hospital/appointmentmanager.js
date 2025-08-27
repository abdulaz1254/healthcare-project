// frontend/src/components/common/hospital/AppointmentManager.js

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  MapPin,
  Filter,
  Search,
  MoreVertical,
  CheckCircle,
  XCircle,
  Edit,
  Eye,
  AlertTriangle,
  Activity,
  Stethoscope,
  FileText,
  Download,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  Timer,
  Users,
  TrendingUp,
  Plus,
  Bell,
  Star,
  MessageSquare,
  Video,
  Building2,
  Heart
} from 'lucide-react';
import { format, isToday, isTomorrow, parseISO, startOfDay, endOfDay, startOfWeek, endOfWeek } from 'date-fns';

const AppointmentManager = () => {
  const { hospital } = useAuth();
  
  // State management
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('list'); // 'list', 'calendar', 'timeline'
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [dateRange, setDateRange] = useState('today');
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('time');
  const [sortOrder, setSortOrder] = useState('asc');

  // Mock data - Replace with actual API calls
  useEffect(() => {
    fetchAppointments();
  }, [selectedDate, dateRange]);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      // Mock API call - replace with actual API
      const mockAppointments = [
        {
          id: '1',
          patientName: 'John Smith',
          patientPhone: '+91 9876543210',
          patientEmail: 'john.smith@email.com',
          patientAge: 35,
          patientGender: 'Male',
          doctorName: 'Dr. Sarah Johnson',
          doctorId: 'doc1',
          departmentName: 'Cardiology',
          departmentId: 'dept1',
          appointmentDate: '2024-01-15',
          appointmentTime: '09:30',
          duration: 30,
          status: 'scheduled',
          urgency: 'normal',
          type: 'in-person',
          symptoms: ['Chest pain', 'Shortness of breath'],
          notes: 'Patient experiencing chest discomfort for 3 days',
          lastVisit: '2023-12-10',
          healthScore: 75,
          vitals: {
            bloodPressure: '140/90',
            heartRate: 85,
            temperature: 98.6
          },
          insurance: 'Health Insurance Corp',
          paymentStatus: 'paid',
          confirmationNumber: 'HC001234'
        },
        {
          id: '2',
          patientName: 'Emily Davis',
          patientPhone: '+91 9876543211',
          patientEmail: 'emily.davis@email.com',
          patientAge: 28,
          patientGender: 'Female',
          doctorName: 'Dr. Michael Chen',
          doctorId: 'doc2',
          departmentName: 'Dermatology',
          departmentId: 'dept2',
          appointmentDate: '2024-01-15',
          appointmentTime: '10:00',
          duration: 45,
          status: 'confirmed',
          urgency: 'high',
          type: 'video-call',
          symptoms: ['Skin rash', 'Itching'],
          notes: 'Follow-up appointment for skin condition',
          lastVisit: '2024-01-01',
          healthScore: 82,
          vitals: {
            bloodPressure: '120/80',
            heartRate: 72,
            temperature: 98.4
          },
          insurance: 'Premium Care',
          paymentStatus: 'pending',
          confirmationNumber: 'HC001235'
        },
        {
          id: '3',
          patientName: 'Robert Wilson',
          patientPhone: '+91 9876543212',
          patientEmail: 'robert.wilson@email.com',
          patientAge: 52,
          patientGender: 'Male',
          doctorName: 'Dr. Sarah Johnson',
          doctorId: 'doc1',
          departmentName: 'Cardiology',
          departmentId: 'dept1',
          appointmentDate: '2024-01-15',
          appointmentTime: '11:30',
          duration: 60,
          status: 'completed',
          urgency: 'normal',
          type: 'in-person',
          symptoms: ['Regular checkup'],
          notes: 'Annual cardiac screening',
          lastVisit: '2023-01-15',
          healthScore: 68,
          vitals: {
            bloodPressure: '130/85',
            heartRate: 78,
            temperature: 98.2
          },
          insurance: 'Government Health',
          paymentStatus: 'paid',
          confirmationNumber: 'HC001236'
        }
      ];

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      setAppointments(mockAppointments);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter appointments based on search and filters
  useEffect(() => {
    let filtered = appointments;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(apt =>
        apt.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.doctorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.confirmationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.patientPhone.includes(searchTerm)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(apt => apt.status === statusFilter);
    }

    // Doctor filter
    if (doctorFilter !== 'all') {
      filtered = filtered.filter(apt => apt.doctorId === doctorFilter);
    }

    // Department filter
    if (departmentFilter !== 'all') {
      filtered = filtered.filter(apt => apt.departmentId === departmentFilter);
    }

    // Urgency filter
    if (urgencyFilter !== 'all') {
      filtered = filtered.filter(apt => apt.urgency === urgencyFilter);
    }

    // Date range filter
    const now = new Date();
    if (dateRange === 'today') {
      filtered = filtered.filter(apt => isToday(parseISO(apt.appointmentDate)));
    } else if (dateRange === 'tomorrow') {
      filtered = filtered.filter(apt => isTomorrow(parseISO(apt.appointmentDate)));
    } else if (dateRange === 'week') {
      const start = startOfWeek(now);
      const end = endOfWeek(now);
      filtered = filtered.filter(apt => {
        const aptDate = parseISO(apt.appointmentDate);
        return aptDate >= start && aptDate <= end;
      });
    }

    // Sort appointments
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'time':
          aValue = `${a.appointmentDate} ${a.appointmentTime}`;
          bValue = `${b.appointmentDate} ${b.appointmentTime}`;
          break;
        case 'patient':
          aValue = a.patientName;
          bValue = b.patientName;
          break;
        case 'doctor':
          aValue = a.doctorName;
          bValue = b.doctorName;
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        default:
          aValue = a.appointmentTime;
          bValue = b.appointmentTime;
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    setFilteredAppointments(filtered);
  }, [appointments, searchTerm, statusFilter, doctorFilter, departmentFilter, urgencyFilter, dateRange, sortBy, sortOrder]);

  // Handle appointment status update
  const handleStatusUpdate = async (appointmentId, newStatus, notes = '') => {
    try {
      // Mock API call
      setAppointments(prev =>
        prev.map(apt =>
          apt.id === appointmentId
            ? { ...apt, status: newStatus, notes: notes || apt.notes }
            : apt
        )
      );
    } catch (error) {
      console.error('Error updating appointment status:', error);
    }
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'completed':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'no-show':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get urgency color
  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'high':
        return 'text-red-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  // Statistics
  const appointmentStats = useMemo(() => {
    const today = filteredAppointments.filter(apt => isToday(parseISO(apt.appointmentDate)));
    const confirmed = today.filter(apt => apt.status === 'confirmed').length;
    const completed = today.filter(apt => apt.status === 'completed').length;
    const pending = today.filter(apt => apt.status === 'scheduled').length;
    const totalToday = today.length;

    return { totalToday, confirmed, completed, pending };
  }, [filteredAppointments]);

  // Render appointment card
  const renderAppointmentCard = (appointment) => (
    <div
      key={appointment.id}
      className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200 cursor-pointer"
      onClick={() => {
        setSelectedAppointment(appointment);
        setShowDetails(true);
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900">{appointment.patientName}</h3>
            <p className="text-sm text-gray-600">
              {appointment.patientAge}y, {appointment.patientGender}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(appointment.status)}`}>
            {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
          </span>
          {appointment.urgency !== 'normal' && (
            <AlertTriangle className={`w-4 h-4 ${getUrgencyColor(appointment.urgency)}`} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4" />
          <span>{appointment.appointmentTime} ({appointment.duration}min)</span>
        </div>
        <div className="flex items-center space-x-2">
          <Stethoscope className="w-4 h-4" />
          <span>{appointment.doctorName}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Building2 className="w-4 h-4" />
          <span>{appointment.departmentName}</span>
        </div>
        <div className="flex items-center space-x-2">
          {appointment.type === 'video-call' ? (
            <Video className="w-4 h-4" />
          ) : (
            <MapPin className="w-4 h-4" />
          )}
          <span className="capitalize">{appointment.type.replace('-', ' ')}</span>
        </div>
      </div>

      {appointment.symptoms && appointment.symptoms.length > 0 && (
        <div className="mt-3 p-2 bg-gray-50 rounded">
          <p className="text-xs text-gray-600 mb-1">Symptoms:</p>
          <p className="text-sm text-gray-800">{appointment.symptoms.join(', ')}</p>
        </div>
      )}

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center space-x-4 text-xs text-gray-500">
          <span>#{appointment.confirmationNumber}</span>
          <span>Health Score: {appointment.healthScore}</span>
        </div>
        
        <div className="flex items-center space-x-2">
          {appointment.status === 'scheduled' && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusUpdate(appointment.id, 'confirmed');
                }}
                className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors duration-200"
                title="Confirm Appointment"
              >
                <CheckCircle className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusUpdate(appointment.id, 'cancelled');
                }}
                className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors duration-200"
                title="Cancel Appointment"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </>
          )}
          {appointment.status === 'confirmed' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleStatusUpdate(appointment.id, 'completed');
              }}
              className="p-1 text-blue-600 hover:bg-blue-100 rounded transition-colors duration-200"
              title="Mark as Completed"
            >
              <CheckCircle className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedAppointment(appointment);
              setShowDetails(true);
            }}
            className="p-1 text-gray-600 hover:bg-gray-100 rounded transition-colors duration-200"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  // Render appointment details modal
  const renderAppointmentDetails = () => {
    if (!selectedAppointment) return null;

    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg max-w-2xl w-full max-h-screen overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Appointment Details</h2>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Patient Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Patient Information</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Name</label>
                    <p className="text-sm text-gray-900">{selectedAppointment.patientName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Age & Gender</label>
                    <p className="text-sm text-gray-900">{selectedAppointment.patientAge} years, {selectedAppointment.patientGender}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Phone</label>
                    <p className="text-sm text-gray-900">{selectedAppointment.patientPhone}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Email</label>
                    <p className="text-sm text-gray-900">{selectedAppointment.patientEmail}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Insurance</label>
                    <p className="text-sm text-gray-900">{selectedAppointment.insurance}</p>
                  </div>
                </div>
              </div>

              {/* Appointment Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Appointment Details</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Doctor</label>
                    <p className="text-sm text-gray-900">{selectedAppointment.doctorName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Department</label>
                    <p className="text-sm text-gray-900">{selectedAppointment.departmentName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Date & Time</label>
                    <p className="text-sm text-gray-900">
                      {format(parseISO(selectedAppointment.appointmentDate), 'PPP')} at {selectedAppointment.appointmentTime}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Duration</label>
                    <p className="text-sm text-gray-900">{selectedAppointment.duration} minutes</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Type</label>
                    <p className="text-sm text-gray-900 capitalize">{selectedAppointment.type.replace('-', ' ')}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Status</label>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedAppointment.status)}`}>
                      {selectedAppointment.status.charAt(0).toUpperCase() + selectedAppointment.status.slice(1)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Health Information */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Health Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-blue-900">Health Score</span>
                    <Heart className="w-4 h-4 text-blue-600" />
                  </div>
                  <p className="text-2xl font-bold text-blue-600">{selectedAppointment.healthScore}</p>
                </div>
                <div className="bg-green-50 p-3 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-green-900">Blood Pressure</span>
                    <Activity className="w-4 h-4 text-green-600" />
                  </div>
                  <p className="text-lg font-semibold text-green-600">{selectedAppointment.vitals.bloodPressure}</p>
                </div>
                <div className="bg-yellow-50 p-3 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-yellow-900">Heart Rate</span>
                    <Heart className="w-4 h-4 text-yellow-600" />
                  </div>
                  <p className="text-lg font-semibold text-yellow-600">{selectedAppointment.vitals.heartRate} bpm</p>
                </div>
              </div>
            </div>

            {/* Symptoms and Notes */}
            {(selectedAppointment.symptoms?.length > 0 || selectedAppointment.notes) && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Clinical Information</h3>
                {selectedAppointment.symptoms?.length > 0 && (
                  <div className="mb-4">
                    <label className="text-sm font-medium text-gray-500">Symptoms</label>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {selectedAppointment.symptoms.map((symptom, index) => (
                        <span key={index} className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                          {symptom}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {selectedAppointment.notes && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Notes</label>
                    <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-3 rounded">{selectedAppointment.notes}</p>
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-6 pt-6 border-t border-gray-200 flex flex-wrap gap-3">
              {selectedAppointment.status === 'scheduled' && (
                <>
                  <button
                    onClick={() => {
                      handleStatusUpdate(selectedAppointment.id, 'confirmed');
                      setShowDetails(false);
                    }}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Confirm Appointment
                  </button>
                  <button
                    onClick={() => {
                      handleStatusUpdate(selectedAppointment.id, 'cancelled');
                      setShowDetails(false);
                    }}
                    className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Cancel Appointment
                  </button>
                </>
              )}
              {selectedAppointment.status === 'confirmed' && (
                <button
                  onClick={() => {
                    handleStatusUpdate(selectedAppointment.id, 'completed');
                    setShowDetails(false);
                  }}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Mark as Completed
                </button>
              )}
              <button
                onClick={() => window.print()}
                className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors duration-200"
              >
                <Download className="w-4 h-4 mr-2" />
                Print Details
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointment Management</h1>
          <p className="text-gray-600">Manage and track all hospital appointments</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchAppointments}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200">
            <Plus className="w-4 h-4 mr-2" />
            New Appointment
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Today's Total</p>
              <p className="text-2xl font-bold text-gray-900">{appointmentStats.totalToday}</p>
            </div>
            <Calendar className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Confirmed</p>
              <p className="text-2xl font-bold text-green-600">{appointmentStats.confirmed}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-blue-600">{appointmentStats.completed}</p>
            </div>
            <Activity className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{appointmentStats.pending}</p>
            </div>
            <Timer className="w-8 h-8 text-yellow-600" />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search appointments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="today">Today</option>
              <option value="tomorrow">Tomorrow</option>
              <option value="week">This Week</option>
              <option value="all">All Dates</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
              {showFilters ? <ChevronUp className="w-4 h-4 ml-2" /> : <ChevronDown className="w-4 h-4 ml-2" />}
            </button>
          </div>
        </div>

        {/* Extended Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <select
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Urgency</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="time">Sort by Time</option>
                <option value="patient">Sort by Patient</option>
                <option value="doctor">Sort by Doctor</option>
                <option value="status">Sort by Status</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Appointments List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No appointments found</h3>
            <p className="text-gray-600">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredAppointments.map(renderAppointmentCard)}
          </div>
        )}
      </div>

      {/* Appointment Details Modal */}
      {showDetails && renderAppointmentDetails()}
    </div>
  );
};

export default AppointmentManager;
