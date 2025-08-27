// frontend/src/components/user/AppointmentBooking.js

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  Star,
  Filter,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  User,
  Stethoscope,
  Building2,
  Car,
  Navigation,
  CreditCard,
  DollarSign,
  Check,
  X,
  AlertTriangle,
  Info,
  HelpCircle,
  Loader,
  CheckCircle,
  XCircle,
  Heart,
  Brain,
  Eye,
  Bone,
  Baby,
  Pill,
  Activity,
  Shield,
  Award,
  BookOpen,
  Video,
  MessageSquare,
  FileText,
  Image,
  Download,
  Share2,
  Edit,
  Trash2,
  Plus,
  Minus,
  MoreVertical,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Bell,
  BellOff,
  RefreshCw,
  Globe,
  Smartphone,
  Monitor,
  Wifi,
  WifiOff
} from 'lucide-react';
import { 
  format, 
  addDays, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameDay, 
  isToday, 
  isTomorrow,
  parseISO, 
  addMinutes,
  differenceInMinutes,
  isAfter,
  isBefore,
  startOfDay,
  endOfDay
} from 'date-fns';

const AppointmentBooking = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // URL parameters
  const searchParams = new URLSearchParams(location.search);
  const initialSpecialty = searchParams.get('specialty') || '';
  const initialLocation = searchParams.get('location') || '';
  const initialDate = searchParams.get('date') || '';

  // State management
  const [step, setStep] = useState(1); // 1: search, 2: doctor selection, 3: time selection, 4: details, 5: confirmation
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);

  // Search and filter states
  const [searchFilters, setSearchFilters] = useState({
    specialty: initialSpecialty,
    location: initialLocation,
    date: initialDate || format(addDays(new Date(), 1), 'yyyy-MM-dd'),
    timePreference: '',
    consultationType: 'in-person', // in-person, video, phone
    insurance: '',
    language: '',
    gender: '',
    rating: '',
    distance: '25',
    sortBy: 'availability'
  });

  // Appointment details
  const [appointmentDetails, setAppointmentDetails] = useState({
    reasonForVisit: '',
    symptoms: [],
    urgency: 'routine',
    notes: '',
    preferredTime: '',
    insurance: {
      provider: user?.insurance?.provider || '',
      policyNumber: user?.insurance?.policyNumber || '',
      groupNumber: user?.insurance?.groupNumber || ''
    },
    contactInfo: {
      phone: user?.phone || '',
      email: user?.email || '',
      emergencyContact: {
        name: '',
        relationship: '',
        phone: ''
      }
    }
  });

  // UI states
  const [showFilters, setShowFilters] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date(searchFilters.date));
  const [calendarView, setCalendarView] = useState('week');
  const [showDoctorDetails, setShowDoctorDetails] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);

  // Specialties data
  const specialties = [
    { id: 'cardiology', name: 'Cardiology', icon: Heart, color: 'text-red-600' },
    { id: 'dermatology', name: 'Dermatology', icon: User, color: 'text-pink-600' },
    { id: 'neurology', name: 'Neurology', icon: Brain, color: 'text-purple-600' },
    { id: 'orthopedics', name: 'Orthopedics', icon: Bone, color: 'text-blue-600' },
    { id: 'pediatrics', name: 'Pediatrics', icon: Baby, color: 'text-green-600' },
    { id: 'ophthalmology', name: 'Ophthalmology', icon: Eye, color: 'text-yellow-600' },
    { id: 'psychiatry', name: 'Psychiatry', icon: Brain, color: 'text-indigo-600' },
    { id: 'general', name: 'General Medicine', icon: Stethoscope, color: 'text-gray-600' }
  ];

  // Initialize component
  useEffect(() => {
    loadInitialData();
    loadUserPreferences();
  }, []);

  // Search when filters change
  useEffect(() => {
    if (searchFilters.specialty && searchFilters.location) {
      searchDoctors();
    }
  }, [searchFilters]);

  // Load available slots when doctor is selected
  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      loadAvailableSlots();
    }
  }, [selectedDoctor, selectedDate]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      // Load recent searches from localStorage
      const recent = JSON.parse(localStorage.getItem('recentSearches') || '[]');
      setRecentSearches(recent);

      // Load favorites
      const userFavorites = JSON.parse(localStorage.getItem('favoriteDoctors') || '[]');
      setFavorites(userFavorites);

      // If initial parameters, trigger search
      if (initialSpecialty && initialLocation) {
        await searchDoctors();
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserPreferences = () => {
    // Load user preferences from localStorage or API
    const preferences = JSON.parse(localStorage.getItem('appointmentPreferences') || '{}');
    if (preferences.insurance) {
      setAppointmentDetails(prev => ({
        ...prev,
        insurance: { ...prev.insurance, ...preferences.insurance }
      }));
    }
  };

  const searchDoctors = async () => {
    setLoading(true);
    try {
      // Save search to recent searches
      const newSearch = {
        specialty: searchFilters.specialty,
        location: searchFilters.location,
        date: searchFilters.date,
        timestamp: new Date().toISOString()
      };
      
      const updated = [newSearch, ...recentSearches.slice(0, 4)];
      setRecentSearches(updated);
      localStorage.setItem('recentSearches', JSON.stringify(updated));

      // Mock API call - replace with actual API
      const mockDoctors = [
        {
          id: 1,
          name: 'Dr. Sarah Johnson',
          specialty: 'Cardiology',
          subSpecialty: 'Interventional Cardiology',
          hospital: 'Massachusetts General Hospital',
          address: '55 Fruit St, Boston, MA 02114',
          phone: '+1-617-726-2000',
          email: 'sarah.johnson@mgh.harvard.edu',
          rating: 4.9,
          reviewCount: 127,
          experience: 15,
          education: 'Harvard Medical School',
          certifications: ['Board Certified - Cardiology', 'Fellow - American College of Cardiology'],
          languages: ['English', 'Spanish'],
          insuranceAccepted: ['Blue Cross Blue Shield', 'Aetna', 'United Healthcare', 'Medicare'],
          consultationFee: 350,
          image: null,
          availability: {
            nextAvailable: addDays(new Date(), 2).toISOString(),
            slots: 15
          },
          consultationTypes: ['in-person', 'video'],
          distance: 2.3,
          waitTime: '3-5 days',
          isOnline: true,
          responseTime: '< 2 hours',
          patientReviews: [
            { rating: 5, comment: 'Excellent doctor, very thorough and caring.', date: '2024-01-15' },
            { rating: 5, comment: 'Best cardiologist I\'ve seen. Highly recommend.', date: '2024-01-10' }
          ],
          specialOffers: ['New patient discount: 10% off first visit'],
          awards: ['Top Doctor 2023', 'Patient Choice Award']
        },
        {
          id: 2,
          name: 'Dr. Michael Chen',
          specialty: 'Dermatology',
          subSpecialty: 'Mohs Surgery',
          hospital: 'Brigham and Women\'s Hospital',
          address: '75 Francis St, Boston, MA 02115',
          phone: '+1-617-732-5500',
          email: 'michael.chen@bwh.harvard.edu',
          rating: 4.8,
          reviewCount: 93,
          experience: 12,
          education: 'Johns Hopkins University',
          certifications: ['Board Certified - Dermatology', 'Mohs Surgery Fellowship'],
          languages: ['English', 'Mandarin'],
          insuranceAccepted: ['Blue Cross Blue Shield', 'Harvard Pilgrim', 'Tufts Health Plan'],
          consultationFee: 275,
          image: null,
          availability: {
            nextAvailable: addDays(new Date(), 1).toISOString(),
            slots: 8
          },
          consultationTypes: ['in-person', 'video'],
          distance: 1.8,
          waitTime: '1-3 days',
          isOnline: false,
          responseTime: '< 4 hours',
          patientReviews: [
            { rating: 5, comment: 'Very skilled surgeon, great bedside manner.', date: '2024-01-12' },
            { rating: 4, comment: 'Professional and knowledgeable.', date: '2024-01-08' }
          ],
          specialOffers: [],
          awards: ['Excellence in Patient Care']
        },
        {
          id: 3,
          name: 'Dr. Emily Rodriguez',
          specialty: 'Pediatrics',
          subSpecialty: 'General Pediatrics',
          hospital: 'Boston Children\'s Hospital',
          address: '300 Longwood Ave, Boston, MA 02115',
          phone: '+1-617-355-6000',
          email: 'emily.rodriguez@childrens.harvard.edu',
          rating: 4.9,
          reviewCount: 156,
          experience: 10,
          education: 'Boston University School of Medicine',
          certifications: ['Board Certified - Pediatrics', 'PALS Certified'],
          languages: ['English', 'Spanish', 'Portuguese'],
          insuranceAccepted: ['Most major insurance plans accepted'],
          consultationFee: 200,
          image: null,
          availability: {
            nextAvailable: new Date().toISOString(),
            slots: 12
          },
          consultationTypes: ['in-person', 'video', 'phone'],
          distance: 3.1,
          waitTime: 'Same day',
          isOnline: true,
          responseTime: '< 1 hour',
          patientReviews: [
            { rating: 5, comment: 'Amazing with children, very patient and kind.', date: '2024-01-14' },
            { rating: 5, comment: 'Best pediatrician in Boston!', date: '2024-01-11' }
          ],
          specialOffers: ['Extended hours available', 'Same-day sick visits'],
          awards: ['Pediatric Excellence Award', 'Community Service Award']
        },
        {
          id: 4,
          name: 'Dr. James Wilson',
          specialty: 'Orthopedics',
          subSpecialty: 'Sports Medicine',
          hospital: 'New England Baptist Hospital',
          address: '125 Parker Hill Ave, Boston, MA 02120',
          phone: '+1-617-754-5800',
          email: 'james.wilson@nebh.org',
          rating: 4.7,
          reviewCount: 84,
          experience: 18,
          education: 'Tufts University School of Medicine',
          certifications: ['Board Certified - Orthopedic Surgery', 'Sports Medicine Fellowship'],
          languages: ['English'],
          insuranceAccepted: ['Blue Cross Blue Shield', 'United Healthcare', 'Cigna'],
          consultationFee: 400,
          image: null,
          availability: {
            nextAvailable: addDays(new Date(), 5).toISOString(),
            slots: 6
          },
          consultationTypes: ['in-person'],
          distance: 4.2,
          waitTime: '5-7 days',
          isOnline: false,
          responseTime: '< 6 hours',
          patientReviews: [
            { rating: 5, comment: 'Excellent surgeon, helped me get back to sports.', date: '2024-01-09' },
            { rating: 4, comment: 'Very knowledgeable about sports injuries.', date: '2024-01-05' }
          ],
          specialOffers: ['Sports injury consultation package'],
          awards: ['Top Orthopedic Surgeon 2023']
        },
        {
          id: 5,
          name: 'Dr. Lisa Thompson',
          specialty: 'Neurology',
          subSpecialty: 'Headache Medicine',
          hospital: 'Massachusetts General Hospital',
          address: '55 Fruit St, Boston, MA 02114',
          phone: '+1-617-726-8581',
          email: 'lisa.thompson@mgh.harvard.edu',
          rating: 4.8,
          reviewCount: 71,
          experience: 13,
          education: 'Yale School of Medicine',
          certifications: ['Board Certified - Neurology', 'Headache Medicine Subspecialty'],
          languages: ['English', 'French'],
          insuranceAccepted: ['Most major insurance plans'],
          consultationFee: 325,
          image: null,
          availability: {
            nextAvailable: addDays(new Date(), 7).toISOString(),
            slots: 4
          },
          consultationTypes: ['in-person', 'video'],
          distance: 2.3,
          waitTime: '1-2 weeks',
          isOnline: true,
          responseTime: '< 3 hours',
          patientReviews: [
            { rating: 5, comment: 'Finally found relief from my migraines!', date: '2024-01-07' },
            { rating: 5, comment: 'Very thorough and compassionate.', date: '2024-01-03' }
          ],
          specialOffers: ['Comprehensive headache evaluation package'],
          awards: ['Headache Medicine Excellence Award']
        }
      ];

      // Filter doctors based on search criteria
      let filtered = mockDoctors;

      if (searchFilters.specialty && searchFilters.specialty !== 'all') {
        filtered = filtered.filter(doctor => 
          doctor.specialty.toLowerCase().includes(searchFilters.specialty.toLowerCase())
        );
      }

      if (searchFilters.consultationType) {
        filtered = filtered.filter(doctor => 
          doctor.consultationTypes.includes(searchFilters.consultationType)
        );
      }

      if (searchFilters.insurance) {
        filtered = filtered.filter(doctor => 
          doctor.insuranceAccepted.some(insurance => 
            insurance.toLowerCase().includes(searchFilters.insurance.toLowerCase())
          )
        );
      }

      if (searchFilters.language) {
        filtered = filtered.filter(doctor => 
          doctor.languages.includes(searchFilters.language)
        );
      }

      if (searchFilters.gender) {
        // This would be implemented based on actual doctor gender data
        filtered = filtered.filter(doctor => true); // Placeholder
      }

      if (searchFilters.rating) {
        const minRating = parseFloat(searchFilters.rating);
        filtered = filtered.filter(doctor => doctor.rating >= minRating);
      }

      if (searchFilters.distance) {
        const maxDistance = parseFloat(searchFilters.distance);
        filtered = filtered.filter(doctor => doctor.distance <= maxDistance);
      }

      // Sort doctors
      switch (searchFilters.sortBy) {
        case 'rating':
          filtered.sort((a, b) => b.rating - a.rating);
          break;
        case 'distance':
          filtered.sort((a, b) => a.distance - b.distance);
          break;
        case 'price':
          filtered.sort((a, b) => a.consultationFee - b.consultationFee);
          break;
        case 'availability':
        default:
          filtered.sort((a, b) => new Date(a.availability.nextAvailable) - new Date(b.availability.nextAvailable));
          break;
      }

      setDoctors(mockDoctors);
      setFilteredDoctors(filtered);

      // Move to step 2 if we have results
      if (filtered.length > 0 && step === 1) {
        setStep(2);
      }

    } catch (error) {
      console.error('Error searching doctors:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableSlots = async () => {
    if (!selectedDoctor) return;

    setLoading(true);
    try {
      // Mock available slots generation
      const slots = [];
      const startDate = startOfDay(selectedDate);
      const workingHours = [
        { start: 9, end: 12 }, // Morning slots
        { start: 14, end: 17 }  // Afternoon slots
      ];

      workingHours.forEach(period => {
        for (let hour = period.start; hour < period.end; hour++) {
          for (let minute = 0; minute < 60; minute += 30) {
            const slotTime = addMinutes(startDate, hour * 60 + minute);
            
            // Skip past time slots
            if (isBefore(slotTime, new Date())) continue;

            // Random availability (simulate real booking system)
            const isAvailable = Math.random() > 0.3;
            
            if (isAvailable) {
              slots.push({
                id: `${hour}-${minute}`,
                time: slotTime,
                available: true,
                type: selectedDoctor.consultationTypes.includes(searchFilters.consultationType) 
                  ? searchFilters.consultationType 
                  : selectedDoctor.consultationTypes[0]
              });
            }
          }
        }
      });

      setAvailableSlots(slots);
    } catch (error) {
      console.error('Error loading available slots:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = async () => {
    if (!selectedDoctor || !selectedSlot) return;

    setBookingLoading(true);
    try {
      // Mock booking API call
      const bookingData = {
        doctorId: selectedDoctor.id,
        slot: selectedSlot,
        patientId: user.id,
        appointmentDetails,
        bookingTime: new Date().toISOString()
      };

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      console.log('Booking appointment:', bookingData);
      
      // Save appointment preferences
      localStorage.setItem('appointmentPreferences', JSON.stringify({
        insurance: appointmentDetails.insurance,
        emergencyContact: appointmentDetails.contactInfo.emergencyContact
      }));

      // Move to confirmation step
      setStep(5);
      
    } catch (error) {
      console.error('Error booking appointment:', error);
      alert('Error booking appointment. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  const toggleFavorite = (doctorId) => {
    const updated = favorites.includes(doctorId)
      ? favorites.filter(id => id !== doctorId)
      : [...favorites, doctorId];
    
    setFavorites(updated);
    localStorage.setItem('favoriteDoctors', JSON.stringify(updated));
  };

  const getSpecialtyIcon = (specialty) => {
    const specialtyData = specialties.find(s => 
      s.name.toLowerCase().includes(specialty.toLowerCase())
    );
    return specialtyData ? specialtyData.icon : Stethoscope;
  };

  const getSpecialtyColor = (specialty) => {
    const specialtyData = specialties.find(s => 
      s.name.toLowerCase().includes(specialty.toLowerCase())
    );
    return specialtyData ? specialtyData.color : 'text-gray-600';
  };

  const formatSlotTime = (time) => {
    return format(time, 'h:mm a');
  };

  const formatDate = (date) => {
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    return format(date, 'MMM dd, yyyy');
  };

  const getWaitTimeColor = (waitTime) => {
    if (waitTime.includes('Same day') || waitTime.includes('1-3')) return 'text-green-600';
    if (waitTime.includes('3-5') || waitTime.includes('5-7')) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Render search step
  const renderSearchStep = () => (
    <div className="max-w-4xl mx-auto p-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Find Your Perfect Doctor</h1>
        <p className="text-lg text-gray-600">Search for healthcare providers near you</p>
      </div>

      {/* Quick Specialties */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Popular Specialties</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {specialties.map((specialty) => {
            const Icon = specialty.icon;
            return (
              <button
                key={specialty.id}
                onClick={() => setSearchFilters(prev => ({ ...prev, specialty: specialty.id }))}
                className={`p-4 border rounded-lg hover:shadow-md transition-all duration-200 text-center ${
                  searchFilters.specialty === specialty.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Icon className={`w-8 h-8 mx-auto mb-2 ${specialty.color}`} />
                <p className="font-medium text-gray-900 text-sm">{specialty.name}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Form */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Specialty *
            </label>
            <select
              value={searchFilters.specialty}
              onChange={(e) => setSearchFilters(prev => ({ ...prev, specialty: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Select specialty</option>
              {specialties.map(specialty => (
                <option key={specialty.id} value={specialty.id}>{specialty.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location *
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                value={searchFilters.location}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, location: e.target.value }))}
                placeholder="City, State or ZIP"
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Preferred Date
            </label>
            <input
              type="date"
              value={searchFilters.date}
              onChange={(e) => setSearchFilters(prev => ({ ...prev, date: e.target.value }))}
              min={format(new Date(), 'yyyy-MM-dd')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Advanced Filters Toggle */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium"
          >
            <Filter className="w-4 h-4 mr-2" />
            Advanced Filters
            {showFilters ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
          </button>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Consultation Type
              </label>
              <select
                value={searchFilters.consultationType}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, consultationType: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="in-person">In-Person</option>
                <option value="video">Video Call</option>
                <option value="phone">Phone Call</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Insurance Provider
              </label>
              <input
                type="text"
                value={searchFilters.insurance}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, insurance: e.target.value }))}
                placeholder="e.g. Blue Cross Blue Shield"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Language
              </label>
              <select
                value={searchFilters.language}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, language: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Any Language</option>
                <option value="English">English</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="Mandarin">Mandarin</option>
                <option value="Portuguese">Portuguese</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Doctor Gender
              </label>
              <select
                value={searchFilters.gender}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, gender: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">No Preference</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Minimum Rating
              </label>
              <select
                value={searchFilters.rating}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, rating: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Any Rating</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="4.0">4.0+ Stars</option>
                <option value="3.5">3.5+ Stars</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Distance (miles)
              </label>
              <select
                value={searchFilters.distance}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, distance: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="5">Within 5 miles</option>
                <option value="10">Within 10 miles</option>
                <option value="25">Within 25 miles</option>
                <option value="50">Within 50 miles</option>
              </select>
            </div>
          </div>
        )}

        {/* Search Button */}
        <button
          onClick={searchDoctors}
          disabled={!searchFilters.specialty || !searchFilters.location || loading}
          className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 font-medium"
        >
          {loading ? (
            <div className="flex items-center justify-center">
              <Loader className="w-5 h-5 animate-spin mr-2" />
              Searching...
            </div>
          ) : (
            'Search Doctors'
          )}
        </button>
      </div>

      {/* Recent Searches */}
      {recentSearches.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Searches</h3>
          <div className="space-y-3">
            {recentSearches.map((search, index) => (
              <button
                key={index}
                onClick={() => {
                  setSearchFilters(prev => ({
                    ...prev,
                    specialty: search.specialty,
                    location: search.location,
                    date: search.date
                  }));
                  searchDoctors();
                }}
                className="w-full text-left p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 capitalize">
                      {search.specialty} in {search.location}
                    </p>
                    <p className="text-sm text-gray-600">
                      {format(parseISO(search.date), 'MMM dd, yyyy')}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Render doctor selection step
  const renderDoctorSelection = () => (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <button
            onClick={() => setStep(1)}
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium mb-2"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Search
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            Available Doctors
          </h1>
          <p className="text-gray-600">
            {filteredDoctors.length} doctors found for {searchFilters.specialty} in {searchFilters.location}
          </p>
        </div>

        <div className="flex items-center space-x-4">
          <select
            value={searchFilters.sortBy}
            onChange={(e) => setSearchFilters(prev => ({ ...prev, sortBy: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="availability">Sort by Availability</option>
            <option value="rating">Sort by Rating</option>
            <option value="distance">Sort by Distance</option>
            <option value="price">Sort by Price</option>
          </select>
          
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Consultation Type</label>
              <select
                value={searchFilters.consultationType}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, consultationType: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="in-person">In-Person</option>
                <option value="video">Video Call</option>
                <option value="phone">Phone Call</option>
              </select>
            </div>
            {/* Add more filters as needed */}
          </div>
        </div>
      )}

      {/* Doctors List */}
      <div className="space-y-6">
        {loading ? (
          <div className="text-center py-12">
            <Loader className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">Loading doctors...</p>
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="text-center py-12">
            <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No doctors found</h3>
            <p className="text-gray-600 mb-6">Try adjusting your search criteria or filters</p>
            <button
              onClick={() => setStep(1)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              Modify Search
            </button>
          </div>
        ) : (
          filteredDoctors.map((doctor) => {
            const SpecialtyIcon = getSpecialtyIcon(doctor.specialty);
            const isFavorite = favorites.includes(doctor.id);
            
            return (
              <div
                key={doctor.id}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow duration-200"
              >
                <div className="flex items-start space-x-6">
                                    {/* Doctor Image */}
                  <div className="flex-shrink-0">
                    <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-12 h-12 text-blue-600" />
                    </div>
                  </div>

                  {/* Doctor Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-xl font-semibold text-gray-900">{doctor.name}</h3>
                          <button
                            onClick={() => toggleFavorite(doctor.id)}
                            className={`p-1 rounded-full transition-colors duration-200 ${
                              isFavorite
                                ? 'text-red-500 hover:text-red-600'
                                : 'text-gray-400 hover:text-gray-600'
                            }`}
                          >
                            {isFavorite ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                          </button>
                          {doctor.isOnline && (
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-sm text-green-600 font-medium">Online</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-4 mb-3">
                          <div className="flex items-center space-x-2">
                            <SpecialtyIcon className={`w-4 h-4 ${getSpecialtyColor(doctor.specialty)}`} />
                            <span className="font-medium text-gray-900">{doctor.specialty}</span>
                            {doctor.subSpecialty && (
                              <>
                                <span className="text-gray-400">•</span>
                                <span className="text-gray-600">{doctor.subSpecialty}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 mb-2">
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < Math.floor(doctor.rating)
                                    ? 'text-yellow-400 fill-current'
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                            <span className="ml-2 text-sm font-medium text-gray-900">
                              {doctor.rating}
                            </span>
                            <span className="text-sm text-gray-600 ml-1">
                              ({doctor.reviewCount} reviews)
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <div className="flex items-center space-x-1">
                            <Building2 className="w-4 h-4" />
                            <span>{doctor.hospital}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-4 h-4" />
                            <span>{doctor.distance} miles away</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Award className="w-4 h-4" />
                            <span>{doctor.experience} years experience</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-2xl font-bold text-gray-900 mb-1">
                          ${doctor.consultationFee}
                        </div>
                        <div className="text-sm text-gray-600 mb-3">Consultation Fee</div>
                        <div className={`text-sm font-medium mb-2 ${getWaitTimeColor(doctor.waitTime)}`}>
                          Next: {doctor.waitTime}
                        </div>
                        <div className="text-sm text-gray-600">
                          {doctor.availability.slots} slots available
                        </div>
                      </div>
                    </div>

                    {/* Doctor Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Languages</h4>
                        <div className="flex flex-wrap gap-1">
                          {doctor.languages.map((language, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full"
                            >
                              {language}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Consultation Types</h4>
                        <div className="flex flex-wrap gap-1">
                          {doctor.consultationTypes.map((type, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full flex items-center space-x-1"
                            >
                              {type === 'video' && <Video className="w-3 h-3" />}
                              {type === 'phone' && <Phone className="w-3 h-3" />}
                              {type === 'in-person' && <User className="w-3 h-3" />}
                              <span className="capitalize">{type.replace('-', ' ')}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Response Time</h4>
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">{doctor.responseTime}</span>
                        </div>
                      </div>
                    </div>

                    {/* Special Offers */}
                    {doctor.specialOffers.length > 0 && (
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Special Offers</h4>
                        <div className="flex flex-wrap gap-2">
                          {doctor.specialOffers.map((offer, index) => (
                            <span
                              key={index}
                              className="px-3 py-1 text-sm bg-orange-100 text-orange-800 rounded-full"
                            >
                              {offer}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Awards */}
                    {doctor.awards.length > 0 && (
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Awards & Recognition</h4>
                        <div className="flex flex-wrap gap-2">
                          {doctor.awards.map((award, index) => (
                            <span
                              key={index}
                              className="px-3 py-1 text-sm bg-purple-100 text-purple-800 rounded-full flex items-center space-x-1"
                            >
                              <Award className="w-3 h-3" />
                              <span>{award}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recent Reviews */}
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Recent Patient Reviews</h4>
                      <div className="space-y-2">
                        {doctor.patientReviews.slice(0, 2).map((review, index) => (
                          <div key={index} className="p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-2 mb-1">
                              <div className="flex">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-3 h-3 ${
                                      i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-xs text-gray-500">
                                {format(parseISO(review.date), 'MMM dd, yyyy')}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 italic">"{review.comment}"</p>
                          </div>
                        ))}
                        {doctor.patientReviews.length > 2 && (
                          <button
                            onClick={() => setShowDoctorDetails(doctor.id)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                          >
                            View all {doctor.patientReviews.length} reviews
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={() => {
                          setSelectedDoctor(doctor);
                          setStep(3);
                        }}
                        className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
                      >
                        Book Appointment
                      </button>
                      
                      <button
                        onClick={() => setShowDoctorDetails(doctor.id)}
                        className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                      >
                        View Profile
                      </button>
                      
                      <button
                        className="px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                        title="Contact Doctor"
                      >
                        <MessageSquare className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  // Render time selection step
  const renderTimeSelection = () => (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <button
            onClick={() => setStep(2)}
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium mb-2"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Doctors
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Select Appointment Time</h1>
          <p className="text-gray-600">Choose your preferred appointment slot</p>
        </div>
      </div>

      {/* Selected Doctor Summary */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{selectedDoctor?.name}</h3>
            <p className="text-gray-600">{selectedDoctor?.specialty} • {selectedDoctor?.hospital}</p>
            <div className="flex items-center space-x-4 mt-2">
              <div className="flex items-center">
                <Star className="w-4 h-4 text-yellow-400 fill-current mr-1" />
                <span className="text-sm font-medium">{selectedDoctor?.rating}</span>
              </div>
              <div className="text-sm text-gray-600">
                ${selectedDoctor?.consultationFee} consultation fee
              </div>
              <div className="text-sm text-gray-600">
                {searchFilters.consultationType} consultation
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar and Time Slots */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Date</h3>
            
            {/* Mini Calendar */}
            <div className="space-y-2">
              {Array.from({ length: 14 }, (_, i) => {
                const date = addDays(new Date(), i);
                const isSelected = isSameDay(date, selectedDate);
                const isPast = date < startOfDay(new Date());
                
                return (
                  <button
                    key={i}
                    onClick={() => setSelectedDate(date)}
                    disabled={isPast}
                    className={`w-full p-3 text-left rounded-lg border transition-colors duration-200 ${
                      isSelected
                        ? 'bg-blue-50 border-blue-500 text-blue-700'
                        : isPast
                        ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">
                          {formatDate(date)}
                        </p>
                        <p className="text-sm text-gray-600">
                          {format(date, 'EEEE')}
                        </p>
                      </div>
                      {isSelected && (
                        <CheckCircle className="w-5 h-5 text-blue-600" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Available Time Slots */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Available Times - {formatDate(selectedDate)}
              </h3>
              {loading && (
                <Loader className="w-5 h-5 animate-spin text-blue-600" />
              )}
            </div>

            {loading ? (
              <div className="text-center py-8">
                <Loader className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                <p className="text-gray-600">Loading available slots...</p>
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">No slots available</h4>
                <p className="text-gray-600 mb-4">Please try selecting a different date</p>
              </div>
            ) : (
              <div>
                {/* Morning Slots */}
                <div className="mb-6">
                  <h4 className="text-md font-medium text-gray-700 mb-3 flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    Morning
                  </h4>
                  <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                    {availableSlots
                      .filter(slot => format(slot.time, 'H') < 12)
                      .map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => setSelectedSlot(slot)}
                          className={`p-3 text-center rounded-lg border transition-colors duration-200 ${
                            selectedSlot?.id === slot.id
                              ? 'bg-blue-50 border-blue-500 text-blue-700'
                              : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="font-medium">
                            {formatSlotTime(slot.time)}
                          </div>
                          <div className="text-xs text-gray-600 capitalize mt-1">
                            {slot.type}
                          </div>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Afternoon Slots */}
                <div>
                  <h4 className="text-md font-medium text-gray-700 mb-3 flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    Afternoon
                  </h4>
                  <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                    {availableSlots
                      .filter(slot => format(slot.time, 'H') >= 12)
                      .map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => setSelectedSlot(slot)}
                          className={`p-3 text-center rounded-lg border transition-colors duration-200 ${
                            selectedSlot?.id === slot.id
                              ? 'bg-blue-50 border-blue-500 text-blue-700'
                              : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="font-medium">
                            {formatSlotTime(slot.time)}
                          </div>
                          <div className="text-xs text-gray-600 capitalize mt-1">
                            {slot.type}
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* Selected Slot Summary */}
            {selectedSlot && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Selected Appointment</h4>
                <div className="space-y-1 text-sm text-blue-800">
                  <p>Date: {format(selectedSlot.time, 'EEEE, MMMM dd, yyyy')}</p>
                  <p>Time: {formatSlotTime(selectedSlot.time)}</p>
                  <p>Type: {selectedSlot.type === 'in-person' ? 'In-Person' : selectedSlot.type === 'video' ? 'Video Call' : 'Phone Call'}</p>
                  <p>Duration: 30 minutes</p>
                </div>
              </div>
            )}

            {/* Continue Button */}
            {selectedSlot && (
              <div className="mt-6 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setStep(4)}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
                >
                  Continue to Details
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // Render appointment details step
  const renderAppointmentDetails = () => (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <button
            onClick={() => setStep(3)}
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium mb-2"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Time Selection
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Appointment Details</h1>
          <p className="text-gray-600">Please provide information about your visit</p>
        </div>
      </div>

      {/* Appointment Summary */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-4">Appointment Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-medium text-blue-900">Doctor:</span>
            <span className="text-blue-800 ml-2">{selectedDoctor?.name}</span>
          </div>
          <div>
            <span className="font-medium text-blue-900">Specialty:</span>
            <span className="text-blue-800 ml-2">{selectedDoctor?.specialty}</span>
          </div>
          <div>
            <span className="font-medium text-blue-900">Date & Time:</span>
            <span className="text-blue-800 ml-2">
              {selectedSlot && format(selectedSlot.time, 'EEEE, MMMM dd, yyyy • h:mm a')}
            </span>
          </div>
          <div>
            <span className="font-medium text-blue-900">Type:</span>
            <span className="text-blue-800 ml-2 capitalize">
              {selectedSlot?.type.replace('-', ' ')} consultation
            </span>
          </div>
          <div>
            <span className="font-medium text-blue-900">Fee:</span>
            <span className="text-blue-800 ml-2">${selectedDoctor?.consultationFee}</span>
          </div>
          <div>
            <span className="font-medium text-blue-900">Duration:</span>
            <span className="text-blue-800 ml-2">30 minutes</span>
          </div>
        </div>
      </div>

      {/* Details Form */}
      <div className="space-y-6">
        {/* Visit Information */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Visit Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Visit *
              </label>
              <select
                value={appointmentDetails.reasonForVisit}
                onChange={(e) => setAppointmentDetails(prev => ({ ...prev, reasonForVisit: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select reason for visit</option>
                <option value="routine-checkup">Routine Check-up</option>
                <option value="follow-up">Follow-up Visit</option>
                <option value="new-symptoms">New Symptoms</option>
                <option value="chronic-condition">Chronic Condition Management</option>
                <option value="preventive-care">Preventive Care</option>
                <option value="second-opinion">Second Opinion</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Urgency Level
              </label>
              <select
                value={appointmentDetails.urgency}
                onChange={(e) => setAppointmentDetails(prev => ({ ...prev, urgency: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="routine">Routine (non-urgent)</option>
                <option value="moderate">Moderate urgency</option>
                <option value="urgent">Urgent (within 24 hours)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Preferred Contact Time
              </label>
              <select
                value={appointmentDetails.preferredTime}
                onChange={(e) => setAppointmentDetails(prev => ({ ...prev, preferredTime: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">No preference</option>
                <option value="morning">Morning (9 AM - 12 PM)</option>
                <option value="afternoon">Afternoon (12 PM - 5 PM)</option>
                <option value="evening">Evening (5 PM - 8 PM)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Symptoms (if applicable)
              </label>
              <textarea
                value={appointmentDetails.symptoms.join(', ')}
                onChange={(e) => setAppointmentDetails(prev => ({ 
                  ...prev, 
                  symptoms: e.target.value.split(',').map(s => s.trim()).filter(s => s) 
                }))}
                rows={3}
                placeholder="Describe your current symptoms, when they started, severity, etc."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Notes
              </label>
              <textarea
                value={appointmentDetails.notes}
                onChange={(e) => setAppointmentDetails(prev => ({ ...prev, notes: e.target.value }))}
                rows={3}
                placeholder="Any additional information you'd like the doctor to know"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number *
              </label>
              <input
                type="tel"
                value={appointmentDetails.contactInfo.phone}
                onChange={(e) => setAppointmentDetails(prev => ({ 
                  ...prev, 
                  contactInfo: { ...prev.contactInfo, phone: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address *
              </label>
              <input
                type="email"
                value={appointmentDetails.contactInfo.email}
                onChange={(e) => setAppointmentDetails(prev => ({ 
                  ...prev, 
                  contactInfo: { ...prev.contactInfo, email: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {/* Emergency Contact */}
            <div className="md:col-span-2 mt-4">
              <h4 className="text-md font-medium text-gray-700 mb-3">Emergency Contact (Optional)</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Name
                  </label>
                  <input
                    type="text"
                    value={appointmentDetails.contactInfo.emergencyContact.name}
                    onChange={(e) => setAppointmentDetails(prev => ({ 
                      ...prev, 
                      contactInfo: { 
                        ...prev.contactInfo, 
                        emergencyContact: { ...prev.contactInfo.emergencyContact, name: e.target.value }
                      }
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
                    value={appointmentDetails.contactInfo.emergencyContact.relationship}
                    onChange={(e) => setAppointmentDetails(prev => ({ 
                      ...prev, 
                      contactInfo: { 
                        ...prev.contactInfo, 
                        emergencyContact: { ...prev.contactInfo.emergencyContact, relationship: e.target.value }
                      }
                    }))}
                    placeholder="e.g. Spouse, Parent, Sibling"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={appointmentDetails.contactInfo.emergencyContact.phone}
                    onChange={(e) => setAppointmentDetails(prev => ({ 
                      ...prev, 
                      contactInfo: { 
                        ...prev.contactInfo, 
                        emergencyContact: { ...prev.contactInfo.emergencyContact, phone: e.target.value }
                      }
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Insurance Information */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Insurance Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Insurance Provider
              </label>
              <input
                type="text"
                value={appointmentDetails.insurance.provider}
                onChange={(e) => setAppointmentDetails(prev => ({ 
                  ...prev, 
                  insurance: { ...prev.insurance, provider: e.target.value }
                }))}
                placeholder="e.g. Blue Cross Blue Shield"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Policy Number
              </label>
              <input
                type="text"
                value={appointmentDetails.insurance.policyNumber}
                onChange={(e) => setAppointmentDetails(prev => ({ 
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
                value={appointmentDetails.insurance.groupNumber}
                onChange={(e) => setAppointmentDetails(prev => ({ 
                  ...prev, 
                  insurance: { ...prev.insurance, groupNumber: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start space-x-2">
              <Info className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-medium">Insurance Verification</p>
                <p>We'll verify your insurance coverage before your appointment. You'll be notified of any co-pays or out-of-pocket costs.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setStep(3)}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            Back
          </button>
          
          <button
            onClick={handleBookAppointment}
            disabled={!appointmentDetails.reasonForVisit || !appointmentDetails.contactInfo.phone || !appointmentDetails.contactInfo.email || bookingLoading}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 font-medium"
          >
            {bookingLoading ? (
              <div className="flex items-center">
                <Loader className="w-5 h-5 animate-spin mr-2" />
                Booking Appointment...
              </div>
            ) : (
              'Book Appointment'
            )}
          </button>
        </div>
      </div>
    </div>
  );

  // Render confirmation step
  const renderConfirmation = () => (
    <div className="max-w-4xl mx-auto p-6 text-center">
      <div className="bg-white rounded-lg border border-gray-200 p-8">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Appointment Confirmed!
        </h1>
        
        <p className="text-lg text-gray-600 mb-8">
          Your appointment has been successfully booked. You'll receive confirmation details via email and SMS.
        </p>

        {/* Appointment Details Card */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8 text-left">
          <h3 className="text-lg font-semibold text-blue-900 mb-4">Appointment Details</h3>
          
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="font-medium text-blue-900">Doctor:</span>
              <span className="text-blue-800">{selectedDoctor?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium text-blue-900">Specialty:</span>
              <span className="text-blue-800">{selectedDoctor?.specialty}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium text-blue-900">Date & Time:</span>
                            <span className="text-blue-800">
                {selectedSlot && format(selectedSlot.time, 'EEEE, MMMM dd, yyyy • h:mm a')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium text-blue-900">Type:</span>
              <span className="text-blue-800 capitalize">{selectedSlot?.type.replace('-', ' ')} consultation</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium text-blue-900">Location:</span>
              <span className="text-blue-800">
                {selectedSlot?.type === 'in-person' ? selectedDoctor?.address : 'Virtual'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium text-blue-900">Duration:</span>
              <span className="text-blue-800">30 minutes</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium text-blue-900">Consultation Fee:</span>
              <span className="text-blue-800">${selectedDoctor?.consultationFee}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium text-blue-900">Confirmation #:</span>
              <span className="text-blue-800 font-mono">APT-{Date.now().toString().slice(-8)}</span>
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="bg-gray-50 rounded-lg p-6 mb-8 text-left">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">What Happens Next?</h3>
          
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-medium text-blue-600">1</span>
              </div>
              <div>
                <p className="font-medium text-gray-900">Confirmation Email & SMS</p>
                <p className="text-gray-600 text-sm">You'll receive confirmation details and appointment instructions within 5 minutes.</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-medium text-blue-600">2</span>
              </div>
              <div>
                <p className="font-medium text-gray-900">Insurance Verification</p>
                <p className="text-gray-600 text-sm">Our team will verify your insurance and contact you about any co-pays or costs.</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-medium text-blue-600">3</span>
              </div>
              <div>
                <p className="font-medium text-gray-900">Pre-Appointment Preparation</p>
                <p className="text-gray-600 text-sm">
                  {selectedSlot?.type === 'video' 
                    ? 'You\'ll receive video call instructions and a test link 24 hours before your appointment.'
                    : selectedSlot?.type === 'phone'
                    ? 'We\'ll call you at the scheduled time using the phone number you provided.'
                    : 'Plan to arrive 15 minutes early for check-in and bring your insurance card and ID.'}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-medium text-blue-600">4</span>
              </div>
              <div>
                <p className="font-medium text-gray-900">Appointment Reminders</p>
                <p className="text-gray-600 text-sm">We'll send you reminders 24 hours and 2 hours before your appointment.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Important Information */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8 text-left">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-900 mb-2">Important Information</p>
              <ul className="text-sm text-yellow-800 space-y-1">
                <li>• Cancellations must be made at least 24 hours in advance</li>
                <li>• Late cancellations may be subject to a fee</li>
                <li>• Please arrive 15 minutes early for in-person appointments</li>
                <li>• Bring your insurance card, ID, and list of current medications</li>
                {selectedSlot?.type === 'video' && (
                  <li>• Test your camera and microphone before the video call</li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4">
          <Link
            to="/user/appointments"
            className="w-full sm:w-auto px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium text-center"
          >
            View My Appointments
          </Link>
          
          <button
            onClick={() => {
              const details = `
Appointment Confirmation

Doctor: ${selectedDoctor?.name}
Date: ${selectedSlot ? format(selectedSlot.time, 'EEEE, MMMM dd, yyyy • h:mm a') : ''}
Type: ${selectedSlot?.type.replace('-', ' ')} consultation
Location: ${selectedSlot?.type === 'in-person' ? selectedDoctor?.address : 'Virtual'}
Confirmation #: APT-${Date.now().toString().slice(-8)}

${selectedDoctor?.hospital}
${selectedDoctor?.phone}
              `;
              navigator.share?.({
                title: 'Appointment Confirmation',
                text: details
              }) || navigator.clipboard.writeText(details);
            }}
            className="w-full sm:w-auto px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200 flex items-center justify-center"
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share Details
          </button>
          
          <button
            onClick={() => {
              setStep(1);
              setSelectedDoctor(null);
              setSelectedSlot(null);
              setAppointmentDetails({
                reasonForVisit: '',
                symptoms: [],
                urgency: 'routine',
                notes: '',
                preferredTime: '',
                insurance: {
                  provider: user?.insurance?.provider || '',
                  policyNumber: user?.insurance?.policyNumber || '',
                  groupNumber: user?.insurance?.groupNumber || ''
                },
                contactInfo: {
                  phone: user?.phone || '',
                  email: user?.email || '',
                  emergencyContact: {
                    name: '',
                    relationship: '',
                    phone: ''
                  }
                }
              });
            }}
            className="w-full sm:w-auto px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            Book Another Appointment
          </button>
        </div>

        {/* Support Information */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-gray-600 mb-2">Need help or have questions?</p>
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-2 sm:space-y-0 sm:space-x-4 text-sm">
            <a 
              href="tel:+1-800-HEALTH"
              className="flex items-center text-blue-600 hover:text-blue-800"
            >
              <Phone className="w-4 h-4 mr-1" />
              Call Support: 1-800-HEALTH
            </a>
            <a 
              href="mailto:support@healthcare.com"
              className="flex items-center text-blue-600 hover:text-blue-800"
            >
              <Mail className="w-4 h-4 mr-1" />
              Email Support
            </a>
            <button className="flex items-center text-blue-600 hover:text-blue-800">
              <MessageSquare className="w-4 h-4 mr-1" />
              Live Chat
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Main render logic
  if (loading && step === 1) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading appointment booking...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Progress Indicator */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Steps */}
            <div className="flex items-center space-x-4">
              {[
                { step: 1, label: 'Search', icon: Search },
                { step: 2, label: 'Doctor', icon: User },
                { step: 3, label: 'Time', icon: Calendar },
                { step: 4, label: 'Details', icon: FileText },
                { step: 5, label: 'Confirmed', icon: CheckCircle }
              ].map(({ step: stepNumber, label, icon: Icon }) => (
                <div key={stepNumber} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    step >= stepNumber 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-200 text-gray-600'
                  }`}>
                    {step > stepNumber ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>
                  <span className={`ml-2 text-sm font-medium ${
                    step >= stepNumber ? 'text-blue-600' : 'text-gray-600'
                  }`}>
                    {label}
                  </span>
                  {stepNumber < 5 && (
                    <ChevronRight className="w-4 h-4 text-gray-400 ml-4" />
                  )}
                </div>
              ))}
            </div>

            {/* Help Button */}
            <button className="flex items-center text-gray-600 hover:text-gray-900 transition-colors duration-200">
              <HelpCircle className="w-5 h-5 mr-2" />
              <span className="text-sm font-medium">Need Help?</span>
            </button>
          </div>
        </div>
      </div>

      {/* Step Content */}
      <div className="py-8">
        {step === 1 && renderSearchStep()}
        {step === 2 && renderDoctorSelection()}
        {step === 3 && renderTimeSelection()}
        {step === 4 && renderAppointmentDetails()}
        {step === 5 && renderConfirmation()}
      </div>

      {/* Emergency Banner */}
      <div className="fixed bottom-4 left-4 right-4 bg-red-600 text-white p-4 rounded-lg shadow-lg z-50 max-w-md mx-auto">
        <div className="flex items-center space-x-3">
          <AlertTriangle className="w-6 h-6 flex-shrink-0" />
          <div>
            <p className="font-semibold text-sm">Medical Emergency?</p>
            <p className="text-xs opacity-90">Call 911 or go to the nearest ER</p>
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

export default AppointmentBooking;

