// services/appointmentService.js
const Appointment = require('../models/Appointment');
const Hospital = require('../models/Hospital');
const User = require('../models/User');
const HealthRecord = require('../models/HealthRecord');
const emailService = require('./emailService');
const geminiAIService = require('./geminiAIService');
const { io } = require('../server');
const { calculateDistance } = require('../utils/helpers');

class AppointmentService {
  
  // Book appointment with AI recommendation
  async bookAppointment(appointmentData, userId, aiRecommendationId = null) {
    try {
      const {
        hospitalId,
        doctorId,
        appointmentDate,
        appointmentTime,
        reason,
        symptoms,
        urgencyLevel,
        consultationType
      } = appointmentData;

      // Validate hospital and doctor
      const hospital = await Hospital.findById(hospitalId);
      if (!hospital) {
        throw new Error('Hospital not found');
      }

      const doctor = hospital.doctors.id(doctorId);
      if (!doctor) {
        throw new Error('Doctor not found');
      }

      // Check doctor availability
      const isAvailable = await this.checkDoctorAvailability(
        hospitalId,
        doctorId,
        appointmentDate,
        appointmentTime
      );

      if (!isAvailable) {
        throw new Error('Doctor is not available at the requested time');
      }

      // Generate unique confirmation number
      const confirmationNumber = this.generateConfirmationNumber();

      // Calculate fees
      const fees = {
        consultationFee: doctor.consultationFee || 500,
        platformFee: Math.round((doctor.consultationFee || 500) * 0.1), // 10% platform fee
        totalAmount: (doctor.consultationFee || 500) + Math.round((doctor.consultationFee || 500) * 0.1)
      };

      // Get user's latest health record for context
      const latestHealthRecord = await HealthRecord.findOne({ userId })
        .sort({ recordDate: -1 });

      // Create appointment
      const appointment = new Appointment({
        userId,
        hospitalId,
        doctorId: doctor._id,
        departmentId: doctor.departmentId,
        appointmentDate: new Date(appointmentDate),
        appointmentTime,
        consultationType: consultationType || 'in-person',
        symptoms: symptoms || [],
        urgencyLevel: urgencyLevel || 'normal',
        notes: reason || '',
        preferredLanguage: 'en',
        status: 'scheduled',
        bookingDate: new Date(),
        confirmationNumber,
        fees,
        aiRecommendationId,
        healthSnapshot: latestHealthRecord ? {
          bloodPressure: latestHealthRecord.vitals?.bloodPressure,
          heartRate: latestHealthRecord.vitals?.heartRate,
          weight: latestHealthRecord.vitals?.weight,
          temperature: latestHealthRecord.vitals?.temperature
        } : null
      });

      await appointment.save();

      // Populate appointment details for response
      await appointment.populate([
        { path: 'hospitalId', select: 'name address contact' },
        { path: 'userId', select: 'name email phone' }
      ]);

      // Send confirmation emails
      await this.sendAppointmentConfirmation(appointment);

      // Update hospital appointment statistics
      await Hospital.findByIdAndUpdate(hospitalId, {
        $inc: { 'statistics.totalAppointments': 1 }
      });

      // Send real-time notification
      if (io) {
        io.to(userId.toString()).emit('appointment-booked', {
          appointmentId: appointment._id,
          confirmationNumber: appointment.confirmationNumber,
          message: 'Your appointment has been booked successfully'
        });
      }

      return appointment;

    } catch (error) {
      console.error('Book appointment error:', error);
      throw error;
    }
  }

  // Check doctor availability
  async checkDoctorAvailability(hospitalId, doctorId, appointmentDate, appointmentTime) {
    try {
      const hospital = await Hospital.findById(hospitalId);
      const doctor = hospital.doctors.id(doctorId);

      if (!doctor || !doctor.isActive) return { available: false };

      // Check if the day is in doctor's available slots
      const appointmentDay = new Date(appointmentDate).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
      const doctorAvailability = doctor.availability?.[appointmentDay];

      if (!doctorAvailability?.isAvailable) {
        return { available: false, reason: 'Doctor not available on this day' };
      }

      // Check if time slot exists in doctor's schedule
      const hasTimeSlot = doctorAvailability.slots.some(slot => 
        slot.startTime <= appointmentTime && slot.endTime > appointmentTime
      );

      if (!hasTimeSlot) {
        return { available: false, reason: 'Time slot not available' };
      }

      // Check for existing appointments at the same time
      const existingAppointment = await Appointment.findOne({
        hospitalId,
        doctorId,
        appointmentDate: new Date(appointmentDate),
        appointmentTime,
        status: { $in: ['scheduled', 'confirmed'] }
      });

      if (existingAppointment) {
        return { available: false, reason: 'Time slot already booked' };
      }

      // Check if appointment is too soon (minimum 1 hour from now)
      const appointmentDateTime = new Date(`${appointmentDate}T${appointmentTime}`);
      const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

      if (appointmentDateTime < oneHourFromNow) {
        return { available: false, reason: 'Appointment must be at least 1 hour from now' };
      }

      return { available: true };

    } catch (error) {
      console.error('Error checking doctor availability:', error);
      return { available: false, reason: 'System error' };
    }
  }

