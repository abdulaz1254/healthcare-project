const Appointment = require('../models/Appointment');
const Hospital = require('../models/Hospital');
const User = require('../models/User');
const HealthRecord = require('../models/HealthRecord');
const appointmentService = require('../services/appointmentService');
const emailService = require('../services/emailService');
const { validationResult } = require('express-validator');
const { calculateDistance, formatDateTime } = require('../utils/helpers');

/**
 * Book a new appointment
 */
const bookAppointment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const {
      hospitalId,
      doctorId,
      departmentId,
      appointmentDate,
      appointmentTime,
      consultationType,
      symptoms,
      urgencyLevel,
      notes,
      preferredLanguage
    } = req.body;

    const userId = req.user.id;

    // Check if hospital exists and is active
    const hospital = await Hospital.findById(hospitalId)
      .populate('doctors')
      .populate('departments');

    if (!hospital || !hospital.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found or inactive'
      });
    }

    // Check doctor availability
    const isAvailable = await appointmentService.checkDoctorAvailability(
      doctorId,
      appointmentDate,
      appointmentTime
    );

    if (!isAvailable.available) {
      return res.status(409).json({
        success: false,
        message: 'Doctor not available at requested time',
        availableSlots: isAvailable.availableSlots
      });
    }

    // Get user's latest health records
    const latestHealthRecord = await HealthRecord.findOne({ userId })
      .sort({ recordDate: -1 });

    // Create appointment
    const appointmentData = {
      userId,
      hospitalId,
      doctorId,
      departmentId,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      consultationType,
      symptoms: symptoms || [],
      urgencyLevel: urgencyLevel || 'normal',
      notes: notes || '',
      preferredLanguage: preferredLanguage || 'en',
      status: 'scheduled',
      bookingDate: new Date(),
      healthSnapshot: latestHealthRecord ? {
        bloodPressure: latestHealthRecord.bloodPressure,
        heartRate: latestHealthRecord.heartRate,
        weight: latestHealthRecord.weight,
        temperature: latestHealthRecord.temperature
      } : null
    };

    const appointment = new Appointment(appointmentData);
    await appointment.save();

    // Populate appointment details
    await appointment.populate([
      { path: 'hospitalId', select: 'name address contact' },
      { path: 'doctorId', select: 'name specialization experience' },
      { path: 'userId', select: 'name email phone' }
    ]);

    // Send confirmation emails
    await emailService.sendAppointmentConfirmation(appointment);

    // Update hospital appointment count
    await Hospital.findByIdAndUpdate(hospitalId, {
      $inc: { 'statistics.totalAppointments': 1 }
    });

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      data: {
        appointment,
        confirmationNumber: appointment.confirmationNumber
      }
    });

  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to book appointment',
      error: error.message
    });
  }
};

/**
 * Get user's appointments
 */
const getUserAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, page = 1, limit = 10, sortBy = 'appointmentDate' } = req.query;

    const query = { userId };
    if (status) {
      query.status = status;
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { [sortBy]: -1 },
      populate: [
        { path: 'hospitalId', select: 'name address contact rating' },
        { path: 'doctorId', select: 'name specialization experience rating' },
        { path: 'departmentId', select: 'name' }
      ]
    };

    const appointments = await Appointment.paginate(query, options);

    res.json({
      success: true,
      data: appointments
    });

  } catch (error) {
    console.error('Get user appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve appointments',
      error: error.message
    });
  }
};

/**
 * Get hospital's appointments
 */
const getHospitalAppointments = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const { 
      status, 
      doctorId, 
      date, 
      page = 1, 
      limit = 20, 
      sortBy = 'appointmentDate' 
    } = req.query;

    const query = { hospitalId };
    
    if (status) query.status = status;
    if (doctorId) query.doctorId = doctorId;
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.appointmentDate = { $gte: startDate, $lt: endDate };
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { [sortBy]: 1 },
      populate: [
        { path: 'userId', select: 'name email phone age gender' },
        { path: 'doctorId', select: 'name specialization' },
        { path: 'departmentId', select: 'name' }
      ]
    };

    const appointments = await Appointment.paginate(query, options);

    res.json({
      success: true,
      data: appointments
    });

  } catch (error) {
    console.error('Get hospital appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve appointments',
      error: error.message
    });
  }
};

