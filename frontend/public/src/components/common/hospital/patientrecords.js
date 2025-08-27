// frontend/src/components/hospital/PatientRecords.js

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  Download,
  Upload,
  Plus,
  Edit,
  Eye,
  Trash2,
  MoreVertical,
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  User,
  Heart,
  Activity,
  FileText,
  Image,
  Pill,
  Stethoscope,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  PrinterIcon,
  Share2,
  Star,
  TrendingUp,
  TrendingDown,
  Users,
  UserCheck,
  UserX,
  Bookmark,
  BookmarkCheck,
  Bell,
  BellOff,
  Lock,
  Unlock,
  Archive,
  ArchiveRestore,
  Copy,
  ExternalLink,
  Zap,
  Shield,
  Award,
  Target,
  Layers,
  Database,
  Clipboard,
  ClipboardCheck,
  History,
  Timer,
  Calendar as CalendarIcon,
  MessageSquare,
  Video,
  Mic,
  Camera,
  Folder,
  FolderOpen,
  Tag,
  Tags,
  Paperclip,
  Download as DownloadIcon,
  Upload as UploadIcon,
  Save,
  X,
  Check,
  AlertCircle,
  Info,
  HelpCircle,
  Settings,
  BarChart3,
  PieChart,
  LineChart,
  Grid,
  List,
  Table,
  Card as CardIcon
} from 'lucide-react';
import { format, parseISO, differenceInYears, isSameDay, isToday, isYesterday } from 'date-fns';

