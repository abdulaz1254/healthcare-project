// frontend/src/components/user/FindHospital.js

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin,
  Navigation,
  Phone,
  Mail,
  Globe,
  Star,
  Clock,
  Car,
  Navigation as NavigationIcon,
  Search,
  Filter,
  Map,
  List,
  Grid,
  Eye,
  Bookmark,
  BookmarkCheck,
  Heart,
  Brain,
  Baby,
  Bone,
  User,
  Stethoscope,
  Activity,
  Shield,
  Award,
  Calendar,
  CreditCard,
  Building2,
  Ambulance,
  Zap,
  Target,
  Info,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ExternalLink,
  Share2,
  Download,
  Upload,
  RefreshCw,
  Plus,
  Minus,
  X,
  Check,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader,
  Wifi,
  Parking,
  Accessibility,
  Coffee,
  Utensils,
  ShoppingBag,
  Baby as BabyIcon,
  Cigarette,
  Flower,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  Home,
  Building,
  MapIcon,
  Compass,
  Route,
  Timer,
  DollarSign,
  Users,
  Bed,
  Truck,
  Plane,
  Train,
  Bus
} from 'lucide-react';
import { format, parseISO, isToday, isTomorrow, addDays } from 'date-fns';

const FindHospital = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const mapRef = useRef(null);

  // URL parameters
  const searchParams = new URLSearchParams(location.search);
  const initialLocation = searchParams.get('location') || '';
  const initialSpecialty = searchParams.get('specialty') || '';
  const initialEmergency = searchParams.get('emergency') === 'true';

  // State management
  const [hospitals, setHospitals] = useState([]);
  const [filteredHospitals, setFilteredHospitals] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mapLoading, setMapLoading] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);

  // Search and filter states
  const [searchFilters, setSearchFilters] = useState({
    location: initialLocation,
    specialty: initialSpecialty,
    hospitalType: '',
    emergencyServices: initialEmergency,
    acceptsInsurance: '',
    rating: '',
    distance: '25',
    sortBy: 'distance',
    acceptsNewPatients: false,
    hasParking: false,
    wheelchairAccessible: false,
    language: ''
  });

  // UI states
  const [viewMode, setViewMode] = useState('list'); // list, grid, map
  const [showFilters, setShowFilters] = useState(false);
  const [showHospitalDetails, setShowHospitalDetails] = useState(false);
  const [showDirections, setShowDirections] = useState(false);
  const [mapCenter, setMapCenter] = useState({ lat: 42.3601, lng: -71.0589 }); // Boston
  const [mapZoom, setMapZoom] = useState(12);
  const [selectedMapHospital, setSelectedMapHospital] = useState(null);

  // Hospital types and specialties
  const hospitalTypes = [
    { id: 'general', name: 'General Hospital', icon: Building2 },
    { id: 'specialty', name: 'Specialty Hospital', icon: Stethoscope },
    { id: 'emergency', name: 'Emergency Room', icon: Ambulance },
    { id: 'urgent-care', name: 'Urgent Care', icon: Zap },
    { id: 'outpatient', name: 'Outpatient Center', icon: Users },
    { id: 'rehabilitation', name: 'Rehabilitation Center', icon: Activity },
    { id: 'mental-health', name: 'Mental Health Facility', icon: Brain },
    { id: 'cancer', name: 'Cancer Center', icon: Shield },
    { id: 'cardiac', name: 'Cardiac Center', icon: Heart },
    { id: 'pediatric', name: 'Children\'s Hospital', icon: Baby }
  ];

  const specialties = [
    { id: 'cardiology', name: 'Cardiology', icon: Heart },
    { id: 'neurology', name: 'Neurology', icon: Brain },
    { id: 'orthopedics', name: 'Orthopedics', icon: Bone },
    { id: 'pediatrics', name: 'Pediatrics', icon: Baby },
    { id: 'oncology', name: 'Oncology', icon: Shield },
    { id: 'emergency', name: 'Emergency Medicine', icon: Ambulance },
    { id: 'surgery', name: 'Surgery', icon: Stethoscope },
    { id: 'radiology', name: 'Radiology', icon: Activity }
  ];

  // Initialize component
  useEffect(() => {
    getUserLocation();
    loadInitialData();
  }, []);

  // Search when filters change
  useEffect(() => {
    if (searchFilters.location) {
      searchHospitals();
    }
  }, [searchFilters]);

  const getUserLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setMapCenter({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting user location:', error);
          // Fallback to IP-based location or default location
        }
      );
    }
  };

  const loadInitialData = () => {
    // Load recent searches and favorites
    const recent = JSON.parse(localStorage.getItem('recentHospitalSearches') || '[]');
    setRecentSearches(recent);

    const userFavorites = JSON.parse(localStorage.getItem('favoriteHospitals') || '[]');
    setFavorites(userFavorites);

    // If initial parameters, trigger search
    if (initialLocation) {
      searchHospitals();
    }
  };

  const searchHospitals = async () => {
    if (!searchFilters.location) return;

    setLoading(true);
    try {
      // Save search to recent searches
      const newSearch = {
        location: searchFilters.location,
        specialty: searchFilters.specialty,
        hospitalType: searchFilters.hospitalType,
        timestamp: new Date().toISOString()
      };

      const updated = [newSearch, ...recentSearches.slice(0, 4)];
      setRecentSearches(updated);
      localStorage.setItem('recentHospitalSearches', JSON.stringify(updated));

      // Mock API call - replace with actual API
      const mockHospitals = [
        {
          id: 1,
          name: 'Massachusetts General Hospital',
          type: 'General Hospital',
          address: '55 Fruit St, Boston, MA 02114',
          phone: '+1-617-726-2000',
          email: 'info@mgh.harvard.edu',
          website: 'https://www.massgeneral.org',
          coordinates: { lat: 42.3635, lng: -71.0685 },
          distance: 1.2,
          rating: 4.8,
          reviewCount: 1547,
          image: null,
          description: 'Massachusetts General Hospital is a premier academic medical center and teaching hospital of Harvard Medical School.',
          specialties: [
            'Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency Medicine',
            'Orthopedics', 'Radiology', 'Pediatrics'
          ],
          services: [
            '24/7 Emergency Room', 'Trauma Center Level I', 'Helipad',
            'Advanced Imaging', 'Laboratory Services', 'Pharmacy'
          ],
          amenities: [
            'Free WiFi', 'Parking Available', 'Wheelchair Accessible',
            'Cafeteria', 'Gift Shop', 'Chapel', 'ATM'
          ],
          insurance: [
            'Blue Cross Blue Shield', 'Harvard Pilgrim', 'Tufts Health Plan',
            'Aetna', 'United Healthcare', 'Medicare', 'Medicaid'
          ],
          emergencyServices: true,
          traumaCenter: 'Level I',
          acceptsNewPatients: true,
          hasParking: true,
          parkingFee: '$15/day',
          wheelchairAccessible: true,
          languages: ['English', 'Spanish', 'Portuguese', 'Arabic', 'Chinese'],
          operatingHours: {
            emergency: '24/7',
            regular: 'Mon-Fri: 8:00 AM - 6:00 PM, Sat-Sun: 9:00 AM - 5:00 PM'
          },
          waitTimes: {
            emergency: '45 minutes',
            urgent: '25 minutes',
            routine: '15 minutes'
          },
          quality: {
            certifications: ['Joint Commission Accredited', 'Magnet Hospital'],
            awards: ['Best Hospital 2023', 'Top Teaching Hospital'],
            safetyRating: 'A'
          },
          contact: {
            mainLine: '+1-617-726-2000',
            emergency: '911',
            appointments: '+1-617-726-2787',
            patientServices: '+1-617-726-3311'
          }
        },
        {
          id: 2,
          name: 'Brigham and Women\'s Hospital',
          type: 'General Hospital',
          address: '75 Francis St, Boston, MA 02115',
          phone: '+1-617-732-5500',
          email: 'info@bwh.harvard.edu',
          website: 'https://www.brighamandwomens.org',
          coordinates: { lat: 42.3363, lng: -71.1067 },
          distance: 2.8,
          rating: 4.7,
          reviewCount: 1234,
          image: null,
          description: 'Brigham and Women\'s Hospital is a world-renowned academic medical center and teaching hospital.',
          specialties: [
            'Cardiology', 'Women\'s Health', 'Cancer Care', 'Surgery',
            'Emergency Medicine', 'Rheumatology', 'Endocrinology'
          ],
          services: [
            '24/7 Emergency Room', 'Trauma Center Level I', 'Birth Center',
            'Cancer Center', 'Heart & Vascular Center', 'Women\'s Health'
          ],
          amenities: [
            'Free WiFi', 'Valet Parking', 'Wheelchair Accessible',
            'Multiple Cafeterias', 'Gift Shop', 'Interfaith Chapel', 'ATM'
          ],
          insurance: [
            'Blue Cross Blue Shield', 'Harvard Pilgrim', 'Aetna',
            'United Healthcare', 'Medicare', 'Medicaid'
          ],
          emergencyServices: true,
          traumaCenter: 'Level I',
          acceptsNewPatients: true,
          hasParking: true,
          parkingFee: '$18/day',
          wheelchairAccessible: true,
          languages: ['English', 'Spanish', 'French', 'Italian', 'Russian'],
          operatingHours: {
            emergency: '24/7',
            regular: 'Mon-Fri: 7:30 AM - 6:30 PM, Sat-Sun: 8:00 AM - 5:00 PM'
          },
          waitTimes: {
            emergency: '52 minutes',
            urgent: '30 minutes',
            routine: '18 minutes'
          },
          quality: {
            certifications: ['Joint Commission Accredited', 'Magnet Hospital'],
            awards: ['Top Women\'s Hospital 2023', 'Excellence in Nursing'],
            safetyRating: 'A'
          },
          contact: {
            mainLine: '+1-617-732-5500',
            emergency: '911',
            appointments: '+1-617-732-6780',
            patientServices: '+1-617-732-5636'
          }
        },
        {
          id: 3,
          name: 'Boston Children\'s Hospital',
          type: 'Pediatric Hospital',
          address: '300 Longwood Ave, Boston, MA 02115',
          phone: '+1-617-355-6000',
          email: 'info@childrens.harvard.edu',
          website: 'https://www.childrenshospital.org',
          coordinates: { lat: 42.3364, lng: -71.1054 },
          distance: 2.9,
          rating: 4.9,
          reviewCount: 892,
          image: null,
          description: 'Boston Children\'s Hospital is a world-class pediatric medical center providing comprehensive care for children.',
          specialties: [
            'Pediatric Cardiology', 'Pediatric Neurology', 'Pediatric Surgery',
            'Neonatology', 'Pediatric Oncology', 'Pediatric Emergency Medicine'
          ],
          services: [
            '24/7 Pediatric Emergency', 'Pediatric ICU', 'NICU',
            'Child Life Services', 'Family Support Services'
          ],
          amenities: [
            'Free WiFi', 'Family Parking', 'Wheelchair Accessible',
            'Family Lounges', 'Playrooms', 'Ronald McDonald House',
            'Family Resource Library'
          ],
          insurance: [
            'Most insurance plans accepted', 'MassHealth', 'Medicare'
          ],
          emergencyServices: true,
          traumaCenter: 'Pediatric Level I',
          acceptsNewPatients: true,
          hasParking: true,
          parkingFee: '$12/day (discounted for families)',
          wheelchairAccessible: true,
          languages: ['English', 'Spanish', 'Portuguese', 'Arabic', 'Haitian Creole'],
          operatingHours: {
            emergency: '24/7',
            regular: 'Mon-Fri: 8:00 AM - 5:00 PM, Sat: 9:00 AM - 3:00 PM'
          },
          waitTimes: {
            emergency: '35 minutes',
            urgent: '20 minutes',
            routine: '12 minutes'
          },
          quality: {
            certifications: ['Joint Commission Accredited', 'Magnet Hospital'],
            awards: ['#1 Children\'s Hospital 2023', 'Best Pediatric Care'],
            safetyRating: 'A+'
          },
          contact: {
            mainLine: '+1-617-355-6000',
            emergency: '911',
            appointments: '+1-617-355-6442',
            patientServices: '+1-617-355-7900'
          }
        },
        {
          id: 4,
          name: 'Dana-Farber Cancer Institute',
          type: 'Cancer Center',
          address: '450 Brookline Ave, Boston, MA 02215',
          phone: '+1-617-632-3000',
          email: 'info@dfci.harvard.edu',
          website: 'https://www.dana-farber.org',
          coordinates: { lat: 42.3373, lng: -71.1033 },
          distance: 3.1,
          rating: 4.8,
          reviewCount: 567,
          image: null,
          description: 'Dana-Farber Cancer Institute is a world leader in adult and pediatric cancer treatment and research.',
          specialties: [
            'Medical Oncology', 'Radiation Oncology', 'Surgical Oncology',
            'Hematology', 'Pediatric Oncology', 'Bone Marrow Transplant'
          ],
          services: [
            'Cancer Treatment', 'Clinical Trials', 'Bone Marrow Transplant',
            'Radiation Therapy', 'Chemotherapy', 'Immunotherapy'
          ],
          amenities: [
            'Free WiFi', 'Valet Parking', 'Wheelchair Accessible',
            'Patient Library', 'Meditation Room', 'Wig Boutique',
            'Nutritionist Services'
          ],
          insurance: [
            'Most major insurance plans', 'Medicare', 'Medicaid'
          ],
          emergencyServices: false,
          traumaCenter: null,
          acceptsNewPatients: true,
          hasParking: true,
          parkingFee: '$20/day',
          wheelchairAccessible: true,
          languages: ['English', 'Spanish', 'Portuguese', 'French', 'Italian'],
          operatingHours: {
            emergency: 'N/A',
            regular: 'Mon-Fri: 8:00 AM - 5:00 PM'
          },
          waitTimes: {
            emergency: 'N/A',
            urgent: 'N/A',
            routine: '10 minutes'
          },
          quality: {
            certifications: ['NCI Comprehensive Cancer Center', 'Joint Commission'],
            awards: ['Top Cancer Hospital 2023', 'Research Excellence Award'],
            safetyRating: 'A'
          },
          contact: {
            mainLine: '+1-617-632-3000',
            emergency: 'N/A',
            appointments: '+1-617-632-2155',
            patientServices: '+1-617-632-3673'
          }
        },
        {
          id: 5,
          name: 'Beth Israel Deaconess Medical Center',
          type: 'General Hospital',
          address: '330 Brookline Ave, Boston, MA 02215',
          phone: '+1-617-667-7000',
          email: 'info@bidmc.harvard.edu',
          website: 'https://www.bidmc.org',
          coordinates: { lat: 42.3369, lng: -71.1012 },
          distance: 3.3,
          rating: 4.6,
          reviewCount: 743,
          image: null,
          description: 'Beth Israel Deaconess Medical Center is a patient-care, teaching and research affiliate of Harvard Medical School.',
          specialties: [
            'Cardiology', 'Emergency Medicine', 'Surgery', 'Internal Medicine',
            'Gastroenterology', 'Pulmonology', 'Nephrology'
          ],
          services: [
            '24/7 Emergency Room', 'Cardiac Catheterization', 'Surgical Services',
            'Intensive Care', 'Laboratory Services', 'Imaging Services'
          ],
          amenities: [
            'Free WiFi', 'Parking Garage', 'Wheelchair Accessible',
            'Cafeteria', 'Gift Shop', 'Pharmacy', 'ATM'
          ],
          insurance: [
            'Blue Cross Blue Shield', 'Harvard Pilgrim', 'Tufts Health Plan',
            'Medicare', 'Medicaid'
          ],
          emergencyServices: true,
          traumaCenter: 'Level II',
          acceptsNewPatients: true,
          hasParking: true,
          parkingFee: '$16/day',
          wheelchairAccessible: true,
          languages: ['English', 'Spanish', 'Russian', 'Hebrew', 'Arabic'],
          operatingHours: {
            emergency: '24/7',
            regular: 'Mon-Fri: 8:00 AM - 6:00 PM, Sat-Sun: 9:00 AM - 4:00 PM'
          },
          waitTimes: {
            emergency: '48 minutes',
            urgent: '28 minutes',
            routine: '16 minutes'
          },
          quality: {
            certifications: ['Joint Commission Accredited'],
            awards: ['Quality Care Award 2023'],
            safetyRating: 'B+'
          },
          contact: {
            mainLine: '+1-617-667-7000',
            emergency: '911',
            appointments: '+1-617-667-9700',
            patientServices: '+1-617-667-8800'
          }
        },
        {
          id: 6,
          name: 'Tufts Medical Center',
          type: 'General Hospital',
          address: '800 Washington St, Boston, MA 02111',
          phone: '+1-617-636-5000',
          email: 'info@tuftsmedicalcenter.org',
          website: 'https://www.tuftsmedicalcenter.org',
          coordinates: { lat: 42.3496, lng: -71.0627 },
          distance: 1.8,
          rating: 4.5,
          reviewCount: 621,
          image: null,
          description: 'Tufts Medical Center is an academic medical center providing comprehensive care with a focus on research and education.',
          specialties: [
            'Cardiology', 'Neurology', 'Transplant Services', 'Cancer Care',
            'Emergency Medicine', 'Surgery', 'Women\'s Health'
          ],
          services: [
            '24/7 Emergency Room', 'Transplant Center', 'Cancer Center',
            'Heart Institute', 'Neuroscience Center', 'Women\'s Health'
          ],
          amenities: [
            'Free WiFi', 'Parking Available', 'Wheelchair Accessible',
            'Food Court', 'Retail Pharmacy', 'Chapel'
          ],
          insurance: [
            'Tufts Health Plan', 'Blue Cross Blue Shield', 'Harvard Pilgrim',
            'Medicare', 'Medicaid'
          ],
          emergencyServices: true,
          traumaCenter: null,
          acceptsNewPatients: true,
          hasParking: true,
          parkingFee: '$14/day',
          wheelchairAccessible: true,
          languages: ['English', 'Spanish', 'Chinese', 'Vietnamese'],
          operatingHours: {
            emergency: '24/7',
            regular: 'Mon-Fri: 8:00 AM - 5:30 PM, Sat: 9:00 AM - 3:00 PM'
          },
          waitTimes: {
            emergency: '41 minutes',
            urgent: '24 minutes',
            routine: '14 minutes'
          },
          quality: {
            certifications: ['Joint Commission Accredited'],
            awards: ['Patient Safety Excellence Award'],
            safetyRating: 'B+'
          },
          contact: {
            mainLine: '+1-617-636-5000',
            emergency: '911',
            appointments: '+1-617-636-5000',
            patientServices: '+1-617-636-8080'
          }
        }
      ];

      // Apply filters
      let filtered = mockHospitals;

      // Filter by hospital type
      if (searchFilters.hospitalType) {
        filtered = filtered.filter(hospital => 
          hospital.type.toLowerCase().includes(searchFilters.hospitalType.toLowerCase())
        );
      }

      // Filter by specialty
      if (searchFilters.specialty) {
        filtered = filtered.filter(hospital => 
          hospital.specialties.some(specialty => 
            specialty.toLowerCase().includes(searchFilters.specialty.toLowerCase())
          )
        );
      }

      // Filter by emergency services
      if (searchFilters.emergencyServices) {
        filtered = filtered.filter(hospital => hospital.emergencyServices);
      }

      // Filter by insurance
      if (searchFilters.acceptsInsurance) {
        filtered = filtered.filter(hospital => 
          hospital.insurance.some(ins => 
            ins.toLowerCase().includes(searchFilters.acceptsInsurance.toLowerCase())
          )
        );
      }

      // Filter by rating
      if (searchFilters.rating) {
        const minRating = parseFloat(searchFilters.rating);
        filtered = filtered.filter(hospital => hospital.rating >= minRating);
      }

      // Filter by distance
      if (searchFilters.distance) {
        const maxDistance = parseFloat(searchFilters.distance);
        filtered = filtered.filter(hospital => hospital.distance <= maxDistance);
      }

      // Filter by additional criteria
      if (searchFilters.acceptsNewPatients) {
        filtered = filtered.filter(hospital => hospital.acceptsNewPatients);
      }

      if (searchFilters.hasParking) {
        filtered = filtered.filter(hospital => hospital.hasParking);
      }

      if (searchFilters.wheelchairAccessible) {
        filtered = filtered.filter(hospital => hospital.wheelchairAccessible);
      }

      if (searchFilters.language) {
        filtered = filtered.filter(hospital => 
          hospital.languages.includes(searchFilters.language)
        );
      }

      // Sort hospitals
      switch (searchFilters.sortBy) {
        case 'rating':
          filtered.sort((a, b) => b.rating - a.rating);
          break;
        case 'distance':
          filtered.sort((a, b) => a.distance - b.distance);
          break;
        case 'name':
          filtered.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'reviews':
          filtered.sort((a, b) => b.reviewCount - a.reviewCount);
          break;
        default:
          break;
      }

      setHospitals(mockHospitals);
      setFilteredHospitals(filtered);

    } catch (error) {
      console.error('Error searching hospitals:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = (hospitalId) => {
    const updated = favorites.includes(hospitalId)
      ? favorites.filter(id => id !== hospitalId)
      : [...favorites, hospitalId];
    
    setFavorites(updated);
    localStorage.setItem('favoriteHospitals', JSON.stringify(updated));
  };

  const getDirections = (hospital) => {
    const destination = encodeURIComponent(hospital.address);
    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
    window.open(googleMapsUrl, '_blank');
  };

  const callHospital = (phone) => {
    window.open(`tel:${phone}`, '_self');
  };

  const getHospitalTypeIcon = (type) => {
    const typeData = hospitalTypes.find(t => 
      type.toLowerCase().includes(t.name.toLowerCase())
    );
    return typeData ? typeData.icon : Building2;
  };

  const getWaitTimeColor = (waitTime) => {
    const minutes = parseInt(waitTime);
    if (minutes <= 20) return 'text-green-600';
    if (minutes <= 45) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSafetyRatingColor = (rating) => {
    switch (rating) {
      case 'A+':
      case 'A':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'B+':
      case 'B':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'C':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Render search section
  const renderSearchSection = () => (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Find Hospitals & Healthcare Facilities</h1>
          <p className="text-lg text-gray-600 mt-2">
            Locate the best healthcare facilities near you with real-time information
          </p>
        </div>

        {/* Quick Emergency Banner */}
        {initialEmergency && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-3">
              <Ambulance className="w-6 h-6 text-red-600" />
              <div>
                <h3 className="text-lg font-semibold text-red-900">Emergency Care Needed?</h3>
                <p className="text-red-700">Showing hospitals with 24/7 emergency services</p>
              </div>
              <button
                onClick={() => window.open('tel:911')}
                className="ml-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200 font-medium"
              >
                Call 911
              </button>
            </div>
          </div>
        )}

        {/* Search Form */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchFilters.location}
              onChange={(e) => setSearchFilters(prev => ({ ...prev, location: e.target.value }))}
              placeholder="Enter city, state, or ZIP code"
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={searchFilters.hospitalType}
            onChange={(e) => setSearchFilters(prev => ({ ...prev, hospitalType: e.target.value }))}
            className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Hospital Types</option>
            {hospitalTypes.map(type => (
              <option key={type.id} value={type.id}>{type.name}</option>
            ))}
          </select>

          <select
            value={searchFilters.specialty}
            onChange={(e) => setSearchFilters(prev => ({ ...prev, specialty: e.target.value }))}
            className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Specialties</option>
            {specialties.map(specialty => (
              <option key={specialty.id} value={specialty.id}>{specialty.name}</option>
            ))}
          </select>

          <button
            onClick={searchHospitals}
            disabled={!searchFilters.location || loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 font-medium"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <Loader className="w-5 h-5 animate-spin mr-2" />
                Searching...
              </div>
            ) : (
              <div className="flex items-center justify-center">
                <Search className="w-5 h-5 mr-2" />
                Search
              </div>
            )}
          </button>
        </div>

        {/* Filter and View Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center px-4 py-2 border rounded-lg transition-colors duration-200 ${
                showFilters 
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
              {showFilters ? <ChevronUp className="w-4 h-4 ml-2" /> : <ChevronDown className="w-4 h-4 ml-2" />}
            </button>

            {filteredHospitals.length > 0 && (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">
                  {filteredHospitals.length} hospitals found
                </span>
                <select
                  value={searchFilters.sortBy}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, sortBy: e.target.value }))}
                  className="text-sm border border-gray-300 rounded px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="distance">Sort by Distance</option>
                  <option value="rating">Sort by Rating</option>
                  <option value="name">Sort by Name</option>
                  <option value="reviews">Sort by Reviews</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex border border-gray-300 rounded-lg">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-2 ${
                  viewMode === 'list' 
                    ? 'bg-blue-50 text-blue-600' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <List className="w-4 h-4" />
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
              <button
                onClick={() => setViewMode('map')}
                className={`px-3 py-2 border-l border-gray-300 ${
                  viewMode === 'map' 
                    ? 'bg-blue-50 text-blue-600' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Map className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="mt-4 p-6 bg-gray-50 rounded-lg border border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Insurance Accepted
                </label>
                <input
                  type="text"
                  value={searchFilters.acceptsInsurance}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, acceptsInsurance: e.target.value }))}
                  placeholder="e.g. Blue Cross"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Language Services
                </label>
                <select
                                    value={searchFilters.language}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, language: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Any Language</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                  <option value="Chinese">Chinese</option>
                  <option value="Arabic">Arabic</option>
                  <option value="Portuguese">Portuguese</option>
                  <option value="Russian">Russian</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={searchFilters.emergencyServices}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, emergencyServices: e.target.checked }))}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">24/7 Emergency Services</span>
              </label>

              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={searchFilters.acceptsNewPatients}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, acceptsNewPatients: e.target.checked }))}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Accepts New Patients</span>
              </label>

              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={searchFilters.hasParking}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, hasParking: e.target.checked }))}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Parking Available</span>
              </label>

              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={searchFilters.wheelchairAccessible}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, wheelchairAccessible: e.target.checked }))}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Wheelchair Accessible</span>
              </label>
            </div>

            <div className="flex items-center justify-end mt-4 space-x-3">
              <button
                onClick={() => {
                  setSearchFilters(prev => ({
                    ...prev,
                    hospitalType: '',
                    specialty: '',
                    emergencyServices: false,
                    acceptsInsurance: '',
                    rating: '',
                    distance: '25',
                    acceptsNewPatients: false,
                    hasParking: false,
                    wheelchairAccessible: false,
                    language: ''
                  }));
                }}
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
        )}
      </div>
    </div>
  );

  // Render hospital card
  const renderHospitalCard = (hospital, isGridView = false) => {
    const HospitalIcon = getHospitalTypeIcon(hospital.type);
    const isFavorite = favorites.includes(hospital.id);

    return (
      <div
        key={hospital.id}
        className="bg-white rounded-lg border border-gray-200 hover:shadow-lg transition-shadow duration-200 overflow-hidden"
      >
        {/* Hospital Header */}
        <div className="p-6 pb-4">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <HospitalIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-xl font-semibold text-gray-900 truncate">
                    {hospital.name}
                  </h3>
                  <button
                    onClick={() => toggleFavorite(hospital.id)}
                    className={`p-1 rounded-full transition-colors duration-200 ${
                      isFavorite
                        ? 'text-red-500 hover:text-red-600'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                    title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    {isFavorite ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                  </button>
                </div>
                
                <div className="flex items-center space-x-4 mb-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {hospital.type}
                  </span>
                  {hospital.emergencyServices && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      <Ambulance className="w-3 h-3 mr-1" />
                      24/7 Emergency
                    </span>
                  )}
                  {hospital.traumaCenter && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                      <Shield className="w-3 h-3 mr-1" />
                      {hospital.traumaCenter} Trauma
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.floor(hospital.rating)
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                    <span className="ml-2 font-medium text-gray-900">{hospital.rating}</span>
                    <span className="text-gray-600 ml-1">({hospital.reviewCount} reviews)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-right flex-shrink-0">
              <div className="flex items-center space-x-2 mb-2">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium text-gray-900">{hospital.distance} mi</span>
              </div>
              <div className={`text-sm font-medium ${getSafetyRatingColor(hospital.quality.safetyRating)} px-2 py-1 rounded-full border text-center`}>
                Safety: {hospital.quality.safetyRating}
              </div>
            </div>
          </div>

          {/* Hospital Address & Contact */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span>{hospital.address}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Phone className="w-4 h-4 text-gray-400" />
                <button
                  onClick={() => callHospital(hospital.phone)}
                  className="text-blue-600 hover:text-blue-800 hover:underline"
                >
                  {hospital.phone}
                </button>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>{hospital.operatingHours.regular}</span>
              </div>
              {hospital.operatingHours.emergency !== 'N/A' && (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Ambulance className="w-4 h-4 text-red-400" />
                  <span>Emergency: {hospital.operatingHours.emergency}</span>
                </div>
              )}
            </div>
          </div>

          {/* Wait Times */}
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3">Current Wait Times</h4>
            <div className="grid grid-cols-3 gap-4">
              {hospital.waitTimes.emergency !== 'N/A' && (
                <div className="text-center">
                  <div className={`text-lg font-semibold ${getWaitTimeColor(hospital.waitTimes.emergency)}`}>
                    {hospital.waitTimes.emergency}
                  </div>
                  <div className="text-xs text-gray-600">Emergency</div>
                </div>
              )}
              <div className="text-center">
                <div className={`text-lg font-semibold ${getWaitTimeColor(hospital.waitTimes.urgent)}`}>
                  {hospital.waitTimes.urgent}
                </div>
                <div className="text-xs text-gray-600">Urgent Care</div>
              </div>
              <div className="text-center">
                <div className={`text-lg font-semibold ${getWaitTimeColor(hospital.waitTimes.routine)}`}>
                  {hospital.waitTimes.routine}
                </div>
                <div className="text-xs text-gray-600">Routine</div>
              </div>
            </div>
          </div>

          {/* Specialties */}
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Specialties</h4>
            <div className="flex flex-wrap gap-2">
              {hospital.specialties.slice(0, 6).map((specialty, index) => (
                <span
                  key={index}
                  className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full"
                >
                  {specialty}
                </span>
              ))}
              {hospital.specialties.length > 6 && (
                <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                  +{hospital.specialties.length - 6} more
                </span>
              )}
            </div>
          </div>

          {/* Amenities */}
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Amenities</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-gray-600">
              {hospital.amenities.slice(0, 6).map((amenity, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <Check className="w-3 h-3 text-green-500" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quality & Awards */}
          {hospital.quality.awards.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Awards & Recognition</h4>
              <div className="flex flex-wrap gap-2">
                {hospital.quality.awards.map((award, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded-full flex items-center space-x-1"
                  >
                    <Award className="w-3 h-3" />
                    <span>{award}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <button
              onClick={() => getDirections(hospital)}
              className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              <Navigation className="w-4 h-4 mr-2" />
              Directions
            </button>
            
            <button
              onClick={() => callHospital(hospital.contact.mainLine)}
              className="flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              <Phone className="w-4 h-4 mr-2" />
              Call
            </button>
            
            <button
              onClick={() => {
                setSelectedHospital(hospital);
                setShowHospitalDetails(true);
              }}
              className="flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              <Eye className="w-4 h-4 mr-2" />
              Details
            </button>
            
            <Link
              to={`/user/appointments?hospital=${hospital.id}`}
              className="flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Book
            </Link>
          </div>
        </div>
      </div>
    );
  };

  // Render hospital list view
  const renderListView = () => (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {loading ? (
        <div className="text-center py-12">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Finding hospitals near you...</p>
        </div>
      ) : filteredHospitals.length === 0 ? (
        <div className="text-center py-12">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No hospitals found</h3>
          <p className="text-gray-600 mb-6">
            Try adjusting your search criteria or expanding your search radius
          </p>
          <button
            onClick={() => setSearchFilters(prev => ({ ...prev, distance: '50' }))}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            Search Wider Area
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredHospitals.map((hospital) => renderHospitalCard(hospital))}
        </div>
      )}
    </div>
  );

  // Render hospital grid view
  const renderGridView = () => (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {loading ? (
        <div className="text-center py-12">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Finding hospitals near you...</p>
        </div>
      ) : filteredHospitals.length === 0 ? (
        <div className="text-center py-12">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No hospitals found</h3>
          <p className="text-gray-600 mb-6">
            Try adjusting your search criteria or expanding your search radius
          </p>
          <button
            onClick={() => setSearchFilters(prev => ({ ...prev, distance: '50' }))}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            Search Wider Area
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredHospitals.map((hospital) => renderHospitalCard(hospital, true))}
        </div>
      )}
    </div>
  );

  // Render map view
  const renderMapView = () => (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-96">
        {/* Hospital List Sidebar */}
        <div className="lg:col-span-1 bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Hospitals ({filteredHospitals.length})
            </h3>
          </div>
          <div className="overflow-y-auto h-full">
            {filteredHospitals.map((hospital) => (
              <div
                key={hospital.id}
                onClick={() => setSelectedMapHospital(hospital)}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors duration-200 ${
                  selectedMapHospital?.id === hospital.id ? 'bg-blue-50 border-blue-200' : ''
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 truncate">{hospital.name}</h4>
                    <p className="text-sm text-gray-600 truncate">{hospital.type}</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <div className="flex items-center">
                        <Star className="w-3 h-3 text-yellow-400 fill-current" />
                        <span className="text-sm text-gray-600 ml-1">{hospital.rating}</span>
                      </div>
                      <span className="text-gray-400">•</span>
                      <span className="text-sm text-gray-600">{hospital.distance} mi</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Map */}
        <div className="lg:col-span-2">
          <div className="bg-gray-200 rounded-lg h-full flex items-center justify-center">
            <div className="text-center">
              <Map className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Interactive map would be displayed here</p>
              <p className="text-sm text-gray-500 mt-2">
                Integration with Google Maps or similar service required
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Hospital Details */}
      {selectedMapHospital && (
        <div className="mt-6">
          {renderHospitalCard(selectedMapHospital)}
        </div>
      )}
    </div>
  );

  // Render hospital details modal
  const renderHospitalDetailsModal = () => (
    showHospitalDetails && selectedHospital && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          {/* Modal Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">{selectedHospital.name}</h2>
              <p className="text-gray-600">{selectedHospital.type}</p>
            </div>
            <button
              onClick={() => setShowHospitalDetails(false)}
              className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-full mx-auto mb-2">
                  <Star className="w-6 h-6 text-blue-600" />
                </div>
                <div className="text-2xl font-bold text-blue-900">{selectedHospital.rating}</div>
                <div className="text-sm text-blue-700">Patient Rating</div>
              </div>

              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-full mx-auto mb-2">
                  <MapPin className="w-6 h-6 text-green-600" />
                </div>
                <div className="text-2xl font-bold text-green-900">{selectedHospital.distance}</div>
                <div className="text-sm text-green-700">Miles Away</div>
              </div>

              <div className="text-center p-4 bg-yellow-50 rounded-lg">
                <div className="flex items-center justify-center w-12 h-12 bg-yellow-100 rounded-full mx-auto mb-2">
                  <Clock className="w-6 h-6 text-yellow-600" />
                </div>
                <div className="text-2xl font-bold text-yellow-900">{selectedHospital.waitTimes.emergency}</div>
                <div className="text-sm text-yellow-700">ER Wait Time</div>
              </div>

              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-full mx-auto mb-2">
                  <Shield className="w-6 h-6 text-purple-600" />
                </div>
                <div className="text-2xl font-bold text-purple-900">{selectedHospital.quality.safetyRating}</div>
                <div className="text-sm text-purple-700">Safety Rating</div>
              </div>
            </div>

            {/* Detailed Information Tabs */}
            <div className="space-y-8">
              {/* Contact & Location */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact & Location</h3>
                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium text-gray-700 mb-3">Address</h4>
                      <p className="text-gray-600 mb-4">{selectedHospital.address}</p>
                      
                      <h4 className="font-medium text-gray-700 mb-3">Contact Numbers</h4>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">Main: </span>
                          <button
                            onClick={() => callHospital(selectedHospital.contact.mainLine)}
                            className="text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {selectedHospital.contact.mainLine}
                          </button>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">Appointments: </span>
                          <button
                            onClick={() => callHospital(selectedHospital.contact.appointments)}
                            className="text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {selectedHospital.contact.appointments}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-gray-700 mb-3">Operating Hours</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Regular Hours:</span>
                          <span className="text-gray-900">{selectedHospital.operatingHours.regular}</span>
                        </div>
                        {selectedHospital.operatingHours.emergency !== 'N/A' && (
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Emergency:</span>
                            <span className="text-gray-900">{selectedHospital.operatingHours.emergency}</span>
                          </div>
                        )}
                      </div>

                      <h4 className="font-medium text-gray-700 mb-3 mt-6">Parking</h4>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Car className="w-4 h-4 text-green-500" />
                          <span className="text-sm text-gray-600">
                            {selectedHospital.hasParking ? 'Available' : 'Not Available'}
                          </span>
                        </div>
                        {selectedHospital.parkingFee && (
                          <p className="text-sm text-gray-600">{selectedHospital.parkingFee}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specialties & Services */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Specialties & Services</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-700 mb-3">Medical Specialties</h4>
                    <div className="space-y-2">
                      {selectedHospital.specialties.map((specialty, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <Stethoscope className="w-4 h-4 text-blue-500" />
                          <span className="text-sm text-gray-700">{specialty}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-700 mb-3">Services Offered</h4>
                    <div className="space-y-2">
                      {selectedHospital.services.map((service, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <Check className="w-4 h-4 text-green-500" />
                          <span className="text-sm text-gray-700">{service}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Insurance & Languages */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Insurance Accepted</h3>
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="space-y-2">
                      {selectedHospital.insurance.map((insurance, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <CreditCard className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-gray-700">{insurance}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Languages Spoken</h3>
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex flex-wrap gap-2">
                      {selectedHospital.languages.map((language, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                        >
                          {language}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quality & Awards */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quality & Recognition</h3>
                <div className="bg-purple-50 rounded-lg p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium text-purple-900 mb-3">Certifications</h4>
                      <div className="space-y-2">
                        {selectedHospital.quality.certifications.map((cert, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <Shield className="w-4 h-4 text-purple-600" />
                            <span className="text-sm text-purple-800">{cert}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-purple-900 mb-3">Awards & Recognition</h4>
                      <div className="space-y-2">
                        {selectedHospital.quality.awards.map((award, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <Award className="w-4 h-4 text-purple-600" />
                            <span className="text-sm text-purple-800">{award}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-center space-x-4 mt-8 pt-6 border-t border-gray-200">
              <button
                onClick={() => getDirections(selectedHospital)}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center"
              >
                <Navigation className="w-5 h-5 mr-2" />
                Get Directions
              </button>
              
              <button
                onClick={() => callHospital(selectedHospital.contact.mainLine)}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200 flex items-center"
              >
                <Phone className="w-5 h-5 mr-2" />
                Call Hospital
              </button>
              
              <Link
                to={`/user/appointments?hospital=${selectedHospital.id}`}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200 flex items-center"
              >
                <Calendar className="w-5 h-5 mr-2" />
                Book Appointment
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  );

  // Main render
  if (loading && !hospitals.length) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader className="w-12 w-12 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading hospital finder...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Search Section */}
      {renderSearchSection()}

      {/* Results Section */}
      {viewMode === 'list' && renderListView()}
      {viewMode === 'grid' && renderGridView()}
      {viewMode === 'map' && renderMapView()}

      {/* Hospital Details Modal */}
      {renderHospitalDetailsModal()}

      {/* Recent Searches */}
      {recentSearches.length > 0 && !filteredHospitals.length && !loading && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Searches</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recentSearches.map((search, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setSearchFilters(prev => ({
                      ...prev,
                      location: search.location,
                      specialty: search.specialty,
                      hospitalType: search.hospitalType
                    }));
                  }}
                  className="text-left p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">
                        {search.specialty || 'All Specialties'} in {search.location}
                      </p>
                      <p className="text-sm text-gray-600">
                        {format(parseISO(search.timestamp), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Emergency Banner */}
      <div className="fixed bottom-4 left-4 right-4 bg-red-600 text-white p-4 rounded-lg shadow-lg z-40 max-w-md mx-auto">
        <div className="flex items-center space-x-3">
                    <AlertTriangle className="w-6 h-6 flex-shrink-0" />
          <div>
            <p className="font-semibold text-sm">Medical Emergency?</p>
            <p className="text-xs opacity-90">Call 911 immediately or go to nearest ER</p>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => window.open('tel:911')}
              className="px-3 py-1 bg-white text-red-600 rounded text-sm font-medium hover:bg-gray-100 transition-colors duration-200"
            >
              Call 911
            </button>
            <button
              onClick={() => {
                setSearchFilters(prev => ({ 
                  ...prev, 
                  emergencyServices: true,
                  hospitalType: 'emergency'
                }));
                if (searchFilters.location) {
                  searchHospitals();
                }
              }}
              className="px-3 py-1 bg-red-700 text-white rounded text-sm font-medium hover:bg-red-800 transition-colors duration-200"
            >
              Find ER
            </button>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-20 right-4 z-30">
        <div className="flex flex-col space-y-2">
          {/* My Location Button */}
          <button
            onClick={getUserLocation}
            className="w-12 h-12 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center"
            title="Use my current location"
          >
            <Navigation className="w-6 h-6" />
          </button>
          
          {/* Favorites Button */}
          <Link
            to="/user/favorites/hospitals"
            className="w-12 h-12 bg-red-600 text-white rounded-full shadow-lg hover:bg-red-700 transition-colors duration-200 flex items-center justify-center"
            title="My favorite hospitals"
          >
            <BookmarkCheck className="w-6 h-6" />
          </Link>
          
          {/* Share Location Button */}
          <button
            onClick={() => {
              const searchUrl = `${window.location.origin}/find-hospital?location=${encodeURIComponent(searchFilters.location)}&specialty=${searchFilters.specialty}`;
              if (navigator.share) {
                navigator.share({
                  title: 'Hospital Search Results',
                  text: `Found ${filteredHospitals.length} hospitals in ${searchFilters.location}`,
                  url: searchUrl
                });
              } else {
                navigator.clipboard.writeText(searchUrl);
                alert('Search link copied to clipboard!');
              }
            }}
            className="w-12 h-12 bg-green-600 text-white rounded-full shadow-lg hover:bg-green-700 transition-colors duration-200 flex items-center justify-center"
            title="Share search results"
          >
            <Share2 className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Quick Stats Footer */}
      {filteredHospitals.length > 0 && (
        <div className="bg-white border-t border-gray-200 py-4">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  {filteredHospitals.length}
                </div>
                <div className="text-sm text-gray-600">Hospitals Found</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {filteredHospitals.filter(h => h.emergencyServices).length}
                </div>
                <div className="text-sm text-gray-600">With Emergency</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  {filteredHospitals.filter(h => h.acceptsNewPatients).length}
                </div>
                <div className="text-sm text-gray-600">Accept New Patients</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-orange-600">
                  {Math.round(filteredHospitals.reduce((sum, h) => sum + h.rating, 0) / filteredHospitals.length * 10) / 10}
                </div>
                <div className="text-sm text-gray-600">Average Rating</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Help & Support Modal */}
      <div className="fixed bottom-4 left-4 z-20">
        <button className="bg-white border border-gray-300 rounded-full p-3 shadow-lg hover:shadow-xl transition-shadow duration-200">
          <HelpCircle className="w-6 h-6 text-gray-600" />
        </button>
      </div>
    </div>
  );
};

export default FindHospital;

