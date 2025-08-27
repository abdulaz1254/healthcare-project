// backend/routes/hospitalRoutes.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult, query } = require('express-validator');
const Hospital = require('../models/Hospital');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const HealthRecord = require('../models/HealthRecord');
const { authenticateHospital, authenticateUser } = require('../middleware/auth');
const appointmentService = require('../services/appointmentService');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

const router = express.Router();

// Hospital registration validation
const hospitalRegistrationValidation = [
  body('name')
    .notEmpty()
    .withMessage('Hospital name is required')
    .isLength({ min: 3, max: 100 })
    .withMessage('Hospital name must be between 3 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain uppercase, lowercase, number and special character'),
  body('registrationNumber')
    .notEmpty()
    .withMessage('Hospital registration number is required')
    .isLength({ min: 5, max: 50 })
    .withMessage('Registration number must be between 5 and 50 characters'),
  body('phone')
    .matches(/^\+?[1-9]\d{1,14}$/)
    .withMessage('Valid phone number is required'),
  body('address.street')
    .notEmpty()
    .withMessage('Street address is required'),
  body('address.city')
    .notEmpty()
    .withMessage('City is required'),
  body('address.state')
    .notEmpty()
    .withMessage('State is required'),
  body('address.zipCode')
    .matches(/^\d{5}(-\d{4})?$/)
    .withMessage('Valid zip code is required'),
  body('specializations')
    .isArray({ min: 1 })
    .withMessage('At least one specialization is required'),
  body('specializations.*')
    .isIn(['cardiology', 'neurology', 'orthopedics', 'pediatrics', 'dermatology', 
           'psychiatry', 'general_medicine', 'emergency_medicine', 'surgery', 
           'oncology', 'gynecology', 'urology', 'ophthalmology', 'ent'])
    .withMessage('Invalid specialization')
];