const PatientRecords = () => {
  const { hospital, user } = useAuth();
  
  // State management
  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [patientsPerPage] = useState(10);
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [viewMode, setViewMode] = useState('table'); // table, grid, cards
  const [selectedPatients, setSelectedPatients] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showPatientDetails, setShowPatientDetails] = useState(false);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState({
    status: '',
    gender: '',
    ageRange: '',
    department: '',
    condition: '',
    bloodType: '',
    insurance: '',
    admissionDate: '',
    priority: ''
  });

  // Form state for adding/editing patients
  const [patientForm, setPatientForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    bloodType: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    emergencyContact: {
      name: '',
      relationship: '',
      phone: ''
    },
    insurance: {
      provider: '',
      policyNumber: '',
      groupNumber: ''
    },
    medicalHistory: '',
    allergies: '',
    currentMedications: '',
    notes: ''
  });

  // Fetch patients data
  useEffect(() => {
    fetchPatients();
  }, []);

  // Filter and search patients
  useEffect(() => {
    filterPatients();
  }, [patients, searchTerm, filters]);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      // Mock API call - replace with actual API
      const mockPatients = [
        {
          id: 1,
          patientId: 'PT001',
          firstName: 'John',
          lastName: 'Smith',
          email: 'john.smith@email.com',
          phone: '+1-555-0123',
          dateOfBirth: '1985-06-15',
          gender: 'Male',
          bloodType: 'O+',
          address: '123 Main St',
          city: 'Boston',
          state: 'MA',
          zipCode: '02101',
          status: 'Active',
          priority: 'Normal',
          lastVisit: '2024-01-15T10:30:00Z',
          nextAppointment: '2024-02-01T14:00:00Z',
          department: 'Cardiology',
          primaryDoctor: 'Dr. Sarah Johnson',
          condition: 'Hypertension',
          admissionDate: '2024-01-10T08:00:00Z',
          emergencyContact: {
            name: 'Jane Smith',
            relationship: 'Wife',
            phone: '+1-555-0124'
          },
          insurance: {
            provider: 'Blue Cross',
            policyNumber: 'BC123456789',
            groupNumber: 'GRP001'
          },
          vitals: {
            bloodPressure: '140/90',
            heartRate: 72,
            temperature: 98.6,
            weight: 180,
            height: 70
          },
          medicalHistory: 'History of hypertension, diabetes',
          allergies: 'Penicillin, Shellfish',
          currentMedications: 'Lisinopril 10mg, Metformin 500mg',
          notes: 'Patient responds well to current treatment plan',
          avatar: null,
          tags: ['Chronic', 'Monitored'],
          satisfaction: 4.8,
          appointmentsCount: 15,
          documentsCount: 8,
          isBookmarked: false,
          notifications: true
        },
        {
          id: 2,
          patientId: 'PT002',
          firstName: 'Mary',
          lastName: 'Johnson',
          email: 'mary.johnson@email.com',
          phone: '+1-555-0456',
          dateOfBirth: '1978-03-22',
          gender: 'Female',
          bloodType: 'A-',
          address: '456 Oak Ave',
          city: 'Cambridge',
          state: 'MA',
          zipCode: '02139',
          status: 'Active',
          priority: 'High',
          lastVisit: '2024-01-20T11:15:00Z',
          nextAppointment: '2024-01-25T09:30:00Z',
          department: 'Oncology',
          primaryDoctor: 'Dr. Michael Chen',
          condition: 'Breast Cancer',
          admissionDate: '2024-01-15T07:30:00Z',
          emergencyContact: {
            name: 'Robert Johnson',
            relationship: 'Husband',
            phone: '+1-555-0457'
          },
          insurance: {
            provider: 'Aetna',
            policyNumber: 'AET987654321',
            groupNumber: 'GRP002'
          },
          vitals: {
            bloodPressure: '120/80',
            heartRate: 68,
            temperature: 99.1,
            weight: 145,
            height: 65
          },
          medicalHistory: 'Family history of breast cancer',
          allergies: 'Latex',
          currentMedications: 'Tamoxifen 20mg, Multivitamin',
          notes: 'Undergoing chemotherapy, excellent response',
          avatar: null,
          tags: ['Cancer', 'Treatment'],
          satisfaction: 4.9,
          appointmentsCount: 22,
          documentsCount: 15,
          isBookmarked: true,
          notifications: true
        },
        {
          id: 3,
          patientId: 'PT003',
          firstName: 'Robert',
          lastName: 'Davis',
          email: 'robert.davis@email.com',
          phone: '+1-555-0789',
          dateOfBirth: '1992-11-08',
          gender: 'Male',
          bloodType: 'B+',
          address: '789 Pine St',
          city: 'Somerville',
          state: 'MA',
          zipCode: '02144',
          status: 'Inactive',
          priority: 'Normal',
          lastVisit: '2023-12-10T16:45:00Z',
          nextAppointment: null,
          department: 'Orthopedics',
          primaryDoctor: 'Dr. Emily Rodriguez',
          condition: 'Knee Injury',
          admissionDate: '2023-12-05T13:20:00Z',
          emergencyContact: {
            name: 'Maria Davis',
            relationship: 'Mother',
            phone: '+1-555-0790'
          },
          insurance: {
            provider: 'Cigna',
            policyNumber: 'CIG456789123',
            groupNumber: 'GRP003'
          },
          vitals: {
            bloodPressure: '118/75',
            heartRate: 75,
            temperature: 98.4,
            weight: 170,
            height: 72
          },
          medicalHistory: 'Sports-related injuries',
          allergies: 'None known',
          currentMedications: 'Ibuprofen 400mg PRN',
          notes: 'Completed physical therapy, full recovery',
          avatar: null,
          tags: ['Recovered'],
          satisfaction: 4.7,
          appointmentsCount: 8,
          documentsCount: 5,
          isBookmarked: false,
          notifications: false
        },
        // Add more mock patients...
        {
          id: 4,
          patientId: 'PT004',
          firstName: 'Sarah',
          lastName: 'Wilson',
          email: 'sarah.wilson@email.com',
          phone: '+1-555-0321',
          dateOfBirth: '1965-09-30',
          gender: 'Female',
          bloodType: 'AB+',
          address: '321 Elm St',
          city: 'Newton',
          state: 'MA',
          zipCode: '02458',
          status: 'Active',
          priority: 'High',
          lastVisit: '2024-01-22T08:00:00Z',
          nextAppointment: '2024-01-28T10:00:00Z',
          department: 'Endocrinology',
          primaryDoctor: 'Dr. James Wilson',
          condition: 'Type 1 Diabetes',
          admissionDate: '2024-01-20T06:00:00Z',
          emergencyContact: {
            name: 'Michael Wilson',
            relationship: 'Son',
            phone: '+1-555-0322'
          },
          insurance: {
            provider: 'United Healthcare',
            policyNumber: 'UHC789123456',
            groupNumber: 'GRP004'
          },
          vitals: {
            bloodPressure: '130/85',
            heartRate: 70,
            temperature: 98.8,
            weight: 155,
            height: 64
          },
          medicalHistory: 'Long-standing Type 1 diabetes',
          allergies: 'Sulfa drugs',
          currentMedications: 'Insulin Humalog, Metformin',
          notes: 'Well-controlled diabetes with good compliance',
          avatar: null,
          tags: ['Diabetic', 'Chronic'],
          satisfaction: 4.6,
          appointmentsCount: 28,
          documentsCount: 12,
          isBookmarked: true,
          notifications: true
        },
        {
          id: 5,
          patientId: 'PT005',
          firstName: 'David',
          lastName: 'Brown',
          email: 'david.brown@email.com',
          phone: '+1-555-0654',
          dateOfBirth: '1988-12-12',
          gender: 'Male',
          bloodType: 'O-',
          address: '654 Maple Ave',
          city: 'Brookline',
          state: 'MA',
          zipCode: '02446',
          status: 'Active',
          priority: 'Normal',
          lastVisit: '2024-01-18T15:30:00Z',
          nextAppointment: '2024-02-05T11:00:00Z',
          department: 'Dermatology',
          primaryDoctor: 'Dr. Lisa Chen',
          condition: 'Eczema',
          admissionDate: '2024-01-15T09:15:00Z',
          emergencyContact: {
            name: 'Jennifer Brown',
            relationship: 'Wife',
            phone: '+1-555-0655'
          },
          insurance: {
            provider: 'Harvard Pilgrim',
            policyNumber: 'HP321654987',
            groupNumber: 'GRP005'
          },
          vitals: {
            bloodPressure: '115/70',
            heartRate: 78,
            temperature: 98.5,
            weight: 165,
            height: 69
          },
          medicalHistory: 'Seasonal allergies, eczema since childhood',
          allergies: 'Pollen, Dust mites',
          currentMedications: 'Topical corticosteroids, Antihistamines',
          notes: 'Skin condition improving with current treatment',
          avatar: null,
          tags: ['Allergies'],
          satisfaction: 4.4,
          appointmentsCount: 6,
          documentsCount: 4,
          isBookmarked: false,
          notifications: false
        }
      ];

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      setPatients(mockPatients);
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterPatients = () => {
    let filtered = patients;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(patient =>
        `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.phone.includes(searchTerm) ||
        patient.patientId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.condition.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.department.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        switch (key) {
          case 'status':
            filtered = filtered.filter(patient => patient.status === value);
            break;
          case 'gender':
            filtered = filtered.filter(patient => patient.gender === value);
            break;
          case 'ageRange':
            const [minAge, maxAge] = value.split('-').map(Number);
            filtered = filtered.filter(patient => {
              const age = differenceInYears(new Date(), parseISO(patient.dateOfBirth));
              return age >= minAge && age <= maxAge;
            });
            break;
          case 'department':
            filtered = filtered.filter(patient => patient.department === value);
            break;
          case 'bloodType':
            filtered = filtered.filter(patient => patient.bloodType === value);
            break;
          case 'priority':
            filtered = filtered.filter(patient => patient.priority === value);
            break;
          default:
            break;
        }
      }
    });

    setFilteredPatients(filtered);
  };

  const handleSort = (field) => {
    const direction = field === sortField && sortDirection === 'asc' ? 'desc' : 'asc';
    setSortField(field);
    setSortDirection(direction);

    const sorted = [...filteredPatients].sort((a, b) => {
      let aValue = a[field];
      let bValue = b[field];

      if (field === 'name') {
        aValue = `${a.firstName} ${a.lastName}`;
        bValue = `${b.firstName} ${b.lastName}`;
      }

      if (direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      }
      return aValue < bValue ? 1 : -1;
    });

    setFilteredPatients(sorted);
  };

  const handleSelectPatient = (patientId) => {
    setSelectedPatients(prev => {
      if (prev.includes(patientId)) {
        return prev.filter(id => id !== patientId);
      }
      return [...prev, patientId];
    });
  };

  const handleSelectAllPatients = () => {
    const currentPagePatients = getCurrentPagePatients();
    const allSelected = currentPagePatients.every(patient => 
      selectedPatients.includes(patient.id)
    );

    if (allSelected) {
      setSelectedPatients(prev => 
        prev.filter(id => !currentPagePatients.map(p => p.id).includes(id))
      );
    } else {
      const newSelections = currentPagePatients
        .map(patient => patient.id)
        .filter(id => !selectedPatients.includes(id));
      setSelectedPatients(prev => [...prev, ...newSelections]);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPatients();
    setRefreshing(false);
  };

  const handleAddPatient = async (e) => {
    e.preventDefault();
    
    try {
      // Mock API call - replace with actual API
      const newPatient = {
        id: patients.length + 1,
        patientId: `PT${String(patients.length + 1).padStart(3, '0')}`,
        ...patientForm,
        status: 'Active',
        priority: 'Normal',
        lastVisit: null,
        nextAppointment: null,
        department: 'General',
        primaryDoctor: null,
        condition: 'New Patient',
        admissionDate: new Date().toISOString(),
        vitals: {
          bloodPressure: '',
          heartRate: '',
          temperature: '',
          weight: '',
          height: ''
        },
        avatar: null,
        tags: ['New'],
        satisfaction: 0,
        appointmentsCount: 0,
        documentsCount: 0,
        isBookmarked: false,
        notifications: true
      };

      setPatients(prev => [...prev, newPatient]);
      setPatientForm({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        dateOfBirth: '',
        gender: '',
        bloodType: '',
        address: '',
        city: '',
        state: '',
        zipCode: '',
        emergencyContact: {
          name: '',
          relationship: '',
          phone: ''
        },
        insurance: {
          provider: '',
          policyNumber: '',
          groupNumber: ''
        },
        medicalHistory: '',
        allergies: '',
        currentMedications: '',
        notes: ''
      });
      setShowAddPatient(false);
      
      // Show success message
      alert('Patient added successfully!');
    } catch (error) {
      console.error('Error adding patient:', error);
      alert('Error adding patient. Please try again.');
    }
  };

  const handleDeletePatients = async () => {
    if (window.confirm(`Are you sure you want to delete ${selectedPatients.length} patient(s)?`)) {
      try {
        setPatients(prev => prev.filter(patient => !selectedPatients.includes(patient.id)));
        setSelectedPatients([]);
        alert('Patients deleted successfully!');
      } catch (error) {
        console.error('Error deleting patients:', error);
        alert('Error deleting patients. Please try again.');
      }
    }
  };

  const handleToggleBookmark = (patientId) => {
    setPatients(prev => prev.map(patient => 
      patient.id === patientId 
        ? { ...patient, isBookmarked: !patient.isBookmarked }
        : patient
    ));
  };

  const handleToggleNotifications = (patientId) => {
    setPatients(prev => prev.map(patient => 
      patient.id === patientId 
        ? { ...patient, notifications: !patient.notifications }
        : patient
    ));
  };

  const exportToCSV = () => {
    const headers = [
      'Patient ID', 'Name', 'Email', 'Phone', 'Gender', 'Age', 'Blood Type',
      'Status', 'Department', 'Condition', 'Last Visit'
    ];
    
    const csvData = filteredPatients.map(patient => [
      patient.patientId,
      `${patient.firstName} ${patient.lastName}`,
      patient.email,
      patient.phone,
      patient.gender,
      differenceInYears(new Date(), parseISO(patient.dateOfBirth)),
      patient.bloodType,
      patient.status,
      patient.department,
      patient.condition,
      patient.lastVisit ? format(parseISO(patient.lastVisit), 'MMM dd, yyyy') : 'Never'
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `patients_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
  };

  // Pagination
  const getCurrentPagePatients = () => {
    const startIndex = (currentPage - 1) * patientsPerPage;
    return filteredPatients.slice(startIndex, startIndex + patientsPerPage);
  };

  const totalPages = Math.ceil(filteredPatients.length / patientsPerPage);

  // Get patient status badge color
  const getStatusColor = (status) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Inactive':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'Discharged':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Critical':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get priority badge color
  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Normal':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Low':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Calculate patient age
  const calculateAge = (dateOfBirth) => {
    return differenceInYears(new Date(), parseISO(dateOfBirth));
  };

  // Format last visit date
  const formatLastVisit = (lastVisit) => {
    if (!lastVisit) return 'Never';
    
    const date = parseISO(lastVisit);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMM dd, yyyy');
  };

  // Render patient table
  const renderPatientTable = () => (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  checked={getCurrentPagePatients().length > 0 && getCurrentPagePatients().every(patient => 
                    selectedPatients.includes(patient.id)
                  )}
                  onChange={handleSelectAllPatients}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center space-x-1">
                  <span>Patient</span>
                  {sortField === 'name' && (
                    sortDirection === 'asc' ? 
                    <ArrowUp className="w-4 h-4" /> : 
                    <ArrowDown className="w-4 h-4" />
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                onClick={() => handleSort('patientId')}
              >
                <div className="flex items-center space-x-1">
                  <span>ID</span>
                  {sortField === 'patientId' && (
                    sortDirection === 'asc' ? 
                    <ArrowUp className="w-4 h-4" /> : 
                    <ArrowDown className="w-4 h-4" />
                  )}
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Contact
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center space-x-1">
                  <span>Status</span>
                  {sortField === 'status' && (
                    sortDirection === 'asc' ? 
                    <ArrowUp className="w-4 h-4" /> : 
                    <ArrowDown className="w-4 h-4" />
                  )}
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Department
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Last Visit
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {getCurrentPagePatients().map((patient) => (
              <tr 
                key={patient.id} 
                className={`hover:bg-gray-50 ${selectedPatients.includes(patient.id) ? 'bg-blue-50' : ''}`}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={selectedPatients.includes(patient.id)}
                    onChange={() => handleSelectPatient(patient.id)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900">
                          {patient.firstName} {patient.lastName}
                        </p>
                        {patient.isBookmarked && (
                          <BookmarkCheck className="w-4 h-4 text-yellow-500" />
                        )}
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <p className="text-sm text-gray-600">
                          {patient.gender}, {calculateAge(patient.dateOfBirth)} years
                        </p>
                        <span className="text-gray-300">•</span>
                        <p className="text-sm text-gray-600">{patient.bloodType}</p>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-medium text-blue-600">{patient.patientId}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    <div className="flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <span>{patient.email}</span>
                    </div>
                    <div className="flex items-center space-x-2 mt-1">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span>{patient.phone}</span>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col space-y-1">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(patient.status)}`}>
                      {patient.status}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getPriorityColor(patient.priority)}`}>
                      {patient.priority}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    <p className="font-medium">{patient.department}</p>
                    <p className="text-gray-600">{patient.condition}</p>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    <p>{formatLastVisit(patient.lastVisit)}</p>
                    {patient.nextAppointment && (
                      <p className="text-blue-600 text-xs">
                        Next: {format(parseISO(patient.nextAppointment), 'MMM dd')}
                      </p>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        setSelectedPatient(patient);
                        setShowPatientDetails(true);
                      }}
                      className="text-blue-600 hover:text-blue-900"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleBookmark(patient.id)}
                      className={`${patient.isBookmarked ? 'text-yellow-500' : 'text-gray-400'} hover:text-yellow-600`}
                      title="Bookmark"
                    >
                      {patient.isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => handleToggleNotifications(patient.id)}
                      className={`${patient.notifications ? 'text-blue-500' : 'text-gray-400'} hover:text-blue-600`}
                      title="Toggle Notifications"
                    >
                      {patient.notifications ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                    </button>
                    <div className="relative">
                      <button
                        className="text-gray-400 hover:text-gray-600"
                        title="More Actions"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Render patient grid view
  const renderPatientGrid = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {getCurrentPagePatients().map((patient) => (
        <div 
          key={patient.id}
          className={`bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow duration-200 ${
            selectedPatients.includes(patient.id) ? 'ring-2 ring-blue-500' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">
                  {patient.firstName} {patient.lastName}
                </p>
                <p className="text-sm text-gray-600">{patient.patientId}</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={selectedPatients.includes(patient.id)}
              onChange={() => handleSelectPatient(patient.id)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <User className="w-4 h-4" />
              <span>{patient.gender}, {calculateAge(patient.dateOfBirth)} years</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Phone className="w-4 h-4" />
              <span>{patient.phone}</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Stethoscope className="w-4 h-4" />
              <span>{patient.department}</span>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(patient.status)}`}>
              {patient.status}
            </span>
            <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getPriorityColor(patient.priority)}`}>
              {patient.priority}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">
              Last visit: {formatLastVisit(patient.lastVisit)}
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => {
                  setSelectedPatient(patient);
                  setShowPatientDetails(true);
                }}
                className="text-blue-600 hover:text-blue-900"
                title="View Details"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleToggleBookmark(patient.id)}
                className={`${patient.isBookmarked ? 'text-yellow-500' : 'text-gray-400'} hover:text-yellow-600`}
                title="Bookmark"
              >
                {patient.isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  // Render filters panel
          // Render filters panel
        const renderFilters = () => (
          showFilters && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Discharged">Discharged</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                  <select
                    value={filters.gender}
                    onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Genders</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Age Range</label>
                  <select
                    value={filters.ageRange}
                    onChange={(e) => setFilters(prev => ({ ...prev, ageRange: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Ages</option>
                    <option value="0-18">0-18 years</option>
                    <option value="19-35">19-35 years</option>
                    <option value="36-55">36-55 years</option>
                    <option value="56-100">56+ years</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
                  <select
                    value={filters.department}
                    onChange={(e) => setFilters(prev => ({ ...prev, department: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Departments</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Oncology">Oncology</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="Endocrinology">Endocrinology</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="Neurology">Neurology</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Blood Type</label>
                  <select
                    value={filters.bloodType}
                    onChange={(e) => setFilters(prev => ({ ...prev, bloodType: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Blood Types</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                  <select
                    value={filters.priority}
                    onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Priorities</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Normal">Normal</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end mt-4 space-x-2">
                <button
                  onClick={() => setFilters({
                    status: '',
                    gender: '',
                    ageRange: '',
                    department: '',
                    condition: '',
                    bloodType: '',
                    insurance: '',
                    admissionDate: '',
                    priority: ''
                  })}
                  className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
                >
                  Clear Filters
                </button>
                <button
                  onClick={() => setShowFilters(false)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          )
        );

        // Render patient details modal
        const renderPatientDetails = () => (
          showPatientDetails && selectedPatient && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Patient Details</h2>
                  <button
                    onClick={() => setShowPatientDetails(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="p-6">
                  {/* Patient Header */}
                  <div className="flex items-start space-x-6 mb-8">
                    <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-12 h-12 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-2">
                        <h3 className="text-2xl font-bold text-gray-900">
                          {selectedPatient.firstName} {selectedPatient.lastName}
                        </h3>
                        <span className={`px-3 py-1 text-sm font-medium rounded-full border ${getStatusColor(selectedPatient.status)}`}>
                          {selectedPatient.status}
                        </span>
                        <span className={`px-3 py-1 text-sm font-medium rounded-full border ${getPriorityColor(selectedPatient.priority)}`}>
                          {selectedPatient.priority}
                        </span>
                      </div>
                      <p className="text-lg text-blue-600 font-medium mb-2">ID: {selectedPatient.patientId}</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                        <div>
                          <p className="font-medium">Age</p>
                          <p>{calculateAge(selectedPatient.dateOfBirth)} years</p>
                        </div>
                        <div>
                          <p className="font-medium">Gender</p>
                          <p>{selectedPatient.gender}</p>
                        </div>
                        <div>
                          <p className="font-medium">Blood Type</p>
                          <p>{selectedPatient.bloodType}</p>
                        </div>
                        <div>
                          <p className="font-medium">Department</p>
                          <p>{selectedPatient.department}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Patient Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <CalendarIcon className="w-6 h-6 text-blue-600" />
                      </div>
                      <p className="text-2xl font-bold text-blue-900">{selectedPatient.appointmentsCount}</p>
                      <p className="text-sm text-blue-700">Appointments</p>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <FileText className="w-6 h-6 text-green-600" />
                      </div>
                      <p className="text-2xl font-bold text-green-900">{selectedPatient.documentsCount}</p>
                      <p className="text-sm text-green-700">Documents</p>
                    </div>
                    <div className="text-center p-4 bg-yellow-50 rounded-lg">
                      <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Star className="w-6 h-6 text-yellow-600" />
                      </div>
                      <p className="text-2xl font-bold text-yellow-900">{selectedPatient.satisfaction}</p>
                      <p className="text-sm text-yellow-700">Satisfaction</p>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Clock className="w-6 h-6 text-purple-600" />
                      </div>
                      <p className="text-2xl font-bold text-purple-900">
                        {formatLastVisit(selectedPatient.lastVisit)}
                      </p>
                      <p className="text-sm text-purple-700">Last Visit</p>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="border-b border-gray-200 mb-6">
                    <nav className="-mb-px flex space-x-8">
                      <button className="border-b-2 border-blue-500 py-2 px-1 text-sm font-medium text-blue-600">
                        Overview
                      </button>
                      <button className="border-b-2 border-transparent py-2 px-1 text-sm font-medium text-gray-500 hover:text-gray-700">
                        Medical History
                      </button>
                      <button className="border-b-2 border-transparent py-2 px-1 text-sm font-medium text-gray-500 hover:text-gray-700">
                        Appointments
                      </button>
                      <button className="border-b-2 border-transparent py-2 px-1 text-sm font-medium text-gray-500 hover:text-gray-700">
                        Documents
                      </button>
                    </nav>
                  </div>

                  {/* Patient Information Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Contact Information */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h4>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <Mail className="w-5 h-5 text-gray-400" />
                          <span className="text-gray-900">{selectedPatient.email}</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Phone className="w-5 h-5 text-gray-400" />
                          <span className="text-gray-900">{selectedPatient.phone}</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <MapPin className="w-5 h-5 text-gray-400" />
                          <span className="text-gray-900">
                            {selectedPatient.address}, {selectedPatient.city}, {selectedPatient.state} {selectedPatient.zipCode}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Emergency Contact */}
                    <div className="bg-red-50 p-6 rounded-lg">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4">Emergency Contact</h4>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <User className="w-5 h-5 text-red-500" />
                          <span className="text-gray-900">{selectedPatient.emergencyContact.name}</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Heart className="w-5 h-5 text-red-500" />
                          <span className="text-gray-900">{selectedPatient.emergencyContact.relationship}</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Phone className="w-5 h-5 text-red-500" />
                          <span className="text-gray-900">{selectedPatient.emergencyContact.phone}</span>
                        </div>
                      </div>
                    </div>

                    {/* Insurance Information */}
                    <div className="bg-blue-50 p-6 rounded-lg">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4">Insurance Information</h4>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-medium text-gray-700">Provider</p>
                          <p className="text-gray-900">{selectedPatient.insurance.provider}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Policy Number</p>
                          <p className="text-gray-900">{selectedPatient.insurance.policyNumber}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Group Number</p>
                          <p className="text-gray-900">{selectedPatient.insurance.groupNumber}</p>
                        </div>
                      </div>
                    </div>

                    {/* Vital Signs */}
                    <div className="bg-green-50 p-6 rounded-lg">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4">Latest Vital Signs</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-700">Blood Pressure</p>
                          <p className="text-lg font-semibold text-gray-900">{selectedPatient.vitals.bloodPressure}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Heart Rate</p>
                          <p className="text-lg font-semibold text-gray-900">{selectedPatient.vitals.heartRate} bpm</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Temperature</p>
                          <p className="text-lg font-semibold text-gray-900">{selectedPatient.vitals.temperature}°F</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Weight</p>
                          <p className="text-lg font-semibold text-gray-900">{selectedPatient.vitals.weight} lbs</p>
                        </div>
                      </div>
                    </div>

                    {/* Medical Information */}
                    <div className="lg:col-span-2">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-purple-50 p-6 rounded-lg">
                          <h4 className="text-lg font-semibold text-gray-900 mb-4">Medical History</h4>
                          <p className="text-gray-700">{selectedPatient.medicalHistory}</p>
                        </div>
                        <div className="bg-orange-50 p-6 rounded-lg">
                          <h4 className="text-lg font-semibold text-gray-900 mb-4">Allergies</h4>
                          <p className="text-gray-700">{selectedPatient.allergies}</p>
                        </div>
                        <div className="bg-indigo-50 p-6 rounded-lg">
                          <h4 className="text-lg font-semibold text-gray-900 mb-4">Current Medications</h4>
                          <p className="text-gray-700">{selectedPatient.currentMedications}</p>
                        </div>
                      </div>
                    </div>

                    {/* Notes */}
                    {selectedPatient.notes && (
                      <div className="lg:col-span-2 bg-yellow-50 p-6 rounded-lg">
                        <h4 className="text-lg font-semibold text-gray-900 mb-4">Notes</h4>
                        <p className="text-gray-700">{selectedPatient.notes}</p>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end space-x-4 mt-8 pt-6 border-t border-gray-200">
                    <button className="flex items-center px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200">
                      <PrinterIcon className="w-4 h-4 mr-2" />
                      Print
                    </button>
                    <button className="flex items-center px-4 py-2 text-blue-700 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors duration-200">
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Patient
                    </button>
                    <Link
                      to={`/hospital/appointments/book?patient=${selectedPatient.id}`}
                      className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                    >
                      <Calendar className="w-4 h-4 mr-2" />
                      Book Appointment
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )
        );

        // Render add patient modal
        const renderAddPatientModal = () => (
          showAddPatient && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Add New Patient</h2>
                  <button
                    onClick={() => setShowAddPatient(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <form onSubmit={handleAddPatient} className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Personal Information */}
                    <div className="md:col-span-2">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h3>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        First Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={patientForm.firstName}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, firstName: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={patientForm.lastName}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, lastName: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={patientForm.email}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={patientForm.phone}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, phone: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Date of Birth *
                      </label>
                      <input
                        type="date"
                        required
                        value={patientForm.dateOfBirth}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Gender *
                      </label>
                      <select
                        required
                        value={patientForm.gender}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, gender: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Blood Type
                      </label>
                      <select
                        value={patientForm.bloodType}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, bloodType: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select Blood Type</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                      </select>
                    </div>

                    {/* Address Information */}
                    <div className="md:col-span-2 mt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Address Information</h3>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Address
                      </label>
                      <input
                        type="text"
                        value={patientForm.address}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, address: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        City
                      </label>
                      <input
                        type="text"
                        value={patientForm.city}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, city: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        State
                      </label>
                      <input
                        type="text"
                        value={patientForm.state}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, state: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        ZIP Code
                      </label>
                      <input
                        type="text"
                        value={patientForm.zipCode}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, zipCode: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    {/* Emergency Contact */}
                    <div className="md:col-span-2 mt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Emergency Contact</h3>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Emergency Contact Name
                      </label>
                      <input
                        type="text"
                        value={patientForm.emergencyContact.name}
                        onChange={(e) => setPatientForm(prev => ({ 
                          ...prev, 
                          emergencyContact: { ...prev.emergencyContact, name: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Relationship
                      </label>
                      <input
                        type="text"
                        value={patientForm.emergencyContact.relationship}
                        onChange={(e) => setPatientForm(prev => ({ 
                          ...prev, 
                          emergencyContact: { ...prev.emergencyContact, relationship: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Emergency Contact Phone
                      </label>
                      <input
                        type="tel"
                        value={patientForm.emergencyContact.phone}
                        onChange={(e) => setPatientForm(prev => ({ 
                          ...prev, 
                          emergencyContact: { ...prev.emergencyContact, phone: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    {/* Insurance Information */}
                    <div className="md:col-span-2 mt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Insurance Information</h3>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Insurance Provider
                      </label>
                      <input
                        type="text"
                        value={patientForm.insurance.provider}
                        onChange={(e) => setPatientForm(prev => ({ 
                          ...prev, 
                          insurance: { ...prev.insurance, provider: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Policy Number
                      </label>
                      <input
                        type="text"
                        value={patientForm.insurance.policyNumber}
                        onChange={(e) => setPatientForm(prev => ({ 
                          ...prev, 
                          insurance: { ...prev.insurance, policyNumber: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Group Number
                      </label>
                      <input
                        type="text"
                        value={patientForm.insurance.groupNumber}
                        onChange={(e) => setPatientForm(prev => ({ 
                          ...prev, 
                          insurance: { ...prev.insurance, groupNumber: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    {/* Medical Information */}
                    <div className="md:col-span-2 mt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Medical Information</h3>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Medical History
                      </label>
                      <textarea
                        rows={3}
                        value={patientForm.medicalHistory}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, medicalHistory: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Previous medical conditions, surgeries, etc."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Allergies
                      </label>
                      <textarea
                        rows={3}
                        value={patientForm.allergies}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, allergies: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Known allergies to medications, foods, etc."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Current Medications
                      </label>
                      <textarea
                        rows={3}
                        value={patientForm.currentMedications}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, currentMedications: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Current medications and dosages"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Notes
                      </label>
                      <textarea
                        rows={3}
                        value={patientForm.notes}
                        onChange={(e) => setPatientForm(prev => ({ ...prev, notes: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Additional notes about the patient"
                      />
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="flex items-center justify-end space-x-4 mt-8 pt-6 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => setShowAddPatient(false)}
                      className="px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Add Patient
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )
        );

                // Render pagination
        const renderPagination = () => (
          filteredPatients.length > patientsPerPage && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Showing{' '}
                    <span className="font-medium">
                      {(currentPage - 1) * patientsPerPage + 1}
                    </span>{' '}
                    to{' '}
                    <span className="font-medium">
                      {Math.min(currentPage * patientsPerPage, filteredPatients.length)}
                    </span>{' '}
                    of{' '}
                    <span className="font-medium">{filteredPatients.length}</span> results
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="sr-only">Previous</span>
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    
                    {/* Page numbers */}
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                      if (
                        page === 1 ||
                        page === totalPages ||
                        (page >= currentPage - 2 && page <= currentPage + 2)
                      ) {
                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                              page === currentPage
                                ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      } else if (
                        page === currentPage - 3 ||
                        page === currentPage + 3
                      ) {
                        return (
                          <span
                            key={page}
                            className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700"
                          >
                            ...
                          </span>
                        );
                      }
                      return null;
                    })}
                    
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="sr-only">Next</span>
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )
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
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Patient Records</h1>
                <p className="text-gray-600">
                  Manage and view patient information, medical records, and history
                </p>
              </div>
              <div className="mt-4 sm:mt-0 flex items-center space-x-3">
                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className={`flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200 ${
                    refreshing ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  onClick={exportToCSV}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </button>
                <button
                  onClick={() => setShowAddPatient(true)}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Patient
                </button>
              </div>
            </div>

            {/* Search and Filters */}
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0 sm:space-x-4">
                {/* Search Bar */}
                <div className="flex-1 max-w-lg">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Search patients by name, email, ID, or condition..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* View Controls */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`flex items-center px-4 py-2 rounded-lg border transition-colors duration-200 ${
                      showFilters
                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Filter className="w-4 h-4 mr-2" />
                    Filters
                  </button>

                  <div className="flex border border-gray-300 rounded-lg">
                    <button
                      onClick={() => setViewMode('table')}
                      className={`px-3 py-2 ${
                        viewMode === 'table'
                          ? 'bg-blue-50 text-blue-600'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Table className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`px-3 py-2 border-l border-gray-300 ${
                        viewMode === 'grid'
                          ? 'bg-blue-50 text-blue-600'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters Panel */}
            {renderFilters()}

            {/* Results Summary */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <p className="text-sm text-gray-600">
                  Showing {filteredPatients.length} of {patients.length} patients
                </p>
                {searchTerm && (
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500">Search:</span>
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded">
                      {searchTerm}
                    </span>
                    <button
                      onClick={() => setSearchTerm('')}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Bulk Actions */}
              {selectedPatients.length > 0 && (
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600">
                    {selectedPatients.length} selected
                  </span>
                  <button
                    onClick={() => {
                      // Bulk export selected patients
                      console.log('Export selected:', selectedPatients);
                    }}
                    className="flex items-center px-3 py-1 text-blue-600 bg-blue-50 rounded hover:bg-blue-100 transition-colors duration-200"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Export
                  </button>
                  <button
                    onClick={handleDeletePatients}
                    className="flex items-center px-3 py-1 text-red-600 bg-red-50 rounded hover:bg-red-100 transition-colors duration-200"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete
                  </button>
                </div>
              )}
            </div>

            {/* Patient List */}
            {filteredPatients.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No patients found</h3>
                <p className="text-gray-600 mb-6">
                  {searchTerm || Object.values(filters).some(f => f)
                    ? 'Try adjusting your search criteria or filters'
                    : 'Get started by adding your first patient'}
                </p>
                {!searchTerm && !Object.values(filters).some(f => f) && (
                  <button
                    onClick={() => setShowAddPatient(true)}
                    className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 mx-auto"
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Add First Patient
                  </button>
                )}
              </div>
            ) : (
              <>
                {viewMode === 'table' ? renderPatientTable() : renderPatientGrid()}
                {renderPagination()}
              </>
            )}

            {/* Quick Stats */}
            {filteredPatients.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <UserCheck className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-2xl font-bold text-gray-900">
                        {filteredPatients.filter(p => p.status === 'Active').length}
                      </p>
                      <p className="text-sm text-gray-600">Active Patients</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-2xl font-bold text-gray-900">
                        {filteredPatients.filter(p => p.priority === 'High').length}
                      </p>
                      <p className="text-sm text-gray-600">High Priority</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-2xl font-bold text-gray-900">
                        {filteredPatients.filter(p => 
                          p.nextAppointment && isSameDay(parseISO(p.nextAppointment), new Date())
                        ).length}
                      </p>
                      <p className="text-sm text-gray-600">Today's Appointments</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <Star className="w-5 h-5 text-yellow-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-2xl font-bold text-gray-900">
                        {(filteredPatients.reduce((sum, p) => sum + p.satisfaction, 0) / filteredPatients.length).toFixed(1)}
                      </p>
                      <p className="text-sm text-gray-600">Avg Satisfaction</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Modals */}
            {renderPatientDetails()}
            {renderAddPatientModal()}
          </div>
        );
      };

      export default PatientRecords;

