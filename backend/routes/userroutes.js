# User Routes - Complete Implementation

Here's the complete implementation for user routes with comprehensive functionality:

```javascript
// backend/routes/userRoutes.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const HealthRecord = require('../models/HealthRecord');
const Appointment = require('../models/Appointment');
const Hospital = require('../models/Hospital');
const ConsultationLog = require('../models/ConsultationLog');
const { authenticateUser } = require('../middleware/auth');
const emailService = require('../services/emailService');
const appointmentService = require('../services/appointmentService');
const geminiAI = require('../services/geminiAIService');
const logger = require('../utils/logger');

const router = express.Router();

// User registration validation
const userRegistrationValidation = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters')
    .matches(/^[A-Za-z\s]+$/)
    .withMessage('First name can only contain letters and spaces'),
  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Last name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[A-Za-z\s]+$/)
    .withMessage('Last name can only contain letters and spaces'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain uppercase, lowercase, number and special character'),
  body('phone')
    .matches(/^\+?[1-9]\d{1,14}$/)
    .withMessage('Valid phone number is required'),
  body('dateOfBirth')
    .isISO8601()
    .withMessage('Valid date of birth is required')
    .custom((value) => {
      const birthDate = new Date(value);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      if (age < 13 || age > 120) {
        throw new Error('Age must be between 13 and 120 years');
      }
      return true;
    }),
  body('gender')
    .isIn(['male', 'female', 'other', 'prefer_not_to_say'])
    .withMessage('Valid gender is required')
];

// User Registration
router.post('/register', userRegistrationValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      dateOfBirth,
      gender,
      address,
      emergencyContacts,
      medicalHistory,
      allergies,
      currentMedications
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { phone }]
    });

    if (existingUser) {
      return res.status(400).json({
        message: existingUser.email === email 
          ? 'User with this email already exists'
          : 'User with this phone number already exists'
      });
    }

    // Process location if provided
    let processedLocation = null;
    if (address) {
      processedLocation = {
        address,
        coordinates: await geocodeAddress(address),
        timezone: await getTimezone(address)
      };
    }

    // Create user
    const user = new User({
      firstName,
      lastName,
      email,
      password,
      phone,
      dateOfBirth: new Date(dateOfBirth),
      gender,
      location: processedLocation,
      emergencyContacts: emergencyContacts || [],
      medicalHistory: medicalHistory || [],
      allergies: allergies || [],
      currentMedications: currentMedications || [],
      isVerified: false
    });

    await user.save();

    // Generate verification token
    const verificationToken = user.generateVerificationToken();
    await user.save();

    // Send welcome email with verification
    await emailService.sendEmail({
      to: user.email,
      subject: 'Welcome to Healthcare AI Platform - Verify Your Email',
      template: 'user-welcome',
      data: {
        firstName: user.firstName,
        verificationToken,
        verificationUrl: `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`
      }
    });

    // Generate JWT token (limited access until verified)
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        type: 'user',
        verified: false
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully. Please check your email to verify your account.',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isVerified: user.isVerified,
        profileCompletion: calculateProfileCompletion(user)
      },
      token,
      next_steps: [
        'Verify your email address',
        'Complete your health profile',
        'Set up emergency contacts',
        'Start tracking your health data'
      ]
    });

  } catch (error) {
    logger.error('User registration error:', error);
    res.status(500).json({
      message: 'Registration failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Email Verification
router.post('/verify-email', [
  body('token').notEmpty().withMessage('Verification token is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { token } = req.body;

    const user = await User.findOne({
      verificationToken: token,
      verificationTokenExpiry: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired verification token'
      });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiry = undefined;
    await user.save();

    // Send welcome email after verification
    await emailService.sendEmail({
      to: user.email,
      subject: 'Account Verified - Welcome to Healthcare AI!',
      template: 'email-verified',
      data: {
        firstName: user.firstName,
        dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`
      }
    });

    res.json({
      message: 'Email verified successfully! You can now access all features.',
      verified: true
    });

  } catch (error) {
    logger.error('Email verification error:', error);
    res.status(500).json({
      message: 'Email verification failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// User Login
router.post('/login', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password, rememberMe = false } = req.body;

    // Find user with password
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(401).json({
        message: 'Your account has been deactivated. Please contact support.'
      });
    }

    // Generate JWT token
    const tokenExpiry = rememberMe ? '30d' : process.env.JWT_EXPIRE || '24h';
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        type: 'user',
        verified: user.isVerified
      },
      process.env.JWT_SECRET,
      { expiresIn: tokenExpiry }
    );

    // Update last login
    await user.updateLastLogin();

    // Get user stats for dashboard
    const userStats = await getUserDashboardStats(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        isVerified: user.isVerified,
        profileCompletion: calculateProfileCompletion(user),
        accountType: user.accountType,
        lastLogin: user.lastLogin
      },
      dashboard_stats: userStats,
      requires_verification: !user.isVerified,
      profile_incomplete: calculateProfileCompletion(user) < 80
    });

  } catch (error) {
    logger.error('User login error:', error);
    res.status(500).json({
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get User Profile
router.get('/profile', authenticateUser, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password -verificationToken -passwordResetToken')
      .lean();

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    // Get additional user statistics
    const stats = await getUserStats(user._id);

    res.json({
      user: {
        ...user,
        age: Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
        profileCompletion: calculateProfileCompletion(user),
        memberSince: user.createdAt,
        stats
      }
    });

  } catch (error) {
    logger.error('Error fetching user profile:', error);
    res.status(500).json({
      message: 'Failed to fetch user profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update User Profile
router.put('/profile', [
  authenticateUser,
  body('firstName').optional().trim().isLength({ min: 2, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 2, max: 50 }),
  body('phone').optional().matches(/^\+?[1-9]\d{1,14}$/),
  body('dateOfBirth').optional().isISO8601(),
  body('gender').optional().isIn(['male', 'female', 'other', 'prefer_not_to_say'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const updateFields = {};
    const allowedFields = [
      'firstName', 'lastName', 'phone', 'dateOfBirth', 'gender',
      'emergencyContacts', 'preferences', 'insurance'
    ];

    // Only update provided fields
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateFields[field] = req.body[field];
      }
    });

    // Handle address updates
    if (req.body.address) {
      const coordinates = await geocodeAddress(req.body.address);
      const timezone = await getTimezone(req.body.address);
      updateFields.location = {
        address: req.body.address,
        coordinates,
        timezone
      };
    }

    // Validate phone number uniqueness if being updated
    if (updateFields.phone) {
      const existingUser = await User.findOne({
        phone: updateFields.phone,
        _id: { $ne: req.user._id }
      });

      if (existingUser) {
        return res.status(400).json({
          message: 'Phone number is already in use by another account'
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      message: 'Profile updated successfully',
      user: {
        ...user.toObject(),
        profileCompletion: calculateProfileCompletion(user)
      }
    });

  } catch (error) {
    logger.error('Error updating user profile:', error);
    res.status(500).json({
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update Medical Information
router.put('/medical-info', [
  authenticateUser,
  body('medicalHistory').optional().isArray(),
  body('allergies').optional().isArray(),
  body('currentMedications').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { medicalHistory, allergies, currentMedications } = req.body;
    const updateFields = {};

    if (medicalHistory !== undefined) {
      // Validate medical history format
      const validatedHistory = medicalHistory.map(item => ({
        condition: item.condition,
        diagnosedDate: item.diagnosedDate ? new Date(item.diagnosedDate) : undefined,
        status: item.status || 'active',
        severity: item.severity || 'moderate',
        notes: item.notes || ''
      }));
      updateFields.medicalHistory = validatedHistory;
    }

    if (allergies !== undefined) {
      // Validate allergies format
      const validatedAllergies = allergies.map(item => ({
        allergen: item.allergen,
        severity: item.severity,
        reaction: item.reaction || '',
        notes: item.notes || ''
      }));
      updateFields.allergies = validatedAllergies;
    }

    if (currentMedications !== undefined) {
      // Validate medications format
      const validatedMedications = currentMedications.map(item => ({
        name: item.name,
        dosage: item.dosage || '',
        frequency: item.frequency || '',
        startDate: item.startDate ? new Date(item.startDate) : new Date(),
        prescribedBy: item.prescribedBy || '',
        purpose: item.purpose || '',
        sideEffects: item.sideEffects || []
      }));
      updateFields.currentMedications = validatedMedications;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateFields },
      { new: true }
    ).select('-password');

    // Check for drug interactions if medications were updated
    let drugInteractions = [];
    if (updateFields.currentMedications && updateFields.currentMedications.length > 1) {
      drugInteractions = await checkUserDrugInteractions(updateFields.currentMedications);
    }

    res.json({
      message: 'Medical information updated successfully',
      medical_info: {
        medicalHistory: user.medicalHistory,
        allergies: user.allergies,
        currentMedications: user.currentMedications
      },
      drug_interactions: drugInteractions,
      profile_completion: calculateProfileCompletion(user)
    });

  } catch (error) {
    logger.error('Error updating medical information:', error);
    res.status(500).json({
      message: 'Failed to update medical information',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get User Dashboard
router.get('/dashboard', authenticateUser, async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Get comprehensive dashboard data
    const [
      recentHealthRecords,
      upcomingAppointments,
      healthTrends,
      aiInsights,
      medicationReminders,
      healthAlerts,
      activitySummary
    ] = await Promise.all([
      getRecentHealthRecords(req.user._id, 5),
      getUpcomingUserAppointments(req.user._id, 5),
      getHealthTrends(req.user._id, startDate),
      getAIHealthInsights(req.user._id),
      getMedicationReminders(req.user._id),
      getHealthAlerts(req.user._id),
      getActivitySummary(req.user._id, startDate)
    ]);

    // Calculate health score
    const healthScore = await calculateOverallHealthScore(req.user._id);

    // Get quick actions based on user's current status
    const quickActions = generateQuickActions(req.user, recentHealthRecords, upcomingAppointments);

    res.json({
      user_info: {
        name: `${req.user.firstName} ${req.user.lastName}`,
        age: Math.floor((new Date() - new Date(req.user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
        profile_completion: calculateProfileCompletion(req.user)
      },
      health_score: healthScore,
      recent_health_records: recentHealthRecords,
      upcoming_appointments: upcomingAppointments,
      health_trends: healthTrends,
      ai_insights: aiInsights,
      medication_reminders: medicationReminders,
      health_alerts: healthAlerts,
      activity_summary: activitySummary,
      quick_actions: quickActions,
      period: `${days} days`,
      generated_at: new Date()
    });

  } catch (error) {
    logger.error('Error fetching user dashboard:', error);
    res.status(500).json({
      message: 'Failed to fetch dashboard data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get User Health Summary
router.get('/health-summary', authenticateUser, async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Get health records for the period
    const healthRecords = await HealthRecord.find({
      userId: req.user._id,
      date: { $gte: startDate }
    }).sort({ date: -1 });

    if (healthRecords.length === 0) {
      return res.json({
        message: 'No health data available for the selected period',
        summary: null,
        recommendation: 'Start tracking your health data to get personalized insights'
      });
    }

    // Generate comprehensive health summary
    const summary = {
      period_overview: {
        total_records: healthRecords.length,
        period: `${days} days`,
        first_record: healthRecords[healthRecords.length - 1].date,
        latest_record: healthRecords[0].date
      },
      vital_signs_summary: generateVitalSignsSummary(healthRecords),
      risk_assessment: generateRiskAssessment(healthRecords, req.user),
      trends_analysis: generateTrendsAnalysis(healthRecords),
      ai_recommendations: await getPersonalizedRecommendations(req.user._id, healthRecords),
      health_goals: await getHealthGoals(req.user._id),
      comparative_analysis: await getComparativeAnalysis(req.user, healthRecords)
    };

    res.json({
      health_summary: summary,
      generated_at: new Date()
    });

  } catch (error) {
    logger.error('Error generating health summary:', error);
    res.status(500).json({
      message: 'Failed to generate health summary',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Book Appointment
router.post('/book-appointment', [
  authenticateUser,
  body('hospitalId').isMongoId().withMessage('Valid hospital ID is required'),
  body('doctorId').isMongoId().withMessage('Valid doctor ID is required'),
  body('appointmentDate').isISO8601().withMessage('Valid appointment date is required'),
  body('appointmentTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time format required (HH:MM)'),
  body('reason').notEmpty().withMessage('Appointment reason is required').isLength({ max: 500 }),
  body('symptoms').optional().isArray(),
  body('urgencyLevel').optional().isIn(['low', 'medium', 'high', 'emergency'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      hospitalId,
      doctorId,
      appointmentDate,
      appointmentTime,
      reason,
      symptoms = [],
      urgencyLevel = 'medium',
      consultationType = 'in-person',
      aiRecommendationId
    } = req.body;

    // Validate appointment date (not in the past)
    const appointmentDateTime = new Date(`${appointmentDate}T${appointmentTime}`);
    if (appointmentDateTime <= new Date()) {
      return res.status(400).json({
        message: 'Appointment date and time must be in the future'
      });
    }

    // Check if user has verified email
    if (!req.user.isVerified) {
      return res.status(400).json({
        message: 'Please verify your email address before booking appointments',
        requires_verification: true
      });
    }

    // Book appointment using appointment service
    const appointment = await appointmentService.bookAppointment({
      hospitalId,
      doctorId,
      appointmentDate,
      appointmentTime,
      reason,
      symptoms,
      urgencyLevel,
      consultationType
    }, req.user._id, aiRecommendationId);

    // Send real-time notification
    const io = req.app.get('io');
    io.to(`user-${req.user._id}`).emit('appointment-booked', {
      appointmentId: appointment._id,
      hospitalName: appointment.hospitalName,
      doctorName: appointment.doctorName,
      appointmentDate: appointment.appointmentDate,
      timestamp: new Date()
    });

    res.status(201).json({
      message: 'Appointment booked successfully',
      appointment: {
        id: appointment._id,
        hospital_name: appointment.hospitalName,
        doctor_name: appointment.doctorName,
        specialization: appointment.specialization,
        appointment_date: appointment.appointmentDate,
        appointment_time: appointment.appointmentTime,
        status: appointment.status,
        consultation_type: appointment.consultationType,
        total_fee: appointment.fees.totalAmount,
        booking_reference: appointment._id
      },
      next_steps: [
        'Check your email for confirmation details',
        'Prepare any medical documents',
        'Arrive 15 minutes before your appointment',
        'Bring a valid ID and insurance card'
      ]
    });

  } catch (error) {
    logger.error('Error booking appointment:', error);
    
    if (error.message === 'Doctor is not available at the requested time') {
      return res.status(409).json({
        message: error.message,
        suggestion: 'Please choose a different time slot'
      });
    }
    
    res.status(500).json({
      message: 'Failed to book appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get User Appointments
router.get('/appointments', [
  authenticateUser,
  query('status').optional().isIn(['scheduled', 'confirmed', 'completed', 'cancelled']),
  query('upcoming').optional().isBoolean(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      status,
      upcoming = false,
      page = 1,
      limit = 20
    } = req.query;

    const query = { userId: req.user._id };

    // Apply filters
    if (status) {
      query.status = status;
    }

    if (upcoming === 'true') {
      query.appointmentDate = { $gte: new Date() };
      query.status = { $in: ['scheduled', 'confirmed'] };
    }

    const appointments = await Appointment.find(query)
      .populate('hospitalId', 'name address phone rating')
      .sort({ appointmentDate: upcoming === 'true' ? 1 : -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const totalAppointments = await Appointment.countDocuments(query);

    // Enhance appointments with additional information
    const enhancedAppointments = appointments.map(appointment => ({
      id: appointment._id,
      hospital: {
        id: appointment.hospitalId._id,
        name: appointment.hospitalId.name,
        address: appointment.hospitalId.address,
        phone: appointment.hospitalId.phone,
        rating: appointment.hospitalId.rating
      },
      doctor: {
        id: appointment.doctorId,
        name: appointment.doctorName,
        specialization: appointment.specialization
      },
      appointment_details: {
        date: appointment.appointmentDate,
        time: appointment.appointmentTime,
        duration: appointment.duration,
        type: appointment.consultationType,
        status: appointment.status,
        reason: appointment.reason,
        symptoms: appointment.symptoms,
        urgency_level: appointment.urgencyLevel
      },
      fees: appointment.fees,
      payment_status: appointment.paymentStatus,
      can_cancel: appointment.canBeCancelled(),
      can_reschedule: appointment.canBeCancelled(), // Same logic for now
      video_call_link: appointment.videoCallLink,
      prescription: appointment.prescription,
      follow_up_required: appointment.followUpRequired,
      follow_up_date: appointment.followUpDate,
      rating: appointment.rating,
      feedback: appointment.feedback,
      booked_at: appointment.bookedAt,
      confirmed_at: appointment.confirmedAt,
      completed_at: appointment.completedAt,
      cancelled_at: appointment.cancelledAt
    }));

    res.json({
      appointments: enhancedAppointments,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(totalAppointments / limit),
        total_appointments: totalAppointments,
        has_next: page * limit < totalAppointments,
        has_prev: page > 1
      },
      summary: {
        total_appointments: await Appointment.countDocuments({ userId: req.user._id }),
        upcoming_appointments: await Appointment.countDocuments({
          userId: req.user._id,
          appointmentDate: { $gte: new Date() },
          status: { $in: ['scheduled', 'confirmed'] }
        }),
        completed_appointments: await Appointment.countDocuments({
          userId: req.user._id,
          status: 'completed'
        })
      }
    });

  } catch (error) {
    logger.error('Error fetching user appointments:', error);
    res.status(500).json({
      message: 'Failed to fetch appointments',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Cancel Appointment
router.patch('/appointments/:appointmentId/cancel', [
  authenticateUser,
  body('reason').notEmpty().withMessage('Cancellation reason is required')
    .isLength({ max: 500 }).withMessage('Reason cannot exceed 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { appointmentId } = req.params;
    const { reason } = req.body;

    const cancelledAppointment = await appointmentService.cancelAppointment(
      appointmentId,
      req.user._id,
      reason
    );

    res.json({
      message: 'Appointment cancelled successfully',
      appointment: {
        id: cancelledAppointment._id,
        status: cancelledAppointment.status,
        cancelled_at: cancelledAppointment.cancelledAt,
        cancellation_reason: cancelledAppointment.cancellationReason
      },
      refund_info: {
        eligible: true, // This would depend on cancellation policy
        amount: cancelledAppointment.fees.totalAmount,
        processing_time: '3-5 business days'
      }
    });

  } catch (error) {
    logger.error('Error cancelling appointment:', error);
    
    if (error.message.includes('cannot be cancelled')) {
      return res.status(400).json({
        message: error.message,
        policy: 'Appointments can only be cancelled 24 hours in advance'
      });
    }
    
    res.status(500).json({
      message: 'Failed to cancel appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Reschedule Appointment
router.patch('/appointments/:appointmentId/reschedule', [
  authenticateUser,
  body('newDate').isISO8601().withMessage('Valid new date is required'),
  body('newTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time format required (HH:MM)')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { appointmentId } = req.params;
    const { newDate, newTime } = req.body;

    // Validate new appointment date/time is in the future
    const newAppointmentDateTime = new Date(`${newDate}T${newTime}`);
    if (newAppointmentDateTime <= new Date()) {
      return res.status(400).json({
        message: 'New appointment date and time must be in the future'
      });
    }

    const rescheduledAppointment = await appointmentService.rescheduleAppointment(
      appointmentId,
      req.user._id,
      newDate,
      newTime
    );

    res.json({
      message: 'Appointment rescheduled successfully',
      appointment: {
        id: rescheduledAppointment._id,
        new_date: rescheduledAppointment.appointmentDate,
        new_time: rescheduledAppointment.appointmentTime,
        status: rescheduledAppointment.status
      }
    });

  } catch (error) {
    logger.error('Error rescheduling appointment:', error);
    
    if (error.message.includes('not available')) {
      return res.status(409).json({
        message: error.message,
        suggestion: 'Please choose a different time slot'
      });
    }
    
    res.status(500).json({
      message: 'Failed to reschedule appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Rate Appointment
router.post('/appointments/:appointmentId/rate', [
  authenticateUser,
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('feedback').optional().isLength({ max: 1000 }).withMessage('Feedback cannot exceed 1000 characters'),
  body('doctor_rating').optional().isInt({ min: 1, max: 5 }),
  body('hospital_rating').optional().isInt({ min: 1, max: 5 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { appointmentId } = req.params;
    const { rating, feedback, doctor_rating, hospital_rating } = req.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      userId: req.user._id,
      status: 'completed'
    });

    if (!appointment) {
      return res.status(404).json({
        message: 'Completed appointment not found'
      });
    }

    if (appointment.rating) {
      return res.status(400).json({
        message: 'You have already rated this appointment'
      });
    }

    // Update appointment rating
    appointment.rating = rating;
    appointment.feedback = feedback;
    await appointment.save();

    // Update doctor rating if provided
    if (doctor_rating) {
      await updateDoctorRating(appointment.hospitalId, appointment.doctorId, doctor_rating);
    }

    // Update hospital rating if provided
    if (hospital_rating) {
      await updateHospitalRating(appointment.hospitalId, hospital_rating, req.user._id, appointmentId);
    }

    res.json({
      message: 'Rating submitted successfully',
      rating_details: {
        appointment_rating: rating,
        doctor_rating: doctor_rating || null,
        hospital_rating: hospital_rating || null,
        feedback: feedback || null
      }
    });

  } catch (error) {
    logger.error('Error rating appointment:', error);
    res.status(500).json({
      message: 'Failed to submit rating',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Health Recommendations
router.get('/recommendations', authenticateUser, async (req, res) => {
  try {
    const { type = 'all' } = req.query;

    // Get user's recent health data
    const recentHealthRecords = await HealthRecord.find({
      userId: req.user._id
    }).sort({ date: -1 }).limit(10);

    // Get AI-powered recommendations
    const recommendations = await generateUserRecommendations(req.user, recentHealthRecords, type);

    res.json({
      recommendations: recommendations,
      based_on: {
        health_records: recentHealthRecords.length,
        user_profile: {
          age: Math.floor((new Date() - new Date(req.user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
          medical_conditions: req.user.medicalHistory?.length || 0,
          current_medications: req.user.currentMedications?.length || 0
        }
      },
      generated_at: new Date(),
      next_update: new Date(Date.now() + 24 * 60 * 60 * 1000) // Next day
    });

  } catch (error) {
    logger.error('Error fetching recommendations:', error);
    res.status(500).json({
      message: 'Failed to fetch recommendations',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Search Doctors
router.get('/search/doctors', [
  query('specialization').optional().isIn(['cardiology', 'neurology', 'orthopedics', 'pediatrics']),
  query('location').optional().notEmpty(),
  query('date').optional().isISO8601(),
  query('insurance').optional().notEmpty(),
  query('rating').optional().isFloat({ min: 0, max: 5 }),
  ```javascript
  query('fee_max').optional().isFloat({ min: 0 }),
  query('fee_min').optional().isFloat({ min: 0 }),
  query('language').optional().notEmpty(),
  query('availability').optional().isIn(['today', 'tomorrow', 'week', 'month']),
  query('sort_by').optional().isIn(['rating', 'fee', 'experience', 'distance']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      specialization,
      location,
      date,
      insurance,
      rating,
      fee_max,
      fee_min,
      language,
      availability,
      sort_by = 'rating',
      page = 1,
      limit = 20
    } = req.query;

    // Build search query
    const searchQuery = {
      partnershipStatus: 'approved',
      isVerified: true
    };

    if (specialization) {
      searchQuery.specializations = specialization;
    }

    // Location-based search if user has location
    if (location || req.user.location) {
      const searchLocation = location || req.user.location.address;
      const coordinates = await geocodeAddress(searchLocation);
      
      if (coordinates.latitude && coordinates.longitude) {
        searchQuery['address.coordinates'] = {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [coordinates.longitude, coordinates.latitude]
            },
            $maxDistance: 50000 // 50km radius
          }
        };
      }
    }

    // Find hospitals matching criteria
    let hospitals = await Hospital.find(searchQuery)
      .select('name address phone rating specializations doctors')
      .lean();

    // Filter and process doctors
    let allDoctors = [];
    
    for (const hospital of hospitals) {
      const matchingDoctors = hospital.doctors.filter(doctor => {
        if (!doctor.isActive) return false;
        if (specialization && doctor.specialization !== specialization) return false;
        if (rating && (doctor.rating || 0) < parseFloat(rating)) return false;
        if (fee_max && doctor.consultationFee > parseFloat(fee_max)) return false;
        if (fee_min && doctor.consultationFee < parseFloat(fee_min)) return false;
        if (language && !doctor.languages?.includes(language)) return false;
        
        return true;
      });

      // Add hospital info to each doctor
      matchingDoctors.forEach(doctor => {
        allDoctors.push({
          doctor_id: doctor._id,
          doctor_name: doctor.name,
          specialization: doctor.specialization,
          qualifications: doctor.qualifications,
          experience: doctor.experience,
          consultation_fee: doctor.consultationFee,
          rating: doctor.rating || 0,
          total_reviews: doctor.reviews?.length || 0,
          bio: doctor.bio,
          languages: doctor.languages || ['English'],
          image_url: doctor.imageUrl,
          hospital: {
            id: hospital._id,
            name: hospital.name,
            address: hospital.address,
            phone: hospital.phone,
            rating: hospital.rating,
            distance: location ? calculateDistance(
              coordinates.latitude,
              coordinates.longitude,
              hospital.address.coordinates?.latitude || 0,
              hospital.address.coordinates?.longitude || 0
            ) : null
          },
          available_days: doctor.availableSlots?.map(slot => slot.day) || [],
          next_available: await getNextAvailableSlot(hospital._id, doctor._id)
        });
      });
    }

    // Apply availability filter
    if (availability) {
      const availabilityDate = getAvailabilityDate(availability);
      allDoctors = await filterByAvailability(allDoctors, availabilityDate);
    }

    // Sort doctors
    allDoctors.sort((a, b) => {
      switch (sort_by) {
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        case 'fee':
          return a.consultation_fee - b.consultation_fee;
        case 'experience':
          return b.experience - a.experience;
        case 'distance':
          if (a.hospital.distance && b.hospital.distance) {
            return a.hospital.distance - b.hospital.distance;
          }
          return 0;
        default:
          return (b.rating || 0) - (a.rating || 0);
      }
    });

    // Apply pagination
    const totalDoctors = allDoctors.length;
    const paginatedDoctors = allDoctors.slice((page - 1) * limit, page * limit);

    // Get search filters for frontend
    const availableFilters = {
      specializations: [...new Set(allDoctors.map(d => d.specialization))],
      fee_range: {
        min: Math.min(...allDoctors.map(d => d.consultation_fee)),
        max: Math.max(...allDoctors.map(d => d.consultation_fee))
      },
      languages: [...new Set(allDoctors.flatMap(d => d.languages))],
      experience_range: {
        min: Math.min(...allDoctors.map(d => d.experience)),
        max: Math.max(...allDoctors.map(d => d.experience))
      }
    };

    res.json({
      doctors: paginatedDoctors,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(totalDoctors / limit),
        total_doctors: totalDoctors,
        has_next: page * limit < totalDoctors,
        has_prev: page > 1
      },
      search_filters: {
        applied: {
          specialization,
          location: location || req.user.location?.address?.city,
          rating_min: rating,
          fee_range: fee_min || fee_max ? { min: fee_min, max: fee_max } : null,
          language,
          availability
        },
        available: availableFilters
      },
      sort_options: ['rating', 'fee', 'experience', 'distance']
    });

  } catch (error) {
    logger.error('Error searching doctors:', error);
    res.status(500).json({
      message: 'Failed to search doctors',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Doctor Details
router.get('/doctors/:doctorId', authenticateUser, async (req, res) => {
  try {
    const { doctorId } = req.params;

    // Find hospital containing this doctor
    const hospital = await Hospital.findOne({
      'doctors._id': doctorId,
      partnershipStatus: 'approved'
    }).lean();

    if (!hospital) {
      return res.status(404).json({
        message: 'Doctor not found or not available'
      });
    }

    const doctor = hospital.doctors.find(d => d._id.toString() === doctorId);
    
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({
        message: 'Doctor not found or not available'
      });
    }

    // Get doctor's availability for next 7 days
    const availability = await getDoctorAvailabilityWeek(hospital._id, doctorId);

    // Get doctor's reviews and ratings
    const doctorReviews = await getDoctorReviews(hospital._id, doctorId);

    // Calculate distance if user has location
    let distance = null;
    if (req.user.location?.coordinates) {
      distance = calculateDistance(
        req.user.location.coordinates.latitude,
        req.user.location.coordinates.longitude,
        hospital.address.coordinates?.latitude || 0,
        hospital.address.coordinates?.longitude || 0
      );
    }

    res.json({
      doctor: {
        id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        qualifications: doctor.qualifications,
        experience: doctor.experience,
        bio: doctor.bio,
        languages: doctor.languages || ['English'],
        consultation_fee: doctor.consultationFee,
        rating: doctor.rating || 0,
        total_reviews: doctorReviews.length,
        image_url: doctor.imageUrl,
        verified: true
      },
      hospital: {
        id: hospital._id,
        name: hospital.name,
        address: hospital.address,
        phone: hospital.phone,
        rating: hospital.rating,
        distance: distance ? Math.round(distance * 10) / 10 : null,
        facilities: hospital.facilities || [],
        insurance_accepted: hospital.insuranceAccepted || []
      },
      availability: availability,
      reviews: doctorReviews.slice(0, 10), // Latest 10 reviews
      consultation_types: ['in-person', 'video', 'phone'],
      booking_info: {
        advance_booking_days: 30,
        cancellation_policy: '24 hours advance notice required',
        payment_methods: ['credit_card', 'debit_card', 'insurance'],
        consultation_duration: 30 // minutes
      }
    });

  } catch (error) {
    logger.error('Error fetching doctor details:', error);
    res.status(500).json({
      message: 'Failed to fetch doctor details',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Password Reset Request
router.post('/password-reset-request', [
  body('email').isEmail().withMessage('Valid email is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      // Don't reveal if email exists or not for security
      return res.json({
        message: 'If an account with this email exists, password reset instructions have been sent.'
      });
    }

    const resetToken = user.generatePasswordResetToken();
    await user.save();

    await emailService.sendEmail({
      to: user.email,
      subject: 'Password Reset Request - Healthcare AI Platform',
      template: 'password-reset',
      data: {
        firstName: user.firstName,
        resetToken,
        resetUrl: `${process.env.FRONTEND_URL}/reset-password/${resetToken}`,
        expiryTime: '1 hour'
      }
    });

    res.json({
      message: 'Password reset instructions have been sent to your email address.'
    });

  } catch (error) {
    logger.error('Password reset request error:', error);
    res.status(500).json({
      message: 'Failed to process password reset request',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Password Reset
router.post('/password-reset', [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain uppercase, lowercase, number and special character')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { token, password } = req.body;

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpiry: { $gt: new Date() }
    }).select('+password');

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired reset token'
      });
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpiry = undefined;
    await user.save();

    // Send confirmation email
    await emailService.sendEmail({
      to: user.email,
      subject: 'Password Reset Successful',
      template: 'password-reset-success',
      data: {
        firstName: user.firstName,
        loginUrl: `${process.env.FRONTEND_URL}/login`,
        timestamp: new Date()
      }
    });

    res.json({
      message: 'Password reset successful. You can now login with your new password.'
    });

  } catch (error) {
    logger.error('Password reset error:', error);
    res.status(500).json({
      message: 'Failed to reset password',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Change Password (Authenticated)
router.put('/change-password', [
  authenticateUser,
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain uppercase, lowercase, number and special character')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        message: 'Current password is incorrect'
      });
    }

    // Check if new password is different
    const isSamePassword = await user.comparePassword(newPassword);
    if (isSamePassword) {
      return res.status(400).json({
        message: 'New password must be different from current password'
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      message: 'Password changed successfully'
    });

  } catch (error) {
    logger.error('Change password error:', error);
    res.status(500).json({
      message: 'Failed to change password',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Delete Account
router.delete('/account', [
  authenticateUser,
  body('password').notEmpty().withMessage('Password is required for account deletion'),
  body('confirmation').equals('DELETE').withMessage('Please type DELETE to confirm')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { password } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(400).json({
        message: 'Password is incorrect'
      });
    }

    // Check for upcoming appointments
    const upcomingAppointments = await Appointment.countDocuments({
      userId: req.user._id,
      appointmentDate: { $gte: new Date() },
      status: { $in: ['scheduled', 'confirmed'] }
    });

    if (upcomingAppointments > 0) {
      return res.status(400).json({
        message: `Cannot delete account. You have ${upcomingAppointments} upcoming appointments. Please cancel them first.`,
        upcoming_appointments: upcomingAppointments
      });
    }

    // Anonymize user data instead of hard delete (GDPR compliant)
    await anonymizeUserData(req.user._id);

    res.json({
      message: 'Account has been successfully deleted. We\'re sorry to see you go!'
    });

  } catch (error) {
    logger.error('Account deletion error:', error);
    res.status(500).json({
      message: 'Failed to delete account',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get User Notifications
router.get('/notifications', [
  authenticateUser,
  query('type').optional().isIn(['appointment', 'health', 'system', 'promotion']),
  query('status').optional().isIn(['read', 'unread']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { type, status, page = 1, limit = 20 } = req.query;

    // Get notifications from various sources
    const notifications = await getUserNotifications(req.user._id, {
      type,
      status,
      page,
      limit
    });

    res.json(notifications);

  } catch (error) {
    logger.error('Error fetching notifications:', error);
    res.status(500).json({
      message: 'Failed to fetch notifications',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Mark Notification as Read
router.patch('/notifications/:notificationId/read', authenticateUser, async (req, res) => {
  try {
    const { notificationId } = req.params;

    // Mark notification as read (implementation depends on notification system)
    await markNotificationAsRead(notificationId, req.user._id);

    res.json({
      message: 'Notification marked as read'
    });

  } catch (error) {
    logger.error('Error marking notification as read:', error);
    res.status(500).json({
      message: 'Failed to mark notification as read',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Export User Data (GDPR)
router.get('/export-data', authenticateUser, async (req, res) => {
  try {
    const { format = 'json' } = req.query;

    // Collect all user data
    const userData = await collectUserData(req.user._id);

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=user-data-${req.user._id}-${Date.now()}.json`);
      res.json(userData);
    } else if (format === 'csv') {
      const csv = convertUserDataToCSV(userData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=user-data-${req.user._id}-${Date.now()}.csv`);
      res.send(csv);
    } else {
      res.status(400).json({
        message: 'Unsupported format. Use json or csv'
      });
    }

  } catch (error) {
    logger.error('Error exporting user data:', error);
    res.status(500).json({
      message: 'Failed to export user data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Helper Functions

async function geocodeAddress(address) {
  try {
    // Mock geocoding - in production, use Google Maps Geocoding API
    const cityCoordinates = {
      'new york': { latitude: 40.7128, longitude: -74.0060 },
      'los angeles': { latitude: 34.0522, longitude: -118.2437 },
      'chicago': { latitude: 41.8781, longitude: -87.6298 },
      'houston': { latitude: 29.7604, longitude: -95.3698 }
    };

    const city = address.city?.toLowerCase();
    return cityCoordinates[city] || { latitude: 39.8283, longitude: -98.5795 };
  } catch (error) {
    logger.error('Geocoding error:', error);
    return { latitude: 0, longitude: 0 };
  }
}

async function getTimezone(address) {
  try {
    // Mock timezone detection - in production, use timezone API
    const timezones = {
      'new york': 'America/New_York',
      'los angeles': 'America/Los_Angeles',
      'chicago': 'America/Chicago',
      'houston': 'America/Chicago'
    };

    const city = address.city?.toLowerCase();
    return timezones[city] || 'America/New_York';
  } catch (error) {
    logger.error('Timezone detection error:', error);
    return 'UTC';
  }
}

function calculateProfileCompletion(user) {
  let score = 0;
  const maxScore = 100;

  // Basic info (40 points)
  if (user.firstName) score += 5;
  if (user.lastName) score += 5;
  if (user.email) score += 5;
  if (user.phone) score += 5;
  if (user.dateOfBirth) score += 5;
  if (user.gender) score += 5;
  if (user.location?.address) score += 10;

  // Medical info (40 points)
  if (user.medicalHistory && user.medicalHistory.length > 0) score += 15;
  if (user.currentMedications && user.currentMedications.length > 0) score += 10;
  if (user.allergies && user.allergies.length > 0) score += 10;
  if (user.insurance) score += 5;

  // Emergency contacts (10 points)
  if (user.emergencyContacts && user.emergencyContacts.length > 0) score += 10;

  // Preferences (10 points)
  if (user.preferences) score += 10;

  return Math.round((score / maxScore) * 100);
}

async function getUserDashboardStats(userId) {
  try {
    const [
      totalHealthRecords,
      totalAppointments,
      upcomingAppointments,
      lastHealthRecord
    ] = await Promise.all([
      HealthRecord.countDocuments({ userId }),
      Appointment.countDocuments({ userId }),
      Appointment.countDocuments({
        userId,
        appointmentDate: { $gte: new Date() },
        status: { $in: ['scheduled', 'confirmed'] }
      }),
      HealthRecord.findOne({ userId }).sort({ date: -1 }).select('date')
    ]);

    return {
      total_health_records: totalHealthRecords,
      total_appointments: totalAppointments,
      upcoming_appointments: upcomingAppointments,
      last_health_record: lastHealthRecord?.date || null,
      days_since_last_record: lastHealthRecord 
        ? Math.floor((new Date() - lastHealthRecord.date) / (24 * 60 * 60 * 1000))
        : null
    };
  } catch (error) {
    logger.error('Error getting user dashboard stats:', error);
    return {};
  }
}

async function getUserStats(userId) {
  try {
    const [
      totalConsultations,
      avgHealthScore,
      improvementTrend
    ] = await Promise.all([
      ConsultationLog.countDocuments({ userId }),
      getAverageHealthScore(userId),
      getHealthImprovementTrend(userId)
    ]);

    return {
      total_ai_consultations: totalConsultations,
      average_health_score: avgHealthScore,
      health_trend: improvementTrend
    };
  } catch (error) {
    logger.error('Error getting user stats:', error);
    return {};
  }
}

async function checkUserDrugInteractions(medications) {
  try {
    const interactions = [];
    
    for (let i = 0; i < medications.length; i++) {
      for (let j = i + 1; j < medications.length; j++) {
        const interaction = await geminiAI.checkDrugInteractions(
          medications[i].name,
          [medications[j]]
        );
        
        if (interaction.length > 0) {
          interactions.push(...interaction);
        }
      }
    }

    return interactions;
  } catch (error) {
    logger.error('Error checking drug interactions:', error);
    return [];
  }
}

async function getRecentHealthRecords(userId, limit) {
  try {
    return await HealthRecord.find({ userId })
      .sort({ date: -1 })
      .limit(limit)
      .select('date bloodPressure additionalMetrics aiAnalysis symptoms')
      .lean();
  } catch (error) {
    logger.error('Error getting recent health records:', error);
    return [];
  }
}

async function getUpcomingUserAppointments(userId, limit) {
  try {
    return await Appointment.find({
      userId,
      appointmentDate: { $gte: new Date() },
      status: { $in: ['scheduled', 'confirmed'] }
    })
      .populate('hospitalId', 'name')
      .sort({ appointmentDate: 1 })
      .limit(limit)
      .select('hospitalId doctorName appointmentDate appointmentTime specialization status')
      .lean();
  } catch (error) {
    logger.error('Error getting upcoming appointments:', error);
    return [];
  }
}

async function getHealthTrends(userId, startDate) {
  try {
    const records = await HealthRecord.find({
      userId,
      date: { $gte: startDate }
    }).sort({ date: 1 });

    if (records.length < 2) {
      return { message: 'Insufficient data for trend analysis' };
    }

    // Analyze trends
    const bpTrend = analyzeBPTrend(records);
    const weightTrend = analyzeWeightTrend(records);
    const healthScoreTrend = analyzeHealthScoreTrend(records);

    return {
      blood_pressure: bpTrend,
      weight: weightTrend,
      health_score: healthScoreTrend,
      records_analyzed: records.length
    };
  } catch (error) {
    logger.error('Error getting health trends:', error);
    return {};
  }
}

async function getAIHealthInsights(userId) {
  try {
    // Get recent AI consultations
    const recentConsultations = await ConsultationLog.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('aiResponse.consultation_summary aiResponse.treatment_recommendations')
      .lean();

    const insights = recentConsultations.map(consultation => ({
      assessment: consultation.aiResponse?.consultation_summary?.primary_assessment,
      confidence: consultation.aiResponse?.consultation_summary?.confidence_level,
      recommendations: consultation.aiResponse?.treatment_recommendations?.immediate_actions?.slice(0, 2)
    }));

    return insights;
  } catch (error) {
    logger.error('Error getting AI health insights:', error);
    return [];
  }
}

async function getMedicationReminders(userId) {
  try {
    const user = await User.findById(userId).select('currentMedications');
    
    if (!user.currentMedications || user.currentMedications.length === 0) {
      return [];
    }

    return user.currentMedications.map(medication => ({
      name: medication.name,
      dosage: medication.dosage,
      frequency: medication.frequency,
      next_dose: calculateNextDose(medication),
      importance: 'high'
    }));
  } catch (error) {
    logger.error('Error getting medication reminders:', error);
    return [];
  }
}

function calculateNextDose(medication) {
  const now = new Date();
  const frequency = medication.frequency?.toLowerCase() || '';
  
  if (frequency.includes('daily')) {
    return new Date(now.getTime() + 24 * 60 * 60 * 1000);
  } else if (frequency.includes('twice')) {
    return new Date(now.getTime() + 12 * 60 * 60 * 1000);
  } else if (frequency.includes('three')) {
    return new Date(now.getTime() + 8 * 60 * 60 * 1000);
  }
  
  return new Date(now.getTime() + 24 * 60 * 60 * 1000);
}

async function getHealthAlerts(userId) {
  try {
    const recentRecords = await HealthRecord.find({
      userId,
      date: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    }).sort({ date: -1 });

    const alerts = [];

    recentRecords.forEach(record => {
      if (record.aiAnalysis?.riskLevel === 'critical' || record.aiAnalysis?.riskLevel === 'high') {
        alerts.push({
          type: 'health_risk',
          severity: record.aiAnalysis.riskLevel,
          message: `${record.aiAnalysis.riskLevel.toUpperCase()} risk detected in recent health data`,
          date: record.date,
          action_required: record.aiAnalysis.doctorConsultationRecommended
        });
      }
    });

    return alerts.slice(0, 5); // Latest 5 alerts
  } catch (error) {
    logger.error('Error getting health alerts:', error);
    return [];
  }
}

async function getActivitySummary(userId, startDate) {
  try {
    const recordsCount = await HealthRecord.countDocuments({
      userId,
      date: { $gte: startDate }
    });

    const appointmentsCount = await Appointment.countDocuments({
      userId,
      appointmentDate: { $gte: startDate }
    });

    const consultationsCount = await ConsultationLog.countDocuments({
      userId,
      createdAt: { $gte: startDate }
    });

    return {
      health_records_added: recordsCount,
      appointments_booked: appointmentsCount,
      ai_consultations: consultationsCount,
      active_days: recordsCount // Simplified
    };
  } catch (error) {
    logger.error('Error getting activity summary:', error);
    return {};
  }
}

function generateQuickActions(user, healthRecords, appointments) {
  const actions = [];

  // Health tracking reminder
  if (healthRecords.length === 0 || 
      (healthRecords[0] && new Date() - new Date(healthRecords[0].date) > 24 * 60 * 60 * 1000)) {
    actions.push({
      type: 'health_tracking',
      title: 'Add Health Record',
      description: 'Track your daily health metrics',
      action_url: '/health-tracker',
      priority: 'high'
    });
  }

  // Profile completion
  const profileCompletion = calculateProfileCompletion(user);
  if (profileCompletion < 80) {
    actions.push({
      type: 'profile',
      title: 'Complete Your Profile',
      description: `Profile ${profileCompletion}% complete`,
      action_url: '/profile',
      priority: 'medium'
    });
  }

  // Upcoming appointment reminder
  if (appointments.length > 0) {
    const nextAppointment = appointments[0];
    const daysUntil = Math.ceil((new Date(nextAppointment.appointmentDate) - new Date()) / (24 * 60 * 60 * 1000));
    
    if (daysUntil <= 3) {
      actions.push({
        type: 'appointment',
        title: 'Upcoming Appointment',
        description: `Appointment in ${daysUntil} day${daysUntil !== 1 ? 's' : ''} with Dr. ${nextAppointment.doctorName}`,
        action_url: `/appointments/${nextAppointment._id}`,
        priority: 'high'
      });
    }
  }

  // AI consultation suggestion
  if (healthRecords.length > 0 && !healthRecords.some(r => r.aiAnalysis?.doctorConsultationRecommended === false)) {
    actions.push({
      type: 'ai_consultation',
      title: 'Get AI Health Consultation',
      description: 'Get personalized health insights',
      action_url: '/ai-doctor',
      priority: 'medium'
    });
  }

  return actions;
}

async function calculateOverallHealthScore(userId) {
  try {
    const recentRecord = await HealthRecord.findOne({ userId })
      .sort({ date: -1 })
      .select('aiAnalysis');

    if (!recentRecord || !recentRecord.aiAnalysis) {
      return {
        score: 75, // Default score
        status: 'unknown',
        message: 'Add health data to get your health score'
      };
    }

    const score = recentRecord.aiAnalysis.healthScore || 75;
    let status = 'good';
    let message = 'Your health metrics look good';

    if (score < 60) {
      status = 'needs_attention';
      message = 'Some health metrics need attention';
    } else if (score >= 90) {
      status = 'excellent';
      message = 'Excellent health metrics!';
    }

    return { score, status, message };
  } catch (error) {
    logger.error('Error calculating health score:', error);
    return { score: 75, status: 'unknown', message: 'Unable to calculate health score' };
  }
}

// Additional helper functions for data analysis
function analyzeBPTrend(records) {
  if (records.length < 2) return { trend: 'insufficient_data' };

  const first = records[0].bloodPressure;
  const last = records[records.length - 1].bloodPressure;

  const systolicChange = last.systolic - first.systolic;
  const diastolicChange = last.diastolic - first.diastolic;

  let trend = 'stable';
  if (systolicChange > 5 || diastolicChange > 3) trend = 'increasing';
  else if (systolicChange < -5 || diastolicChange < -3) trend = 'decreasing';

  return {
    trend,
    systolic_change: systolicChange,
    diastolic_change: diastolicChange,
    current: last,
    previous: first
  };
}

function analyzeWeightTrend(records) {
  const weightRecords = records.filter(r => r.additionalMetrics?.weight);
  
  if (weightRecords.length < 2) return { trend: 'insufficient_data' };

  const first = weightRecords[0].additionalMetrics.weight;
  const last = weightRecords[weightRecords.length - 1].additionalMetrics.weight;
  const change = last - first;

  let trend = 'stable';
  if (change > 2) trend = 'increasing';
  else if (change < -2) trend = 'decreasing';

  return {
    trend,
    weight_change: Math.round(change * 10) / 10,
    current_weight: last,
    previous_weight: first
  };
}

function analyzeHealthScoreTrend(records) {
  const scoredRecords = records.filter(r => r.aiAnalysis?.healthScore);
  
  if (scoredRecords.length < 2) return { trend: 'insufficient_data' };

  const scores = scoredRecords.map(r => r.aiAnalysis.healthScore);
  const first = scores[0];
  const last = scores[scores.length - 1];
  const change = last - first;

  let trend = 'stable';
  if (change > 5) trend = 'improving';
  else if (change < -5) trend = 'declining';

  return {
    trend,
    score_change: Math.round(change),
    current_score: last,
    previous_score: first,
    average_score: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
  };
}

async function generateUserRecommendations(user, healthRecords, type) {
  const recommendations = [];

  try {
    // Health-based recommendations
    if ((type === 'all' || type === 'health') && healthRecords.length > 0) {
      const latestRecord = healthRecords[0];
      
      if (latestRecord.aiAnalysis?.recommendations) {
        recommendations.push(...latestRecord.aiAnalysis.recommendations.map(rec => ({
          type: 'health',
          category: 'medical',
          title: 'Health Recommendation',
          description: rec,
          priority: latestRecord.aiAnalysis.riskLevel === 'high' ? 'high' : 'medium',
          source: 'ai_analysis'
        })));
      }
    }

    // Lifestyle recommendations based on user profile
    if (type === 'all' || type === 'lifestyle') {
      const age = Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
      
      if (age > 50) {
        recommendations.push({
          type: 'lifestyle',
          category: 'prevention',
          title: 'Regular Health Screening',
          description: 'Consider annual health screenings including cardiovascular and cancer screening',
          ```javascript
          priority: 'medium',
          source: 'age_based'
        });
      }

      // Add exercise recommendations
      recommendations.push({
        type: 'lifestyle',
        category: 'fitness',
        title: 'Regular Physical Activity',
        description: 'Aim for at least 150 minutes of moderate-intensity exercise per week',
        priority: 'medium',
        source: 'general_health'
      });

      // Add nutrition recommendations
      if (user.medicalHistory?.some(h => h.condition.toLowerCase().includes('diabetes'))) {
        recommendations.push({
          type: 'lifestyle',
          category: 'nutrition',
          title: 'Diabetic Diet Management',
          description: 'Follow a balanced diet with controlled carbohydrate intake',
          priority: 'high',
          source: 'medical_history'
        });
      }
    }

    // Medication reminders
    if ((type === 'all' || type === 'medication') && user.currentMedications?.length > 0) {
      recommendations.push({
        type: 'medication',
        category: 'adherence',
        title: 'Medication Adherence',
        description: 'Take medications as prescribed and track any side effects',
        priority: 'high',
        source: 'current_medications'
      });
    }

    // Appointment recommendations
    if (type === 'all' || type === 'appointment') {
      const lastAppointment = await Appointment.findOne({
        userId: user._id,
        status: 'completed'
      }).sort({ appointmentDate: -1 });

      if (!lastAppointment || 
          (new Date() - new Date(lastAppointment.appointmentDate)) > 365 * 24 * 60 * 60 * 1000) {
        recommendations.push({
          type: 'appointment',
          category: 'preventive',
          title: 'Annual Health Check-up',
          description: 'Schedule your annual health check-up with a healthcare provider',
          priority: 'medium',
          source: 'preventive_care'
        });
      }
    }

    return recommendations.slice(0, 10); // Limit to 10 recommendations
  } catch (error) {
    logger.error('Error generating user recommendations:', error);
    return [];
  }
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in km
}

function getAvailabilityDate(availability) {
  const today = new Date();
  switch (availability) {
    case 'today':
      return today;
    case 'tomorrow':
      return new Date(today.getTime() + 24 * 60 * 60 * 1000);
    case 'week':
      return new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    case 'month':
      return new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    default:
      return today;
  }
}

async function filterByAvailability(doctors, availabilityDate) {
  const availableDoctors = [];
  
  for (const doctor of doctors) {
    try {
      const slots = await appointmentService.getAvailableTimeSlots(
        doctor.hospital.id,
        doctor.doctor_id,
        availabilityDate.toISOString().split('T')[0]
      );
      
      if (slots && slots.some(slot => slot.available)) {
        availableDoctors.push(doctor);
      }
    } catch (error) {
      // Skip doctors with availability check errors
      continue;
    }
  }
  
  return availableDoctors;
}

async function getNextAvailableSlot(hospitalId, doctorId) {
  try {
    const today = new Date();
    
    for (let i = 0; i < 14; i++) { // Check next 14 days
      const checkDate = new Date(today.getTime() + i * 24 * 60 * 60 * 1000);
      const dateString = checkDate.toISOString().split('T')[0];
      
      const slots = await appointmentService.getAvailableTimeSlots(hospitalId, doctorId, dateString);
      
      if (slots && slots.length > 0) {
        const availableSlot = slots.find(slot => slot.available);
        if (availableSlot) {
          return {
            date: dateString,
            time: availableSlot.time
          };
        }
      }
    }
    
    return null;
  } catch (error) {
    logger.error('Error getting next available slot:', error);
    return null;
  }
}

async function getDoctorAvailabilityWeek(hospitalId, doctorId) {
  try {
    const availability = {};
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
      const checkDate = new Date(today.getTime() + i * 24 * 60 * 60 * 1000);
      const dateString = checkDate.toISOString().split('T')[0];
      
      const slots = await appointmentService.getAvailableTimeSlots(hospitalId, doctorId, dateString);
      
      availability[dateString] = {
        date: dateString,
        day_name: checkDate.toLocaleDateString('en-US', { weekday: 'long' }),
        available_slots: slots ? slots.filter(slot => slot.available).length : 0,
        slots: slots || []
      };
    }
    
    return availability;
  } catch (error) {
    logger.error('Error getting doctor availability week:', error);
    return {};
  }
}

async function getDoctorReviews(hospitalId, doctorId) {
  try {
    // Get reviews from appointments for this specific doctor
    const appointments = await Appointment.find({
      hospitalId,
      doctorId,
      status: 'completed',
      rating: { $exists: true }
    })
    .populate('userId', 'firstName lastName')
    .sort({ completedAt: -1 })
    .limit(20);

    return appointments.map(appointment => ({
      rating: appointment.rating,
      feedback: appointment.feedback,
      date: appointment.completedAt,
      patient_name: appointment.userId ? 
        `${appointment.userId.firstName} ${appointment.userId.lastName.charAt(0)}.` : 
        'Anonymous',
      appointment_type: appointment.consultationType
    }));
  } catch (error) {
    logger.error('Error getting doctor reviews:', error);
    return [];
  }
}

async function updateDoctorRating(hospitalId, doctorId, newRating) {
  try {
    const hospital = await Hospital.findById(hospitalId);
    const doctor = hospital.doctors.id(doctorId);
    
    if (doctor) {
      // Calculate new average rating
      const appointments = await Appointment.find({
        hospitalId,
        doctorId,
        status: 'completed',
        rating: { $exists: true }
      });
      
      const totalRating = appointments.reduce((sum, apt) => sum + apt.rating, 0);
      const averageRating = totalRating / appointments.length;
      
      doctor.rating = Math.round(averageRating * 10) / 10; // Round to 1 decimal place
      await hospital.save();
    }
  } catch (error) {
    logger.error('Error updating doctor rating:', error);
  }
}

async function updateHospitalRating(hospitalId, newRating, userId, appointmentId) {
  try {
    const hospital = await Hospital.findById(hospitalId);
    
    // Add review to hospital
    hospital.reviews.push({
      userId,
      rating: newRating,
      appointmentId,
      date: new Date(),
      verified: true
    });
    
    // Recalculate hospital rating
    const totalRating = hospital.reviews.reduce((sum, review) => sum + review.rating, 0);
    hospital.rating = Math.round((totalRating / hospital.reviews.length) * 10) / 10;
    
    await hospital.save();
  } catch (error) {
    logger.error('Error updating hospital rating:', error);
  }
}

async function getUserNotifications(userId, filters) {
  try {
    const notifications = [];

    // Health-related notifications
    const recentHealthRecords = await HealthRecord.find({
      userId,
      date: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      'aiAnalysis.alertGenerated': true
    }).sort({ date: -1 }).limit(5);

    recentHealthRecords.forEach(record => {
      notifications.push({
        id: `health_${record._id}`,
        type: 'health',
        title: 'Health Alert',
        message: `${record.aiAnalysis.riskLevel.toUpperCase()} risk level detected`,
        date: record.date,
        read: false,
        priority: record.aiAnalysis.riskLevel === 'high' ? 'high' : 'medium',
        action_url: `/health-records/${record._id}`
      });
    });

    // Appointment notifications
    const upcomingAppointments = await Appointment.find({
      userId,
      appointmentDate: {
        $gte: new Date(),
        $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      },
      status: { $in: ['scheduled', 'confirmed'] }
    }).sort({ appointmentDate: 1 });

    upcomingAppointments.forEach(appointment => {
      const daysUntil = Math.ceil((new Date(appointment.appointmentDate) - new Date()) / (24 * 60 * 60 * 1000));
      
      notifications.push({
        id: `appointment_${appointment._id}`,
        type: 'appointment',
        title: 'Upcoming Appointment',
        message: `Appointment with Dr. ${appointment.doctorName} in ${daysUntil} day${daysUntil !== 1 ? 's' : ''}`,
        date: appointment.appointmentDate,
        read: false,
        priority: daysUntil <= 1 ? 'high' : 'medium',
        action_url: `/appointments/${appointment._id}`
      });
    });

    // Medication reminders
    const user = await User.findById(userId).select('currentMedications');
    if (user.currentMedications?.length > 0) {
      user.currentMedications.forEach(medication => {
        notifications.push({
          id: `medication_${medication._id}`,
          type: 'medication',
          title: 'Medication Reminder',
          message: `Time to take ${medication.name} - ${medication.dosage}`,
          date: new Date(),
          read: false,
          priority: 'medium',
          action_url: '/medications'
        });
      });
    }

    // Apply filters
    let filteredNotifications = notifications;
    
    if (filters.type) {
      filteredNotifications = filteredNotifications.filter(n => n.type === filters.type);
    }
    
    if (filters.status) {
      const isRead = filters.status === 'read';
      filteredNotifications = filteredNotifications.filter(n => n.read === isRead);
    }

    // Sort by priority and date
    filteredNotifications.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      }
      return new Date(b.date) - new Date(a.date);
    });

    // Apply pagination
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 20;
    const startIndex = (page - 1) * limit;
    const paginatedNotifications = filteredNotifications.slice(startIndex, startIndex + limit);

    return {
      notifications: paginatedNotifications,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(filteredNotifications.length / limit),
        total_notifications: filteredNotifications.length,
        unread_count: notifications.filter(n => !n.read).length
      },
      summary: {
        health_alerts: notifications.filter(n => n.type === 'health').length,
        appointment_reminders: notifications.filter(n => n.type === 'appointment').length,
        medication_reminders: notifications.filter(n => n.type === 'medication').length,
        high_priority: notifications.filter(n => n.priority === 'high').length
      }
    };
  } catch (error) {
    logger.error('Error getting user notifications:', error);
    return { notifications: [], pagination: {}, summary: {} };
  }
}

async function markNotificationAsRead(notificationId, userId) {
  try {
    // Implementation would depend on your notification storage system
    // For now, this is a placeholder
    logger.info(`Marking notification ${notificationId} as read for user ${userId}`);
    return true;
  } catch (error) {
    logger.error('Error marking notification as read:', error);
    throw error;
  }
}

async function anonymizeUserData(userId) {
  try {
    // Anonymize user data while preserving statistical value
    await User.findByIdAndUpdate(userId, {
      firstName: 'Deleted',
      lastName: 'User',
      email: `deleted_${userId}@example.com`,
      phone: '+1234567890',
      isActive: false,
      medicalHistory: [],
      currentMedications: [],
      allergies: [],
      emergencyContacts: []
    });

    // Anonymize health records
    await HealthRecord.updateMany(
      { userId },
      { 
        $unset: { 
          symptoms: 1, 
          notes: 1 
        } 
      }
    );

    // Keep appointments but anonymize personal data
    await Appointment.updateMany(
      { userId },
      { 
        $set: { 
          reason: 'Medical consultation',
          symptoms: [],
          patientNotes: ''
        }
      }
    );

    // Remove consultation logs
    await ConsultationLog.deleteMany({ userId });

    logger.info(`User data anonymized for user ${userId}`);
  } catch (error) {
    logger.error('Error anonymizing user data:', error);
    throw error;
  }
}

async function collectUserData(userId) {
  try {
    const [user, healthRecords, appointments, consultations] = await Promise.all([
      User.findById(userId).select('-password').lean(),
      HealthRecord.find({ userId }).lean(),
      Appointment.find({ userId }).populate('hospitalId', 'name').lean(),
      ConsultationLog.find({ userId }).lean()
    ]);

    return {
      export_info: {
        exported_at: new Date(),
        user_id: userId,
        data_types: ['profile', 'health_records', 'appointments', 'consultations']
      },
      personal_data: {
        profile: user,
        health_records: healthRecords,
        appointments: appointments,
        ai_consultations: consultations
      },
      metadata: {
        total_health_records: healthRecords.length,
        total_appointments: appointments.length,
        total_consultations: consultations.length,
        account_created: user.createdAt,
        last_updated: user.updatedAt
      }
    };
  } catch (error) {
    logger.error('Error collecting user data:', error);
    throw error;
  }
}

function convertUserDataToCSV(userData) {
  try {
    let csv = 'Data Type,Date,Details\n';

    // Add health records
    userData.personal_data.health_records.forEach(record => {
      const details = `BP: ${record.bloodPressure.systolic}/${record.bloodPressure.diastolic}, HR: ${record.additionalMetrics?.heartRate || 'N/A'}`;
      csv += `Health Record,${record.date},${details}\n`;
    });

    // Add appointments
    userData.personal_data.appointments.forEach(appointment => {
      const details = `${appointment.doctorName} - ${appointment.specialization} - ${appointment.status}`;
      csv += `Appointment,${appointment.appointmentDate},${details}\n`;
    });

    return csv;
  } catch (error) {
    logger.error('Error converting user data to CSV:', error);
    return 'Error generating CSV data';
  }
}

async function getAverageHealthScore(userId) {
  try {
    const records = await HealthRecord.find({
      userId,
      'aiAnalysis.healthScore': { $exists: true }
    }).limit(10).sort({ date: -1 });

    if (records.length === 0) return 0;

    const totalScore = records.reduce((sum, record) => sum + record.aiAnalysis.healthScore, 0);
    return Math.round(totalScore / records.length);
  } catch (error) {
    logger.error('Error calculating average health score:', error);
    return 0;
  }
}

async function getHealthImprovementTrend(userId) {
  try {
    const recentRecords = await HealthRecord.find({
      userId,
      'aiAnalysis.healthScore': { $exists: true }
    }).sort({ date: -1 }).limit(10);

    if (recentRecords.length < 2) return 'insufficient_data';

    const recentAvg = recentRecords.slice(0, 5).reduce((sum, r) => sum + r.aiAnalysis.healthScore, 0) / 5;
    const olderAvg = recentRecords.slice(5).reduce((sum, r) => sum + r.aiAnalysis.healthScore, 0) / (recentRecords.length - 5);

    const improvement = recentAvg - olderAvg;

    if (improvement > 5) return 'improving';
    if (improvement < -5) return 'declining';
    return 'stable';
  } catch (error) {
    logger.error('Error calculating health improvement trend:', error);
    return 'unknown';
  }
}

async function getPersonalizedRecommendations(userId, healthRecords) {
  try {
    const user = await User.findById(userId);
    const recommendations = [];

    // Recent health data analysis
    if (healthRecords.length > 0) {
      const latestRecord = healthRecords[0];
      
      if (latestRecord.aiAnalysis?.recommendations) {
        recommendations.push(...latestRecord.aiAnalysis.recommendations.map(rec => ({
          type: 'medical',
          recommendation: rec,
          priority: latestRecord.aiAnalysis.riskLevel === 'high' ? 'high' : 'medium'
        })));
      }
    }

    // Age-based recommendations
    const age = Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
    
    if (age >= 40 && age < 50) {
      recommendations.push({
        type: 'preventive',
        recommendation: 'Consider annual cardiovascular screening',
        priority: 'medium'
      });
    } else if (age >= 50) {
      recommendations.push({
        type: 'preventive',
        recommendation: 'Schedule regular cancer screenings and comprehensive health check-ups',
        priority: 'high'
      });
    }

    // Medical history based recommendations
    if (user.medicalHistory?.some(h => h.condition.toLowerCase().includes('diabetes'))) {
      recommendations.push({
        type: 'chronic_care',
        recommendation: 'Monitor blood sugar levels daily and maintain regular endocrinologist visits',
        priority: 'high'
      });
    }

    return recommendations.slice(0, 8);
  } catch (error) {
    logger.error('Error getting personalized recommendations:', error);
    return [];
  }
}

async function getHealthGoals(userId) {
  try {
    // This would ideally be stored in a separate goals collection
    // For now, generating based on user's health data
    const user = await User.findById(userId);
    const recentRecord = await HealthRecord.findOne({ userId }).sort({ date: -1 });
    
    const goals = [];

    if (recentRecord?.bloodPressure) {
      const { systolic, diastolic } = recentRecord.bloodPressure;
      
      if (systolic > 130 || diastolic > 80) {
        goals.push({
          type: 'blood_pressure',
          target: 'Reduce blood pressure to <130/80 mmHg',
          current_value: `${systolic}/${diastolic} mmHg`,
          target_value: '<130/80 mmHg',
          progress: Math.max(0, 100 - ((systolic - 130) + (diastolic - 80)) * 5),
          deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // 90 days
        });
      }
    }

    // Weight management goal
    if (recentRecord?.additionalMetrics?.weight) {
      goals.push({
        type: 'weight',
        target: 'Maintain healthy weight',
        current_value: `${recentRecord.additionalMetrics.weight} kg`,
        target_value: 'BMI 18.5-24.9',
        progress: 75, // This would be calculated based on BMI
        deadline: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000) // 180 days
      });
    }

    // Activity goal
    goals.push({
      type: 'activity',
      target: 'Regular health monitoring',
      current_value: 'Tracking health data',
      target_value: '5 records per week',
      progress: 60, // This would be calculated based on recent activity
      deadline: 'Ongoing'
    });

    return goals;
  } catch (error) {
    logger.error('Error getting health goals:', error);
    return [];
  }
}

async function getComparativeAnalysis(user, healthRecords) {
  try {
    if (healthRecords.length === 0) return null;

    const userAge = Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
    const latestRecord = healthRecords[0];

    // Mock comparative data - in production, this would come from anonymized population data
    const ageGroup = userAge < 30 ? '18-30' : userAge < 50 ? '30-50' : userAge < 65 ? '50-65' : '65+';
    
    const comparisonData = {
      blood_pressure: {
        user_systolic: latestRecord.bloodPressure.systolic,
        user_diastolic: latestRecord.bloodPressure.diastolic,
        population_avg_systolic: userAge < 30 ? 115 : userAge < 50 ? 125 : userAge < 65 ? 135 : 145,
        population_avg_diastolic: userAge < 30 ? 75 : userAge < 50 ? 80 : userAge < 65 ? 85 : 90,
        percentile: calculatePercentile(latestRecord.bloodPressure.systolic, userAge, 'systolic')
      },
      health_score: {
        user_score: latestRecord.aiAnalysis?.healthScore || 75,
        population_avg: 72,
        percentile: 65
      },
      age_group: ageGroup,
      comparison_note: generateComparisonNote(latestRecord, userAge)
    };

    return comparisonData;
  } catch (error) {
    logger.error('Error getting comparative analysis:', error);
    return null;
  }
}

function calculatePercentile(value, age, metric) {
  // Mock percentile calculation - in production, use actual population data
  if (metric === 'systolic') {
    const expectedValue = age < 30 ? 115 : age < 50 ? 125 : age < 65 ? 135 : 145;
    const difference = value - expectedValue;
    
    if (difference <= -10) return 25; // Better than average
    if (difference <= 0) return 50;   // Average
    if (difference <= 10) return 75;  // Slightly above average
    return 90; // Well above average
  }
  
  return 50; // Default
}

function generateComparisonNote(record, age) {
  const bp = record.bloodPressure;
  const expectedSystolic = age < 30 ? 115 : age < 50 ? 125 : age < 65 ? 135 : 145;
  
  if (bp.systolic <= expectedSystolic) {
    return 'Your blood pressure is within the healthy range for your age group.';
  } else if (bp.systolic <= expectedSystolic + 10) {
    return 'Your blood pressure is slightly above average for your age group.';
  } else {
    return 'Your blood pressure is significantly above average for your age group. Consider consultation with a healthcare provider.';
  }
}

async function generateVitalSignsSummary(records) {
  const summary = {
    blood_pressure: {
      average_systolic: 0,
      average_diastolic: 0,
      highest_reading: { systolic: 0, diastolic: 0, date: null },
      lowest_reading: { systolic: 999, diastolic: 999, date: null },
      trend: 'stable'
    },
    heart_rate: {
      average: 0,
      highest: 0,
      lowest: 999,
      readings_count: 0
    },
    weight: {
      current: 0,
      change: 0,
      trend: 'stable'
    }
  };

  let systolicSum = 0, diastolicSum = 0;
  let heartRateSum = 0, heartRateCount = 0;
  const weights = [];

  records.forEach(record => {
    // Blood pressure
    const bp = record.bloodPressure;
    systolicSum += bp.systolic;
    diastolicSum += bp.diastolic;

    if (bp.systolic > summary.blood_pressure.highest_reading.systolic) {
      summary.blood_pressure.highest_reading = {
        systolic: bp.systolic,
        diastolic: bp.diastolic,
        date: record.date
      };
    }

    if (bp.systolic < summary.blood_pressure.lowest_reading.systolic) {
      summary.blood_pressure.lowest_reading = {
        systolic: bp.systolic,
        diastolic: bp.diastolic,
        date: record.date
      };
    }

    // Heart rate
    if (record.additionalMetrics?.heartRate) {
      heartRateSum += record.additionalMetrics.heartRate;
      heartRateCount++;
      
      if (record.additionalMetrics.heartRate > summary.heart_rate.highest) {
        summary.heart_rate.highest = record.additionalMetrics.heartRate;
      }
      if (record.additionalMetrics.heartRate < summary.heart_rate.lowest) {
        summary.heart_rate.lowest = record.additionalMetrics.heartRate;
      }
    }

    // Weight
    if (record.additionalMetrics?.weight) {
      weights.push({
        value: record.additionalMetrics.weight,
        date: record.date
      });
    }
  });

  // Calculate averages
  summary.blood_pressure.average_systolic = Math.round(systolicSum / records.length);
  summary.blood_pressure.average_diastolic = Math.round(diastolicSum / records.length);
  
  if (heartRateCount > 0) {
    summary.heart_rate.average = Math.round(heartRateSum / heartRateCount);
    summary.heart_rate.readings_count = heartRateCount;
  }

  // Weight analysis
  if (weights.length > 0) {
    weights.sort((a, b) => new Date(a.date) - new Date(b.date));
    summary.weight.current = weights[weights.length - 1].value;
    
    if (weights.length > 1) {
      summary.weight.change = weights[weights.length - 1].value - weights[0].value;
      summary.weight.trend = summary.weight.change > 1 ? 'increasing' : 
                            summary.weight.change < -1 ? 'decreasing' : 'stable';
    }
  }

  return summary;
}

function generateRiskAssessment(records, user) {
  const latestRecord = records[0];
  const riskFactors = [];
  let overallRisk = 'low';

  // Age factor
  const age = Math.floor((new Date() - new Date(user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
  if (age > 65) {
    riskFactors.push('Advanced age');
    overallRisk = 'moderate';
  }

  // Blood pressure factor
  if (latestRecord?.bloodPressure) {
    const { systolic, diastolic } = latestRecord.bloodPressure;
    if (systolic > 140 || diastolic > 90) {
      riskFactors.push('High blood pressure');
      overallRisk = 'high';
    }
  }

  // Medical history factors
  if (user.medicalHistory?.length > 0) {
    const conditions = user.medicalHistory.map(h => h.condition.toLowerCase());
    
    if (conditions.some(c => c.includes('diabetes'))) {
      riskFactors.push('Diabetes');
      overallRisk = overallRisk === 'low' ? 'moderate' : 'high';
    }
    
    if (conditions.some(c => c.includes('heart'))) {
      riskFactors.push('Cardiovascular disease');
      overallRisk = 'high';
    }
  }

  return {
    overall_risk: overallRisk,
    risk_factors: riskFactors,
    recommendations: generateRiskBasedRecommendations(overallRisk, riskFactors)
  };
}

function generateRiskBasedRecommendations(riskLevel, riskFactors) {
  const recommendations = [];

  switch (riskLevel) {
    case 'high':
      recommendations.push('Schedule regular medical check-ups every 3-6 months');
      recommendations.push('Monitor vital signs daily');
      recommendations.push('Follow prescribed medication regimen strictly');
      break;
    case 'moderate':
      recommendations.push('Schedule medical check-ups every 6 months');
      recommendations.push('Monitor vital signs weekly');
      recommendations.push('Maintain healthy lifestyle habits');
      break;
    default:
      recommendations.push('Annual health check-ups');
      recommendations.push('Regular exercise and healthy diet');
      recommendations.push('Monitor vital signs monthly');
  }

  // Specific recommendations based on risk factors
  if (riskFactors.includes('High blood pressure')) {
    recommendations.push('Reduce sodium intake and increase potassium-rich foods');
  }
  
  if (riskFactors.includes('Diabetes')) {
    recommendations.push('Monitor blood sugar levels and maintain diabetic diet');
  }

  return recommendations;
}

function generateTrendsAnalysis(records) {
  if (records.length < 3) {
    return { message: 'Insufficient data for comprehensive trend analysis' };
  }

  // Sort records by date
  const sortedRecords = records.sort((a, b) => new Date(a.date) - new Date(b.date));
  
  // Analyze blood pressure trend
  const bpTrend = analyzeBPTrend(sortedRecords);
  
  // Analyze health score trend
  const healthScoreTrend = analyzeHealthScoreTrend(sortedRecords);
  
  // Analyze symptom frequency
  const symptomTrend = analyzeSymptomTrend(sortedRecords);

  return {
    blood_pressure_trend: bpTrend,
    health_score_trend: healthScoreTrend,
    symptom_trend: symptomTrend,
    overall_trend: determineOverallTrend(bpTrend, healthScoreTrend),
    period_analyzed: {
      from: sortedRecords[0].date,
      to: sortedRecords[sortedRecords.length - 1].date,
      total_records: sortedRecords.length
    }
  };
}

function analyzeSymptomTrend(records) {
  const symptomCounts = {};
  const recentSymptoms = {};
  
  const midPoint = Math.floor(records.length / 2);
  
  records.forEach((record, index) => {
    if (record.symptoms && record.symptoms.length > 0) {
      record.symptoms.forEach(symptom => {
        symptomCounts[symptom] = (symptomCounts[symptom] || 0) + 1;
        
        if (index >= midPoint) {
          recentSymptoms[symptom] = (recentSymptoms[symptom] || 0) + 1;
        }
      });
    }
  });

  const mostCommon = Object.entries(symptomCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5);

  return {
    most_common_symptoms: mostCommon.map(([symptom, count]) => ({
      symptom,
      frequency: count,
      recent_frequency: recentSymptoms[symptom] || 0
    })),
    symptom_free_records: records.filter(r => !r.symptoms || r.symptoms.length === 0).length,
    trend: Object.keys(recentSymptoms).length > Object.keys(symptomCounts).length / 2 ? 'increasing' : 'stable'
  };
}

function determineOverallTrend(bpTrend, healthScoreTrend) {
  const trends = [bpTrend.trend, healthScoreTrend.trend];
  
  if (trends.includes('improving') && !trends.includes('declining')) {
    return 'improving';
  } else if (trends.includes('declining') && !trends.includes('improving')) {
    return 'declining';
  } else {
    return 'stable';
  }
}

module.exports = router;
```

This completes the comprehensive user routes implementation with features including:

1. **User Management**: Registration, login, profile management, email verification
2. **Health Data Integration**: Medical history, medications, allergies management
3. **Dashboard & Analytics**: Comprehensive health insights and trends
4. **Appointment System**: Booking, cancellation, rescheduling, rating
5. **Doctor Search**: Advanced search with filters and availability
6. **AI Integration**: Health recommendations and consultations
7. **Notification System**: Health alerts and reminders
8. **Data Management**: Export, deletion, and privacy compliance
9. **Security Features**: Password reset, account management
10. **Health Analytics**: Comparative analysis, goals tracking, personalized insights

The implementation provides a complete user experience with robust health monitoring, intelligent recommendations, and seamless healthcare service access.