// Hospital Registration
router.post('/register', hospitalRegistrationValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      name,
      email,
      password,
      registrationNumber,
      phone,
      address,
      specializations,
      facilities,
      description,
      website,
      emergencyContact
    } = req.body;

    // Check if hospital already exists
    const existingHospital = await Hospital.findOne({
      $or: [{ email }, { registrationNumber }]
    });

    if (existingHospital) {
      return res.status(400).json({
        message: existingHospital.email === email 
          ? 'Hospital with this email already exists'
          : 'Hospital with this registration number already exists'
      });
    }

    // Geocode address (in production, use Google Maps Geocoding API)
    const coordinates = await geocodeAddress(address);

    // Create hospital
    const hospital = new Hospital({
      name,
      email,
      password,
      registrationNumber,
      phone,
      address: {
        ...address,
        coordinates
      },
      specializations,
      facilities: facilities || [],
      description,
      website,
      emergencyContact,
      partnershipStatus: 'pending',
      isVerified: false
    });

    await hospital.save();

    // Generate verification token
    const verificationToken = hospital.generateVerificationToken();
    await hospital.save();

    // Send verification email
    await emailService.sendEmail({
      to: hospital.email,
      subject: 'Hospital Registration - Email Verification Required',
      template: 'hospital-verification',
      data: {
        hospitalName: hospital.name,
        verificationToken,
        verificationUrl: `${process.env.FRONTEND_URL}/hospital/verify/${verificationToken}`
      }
    });

    // Send notification to admin about new hospital registration
    await emailService.sendEmail({
      to: process.env.ADMIN_EMAIL,
      subject: 'New Hospital Partnership Application',
      template: 'new-hospital-application',
      data: {
        hospitalName: hospital.name,
        registrationNumber: hospital.registrationNumber,
        email: hospital.email,
        specializations: hospital.specializations,
        adminUrl: `${process.env.ADMIN_URL}/hospitals/pending`
      }
    });

    // Generate JWT token (limited access until verified)
    const token = jwt.sign(
      { 
        id: hospital._id, 
        email: hospital.email,
        type: 'hospital',
        verified: false
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    res.status(201).json({
      message: 'Hospital registered successfully. Please check your email for verification instructions.',
      hospital: {
        id: hospital._id,
        name: hospital.name,
        email: hospital.email,
        registrationNumber: hospital.registrationNumber,
        partnershipStatus: hospital.partnershipStatus,
        isVerified: hospital.isVerified
      },
      token,
      next_steps: [
        'Verify your email address',
        'Wait for admin approval',
        'Complete hospital profile setup',
        'Add doctor information'
      ]
    });

  } catch (error) {
    logger.error('Hospital registration error:', error);
    res.status(500).json({
      message: 'Registration failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Email verification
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

    const hospital = await Hospital.findOne({
      verificationToken: token,
      verificationTokenExpiry: { $gt: new Date() }
    });

    if (!hospital) {
      return res.status(400).json({
        message: 'Invalid or expired verification token'
      });
    }

    hospital.isVerified = true;
    hospital.verificationToken = undefined;
    hospital.verificationTokenExpiry = undefined;
    await hospital.save();

    res.json({
      message: 'Email verified successfully. Your application is now pending admin approval.',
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

// Hospital Login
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

    const { email, password } = req.body;

    // Find hospital with password
    const hospital = await Hospital.findOne({ email }).select('+password');
    if (!hospital) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    // Check password
    const isPasswordValid = await hospital.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    // Check if email is verified
    if (!hospital.isVerified) {
      return res.status(401).json({
        message: 'Please verify your email address before logging in',
        requires_verification: true
      });
    }

    // Check partnership status
    if (hospital.partnershipStatus === 'rejected') {
      return res.status(403).json({
        message: 'Your hospital partnership application has been rejected. Please contact support for more information.'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: hospital._id,
        email: hospital.email,
        type: 'hospital',
        verified: hospital.isVerified,
        approved: hospital.partnershipStatus === 'approved'
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    // Update last login
    await hospital.updateLastLogin();

    res.json({
      message: 'Login successful',
      token,
      hospital: {
        id: hospital._id,
        name: hospital.name,
        email: hospital.email,
        partnershipStatus: hospital.partnershipStatus,
        isVerified: hospital.isVerified,
        profileComplete: hospital.isProfileComplete()
      },
      requires_profile_completion: !hospital.isProfileComplete(),
      dashboard_access: hospital.partnershipStatus === 'approved'
    });

  } catch (error) {
    logger.error('Hospital login error:', error);
    res.status(500).json({
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get hospital profile
router.get('/profile', authenticateHospital, async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.hospital._id)
      .select('-password -verificationToken -passwordResetToken')
      .lean();

    if (!hospital) {
      return res.status(404).json({
        message: 'Hospital not found'
      });
    }

    // Get additional statistics
    const stats = await getHospitalStats(hospital._id);

    res.json({
      hospital: {
        ...hospital,
        profile_completion: calculateProfileCompletion(hospital),
        stats
      }
    });

  } catch (error) {
    logger.error('Error fetching hospital profile:', error);
    res.status(500).json({
      message: 'Failed to fetch hospital profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update hospital profile
router.put('/profile', [
  authenticateHospital,
  body('name').optional().isLength({ min: 3, max: 100 }),
  body('phone').optional().matches(/^\+?[1-9]\d{1,14}$/),
  body('description').optional().isLength({ max: 2000 }),
  body('website').optional().isURL(),
  body('facilities').optional().isArray()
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
      'name', 'phone', 'description', 'website', 'facilities', 
      'emergencyContact', 'operatingHours', 'insuranceAccepted'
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
      updateFields.address = {
        ...req.body.address,
        coordinates
      };
    }

    const hospital = await Hospital.findByIdAndUpdate(
      req.hospital._id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      message: 'Hospital profile updated successfully',
      hospital: {
        ...hospital.toObject(),
        profile_completion: calculateProfileCompletion(hospital)
      }
    });

  } catch (error) {
    logger.error('Error updating hospital profile:', error);
    res.status(500).json({
      message: 'Failed to update hospital profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Add doctor to hospital
router.post('/doctors', [
  authenticateHospital,
  body('name').notEmpty().withMessage('Doctor name is required'),
  body('specialization').isIn(['cardiology', 'neurology', 'orthopedics', 'pediatrics', 
    'dermatology', 'psychiatry', 'general_medicine', 'emergency_medicine', 'surgery'])
    .withMessage('Valid specialization is required'),
  body('qualifications').notEmpty().withMessage('Qualifications are required'),
  body('experience').isInt({ min: 0, max: 60 }).withMessage('Experience must be between 0 and 60 years'),
  body('consultationFee').isFloat({ min: 0 }).withMessage('Consultation fee must be a positive number'),
  body('availableSlots').isArray({ min: 1 }).withMessage('At least one available slot is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    if (req.hospital.partnershipStatus !== 'approved') {
      return res.status(403).json({
        message: 'Only approved hospitals can add doctors'
      });
    }

    const {
      name,
      specialization,
      qualifications,
      experience,
      consultationFee,
      availableSlots,
      bio,
      languages,
      imageUrl
    } = req.body;

    // Validate available slots format
    const validSlots = validateAvailableSlots(availableSlots);
    if (!validSlots.isValid) {
      return res.status(400).json({
        message: 'Invalid available slots format',
        error: validSlots.error
      });
    }

    const hospital = await Hospital.findById(req.hospital._id);

    // Check if doctor limit reached (for basic plan)
    if (hospital.doctors.length >= 50) { // Arbitrary limit
      return res.status(400).json({
        message: 'Doctor limit reached. Please contact support to add more doctors.'
      });
    }

    // Add doctor
    const newDoctor = {
      name,
      specialization,
      qualifications,
      experience,
      consultationFee,
      availableSlots: availableSlots,
      bio,
      languages: languages || ['English'],
      imageUrl,
      isActive: true,
      dateAdded: new Date()
    };

    hospital.doctors.push(newDoctor);
    await hospital.save();

    const addedDoctor = hospital.doctors[hospital.doctors.length - 1];

    // Send real-time notification
    const io = req.app.get('io');
    io.emit('doctor-added', {
      hospitalId: hospital._id,
      doctor: addedDoctor,
      timestamp: new Date()
    });

    res.status(201).json({
      message: 'Doctor added successfully',
      doctor: addedDoctor
    });

  } catch (error) {
    logger.error('Error adding doctor:', error);
    res.status(500).json({
      message: 'Failed to add doctor',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update doctor information
router.put('/doctors/:doctorId', [
  authenticateHospital,
  body('name').optional().notEmpty(),
  body('consultationFee').optional().isFloat({ min: 0 }),
  body('experience').optional().isInt({ min: 0, max: 60 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { doctorId } = req.params;
    const updateFields = req.body;

    const hospital = await Hospital.findById(req.hospital._id);
    const doctor = hospital.doctors.id(doctorId);

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor not found'
      });
    }

    // Update doctor fields
    Object.keys(updateFields).forEach(key => {
      if (updateFields[key] !== undefined) {
        doctor[key] = updateFields[key];
      }
    });

    await hospital.save();

    res.json({
      message: 'Doctor information updated successfully',
      doctor: doctor
    });

  } catch (error) {
    logger.error('Error updating doctor:', error);
    res.status(500).json({
      message: 'Failed to update doctor information',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get doctor availability
router.get('/doctors/:doctorId/availability', [
  query('date').isISO8601().withMessage('Valid date is required'),
  query('duration').optional().isInt({ min: 15, max: 120 }).withMessage('Duration must be between 15 and 120 minutes')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { doctorId } = req.params;
    const { date, duration = 30 } = req.query;

    // Can be accessed by both hospitals and users
    let hospitalId;
    if (req.hospital) {
      hospitalId = req.hospital._id;
    } else if (req.user) {
      // If called by user, need to find hospital by doctor
      const hospital = await Hospital.findOne({ 'doctors._id': doctorId });
      if (!hospital) {
        return res.status(404).json({ message: 'Doctor not found' });
      }
      hospitalId = hospital._id;
    } else {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const timeSlots = await appointmentService.getAvailableTimeSlots(
      hospitalId,
      doctorId,
      date,
      duration
    );

    res.json({
      doctor_id: doctorId,
      date: date,
      available_slots: timeSlots,
      slot_duration: duration,
      total_available_slots: timeSlots.filter(slot => slot.available).length
    });

  } catch (error) {
    logger.error('Error fetching doctor availability:', error);
    res.status(500).json({
      message: 'Failed to fetch doctor availability',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Deactivate/Activate doctor
router.patch('/doctors/:doctorId/status', [
  authenticateHospital,
  body('isActive').isBoolean().withMessage('isActive must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { doctorId } = req.params;
    const { isActive } = req.body;

    const hospital = await Hospital.findById(req.hospital._id);
    const doctor = hospital.doctors.id(doctorId);

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor not found'
      });
    }

    doctor.isActive = isActive;
    await hospital.save();

    // If deactivating, check for future appointments and notify patients
    if (!isActive) {
      await handleDoctorDeactivation(hospital._id, doctorId);
    }

    res.json({
      message: `Doctor ${isActive ? 'activated' : 'deactivated'} successfully`,
      doctor: {
        id: doctor._id,
        name: doctor.name,
        isActive: doctor.isActive
      }
    });

  } catch (error) {
    logger.error('Error updating doctor status:', error);
    res.status(500).json({
      message: 'Failed to update doctor status',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get hospital dashboard data
router.get('/dashboard', authenticateHospital, async (req, res) => {
  try {
    if (req.hospital.partnershipStatus !== 'approved') {
      return res.status(403).json({
        message: 'Dashboard access requires approved partnership status',
        current_status: req.hospital.partnershipStatus
      });
    }

    const { period = '7d' } = req.query;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 7;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Get comprehensive dashboard statistics
    const dashboardData = await Promise.all([
      getAppointmentStats(req.hospital._id, startDate),
      getDoctorStats(req.hospital._id),
      getRevenueStats(req.hospital._id, startDate),
      getPatientStats(req.hospital._id, startDate),
      getRecentAppointments(req.hospital._id),
      getUpcomingAppointments(req.hospital._id),
      getRatingsAndReviews(req.hospital._id),
      getPopularServices(req.hospital._id, startDate)
    ]);

    const [
      appointmentStats,
      doctorStats,
      revenueStats,
      patientStats,
      recentAppointments,
      upcomingAppointments,
      ratingsAndReviews,
      popularServices
    ] = dashboardData;

    res.json({
      hospital_info: {
        name: req.hospital.name,
        id: req.hospital._id,
        partnership_status: req.hospital.partnershipStatus,
        total_doctors: req.hospital.doctors.length,
        active_doctors: req.hospital.doctors.filter(d => d.isActive).length,
        specializations: req.hospital.specializations,
        rating: req.hospital.rating,
        total_reviews: req.hospital.reviews.length
      },
      statistics: {
        appointments: appointmentStats,
        doctors: doctorStats,
        revenue: revenueStats,
        patients: patientStats
      },
      recent_appointments: recentAppointments,
      upcoming_appointments: upcomingAppointments,
      ratings_and_reviews: ratingsAndReviews,
      popular_services: popularServices,
      performance_metrics: {
        appointment_completion_rate: calculateCompletionRate(appointmentStats),
        average_rating: req.hospital.rating,
        patient_satisfaction: calculatePatientSatisfaction(ratingsAndReviews),
        revenue_growth: calculateRevenueGrowth(revenueStats)
      },
      generated_at: new Date(),
      period: `${days} days`
    });

  } catch (error) {
    logger.error('Error fetching hospital dashboard:', error);
    res.status(500).json({
      message: 'Failed to fetch dashboard data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get hospital appointments
router.get('/appointments', [
  authenticateHospital,
  query('date').optional().isISO8601().withMessage('Valid date format required'),
  query('status').optional().isIn(['scheduled', 'confirmed', 'completed', 'cancelled'])
    .withMessage('Invalid status'),
  query('doctorId').optional().isMongoId().withMessage('Valid doctor ID required'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    if (req.hospital.partnershipStatus !== 'approved') {
      return res.status(403).json({
        message: 'Appointments access requires approved partnership status'
      });
    }

    const {
      date,
      status,
      doctorId,
      page = 1,
      limit = 20
    } = req.query;

    const query = { hospitalId: req.hospital._id };

    // Add filters
    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      query.appointmentDate = { $gte: startDate, $lte: endDate };
    }

    if (status) {
      query.status = status;
    }

    if (doctorId) {
      // Verify doctor belongs to hospital
      const hospital = await Hospital.findById(req.hospital._id);
      const doctor = hospital.doctors.id(doctorId);
      if (!doctor) {
        return res.status(400).json({
          message: 'Doctor not found in your hospital'
        });
      }
      query.doctorId = doctorId;
    }

    const appointments = await Appointment.find(query)
      .populate('userId', 'firstName lastName email phone dateOfBirth')
      .sort({ appointmentDate: -1, appointmentTime: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const totalAppointments = await Appointment.countDocuments(query);

    // Enhance appointments with additional info
    const enhancedAppointments = appointments.map(appointment => {
      const doctor = req.hospital.doctors.id(appointment.doctorId);
      return {
        ...appointment,
        doctor_info: doctor ? {
          name: doctor.name,
          specialization: doctor.specialization
        } : null,
        patient_age: appointment.userId?.dateOfBirth 
          ? Math.floor((new Date() - new Date(appointment.userId.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000))
          : null
      };
    });

    res.json({
      appointments: enhancedAppointments,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(totalAppointments / limit),
        total_appointments: totalAppointments,
        has_next: page * limit < totalAppointments,
        has_prev: page > 1
      },
      filters_applied: {
        date,
        status,
        doctor_id: doctorId
      }
    });

  } catch (error) {
    logger.error('Error fetching hospital appointments:', error);
    res.status(500).json({
      message: 'Failed to fetch appointments',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update appointment status
router.patch('/appointments/:appointmentId/status', [
  authenticateHospital,
  body('status').isIn(['confirmed', 'completed', 'cancelled'])
    .withMessage('Status must be confirmed, completed, or cancelled'),
  body('notes').optional().isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters'),
  body('cancellation_reason').optional().isLength({ max: 500 })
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
    const { status, notes, cancellation_reason } = req.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      hospitalId: req.hospital._id
    }).populate('userId', 'firstName lastName email');

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found'
      });
    }

    // Validate status transition
    const validTransitions = {
      'scheduled': ['confirmed', 'cancelled'],
      'confirmed': ['completed', 'cancelled'],
      'completed': [],
      'cancelled': []
    };

    if (!validTransitions[appointment.status].includes(status)) {
      return res.status(400).json({
        message: `Cannot change status from ${appointment.status} to ${status}`
      });
    }

    // Update appointment
    appointment.status = status;
    if (notes) appointment.doctorNotes = notes;
    if (status === 'cancelled' && cancellation_reason) {
      appointment.cancellationReason = cancellation_reason;
      appointment.cancelledAt = new Date();
    }
    if (status === 'confirmed') appointment.confirmedAt = new Date();
    if (status === 'completed') appointment.completedAt = new Date();

    await appointment.save();

    // Send notification to patient
    await sendAppointmentStatusNotification(appointment, status);

    // Send real-time update
    const io = req.app.get('io');
    io.to(`user-${appointment.userId._id}`).emit('appointment-status-updated', {
      appointmentId: appointment._id,
      status,
      hospitalName: req.hospital.name,
      timestamp: new Date()
    });

    res.json({
      message: `Appointment ${status} successfully`,
      appointment: {
        id: appointment._id,
        status: appointment.status,
        patient_name: `${appointment.userId.firstName} ${appointment.userId.lastName}`,
        appointment_date: appointment.appointmentDate,
        appointment_time: appointment.appointmentTime
      }
    });

  } catch (error) {
    logger.error('Error updating appointment status:', error);
    res.status(500).json({
      message: 'Failed to update appointment status',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Add prescription to appointment
router.post('/appointments/:appointmentId/prescription', [
  authenticateHospital,
  body('medications').isArray({ min: 1 }).withMessage('At least one medication is required'),
  body('medications.*.medication').notEmpty().withMessage('Medication name is required'),
  body('medications.*.dosage').notEmpty().withMessage('Dosage is required'),
  body('medications.*.frequency').notEmpty().withMessage('Frequency is required'),
  body('medications.*.duration').notEmpty().withMessage('Duration is required')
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
    const { medications, additional_instructions, follow_up_required, follow_up_date } = req.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      hospitalId: req.hospital._id,
      status: { $in: ['confirmed', 'completed'] }
    }).populate('userId', 'firstName lastName email');

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found or not eligible for prescription'
      });
    }

    // Add prescription
    appointment.prescription = medications.map(med => ({
      medication: med.medication,
      dosage: med.dosage,
      frequency: med.frequency,
      duration: med.duration,
      instructions: med.instructions || ''
    }));

    appointment.additionalInstructions = additional_instructions;
    appointment.followUpRequired = follow_up_required;
    if (follow_up_date) appointment.followUpDate = new Date(follow_up_date);

    // Mark as completed if not already
    if (appointment.status !== 'completed') {
      appointment.status = 'completed';
      appointment.completedAt = new Date();
    }

    await appointment.save();

    // Send prescription to patient via email
    await emailService.sendEmail({
      to: appointment.userId.email,
      subject: 'Prescription - Healthcare AI Platform',
      template: 'prescription',
      data: {
        patientName: `${appointment.userId.firstName} ${appointment.userId.lastName}`,
        hospitalName: req.hospital.name,
        doctorName: appointment.doctorName,
        appointmentDate: appointment.appointmentDate.toDateString(),
        medications: appointment.prescription,
        additionalInstructions: additional_instructions,
        followUpRequired: follow_up_required,
        followUpDate: follow_up_date
      }
    });

    res.json({
      message: 'Prescription added successfully',
      appointment_id: appointment._id,
      prescription: appointment.prescription,
      follow_up_required: appointment.followUpRequired
    });

  } catch (error) {
    logger.error('Error adding prescription:', error);
    res.status(500).json({
      message: 'Failed to add prescription',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get nearby hospitals for users
router.get('/nearby', [
  query('latitude').isFloat().withMessage('Valid latitude is required'),
  query('longitude').isFloat().withMessage('Valid longitude is required'),
  query('specialization').optional().isIn(['cardiology', 'neurology', 'orthopedics', 'pediatrics'])
    .withMessage('Invalid specialization'),
  query('radius').optional().isInt({ min: 1, max: 100 }).withMessage('Radius must be between 1 and 100 km'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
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
      latitude,
      longitude,
      specialization,
      radius = 25, // Default 25km radius
      limit = 10
    } = req.query;

    const query = {
      partnershipStatus: 'approved',
      isVerified: true,
      'address.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      }
    };

    if (specialization) {
      query.specializations = specialization;
    }

    const hospitals = await Hospital.find(query)
      .select('-password -verificationToken -passwordResetToken -reviews.userId')
      .limit(limit)
      .lean();

    // Enhance hospital data with availability and distance
    const enhancedHospitals = await Promise.all(
      hospitals.map(async (hospital) => {
        // Calculate distance
        const distance = calculateDistance(
          parseFloat(latitude),
          parseFloat(longitude),
          hospital.address.coordinates.latitude,
          hospital.address.coordinates.longitude
        );

        // Get available doctors for the specialization
        const availableDoctors = specialization
          ? hospital.doctors.filter(d => d.specialization === specialization && d.isActive)
          : hospital.doctors.filter(d => d.isActive);

        // Get earliest available appointment
        const earliestSlot = await getEarliestAvailableSlot(hospital._id, availableDoctors);

        return {
          id: hospital._id,
          name: hospital.name,
          address: hospital.address,
          phone: hospital.phone,
          specializations: hospital.specializations,
          rating: hospital.rating,
          total_reviews: hospital.reviews?.length || 0,
          facilities: hospital.facilities,
          distance: Math.round(distance * 10) / 10, // Round to 1 decimal
          available_doctors: availableDoctors.length,
          doctors: availableDoctors.map(doctor => ({
            id: doctor._id,
            name: doctor.name,
            specialization: doctor.specialization,
            experience: doctor.experience,
            consultationFee: doctor.consultationFee,
            rating: doctor.rating || 0
          })),
          earliest_available_slot: earliestSlot,
          operating_hours: hospital.operatingHours,
          emergency_services: hospital.emergencyServices || false
        };
      })
    );

    // Sort by distance and rating
    enhancedHospitals.sort((a, b) => {
           // Prioritize rating, then distance
      const ratingDiff = (b.rating || 0) - (a.rating || 0);
      if (Math.abs(ratingDiff) > 0.5) return ratingDiff;
      return a.distance - b.distance;
    });

    res.json({
      hospitals: enhancedHospitals,
      search_parameters: {
        location: { latitude: parseFloat(latitude), longitude: parseFloat(longitude) },
        specialization: specialization || 'all',
        radius_km: radius,
        results_count: enhancedHospitals.length
      },
      filters_available: {
        specializations: [...new Set(enhancedHospitals.flatMap(h => h.specializations))],
        max_distance: Math.max(...enhancedHospitals.map(h => h.distance)),
        price_range: {
          min: Math.min(...enhancedHospitals.flatMap(h => h.doctors.map(d => d.consultationFee))),
          max: Math.max(...enhancedHospitals.flatMap(h => h.doctors.map(d => d.consultationFee)))
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching nearby hospitals:', error);
    res.status(500).json({
      message: 'Failed to fetch nearby hospitals',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get hospital details for public view
router.get('/:hospitalId/details', [
  query('include_doctors').optional().isBoolean().withMessage('include_doctors must be boolean'),
  query('include_reviews').optional().isBoolean().withMessage('include_reviews must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { hospitalId } = req.params;
    const { include_doctors = true, include_reviews = true } = req.query;

    const hospital = await Hospital.findOne({
      _id: hospitalId,
      partnershipStatus: 'approved',
      isVerified: true
    }).select('-password -verificationToken -passwordResetToken').lean();

    if (!hospital) {
      return res.status(404).json({
        message: 'Hospital not found or not available'
      });
    }

    // Build response
    const hospitalDetails = {
      id: hospital._id,
      name: hospital.name,
      description: hospital.description,
      address: hospital.address,
      phone: hospital.phone,
      email: hospital.email,
      website: hospital.website,
      specializations: hospital.specializations,
      facilities: hospital.facilities,
      rating: hospital.rating,
      total_reviews: hospital.reviews?.length || 0,
      operating_hours: hospital.operatingHours,
      emergency_services: hospital.emergencyServices || false,
      insurance_accepted: hospital.insuranceAccepted || [],
      established_year: hospital.establishedYear,
      bed_count: hospital.bedCount,
      accreditations: hospital.accreditations || []
    };

    // Include doctors if requested
    if (include_doctors) {
      hospitalDetails.doctors = hospital.doctors
        .filter(doctor => doctor.isActive)
        .map(doctor => ({
          id: doctor._id,
          name: doctor.name,
          specialization: doctor.specialization,
          qualifications: doctor.qualifications,
          experience: doctor.experience,
          consultationFee: doctor.consultationFee,
          bio: doctor.bio,
          languages: doctor.languages,
          rating: doctor.rating || 0,
          total_reviews: doctor.reviews?.length || 0,
          available_days: doctor.availableSlots?.map(slot => slot.day) || []
        }));
    }

    // Include reviews if requested
    if (include_reviews && hospital.reviews?.length > 0) {
      hospitalDetails.reviews = hospital.reviews
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 10) // Latest 10 reviews
        .map(review => ({
          id: review._id,
          rating: review.rating,
          comment: review.comment,
          date: review.date,
          patient_name: review.patientName || 'Anonymous', // Don't expose user IDs
          verified: review.verified || false
        }));
    }

    // Get additional statistics
    const stats = await getPublicHospitalStats(hospitalId);
    hospitalDetails.statistics = stats;

    res.json({
      hospital: hospitalDetails,
      last_updated: hospital.updatedAt
    });

  } catch (error) {
    logger.error('Error fetching hospital details:', error);
    res.status(500).json({
      message: 'Failed to fetch hospital details',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Submit hospital review (user must be authenticated and have completed appointment)
router.post('/:hospitalId/review', [
  authenticateUser,
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().isLength({ max: 1000 }).withMessage('Comment cannot exceed 1000 characters'),
  body('appointment_id').isMongoId().withMessage('Valid appointment ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { hospitalId } = req.params;
    const { rating, comment, appointment_id } = req.body;

    // Verify user had an appointment at this hospital
    const appointment = await Appointment.findOne({
      _id: appointment_id,
      userId: req.user._id,
      hospitalId: hospitalId,
      status: 'completed'
    });

    if (!appointment) {
      return res.status(400).json({
        message: 'You can only review hospitals where you have completed an appointment'
      });
    }

    // Check if user already reviewed this hospital
    const hospital = await Hospital.findById(hospitalId);
    const existingReview = hospital.reviews.find(review => 
      review.userId.toString() === req.user._id.toString()
    );

    if (existingReview) {
      return res.status(400).json({
        message: 'You have already reviewed this hospital'
      });
    }

    // Add review
    const newReview = {
      userId: req.user._id,
      rating,
      comment,
      date: new Date(),
      appointmentId: appointment_id,
      verified: true,
      patientName: `${req.user.firstName} ${req.user.lastName.charAt(0)}.` // Partially anonymized
    };

    hospital.reviews.push(newReview);

    // Recalculate hospital rating
    const totalRating = hospital.reviews.reduce((sum, review) => sum + review.rating, 0);
    hospital.rating = totalRating / hospital.reviews.length;

    await hospital.save();

    res.json({
      message: 'Review submitted successfully',
      review: {
        rating: newReview.rating,
        comment: newReview.comment,
        date: newReview.date
      },
      hospital_rating: hospital.rating
    });

  } catch (error) {
    logger.error('Error submitting hospital review:', error);
    res.status(500).json({
      message: 'Failed to submit review',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get hospital analytics (internal use)
router.get('/analytics/overview', authenticateHospital, async (req, res) => {
  try {
    if (req.hospital.partnershipStatus !== 'approved') {
      return res.status(403).json({
        message: 'Analytics access requires approved partnership status'
      });
    }

    const { period = '30d', metric = 'all' } = req.query;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const analytics = await generateHospitalAnalytics(req.hospital._id, startDate, metric);

    res.json({
      analytics,
      period: `${days} days`,
      hospital_id: req.hospital._id,
      generated_at: new Date()
    });

  } catch (error) {
    logger.error('Error fetching hospital analytics:', error);
    res.status(500).json({
      message: 'Failed to fetch analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Hospital password reset request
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
    const hospital = await Hospital.findOne({ email });

    if (!hospital) {
      // Don't reveal if email exists or not
      return res.json({
        message: 'If a hospital account with this email exists, password reset instructions have been sent.'
      });
    }

    const resetToken = hospital.generatePasswordResetToken();
    await hospital.save();

    await emailService.sendEmail({
      to: hospital.email,
      subject: 'Password Reset Request - Healthcare AI Platform',
      template: 'hospital-password-reset',
      data: {
        hospitalName: hospital.name,
        resetToken,
        resetUrl: `${process.env.FRONTEND_URL}/hospital/reset-password/${resetToken}`,
        expiryTime: '1 hour'
      }
    });

    res.json({
      message: 'Password reset instructions have been sent to your email address.'
    });

  } catch (error) {
    logger.error('Hospital password reset request error:', error);
    res.status(500).json({
      message: 'Failed to process password reset request',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Hospital password reset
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

    const hospital = await Hospital.findOne({
      passwordResetToken: token,
      passwordResetExpiry: { $gt: new Date() }
    }).select('+password');

    if (!hospital) {
      return res.status(400).json({
        message: 'Invalid or expired reset token'
      });
    }

    hospital.password = password;
    hospital.passwordResetToken = undefined;
    hospital.passwordResetExpiry = undefined;
    await hospital.save();

    res.json({
      message: 'Password reset successfully'
    });

  } catch (error) {
    logger.error('Hospital password reset error:', error);
    res.status(500).json({
      message: 'Failed to reset password',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Helper Functions

async function geocodeAddress(address) {
  try {
    // In production, integrate with Google Maps Geocoding API
    // For now, returning mock coordinates based on city
    const cityCoordinates = {
      'new york': { latitude: 40.7128, longitude: -74.0060 },
      'los angeles': { latitude: 34.0522, longitude: -118.2437 },
      'chicago': { latitude: 41.8781, longitude: -87.6298 },
      'houston': { latitude: 29.7604, longitude: -95.3698 },
      'phoenix': { latitude: 33.4484, longitude: -112.0740 }
    };

    const city = address.city.toLowerCase();
    if (cityCoordinates[city]) {
      return cityCoordinates[city];
    }

    // Default coordinates if city not found
    return { latitude: 39.8283, longitude: -98.5795 }; // Center of US

  } catch (error) {
    logger.error('Geocoding error:', error);
    return { latitude: 0, longitude: 0 };
  }
}

function validateAvailableSlots(slots) {
  try {
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;

    for (const slot of slots) {
      if (!slot.day || !validDays.includes(slot.day.toLowerCase())) {
        return { isValid: false, error: 'Invalid day specified' };
      }

      if (!slot.startTime || !slot.endTime) {
        return { isValid: false, error: 'Start time and end time are required' };
      }

      if (!timeRegex.test(slot.startTime) || !timeRegex.test(slot.endTime)) {
        return { isValid: false, error: 'Invalid time format. Use HH:MM format' };
      }

      const start = new Date(`2000-01-01 ${slot.startTime}`);
      const end = new Date(`2000-01-01 ${slot.endTime}`);

      if (start >= end) {
        return { isValid: false, error: 'End time must be after start time' };
      }

      if (!slot.maxPatients || slot.maxPatients < 1 || slot.maxPatients > 50) {
        return { isValid: false, error: 'Max patients must be between 1 and 50' };
      }
    }

    return { isValid: true };
  } catch (error) {
    return { isValid: false, error: 'Invalid slot format' };
  }
}

async function getHospitalStats(hospitalId) {
  try {
    const [appointmentCount, doctorCount, patientCount, avgRating] = await Promise.all([
      Appointment.countDocuments({ hospitalId }),
      Hospital.findById(hospitalId).then(h => h.doctors.length),
      Appointment.distinct('userId', { hospitalId }).then(patients => patients.length),
      Hospital.findById(hospitalId).then(h => h.rating || 0)
    ]);

    return {
      total_appointments: appointmentCount,
      total_doctors: doctorCount,
      total_patients: patientCount,
      average_rating: avgRating
    };
  } catch (error) {
    logger.error('Error getting hospital stats:', error);
    return {
      total_appointments: 0,
      total_doctors: 0,
      total_patients: 0,
      average_rating: 0
    };
  }
}

function calculateProfileCompletion(hospital) {
  let score = 0;
  const maxScore = 100;

  // Basic info (40 points)
  if (hospital.name) score += 10;
  if (hospital.description) score += 10;
  if (hospital.phone) score += 5;
  if (hospital.website) score += 5;
  if (hospital.address && hospital.address.street) score += 10;

  // Services info (30 points)
  if (hospital.specializations && hospital.specializations.length > 0) score += 15;
  if (hospital.facilities && hospital.facilities.length > 0) score += 10;
  if (hospital.operatingHours) score += 5;

  // Doctors (30 points)
  if (hospital.doctors && hospital.doctors.length > 0) score += 20;
  if (hospital.doctors && hospital.doctors.some(d => d.bio)) score += 5;
  if (hospital.doctors && hospital.doctors.some(d => d.imageUrl)) score += 5;

  return Math.round((score / maxScore) * 100);
}

async function getAppointmentStats(hospitalId, startDate) {
  try {
    const appointments = await Appointment.find({
      hospitalId,
      appointmentDate: { $gte: startDate }
    });

    return {
      total: appointments.length,
      scheduled: appointments.filter(a => a.status === 'scheduled').length,
      confirmed: appointments.filter(a => a.status === 'confirmed').length,
      completed: appointments.filter(a => a.status === 'completed').length,
      cancelled: appointments.filter(a => a.status === 'cancelled').length,
      completion_rate: appointments.length > 0 
        ? Math.round((appointments.filter(a => a.status === 'completed').length / appointments.length) * 100)
        : 0
    };
  } catch (error) {
    logger.error('Error getting appointment stats:', error);
    return { total: 0, scheduled: 0, confirmed: 0, completed: 0, cancelled: 0, completion_rate: 0 };
  }
}

async function getDoctorStats(hospitalId) {
  try {
    const hospital = await Hospital.findById(hospitalId);
    const doctors = hospital.doctors;

    return {
      total: doctors.length,
      active: doctors.filter(d => d.isActive).length,
      inactive: doctors.filter(d => !d.isActive).length,
      by_specialization: doctors.reduce((acc, doctor) => {
        acc[doctor.specialization] = (acc[doctor.specialization] || 0) + 1;
        return acc;
      }, {}),
      average_experience: doctors.length > 0 
        ? Math.round(doctors.reduce((sum, d) => sum + d.experience, 0) / doctors.length)
        : 0
    };
  } catch (error) {
    logger.error('Error getting doctor stats:', error);
    return { total: 0, active: 0, inactive: 0, by_specialization: {}, average_experience: 0 };
  }
}

async function getRevenueStats(hospitalId, startDate) {
  try {
    const completedAppointments = await Appointment.find({
      hospitalId,
      status: 'completed',
      appointmentDate: { $gte: startDate }
    });

    const totalRevenue = completedAppointments.reduce((sum, apt) => sum + (apt.fees?.totalAmount || 0), 0);
    const averagePerAppointment = completedAppointments.length > 0 
      ? totalRevenue / completedAppointments.length 
      : 0;

    return {
      total_revenue: totalRevenue,
      completed_appointments: completedAppointments.length,
      average_per_appointment: Math.round(averagePerAppointment),
      revenue_by_specialization: await getRevenueBySpecialization(hospitalId, startDate)
    };
  } catch (error) {
    logger.error('Error getting revenue stats:', error);
    return { total_revenue: 0, completed_appointments: 0, average_per_appointment: 0 };
  }
}

async function getPatientStats(hospitalId, startDate) {
  try {
    const appointments = await Appointment.find({
      hospitalId,
      appointmentDate: { $gte: startDate }
    }).populate('userId', 'dateOfBirth gender');

    const uniquePatients = [...new Set(appointments.map(a => a.userId._id.toString()))];
    const ageGroups = { '0-18': 0, '19-35': 0, '36-50': 0, '51-65': 0, '65+': 0 };
    const genderDistribution = { male: 0, female: 0, other: 0 };

    appointments.forEach(apt => {
      if (apt.userId) {
        // Age grouping
        const age = Math.floor((new Date() - new Date(apt.userId.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
        if (age <= 18) ageGroups['0-18']++;
        else if (age <= 35) ageGroups['19-35']++;
        else if (age <= 50) ageGroups['36-50']++;
        else if (age <= 65) ageGroups['51-65']++;
        else ageGroups['65+']++;

        // Gender distribution
        genderDistribution[apt.userId.gender] = (genderDistribution[apt.userId.gender] || 0) + 1;
      }
    });

    return {
      total_unique_patients: uniquePatients.length,
      new_patients: uniquePatients.length, // Simplified - would need more complex logic
      returning_patients: 0,
      age_distribution: ageGroups,
      gender_distribution: genderDistribution
    };
  } catch (error) {
    logger.error('Error getting patient stats:', error);
    return { total_unique_patients: 0, new_patients: 0, returning_patients: 0 };
  }
}

async function getRecentAppointments(hospitalId, limit = 10) {
  try {
    return await Appointment.find({ hospitalId })
      .populate('userId', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('userId doctorName appointmentDate appointmentTime status createdAt')
      .lean();
  } catch (error) {
    logger.error('Error getting recent appointments:', error);
    return [];
  }
}

async function getUpcomingAppointments(hospitalId, limit = 10) {
  try {
    return await Appointment.find({
      hospitalId,
      appointmentDate: { $gte: new Date() },
      status: { $in: ['scheduled', 'confirmed'] }
    })
      .populate('userId', 'firstName lastName')
      .sort({ appointmentDate: 1, appointmentTime: 1 })
      .limit(limit)
      .select('userId doctorName appointmentDate appointmentTime status urgencyLevel')
      .lean();
  } catch (error) {
    logger.error('Error getting upcoming appointments:', error);
    return [];
  }
}

async function getRatingsAndReviews(hospitalId, limit = 5) {
  try {
    const hospital = await Hospital.findById(hospitalId).select('rating reviews');
    
    const recentReviews = hospital.reviews
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, limit)
      .map(review => ({
        rating: review.rating,
        comment: review.comment,
        date: review.date,
        patient_name: review.patientName
      }));

    const ratingDistribution = hospital.reviews.reduce((acc, review) => {
      acc[review.rating] = (acc[review.rating] || 0) + 1;
      return acc;
    }, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });

    return {
      average_rating: hospital.rating || 0,
      total_reviews: hospital.reviews.length,
      recent_reviews: recentReviews,
      rating_distribution: ratingDistribution
    };
  } catch (error) {
    logger.error('Error getting ratings and reviews:', error);
    return { average_rating: 0, total_reviews: 0, recent_reviews: [], rating_distribution: {} };
  }
}

async function getPopularServices(hospitalId, startDate) {
  try {
    const appointments = await Appointment.find({
      hospitalId,
      appointmentDate: { $gte: startDate }
    });

    const hospital = await Hospital.findById(hospitalId);
    const serviceCount = {};

    appointments.forEach(apt => {
      const doctor = hospital.doctors.id(apt.doctorId);
      if (doctor) {
        const specialization = doctor.specialization;
        serviceCount[specialization] = (serviceCount[specialization] || 0) + 1;
      }
    });

    return Object.entries(serviceCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([service, count]) => ({ service, appointment_count: count }));
  } catch (error) {
    logger.error('Error getting popular services:', error);
    return [];
  }
}

function calculateCompletionRate(appointmentStats) {
  const total = appointmentStats.total;
  const completed = appointmentStats.completed;
  return total > 0 ? Math.round((completed / total) * 100) : 0;
}

function calculatePatientSatisfaction(ratingsData) {
  const totalReviews = ratingsData.total_reviews;
  const averageRating = ratingsData.average_rating;
  return totalReviews > 0 ? Math.round((averageRating / 5) * 100) : 0;
}

function calculateRevenueGrowth(revenueStats) {
  // Simplified - would need historical data for actual growth calculation
  return revenueStats.total_revenue > 0 ? '+15%' : '0%';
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

async function getEarliestAvailableSlot(hospitalId, doctors) {
  try {
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

    for (let date = new Date(today); date <= nextWeek; date.setDate(date.getDate() + 1)) {
      for (const doctor of doctors) {
        const slots = await appointmentService.getAvailableTimeSlots(hospitalId, doctor._id, date);
        if (slots && slots.length > 0) {
          const availableSlot = slots.find(slot => slot.available);
          if (availableSlot) {
            return {
              date: date.toISOString().split('T')[0],
              time: availableSlot.time,
              doctor_name: doctor.name,
              doctor_id: doctor._id
            };
          }
        }
      }
    }

    return null; // No slots available in the next week
  } catch (error) {
    logger.error('Error getting earliest available slot:', error);
    return null;
  }
}

async function handleDoctorDeactivation(hospitalId, doctorId) {
  try {
    // Find future appointments for this doctor
    const futureAppointments = await Appointment.find({
      hospitalId,
      doctorId,
      appointmentDate: { $gte: new Date() },
      status: { $in: ['scheduled', 'confirmed'] }
    }).populate('userId', 'firstName lastName email');

    // Notify patients about doctor unavailability
    for (const appointment of futureAppointments) {
      await emailService.sendEmail({
        to: appointment.userId.email,
        subject: 'Doctor Unavailable - Appointment Needs Rescheduling',
        template: 'doctor-unavailable',
        data: {
          patientName: `${appointment.userId.firstName} ${appointment.userId.lastName}`,
          doctorName: appointment.doctorName,
          appointmentDate: appointment.appointmentDate.toDateString(),
          appointmentTime: appointment.appointmentTime,
          hospitalName: (await Hospital.findById(hospitalId)).name,
          rescheduleUrl: `${process.env.FRONTEND_URL}/appointments/reschedule/${appointment._id}`
        }
      });

      // Mark appointments as needing rescheduling
      appointment.status = 'cancelled';
      appointment.cancellationReason = 'Doctor temporarily unavailable';
      appointment.cancelledAt = new Date();
      await appointment.save();
    }

    logger.info(`Handled deactivation for doctor ${doctorId}, affected ${futureAppointments.length} appointments`);
  } catch (error) {
    logger.error('Error handling doctor deactivation:', error);
  }
}

async function sendAppointmentStatusNotification(appointment, status) {
  try {
    const templates = {
      confirmed: 'appointment-confirmed',
      completed: 'appointment-completed',
      cancelled: 'appointment-cancelled'
    };

    const subjects = {
      confirmed: 'Appointment Confirmed',
      completed: 'Appointment Completed',
      cancelled: 'Appointment Cancelled'
    };

    await emailService.sendEmail({
      to: appointment.userId.email,
      subject: `${subjects[status]} - Healthcare AI Platform`,
      template: templates[status],
      data: {
        patientName: `${appointment.userId.firstName} ${appointment.userId.lastName}`,
        appointmentDate: appointment.appointmentDate.toDateString(),
        appointmentTime: appointment.appointmentTime,
        doctorName: appointment.doctorName,
        status: status,
        notes: appointment.doctorNotes || appointment.cancellationReason
      }
    });
  } catch (error) {
    logger.error('Error sending appointment status notification:', error);
  }
}

async function getPublicHospitalStats(hospitalId) {
  try {
    const totalAppointments = await Appointment.countDocuments({
      hospitalId,
      status: 'completed'
    });

    const hospital = await Hospital.findById(hospitalId);
    
    return {
      total_completed_appointments: totalAppointments,
      years_of_service: hospital.establishedYear 
        ? new Date().getFullYear() - hospital.establishedYear 
        : 'Not specified',
      specializations_count: hospital.specializations?.length || 0,
      active_doctors: hospital.doctors?.filter(d => d.isActive).length || 0
    };
  } catch (error) {
    logger.error('Error getting public hospital stats:', error);
    return {};
  }
}

async function generateHospitalAnalytics(hospitalId, startDate, metric) {
  try {
    const analytics = {};

    if (metric === 'all' || metric === 'appointments') {
      analytics.appointments = await getDetailedAppointmentAnalytics(hospitalId, startDate);
    }

    if (metric === 'all' || metric === 'revenue') {
      analytics.revenue = await getDetailedRevenueAnalytics(hospitalId, startDate);
    }

    if (metric === 'all' || metric === 'patients') {
      analytics.patients = await getDetailedPatientAnalytics(hospitalId, startDate);
    }

    if (metric === 'all' || metric === 'performance') {
      analytics.performance = await getPerformanceAnalytics(hospitalId, startDate);
    }

    return analytics;
  } catch (error) {
    logger.error('Error generating hospital analytics:', error);
    return {};
  }
}

async function getDetailedAppointmentAnalytics(hospitalId, startDate) {
  // Implement detailed appointment analytics
  // This would include trends, patterns, peak times, etc.
  return {
    trends: 'Implementation needed',
    peak_hours: 'Implementation needed',
    cancellation_patterns: 'Implementation needed'
  };
}

async function getDetailedRevenueAnalytics(hospitalId, startDate) {
  // Implement detailed revenue analytics
  return {
    monthly_trends: 'Implementation needed',
    service_revenue_breakdown: 'Implementation needed',
    growth_projections: 'Implementation needed'
  };
}

async function getDetailedPatientAnalytics(hospitalId, startDate) {
  // Implement detailed patient analytics
  return {
    demographics: 'Implementation needed',
    satisfaction_trends: 'Implementation needed',
    retention_rate: 'Implementation needed'
  };
}

async function getPerformanceAnalytics(hospitalId, startDate) {
  // Implement performance analytics
  return {
    efficiency_metrics: 'Implementation needed',
    quality_indicators: 'Implementation needed',
    comparative_analysis: 'Implementation needed'
  };
}

async function getRevenueBySpecialization(hospitalId, startDate) {
  try {
    const appointments = await Appointment.find({
      hospitalId,
      status: 'completed',
      appointmentDate: { $gte: startDate }
    });

    const hospital = await Hospital.findById(hospitalId);
    const revenueBySpec = {};

    appointments.forEach(apt => {
      const doctor = hospital.doctors.id(apt.doctorId);
      if (doctor) {
        const spec = doctor.specialization;
        revenueBySpec[spec] = (revenueBySpec[spec] || 0) + (apt.fees?.totalAmount || 0);
      }
    });

    return revenueBySpec;
  } catch (error) {
    logger.error('Error getting revenue by specialization:', error);
    return {};
  }
}

module.exports = router;
 