
// backend/routes/appointmentRoutes.js
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Appointment = require('../models/Appointment');
const Hospital = require('../models/Hospital');
const User = require('../models/User');
const HealthRecord = require('../models/HealthRecord');
const { authenticateUser, authenticateHospital } = require('../middleware/auth');
const appointmentService = require('../services/appointmentService');
const emailService = require('../services/emailService');
const paymentService = require('../services/paymentService');
const logger = require('../utils/logger');

const router = express.Router();

// Appointment booking validation
const appointmentBookingValidation = [
  body('hospitalId').isMongoId().withMessage('Valid hospital ID is required'),
  body('doctorId').isMongoId().withMessage('Valid doctor ID is required'),
  body('appointmentDate').isISO8601().withMessage('Valid appointment date is required')
    .custom((value) => {
      const appointmentDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (appointmentDate < today) {
        throw new Error('Appointment date cannot be in the past');
      }
      
      const maxDate = new Date();
      maxDate.setMonth(maxDate.getMonth() + 3); // 3 months advance booking
      
      if (appointmentDate > maxDate) {
        throw new Error('Appointments can only be booked up to 3 months in advance');
      }
      
      return true;
    }),
  body('appointmentTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Valid time format required (HH:MM)'),
  body('reason').notEmpty().withMessage('Appointment reason is required')
    .isLength({ min: 10, max: 500 }).withMessage('Reason must be between 10 and 500 characters'),
  body('symptoms').optional().isArray().withMessage('Symptoms must be an array'),
  body('urgencyLevel').optional().isIn(['low', 'medium', 'high', 'emergency'])
    .withMessage('Invalid urgency level'),
  body('consultationType').optional().isIn(['in-person', 'video', 'phone'])
    .withMessage('Invalid consultation type'),
  body('patientNotes').optional().isLength({ max: 1000 })
    .withMessage('Patient notes cannot exceed 1000 characters')
];

