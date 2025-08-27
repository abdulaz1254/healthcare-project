// frontend/src/components/common/hospital/DoctorManagement.js

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  UserPlus,
  Search,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Calendar,
  Clock,
  Star,
  MapPin,
  Phone,
  Mail,
  GraduationCap,
  Award,
  Activity,
  Users,
  TrendingUp,
  Settings,
  Shield,
  AlertCircle,
  CheckCircle,
  XCircle,
  Plus,
  Download,
  Upload,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Stethoscope,
  Heart,
  Brain,
  Building2,
  FileText,
  Clipboard,
  Calendar as CalendarIcon,
  Timer,
  DollarSign,
  Languages,
  User,
  Save,
  X
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

const DoctorManagement = () => {
  const { hospital } = useAuth();
  
  // State management
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [specializationFilter, setSpecializationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [experienceFilter, setExperienceFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [showEditDoctor, setShowEditDoctor] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid', 'list', 'table'

  // Form state for adding/editing doctors
  const [doctorForm, setDoctorForm] = useState({
    name: '',
    email: '',
    phone: '',
    specialization: '',
    department: '',
    experience: '',
    qualifications: [],
    languages: [],
    consultationFee: '',
    bio: '',
    profileImage: '',
    licenseNumber: '',
    availability: {
      monday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
      tuesday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
      wednesday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
      thursday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
      friday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
      saturday: { isAvailable: false, startTime: '09:00', endTime: '14:00' },
      sunday: { isAvailable: false, startTime: '10:00', endTime: '14:00' }
    }
  });

  const [formErrors, setFormErrors] = useState({});

  // Specializations list
  const specializations = [
    'Cardiology', 'Dermatology', 'Endocrinology', 'Gastroenterology',
    'Neurology', 'Orthopedics', 'Pediatrics', 'Psychiatry',
    'Pulmonology', 'Radiology', 'Rheumatology', 'Urology',
    'Obstetrics and Gynecology', 'Ophthalmology', 'ENT',
    'General Medicine', 'Emergency Medicine', 'Anesthesiology'
  ];

  // Mock data - Replace with actual API calls
  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      // Mock API call - replace with actual API
      const mockDoctors = [
        {
          id: '1',
          name: 'Dr. Sarah Johnson',
          email: 'sarah.johnson@hospital.com',
          phone: '+91 9876543210',
          specialization: 'Cardiology',
          department: 'Cardiology Department',
          experience: 12,
          qualifications: ['MBBS', 'MD Cardiology', 'Fellowship in Interventional Cardiology'],
          languages: ['English', 'Hindi', 'Spanish'],
          consultationFee: 1500,
          rating: 4.8,
          totalPatients: 1240,
          totalAppointments: 2890,
          bio: 'Experienced cardiologist specializing in interventional cardiology and heart disease prevention.',
          profileImage: '/api/placeholder/150/150',
          licenseNumber: 'MED12345',
          status: 'active',
          joinedDate: '2020-03-15',
          availability: {
            monday: { isAvailable: true, startTime: '09:00', endTime: '17:00' },
            tuesday: { isAvailable: true, startTime: '09:00', endTime: '17:00' },
            wednesday: { isAvailable: true, startTime: '09:00', endTime: '17:00' },
            thursday: { isAvailable: true, startTime: '09:00', endTime: '17:00' },
            friday: { isAvailable: true, startTime: '09:00', endTime: '17:00' },
            saturday: { isAvailable: false, startTime: '09:00', endTime: '14:00' },
            sunday: { isAvailable: false, startTime: '10:00', endTime: '14:00' }
          },
          lastLogin: '2024-01-14T10:30:00Z',
          upcomingAppointments: 12,
          todayAppointments: 8,
          performance: {
            patientSatisfaction: 4.8,
            appointmentCompletion: 96,
            responseTime: 2.5
          }
        },
        {
          id: '2',
          name: 'Dr. Michael Chen',
          email: 'michael.chen@hospital.com',
          phone: '+91 9876543211',
          specialization: 'Dermatology',
          department: 'Dermatology Department',
          experience: 8,
          qualifications: ['MBBS', 'MD Dermatology', 'Fellowship in Cosmetic Dermatology'],
          languages: ['English', 'Mandarin', 'Hindi'],
          consultationFee: 1200,
          rating: 4.6,
          totalPatients: 980,
          totalAppointments: 1850,
          bio: 'Specialist in medical and cosmetic dermatology with focus on skin cancer prevention.',
          profileImage: '/api/placeholder/150/150',
          licenseNumber: 'MED12346',
          status: 'active',
          joinedDate: '2021-07-20',
          availability: {
            monday: { isAvailable: true, startTime: '10:00', endTime: '18:00' },
            tuesday: { isAvailable: true, startTime: '10:00', endTime: '18:00' },
            wednesday: { isAvailable: false, startTime: '10:00', endTime: '18:00' },
            thursday: { isAvailable: true, startTime: '10:00', endTime: '18:00' },
            friday: { isAvailable: true, startTime: '10:00', endTime: '18:00' },
            saturday: { isAvailable: true, startTime: '09:00', endTime: '14:00' },
            sunday: { isAvailable: false, startTime: '10:00', endTime: '14:00' }
          },
          lastLogin: '2024-01-14T09:15:00Z',
          upcomingAppointments: 9,
          todayAppointments: 6,
          performance: {
            patientSatisfaction: 4.6,
            appointmentCompletion: 94,
            responseTime: 3.2
          }
        },
        {
          id: '3',
          name: 'Dr. Emily Rodriguez',
          email: 'emily.rodriguez@hospital.com',
          phone: '+91 9876543212',
          specialization: 'Pediatrics',
          department: 'Pediatrics Department',
          experience: 15,
          qualifications: ['MBBS', 'MD Pediatrics', 'Fellowship in Neonatology'],
          languages: ['English', 'Spanish', 'Hindi'],
          consultationFee: 1300,
          rating: 4.9,
          totalPatients: 1560,
          totalAppointments: 3200,
          bio: 'Pediatrician with expertise in neonatology and child development.',
          profileImage: '/api/placeholder/150/150',
          licenseNumber: 'MED12347',
          status: 'on-leave',
          joinedDate: '2019-01-10',
          availability: {
            monday: { isAvailable: true, startTime: '08:00', endTime: '16:00' },
            tuesday: { isAvailable: true, startTime: '08:00', endTime: '16:00' },
            wednesday: { isAvailable: true, startTime: '08:00', endTime: '16:00' },
            thursday: { isAvailable: true, startTime: '08:00', endTime: '16:00' },
            friday: { isAvailable: true, startTime: '08:00', endTime: '16:00' },
            saturday: { isAvailable: false, startTime: '09:00', endTime: '14:00' },
            sunday: { isAvailable: false, startTime: '10:00', endTime: '14:00' }
          },
          lastLogin: '2024-01-10T14:20:00Z',
          upcomingAppointments: 0,
          todayAppointments: 0,
          performance: {
            patientSatisfaction: 4.9,
            appointmentCompletion: 98,
            responseTime: 1.8
          }
        }
      ];

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      setDoctors(mockDoctors);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort doctors
  useEffect(() => {
    let filtered = doctors;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(doctor =>
        doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctor.specialization.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctor.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctor.licenseNumber.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Department filter
    if (departmentFilter !== 'all') {
      filtered = filtered.filter(doctor => doctor.department === departmentFilter);
    }

    // Specialization filter
    if (specializationFilter !== 'all') {
      filtered = filtered.filter(doctor => doctor.specialization === specializationFilter);
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(doctor => doctor.status === statusFilter);
    }

    // Experience filter
    if (experienceFilter !== 'all') {
      if (experienceFilter === '0-5') {
        filtered = filtered.filter(doctor => doctor.experience <= 5);
      } else if (experienceFilter === '6-10') {
        filtered = filtered.filter(doctor => doctor.experience > 5 && doctor.experience <= 10);
      } else if (experienceFilter === '10+') {
        filtered = filtered.filter(doctor => doctor.experience > 10);
      }
    }

    // Sort doctors
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name;
          bValue = b.name;
          break;
        case 'experience':
          aValue = a.experience;
          bValue = b.experience;
          break;
        case 'rating':
          aValue = a.rating;
          bValue = b.rating;
          break;
        case 'patients':
          aValue = a.totalPatients;
          bValue = b.totalPatients;
          break;
        case 'joinedDate':
          aValue = new Date(a.joinedDate);
          bValue = new Date(b.joinedDate);
          break;
        default:
          aValue = a.name;
          bValue = b.name;
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    setFilteredDoctors(filtered);
  }, [doctors, searchTerm, departmentFilter, specializationFilter, statusFilter, experienceFilter, sortBy, sortOrder]);

  // Form validation
  const validateForm = (formData) => {
    const errors = {};

    if (!formData.name.trim()) errors.name = 'Name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    if (!formData.phone.trim()) errors.phone = 'Phone is required';
    if (!formData.specialization) errors.specialization = 'Specialization is required';
    if (!formData.licenseNumber.trim()) errors.licenseNumber = 'License number is required';
    if (!formData.consultationFee || formData.consultationFee <= 0) {
      errors.consultationFee = 'Valid consultation fee is required';
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Phone validation
    const phoneRegex = /^[+]?[1-9][\d]{7,14}$/;
    if (formData.phone && !phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
      errors.phone = 'Please enter a valid phone number';
    }

    return errors;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = validateForm(doctorForm);
    setFormErrors(errors);

    if (Object.keys(errors).length === 0) {
      try {
        if (showEditDoctor) {
          // Update existing doctor
          setDoctors(prev =>
            prev.map(doc =>
              doc.id === selectedDoctor.id
                ? { ...doc, ...doctorForm, id: selectedDoctor.id }
                : doc
            )
          );
        } else {
          // Add new doctor
          const newDoctor = {
            ...doctorForm,
            id: Date.now().toString(),
            rating: 0,
            totalPatients: 0,
            totalAppointments: 0,
            status: 'active',
            joinedDate: new Date().toISOString(),
            lastLogin: null,
            upcomingAppointments: 0,
            todayAppointments: 0,
            performance: {
              patientSatisfaction: 0,
              appointmentCompletion: 0,
              responseTime: 0
            }
          };
          setDoctors(prev => [...prev, newDoctor]);
        }

        // Reset form and close modal
        resetForm();
        setShowAddDoctor(false);
        setShowEditDoctor(false);
      } catch (error) {
        console.error('Error saving doctor:', error);
      }
    }
  };

  // Reset form
  const resetForm = () => {
    setDoctorForm({
      name: '',
      email: '',
      phone: '',
      specialization: '',
      department: '',
      experience: '',
      qualifications: [],
      languages: [],
      consultationFee: '',
      bio: '',
      profileImage: '',
      licenseNumber: '',
      availability: {
        monday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
        tuesday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
        wednesday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
        thursday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
        friday: { isAvailable: false, startTime: '09:00', endTime: '17:00' },
        saturday: { isAvailable: false, startTime: '09:00', endTime: '14:00' },
        sunday: { isAvailable: false, startTime: '10:00', endTime: '14:00' }
      }
    });
    setFormErrors({});
  };

  // Handle delete doctor
  const handleDeleteDoctor = async (doctorId) => {
    try {
      setDoctors(prev => prev.filter(doc => doc.id !== doctorId));
      setShowDeleteConfirm(false);
      setSelectedDoctor(null);
    } catch (error) {
      console.error('Error deleting doctor:', error);
    }
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'inactive':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'on-leave':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'suspended':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Statistics
  const doctorStats = useMemo(() => {
    const totalDoctors = doctors.length;
    const activeDoctors = doctors.filter(doc => doc.status === 'active').length;
    const onLeave = doctors.filter(doc => doc.status === 'on-leave').length;
    const avgRating = doctors.length > 0 
      ? (doctors.reduce((sum, doc) => sum + doc.rating, 0) / doctors.length).toFixed(1)
      : 0;

    return { totalDoctors, activeDoctors, onLeave, avgRating };
  }, [doctors]);

  // Render doctor card
  const renderDoctorCard = (doctor) => (
    <div
      key={doctor.id}
      className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow duration-200"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            {doctor.profileImage ? (
              <img
                src={doctor.profileImage}
                alt={doctor.name}
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <User className="w-6 h-6 text-blue-600" />
            )}
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{doctor.name}</h3>
            <p className="text-sm text-gray-600">{doctor.specialization}</p>
            <div className="flex items-center mt-1">
              <Star className="w-4 h-4 text-yellow-400 fill-current" />
              <span className="text-sm text-gray-600 ml-1">{doctor.rating}</span>
              <span className="text-xs text-gray-500 ml-2">({doctor.totalPatients} patients)</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(doctor.status)}`}>
            {doctor.status.replace('-', ' ').toUpperCase()}
          </span>
          <div className="relative">
            <button
              onClick={() => {
                setSelectedDoctor(doctor);
                // Show dropdown menu logic here
              }}
              className="p-1 text-gray-400 hover:text-gray-600 rounded"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="text-center p-3 bg-blue-50 rounded-lg">
          <p className="text-xs text-blue-600 font-medium">Today's Appointments</p>
          <p className="text-lg font-bold text-blue-800">{doctor.todayAppointments}</p>
        </div>
        <div className="text-center p-3 bg-green-50 rounded-lg">
          <p className="text-xs text-green-600 font-medium">Experience</p>
          <p className="text-lg font-bold text-green-800">{doctor.experience}y</p>
        </div>
      </div>

      <div className="space-y-2 text-sm text-gray-600 mb-4">
        <div className="flex items-center space-x-2">
          <Mail className="w-4 h-4" />
          <span className="truncate">{doctor.email}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Phone className="w-4 h-4" />
          <span>{doctor.phone}</span>
        </div>
        <div className="flex items-center space-x-2">
          <DollarSign className="w-4 h-4" />
          <span>₹{doctor.consultationFee}</span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
        <div className="text-xs text-gray-500">
          Last active: {doctor.lastLogin ? format(parseISO(doctor.lastLogin), 'MMM dd, HH:mm') : 'Never'}
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setSelectedDoctor(doctor);
              setShowDetails(true);
            }}
            className="p-1 text-blue-600 hover:bg-blue-100 rounded transition-colors duration-200"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setSelectedDoctor(doctor);
              setDoctorForm(doctor);
              setShowEditDoctor(true);
            }}
            className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors duration-200"
            title="Edit Doctor"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setSelectedDoctor(doctor);
              setShowDeleteConfirm(true);
            }}
            className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors duration-200"
            title="Delete Doctor"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  // Render doctor form modal
  const renderDoctorForm = () => (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-screen overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              {showEditDoctor ? 'Edit Doctor' : 'Add New Doctor'}
            </h2>
            <button
              onClick={() => {
                setShowAddDoctor(false);
                setShowEditDoctor(false);
                resetForm();
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900">Basic Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={doctorForm.name}
                  onChange={(e) => setDoctorForm(prev => ({ ...prev, name: e.target.value }))}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.name ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="Dr. John Smith"
                />
                {formErrors.name && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={doctorForm.email}
                  onChange={(e) => setDoctorForm(prev => ({ ...prev, email: e.target.value }))}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.email ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="doctor@hospital.com"
                />
                {formErrors.email && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={doctorForm.phone}
                  onChange={(e) => setDoctorForm(prev => ({ ...prev, phone: e.target.value }))}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.phone ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="+91 9876543210"
                />
                {formErrors.phone && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Specialization *
                </label>
                <select
                  value={doctorForm.specialization}
                  onChange={(e) => setDoctorForm(prev => ({ ...prev, specialization: e.target.value }))}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.specialization ? 'border-red-300' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select Specialization</option>
                  {specializations.map(spec => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
                {formErrors.specialization && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.specialization}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Years of Experience
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={doctorForm.experience}
                  onChange={(e) => setDoctorForm(prev => ({ ...prev, experience: parseInt(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="5"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Consultation Fee (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  value={doctorForm.consultationFee}
                  onChange={(e) => setDoctorForm(prev => ({ ...prev, consultationFee: parseInt(e.target.value) || 0 }))}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.consultationFee ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="1500"
                />
                {formErrors.consultationFee && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.consultationFee}</p>
                )}
              </div>
            </div>

            {/* Professional Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900">Professional Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  License Number *
                </label>
                <input
                  type="text"
                  value={doctorForm.licenseNumber}
                  onChange={(e) => setDoctorForm(prev => ({ ...prev, licenseNumber: e.target.value }))}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.licenseNumber ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="MED12345"
                />
                {formErrors.licenseNumber && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.licenseNumber}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Qualifications
                </label>
                <textarea
                  rows={3}
                  value={doctorForm.qualifications.join(', ')}
                  onChange={(e) => setDoctorForm(prev => ({
                    ...prev,
                    qualifications: e.target.value.split(', ').filter(q => q.trim())
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="MBBS, MD Cardiology, Fellowship in Interventional Cardiology"
                />
                <p className="text-xs text-gray-500 mt-1">Separate multiple qualifications with commas</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Languages Spoken
                </label>
                <input
                  type="text"
                  value={doctorForm.languages.join(', ')}
                  onChange={(e) => setDoctorForm(prev => ({
                    ...prev,
                    languages: e.target.value.split(', ').filter(l => l.trim())
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="English, Hindi, Spanish"
                />
                <p className="text-xs text-gray-500 mt-1">Separate multiple languages with commas</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bio / About
                </label>
                <textarea
                  rows={4}
                  value={doctorForm.bio}
                  onChange={(e) => setDoctorForm(prev => ({ ...prev, bio: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Brief description about the doctor's expertise and background..."
                />
              </div>
            </div>
          </div>

          {/* Availability Schedule */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Weekly Availability</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(doctorForm.availability).map(([day, schedule]) => (
                <div key={day} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-900 capitalize">{day}</span>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={schedule.isAvailable}
                        onChange={(e) => setDoctorForm(prev => ({
                          ...prev,
                          availability: {
                            ...prev.availability,
                            [day]: { ...schedule, isAvailable: e.target.checked }
                          }
                        }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-xs text-gray-600">Available</span>
                    </label>
                  </div>
                  {schedule.isAvailable && (
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs text-gray-500">Start Time</label>
                        <input
                          type="time"
                          value={schedule.startTime}
                          onChange={(e) => setDoctorForm(prev => ({
                            ...prev,
                            availability: {
                              ...prev.availability,
                              [day]: { ...schedule, startTime: e.target.value }
                            }
                          }))}
                          className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">End Time</label>
                        <input
                          type="time"
                          value={schedule.endTime}
                          onChange={(e) => setDoctorForm(prev => ({
                            ...prev,
                            availability: {
                              ...prev.availability,
                              [day]: { ...schedule, endTime: e.target.value }
                            }
                          }))}
                          className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="mt-8 pt-6 border-t border-gray-200 flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => {
                setShowAddDoctor(false);
                setShowEditDoctor(false);
                resetForm();
              }}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              <Save className="w-4 h-4 mr-2" />
              {showEditDoctor ? 'Update Doctor' : 'Add Doctor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // Render doctor details modal
  const renderDoctorDetails = () => {
        if (!selectedDoctor) return null;

    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-screen overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Doctor Details</h2>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="p-6">
            {/* Doctor Header */}
            <div className="flex items-start space-x-6 mb-8">
              <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center">
                {selectedDoctor.profileImage ? (
                  <img
                    src={selectedDoctor.profileImage}
                    alt={selectedDoctor.name}
                    className="w-24 h-24 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-blue-600" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-2xl font-bold text-gray-900">{selectedDoctor.name}</h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedDoctor.status)}`}>
                    {selectedDoctor.status.replace('-', ' ').toUpperCase()}
                  </span>
                </div>
                <p className="text-lg text-blue-600 font-medium mb-2">{selectedDoctor.specialization}</p>
                <p className="text-gray-600 mb-3">{selectedDoctor.department}</p>
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center">
                    <Award className="w-4 h-4 mr-1" />
                    <span>{selectedDoctor.experience} years experience</span>
                  </div>
                  <div className="flex items-center">
                    <Star className="w-4 h-4 text-yellow-400 fill-current mr-1" />
                    <span>{selectedDoctor.rating} rating</span>
                  </div>
                  <div className="flex items-center">
                    <Users className="w-4 h-4 mr-1" />
                    <span>{selectedDoctor.totalPatients} patients</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-900">Today's Appointments</p>
                    <p className="text-2xl font-bold text-blue-600">{selectedDoctor.todayAppointments}</p>
                  </div>
                  <CalendarIcon className="w-8 h-8 text-blue-600" />
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-900">Patient Satisfaction</p>
                    <p className="text-2xl font-bold text-green-600">{selectedDoctor.performance.patientSatisfaction}</p>
                  </div>
                  <Star className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-yellow-900">Completion Rate</p>
                    <p className="text-2xl font-bold text-yellow-600">{selectedDoctor.performance.appointmentCompletion}%</p>
                  </div>
                  <CheckCircle className="w-8 h-8 text-yellow-600" />
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-purple-900">Response Time</p>
                    <p className="text-2xl font-bold text-purple-600">{selectedDoctor.performance.responseTime}h</p>
                  </div>
                  <Timer className="w-8 h-8 text-purple-600" />
                </div>
              </div>
            </div>

            {/* Contact & Professional Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <Mail className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-700">{selectedDoctor.email}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Phone className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-700">{selectedDoctor.phone}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <DollarSign className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-700">₹{selectedDoctor.consultationFee} per consultation</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Shield className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-700">License: {selectedDoctor.licenseNumber}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Professional Details</h4>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Joined:</span>
                    <span className="text-gray-700 ml-2">
                      {format(parseISO(selectedDoctor.joinedDate), 'MMMM dd, yyyy')}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Last Login:</span>
                    <span className="text-gray-700 ml-2">
                      {selectedDoctor.lastLogin 
                        ? format(parseISO(selectedDoctor.lastLogin), 'MMM dd, yyyy HH:mm')
                        : 'Never'
                      }
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Total Appointments:</span>
                    <span className="text-gray-700 ml-2">{selectedDoctor.totalAppointments}</span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Upcoming:</span>
                    <span className="text-gray-700 ml-2">{selectedDoctor.upcomingAppointments}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Qualifications */}
            {selectedDoctor.qualifications && selectedDoctor.qualifications.length > 0 && (
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Qualifications</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedDoctor.qualifications.map((qualification, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                    >
                      {qualification}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Languages */}
            {selectedDoctor.languages && selectedDoctor.languages.length > 0 && (
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Languages Spoken</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedDoctor.languages.map((language, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full"
                    >
                      {language}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Biography */}
            {selectedDoctor.bio && (
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">About</h4>
                <p className="text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-lg">
                  {selectedDoctor.bio}
                </p>
              </div>
            )}

            {/* Weekly Schedule */}
            <div className="mb-8">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Weekly Schedule</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(selectedDoctor.availability).map(([day, schedule]) => (
                  <div key={day} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900 capitalize">{day}</span>
                      {schedule.isAvailable ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                    </div>
                    {schedule.isAvailable ? (
                      <div className="text-sm text-gray-600">
                        <div className="flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          <span>{schedule.startTime} - {schedule.endTime}</span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">Not Available</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-6 border-t border-gray-200">
              <button
                onClick={() => {
                  setDoctorForm(selectedDoctor);
                  setShowEditDoctor(true);
                  setShowDetails(false);
                }}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </button>
              <button
                onClick={() => {
                  // Navigate to doctor's schedule
                  console.log('View schedule for:', selectedDoctor.name);
                }}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
              >
                <Calendar className="w-4 h-4 mr-2" />
                View Schedule
              </button>
              <button
                onClick={() => {
                  // Generate doctor report
                  console.log('Generate report for:', selectedDoctor.name);
                }}
                className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors duration-200"
              >
                <FileText className="w-4 h-4 mr-2" />
                Generate Report
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors duration-200"
              >
                <Download className="w-4 h-4 mr-2" />
                Print Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render delete confirmation modal
  const renderDeleteConfirmation = () => (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Delete Doctor</h3>
              <p className="text-gray-600">This action cannot be undone.</p>
            </div>
          </div>
          
          <p className="text-gray-700 mb-6">
            Are you sure you want to delete <strong>{selectedDoctor?.name}</strong>? 
            This will permanently remove their profile and all associated data.
          </p>

          <div className="flex justify-end space-x-3">
            <button
              onClick={() => {
                setShowDeleteConfirm(false);
                setSelectedDoctor(null);
              }}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={() => handleDeleteDoctor(selectedDoctor.id)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
            >
              Delete Doctor
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Doctor Management</h1>
          <p className="text-gray-600">Manage medical staff and their profiles</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchDoctors}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button
            onClick={() => {
              resetForm();
              setShowAddDoctor(true);
            }}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Add Doctor
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Doctors</p>
              <p className="text-2xl font-bold text-gray-900">{doctorStats.totalDoctors}</p>
            </div>
            <Stethoscope className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-2xl font-bold text-green-600">{doctorStats.activeDoctors}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">On Leave</p>
              <p className="text-2xl font-bold text-yellow-600">{doctorStats.onLeave}</p>
            </div>
            <Timer className="w-8 h-8 text-yellow-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Rating</p>
              <p className="text-2xl font-bold text-purple-600">{doctorStats.avgRating}</p>
            </div>
            <Star className="w-8 h-8 text-purple-600" />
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
                placeholder="Search doctors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <select
              value={specializationFilter}
              onChange={(e) => setSpecializationFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Specializations</option>
              {specializations.map(spec => (
                <option key={spec} value={spec}>{spec}</option>
              ))}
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
            
            <div className="flex items-center border border-gray-300 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                <div className="w-4 h-4 grid grid-cols-2 gap-0.5">
                  <div className="bg-current rounded-sm"></div>
                  <div className="bg-current rounded-sm"></div>
                  <div className="bg-current rounded-sm"></div>
                  <div className="bg-current rounded-sm"></div>
                </div>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                <div className="w-4 h-4 flex flex-col space-y-1">
                  <div className="bg-current h-0.5 rounded"></div>
                  <div className="bg-current h-0.5 rounded"></div>
                  <div className="bg-current h-0.5 rounded"></div>
                </div>
              </button>
            </div>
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
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="on-leave">On Leave</option>
                <option value="suspended">Suspended</option>
              </select>

              <select
                value={experienceFilter}
                onChange={(e) => setExperienceFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Experience</option>
                <option value="0-5">0-5 years</option>
                <option value="6-10">6-10 years</option>
                <option value="10+">10+ years</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="name">Sort by Name</option>
                <option value="experience">Sort by Experience</option>
                <option value="rating">Sort by Rating</option>
                <option value="patients">Sort by Patients</option>
                <option value="joinedDate">Sort by Join Date</option>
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

      {/* Doctors List */}
      <div>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="text-center py-12">
            <Stethoscope className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No doctors found</h3>
            <p className="text-gray-600 mb-4">Try adjusting your filters or search terms.</p>
            <button
              onClick={() => {
                resetForm();
                setShowAddDoctor(true);
              }}
              className="flex items-center mx-auto px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Add First Doctor
            </button>
          </div>
        ) : (
          <div className={
            viewMode === 'grid' 
              ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
              : "space-y-4"
          }>
            {filteredDoctors.map(renderDoctorCard)}
          </div>
        )}
      </div>

      {/* Modals */}
      {(showAddDoctor || showEditDoctor) && renderDoctorForm()}
      {showDetails && renderDoctorDetails()}
      {showDeleteConfirm && renderDeleteConfirmation()}
    </div>
  );
};

export default DoctorManagement;