  // Get available time slots for a doctor
  async getAvailableTimeSlots(hospitalId, doctorId, date) {
    try {
      const hospital = await Hospital.findById(hospitalId);
      const doctor = hospital.doctors.id(doctorId);

      if (!doctor || !doctor.isActive) {
        return [];
      }

      const requestedDay = new Date(date).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
      const doctorAvailability = doctor.availability?.[requestedDay];

      if (!doctorAvailability?.isAvailable) {
        return [];
      }

      // Get existing appointments for the day
      const existingAppointments = await Appointment.find({
        hospitalId,
        doctorId,
        appointmentDate: new Date(date),
        status: { $in: ['scheduled', 'confirmed'] }
      }).select('appointmentTime');

      const bookedTimes = existingAppointments.map(apt => apt.appointmentTime);

      // Generate available time slots
      const availableSlots = [];
      
      for (const slot of doctorAvailability.slots) {
        const startTime = new Date(`2000-01-01T${slot.startTime}`);
        const endTime = new Date(`2000-01-01T${slot.endTime}`);
        
        // Generate 30-minute intervals
        for (let time = new Date(startTime); time < endTime; time.setMinutes(time.getMinutes() + 30)) {
          const timeString = time.toTimeString().substring(0, 5);
          
          // Check if this time is not already booked
          if (!bookedTimes.includes(timeString)) {
            // Check if appointment time is not in the past
            const appointmentDateTime = new Date(`${date}T${timeString}`);
            const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
            
            if (appointmentDateTime > oneHourFromNow) {
              availableSlots.push({
                time: timeString,
                available: true,
                slotType: slot.slotType || 'regular'
              });
            }
          }
        }
      }

      return availableSlots;

    } catch (error) {
      console.error('Get available time slots error:', error);
      throw error;
    }
  }

  // Get emergency slots for urgent cases
  async getEmergencySlots(hospitalId) {
    try {
      const hospital = await Hospital.findById(hospitalId);
      
      if (!hospital.hasEmergencyServices) {
        return [];
      }

      // Find doctors available for emergency consultations
      const emergencySlots = [];
      const today = new Date().toISOString().split('T')[0];

      for (const doctor of hospital.doctors) {
        if (doctor.isActive && doctor.emergencyAvailability) {
          const availableSlots = await this.getAvailableTimeSlots(
            hospitalId, 
            doctor._id, 
            today
          );

          emergencySlots.push({
            doctorId: doctor._id,
            doctorName: doctor.name,
            specialization: doctor.specialization,
            availableSlots: availableSlots.slice(0, 5) // First 5 available slots
          });
        }
      }

      return emergencySlots;

    } catch (error) {
      console.error('Get emergency slots error:', error);
      return [];
    }
  }

  // Send appointment confirmation
  async sendAppointmentConfirmation(appointment) {
    try {
      await emailService.sendAppointmentConfirmation(appointment);
    } catch (error) {
      console.error('Error sending appointment confirmation:', error);
      // Don't throw error as appointment booking should succeed even if email fails
    }
  }

