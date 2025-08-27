// frontend/src/components/common/Navbar.js

import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useHealth } from '../../context/HealthContext';
import {
  Menu,
  X,
  User,
  Settings,
  LogOut,
  Bell,
  Search,
  ChevronDown,
  Heart,
  Calendar,
  Activity,
  FileText,
  HelpCircle,
  Shield,
  Stethoscope,
  Building2,
  Phone,
  Mail,
  AlertCircle,
  CheckCircle,
  Clock,
  Star
} from 'lucide-react';

const Navbar = () => {
  const { user, logout, userType } = useAuth();
  const { healthSummary, notifications } = useHealth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // State management
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Refs for click outside detection
  const profileMenuRef = useRef(null);
  const notificationsRef = useRef(null);
  const searchRef = useRef(null);
  const mobileMenuRef = useRef(null);

  // Navigation items based on user type
  const getNavigationItems = () => {
    const baseItems = [
      { name: 'Dashboard', href: '/dashboard', icon: Activity, current: location.pathname === '/dashboard' }
    ];

    if (userType === 'user') {
      return [
        ...baseItems,
        { name: 'Health Records', href: '/health', icon: FileText, current: location.pathname.startsWith('/health') },
        { name: 'Appointments', href: '/appointments', icon: Calendar, current: location.pathname.startsWith('/appointments') },
        { name: 'AI Doctor', href: '/ai-doctor', icon: Stethoscope, current: location.pathname === '/ai-doctor' },
        { name: 'Find Hospitals', href: '/hospitals', icon: Building2, current: location.pathname.startsWith('/hospitals') }
      ];
    } else if (userType === 'hospital') {
      return [
        ...baseItems,
        { name: 'Appointments', href: '/hospital/appointments', icon: Calendar, current: location.pathname.startsWith('/hospital/appointments') },
        { name: 'Doctors', href: '/hospital/doctors', icon: Stethoscope, current: location.pathname.startsWith('/hospital/doctors') },
        { name: 'Patients', href: '/hospital/patients', icon: User, current: location.pathname.startsWith('/hospital/patients') },
        { name: 'Analytics', href: '/hospital/analytics', icon: Activity, current: location.pathname.startsWith('/hospital/analytics') }
      ];
    }

    return baseItems;
  };

  const navigationItems = getNavigationItems();

  // Handle click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setIsNotificationsOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
        setSearchQuery('');
        setSearchResults([]);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle search
  const handleSearch = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      // Mock search results - replace with actual API call
      const mockResults = [
        { type: 'hospital', name: 'Apollo Hospital', location: 'Mumbai', rating: 4.8 },
        { type: 'doctor', name: 'Dr. Sharma', specialization: 'Cardiology', hospital: 'Max Hospital' },
        { type: 'condition', name: 'Hypertension', category: 'Cardiovascular' },
        { type: 'appointment', name: 'Book Cardiology Appointment', action: 'book' }
      ].filter(item => 
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        (item.specialization && item.specialization.toLowerCase().includes(query.toLowerCase()))
      );

      setTimeout(() => {
        setSearchResults(mockResults);
        setIsSearching(false);
      }, 300);
    } catch (error) {
      console.error('Search error:', error);
      setIsSearching(false);
    }
  };

  // Handle search input change
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    handleSearch(query);
  };

  // Handle logout
  const handleLogout = () => {
    logout();
    navigate('/');
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  // Get unread notifications count
  const unreadNotificationsCount = notifications?.filter(n => !n.read)?.length || 0;

  // Get health status color
  const getHealthStatusColor = () => {
    if (!healthSummary?.healthScore) return 'text-gray-400';
    
    const score = healthSummary.healthScore;
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  // Render notification item
  const renderNotificationItem = (notification) => {
    const getNotificationIcon = (type) => {
      switch (type) {
        case 'appointment': return Calendar;
        case 'health_alert': return AlertCircle;
        case 'success': return CheckCircle;
        case 'reminder': return Clock;
        default: return Bell;
      }
    };

    const Icon = getNotificationIcon(notification.type);
    
    return (
      <div
        key={notification.id}
        className={`p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 ${
          !notification.read ? 'bg-blue-50' : ''
        }`}
        onClick={() => {
          // Handle notification click
          if (notification.action) {
            navigate(notification.action);
          }
          setIsNotificationsOpen(false);
        }}
      >
        <div className="flex items-start space-x-3">
          <Icon className={`h-5 w-5 mt-1 ${
            notification.type === 'health_alert' ? 'text-red-500' :
            notification.type === 'success' ? 'text-green-500' :
            'text-blue-500'
          }`} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900">
              {notification.title}
            </p>
            <p className="text-sm text-gray-600">
              {notification.message}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {notification.time}
            </p>
          </div>
          {!notification.read && (
            <div className="w-2 h-2 bg-blue-600 rounded-full" />
          )}
        </div>
      </div>
    );
  };

  // Render search result item
  const renderSearchResult = (result) => {
    const getResultIcon = (type) => {
      switch (type) {
        case 'hospital': return Building2;
        case 'doctor': return Stethoscope;
        case 'condition': return FileText;
        case 'appointment': return Calendar;
        default: return Search;
      }
    };

    const Icon = getResultIcon(result.type);

    return (
      <div
        key={`${result.type}-${result.name}`}
        className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
        onClick={() => {
          // Handle search result click
          setIsSearchOpen(false);
          setSearchQuery('');
          setSearchResults([]);
          
          if (result.type === 'hospital') {
            navigate(`/hospitals/${result.id}`);
          } else if (result.type === 'doctor') {
            navigate(`/doctors/${result.id}`);
          } else if (result.type === 'appointment') {
            navigate('/appointments/book');
          }
        }}
      >
        <div className="flex items-center space-x-3">
          <Icon className="h-5 w-5 text-gray-400" />
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">{result.name}</p>
            {result.location && (
              <p className="text-xs text-gray-600">{result.location}</p>
            )}
            {result.specialization && (
              <p className="text-xs text-gray-600">{result.specialization}</p>
            )}
            {result.rating && (
              <div className="flex items-center mt-1">
                <Star className="h-3 w-3 text-yellow-400 fill-current" />
                <span className="text-xs text-gray-600 ml-1">{result.rating}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!user) {
    return (
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center space-x-2">
                <Heart className="h-8 w-8 text-blue-600" />
                <span className="text-xl font-bold text-gray-900">HealthcareAI</span>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                to="/login"
                className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors duration-200"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and primary navigation */}
          <div className="flex items-center">
            <Link to="/dashboard" className="flex items-center space-x-2">
              <Heart className="h-8 w-8 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">HealthcareAI</span>
            </Link>

            {/* Desktop navigation */}
            <div className="hidden md:ml-8 md:flex md:space-x-1">
              {navigationItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`inline-flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                    item.current
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <item.icon className="h-4 w-4 mr-2" />
                  {item.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Search, notifications, and user menu */}
          <div className="flex items-center space-x-4">
            {/* Search */}
            <div className="relative hidden md:block" ref={searchRef}>
              <button
                onClick={() => setIsSearchOpen(!isSearchOpen)}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
              >
                <Search className="h-5 w-5" />
              </button>

              {isSearchOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-3 border-b border-gray-200">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search hospitals, doctors, conditions..."
                        value={searchQuery}
                        onChange={handleSearchChange}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        autoFocus
                      />
                    </div>
                  </div>
                  
                  {isSearching && (
                    <div className="p-4 text-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                    </div>
                  )}

                  {searchResults.length > 0 && !isSearching && (
                    <div className="max-h-64 overflow-y-auto">
                      {searchResults.map(renderSearchResult)}
                    </div>
                  )}

                  {searchQuery && searchResults.length === 0 && !isSearching && (
                    <div className="p-4 text-center text-gray-500">
                      No results found for "{searchQuery}"
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Health status indicator (for users) */}
            {userType === 'user' && healthSummary && (
              <div className="hidden md:flex items-center space-x-2 px-3 py-1 bg-gray-50 rounded-lg">
                <Activity className={`h-4 w-4 ${getHealthStatusColor()}`} />
                <span className="text-sm font-medium text-gray-700">
                  {healthSummary.healthScore || '--'}
                </span>
              </div>
            )}

            {/* Notifications */}
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
              >
                <Bell className="h-5 w-5" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-3 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
                      {unreadNotificationsCount > 0 && (
                        <span className="text-sm text-blue-600 font-medium">
                          {unreadNotificationsCount} new
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="max-h-96 overflow-y-auto">
                    {notifications && notifications.length > 0 ? (
                      notifications.slice(0, 5).map(renderNotificationItem)
                    ) : (
                      <div className="p-4 text-center text-gray-500">
                        No notifications
                      </div>
                    )}
                  </div>

                  {notifications && notifications.length > 0 && (
                    <div className="p-3 border-t border-gray-200">
                      <Link
                        to="/notifications"
                        className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                        onClick={() => setIsNotificationsOpen(false)}
                      >
                        View all notifications
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile menu */}
            <div className="relative" ref={profileMenuRef}>
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                <div className="h-8 w-8 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-white">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-medium text-gray-900">{user.name}</p>
                  <p className="text-xs text-gray-600 capitalize">{userType}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </button>

              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-3 border-b border-gray-200">
                    <p className="text-sm font-medium text-gray-900">{user.name}</p>
                    <p className="text-sm text-gray-600">{user.email}</p>
                  </div>
                  
                  <div className="py-1">
                    <Link
                      to="/profile"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsProfileMenuOpen(false)}
                    >
                      <User className="h-4 w-4 mr-3" />
                      Profile
                    </Link>
                    <Link
                      to="/settings"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsProfileMenuOpen(false)}
                    >
                      <Settings className="h-4 w-4 mr-3" />
                      Settings
                    </Link>
                    <Link
                      to="/help"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsProfileMenuOpen(false)}
                    >
                      <HelpCircle className="h-4 w-4 mr-3" />
                      Help & Support
                    </Link>
                    {userType === 'user' && (
                      <Link
                        to="/privacy"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <Shield className="h-4 w-4 mr-3" />
                        Privacy
                      </Link>
                    )}
                  </div>
                  
                  <div className="border-t border-gray-200 py-1">
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      <LogOut className="h-4 w-4 mr-3" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
              >
                {isMobileMenuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-200" ref={mobileMenuRef}>
          <div className="px-2 pt-2 pb-3 space-y-1">
            {/* Mobile search */}
            <div className="px-3 py-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Mobile navigation items */}
            {navigationItems.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center px-3 py-2 rounded-md text-base font-medium ${
                  item.current
                    ? 'text-blue-600 bg-blue-50'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <item.icon className="h-5 w-5 mr-3" />
                {item.name}
              </Link>
            ))}

            {/* Mobile health status */}
            {userType === 'user' && healthSummary && (
              <div className="flex items-center px-3 py-2">
                <Activity className={`h-5 w-5 mr-3 ${getHealthStatusColor()}`} />
                <span className="text-base font-medium text-gray-700">
                  Health Score: {healthSummary.healthScore || '--'}
                </span>
              </div>
            )}
          </div>

          {/* Mobile user info */}
          <div className="pt-4 pb-3 border-t border-gray-200">
            <div className="flex items-center px-5">
              <div className="h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-lg font-medium text-white">
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </span>
              </div>
              <div className="ml-3">
                <div className="text-base font-medium text-gray-800">{user.name}</div>
                <div className="text-sm font-medium text-gray-500">{user.email}</div>
              </div>
            </div>
            <div className="mt-3 space-y-1 px-2">
              <Link
                to="/profile"
                className="flex items-center px-3 py-2 rounded-md text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <User className="h-5 w-5 mr-3" />
                Profile
              </Link>
              <Link
                to="/settings"
                className="flex items-center px-3 py-2 rounded-md text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Settings className="h-5 w-5 mr-3" />
                Settings
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center w-full px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-gray-50"
              >
                <LogOut className="h-5 w-5 mr-3" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