/**
 * Update appointment status
 */
const updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status, notes, rescheduleDate, rescheduleTime } = req.body;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check authorization
    const isHospital = req.hospital && req.hospital.id === appointment.hospitalId.toString();
    const isUser = req.user && req.user.id === appointment.userId.toString();

    if (!isHospital && !isUser) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this appointment'
      });
    }

    // Update appointment
    const updateData = { status };
    if (notes) updateData.notes = notes;
    
    if (status === 'rescheduled' && rescheduleDate && rescheduleTime) {
      updateData.appointmentDate = new Date(rescheduleDate);
      updateData.appointmentTime = rescheduleTime;
      updateData.rescheduleHistory = appointment.rescheduleHistory || [];
      updateData.rescheduleHistory.push({
        previousDate: appointment.appointmentDate,
        previousTime: appointment.appointmentTime,
        newDate: new Date(rescheduleDate),
        newTime: rescheduleTime,
        rescheduledBy: req.user ? 'user' : 'hospital',
        rescheduledAt: new Date()
      });
    }

    const updatedAppointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      updateData,
      { new: true }
    ).populate([
      { path: 'hospitalId', select: 'name address contact' },
      { path: 'doctorId', select: 'name specialization' },
      { path: 'userId', select: 'name email phone' }
    ]);

    // Send notification emails
    await emailService.sendAppointmentStatusUpdate(updatedAppointment);

    res.json({
      success: true,
      message: 'Appointment updated successfully',
      data: updatedAppointment
    });

  } catch (error) {
    console.error('Update appointment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update appointment',
      error: error.message
    });
  }
};

/**
 * Cancel appointment
 */
const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { reason } = req.body;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check authorization
    const isHospital = req.hospital && req.hospital.id === appointment.hospitalId.toString();
    const isUser = req.user && req.user.id === appointment.userId.toString();

    if (!isHospital && !isUser) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this appointment'
      });
    }

    // Check if appointment can be cancelled
    const appointmentDateTime = new Date(`${appointment.appointmentDate}T${appointment.appointmentTime}`);
    const now = new Date();
    const timeDiff = appointmentDateTime - now;
    const hoursDiff = timeDiff / (1000 * 60 * 60);

    if (hoursDiff < 2) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel appointment less than 2 hours before scheduled time'
      });
    }

    // Update appointment status
    const updatedAppointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      {
        status: 'cancelled',
        cancellationReason: reason || '',
        cancelledBy: req.user ? 'user' : 'hospital',
        cancelledAt: new Date()
      },
      { new: true }
    ).populate([
      { path: 'hospitalId', select: 'name address contact' },
      { path: 'doctorId', select: 'name specialization' },
      { path: 'userId', select: 'name email phone' }
    ]);

    // Send cancellation notifications
    await emailService.sendAppointmentCancellation(updatedAppointment);

    res.json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: updatedAppointment
    });

  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel appointment',
      error: error.message
    });
  }
};

/**
 * Get available time slots
 */
const getAvailableSlots = async (req, res) => {
  try {
    const { hospitalId, doctorId, date } = req.query;

    if (!hospitalId || !doctorId || !date) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID, Doctor ID, and date are required'
      });
    }

    const availableSlots = await appointmentService.getAvailableTimeSlots(
      hospitalId,
      doctorId,
      date
    );

    res.json({
      success: true,
      data: {
        date,
        slots: availableSlots
      }
    });

  } catch (error) {
    console.error('Get available slots error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get available slots',
      error: error.message
    });
  }
};

/**
 * Find nearby hospitals
 */