  // Cancel appointment
  async cancelAppointment(appointmentId, userId, reason, cancelledBy = 'user') {
    try {
      const appointment = await Appointment.findOne({
        _id: appointmentId,
        userId
      }).populate([
        { path: 'hospitalId', select: 'name address contact' },
        { path: 'userId', select: 'name email phone' }
      ]);

      if (!appointment) {
        throw new Error('Appointment not found');
      }

      // Check if appointment can be cancelled (24 hours before)
      const appointmentDateTime = new Date(`${appointment.appointmentDate.toISOString().split('T')[0]}T${appointment.appointmentTime}`);
      const now = new Date();
      const timeDiff = appointmentDateTime - now;
      const hoursDiff = timeDiff / (1000 * 60 * 60);

      if (hoursDiff < 24 && cancelledBy === 'user') {
        throw new Error('Appointment cannot be cancelled less than 24 hours before scheduled time');
      }

      appointment.status = 'cancelled';
      appointment.cancelledAt = new Date();
      appointment.cancellationReason = reason;
      appointment.cancelledBy = cancelledBy;

      await appointment.save();

      // Send cancellation notification
      await emailService.sendAppointmentCancellation(appointment);

      // Send real-time notification
      if (io) {
        io.to(userId.toString()).emit('appointment-cancelled', {
          appointmentId: appointment._id,
          message: 'Your appointment has been cancelled'
        });
      }

      return appointment;

    } catch (error) {
      console.error('Cancel appointment error:', error);
      throw error;
    }
  }

  // Reschedule appointment
  async rescheduleAppointment(appointmentId, userId, newDate, newTime, reason = '') {
    try {
      const appointment = await Appointment.findOne({
        _id: appointmentId,
        userId
      });

      if (!appointment) {
        throw new Error('Appointment not found');
      }

      // Check if appointment can be rescheduled (24 hours before)
      const appointmentDateTime = new Date(`${appointment.appointmentDate.toISOString().split('T')[0]}T${appointment.appointmentTime}`);
      const now = new Date();
      const timeDiff = appointmentDateTime - now;
      const hoursDiff = timeDiff / (1000 * 60 * 60);

      if (hoursDiff < 24) {
        throw new Error('Appointment cannot be rescheduled less than 24 hours before scheduled time');
      }

      // Check availability for new time
      const availability = await this.checkDoctorAvailability(
        appointment.hospitalId,
        appointment.doctorId,
        newDate,
        newTime
      );

      if (!availability.available) {
        throw new Error(availability.reason || 'Doctor is not available at the new requested time');
      }

      // Store old appointment details for history
      const oldAppointment = {
        date: appointment.appointmentDate,
        time: appointment.appointmentTime,
        rescheduledAt: new Date()
      };

      appointment.appointmentDate = new Date(newDate);
      appointment.appointmentTime = newTime;
      appointment.status = 'rescheduled';
      appointment.rescheduleHistory = appointment.rescheduleHistory || [];
      appointment.rescheduleHistory.push({
        ...oldAppointment,
        reason,
        rescheduledBy: 'user'
      });

      await appointment.save();

      // Populate for response
      await appointment.populate([
        { path: 'hospitalId', select: 'name address contact' },
        { path: 'userId', select: 'name email phone' }
      ]);

      // Send rescheduling notification
      await emailService.sendAppointmentStatusUpdate(appointment);

      // Send real-time notification
      if (io) {
        io.to(userId.toString()).emit('appointment-rescheduled', {
          appointmentId: appointment._id,
          newDate,
          newTime,
          message: 'Your appointment has been rescheduled'
        });
      }

      return appointment;

    } catch (error) {
      console.error('Reschedule appointment error:', error);
      throw error;
    }
  }

  // Get user appointments with filtering and pagination
  async getUserAppointments(userId, options = {}) {
    try {
      const {
        status,
        page = 1,
        limit = 10,
        sortBy = 'appointmentDate',
        sortOrder = 'desc',
        startDate,
        endDate
      } = options;

      const query = { userId };
      
      if (status) {
        query.status = status;
      }

      if (startDate || endDate) {
        query.appointmentDate = {};
        if (startDate) query.appointmentDate.$gte = new Date(startDate);
        if (endDate) query.appointmentDate.$lte = new Date(endDate);
      }

      const skip = (page - 1) * limit;
      const sortOptions = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

      const appointments = await Appointment.find(query)
        .populate('hospitalId', 'name address contact rating')
        .populate('doctorId', 'name specialization experience rating')
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit));

      const total = await Appointment.countDocuments(query);

