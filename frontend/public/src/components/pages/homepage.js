import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { 
  FaStethoscope, 
  FaRobot, 
  FaHeartbeat, 
  FaCalendarAlt,
  FaHospital,
  FaUserMd,
  FaShieldAlt,
  FaClock,
  FaChartLine,
  FaMobile,
  FaGlobe,
  FaAward,
  FaStar,
  FaQuoteLeft,
  FaPlay,
  FaArrowRight,
  FaCheckCircle,
  FaTint,
  FaThermometerHalf,
  FaPills,
  FaEye,
  FaBrain,
  FaHandHoldingHeart,
  FaUsers,
  FaLock,
  FaCloud,
  FaRocket,
  FaLightbulb,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt
} from 'react-icons/fa';
import { formatDate } from '../utils/helpers';
import { FEATURE_FLAGS } from '../utils/constants';

// Hero Section Component
const HeroSection = () => {
  const { isAuthenticated, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [currentSlide, setCurrentSlide] = useState(0);

  const heroSlides = [
    {
      title: "AI-Powered Healthcare at Your Fingertips",
      subtitle: "Monitor your health, consult with AI doctors, and book appointments seamlessly",
      image: "/images/hero-ai-doctor.jpg",
      cta: "Get Started Today",
      features: ["24/7 AI Consultations", "Real-time Health Monitoring", "Smart Diagnostics"]
    },
    {
      title: "Track Your Health Journey",
      subtitle: "Monitor blood pressure, heart rate, and vital signs with intelligent analytics",
      image: "/images/hero-health-tracking.jpg",
      cta: "Start Tracking",
      features: ["Blood Pressure Monitoring", "Health Analytics", "Personalized Insights"]
    },
    {
      title: "Connect with Healthcare Providers",
      subtitle: "Find nearby hospitals, book appointments, and manage your healthcare network",
      image: "/images/hero-hospitals.jpg",
      cta: "Find Hospitals",
      features: ["Hospital Network", "Easy Appointments", "Digital Health Records"]
    }
  ];

  useEffect(() => {
    const slideInterval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);

    return () => clearInterval(slideInterval);
  }, []);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate(user?.userType === 'hospital' ? '/hospital/dashboard' : '/user/dashboard');
    } else {
      navigate('/user/register');
    }
  };

  return (
    <section className="relative bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white overflow-hidden">
      {/* Background Animation */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-black opacity-20"></div>
        <div className="absolute inset-0">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute bg-white opacity-10 rounded-full animate-pulse"
              style={{
                width: Math.random() * 4 + 2 + 'px',
                height: Math.random() * 4 + 2 + 'px',
                left: Math.random() * 100 + '%',
                top: Math.random() * 100 + '%',
                animationDelay: Math.random() * 2 + 's',
                animationDuration: Math.random() * 3 + 2 + 's'
              }}
            />
          ))}
        </div>
      </div>

      <div className="relative container mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center min-h-[600px]">
          {/* Content */}
          <div className="z-10">
            <div className="mb-6">
              <span className="inline-block bg-blue-600 text-blue-100 px-4 py-2 rounded-full text-sm font-medium mb-4">
                🚀 Next-Generation Healthcare Platform
              </span>
            </div>
            
            <h1 className="text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              {heroSlides[currentSlide].title}
            </h1>
            
            <p className="text-xl text-blue-100 mb-8 leading-relaxed">
              {heroSlides[currentSlide].subtitle}
            </p>

            {/* Feature Pills */}
            <div className="flex flex-wrap gap-3 mb-8">
              {heroSlides[currentSlide].features.map((feature, index) => (
                <span
                  key={index}
                  className="bg-white bg-opacity-20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium"
                >
                  <FaCheckCircle className="inline mr-2 text-green-400" />
                  {feature}
                </span>
              ))}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <button
                onClick={handleGetStarted}
                className="bg-white text-blue-900 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-blue-50 transition duration-300 transform hover:scale-105 shadow-lg flex items-center justify-center"
              >
                <FaRocket className="mr-2" />
                {heroSlides[currentSlide].cta}
              </button>
              
              <Link
                to="/about"
                className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white hover:text-blue-900 transition duration-300 flex items-center justify-center"
              >
                <FaPlay className="mr-2" />
                Watch Demo
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-blue-700">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">50K+</div>
                <div className="text-blue-200 text-sm">Active Users</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">500+</div>
                <div className="text-blue-200 text-sm">Partner Hospitals</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">1M+</div>
                <div className="text-blue-200 text-sm">Health Records</div>
              </div>
            </div>
          </div>

          {/* Visual/Image */}
          <div className="relative">
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-2xl p-8 border border-white border-opacity-20">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gradient-to-br from-green-400 to-green-600 p-4 rounded-xl text-center">
                  <FaHeartbeat className="text-2xl mb-2 mx-auto" />
                  <div className="text-sm font-medium">Heart Rate</div>
                  <div className="text-lg font-bold">72 BPM</div>
                </div>
                <div className="bg-gradient-to-br from-blue-400 to-blue-600 p-4 rounded-xl text-center">
                  <FaTint className="text-2xl mb-2 mx-auto" />
                  <div className="text-sm font-medium">Blood Pressure</div>
                  <div className="text-lg font-bold">120/80</div>
                </div>
                <div className="bg-gradient-to-br from-purple-400 to-purple-600 p-4 rounded-xl text-center">
                  <FaBrain className="text-2xl mb-2 mx-auto" />
                  <div className="text-sm font-medium">AI Analysis</div>
                  <div className="text-lg font-bold">Normal</div>
                </div>
                <div className="bg-gradient-to-br from-orange-400 to-orange-600 p-4 rounded-xl text-center">
                  <FaThermometerHalf className="text-2xl mb-2 mx-auto" />
                  <div className="text-sm font-medium">Temperature</div>
                  <div className="text-lg font-bold">98.6°F</div>
                </div>
              </div>
              
              <div className="bg-gradient-to-r from-green-500 to-blue-500 p-4 rounded-xl text-center">
                <div className="flex items-center justify-center mb-2">
                  <FaRobot className="text-2xl mr-2" />
                  <span className="font-bold">AI Health Assistant</span>
                </div>
                <div className="text-sm opacity-90">
                  "Based on your vitals, your health status is excellent. Keep up the good work!"
                </div>
              </div>
            </div>

            {/* Floating Elements */}
            <div className="absolute -top-4 -right-4 bg-green-500 p-3 rounded-full animate-bounce shadow-lg">
              <FaCheckCircle className="text-white text-xl" />
            </div>
            <div className="absolute -bottom-4 -left-4 bg-blue-500 p-3 rounded-full animate-pulse shadow-lg">
              <FaStethoscope className="text-white text-xl" />
            </div>
          </div>
        </div>

        {/* Slide Indicators */}
        <div className="flex justify-center mt-12 space-x-2">
          {heroSlides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                index === currentSlide 
                  ? 'bg-white scale-125' 
                  : 'bg-white bg-opacity-50 hover:bg-opacity-75'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

// Features Section Component
const FeaturesSection = () => {
  const features = [
    {
      icon: FaRobot,
      title: "AI Doctor Consultation",
      description: "Get instant medical advice from our advanced AI system trained on millions of medical cases.",
      color: "blue",
      benefits: ["24/7 Availability", "Instant Responses", "Evidence-Based Advice"],
      enabled: FEATURE_FLAGS.AI_DOCTOR_ENABLED
    },
    {
      icon: FaHeartbeat,
      title: "Health Tracking",
      description: "Monitor your vital signs, track symptoms, and maintain a comprehensive health journal.",
      color: "red",
      benefits: ["Blood Pressure Monitoring", "Symptom Tracking", "Health Analytics"],
      enabled: FEATURE_FLAGS.HEALTH_TRACKING_ENABLED
    },
    {
      icon: FaCalendarAlt,
      title: "Appointment Booking",
      description: "Find and book appointments with healthcare providers in your area with ease.",
      color: "green",
      benefits: ["Easy Scheduling", "Provider Network", "Reminder System"],
      enabled: FEATURE_FLAGS.APPOINTMENT_BOOKING_ENABLED
    },
    {
      icon: FaChartLine,
      title: "Smart Analytics",
      description: "Get personalized health insights and recommendations based on your data patterns.",
      color: "purple",
      benefits: ["Trend Analysis", "Risk Assessment", "Personalized Insights"],
      enabled: true
    },
    {
      icon: FaHospital,
      title: "Hospital Network",
      description: "Access a comprehensive network of healthcare providers and medical facilities.",
      color: "indigo",
      benefits: ["Verified Providers", "Quality Ratings", "Insurance Support"],
      enabled: true
    },
    {
      icon: FaShieldAlt,
      title: "Secure & Private",
      description: "Your health data is protected with enterprise-grade security and HIPAA compliance.",
      color: "gray",
      benefits: ["End-to-End Encryption", "HIPAA Compliant", "Privacy Controls"],
      enabled: true
    }
  ];

  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    red: "from-red-500 to-red-600",
    green: "from-green-500 to-green-600",
    purple: "from-purple-500 to-purple-600",
    indigo: "from-indigo-500 to-indigo-600",
    gray: "from-gray-500 to-gray-600"
  };

  return (
    <section className="py-20 bg-gray-50">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Comprehensive Healthcare Solutions
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Experience the future of healthcare with our AI-powered platform that puts your health first
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className={`bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group ${
                !feature.enabled ? 'opacity-75' : ''
              }`}
            >
              <div className="p-6">
                <div className={`inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r ${colorClasses[feature.color]} rounded-lg text-white mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="text-2xl" />
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {feature.title}
                  {!feature.enabled && (
                    <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                      Coming Soon
                    </span>
                  )}
                </h3>
                
                <p className="text-gray-600 mb-4 leading-relaxed">
                  {feature.description}
                </p>

                <ul className="space-y-2">
                  {feature.benefits.map((benefit, idx) => (
                    <li key={idx} className="flex items-center text-sm text-gray-700">
                      <FaCheckCircle className="text-green-500 mr-2 flex-shrink-0" />
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className={`h-1 bg-gradient-to-r ${colorClasses[feature.color]} transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`}></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// How It Works Section
const HowItWorksSection = () => {
  const steps = [
    {
      step: 1,
      icon: FaUserMd,
      title: "Create Your Profile",
      description: "Sign up and complete your health profile with medical history and preferences",
      details: ["Personal Information", "Medical History", "Health Goals", "Privacy Settings"]
    },
    {
      step: 2,
      icon: FaHeartbeat,
      title: "Track Your Health",
      description: "Monitor vital signs, log symptoms, and record health data using our smart tools",
      details: ["Blood Pressure Monitor", "Symptom Tracker", "Medication Log", "Activity Tracking"]
    },
    {
      step: 3,
      icon: FaBrain,
      title: "AI Analysis",
      description: "Our AI analyzes your data to provide personalized insights and recommendations",
      details: ["Pattern Recognition", "Risk Assessment", "Health Predictions", "Personalized Tips"]
    },
    {
      step: 4,
      icon: FaHospital,
      title: "Connect with Care",
      description: "Book appointments, consult with doctors, and manage your healthcare journey",
      details: ["Find Providers", "Schedule Appointments", "Virtual Consultations", "Care Coordination"]
    }
  ];

  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            How It Works
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get started with your personalized healthcare journey in just four simple steps
          </p>
        </div>

        <div className="relative">
          {/* Connection Lines */}
          <div className="hidden lg:block absolute top-24 left-0 right-0">
            <div className="flex justify-center">
              <div className="w-3/4 h-0.5 bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200"></div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="relative text-center group">
                {/* Step Number */}
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm z-10">
                  {step.step}
                </div>

                {/* Card */}
                <div className="bg-gray-50 rounded-xl p-6 pt-8 hover:bg-white hover:shadow-lg transition-all duration-300 border border-gray-100 group-hover:border-blue-200">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg text-white mb-4 group-hover:scale-110 transition-transform duration-300">
                    <step.icon className="text-2xl" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    {step.title}
                  </h3>
                  
                  <p className="text-gray-600 mb-4">
                    {step.description}
                  </p>

                  <ul className="space-y-2 text-sm">
                    {step.details.map((detail, idx) => (
                      <li key={idx} className="flex items-center justify-center text-gray-700">
                        <FaCheckCircle className="text-green-500 mr-2 text-xs" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Arrow */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-24 -right-4 text-blue-400">
                    <FaArrowRight className="text-2xl" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

// Testimonials Section
const TestimonialsSection = () => {
  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Patient",
      location: "New York",
      avatar: "/images/avatars/sarah.jpg",
      rating: 5,
      testimonial: "The AI doctor feature has been a game-changer for me. I can get medical advice anytime, and the blood pressure monitoring helps me stay on top of my hypertension.",
      healthImprovement: "Blood pressure normalized in 3 months"
    },
    {
      name: "Dr. Michael Chen",
      role: "Cardiologist",
      location: "California",
      avatar: "/images/avatars/dr-chen.jpg",
      rating: 5,
      testimonial: "As a healthcare provider, I'm impressed by the platform's accuracy and the quality of health data patients bring to appointments. It's revolutionizing patient care.",
      healthImprovement: "Improved patient outcomes by 40%"
    },
    {
      name: "Emily Rodriguez",
      role: "Diabetes Patient",
      location: "Texas",
      avatar: "/images/avatars/emily.jpg",
      rating: 5,
      testimonial: "Managing my diabetes has never been easier. The platform tracks my blood sugar, reminds me about medications, and the AI provides helpful lifestyle tips.",
      healthImprovement: "HbA1c reduced from 8.2% to 6.8%"
    },
    {
      name: "James Wilson",
      role: "Senior Patient",
      location: "Florida",
      avatar: "/images/avatars/james.jpg",
      rating: 5,
      testimonial: "At 68, I thought technology would be complicated, but this platform is so user-friendly. The appointment booking feature saves me so much time.",
      healthImprovement: "Reduced emergency visits by 60%"
    }
  ];

  const [currentTestimonial, setCurrentTestimonial] = useState(0);

  useEffect(() => {
    const testimonialInterval = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 6000);

    return () => clearInterval(testimonialInterval);
  }, []);

  return (
    <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">
            What Our Users Say
          </h2>
          <p className="text-xl text-blue-100 max-w-3xl mx-auto">
            Join thousands of satisfied users who have transformed their healthcare experience
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="relative bg-white bg-opacity-10 backdrop-blur-sm rounded-2xl p-8 border border-white border-opacity-20">
            <FaQuoteLeft className="text-4xl text-blue-300 mb-6" />
            
            <div className="mb-8">
              <p className="text-lg leading-relaxed mb-6">
                "{testimonials[currentTestimonial].testimonial}"
              </p>
              
              <div className="bg-green-500 bg-opacity-20 border border-green-400 rounded-lg p-4 mb-6">
                <div className="flex items-center text-green-300">
                  <FaChartLine className="mr-2" />
                  <span className="font-medium">Health Improvement:</span>
                </div>
                <div className="text-green-100 mt-1">
                  {testimonials[currentTestimonial].healthImprovement}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-xl font-bold mr-4">
                  {testimonials[currentTestimonial].name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <div className="font-bold text-lg">
                    {testimonials[currentTestimonial].name}
                  </div>
                  <div className="text-blue-200">
                    {testimonials[currentTestimonial].role} • {testimonials[currentTestimonial].location}
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-1">
                {[...Array(testimonials[currentTestimonial].rating)].map((_, i) => (
                  <FaStar key={i} className="text-yellow-400 text-xl" />
                ))}
              </div>
            </div>
          </div>

          {/* Testimonial Indicators */}
          <div className="flex justify-center mt-8 space-x-2">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentTestimonial(index)}
                className={`w-3 h-3 rounded-full transition-all duration-300 ${
                  index === currentTestimonial 
                    ? 'bg-white scale-125' 
                    : 'bg-white bg-opacity-50 hover:bg-opacity-75'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-16 pt-16 border-t border-white border-opacity-20">
          <div className="text-center">
            <div className="text-3xl font-bold text-green-400 mb-2">98%</div>
            <div className="text-blue-100">User Satisfaction</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-400 mb-2">50K+</div>
            <div className="text-blue-100">Active Users</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-400 mb-2">1M+</div>
            <div className="text-blue-100">Health Records</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-400 mb-2">24/7</div>
            <div className="text-blue-100">AI Support</div>
          </div>
        </div>
      </div>
    </section>
  );
};

// Pricing Section
const PricingSection = () => {
  const plans = [
    {
      name: "Basic",
      price: "Free",
      period: "",
      description: "Perfect for individuals starting their health journey",
      features: [
        "Basic health tracking",
        "Blood pressure monitoring",
        "Symptom logging",
        "Monthly health reports",
        "Community support"
      ],
      limitations: [
        "Limited AI consultations (3/month)",
        "Basic analytics only",
        "No priority support"
      ],
      cta: "Get Started Free",
      popular: false,
      color: "gray"
    },
    {
      name: "Premium",
      price: "$19",
      period: "/month",
      description: "Comprehensive healthcare management for serious users",
      features: [
        "Unlimited AI consultations",
        "Advanced health analytics",
        "Personalized recommendations",
        "Priority appointment booking",
        "Medication tracking",
        "Family health management",
        "24/7 priority support",
        "Integration with wearables"
      ],
      limitations: [],
      cta: "Start Premium Trial",
      popular: true,
      color: "blue"
    },
    {
      name: "Family",
      price: "$39",
      period: "/month",
      description: "Perfect for families managing multiple health profiles",
      features: [
        "Everything in Premium",
        "Up to 6 family members",
        "Family health dashboard",
        "Shared appointment calendar",
        "Emergency contact system",
        "Bulk medication reminders",
        "Family health insights",
        "Dedicated family coordinator"
      ],
      limitations: [],
      cta: "Choose Family Plan",
      popular: false,
      color: "green"
    }
  ];

  return (
    <section className="py-20 bg-gray-50">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Choose Your Health Plan
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Select the perfect plan for your healthcare needs. Start free and upgrade anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden ${
                plan.popular ? 'ring-4 ring-blue-500 ring-opacity-50 transform scale-105' : ''
              }`}
            >
              {plan.popular && (
                <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-center py-2 text-sm font-medium">
                  ⭐ Most Popular
                </div>
              )}

              <div className={`p-8 ${plan.popular ? 'pt-12' : ''}`}>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {plan.name}
                </h3>
                
                <div className="mb-4">
                  <span className="text-4xl font-bold text-gray-900">
                    {plan.price}
                  </span>
                  <span className="text-gray-600">
                    {plan.period}
                  </span>
                </div>
                
                <p className="text-gray-600 mb-6">
                  {plan.description}
                </p>

                <button className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors duration-200 mb-8 ${
                  plan.popular
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-900 text-white hover:bg-gray-800'
                }`}>
                  {plan.cta}
                </button>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">Features included:</h4>
                    <ul className="space-y-2">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start text-sm text-gray-700">
                          <FaCheckCircle className="text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {plan.limitations.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3">Limitations:</h4>
                      <ul className="space-y-2">
                        {plan.limitations.map((limitation, idx) => (
                          <li key={idx} className="flex items-start text-sm text-gray-500">
                            <FaTimes className="text-red-400 mr-2 mt-0.5 flex-shrink-0" />
                            {limitation}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Trust Indicators */}
        <div className="text-center mt-16">
          <div className="flex items-center justify-center space-x-8 text-gray-500 mb-8">
            <div className="flex items-center">
              <FaLock className="mr-2" />
              <span>HIPAA Compliant</span>
            </div>
            <div className="flex items-center">
              <FaShieldAlt className="mr-2" />
              <span>SOC 2 Certified</span>
            </div>
            <div className="flex items-center">
              <FaAward className="mr-2" />
              <span>FDA Approved</span>
            </div>
          </div>
          
          <p className="text-sm text-gray-600">
            All plans include enterprise-grade security, data encryption, and HIPAA compliance.
            Cancel anytime with full data export.
          </p>
        </div>
      </div>
    </section>
  );
};

// Call to Action Section
const CTASection = () => {
  const { isAuthenticated, user } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate(user?.userType === 'hospital' ? '/hospital/dashboard' : '/user/dashboard');
    } else {
      navigate('/user/register');
    }
  };

  const handleHospitalSignup = () => {
    navigate('/hospital/register');
  };

  return (
    <section className="py-20 bg-gradient-to-r from-indigo-600 to-purple-700 text-white relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 left-10 w-20 h-20 bg-white rounded-full animate-pulse"></div>
        <div className="absolute top-32 right-20 w-16 h-16 bg-white rounded-full animate-pulse animation-delay-1000"></div>
        <div className="absolute bottom-20 left-32 w-12 h-12 bg-white rounded-full animate-pulse animation-delay-2000"></div>
        <div className="absolute bottom-32 right-10 w-24 h-24 bg-white rounded-full animate-pulse animation-delay-500"></div>
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Ready to Transform Your Healthcare?
          </h2>
          <p className="text-xl text-indigo-100 mb-8 leading-relaxed">
            Join thousands of users who have already improved their health with our AI-powered platform. 
            Start your journey today with a free account.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <button
              onClick={handleGetStarted}
              className="bg-white text-indigo-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-indigo-50 transition duration-300 transform hover:scale-105 shadow-lg flex items-center justify-center"
            >
              <FaRocket className="mr-2" />
              {isAuthenticated ? 'Go to Dashboard' : 'Start Free Today'}
            </button>
            
            <button
              onClick={handleHospitalSignup}
              className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white hover:text-indigo-600 transition duration-300 flex items-center justify-center"
            >
              <FaHospital className="mr-2" />
              Hospital Partnership
            </button>
          </div>

          {/* Trust Elements */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white bg-opacity-20 rounded-full mb-4">
                <FaUsers className="text-2xl" />
              </div>
              <h3 className="text-lg font-semibold mb-2">50,000+ Users</h3>
              <p className="text-indigo-200">Trust our platform for their healthcare needs</p>
            </div>
            
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white bg-opacity-20 rounded-full mb-4">
                <FaShieldAlt className="text-2xl" />
              </div>
              <h3 className="text-lg font-semibold mb-2">HIPAA Compliant</h3>
              <p className="text-indigo-200">Your health data is secure and private</p>
            </div>
            
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white bg-opacity-20 rounded-full mb-4">
                <FaClock className="text-2xl" />
              </div>
              <h3 className="text-lg font-semibold mb-2">24/7 Support</h3>
              <p className="text-indigo-200">Get help whenever you need it</p>
            </div>
          </div>

                    <p className="text-sm text-indigo-200">
            No credit card required • Free forever plan available • Cancel anytime
          </p>
        </div>
      </div>
    </section>
  );
};

// FAQ Section
const FAQSection = () => {
  const [openFAQ, setOpenFAQ] = useState(null);

  const faqs = [
    {
      question: "How accurate is the AI doctor consultation?",
      answer: "Our AI system is trained on millions of medical cases and peer-reviewed research. While highly accurate for common conditions and general health guidance, it's designed to complement, not replace, professional medical advice. For serious symptoms or emergencies, we always recommend consulting with a healthcare provider."
    },
    {
      question: "Is my health data secure and private?",
      answer: "Absolutely. We use enterprise-grade encryption and are fully HIPAA compliant. Your data is encrypted both in transit and at rest. We never sell your personal health information, and you maintain full control over who can access your data."
    },
    {
      question: "Can I connect my wearable devices?",
      answer: "Yes! We integrate with popular fitness trackers and health devices including Apple Health, Google Fit, Fitbit, and many others. This allows for seamless automatic tracking of your vital signs and activity data."
    },
    {
      question: "How does the appointment booking system work?",
      answer: "Our platform connects with a network of verified healthcare providers in your area. You can search by specialty, location, insurance acceptance, and availability. Book appointments directly through the platform with instant confirmation."
    },
    {
      question: "What happens if I need emergency care?",
      answer: "Our AI can help assess the urgency of your symptoms and recommend appropriate care levels. For true emergencies, we'll direct you to call 911 or visit the nearest emergency room. We also maintain your emergency contact information and medical history for quick access."
    },
    {
      question: "Can I use this for my family members?",
      answer: "Yes, our Family plan allows you to manage health profiles for up to 6 family members from one account. Each member maintains their privacy while allowing you to coordinate care, appointments, and emergency information."
    },
    {
      question: "How does the blood pressure monitoring work?",
      answer: "You can manually input readings from your home blood pressure monitor, or connect compatible smart BP monitors for automatic syncing. Our AI analyzes trends and provides insights about your cardiovascular health over time."
    },
    {
      question: "What if I'm not satisfied with the service?",
      answer: "We offer a 30-day money-back guarantee for all paid plans. You can also downgrade to our free plan at any time. If you decide to leave, we provide full data export in standard formats."
    }
  ];

  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get answers to common questions about our healthcare platform
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          {faqs.map((faq, index) => (
            <div key={index} className="border border-gray-200 rounded-lg mb-4 overflow-hidden">
              <button
                className="w-full px-6 py-4 text-left bg-gray-50 hover:bg-gray-100 focus:bg-gray-100 focus:outline-none transition-colors duration-200 flex items-center justify-between"
                onClick={() => setOpenFAQ(openFAQ === index ? null : index)}
              >
                <span className="font-semibold text-gray-900 pr-4">
                  {faq.question}
                </span>
                <div className={`transform transition-transform duration-200 ${
                  openFAQ === index ? 'rotate-180' : ''
                }`}>
                  <svg className="w-5 h-5 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>
              
              {openFAQ === index && (
                <div className="px-6 py-4 bg-white border-t border-gray-200">
                  <p className="text-gray-700 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-gray-600 mb-4">
            Can't find what you're looking for?
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition duration-200"
          >
            <FaEnvelope className="mr-2" />
            Contact Support
          </Link>
        </div>
      </div>
    </section>
  );
};

// Footer Component
const Footer = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    platform: [
      { name: "Features", href: "/#features" },
      { name: "How It Works", href: "/#how-it-works" },
      { name: "Pricing", href: "/#pricing" },
      { name: "Security", href: "/security" },
      { name: "API", href: "/api" }
    ],
    healthcare: [
      { name: "AI Doctor", href: "/ai-doctor" },
      { name: "Health Tracking", href: "/health-tracker" },
      { name: "Find Hospitals", href: "/hospitals" },
      { name: "Appointments", href: "/appointments" },
      { name: "Health Records", href: "/records" }
    ],
    support: [
      { name: "Help Center", href: "/help" },
      { name: "Contact Us", href: "/contact" },
      { name: "System Status", href: "/status" },
      { name: "Community", href: "/community" },
      { name: "Blog", href: "/blog" }
    ],
    legal: [
      { name: "Privacy Policy", href: "/privacy" },
      { name: "Terms of Service", href: "/terms" },
      { name: "HIPAA Compliance", href: "/hipaa" },
      { name: "Cookie Policy", href: "/cookies" },
      { name: "Accessibility", href: "/accessibility" }
    ]
  };

  return (
    <footer className="bg-gray-900 text-white">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
          {/* Brand Section */}
          <div className="lg:col-span-2">
            <div className="flex items-center mb-4">
              <div className="bg-blue-600 p-2 rounded-lg mr-3">
                <FaStethoscope className="text-xl text-white" />
              </div>
              <span className="text-xl font-bold">HealthAI</span>
            </div>
            <p className="text-gray-300 mb-6 leading-relaxed">
              Revolutionizing healthcare with AI-powered solutions. Monitor your health, 
              get expert advice, and manage your wellness journey all in one platform.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-blue-600 transition duration-200">
                <FaGlobe className="text-white" />
              </a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-blue-600 transition duration-200">
                <FaEnvelope className="text-white" />
              </a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-blue-600 transition duration-200">
                <FaPhone className="text-white" />
              </a>
            </div>
          </div>

          {/* Links Sections */}
          <div>
            <h3 className="font-semibold mb-4 text-gray-100">Platform</h3>
            <ul className="space-y-2">
              {footerLinks.platform.map((link, index) => (
                <li key={index}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white transition duration-200 text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-gray-100">Healthcare</h3>
            <ul className="space-y-2">
              {footerLinks.healthcare.map((link, index) => (
                <li key={index}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white transition duration-200 text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-gray-100">Support</h3>
            <ul className="space-y-2">
              {footerLinks.support.map((link, index) => (
                <li key={index}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white transition duration-200 text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-gray-100">Legal</h3>
            <ul className="space-y-2">
              {footerLinks.legal.map((link, index) => (
                <li key={index}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white transition duration-200 text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Newsletter Signup */}
        <div className="border-t border-gray-800 pt-8 mt-12">
          <div className="flex flex-col lg:flex-row items-center justify-between">
            <div className="mb-6 lg:mb-0">
              <h3 className="text-lg font-semibold mb-2">Stay Updated</h3>
              <p className="text-gray-400 text-sm">
                Get the latest health tips and platform updates delivered to your inbox.
              </p>
            </div>
            <div className="flex w-full lg:w-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 lg:w-64 px-4 py-2 bg-gray-800 border border-gray-700 rounded-l-lg focus:outline-none focus:border-blue-500 text-white placeholder-gray-400"
              />
              <button className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-r-lg font-semibold transition duration-200">
                Subscribe
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8 mt-8">
          <div className="flex flex-col lg:flex-row items-center justify-between">
            <div className="text-gray-400 text-sm mb-4 lg:mb-0">
              © {currentYear} HealthAI Platform. All rights reserved.
            </div>
            <div className="flex items-center space-x-6 text-sm text-gray-400">
              <div className="flex items-center">
                <FaLock className="mr-1" />
                <span>HIPAA Compliant</span>
              </div>
              <div className="flex items-center">
                <FaShieldAlt className="mr-1" />
                <span>SOC 2 Certified</span>
              </div>
              <div className="flex items-center">
                <FaAward className="mr-1" />
                <span>FDA Approved</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

// Main HomePage Component
const HomePage = () => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading time for better UX
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-indigo-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white mb-6"></div>
          <h2 className="text-2xl font-semibold text-white mb-2">Loading HealthAI Platform</h2>
          <p className="text-blue-200">Preparing your healthcare experience...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="HomePage">
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <TestimonialsSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
      <Footer />
    </div>
  );
};

export default HomePage;