// Book Appointment
router.post('/book', [authenticateUser, ...appointmentBookingValidation], async (req, res) => {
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
      patientNotes,
      aiRecommendationId,
      preferredLanguage,
      insuranceInfo
    } = req.body;

    // Check if user has verified email
    if (!req.user.isVerified) {
      return res.status(400).json({
        message: 'Please verify your email address before booking appointments',
        requires_verification: true
      });
    }

    // Validate hospital exists and is approved
    const hospital = await Hospital.findOne({
      _id: hospitalId,
      partnershipStatus: 'approved',
      isVerified: true
    });

    if (!hospital) {
      return res.status(404).json({
        message: 'Hospital not found or not available for appointments'
      });
    }

    // Validate doctor exists and is active
    const doctor = hospital.doctors.id(doctorId);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({
        message: 'Doctor not found or not available'
      });
    }

    // Check doctor availability
    const isAvailable = await appointmentService.checkDoctorAvailability(
      hospitalId,
      doctorId,
      appointmentDate,
      appointmentTime
    );

    if (!isAvailable) {
      // Get alternative time slots
      const alternativeSlots = await appointmentService.getAvailableTimeSlots(
        hospitalId,
        doctorId,
        appointmentDate
      );

      return res.status(409).json({
        message: 'Selected time slot is not available',
        alternative_slots: alternativeSlots.filter(slot => slot.available).slice(0, 5),
        suggestion: 'Please choose from the available time slots'
      });
    }

    // Check for conflicting appointments for user
    const userConflict = await Appointment.findOne({
      userId: req.user._id,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      status: { $in: ['scheduled', 'confirmed'] }
    });

    if (userConflict) {
      return res.status(409).json({
        message: 'You already have an appointment scheduled at this time',
        existing_appointment: {
          hospital: userConflict.hospitalName,
          doctor: userConflict.doctorName,
          date: userConflict.appointmentDate,
          time: userConflict.appointmentTime
        }
      });
    }

    // Calculate fees
    const platformFeePercentage = 0.10; // 10% platform fee
    const consultationFee = doctor.consultationFee;
    const platformFee = Math.round(consultationFee * platformFeePercentage);
    const totalAmount = consultationFee + platformFee;

    // Create appointment
    const appointment = new Appointment({
      userId: req.user._id,
      hospitalId,
      hospitalName: hospital.name,
      doctorId,
      doctorName: doctor.name,
      specialization: doctor.specialization,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      duration: 30, // Default 30 minutes
      consultationType,
      reason,
      symptoms,
      urgencyLevel,
      patientNotes,
      aiRecommendationId,
      preferredLanguage: preferredLanguage || 'English',
      fees: {
        consultationFee,
        platformFee,
        totalAmount
      },
      paymentStatus: 'pending',
      status: 'scheduled',
      bookedAt: new Date(),
      insuranceInfo
    });

    await appointment.save();

    // Generate payment session if payment is required
    let paymentSession = null;
    if (totalAmount > 0) {
      try {
        paymentSession = await paymentService.createPaymentSession({
          appointmentId: appointment._id,
          amount: totalAmount,
          currency: 'USD',
          patientEmail: req.user.email,
          description: `Consultation with Dr. ${doctor.name} at ${hospital.name}`
        });
        
        appointment.paymentId = paymentSession.id;
        await appointment.save();
      } catch (paymentError) {
        logger.error('Payment session creation failed:', paymentError);
        // Continue with appointment booking, payment can be processed later
      }
    }

    // Send confirmation emails
    await Promise.all([
      sendPatientConfirmationEmail(appointment, req.user, hospital, doctor),
      sendHospitalNotificationEmail(appointment, req.user, hospital)
    ]);

    // Send real-time notification
    const io = req.app.get('io');
    io.to(`user-${req.user._id}`).emit('appointment-booked', {
      appointmentId: appointment._id,
      hospitalName: hospital.name,
      doctorName: doctor.name,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      timestamp: new Date()
    });

    // Notify hospital
    io.to(`hospital-${hospitalId}`).emit('new-appointment', {
      appointmentId: appointment._id,
      patientName: `${req.user.firstName} ${req.user.lastName}`,
      doctorName: doctor.name,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      urgencyLevel: appointment.urgencyLevel,
      timestamp: new Date()
    });

    res.status(201).json({
      message: 'Appointment booked successfully',
      appointment: {
        id: appointment._id,
        reference_number: appointment._id.toString().slice(-8).toUpperCase(),
        hospital: {
          id: hospital._id,
          name: hospital.name,
          address: hospital.address,
          phone: hospital.phone
        },
        doctor: {
          id: doctor._id,
          name: doctor.name,
          specialization: doctor.specialization,
          qualifications: doctor.qualifications
        },
        appointment_details: {
          date: appointment.appointmentDate,
          time: appointment.appointmentTime,
          duration: appointment.duration,
          type: appointment.consultationType,
          status: appointment.status,
          urgency_level: appointment.urgencyLevel
        },
        fees: appointment.fees,
        payment_required: totalAmount > 0,
        payment_url: paymentSession?.url || null
      },
      next_steps: [
        totalAmount > 0 ? 'Complete payment to confirm appointment' : 'Appointment confirmed',
        'Check your email for confirmation details',
        'Prepare any medical documents or questions',
        'Arrive 15 minutes early for in-person appointments'
      ],
      booking_policy: {
        cancellation: 'Free cancellation up to 24 hours before appointment',
        rescheduling: 'Can be rescheduled up to 24 hours in advance',
        no_show: 'No-show charges may apply'
      }
    });

  } catch (error) {
    logger.error('Appointment booking error:', error);
    res.status(500).json({
      message: 'Failed to book appointment. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Available Time Slots
router.get('/slots/available', [
  query('hospitalId').isMongoId().withMessage('Valid hospital ID is required'),
  query('doctorId').isMongoId().withMessage('Valid doctor ID is required'),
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

    const { hospitalId, doctorId, date, duration = 30 } = req.query;

    // Validate date is not in the past
    const requestedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (requestedDate < today) {
      return res.status(400).json({
        message: 'Cannot check availability for past dates'
      });
    }

    // Get hospital and doctor info
    const hospital = await Hospital.findOne({
      _id: hospitalId,
      partnershipStatus: 'approved'
    });

    if (!hospital) {
      return res.status(404).json({
        message: 'Hospital not found or not available'
      });
    }

    const doctor = hospital.doctors.id(doctorId);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({
        message: 'Doctor not found or not available'
      });
    }

    // Get available time slots
    const timeSlots = await appointmentService.getAvailableTimeSlots(
      hospitalId,
      doctorId,
      date,
      duration
    );

    // Get doctor's working hours for the day
    const dayName = requestedDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const workingHours = doctor.availableSlots.find(slot => 
      slot.day.toLowerCase() === dayName
    );

    res.json({
      date: date,
      doctor: {
        id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization
      },
      hospital: {
        id: hospital._id,
        name: hospital.name
      },
      working_hours: workingHours ? {
        start: workingHours.startTime,
        end: workingHours.endTime,
        max_patients: workingHours.maxPatients
      } : null,
      available_slots: timeSlots,
      slot_duration: duration,
      total_slots: timeSlots.length,
      available_count: timeSlots.filter(slot => slot.available).length,
      booked_count: timeSlots.filter(slot => !slot.available).length,
      consultation_fee: doctor.consultationFee,
      consultation_types: ['in-person', 'video', 'phone'],
      booking_advance_notice: '30 minutes minimum'
    });

  } catch (error) {
    logger.error('Error fetching available slots:', error);
    res.status(500).json({
      message: 'Failed to fetch available time slots',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Appointment Details
router.get('/:appointmentId', authenticateUser, async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      userId: req.user._id
    })
    .populate('hospitalId', 'name address phone email website rating facilities')
    .lean();

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found'
      });
    }

    // Get hospital and doctor details
    const hospital = await Hospital.findById(appointment.hospitalId._id);
    const doctor = hospital.doctors.id(appointment.doctorId);

    // Calculate time until appointment
    const now = new Date();
    const appointmentDateTime = new Date(`${appointment.appointmentDate.toDateString()} ${appointment.appointmentTime}`);
    const timeUntilAppointment = appointmentDateTime - now;
    const hoursUntilAppointment = Math.floor(timeUntilAppointment / (1000 * 60 * 60));
    const minutesUntilAppointment = Math.floor((timeUntilAppointment % (1000 * 60 * 60)) / (1000 * 60));

    // Get related health records
    const relatedHealthRecords = await HealthRecord.find({
      userId: req.user._id,
      date: {
        $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
        $lte: appointment.appointmentDate
      }
    }).sort({ date: -1 }).limit(3);

    res.json({
      appointment: {
        id: appointment._id,
        reference_number: appointment._id.toString().slice(-8).toUpperCase(),
        status: appointment.status,
        booking_details: {
          booked_at: appointment.bookedAt,
          confirmed_at: appointment.confirmedAt,
          completed_at: appointment.completedAt,
          cancelled_at: appointment.cancelledAt,
          cancellation_reason: appointment.cancellationReason
        },
        schedule: {
          date: appointment.appointmentDate,
          time: appointment.appointmentTime,
          duration: appointment.duration,
          consultation_type: appointment.consultationType,
          timezone: appointment.timezone || 'UTC'
        },
        time_info: {
          is_upcoming: timeUntilAppointment > 0,
          hours_until: hoursUntilAppointment,
          minutes_until: minutesUntilAppointment,
          can_cancel: appointment.canBeCancelled(),
          can_reschedule: appointment.canBeCancelled()
        },
        hospital: appointment.hospitalId,
        doctor: doctor ? {
          id: doctor._id,
          name: doctor.name,
          specialization: doctor.specialization,
          qualifications: doctor.qualifications,
          experience: doctor.experience,
          bio: doctor.bio,
          languages: doctor.languages || ['English'],
          rating: doctor.rating || 0,
          image_url: doctor.imageUrl
        } : {
          name: appointment.doctorName,
          specialization: appointment.specialization
        },
        appointment_reason: {
          primary_reason: appointment.reason,
          symptoms: appointment.symptoms,
          urgency_level: appointment.urgencyLevel,
          patient_notes: appointment.patientNotes
        },
        fees: appointment.fees,
        payment: {
          status: appointment.paymentStatus,
          payment_id: appointment.paymentId,
          payment_method: appointment.paymentMethod
        },
        video_call: appointment.consultationType === 'video' ? {
          link: appointment.videoCallLink,
          join_instructions: 'Click the link 5 minutes before your appointment time',
          test_link: `${appointment.videoCallLink}/test`
        } : null,
        medical_records: appointment.medicalRecords || [],
        prescription: appointment.prescription || [],
        follow_up: {
          required: appointment.followUpRequired,
          date: appointment.followUpDate,
          instructions: appointment.followUpInstructions
        },
        rating: {
          given: appointment.rating !== undefined,
          rating: appointment.rating,
          feedback: appointment.feedback
        }
      },
      related_health_records: relatedHealthRecords,
      preparation_checklist: generatePreparationChecklist(appointment, doctor),
      contact_info: {
        hospital_phone: appointment.hospitalId.phone,
        hospital_email: appointment.hospitalId.email,
        emergency_contact: hospital.emergencyContact
      }
    });

  } catch (error) {
    logger.error('Error fetching appointment details:', error);
    res.status(500).json({
      message: 'Failed to fetch appointment details',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update Appointment (Reschedule)
router.patch('/:appointmentId/reschedule', [
  authenticateUser,
  body('newDate').isISO8601().withMessage('Valid new date is required'),
  body('newTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Valid time format required (HH:MM)'),
  body('reason').optional().isLength({ max: 500 }).withMessage('Reason cannot exceed 500 characters')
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
    const { newDate, newTime, reason } = req.body;

    // Validate new date/time is in the future
    const newAppointmentDateTime = new Date(`${newDate}T${newTime}`);
    const now = new Date();
    const minAdvanceTime = new Date(now.getTime() + 30 * 60 * 1000); // 30 minutes minimum

    if (newAppointmentDateTime < minAdvanceTime) {
      return res.status(400).json({
        message: 'New appointment time must be at least 30 minutes in the future'
      });
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      userId: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found'
      });
    }

    // Check if appointment can be rescheduled
    if (!appointment.canBeCancelled()) {
      return res.status(400).json({
        message: 'Appointment cannot be rescheduled less than 24 hours before the scheduled time',
        current_policy: 'Rescheduling requires 24 hours advance notice'
      });
    }

    // Check if new time slot is available
    const isNewSlotAvailable = await appointmentService.checkDoctorAvailability(
      appointment.hospitalId,
      appointment.doctorId,
      newDate,
      newTime
    );

    if (!isNewSlotAvailable) {
      const alternativeSlots = await appointmentService.getAvailableTimeSlots(
        appointment.hospitalId,
        appointment.doctorId,
        newDate
      );

      return res.status(409).json({
        message: 'Selected time slot is not available',
        alternative_slots: alternativeSlots.filter(slot => slot.available).slice(0, 5)
      });
    }

    // Store original appointment details for notifications
    const originalDate = appointment.appointmentDate;
    const originalTime = appointment.appointmentTime;

    // Update appointment
    appointment.appointmentDate = new Date(newDate);
    appointment.appointmentTime = newTime;
    appointment.rescheduledAt = new Date();
    appointment.reschedulingReason = reason || 'Patient requested reschedule';
    
    // Reset status if it was confirmed
    if (appointment.status === 'confirmed') {
      appointment.status = 'scheduled';
      appointment.confirmedAt = undefined;
    }

    await appointment.save();

    // Send rescheduling notifications
    await Promise.all([
      sendReschedulingNotificationToPatient(appointment, req.user, originalDate, originalTime),
      sendReschedulingNotificationToHospital(appointment, req.user, originalDate, originalTime)
    ]);

    // Send real-time notifications
    const io = req.app.get('io');
    io.to(`user-${req.user._id}`).emit('appointment-rescheduled', {
      appointmentId: appointment._id,
      newDate: appointment.appointmentDate,
      newTime: appointment.appointmentTime,
      timestamp: new Date()
    });

    io.to(`hospital-${appointment.hospitalId}`).emit('appointment-rescheduled', {
      appointmentId: appointment._id,
      patientName: `${req.user.firstName} ${req.user.lastName}`,
      originalDate,
      originalTime,
      newDate: appointment.appointmentDate,
      newTime: appointment.appointmentTime,
      timestamp: new Date()
    });

    res.json({
      message: 'Appointment rescheduled successfully',
      appointment: {
        id: appointment._id,
        previous_schedule: {
          date: originalDate,
          time: originalTime
        },
        new_schedule: {
          date: appointment.appointmentDate,
          time: appointment.appointmentTime
        },
        status: appointment.status,
        rescheduled_at: appointment.rescheduledAt
      },
      confirmation: {
        email_sent: true,
        sms_sent: false // Implement SMS service if needed
      }
    });

  } catch (error) {
    logger.error('Error rescheduling appointment:', error);
    res.status(500).json({
      message: 'Failed to reschedule appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Cancel Appointment
router.patch('/:appointmentId/cancel', [
  authenticateUser,
  body('reason').notEmpty().withMessage('Cancellation reason is required')
    .isLength({ min: 5, max: 500 }).withMessage('Reason must be between 5 and 500 characters'),
  body('feedback').optional().isLength({ max: 1000 }).withMessage('Feedback cannot exceed 1000 characters')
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
    const { reason, feedback } = req.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      userId: req.user._id
    }).populate('hospitalId', 'name email phone');

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found'
      });
    }

    // Check if appointment can be cancelled
    if (!appointment.canBeCancelled()) {
      return res.status(400).json({
        message: 'Appointment cannot be cancelled less than 24 hours before the scheduled time',
        cancellation_policy: {
          advance_notice: '24 hours required',
          current_time_until: calculateTimeUntilAppointment(appointment),
          alternative_options: [
            'Contact hospital directly for emergency cancellations',
            'Reschedule to a later date'
          ]
        }
      });
    }

    // Check if payment refund is applicable
    const refundInfo = await calculateRefundAmount(appointment);

    // Update appointment status
    appointment.status = 'cancelled';
    appointment.cancelledAt = new Date();
    appointment.cancellationReason = reason;
    appointment.cancellationFeedback = feedback;

    await appointment.save();

    // Process refund if applicable
    let refundResult = null;
    if (refundInfo.eligible && appointment.paymentId) {
      try {
        refundResult = await paymentService.processRefund({
          paymentId: appointment.paymentId,
          amount: refundInfo.amount,
          reason: 'Patient cancellation'
        });
      } catch (refundError) {
        logger.error('Refund processing error:', refundError);
        // Continue with cancellation even if refund fails
      }
    }

    // Send cancellation notifications
    await Promise.all([
      sendCancellationNotificationToPatient(appointment, req.user, reason),
      sendCancellationNotificationToHospital(appointment, req.user, reason)
    ]);

    // Send real-time notifications
    const io = req.app.get('io');
    io.to(`user-${req.user._id}`).emit('appointment-cancelled', {
      appointmentId: appointment._id,
      reason,
      refundAmount: refundInfo.amount,
      timestamp: new Date()
    });

    io.to(`hospital-${appointment.hospitalId._id}`).emit('appointment-cancelled', {
      appointmentId: appointment._id,
      patientName: `${req.user.firstName} ${req.user.lastName}`,
      doctorName: appointment.doctorName,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      reason,
      timestamp: new Date()
    });

    res.json({
      message: 'Appointment cancelled successfully',
      appointment: {
        id: appointment._id,
        status: appointment.status,
        cancelled_at: appointment.cancelledAt,
        cancellation_reason: appointment.cancellationReason
      },
      refund: refundInfo.eligible ? {
        status: refundResult ? 'processed' : 'processing',
        amount: refundInfo.amount,
        processing_time: '3-5 business days',
        refund_id: refundResult?.id || null
      } : {
        status: 'not_applicable',
        reason: refundInfo.reason
      },
      next_steps: [
        'You will receive a confirmation email shortly',
        refundInfo.eligible ? 'Refund will be processed within 3-5 business days' : null,
        'You can book a new appointment anytime',
        'Contact hospital if you need immediate medical attention'
      ].filter(Boolean)
    });

  } catch (error) {
    logger.error('Error cancelling appointment:', error);
    res.status(500).json({
      message: 'Failed to cancel appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Rate and Review Appointment
router.post('/:appointmentId/review', [
  authenticateUser,
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('review').optional().isLength({ min: 10, max: 1000 })
    .withMessage('Review must be between 10 and 1000 characters'),
  body('doctor_rating').optional().isInt({ min: 1, max: 5 }),
  body('hospital_rating').optional().isInt({ min: 1, max: 5 }),
  body('service_aspects').optional().isObject(),
  body('would_recommend').optional().isBoolean(),
  body('wait_time_rating').optional().isInt({ min: 1, max: 5 })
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
    const {
      rating,
      review,
      doctor_rating,
      hospital_rating,
      service_aspects,
      would_recommend,
      wait_time_rating
    } = req.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      userId: req.user._id,
      status: 'completed'
    }).populate('hospitalId', 'name');

    if (!appointment) {
      return res.status(404).json({
        message: 'Completed appointment not found'
      });
    }

    // Check if already reviewed
    if (appointment.rating !== undefined) {
      return res.status(400).json({
        message: 'You have already reviewed this appointment',
        existing_rating: appointment.rating
      });
    }

    // Update appointment with review
    appointment.rating = rating;
    appointment.feedback = review;
    appointment.doctorRating = doctor_rating;
    appointment.hospitalRating = hospital_rating;
    appointment.serviceAspects = service_aspects;
    appointment.wouldRecommend = would_recommend;
    appointment.waitTimeRating = wait_time_rating;
    appointment.reviewedAt = new Date();

    await appointment.save();

    // Update doctor's overall rating
    if (doctor_rating) {
      await updateDoctorOverallRating(appointment.hospitalId._id, appointment.doctorId);
    }

    // Update hospital's overall rating
    if (hospital_rating) {
      await updateHospitalOverallRating(appointment.hospitalId._id, hospital_rating, req.user._id, appointmentId);
    }

    // Send thank you notification
    await sendReviewThankYouEmail(appointment, req.user);

    res.json({
      message: 'Review submitted successfully',
      review_details: {
        overall_rating: rating,
        doctor_rating: doctor_rating,
        hospital_rating: hospital_rating,
        would_recommend: would_recommend,
        review_length: review ? review.length : 0
      },
      impact: {
        helps_other_patients: true,
        improves_service_quality: true,
        doctor_feedback: doctor_rating ? 'Sent to doctor' : 'Not provided',
        hospital_feedback: hospital_rating ? 'Sent to hospital' : 'Not provided'
      },
      thank_you_message: 'Thank you for helping us improve healthcare services!'
    });

  } catch (error) {
    logger.error('Error submitting review:', error);
    res.status(500).json({
      message: 'Failed to submit review',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Appointment History
router.get('/history/user', [
  authenticateUser,
  query('status').optional().isIn(['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show']),
  query('specialization').optional().notEmpty(),
  query('hospital').optional().isMongoId(),
  query('date_from').optional().isISO8601(),
  query('date_to').optional().isISO8601(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('sort_by').optional().isIn(['date', 'status', 'hospital', 'doctor']),
  query('sort_order').optional().isIn(['asc', 'desc'])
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
      specialization,
      hospital,
      date_from,
      date_to,
      page = 1,
      limit = 20,
      sort_by = 'date',
      sort_order = 'desc'
    } = req.query;

    // Build query
    const query = { userId: req.user._id };

    if (status) {
      query.status = status;
    }

    if (specialization) {
      query.specialization = specialization;
    }

    if (hospital) {
      query.hospitalId = hospital;
    }

    if (date_from || date_to) {
      query.appointmentDate = {};
      if (date_from) query.appointmentDate.$gte = new Date(date_from);
      if (date_to) query.appointmentDate.$lte = new Date(date_to);
    }

    // Build sort
    const sort = {};
    switch (sort_by) {
      case 'date':
        sort.appointmentDate = sort_order === 'asc' ? 1 : -1;
        break;
      case 'status':
        sort.status = sort_order === 'asc' ? 1 : -1;
        break;
      case 'hospital':
        sort.hospitalName = sort_order === 'asc' ? 1 : -1;
        break;
      case 'doctor':
        sort.doctorName = sort_order === 'asc' ? 1 : -1;
        break;
      default:
        sort.appointmentDate = -1;
    }

    const appointments = await Appointment.find(query)
      .populate('hospitalId', 'name address rating')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const totalAppointments = await Appointment.countDocuments(query);

    // Enhance appointments with additional info
    const enhancedAppointments = appointments.map(appointment => ({
      id: appointment._id,
      reference_number: appointment._id.toString().slice(-8).toUpperCase(),
      schedule: {
        date: appointment.appointmentDate,
        time: appointment.appointmentTime,
        duration: appointment.duration
      },
      hospital: appointment.hospitalId,
      doctor: {
        name: appointment.doctorName,
        specialization: appointment.specialization
      },
      consultation: {
        type: appointment.consultationType,
        reason: appointment.reason,
        urgency_level: appointment.urgencyLevel
      },
      status_info: {
        current_status: appointment.status,
        booked_at: appointment.bookedAt,
        confirmed_at: appointment.confirmedAt,
        completed_at: appointment.completedAt,
        cancelled_at: appointment.cancelledAt,
        cancellation_reason: appointment.cancellationReason
      },
      fees: appointment.fees,
      payment_status: appointment.paymentStatus,
      has_prescription: (appointment.prescription && appointment.prescription.length > 0),
      has_review: appointment.rating !== undefined,
      rating: appointment.rating,
      can_rebook: appointment.status === 'completed' || appointment.status === 'cancelled'
    }));

    // Get summary statistics
    const summaryStats = await getAppointmentSummaryStats(req.user._id);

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
        status,
        specialization,
        hospital,
        date_range: date_from || date_to ? { from: date_from, to: date_to } : null
      },
      summary: summaryStats,
      available_filters: {
        statuses: await getAvailableStatuses(req.user._id),
        specializations: await getAvailableSpecializations(req.user._id),
        hospitals: await getAvailableHospitals(req.user._id)
      }
    });

  } catch (error) {
    logger.error('Error fetching appointment history:', error);
    res.status(500).json({
      message: 'Failed to fetch appointment history',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Upcoming Appointments
router.get('/upcoming', [
  authenticateUser,
  query('days_ahead').optional().isInt({ min: 1, max: 365 }).withMessage('Days ahead must be between 1 and 365'),
  query('include_today').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { days_ahead = 30, include_today = true } = req.query;

    const now = new Date();
    const startDate = include_today === 'true' ? 
      new Date(now.setHours(0, 0, 0, 0)) : 
      new Date(now.getTime() + 24 * 60 * 60 * 1000);
    
    const endDate = new Date(startDate.getTime() + (days_ahead * 24 * 60 * 60 * 1000));

    const upcomingAppointments = await Appointment.find({
      userId: req.user._id,
      appointmentDate: {
               $gte: startDate,
        $lte: endDate
      },
      status: { $in: ['scheduled', 'confirmed'] }
    })
    .populate('hospitalId', 'name address phone rating facilities')
    .sort({ appointmentDate: 1, appointmentTime: 1 })
    .lean();

    // Enhance with time calculations and preparation info
    const enhancedAppointments = upcomingAppointments.map(appointment => {
      const appointmentDateTime = new Date(`${appointment.appointmentDate.toDateString()} ${appointment.appointmentTime}`);
      const timeUntil = appointmentDateTime - new Date();
      const daysUntil = Math.floor(timeUntil / (24 * 60 * 60 * 1000));
      const hoursUntil = Math.floor((timeUntil % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));

      return {
        id: appointment._id,
        reference_number: appointment._id.toString().slice(-8).toUpperCase(),
        schedule: {
          date: appointment.appointmentDate,
          time: appointment.appointmentTime,
          duration: appointment.duration,
          consultation_type: appointment.consultationType
        },
        time_info: {
          days_until: daysUntil,
          hours_until: hoursUntil,
          is_today: daysUntil === 0,
          is_tomorrow: daysUntil === 1,
          urgency_indicator: daysUntil === 0 ? 'today' : daysUntil === 1 ? 'tomorrow' : 'upcoming'
        },
        hospital: appointment.hospitalId,
        doctor: {
          name: appointment.doctorName,
          specialization: appointment.specialization
        },
        appointment_details: {
          reason: appointment.reason,
          urgency_level: appointment.urgencyLevel,
          status: appointment.status,
          patient_notes: appointment.patientNotes
        },
        preparation: {
          checklist_completed: false, // This would be tracked separately
          documents_needed: generateDocumentsList(appointment),
          arrival_time: calculateArrivalTime(appointment),
          special_instructions: generateSpecialInstructions(appointment)
        },
        contact_info: {
          hospital_phone: appointment.hospitalId.phone,
          can_reschedule: appointment.canBeCancelled(),
          can_cancel: appointment.canBeCancelled()
        },
        video_call_info: appointment.consultationType === 'video' ? {
          link_available: !!appointment.videoCallLink,
          join_time: '5 minutes before appointment',
          test_connection: true
        } : null
      };
    });

    // Group by date for better organization
    const appointmentsByDate = enhancedAppointments.reduce((groups, appointment) => {
      const dateStr = appointment.schedule.date.toDateString();
      if (!groups[dateStr]) {
        groups[dateStr] = [];
      }
      groups[dateStr].push(appointment);
      return groups;
    }, {});

    res.json({
      upcoming_appointments: enhancedAppointments,
      grouped_by_date: appointmentsByDate,
      summary: {
        total_upcoming: enhancedAppointments.length,
        today: enhancedAppointments.filter(a => a.time_info.is_today).length,
        tomorrow: enhancedAppointments.filter(a => a.time_info.is_tomorrow).length,
        this_week: enhancedAppointments.filter(a => a.time_info.days_until <= 7).length,
        next_appointment: enhancedAppointments.length > 0 ? {
          date: enhancedAppointments[0].schedule.date,
          time: enhancedAppointments[0].schedule.time,
          doctor: enhancedAppointments[0].doctor.name,
          hospital: enhancedAppointments[0].hospital.name
        } : null
      },
      reminders: generateAppointmentReminders(enhancedAppointments),
      quick_actions: [
        'View appointment details',
        'Reschedule appointment',
        'Cancel appointment',
        'Contact hospital',
        'Join video call (if applicable)'
      ]
    });

  } catch (error) {
    logger.error('Error fetching upcoming appointments:', error);
    res.status(500).json({
      message: 'Failed to fetch upcoming appointments',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Confirm Appointment (Hospital endpoint)
router.patch('/:appointmentId/confirm', authenticateHospital, async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { estimated_duration, special_instructions, preparation_notes } = req.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      hospitalId: req.hospital._id,
      status: 'scheduled'
    }).populate('userId', 'firstName lastName email phone');

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found or cannot be confirmed'
      });
    }

    // Update appointment
    appointment.status = 'confirmed';
    appointment.confirmedAt = new Date();
    if (estimated_duration) appointment.duration = estimated_duration;
    if (special_instructions) appointment.specialInstructions = special_instructions;
    if (preparation_notes) appointment.preparationNotes = preparation_notes;

    await appointment.save();

    // Generate video call link if needed
    if (appointment.consultationType === 'video' && !appointment.videoCallLink) {
      appointment.videoCallLink = await generateVideoCallLink(appointment);
      await appointment.save();
    }

    // Send confirmation notification to patient
    await sendConfirmationNotificationToPatient(appointment);

    // Send real-time notification
    const io = req.app.get('io');
    io.to(`user-${appointment.userId._id}`).emit('appointment-confirmed', {
      appointmentId: appointment._id,
      hospitalName: req.hospital.name,
      doctorName: appointment.doctorName,
      confirmationTime: appointment.confirmedAt,
      timestamp: new Date()
    });

    res.json({
      message: 'Appointment confirmed successfully',
      appointment: {
        id: appointment._id,
        status: appointment.status,
        confirmed_at: appointment.confirmedAt,
        patient_info: {
          name: `${appointment.userId.firstName} ${appointment.userId.lastName}`,
          email: appointment.userId.email,
          phone: appointment.userId.phone
        },
        schedule: {
          date: appointment.appointmentDate,
          time: appointment.appointmentTime,
          duration: appointment.duration
        },
        video_call_link: appointment.videoCallLink
      }
    });

  } catch (error) {
    logger.error('Error confirming appointment:', error);
    res.status(500).json({
      message: 'Failed to confirm appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Complete Appointment (Hospital endpoint)
router.patch('/:appointmentId/complete', [
  authenticateHospital,
  body('consultation_notes').optional().isLength({ max: 2000 })
    .withMessage('Notes cannot exceed 2000 characters'),
  body('prescription').optional().isArray(),
  body('follow_up_required').optional().isBoolean(),
  body('follow_up_date').optional().isISO8601(),
  body('next_visit_reason').optional().isLength({ max: 500 })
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
    const {
      consultation_notes,
      prescription,
      follow_up_required,
      follow_up_date,
      next_visit_reason,
      diagnosis,
      vital_signs,
      patient_condition
    } = req.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      hospitalId: req.hospital._id,
      status: { $in: ['scheduled', 'confirmed'] }
    }).populate('userId', 'firstName lastName email');

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found or cannot be completed'
      });
    }

    // Validate prescription format if provided
    if (prescription && prescription.length > 0) {
      const validationErrors = validatePrescriptionFormat(prescription);
      if (validationErrors.length > 0) {
        return res.status(400).json({
          message: 'Invalid prescription format',
          errors: validationErrors
        });
      }
    }

    // Update appointment
    appointment.status = 'completed';
    appointment.completedAt = new Date();
    appointment.doctorNotes = consultation_notes;
    appointment.diagnosis = diagnosis;
    appointment.vitalSigns = vital_signs;
    appointment.patientCondition = patient_condition;

    if (prescription && prescription.length > 0) {
      appointment.prescription = prescription.map(med => ({
        medication: med.medication,
        dosage: med.dosage,
        frequency: med.frequency,
        duration: med.duration,
        instructions: med.instructions || '',
        refills: med.refills || 0,
        prescribedAt: new Date()
      }));
    }

    appointment.followUpRequired = follow_up_required || false;
    if (follow_up_date) {
      appointment.followUpDate = new Date(follow_up_date);
      appointment.followUpReason = next_visit_reason;
    }

    await appointment.save();

    // Send completion notification with prescription
    await sendCompletionNotificationToPatient(appointment);

    // Generate and send prescription PDF if prescription exists
    if (prescription && prescription.length > 0) {
      try {
        const prescriptionPDF = await generatePrescriptionPDF(appointment);
        await emailService.sendPrescriptionEmail(appointment.userId.email, prescriptionPDF);
      } catch (pdfError) {
        logger.error('Error generating prescription PDF:', pdfError);
        // Continue without PDF - prescription details are still saved
      }
    }

    // Update payment status to completed if paid
    if (appointment.paymentStatus === 'paid') {
      await paymentService.markPaymentCompleted(appointment.paymentId);
    }

    // Send real-time notification
    const io = req.app.get('io');
    io.to(`user-${appointment.userId._id}`).emit('appointment-completed', {
      appointmentId: appointment._id,
      hospitalName: req.hospital.name,
      doctorName: appointment.doctorName,
      hasPrescription: prescription && prescription.length > 0,
      followUpRequired: appointment.followUpRequired,
      completedAt: appointment.completedAt,
      timestamp: new Date()
    });

    res.json({
      message: 'Appointment completed successfully',
      appointment: {
        id: appointment._id,
        status: appointment.status,
        completed_at: appointment.completedAt,
        patient_name: `${appointment.userId.firstName} ${appointment.userId.lastName}`,
        consultation_summary: {
          diagnosis: appointment.diagnosis,
          prescription_items: appointment.prescription?.length || 0,
          follow_up_required: appointment.followUpRequired,
          follow_up_date: appointment.followUpDate
        }
      },
      next_steps: [
        'Patient notification sent',
        prescription && prescription.length > 0 ? 'Prescription PDF generated and emailed' : null,
        appointment.followUpRequired ? 'Follow-up appointment can be scheduled' : null,
        'Patient can now rate and review the consultation'
      ].filter(Boolean)
    });

  } catch (error) {
    logger.error('Error completing appointment:', error);
    res.status(500).json({
      message: 'Failed to complete appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Appointment Analytics (Hospital endpoint)
router.get('/analytics/hospital', [
  authenticateHospital,
  query('period').optional().isIn(['week', 'month', 'quarter', 'year'])
    .withMessage('Period must be week, month, quarter, or year'),
  query('doctor_id').optional().isMongoId().withMessage('Valid doctor ID required'),
  query('specialization').optional().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { period = 'month', doctor_id, specialization } = req.query;

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    
    switch (period) {
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }

    const analytics = await generateHospitalAppointmentAnalytics(
      req.hospital._id,
      startDate,
      endDate,
      { doctor_id, specialization }
    );

    res.json({
      analytics,
      period,
      date_range: {
        start: startDate,
        end: endDate
      },
      hospital_info: {
        id: req.hospital._id,
        name: req.hospital.name
      },
      generated_at: new Date()
    });

  } catch (error) {
    logger.error('Error fetching appointment analytics:', error);
    res.status(500).json({
      message: 'Failed to fetch appointment analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Search Appointments
router.get('/search', [
  query('q').notEmpty().withMessage('Search query is required'),
  query('type').optional().isIn(['patient_name', 'appointment_id', 'doctor_name', 'diagnosis'])
    .withMessage('Invalid search type'),
  query('status').optional().isIn(['scheduled', 'confirmed', 'completed', 'cancelled']),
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

    const { q, type = 'patient_name', status, page = 1, limit = 20 } = req.query;
    let userId = null;

    // Determine user context (user or hospital)
    if (req.user) {
      userId = req.user._id;
    } else if (req.hospital) {
      // Hospital search - implement authentication check
      return res.status(401).json({
        message: 'Hospital search endpoint not implemented in this route'
      });
    } else {
      return res.status(401).json({
        message: 'Authentication required'
      });
    }

    const searchResults = await searchUserAppointments(userId, q, type, status, page, limit);

    res.json(searchResults);

  } catch (error) {
    logger.error('Error searching appointments:', error);
    res.status(500).json({
      message: 'Failed to search appointments',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Appointment Reminders
router.get('/reminders', authenticateUser, async (req, res) => {
  try {
    const { days_ahead = 3 } = req.query;

    const upcomingAppointments = await Appointment.find({
      userId: req.user._id,
      appointmentDate: {
        $gte: new Date(),
        $lte: new Date(Date.now() + (days_ahead * 24 * 60 * 60 * 1000))
      },
      status: { $in: ['scheduled', 'confirmed'] }
    })
    .populate('hospitalId', 'name phone address')
    .sort({ appointmentDate: 1, appointmentTime: 1 });

    const reminders = upcomingAppointments.map(appointment => {
      const appointmentDateTime = new Date(`${appointment.appointmentDate.toDateString()} ${appointment.appointmentTime}`);
      const timeUntil = appointmentDateTime - new Date();
      const hoursUntil = Math.floor(timeUntil / (60 * 60 * 1000));

      return {
        appointment_id: appointment._id,
        reminder_type: hoursUntil <= 2 ? 'urgent' : hoursUntil <= 24 ? 'today' : 'upcoming',
        title: `Appointment Reminder`,
        message: generateReminderMessage(appointment, hoursUntil),
        schedule: {
          date: appointment.appointmentDate,
          time: appointment.appointmentTime,
          hours_until: hoursUntil
        },
        doctor: {
          name: appointment.doctorName,
          specialization: appointment.specialization
        },
        hospital: appointment.hospitalId,
        preparation_items: generatePreparationReminders(appointment),
        actions: [
          {
            type: 'view_details',
            label: 'View Details',
            url: `/appointments/${appointment._id}`
          },
          {
            type: 'reschedule',
            label: 'Reschedule',
            available: appointment.canBeCancelled()
          },
          {
            type: 'cancel',
            label: 'Cancel',
            available: appointment.canBeCancelled()
          }
        ]
      };
    });

    res.json({
      reminders,
      summary: {
        total_upcoming: reminders.length,
        urgent_reminders: reminders.filter(r => r.reminder_type === 'urgent').length,
        today_reminders: reminders.filter(r => r.reminder_type === 'today').length,
        next_reminder: reminders.length > 0 ? reminders[0] : null
      },
      notification_preferences: {
        email_enabled: req.user.preferences?.notifications?.email ?? true,
        sms_enabled: req.user.preferences?.notifications?.sms ?? false,
        push_enabled: req.user.preferences?.notifications?.push ?? true
      }
    });

  } catch (error) {
    logger.error('Error fetching appointment reminders:', error);
    res.status(500).json({
      message: 'Failed to fetch appointment reminders',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Helper Functions

async function sendPatientConfirmationEmail(appointment, user, hospital, doctor) {
  try {
    await emailService.sendEmail({
      to: user.email,
      subject: `Appointment Confirmation - ${hospital.name}`,
      template: 'appointment-confirmation',
      data: {
        patientName: `${user.firstName} ${user.lastName}`,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        hospitalName: hospital.name,
        hospitalAddress: `${hospital.address.street}, ${hospital.address.city}`,
        hospitalPhone: hospital.phone,
        doctorName: doctor.name,
        doctorSpecialization: doctor.specialization,
        appointmentDate: appointment.appointmentDate.toDateString(),
        appointmentTime: appointment.appointmentTime,
        consultationType: appointment.consultationType,
        totalFee: appointment.fees.totalAmount,
        reason: appointment.reason,
        preparationInstructions: generateEmailPreparationInstructions(appointment, doctor)
      }
    });
  } catch (error) {
    logger.error('Error sending patient confirmation email:', error);
  }
}

async function sendHospitalNotificationEmail(appointment, user, hospital) {
  try {
    await emailService.sendEmail({
      to: hospital.email,
      subject: `New Appointment Booking - Patient: ${user.firstName} ${user.lastName}`,
      template: 'hospital-new-appointment',
      data: {
        hospitalName: hospital.name,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        patientName: `${user.firstName} ${user.lastName}`,
        patientEmail: user.email,
        patientPhone: user.phone,
        doctorName: appointment.doctorName,
        appointmentDate: appointment.appointmentDate.toDateString(),
        appointmentTime: appointment.appointmentTime,
        consultationType: appointment.consultationType,
        reason: appointment.reason,
        symptoms: appointment.symptoms.join(', '),
        urgencyLevel: appointment.urgencyLevel,
        totalFee: appointment.fees.totalAmount
      }
    });
  } catch (error) {
    logger.error('Error sending hospital notification email:', error);
  }
}

function generatePreparationChecklist(appointment, doctor) {
  const checklist = [
    {
      item: 'Bring valid ID and insurance card',
      required: true,
      category: 'documents'
    },
    {
      item: 'Arrive 15 minutes early',
      required: true,
      category: 'timing'
    },
    {
      item: 'Bring list of current medications',
      required: appointment.symptoms.length > 0,
      category: 'medical'
    }
  ];

  if (appointment.consultationType === 'video') {
    checklist.push(
      {
        item: 'Test your camera and microphone',
        required: true,
        category: 'technology'
      },
      {
        item: 'Ensure stable internet connection',
        required: true,
        category: 'technology'
      },
      {
        item: 'Find a quiet, private space',
        required: true,
        category: 'environment'
      }
    );
  }

  if (doctor?.specialization === 'cardiology') {
    checklist.push({
      item: 'Avoid caffeine 2 hours before appointment',
      required: false,
      category: 'preparation'
    });
  }

  if (appointment.urgencyLevel === 'high' || appointment.urgencyLevel === 'emergency') {
    checklist.push({
      item: 'Prepare detailed symptom timeline',
      required: true,
      category: 'medical'
    });
  }

  return checklist;
}

function calculateTimeUntilAppointment(appointment) {
  const appointmentDateTime = new Date(`${appointment.appointmentDate.toDateString()} ${appointment.appointmentTime}`);
  const timeUntil = appointmentDateTime - new Date();
  const hoursUntil = Math.floor(timeUntil / (60 * 60 * 1000));
  const minutesUntil = Math.floor((timeUntil % (60 * 60 * 1000)) / (60 * 1000));

  return {
    total_hours: hoursUntil,
    hours: hoursUntil,
    minutes: minutesUntil,
    formatted: `${hoursUntil}h ${minutesUntil}m`
  };
}

async function calculateRefundAmount(appointment) {
  const appointmentDateTime = new Date(`${appointment.appointmentDate.toDateString()} ${appointment.appointmentTime}`);
  const hoursUntilAppointment = (appointmentDateTime - new Date()) / (60 * 60 * 1000);

  if (appointment.paymentStatus !== 'paid') {
    return {
      eligible: false,
      amount: 0,
      reason: 'No payment made'
    };
  }

  if (hoursUntilAppointment >= 24) {
    return {
      eligible: true,
      amount: appointment.fees.totalAmount,
      reason: 'Full refund - cancelled more than 24 hours in advance'
    };
  } else if (hoursUntilAppointment >= 2) {
    const refundAmount = appointment.fees.totalAmount * 0.5; // 50% refund
    return {
      eligible: true,
      amount: refundAmount,
      reason: 'Partial refund - cancelled less than 24 hours but more than 2 hours in advance'
    };
  } else {
    return {
      eligible: false,
      amount: 0,
      reason: 'No refund - cancelled less than 2 hours in advance'
    };
  }
}

async function sendReschedulingNotificationToPatient(appointment, user, originalDate, originalTime) {
  try {
    await emailService.sendEmail({
      to: user.email,
      subject: 'Appointment Rescheduled Successfully',
      template: 'appointment-rescheduled-patient',
      data: {
        patientName: `${user.firstName} ${user.lastName}`,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        originalDate: originalDate.toDateString(),
        originalTime: originalTime,
        newDate: appointment.appointmentDate.toDateString(),
        newTime: appointment.appointmentTime,
        doctorName: appointment.doctorName,
        hospitalName: appointment.hospitalName
      }
    });
  } catch (error) {
    logger.error('Error sending rescheduling notification to patient:', error);
  }
}

async function sendReschedulingNotificationToHospital(appointment, user, originalDate, originalTime) {
  try {
    const hospital = await Hospital.findById(appointment.hospitalId);
    
    await emailService.sendEmail({
      to: hospital.email,
      subject: `Appointment Rescheduled - ${user.firstName} ${user.lastName}`,
      template: 'appointment-rescheduled-hospital',
      data: {
        hospitalName: hospital.name,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        patientName: `${user.firstName} ${user.lastName}`,
        doctorName: appointment.doctorName,
        originalDate: originalDate.toDateString(),
        originalTime: originalTime,
        newDate: appointment.appointmentDate.toDateString(),
        newTime: appointment.appointmentTime,
        rescheduledAt: appointment.rescheduledAt
      }
    });
  } catch (error) {
    logger.error('Error sending rescheduling notification to hospital:', error);
  }
}

async function sendCancellationNotificationToPatient(appointment, user, reason) {
  try {
    await emailService.sendEmail({
      to: user.email,
      subject: 'Appointment Cancellation Confirmation',
      template: 'appointment-cancelled-patient',
      data: {
        patientName: `${user.firstName} ${user.lastName}`,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        appointmentDate: appointment.appointmentDate.toDateString(),
        appointmentTime: appointment.appointmentTime,
        doctorName: appointment.doctorName,
        hospitalName: appointment.hospitalName,
        cancellationReason: reason,
        cancelledAt: appointment.cancelledAt
      }
    });
  } catch (error) {
    logger.error('Error sending cancellation notification to patient:', error);
  }
}

async function sendCancellationNotificationToHospital(appointment, user, reason) {
  try {
    const hospital = await Hospital.findById(appointment.hospitalId);
    
    await emailService.sendEmail({
      to: hospital.email,
      subject: `Appointment Cancelled - ${user.firstName} ${user.lastName}`,
      template: 'appointment-cancelled-hospital',
      data: {
        hospitalName: hospital.name,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        patientName: `${user.firstName} ${user.lastName}`,
        doctorName: appointment.doctorName,
        appointmentDate: appointment.appointmentDate.toDateString(),
        appointmentTime: appointment.appointmentTime,
        cancellationReason: reason,
        cancelledAt: appointment.cancelledAt
      }
    });
  } catch (error) {
    logger.error('Error sending cancellation notification to hospital:', error);
  }
}

async function updateDoctorOverallRating(hospitalId, doctorId) {
  try {
    const appointments = await Appointment.find({
      hospitalId,
      doctorId,
      status: 'completed',
      doctorRating: { $exists: true }
    });

    if (appointments.length === 0) return;

    const averageRating = appointments.reduce((sum, apt) => sum + apt.doctorRating, 0) / appointments.length;
    
    const hospital = await Hospital.findById(hospitalId);
    const doctor = hospital.doctors.id(doctorId);
    
    if (doctor) {
      doctor.rating = Math.round(averageRating * 10) / 10;
      await hospital.save();
    }
  } catch (error) {
    logger.error('Error updating doctor overall rating:', error);
  }
}

async function updateHospitalOverallRating(hospitalId, newRating, userId, appointmentId) {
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
    logger.error('Error updating hospital overall rating:', error);
  }
}

async function sendReviewThankYouEmail(appointment, user) {
  try {
    await emailService.sendEmail({
      to: user.email,
      subject: 'Thank you for your feedback!',
      template: 'review-thank-you',
      data: {
        patientName: `${user.firstName} ${user.lastName}`,
        doctorName: appointment.doctorName,
        hospitalName: appointment.hospitalName,
        rating: appointment.rating
      }
    });
  } catch (error) {
    logger.error('Error sending review thank you email:', error);
  }
}

async function getAppointmentSummaryStats(userId) {
  try {
    const [total, completed, cancelled, upcoming, avgRating] = await Promise.all([
      Appointment.countDocuments({ userId }),
      Appointment.countDocuments({ userId, status: 'completed' }),
      Appointment.countDocuments({ userId, status: 'cancelled' }),
      Appointment.countDocuments({
        userId,
        appointmentDate: { $gte: new Date() },
        status: { $in: ['scheduled', 'confirmed'] }
      }),
      Appointment.aggregate([
        { $match: { userId, rating: { $exists: true } } },
        { $group: { _id: null, avgRating: { $avg: '$rating' } } }
      ])
    ]);

    return {
      total_appointments: total,
      completed_appointments: completed,
      cancelled_appointments: cancelled,
      upcoming_appointments: upcoming,
      average_rating_given: avgRating.length > 0 ? Math.round(avgRating[0].avgRating * 10) / 10 : null,
      completion_rate: total > 0 ? Math.round((completed / total) * 100) : 0,
      cancellation_rate: total > 0 ? Math.round((cancelled / total) * 100) : 0
    };
  } catch (error) {
    logger.error('Error getting appointment summary stats:', error);
    return {};
  }
}

async function getAvailableStatuses(userId) {
  try {
    const statuses = await Appointment.distinct('status', { userId });
    return statuses;
  } catch (error) {
    return ['scheduled', 'confirmed', 'completed', 'cancelled'];
  }
}

async function getAvailableSpecializations(userId) {
  try {
    const specializations = await Appointment.distinct('specialization', { userId });
    return specializations;
  } catch (error) {
    return [];
  }
}

async function getAvailableHospitals(userId) {
  try {
    const appointments = await Appointment.find({ userId })
      .populate('hospitalId', 'name')
      .distinct('hospitalId');
    
    return appointments.map(hospital => ({
      id: hospital._id,
      name: hospital.name
    }));
  } catch (error) {
    return [];
  }
}

function generateDocumentsList(appointment) {
  const documents = ['Valid Photo ID', 'Insurance Card'];
  
  if (appointment.symptoms.length > 0) {
    documents.push('List of Current Medications');
    documents.push('Previous Medical Records (if relevant)');
  }
  
  if (appointment.urgencyLevel === 'high') {
    documents.push('Detailed Symptom Timeline');
  }
  
  return documents;
}

function calculateArrivalTime(appointment) {
  const appointmentTime = new Date(`2000-01-01 ${appointment.appointmentTime}`);
  const arrivalTime = new Date(appointmentTime.getTime() - (15 * 60 * 1000)); // 15 minutes early
  
  return arrivalTime.toTimeString().substring(0, 5);
}

function generateSpecialInstructions(appointment) {
  const instructions = [];
  
  if (appointment.consultationType === 'video') {
    instructions.push('Ensure you have a stable internet connection');
    instructions.push('Test your camera and microphone beforehand');
    instructions.push('Find a quiet, well-lit space for the call');
  }
  
  if (appointment.urgencyLevel === 'high') {
    instructions.push('Prepare a detailed description of your symptoms');
    instructions.push('Note any recent changes in your condition');
  }
  
  return instructions;
}

function generateAppointmentReminders(appointments) {
  return appointments
    .filter(apt => apt.time_info.days_until <= 1)
    .map(apt => ({
      id: apt.id,
      type: apt.time_info.is_today ? 'today' : 'tomorrow',
      message: `${apt.time_info.is_today ? 'Today' : 'Tomorrow'} at ${apt.schedule.time} - ${apt.doctor.name}`,
      priority: apt.time_info.is_today ? 'high' : 'medium',
      action_required: apt.time_info.hours_until <= 2
    }));
}

function generateReminderMessage(appointment, hoursUntil) {
  if (hoursUntil <= 2) {
    return `Your appointment with Dr. ${appointment.doctorName} is in ${hoursUntil} hour${hoursUntil !== 1 ? 's' : ''}. Please prepare to leave soon.`;
  } else if (hoursUntil <= 24) {
    return `Reminder: You have an appointment with Dr. ${appointment.doctorName} today at ${appointment.appointmentTime}.`;
  } else {
    const days = Math.floor(hoursUntil / 24);
    return `Upcoming appointment with Dr. ${appointment.doctorName} in ${days} day${days !== 1 ? 's' : ''} at ${appointment.appointmentTime}.`;
  }
}

function generatePreparationReminders(appointment) {
  const reminders = [];
  
  if (appointment.consultationType === 'in-person') {
    reminders.push(`Arrive at ${calculateArrivalTime(appointment)} (15 minutes early)`);
  } else if (appointment.consultationType === 'video') {
    reminders.push('Test your video connection 30 minutes before');
    reminders.push('Join the call 5 minutes early');
  }
  
  reminders.push('Bring valid ID and insurance card');
  
  if (appointment.symptoms && appointment.symptoms.length > 0) {
    reminders.push('Prepare list of current medications');
  }
  
  return reminders;
}

async function generateVideoCallLink(appointment) {
  // Integration with video calling service (Zoom, Google Meet, etc.)
  // This is a mock implementation
  return `https://healthcare-ai.com/video-call/${appointment._id}?token=${generateToken()}`;
}

function generateToken() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

async function sendConfirmationNotificationToPatient(appointment) {
  try {
    const user = await User.findById(appointment.userId);
    
    await emailService.sendEmail({
      to: user.email,
      subject: 'Appointment Confirmed',
      template: 'appointment-confirmed',
      data: {
        patientName: `${user.firstName} ${user.lastName}`,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        doctorName: appointment.doctorName,
        appointmentDate: appointment.appointmentDate.toDateString(),
        appointmentTime: appointment.appointmentTime,
        videoCallLink: appointment.videoCallLink
      }
    });
  } catch (error) {
    logger.error('Error sending confirmation notification to patient:', error);
  }
}

async function sendCompletionNotificationToPatient(appointment) {
  try {
    const user = await User.findById(appointment.userId);
    
    await emailService.sendEmail({
      to: user.email,
      subject: 'Consultation Completed',
      template: 'appointment-completed',
      data: {
        patientName: `${user.firstName} ${user.lastName}`,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        doctorName: appointment.doctorName,
        completedAt: appointment.completedAt,
        hasPrescription: appointment.prescription && appointment.prescription.length > 0,
        followUpRequired: appointment.followUpRequired,
        followUpDate: appointment.followUpDate
      }
    });
  } catch (error) {
    logger.error('Error sending completion notification to patient:', error);
  }
}

function validatePrescriptionFormat(prescription) {
  const errors = [];
  
  prescription.forEach((med, index) => {
    if (!med.medication || med.medication.trim() === '') {
      errors.push(`Medication name is required for prescription item ${index + 1}`);
    }
    
    if (!med.dosage || med.dosage.trim() === '') {
      errors.push(`Dosage is required for prescription item ${index + 1}`);
    }
    
    if (!med.frequency || med.frequency.trim() === '') {
      errors.push(`Frequency is required for prescription item ${index + 1}`);
    }
    
    if (!med.duration || med.duration.trim() === '') {
      errors.push(`Duration is required for prescription item ${index + 1}`);
    }
    
    if (med.refills && (med.refills < 0 || med.refills > 12)) {
      errors.push(`Refills for prescription item ${index + 1} must be between 0 and 12`);
    }
  });
  
  return errors;
}

async function generatePrescriptionPDF(appointment) {
  try {
    // This would integrate with a PDF generation library like PDFKit or Puppeteer
    // Mock implementation for now
    const hospital = await Hospital.findById(appointment.hospitalId);
    const user = await User.findById(appointment.userId);
    
    const prescriptionData = {
      hospital: {
        name: hospital.name,
        address: hospital.address,
        phone: hospital.phone,
        email: hospital.email
      },
      patient: {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth
      },
      appointment: {
        id: appointment._id.toString().slice(-8).toUpperCase(),
        date: appointment.appointmentDate,
        doctor: appointment.doctorName,
        diagnosis: appointment.diagnosis
      },
      prescription: appointment.prescription,
      generatedAt: new Date()
    };
    
    // Return mock PDF path - in production, this would generate actual PDF
    return `/prescriptions/prescription_${appointment._id}.pdf`;
  } catch (error) {
    logger.error('Error generating prescription PDF:', error);
    throw error;
  }
};

async function generateHospitalAppointmentAnalytics(hospitalId, startDate, endDate, filters = {}) {
  try {
    const matchQuery = {
      hospitalId,
      appointmentDate: { $gte: startDate, $lte: endDate }
    };
    
    if (filters.doctor_id) {
      matchQuery.doctorId = filters.doctor_id;
    }
    
    if (filters.specialization) {
      matchQuery.specialization = filters.specialization;
    }

    const [
      totalAppointments,
      statusBreakdown,
      revenueStats,
      doctorPerformance,
      patientSatisfaction,
      appointmentTrends,
      cancellationAnalysis,
      peakHoursData
    ] = await Promise.all([
      // Total appointments
      Appointment.countDocuments(matchQuery),
      
      // Status breakdown
      Appointment.aggregate([
        { $match: matchQuery },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      
      // Revenue statistics
      Appointment.aggregate([
        { $match: { ...matchQuery, status: 'completed' } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$fees.consultationFee' },
            avgAppointmentValue: { $avg: '$fees.consultationFee' },
            totalAppointments: { $sum: 1 }
          }
        }
      ]),
      
      // Doctor performance
      Appointment.aggregate([
        { $match: { ...matchQuery, status: 'completed' } },
        {
          $group: {
            _id: { doctorId: '$doctorId', doctorName: '$doctorName' },
            totalAppointments: { $sum: 1 },
            avgRating: { $avg: '$rating' },
            totalRevenue: { $sum: '$fees.consultationFee' }
          }
        },
        { $sort: { totalAppointments: -1 } }
      ]),
      
      // Patient satisfaction
      Appointment.aggregate([
        { $match: { ...matchQuery, rating: { $exists: true } } },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$rating' },
            totalRatings: { $sum: 1 },
            ratingDistribution: {
              $push: '$rating'
            }
          }
        }
      ]),
      
      // Appointment trends (daily breakdown)
      Appointment.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: {
              year: { $year: '$appointmentDate' },
              month: { $month: '$appointmentDate' },
              day: { $dayOfMonth: '$appointmentDate' }
            },
            count: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
            },
            cancelled: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
            }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]),
      
      // Cancellation analysis
      Appointment.aggregate([
        { $match: { ...matchQuery, status: 'cancelled' } },
        {
          $group: {
            _id: '$cancellationReason',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]),
      
      // Peak hours analysis
      Appointment.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$appointmentTime',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ])
    ]);

    // Process and format the analytics data
    const analytics = {
      overview: {
        total_appointments: totalAppointments,
        date_range: { start: startDate, end: endDate },
        status_breakdown: statusBreakdown.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        completion_rate: totalAppointments > 0 ? 
          Math.round(((statusBreakdown.find(s => s._id === 'completed')?.count || 0) / totalAppointments) * 100) : 0,
        cancellation_rate: totalAppointments > 0 ? 
          Math.round(((statusBreakdown.find(s => s._id === 'cancelled')?.count || 0) / totalAppointments) * 100) : 0
      },
      
      revenue: revenueStats.length > 0 ? {
        total_revenue: revenueStats[0].totalRevenue || 0,
        average_appointment_value: Math.round(revenueStats[0].avgAppointmentValue || 0),
        completed_appointments: revenueStats[0].totalAppointments || 0
      } : {
        total_revenue: 0,
        average_appointment_value: 0,
        completed_appointments: 0
      },
      
      doctor_performance: doctorPerformance.map(doctor => ({
        doctor_id: doctor._id.doctorId,
        doctor_name: doctor._id.doctorName,
        total_appointments: doctor.totalAppointments,
        average_rating: doctor.avgRating ? Math.round(doctor.avgRating * 10) / 10 : null,
        total_revenue: doctor.totalRevenue,
        appointments_per_day: Math.round(doctor.totalAppointments / Math.max(1, (endDate - startDate) / (24 * 60 * 60 * 1000)))
      })),
      
      patient_satisfaction: patientSatisfaction.length > 0 ? {
        average_rating: Math.round(patientSatisfaction[0].avgRating * 10) / 10,
        total_ratings: patientSatisfaction[0].totalRatings,
        rating_distribution: calculateRatingDistribution(patientSatisfaction[0].ratingDistribution)
      } : {
        average_rating: 0,
        total_ratings: 0,
        rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
      },
      
      trends: {
        daily_appointments: appointmentTrends.map(trend => ({
          date: new Date(trend._id.year, trend._id.month - 1, trend._id.day),
          total: trend.count,
          completed: trend.completed,
          cancelled: trend.cancelled,
          completion_rate: Math.round((trend.completed / trend.count) * 100)
        })),
        peak_hours: peakHoursData.slice(0, 5).map(hour => ({
          time: hour._id,
          appointment_count: hour.count
        }))
      },
      
      cancellation_analysis: {
        total_cancellations: cancellationAnalysis.reduce((sum, item) => sum + item.count, 0),
        cancellation_reasons: cancellationAnalysis.map(reason => ({
          reason: reason._id || 'No reason provided',
          count: reason.count,
          percentage: Math.round((reason.count / totalAppointments) * 100)
        }))
      },
      
      recommendations: generateAnalyticsRecommendations({
        totalAppointments,
        completionRate: totalAppointments > 0 ? 
          ((statusBreakdown.find(s => s._id === 'completed')?.count || 0) / totalAppointments) * 100 : 0,
        cancellationRate: totalAppointments > 0 ? 
          ((statusBreakdown.find(s => s._id === 'cancelled')?.count || 0) / totalAppointments) * 100 : 0,
        avgRating: patientSatisfaction.length > 0 ? patientSatisfaction[0].avgRating : 0,
        peakHours: peakHoursData.slice(0, 3)
      })
    };

    return analytics;
  } catch (error) {
    logger.error('Error generating hospital appointment analytics:', error);
    throw error;
  }
};

function calculateRatingDistribution(ratings) {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  
  ratings.forEach(rating => {
    const roundedRating = Math.round(rating);
    if (distribution[roundedRating] !== undefined) {
      distribution[roundedRating]++;
    }
  });
  
  return distribution;
};

function generateAnalyticsRecommendations(data) {
  const recommendations = [];
  if (data.cancellationRate > 20) {
    recommendations.push({
      type: 'cancellation_reduction',
      priority: 'high',
      message: `High cancellation rate (${Math.round(data.cancellationRate)}%). Consider implementing reminder systems and flexible rescheduling policies.`
    });
  }
  
  if (data.avgRating < 4.0 && data.avgRating > 0) {
    recommendations.push({
      type: 'service_improvement',
      priority: 'high',
      message: `Patient satisfaction below optimal (${Math.round(data.avgRating * 10) / 10}/5). Focus on service quality improvements.`
    });
  }
  
  if (data.completionRate < 80) {
    recommendations.push({
      type: 'completion_rate',
      priority: 'medium',
      message: `Appointment completion rate is ${Math.round(data.completionRate)}%. Work on reducing no-shows and improving patient engagement.`
    });
  }
  
  if (data.totalAppointments < 50) {
    recommendations.push({
      type: 'growth',
      priority: 'medium',
      message: 'Low appointment volume. Consider marketing initiatives and expanding availability.'
    });
  }
  
  if (data.peakHours.length > 0) {
    const topHour = data.peakHours[0];
    recommendations.push({
      type: 'capacity_optimization',
      priority: 'low',
      message: `Peak appointment time is ${topHour._id} with ${topHour.count} bookings. Consider adjusting doctor schedules to meet demand.`
    });
  }
  
  return recommendations;
};

async function searchUserAppointments(userId, query, searchType, status, page, limit) {
  try {
    const searchQuery = { userId };
    
    // Apply status filter
    if (status) {
      searchQuery.status = status;
    }
    
    // Apply search based on type
    switch (searchType) {
      case 'patient_name':
        // This doesn't make sense for user searching their own appointments
        break;
      case 'appointment_id':
        if (query.length >= 6) {
          searchQuery._id = new RegExp(query, 'i');
        }
        break;
      case 'doctor_name':
        searchQuery.doctorName = new RegExp(query, 'i');
        break;
      case 'diagnosis':
        searchQuery.diagnosis = new RegExp(query, 'i');
        break;
      default:
        // General search across multiple fields
        searchQuery.$or = [
          { doctorName: new RegExp(query, 'i') },
          { reason: new RegExp(query, 'i') },
          { diagnosis: new RegExp(query, 'i') },
          { hospitalName: new RegExp(query, 'i') }
        ];
    }
    
    const appointments = await Appointment.find(searchQuery)
      .populate('hospitalId', 'name address')
      .sort({ appointmentDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();
    
    const totalResults = await Appointment.countDocuments(searchQuery);
    
    return {
      search_results: appointments.map(appointment => ({
        id: appointment._id,
        reference_number: appointment._id.toString().slice(-8).toUpperCase(),
        hospital: appointment.hospitalId,
        doctor: {
          name: appointment.doctorName,
          specialization: appointment.specialization
        },
        schedule: {
          date: appointment.appointmentDate,
          time: appointment.appointmentTime
        },
        status: appointment.status,
        reason: appointment.reason,
        diagnosis: appointment.diagnosis
      })),
      search_info: {
        query: query,
        search_type: searchType,
        total_results: totalResults,
        page: parseInt(page),
        limit: parseInt(limit),
        total_pages: Math.ceil(totalResults / limit)
      }
    };
  } catch (error) {
    logger.error('Error searching user appointments:', error);
    throw error;
  }
};

function generateEmailPreparationInstructions(appointment, doctor) {
  const instructions = [];
  
  instructions.push('Please arrive 15 minutes before your scheduled appointment time');
  instructions.push('Bring a valid photo ID and your insurance card');
  
  if (appointment.symptoms && appointment.symptoms.length > 0) {
    instructions.push('Prepare a list of your current medications and any recent changes');
    instructions.push('Be ready to describe your symptoms in detail');
  }
  
  if (appointment.consultationType === 'video') {
    instructions.push('Test your camera and microphone before the appointment');
    instructions.push('Ensure you have a stable internet connection');
    instructions.push('Find a quiet, private space for the video consultation');
  }
  
  if (doctor && doctor.specialization === 'cardiology') {
    instructions.push('Avoid caffeine and heavy meals 2 hours before your appointment');
  }
  
  if (appointment.urgencyLevel === 'high') {
    instructions.push('Prepare a detailed timeline of when your symptoms started and how they have changed');
  }
  
  return instructions;
};

// Additional middleware for appointment-specific authentication
constthenticateAppointmentAccess = async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    let appointment;

    if (req.user) {
      // User accessing their own appointment
      appointment = await Appointment.findOne({
        _id: appointmentId,
        userId: req.user._id
      });
    } else if (req.hospital) {
      // Hospital accessing their appointment
      appointment = await Appointment.findOne({
        _id: appointmentId,
        hospitalId: req.hospital._id
      });
    }

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found or access denied'
      });
    }

    req.appointment = appointment;
    next();
  } catch (error) {
    logger.error('Appointment access authentication error:', error);
    res.status(500).json({
      message: 'Authentication error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// WebSocket event handlers for real-time appointment updates
const handleAppointmentWebSocketEvents = (io) => {
  io.on('connection', (socket) => {
    
    // Handle appointment status updates
    socket.on('appointment-status-update', async (data) => {
      try {
        const { appointmentId, status, userId, hospitalId } = data;
        
        // Broadcast to relevant parties
        if (userId) {
          io.to(`user-${userId}`).emit('appointment-status-changed', {
            appointmentId,
            newStatus: status,
            timestamp: new Date()
          });
        }
        
        if (hospitalId) {
          io.to(`hospital-${hospitalId}`).emit('appointment-status-changed', {
            appointmentId,
            newStatus: status,
            timestamp: new Date()
          });
        }
      } catch (error) {
        logger.error('WebSocket appointment status update error:', error);
      }
    });
    
    // Handle appointment reminders
    socket.on('send-appointment-reminder', async (data) => {
      try {
        const { userId, appointmentId, reminderType } = data;
        
        io.to(`user-${userId}`).emit('appointment-reminder', {
          appointmentId,
          type: reminderType,
          message: `Reminder: Your appointment is ${reminderType === 'urgent' ? 'starting soon' : 'coming up'}`,
          timestamp: new Date()
        });
      } catch (error) {
        logger.error('WebSocket appointment reminder error:', error);
      }
    });
    
  });
};

// Appointment cleanup job (for handling expired/stale appointments)
const appointmentCleanupJob = async () => {
  try {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    // Find appointments that should be marked as no-show
    const noShowAppointments = await Appointment.find({
      status: { $in: ['scheduled', 'confirmed'] },
      appointmentDate: { $lt: yesterday }
    });
    
    for (const appointment of noShowAppointments) {
      appointment.status = 'no-show';
      appointment.noShowAt = now;
      await appointment.save();
      
      // Send no-show notification
      await sendNoShowNotification(appointment);
      
      logger.info(`Marked appointment ${appointment._id} as no-show`);
    }
    
    // Clean up old temporary data
    await cleanupOldAppointmentData();
    
    logger.info(`Appointment cleanup job completed. Processed ${noShowAppointments.length} no-show appointments`);
  } catch (error) {
    logger.error('Appointment cleanup job error:', error);
  }
};

async function sendNoShowNotification(appointment) {
  try {
    const user = await User.findById(appointment.userId);
    const hospital = await Hospital.findById(appointment.hospitalId);
    
    // Send notification to patient
    await emailService.sendEmail({
      to: user.email,
      subject: 'Missed Appointment Notice',
      template: 'appointment-no-show',
      data: {
        patientName: `${user.firstName} ${user.lastName}`,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase(),
        doctorName: appointment.doctorName,
        appointmentDate: appointment.appointmentDate.toDateString(),
        appointmentTime: appointment.appointmentTime,
        hospitalName: hospital.name,
        rescheduleUrl: `${process.env.FRONTEND_URL}/appointments/book?hospital=${hospital._id}&doctor=${appointment.doctorId}`
      }
    });
    
    // Send notification to hospital
    await emailService.sendEmail({
      to: hospital.email,
      subject: `No-Show: ${user.firstName} ${user.lastName}`,
      template: 'hospital-patient-no-show',
      data: {
        hospitalName: hospital.name,
        patientName: `${user.firstName} ${user.lastName}`,
        doctorName: appointment.doctorName,
        appointmentDate: appointment.appointmentDate.toDateString(),
        appointmentTime: appointment.appointmentTime,
        appointmentId: appointment._id.toString().slice(-8).toUpperCase()
      }
    });
  } catch (error) {
    logger.error('Error sending no-show notification:', error);
  }
}

async function cleanupOldAppointmentData() {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    // Archive very old cancelled appointments
    await Appointment.updateMany(
      {
        status: 'cancelled',
        cancelledAt: { $lt: sixMonthsAgo }
      },
      {
        $set: { archived: true }
      }
    );
    
    // Clean up temporary files, cached data, etc.
    // Implementation depends on your file storage and caching strategy
    
    logger.info('Old appointment data cleanup completed');
  } catch (error) {
    logger.error('Error cleaning up old appointment data:', error);
  }
};

// Export the cleanup job for use in scheduler
module.exports.appointmentCleanupJob = appointmentCleanupJob;
module.exports.handleAppointmentWebSocketEvents = handleAppointmentWebSocketEvents;

module.exports = router;