const findNearbyHospitals = async (req, res) => {
  try {
    const { latitude, longitude, radius = 50, specialization, urgency } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const query = {
      isActive: true,
      'location.coordinates': {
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
      query['departments.specializations'] = { $in: [specialization] };
    }

    if (urgency === 'emergency') {
      query.hasEmergencyServices = true;
    }

    const hospitals = await Hospital.find(query)
      .populate('doctors', 'name specialization experience rating')
      .populate('departments', 'name specializations')
      .select('name address contact location rating services facilities')
      .limit(20);

    // Calculate distances and add available slots
    const hospitalsWithDetails = await Promise.all(
      hospitals.map(async (hospital) => {
        const distance = calculateDistance(
          latitude,
          longitude,
          hospital.location.coordinates[1],
          hospital.location.coordinates[0]
        );

        // Get today's available slots for emergency cases
        let availableSlots = [];
        if (urgency === 'emergency') {
          availableSlots = await appointmentService.getEmergencySlots(hospital._id);
        }

        return {
          ...hospital.toObject(),
          distance: Math.round(distance * 100) / 100,
          availableSlots
        };
      })
    );

    // Sort by distance
    hospitalsWithDetails.sort((a, b) => a.distance - b.distance);

    res.json({
      success: true,
      data: hospitalsWithDetails
    });

  } catch (error) {
    console.error('Find nearby hospitals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to find nearby hospitals',
      error: error.message
    });
  }
};

/**
 * Get appointment details
 */
const getAppointmentDetails = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await Appointment.findById(appointmentId)
      .populate('hospitalId', 'name address contact rating facilities')
      .populate('doctorId', 'name specialization experience rating')
      .populate('departmentId', 'name')
      .populate('userId', 'name email phone age gender');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check authorization
    const isHospital = req.hospital && req.hospital.id === appointment.hospitalId._id.toString();
    const isUser = req.user && req.user.id === appointment.userId._id.toString();

    if (!isHospital && !isUser) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this appointment'
      });
    }

    res.json({
      success: true,
      data: appointment
    });

  } catch (error) {
    console.error('Get appointment details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get appointment details',
      error: error.message
    });
  }
};

/**
 * Get appointment statistics
 */
const getAppointmentStatistics = async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    let dateFilter = {};

    const now = new Date();
    switch (period) {
      case '7d':
        dateFilter = { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) };
        break;
      case '30d':
        dateFilter = { $gte: new Date(now - 30 * 24 * 60 * 60 * 1000) };
        break;
      case '90d':
        dateFilter = { $gte: new Date(now - 90 * 24 * 60 * 60 * 1000) };
        break;
    }

    const baseQuery = req.hospital 
      ? { hospitalId: req.hospital.id, bookingDate: dateFilter }
      : req.user 
      ? { userId: req.user.id, bookingDate: dateFilter }
      : { bookingDate: dateFilter };

    const stats = await Appointment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          scheduled: { $sum: { $cond: [{ $eq: ['$status', 'scheduled'] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          rescheduled: { $sum: { $cond: [{ $eq: ['$status', 'rescheduled'] }, 1, 0] } },
          avgUrgencyLevel: { $avg: { $cond: [
            { $eq: ['$urgencyLevel', 'high'] }, 3,
            { $cond: [{ $eq: ['$urgencyLevel', 'medium'] }, 2, 1] }
          ]}
        }
      }
    }]);

    res.json({
      success: true,
      data: stats[0] || {
        total: 0,
        scheduled: 0,
        completed: 0,
        cancelled: 0,
        rescheduled: 0,
        avgUrgencyLevel: 0
      }
    });

  } catch (error) {
    console.error('Get appointment statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get appointment statistics',
      error: error.message
    });
  }
};

module.exports = {
  bookAppointment,
  getUserAppointments,
  getHospitalAppointments,
  updateAppointmentStatus,
  cancelAppointment,
  getAvailableSlots,
  findNearbyHospitals,
  getAppointmentDetails,
  getAppointmentStatistics
};