      return {
        appointments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      };

    } catch (error) {
      console.error('Get user appointments error:', error);
      throw error;
    }
  }

  // Get hospital appointments
  async getHospitalAppointments(hospitalId, options = {}) {
    try {
      const {
        date,
        status,
        doctorId,
        page = 1,
        limit = 20,
        sortBy = 'appointmentTime'
      } = options;

      const query = { hospitalId };
      
      if (date) {
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(date);
        endDate.setHours(23, 59, 59, 999);
        
        query.appointmentDate = {
          $gte: startDate,
          $lte: endDate
        };
      }

      if (status) {
        query.status = status;
      }

      if (doctorId) {
        query.doctorId = doctorId;
      }

      const skip = (page - 1) * limit;
      const sortOptions = { [sortBy]: 1 };

      const appointments = await Appointment.find(query)
        .populate('userId', 'name email phone age gender')
        .populate('doctorId', 'name specialization')
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit));

      const total = await Appointment.countDocuments(query);

      return {
        appointments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      };

    } catch (error) {
      console.error('Get hospital appointments error:', error);
      throw error;
    }
  }

  // Send appointment reminders
  async sendAppointmentReminders() {
    try {
      // Send 24-hour reminders
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      const endOfTomorrow = new Date(tomorrow);
      endOfTomorrow.setHours(23, 59, 59, 999);

      const appointmentsFor24h = await Appointment.find({
        appointmentDate: {
          $gte: tomorrow,
          $lte: endOfTomorrow
        },
        status: { $in: ['scheduled', 'confirmed'] },
        reminder24hSent: { $ne: true }
      }).populate('userId hospitalId');

      for (let appointment of appointmentsFor24h) {
        await emailService.sendAppointmentReminder(appointment, '24h');
        appointment.reminder24hSent = true;
        await appointment.save();
      }

      // Send 2-hour reminders
      const twoHoursFromNow = new Date(Date.now() + 2 * 60 * 60 * 1000);
      const twoHoursWindow = new Date(Date.now() + 2.5 * 60 * 60 * 1000);

      const appointmentsFor2h = await Appointment.find({
        appointmentDate: {
          $gte: new Date().toISOString().split('T')[0]
        },
        status: { $in: ['scheduled', 'confirmed'] },
        reminder2hSent: { $ne: true }
      }).populate('userId hospitalId');

      for (let appointment of appointmentsFor2h) {
        const appointmentDateTime = new Date(`${appointment.appointmentDate.toISOString().split('T')[0]}T${appointment.appointmentTime}`);
        
        if (appointmentDateTime >= twoHoursFromNow && appointmentDateTime <= twoHoursWindow) {
          await emailService.sendAppointmentReminder(appointment, '2h');
          appointment.reminder2hSent = true;
          await appointment.save();
        }
      }

      console.log(`Sent ${appointmentsFor24h.length} 24-hour reminders and ${appointmentsFor2h.length} 2-hour reminders`);

    } catch (error) {
      console.error('Error sending appointment reminders:', error);
    }
  }

  // AI-powered appointment recommendations
  async getAIAppointmentRecommendations(userId, symptoms, urgencyLevel = 'normal') {
    try {
      // Get user data
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Get user's latest health records for context
      const healthRecords = await HealthRecord.find({ userId })
        .sort({ recordDate: -1 })
        .limit(5);

      // Get AI analysis of symptoms and recommended specializations
      const aiAnalysis = await geminiAIService.analyzeSymptoms({
        symptoms,
        urgencyLevel,
        patientProfile: {
          age: user.age,
          gender: user.gender,
          medicalHistory: user.medicalHistory || [],
          allergies: user.allergies || []
        },
        healthHistory: healthRecords
      });

      const relevantSpecializations = aiAnalysis.recommendedSpecializations || 
        this.getRelevantSpecializations(symptoms);

      // Find nearby hospitals with relevant specializations
      let nearbyHospitals = [];

      if (user.address?.coordinates) {
        nearbyHospitals = await Hospital.find({
          status: 'approved',
          isActive: true,
          'doctors.specialization': { $in: relevantSpecializations },
          'location.coordinates': {
            $near: {
              $geometry: {
                type: 'Point',
                coordinates: [user.address.coordinates.longitude, user.address.coordinates.latitude]
              },
              $maxDistance: urgencyLevel === 'high' ? 25000 : 50000 // 25km for urgent, 50km for normal
            }
          }
        }).populate('doctors').limit(10);
      } else {
        // Fallback: get top-rated hospitals with relevant specializations
        nearbyHospitals = await Hospital.find({
          status: 'approved',
          isActive: true,
          'doctors.specialization': { $in: relevantSpecializations }
        }).sort({ rating: -1 }).populate('doctors').limit(10);
      }

      // Rank hospitals and doctors based on multiple factors
      const recommendations = [];
      
      for (let hospital of nearbyHospitals) {
        const relevantDoctors = hospital.doctors.filter(doctor => 
          doctor.isActive && relevantSpecializations.includes(doctor.specialization)
        );

        for (let doctor of relevantDoctors) {
          try {
            // Get next available appointment
            const nextAvailable = await this.getNextAvailableAppointment(hospital._id, doctor._id, urgencyLevel);
            
            if (nextAvailable) {
              const distance = user.address?.coordinates ? 
                calculateDistance(
                  user.address.coordinates.latitude,
                  user.address.coordinates.longitude,
                  hospital.location.coordinates[1],
                  hospital.location.coordinates[0]
                ) : null;

              // Calculate recommendation score
              const score = this.calculateRecommendationScore({
                hospitalRating: hospital.rating || 3,
                doctorRating: doctor.rating || 3,
                doctorExperience: doctor.experience || 1,
                distance: distance,
                urgencyLevel,
                availabilityDays: nextAvailable.daysFromNow,
                consultationFee: doctor.consultationFee || 500
              });

              recommendations.push({
                hospital: {
                  id: hospital._id,
                  name: hospital.name,
                  address: hospital.address,
                  rating: hospital.rating,
                  distance: distance ? Math.round(distance * 100) / 100 : null
                },
                doctor: {
                  id: doctor._id,
                  name: doctor.name,
                  specialization: doctor.specialization,
                  experience: doctor.experience,
                  rating: doctor.rating,
                  consultationFee: doctor.consultationFee || 500
                },
                nextAvailableSlot: nextAvailable,
                aiRecommendation: {
                  matchScore: score,
                  reasons: this.getRecommendationReasons(aiAnalysis, doctor, hospital),
                  urgencyLevel: aiAnalysis.urgencyLevel || urgencyLevel
                }
              });
            }
          } catch (error) {
            console.error(`Error processing doctor ${doctor.name}:`, error);
            continue;
          }
        }
      }

      // Sort by recommendation score
      recommendations.sort((a, b) => b.aiRecommendation.matchScore - a.aiRecommendation.matchScore);

      return {
        recommendations: recommendations.slice(0, 10), // Top 10 recommendations
        aiAnalysis: {
          symptomAnalysis: aiAnalysis.insights,
          urgencyAssessment: aiAnalysis.urgencyLevel,
          recommendedSpecializations: relevantSpecializations,
          healthAlerts: aiAnalysis.alerts || []
        }
      };

    } catch (error) {
      console.error('AI appointment recommendations error:', error);
      throw error;
    }
  }

  // Get next available appointment for a doctor
  async getNextAvailableAppointment(hospitalId, doctorId, urgencyLevel = 'normal') {
    try {
      const maxDaysToCheck = urgencyLevel === 'high' ? 7 : 30;
      const today = new Date();

      for (let i = 0; i < maxDaysToCheck; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() + i);
        const dateString = checkDate.toISOString().split('T')[0];

        const availableSlots = await this.getAvailableTimeSlots(hospitalId, doctorId, dateString);
        
        if (availableSlots.length > 0) {
          return {
            date: dateString,
            time: availableSlots[0].time,
            daysFromNow: i,
            totalSlotsAvailable: availableSlots.length
          };
        }
      }

      return null; // No available slots found
    } catch (error) {
      console.error('Get next available appointment error:', error);
      return null;
    }
  }

  // Get relevant specializations based on symptoms
  getRelevantSpecializations(symptoms) {
    const symptomSpecializationMap = {
      'chest pain': ['Cardiology', 'Emergency Medicine'],
      'heart palpitations': ['Cardiology'],
      'shortness of breath': ['Cardiology', 'Pulmonology'],
      'cough': ['Pulmonology', 'Internal Medicine'],
      'fever': ['Internal Medicine', 'Infectious Disease'],
      'headache': ['Neurology', 'Internal Medicine'],
      'stomach pain': ['Gastroenterology', 'Internal Medicine'],
      'joint pain': ['Rheumatology', 'Orthopedics'],
      'skin rash': ['Dermatology'],
      'depression': ['Psychiatry', 'Psychology'],
      'anxiety': ['Psychiatry', 'Psychology'],
      'diabetes symptoms': ['Endocrinology', 'Internal Medicine'],
      'blood pressure': ['Cardiology', 'Internal Medicine'],
      'pregnancy related': ['Obstetrics and Gynecology'],
      'eye problems': ['Ophthalmology'],
      'ear problems': ['ENT (Otorhinolaryngology)']
    };

    const specializations = new Set();
    
    for (const symptom of symptoms) {
      const symptomLower = symptom.toLowerCase();
      
      for (const [key, specs] of Object.entries(symptomSpecializationMap)) {
        if (symptomLower.includes(key)) {
          specs.forEach(spec => specializations.add(spec));
        }
      }
    }

    // Default to Internal Medicine if no specific specialization found
    if (specializations.size === 0) {
      specializations.add('Internal Medicine');
    }

    return Array.from(specializations);
  }

  // Calculate recommendation score for ranking
  calculateRecommendationScore({
    hospitalRating,
    doctorRating,
    doctorExperience,
    distance,
    urgencyLevel,
    availabilityDays,
    consultationFee
  }) {
    let score = 0;

    // Hospital rating (0-25 points)
    score += (hospitalRating / 5) * 25;

    // Doctor rating (0-25 points)
    score += (doctorRating / 5) * 25;

    // Doctor experience (0-20 points, capped at 20 years)
    score += Math.min(doctorExperience / 20, 1) * 20;

    // Distance factor (0-15 points, better for closer hospitals)
    if (distance !== null) {
      score += Math.max(0, 15 - (distance / 10)); // Decreases as distance increases
    } else {
      score += 7.5; // Neutral score if no distance data
    }

    // Availability factor (0-10 points, better for sooner availability)
    score += Math.max(0, 10 - availabilityDays);

    // Urgency adjustment
    if (urgencyLevel === 'high') {
      score += (10 - availabilityDays) * 2; // Double weight for availability in urgent cases
    }

    // Consultation fee factor (0-5 points, slightly favor lower fees)
    const feeScore = Math.max(0, 5 - (consultationFee / 200));
    score += feeScore;

    return Math.round(score * 100) / 100; // Round to 2 decimal places
  }

  // Get recommendation reasons for AI suggestions
  getRecommendationReasons(aiAnalysis, doctor, hospital) {
    const reasons = [];

    if (doctor.specialization && aiAnalysis.recommendedSpecializations?.includes(doctor.specialization)) {
      reasons.push(`Specializes in ${doctor.specialization}, highly relevant for your symptoms`);
    }

    if (doctor.rating >= 4.5) {
      reasons.push('Highly rated doctor with excellent patient reviews');
    }

    if (doctor.experience >= 10) {
      reasons.push(`${doctor.experience} years of medical experience`);
    }

    if (hospital.rating >= 4.0) {
      reasons.push('Top-rated healthcare facility in your area');
    }

    if (aiAnalysis.urgencyLevel === 'high') {
      reasons.push('Available for urgent consultation based on your symptoms');
    }

    return reasons;
  }

  // Generate unique confirmation number
  generateConfirmationNumber() {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `HA${timestamp.slice(-6)}${random}`;
  }

  // Get appointment statistics
  async getAppointmentStatistics(filters = {}) {
    try {
      const { hospitalId, userId, period = '30d' } = filters;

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

      let matchQuery = { bookingDate: dateFilter };
      
      if (hospitalId) matchQuery.hospitalId = hospitalId;
      if (userId) matchQuery.userId = userId;

      const stats = await Appointment.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            scheduled: { $sum: { $cond: [{ $eq: ['$status', 'scheduled'] }, 1, 0] } },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
            rescheduled: { $sum: { $cond: [{ $eq: ['$status', 'rescheduled'] }, 1, 0] } },
            avgFee: { $avg: '$fees.totalAmount' }
          }
        }
      ]);

      return stats[0] || {
        total: 0,
        scheduled: 0,
        completed: 0,
        cancelled: 0,
        rescheduled: 0,
        avgFee: 0
      };

    } catch (error) {
      console.error('Get appointment statistics error:', error);
      throw error;
    }
  }

  // Batch update appointment statuses (for scheduled tasks)
  async updateAppointmentStatuses() {
    try {
      const now = new Date();
      
      // Mark past appointments as completed if they haven't been updated
      const pastAppointments = await Appointment.find({
        status: 'scheduled',
        appointmentDate: { $lt: now }
      });

      let completedCount = 0;
      
      for (const appointment of pastAppointments) {
        const appointmentDateTime = new Date(`${appointment.appointmentDate.toISOString().split('T')[0]}T${appointment.appointmentTime}`);
        
        // If appointment was more than 2 hours ago, mark as completed
        if (now - appointmentDateTime > 2 * 60 * 60 * 1000) {
          appointment.status = 'completed';
          appointment.completedAt = appointmentDateTime;
          await appointment.save();
          completedCount++;
        }
      }

      console.log(`Updated ${completedCount} appointments to completed status`);
      return completedCount;

    } catch (error) {
      console.error('Update appointment statuses error:', error);
      throw error;
    }
  }
}

module.exports = new AppointmentService();
