// frontend/src/components/common/Sidebar.js

import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useHealth } from '../../context/HealthContext';
import {
  LayoutDashboard,
  Activity,
  Calendar,
  FileText,
  Stethoscope,
  Building2,
  Users,
  Settings,
  HelpCircle,
  User,
  Heart,
  Brain,
  TrendingUp,
  Bell,
  Shield,
  CreditCard,
  Download,
  Upload,
  Search,
  Filter,
  BarChart3,
  PieChart,
  LineChart,
  UserPlus,
  CalendarPlus,
  FileTextIcon,
  Ambulance,
  Pill,
  TestTube,
  Microscope,
  Clipboard,
  Phone,
  Mail,
  MapPin,
  Clock,
  Star,
  Award,
  CheckCircle,
  AlertTriangle,
  Info,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  LogOut,
  Menu,
  X
} from 'lucide-react';

const Sidebar = ({ isOpen, setIsOpen, isMobile = false }) => {
  const { user, userType, logout } = useAuth();
  const { healthSummary, notifications } = useHealth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [expandedSections, setExpandedSections] = useState({
    health: true,
    appointments: true,
    analytics: false,
    management: false
  });

  // Get navigation items based on user type
  const getNavigationItems = () => {
    if (userType === 'user') {
      return [
        {
          section: 'main',
          items: [
            {
              name: 'Dashboard',
              href: '/dashboard',
              icon: LayoutDashboard,
              badge: null,
              description: 'Overview of your health'
            }
          ]
        },
        {
          section: 'health',
          title: 'Health Management',
          collapsible: true,
          items: [
            {
              name: 'Health Records',
              href: '/health',
              icon: FileText,
              badge: null,
              description: 'Track your vital signs'
            },
            {
              name: 'AI Doctor',
              href: '/ai-doctor',
              icon: Brain,
              badge: 'AI',
              description: 'Get AI-powered health insights'
            },
            {
              name: 'Health Trends',
              href: '/health/trends',
              icon: TrendingUp,
              badge: null,
              description: 'View health analytics'
            },
            {
              name: 'Medications',
              href: '/medications',
              icon: Pill,
              badge: null,
              description: 'Manage your medications'
            }
          ]
        },
        {
          section: 'appointments',
          title: 'Appointments',
          collapsible: true,
          items: [
            {
              name: 'My Appointments',
              href: '/appointments',
              icon: Calendar,
              badge: getUpcomingAppointmentsCount(),
              description: 'View and manage appointments'
            },
            {
              name: 'Book Appointment',
              href: '/appointments/book',
              icon: CalendarPlus,
              badge: null,
              description: 'Schedule new appointment'
            },
            {
              name: 'Find Hospitals',
              href: '/hospitals',
              icon: Building2,
              badge: null,
              description: 'Find nearby hospitals'
            },
            {
              name: 'Emergency',
              href: '/emergency',
              icon: Ambulance,
              badge: null,
              description: 'Emergency services',
              highlight: true
            }
          ]
        },
        {
          section: 'account',
          title: 'Account',
          collapsible: false,
          items: [
            {
              name: 'Profile',
              href: '/profile',
              icon: User,
              badge: null,
              description: 'Manage your profile'
            },
            {
              name: 'Notifications',
              href: '/notifications',
              icon: Bell,
              badge: getUnreadNotificationsCount(),
              description: 'View notifications'
            },
            {
              name: 'Privacy',
              href: '/privacy',
              icon: Shield,
              badge: null,
              description: 'Privacy settings'
            },
            {
              name: 'Billing',
              href: '/billing',
              icon: CreditCard,
              badge: null,
              description: 'Payment and billing'
            }
          ]
        }
      ];
    } else if (userType === 'hospital') {
      return [
        {
          section: 'main',
          items: [
            {
              name: 'Dashboard',
              href: '/hospital/dashboard',
              icon: LayoutDashboard,
              badge: null,
              description: 'Hospital overview'
            }
          ]
        },
        {
          section: 'appointments',
          title: 'Appointment Management',
          collapsible: true,
          items: [
            {
              name: 'All Appointments',
              href: '/hospital/appointments',
              icon: Calendar,
              badge: getTodaysAppointmentsCount(),
              description: 'Manage all appointments'
            },
            {
              name: 'Schedule',
              href: '/hospital/schedule',
              icon: Clock,
              badge: null,
              description: 'Doctor schedules'
            },
            {
              name: 'Emergency Queue',
              href: '/hospital/emergency',
              icon: Ambulance,
              badge: getEmergencyCount(),
              description: 'Emergency appointments',
              highlight: true
            }
          ]
        },
        {
          section: 'management',
          title: 'Hospital Management',
          collapsible: true,
          items: [
            {
              name: 'Doctors',
              href: '/hospital/doctors',
              icon: Stethoscope,
              badge: null,
              description: 'Manage medical staff'
            },
            {
              name: 'Patients',
              href: '/hospital/patients',
              icon: Users,
              badge: null,
              description: 'Patient records'
            },
            {
              name: 'Departments',
              href: '/hospital/departments',
              icon: Building2,
              badge: null,
              description: 'Hospital departments'
            },
            {
              name: 'Resources',
              href: '/hospital/resources',
              icon: TestTube,
              badge: null,
              description: 'Equipment and resources'
            }
          ]
        },
        {
          section: 'analytics',
          title: 'Analytics & Reports',
          collapsible: true,
          items: [
            {
              name: 'Analytics',
              href: '/hospital/analytics',
              icon: BarChart3,
              badge: null,
              description: 'Hospital analytics'
            },
            {
              name: 'Reports',
              href: '/hospital/reports',
              icon: FileTextIcon,
              badge: null,
              description: 'Generate reports'
            },
            {
              name: 'Performance',
              href: '/hospital/performance',
              icon: TrendingUp,
              badge: null,
              description: 'Performance metrics'
            }
          ]
        },
        {
          section: 'account',
          title: 'Hospital Settings',
          collapsible: false,
          items: [
            {
              name: 'Hospital Profile',
              href: '/hospital/profile',
              icon: Building2,
              badge: null,
              description: 'Hospital information'
            },
            {
              name: 'Settings',
              href: '/hospital/settings',
              icon: Settings,
              badge: null,
              description: 'Hospital settings'
            },
            {
              name: 'Support',
              href: '/hospital/support',
              icon: HelpCircle,
              badge: null,
              description: 'Get support'
            }
          ]
        }
      ];
    }

    return [];
  };

  // Helper functions for badges
  function getUpcomingAppointmentsCount() {
    // This would come from your context or API
    return 3; // Mock data
  }

  function getUnreadNotificationsCount() {
    return notifications?.filter(n => !n.read)?.length || 0;
  }

  function getTodaysAppointmentsCount() {
    // This would come from your context or API
    return 12; // Mock data
  }

  function getEmergencyCount() {
    // This would come from your context or API
    return 2; // Mock data
  }

  const navigationSections = getNavigationItems();

  // Toggle section expansion
  const toggleSection = (sectionKey) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionKey]: !prev[sectionKey]
    }));
  };

  // Check if current path matches item
  const isActiveItem = (href) => {
    return location.pathname === href || 
           (href !== '/dashboard' && location.pathname.startsWith(href));
  };

  // Handle logout
  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Render navigation item
  const renderNavigationItem = (item, sectionKey) => {
    const isActive = isActiveItem(item.href);
    
    return (
      <Link
        key={item.href}
        to={item.href}
        className={`group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
          isActive
            ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-600'
            : item.highlight
            ? 'text-red-600 hover:bg-red-50 hover:text-red-700'
            : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
        } ${!isOpen && !isMobile ? 'justify-center px-2' : ''}`}
        title={!isOpen && !isMobile ? item.name : ''}
      >
        <item.icon 
          className={`flex-shrink-0 h-5 w-5 ${
            isActive 
              ? 'text-blue-600' 
              : item.highlight
              ? 'text-red-500'
              : 'text-gray-400 group-hover:text-gray-600'
          } ${!isOpen && !isMobile ? '' : 'mr-3'}`} 
        />
        
        {(isOpen || isMobile) && (
          <>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="truncate">{item.name}</span>
                {item.badge && (
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    item.badge === 'AI' 
                      ? 'bg-purple-100 text-purple-800'
                      : isActive
                      ? 'bg-blue-200 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </div>
              {item.description && (
                <p className="text-xs text-gray-500 mt-1 truncate">
                  {item.description}
                </p>
              )}
            </div>
          </>
        )}
      </Link>
    );
  };

  // Render section
  const renderSection = (section) => {
    const isExpanded = expandedSections[section.section];
    
    return (
      <div key={section.section} className="mb-6">
        {section.title && (isOpen || isMobile) && (
          <div className="px-3 mb-2">
            {section.collapsible ? (
              <button
                onClick={() => toggleSection(section.section)}
                className="flex items-center w-full text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-gray-700 transition-colors duration-200"
              >
                <span className="flex-1 text-left">{section.title}</span>
                {isExpanded ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            ) : (
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {section.title}
              </div>
            )}
          </div>
        )}
        
        <div className={`space-y-1 ${
          section.collapsible && !isExpanded && (isOpen || isMobile) ? 'hidden' : ''
        }`}>
          {section.items.map(item => renderNavigationItem(item, section.section))}
        </div>
      </div>
    );
  };

  // Health status widget for users
  const renderHealthStatus = () => {
    if (userType !== 'user' || !healthSummary || (!isOpen && !isMobile)) return null;

    const getHealthColor = (score) => {
      if (score >= 80) return 'text-green-600';
      if (score >= 60) return 'text-yellow-600';
      return 'text-red-600';
    };

    const getHealthBg = (score) => {
      if (score >= 80) return 'bg-green-50 border-green-200';
      if (score >= 60) return 'bg-yellow-50 border-yellow-200';
      return 'bg-red-50 border-red-200';
    };

    return (
      <div className={`mx-3 mb-6 p-3 rounded-lg border ${getHealthBg(healthSummary.healthScore)}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center">
            <Heart className={`h-4 w-4 ${getHealthColor(healthSummary.healthScore)} mr-2`} />
            <span className="text-sm font-medium text-gray-900">Health Score</span>
          </div>
          <span className={`text-lg font-bold ${getHealthColor(healthSummary.healthScore)}`}>
            {healthSummary.healthScore || '--'}
          </span>
        </div>
        
        {healthSummary.lastRecordDate && (
          <div className="flex items-center text-xs text-gray-600">
            <Clock className="h-3 w-3 mr-1" />
            <span>Updated {new Date(healthSummary.lastRecordDate).toLocaleDateString()}</span>
          </div>
        )}

        {healthSummary.alerts && healthSummary.alerts.length > 0 && (
          <div className="mt-2 flex items-center text-xs text-orange-600">
            <AlertTriangle className="h-3 w-3 mr-1" />
            <span>{healthSummary.alerts.length} alert(s)</span>
          </div>
        )}
      </div>
    );
  };

  // Quick actions for hospitals
  const renderQuickActions = () => {
    if (userType !== 'hospital' || (!isOpen && !isMobile)) return null;

    const quickActions = [
      { name: 'Add Patient', href: '/hospital/patients/add', icon: UserPlus },
      { name: 'Emergency Alert', href: '/hospital/emergency/alert', icon: Ambulance },
      { name: 'Quick Report', href: '/hospital/reports/quick', icon: FileTextIcon }
    ];

    return (
      <div className="mx-3 mb-6">
        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 px-3">
          Quick Actions
        </div>
        <div className="space-y-1">
          {quickActions.map(action => (
            <Link
              key={action.href}
              to={action.href}
              className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors duration-200"
            >
              <action.icon className="h-4 w-4 mr-3 text-gray-400" />
              {action.name}
            </Link>
          ))}
        </div>
      </div>
    );
  };

  if (!user) return null;

  return (
    <>
      {/* Overlay for mobile */}
      {isMobile && isOpen && (
        <div 
          className="fixed inset-0 bg-gray-600 bg-opacity-50 z-20 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        ${isMobile ? 'fixed' : 'sticky'} top-0 z-30
        ${isOpen ? 'w-64' : 'w-16'} 
        ${isMobile && !isOpen ? '-translate-x-full' : 'translate-x-0'}
        h-screen bg-white border-r border-gray-200 transition-all duration-300 ease-in-out
        flex flex-col
      `}>
        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b border-gray-200 ${
          !isOpen && !isMobile ? 'px-2' : ''
        }`}>
          {(isOpen || isMobile) && (
            <div className="flex items-center space-x-2">
              <Heart className="h-6 w-6 text-blue-600" />
              <span className="text-lg font-bold text-gray-900">HealthcareAI</span>
            </div>
          )}
          
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`p-1.5 rounded-lg hover:bg-gray-100 transition-colors duration-200 ${
              !isOpen && !isMobile ? 'w-full flex justify-center' : ''
            }`}
          >
            {isOpen ? (
              <ChevronLeft className="h-5 w-5 text-gray-600" />
            ) : (
              <ChevronRight className="h-5 w-5 text-gray-600" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-4">
          {/* Health Status Widget */}
          {renderHealthStatus()}

          {/* Quick Actions */}
          {renderQuickActions()}

          {/* Navigation Sections */}
          <nav className="px-2">
            {navigationSections.map(renderSection)}
          </nav>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-4">
          {(isOpen || isMobile) && (
            <div className="space-y-2">
              <Link
                to="/help"
                className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors duration-200"
              >
                <HelpCircle className="h-4 w-4 mr-3 text-gray-400" />
                Help & Support
              </Link>
              
              <Link
                to="/settings"
                className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors duration-200"
              >
                <Settings className="h-4 w-4 mr-3 text-gray-400" />
                Settings
              </Link>

              <button
                onClick={handleLogout}
                className="flex items-center w-full px-3 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 hover:text-red-700 transition-colors duration-200"
              >
                <LogOut className="h-4 w-4 mr-3 text-red-500" />
                Sign Out
              </button>
            </div>
          )}

          {(!isOpen && !isMobile) && (
            <div className="space-y-2">
              <Link
                to="/help"
                className="flex justify-center p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                title="Help & Support"
              >
                <HelpCircle className="h-5 w-5" />
              </Link>
              
              <Link
                to="/settings"
                className="flex justify-center p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                title="Settings"
              >
                <Settings className="h-5 w-5" />
              </Link>

              <button
                onClick={handleLogout}
                className="flex justify-center w-full p-2 text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50 transition-colors duration-200"
                title="Sign Out"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;
