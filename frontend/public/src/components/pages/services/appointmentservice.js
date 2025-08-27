import { appointmentsAPI, hospitalAPI, geminiAPI } from './api';
import { apiUtils } from './api';

// Appointment status constants
const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
  RESCHEDULED: 'rescheduled'
};

// Appointment types
const APPOINTMENT_TYPES = {
  CONSULTATION: 'consultation',
  FOLLOW_UP: 'follow_up',
  EMERGENCY: 'emergency',
  ROUTINE_CHECKUP: 'routine_checkup',
  SPECIALIST: 'specialist',
  DIAGNOSTIC: 'diagnostic',
  VACCINATION: 'vaccination',
  SURGERY: 'surgery',
  THERAPY: 'therapy',
  TELEMEDICINE: 'telemedicine'
};

// Priority levels
const PRIORITY_LEVELS = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent',
  EMERGENCY: 'emergency'
};

// Reminder types
const REMINDER_TYPES = {
  EMAIL: 'email',
  SMS: 'sms',
  PUSH: 'push',
  CALL: 'call'
};

// Time slots configuration
const TIME_SLOTS = {
  DURATION: 30, // minutes
  BUFFER: 15, // minutes between appointments
  WORKING_HOURS: {
    start: '08:00',
    end: '18:00'
  },
  LUNCH_BREAK: {
    start: '12:00',
    end: '13:00'
  }
};

class AppointmentService {
  constructor() {
    this.cache = new Map();
    this.listeners = [];
  }

  // ============================================================================
  // APPOINTMENT BOOKING & MANAGEMENT
  // ============================================================================

  /**
   * Book a new appointment
   */
  async bookAppointment(appointmentData) {
    try {
      const {
        patientId,
        hospitalId,
        doctorId,
        appointmentType = APPOINTMENT_TYPES.CONSULTATION,
        scheduledDate,
        scheduledTime,
        duration = TIME_SLOTS.DURATION,
        priority = PRIORITY_LEVELS.NORMAL,
        symptoms = [],
        notes = '',
        insurance = null,
        preferredLanguage = 'en',
        reminderSettings = {
          types: [REMINDER_TYPES.EMAIL, REMINDER_TYPES.SMS],
          intervals: ['24h', '2h'] // 24 hours and 2 hours before
        }
      } = appointmentData;

      // Validate required fields
      if (!patientId || !hospitalId || !doctorId || !scheduledDate || !scheduledTime) {
        throw new Error('Missing required appointment information');
      }

      // Check slot availability
      const isAvailable = await this.checkSlotAvailability(
        hospitalId, 
        doctorId, 
        scheduledDate, 
        scheduledTime, 
        duration
      );

      if (!isAvailable) {
        throw new Error('Selected time slot is not available');
      }

      // Get doctor and hospital information
      const [doctorInfo, hospitalInfo] = await Promise.all([
        hospitalAPI.getDoctors(hospitalId, { doctorId }),
        hospitalAPI.getHospitalById(hospitalId)
      ]);

      // Create appointment with AI-generated recommendations
      const appointmentRequest = {
        patientId,
        hospitalId,
        doctorId,
        appointmentType,
        scheduledDate,
        scheduledTime,
        duration,
        priority,
        symptoms,
        notes,
        insurance,
        preferredLanguage,
        reminderSettings,
        status: APPOINTMENT_STATUS.PENDING,
        createdAt: new Date().toISOString(),
        doctorInfo: doctorInfo.doctors?.[0] || doctorInfo,
        hospitalInfo,
        estimatedWaitTime: await this.calculateEstimatedWaitTime(hospitalId, doctorId, scheduledDate)
      };

      // Generate AI recommendations for preparation
      if (symptoms.length > 0) {
        try {
          const aiRecommendations = await geminiAPI.getTreatmentRecommendations({
            symptoms,
            appointmentType,
            doctorSpecialty: doctorInfo.specialty
          });
          appointmentRequest.aiPreparationTips = aiRecommendations.preparationTips;
        } catch (aiError) {
          console.warn('Failed to generate AI recommendations:', aiError);
        }
      }

      const bookedAppointment = await appointmentsAPI.bookAppointment(appointmentRequest);

      // Schedule reminders
      await this.scheduleReminders(bookedAppointment);

      // Clear relevant cache
      this.clearCache(['appointments', 'available_slots']);

      // Notify listeners
      this.notifyListeners('appointment_booked', bookedAppointment);

      return bookedAppointment;

    } catch (error) {
      throw new Error(`Failed to book appointment: ${error.message}`);
    }
  }

  /**
   * Get user appointments
   */
  async getAppointments(filters = {}) {
    try {
      const {
        status,
        startDate,
        endDate,
        hospitalId,
        doctorId,
        appointmentType,
        includeHistory = false,
        sortBy = 'scheduledDateTime',
        sortOrder = 'asc',
        limit = 50,
        offset = 0
      } = filters;

      const cacheKey = `appointments_${JSON.stringify(filters)}`;
      
      // Check cache first
      if (this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey);
        if (Date.now() - cached.timestamp < 5 * 60 * 1000) { // 5 minutes cache
          return cached.data;
        }
      }

      const params = {
        ...(status && { status }),
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        ...(hospitalId && { hospitalId }),
        ...(doctorId && { doctorId }),
        ...(appointmentType && { appointmentType }),
        includeHistory,
        sortBy,
        sortOrder,
        limit,
        offset
      };

      const appointments = await appointmentsAPI.getAppointments(params);

      // Enrich appointments with additional data
      const enrichedAppointments = await Promise.all(
        appointments.map(async (appointment) => {
          try {
            // Calculate time until appointment
            const timeUntil = this.calculateTimeUntilAppointment(appointment.scheduledDateTime);
            
            // Get real-time status updates
            const currentStatus = await this.getAppointmentRealTimeStatus(appointment.id);
            
            return {
              ...appointment,
              timeUntil,
              currentStatus,
              canCancel: this.canCancelAppointment(appointment),
              canReschedule: this.canRescheduleAppointment(appointment)
            };
          } catch (enrichmentError) {
            console.warn(`Failed to enrich appointment ${appointment.id}:`, enrichmentError);
            return appointment;
          }
        })
      );

      // Cache the result
      this.cache.set(cacheKey, {
        data: enrichedAppointments,
        timestamp: Date.now()
      });

      return enrichedAppointments;

    } catch (error) {
      throw new Error(`Failed to fetch appointments: ${error.message}`);
    }
  }

  /**
   * Update appointment
   */
  async updateAppointment(appointmentId, updateData) {
    try {
      const {
        scheduledDate,
        scheduledTime,
        notes,
        symptoms,
        priority,
        reminderSettings
      } = updateData;

      // If rescheduling, check availability
      if (scheduledDate || scheduledTime) {
        const appointment = await this.getAppointmentById(appointmentId);
        
        const newDate = scheduledDate || appointment.scheduledDate;
        const newTime = scheduledTime || appointment.scheduledTime;
        
        const isAvailable = await this.checkSlotAvailability(
          appointment.hospitalId,
          appointment.doctorId,
          newDate,
          newTime,
          appointment.duration
        );

        if (!isAvailable) {
          throw new Error('New time slot is not available');
        }

        // Update status if rescheduling
        updateData.status = APPOINTMENT_STATUS.RESCHEDULED;
        updateData.rescheduledAt = new Date().toISOString();
      }

      const updatedAppointment = await appointmentsAPI.updateAppointment(appointmentId, updateData);

      // Update reminders if settings changed
      if (reminderSettings) {
        await this.updateAppointmentReminders(appointmentId, reminderSettings);
      }

      // Clear cache
      this.clearCache(['appointments', 'available_slots']);

      // Notify listeners
      this.notifyListeners('appointment_updated', updatedAppointment);

      return updatedAppointment;

    } catch (error) {
      throw new Error(`Failed to update appointment: ${error.message}`);
    }
  }

  /**
   * Cancel appointment
   */
  async cancelAppointment(appointmentId, cancellationReason = '', refundRequested = false) {
    try {
      const appointment = await this.getAppointmentById(appointmentId);

      // Check if cancellation is allowed
      if (!this.canCancelAppointment(appointment)) {
        throw new Error('Appointment cannot be cancelled at this time');
      }

      const cancellationData = {
        status: APPOINTMENT_STATUS.CANCELLED,
        cancellationReason,
        cancelledAt: new Date().toISOString(),
        refundRequested,
        cancellationFee: this.calculateCancellationFee(appointment)
      };

      const cancelledAppointment = await appointmentsAPI.cancelAppointment(appointmentId, cancellationData);

      // Cancel reminders
      await this.cancelAppointmentReminders(appointmentId);

      // Process refund if applicable
      if (refundRequested && this.isRefundEligible(appointment)) {
        await this.processRefund(appointment, cancellationData.cancellationFee);
      }

      // Clear cache
      this.clearCache(['appointments', 'available_slots']);

      // Notify listeners
      this.notifyListeners('appointment_cancelled', cancelledAppointment);

      return cancelledAppointment;

    } catch (error) {
      throw new Error(`Failed to cancel appointment: ${error.message}`);
    }
  }

  // ============================================================================
  // SLOT AVAILABILITY
  // ============================================================================

  /**
   * Get available appointment slots
   */
  async getAvailableSlots(hospitalId, doctorId, date, filters = {}) {
    try {
      const {
        appointmentType = APPOINTMENT_TYPES.CONSULTATION,
        duration = TIME_SLOTS.DURATION,
        preferredTimes = [], // ['morning', 'afternoon', 'evening']
        excludeSlots = [] // slots to exclude
      } = filters;

      const cacheKey = `available_slots_${hospitalId}_${doctorId}_${date}_${JSON.stringify(filters)}`;
      
      // Check cache
      if (this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey);
        if (Date.now() - cached.timestamp < 2 * 60 * 1000) { // 2 minutes cache
          return cached.data;
        }
      }

      // Get base available slots from API
      const baseSlots = await appointmentsAPI.getAvailableSlots(hospitalId, doctorId, date);

      // Get doctor's schedule and preferences
      const doctorSchedule = await this.getDoctorSchedule(hospitalId, doctorId, date);

      // Generate time slots based on working hours and existing appointments
      const timeSlots = this.generateTimeSlots(doctorSchedule, duration);

      // Filter out unavailable slots
      const availableSlots = timeSlots.filter(slot => {
        // Check if slot is in base available slots
        const isBaseAvailable = baseSlots.some(baseSlot => 
          baseSlot.time === slot.time && baseSlot.available
        );

        // Check if slot is excluded
        const isExcluded = excludeSlots.includes(slot.time);

        // Check preferred times
        const matchesPreference = preferredTimes.length === 0 || 
          preferredTimes.some(pref => this.isTimeInPeriod(slot.time, pref));

        return isBaseAvailable && !isExcluded && matchesPreference;
      });

      // Enrich slots with additional information
      const enrichedSlots = availableSlots.map(slot => ({
        ...slot,
        estimatedWaitTime: this.calculateSlotWaitTime(slot, doctorSchedule),
        popularity: this.getSlotPopularity(slot.time),
        recommendationScore: this.calculateSlotRecommendationScore(slot, doctorSchedule)
      }));

      // Sort by recommendation score
      enrichedSlots.sort((a, b) => b.recommendationScore - a.recommendationScore);

      // Cache result
      this.cache.set(cacheKey, {
        data: enrichedSlots,
        timestamp: Date.now()
      });

      return enrichedSlots;

    } catch (error) {
      throw new Error(`Failed to get available slots: ${error.message}`);
    }
  }

  /**
   * Check if specific slot is available
   */
  async checkSlotAvailability(hospitalId, doctorId, date, time, duration = TIME_SLOTS.DURATION) {
    try {
      const availableSlots = await this.getAvailableSlots(hospitalId, doctorId, date);
      
      return availableSlots.some(slot => 
        slot.time === time && 
        slot.duration >= duration && 
        slot.available
      );
    } catch (error) {
      console.warn('Failed to check slot availability:', error);
      return false;
    }
  }

  /**
   * Reserve a time slot temporarily
   */
  async reserveSlot(hospitalId, doctorId, date, time, duration = TIME_SLOTS.DURATION) {
    try {
      const reservationData = {
        hospitalId,
        doctorId,
        date,
        time,
        duration,
        reservedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes
      };

      const response = await appointmentsAPI.reserveSlot(reservationData);
      
      // Clear cache to reflect reservation
      this.clearCache(['available_slots']);
      
      return response;
    } catch (error) {
      throw new Error(`Failed to reserve slot: ${error.message}`);
    }
  }

  // ============================================================================
  // APPOINTMENT SEARCH & FILTERING
  // ============================================================================

  /**
   * Search appointments with advanced filters
   */
  async searchAppointments(searchCriteria) {
    try {
      const {
        query = '',
        filters = {},
        sortOptions = { field: 'scheduledDateTime', order: 'asc' },
        pagination = { page: 1, limit: 20 }
      } = searchCriteria;

      const searchParams = {
        q: query,
        ...filters,
        sortBy: sortOptions.field,
        sortOrder: sortOptions.order,
        offset: (pagination.page - 1) * pagination.limit,
        limit: pagination.limit
      };

      const results = await appointmentsAPI.searchAppointments(searchParams);

      return {
        appointments: results.appointments || [],
        totalCount: results.totalCount || 0,
        totalPages: Math.ceil((results.totalCount || 0) / pagination.limit),
        currentPage: pagination.page,
        hasMore: results.hasMore || false
      };

    } catch (error) {
      throw new Error(`Failed to search appointments: ${error.message}`);
    }
  }

  /**
   * Get appointments by status
   */
  async getAppointmentsByStatus(status, additionalFilters = {}) {
    try {
      return await this.getAppointments({
        status,
        ...additionalFilters
      });
    } catch (error) {
      throw new Error(`Failed to get appointments by status: ${error.message}`);
    }
  }

  /**
   * Get upcoming appointments
   */
  async getUpcomingAppointments(daysAhead = 30) {
    try {
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + daysAhead);

      return await this.getAppointments({
        startDate: new Date().toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        status: [APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING],
        sortBy: 'scheduledDateTime',
        sortOrder: 'asc'
      });
    } catch (error) {
      throw new Error(`Failed to get upcoming appointments: ${error.message}`);
    }
  }

  // ============================================================================
  // APPOINTMENT REMINDERS
  // ============================================================================

  /**
   * Schedule appointment reminders
   */
  async scheduleReminders(appointment) {
    try {
      const { reminderSettings, scheduledDateTime, id } = appointment;
      
      if (!reminderSettings || !reminderSettings.intervals) {
        return;
      }

      const reminders = [];

      for (const interval of reminderSettings.intervals) {
        const reminderTime = this.calculateReminderTime(scheduledDateTime, interval);
        
        if (reminderTime > new Date()) {
          for (const type of reminderSettings.types) {
            reminders.push({
              appointmentId: id,
              type,
              scheduledTime: reminderTime.toISOString(),
              interval,
              status: 'pending'
            });
          }
        }
      }

      if (reminders.length > 0) {
        await appointmentsAPI.scheduleReminders(id, reminders);
      }

    } catch (error) {
      console.warn('Failed to schedule reminders:', error);
    }
  }

  /**
   * Update appointment reminders
   */
  async updateAppointmentReminders(appointmentId, reminderSettings) {
    try {
      // Cancel existing reminders
      await this.cancelAppointmentReminders(appointmentId);
      
      // Schedule new reminders
      const appointment = await this.getAppointmentById(appointmentId);
      await this.scheduleReminders({ ...appointment, reminderSettings });
      
    } catch (error) {
      console.warn('Failed to update appointment reminders:', error);
    }
  }

  /**
   * Cancel appointment reminders
   */
  async cancelAppointmentReminders(appointmentId) {
    try {
      await appointmentsAPI.cancelReminders(appointmentId);
    } catch (error) {
      console.warn('Failed to cancel appointment reminders:', error);
    }
  }

  // ============================================================================
  // APPOINTMENT ANALYTICS & INSIGHTS
  // ============================================================================

  /**
   * Get appointment analytics
   */
  async getAppointmentAnalytics(timeframe = '30d') {
    try {
      const analytics = await appointmentsAPI.getAnalytics({ timeframe });
      
      return {
        totalAppointments: analytics.totalAppointments || 0,
        completedAppointments: analytics.completedAppointments || 0,
        cancelledAppointments: analytics.cancelledAppointments || 0,
        noShowAppointments: analytics.noShowAppointments || 0,
        averageWaitTime: analytics.averageWaitTime || 0,
        completionRate: analytics.completionRate || 0,
        cancellationRate: analytics.cancellationRate || 0,
        popularTimeSlots: analytics.popularTimeSlots || [],
        appointmentsByType: analytics.appointmentsByType || {},
        trends: analytics.trends || []
      };
    } catch (error) {
      throw new Error(`Failed to get appointment analytics: ${error.message}`);
    }
  }

  /**
   * Get appointment history insights
   */
  async getAppointmentInsights(patientId) {
    try {
      const insights = await appointmentsAPI.getInsights(patientId);
      
      return {
        frequentSymptoms: insights.frequentSymptoms || [],
        preferredDoctors: insights.preferredDoctors || [],
        commonAppointmentTypes: insights.commonAppointmentTypes || [],
        healthTrends: insights.healthTrends || [],
        recommendations: insights.recommendations || []
      };
    } catch (error) {
      throw new Error(`Failed to get appointment insights: ${error.message}`);
    }
  }

  // ============================================================================
  // TELEMEDICINE INTEGRATION
  // ============================================================================

  /**
   * Create telemedicine appointment
   */
  async createTelemedicineAppointment(appointmentData) {
    try {
      const telemedicineData = {
        ...appointmentData,
        appointmentType: APPOINTMENT_TYPES.TELEMEDICINE,
        platform: 'video_call',
        requiresCamera: true,
        requiresMicrophone: true,
        technicalRequirements: {
          minimumBandwidth: '1 Mbps',
          supportedBrowsers: ['Chrome', 'Firefox', 'Safari', 'Edge'],
          mobileApp: true
        }
      };

      const appointment = await this.bookAppointment(telemedicineData);
      
      // Generate video call link
      const videoCallData = await appointmentsAPI.generateVideoCall(appointment.id);
      
      return {
        ...appointment,
        videoCall: videoCallData
      };

    } catch (error) {
      throw new Error(`Failed to create telemedicine appointment: ${error.message}`);
    }
  }

  /**
   * Join telemedicine appointment
   */
  async joinTelemedicineAppointment(appointmentId) {
    try {
      const appointment = await this.getAppointmentById(appointmentId);
      
      if (appointment.appointmentType !== APPOINTMENT_TYPES.TELEMEDICINE) {
        throw new Error('This is not a telemedicine appointment');
      }

      // Update appointment status
      await this.updateAppointment(appointmentId, {
        status: APPOINTMENT_STATUS.IN_PROGRESS,
        joinedAt: new Date().toISOString()
      });

      return await appointmentsAPI.joinVideoCall(appointmentId);
      
    } catch (error) {
      throw new Error(`Failed to join telemedicine appointment: ${error.message}`);
    }
  }

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  /**
   * Get appointment by ID
   */
  async getAppointmentById(appointmentId) {
    try {
      return await appointmentsAPI.getAppointment(appointmentId);
    } catch (error) {
      throw new Error(`Failed to get appointment: ${error.message}`);
    }
  }

  /**
   * Calculate estimated wait time
   */
  async calculateEstimatedWaitTime(hospitalId, doctorId, date) {
    try {
      const analytics = await hospitalAPI.getDoctorAnalytics(hospitalId, doctorId);
      return analytics.averageWaitTime || 15; // Default 15 minutes
    } catch (error) {
      return 15; // Default fallback
    }
  }

  /**
   * Calculate time until appointment
   */
  calculateTimeUntilAppointment(scheduledDateTime) {
    const now = new Date();
    const scheduled = new Date(scheduledDateTime);
    const diff = scheduled.getTime() - now.getTime();

    if (diff < 0) {
      return { passed: true, text: 'Appointment time has passed' };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) {
      return { days, hours, text: `${days}d ${hours}h` };
    } else if (hours > 0) {
      return { hours, minutes, text: `${hours}h ${minutes}m` };
    } else {
      return { minutes, text: `${minutes}m` };
    }
  }

  /**
   * Check if appointment can be cancelled
   */
  canCancelAppointment(appointment) {
    const now = new Date();
    const scheduled = new Date(appointment.scheduledDateTime);
    const hoursUntil = (scheduled.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Can't cancel if appointment is in progress or completed
    if ([APPOINTMENT_STATUS.IN_PROGRESS, APPOINTMENT_STATUS.COMPLETED].includes(appointment.status)) {
      return false;
    }

    // Can cancel if more than 24 hours away
    return hoursUntil > 24;
  }

  /**
   * Check if appointment can be rescheduled
   */
  canRescheduleAppointment(appointment) {
    const now = new Date();
    const scheduled = new Date(appointment.scheduledDateTime);
    const hoursUntil = (scheduled.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Can't reschedule if appointment is in progress or completed
    if ([APPOINTMENT_STATUS.IN_PROGRESS, APPOINTMENT_STATUS.COMPLETED].includes(appointment.status)) {
      return false;
    }

    // Can reschedule if more than 12 hours away
    return hoursUntil > 12;
  }

  /**
   * Calculate cancellation fee
   */
  calculateCancellationFee(appointment) {
    const now = new Date();
    const scheduled = new Date(appointment.scheduledDateTime);
    const hoursUntil = (scheduled.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntil > 24) {
      return 0; // No fee if cancelled more than 24 hours in advance
    } else if (hoursUntil > 12) {
      return 25; // $25 fee if cancelled between 12-24 hours
    } else {
      return 50; // $50 fee if cancelled less than 12 hours
    }
  }

  /**
   * Check if refund is eligible
   */
  isRefundEligible(appointment) {
    const now = new Date();
    const scheduled = new Date(appointment.scheduledDateTime);
    const hoursUntil = (scheduled.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Refund eligible if cancelled more than 24 hours in advance
    return hoursUntil > 24;
  }

  /**
   * Generate time slots
   */
  generateTimeSlots(doctorSchedule, duration) {
    const slots = [];
    const { workingHours, breaks, existingAppointments } = doctorSchedule;

    // Implementation for generating time slots based on working hours
    // This would create slots considering breaks and existing appointments
    
    return slots; // Simplified for brevity
  }

  /**
   * Calculate slot recommendation score
   */
  calculateSlotRecommendationScore(slot, doctorSchedule) {
    let score = 0;

    // Add points for optimal times
    const hour = parseInt(slot.time.split(':')[0]);
    if (hour >= 9 && hour <= 11) score += 10; // Morning preferred
    if (hour >= 14 && hour <= 16) score += 8;  // Early afternoon

    // Subtract points for end of day
    if (hour >= 17) score -= 5;

    // Add points for shorter wait times
    score += Math.max(0, 10 - slot.estimatedWaitTime);

    return score;
  }

  /**
   * Calculate reminder time
   */
  calculateReminderTime(scheduledDateTime, interval) {
    const scheduled = new Date(scheduledDateTime);
    const intervalMap = {
      '24h': 24 * 60 * 60 * 1000,
      '12h': 12 * 60 * 60 * 1000,
      '2h': 2 * 60 * 60 * 1000,
      '1h': 1 * 60 * 60 * 1000,
      '30m': 30 * 60 * 1000,
      '15m': 15 * 60 * 1000
    };

    return new Date(scheduled.getTime() - (intervalMap[interval] || intervalMap['2h']));
  }

  /**
   * Get real-time appointment status
   */
  async getAppointmentRealTimeStatus(appointmentId) {
    try {
      const status = await appointmentsAPI.getRealTimeStatus(appointmentId);
      return status;
    } catch (error) {
      return null;
    }
  }

  /**
   * Get doctor schedule
   */
  async getDoctorSchedule(hospitalId, doctorId, date) {
    try {
      return await hospitalAPI.getDoctorSchedule(hospitalId, doctorId, date);
    } catch (error) {
      // Return default schedule
      return {
        workingHours: TIME_SLOTS.WORKING_HOURS,
        breaks: [TIME_SLOTS.LUNCH_BREAK],
        existingAppointments: []
      };
    }
  }

  /**
   * Check if time is in period
   */
  isTimeInPeriod(time, period) {
    const hour = parseInt(time.split(':')[0]);
    
    switch (period) {
      case 'morning':
        return hour >= 6 && hour < 12;
      case 'afternoon':
        return hour >= 12 && hour < 17;
      case 'evening':
        return hour >= 17 && hour < 22;
      default:
        return true;
    }
  }

  /**
   * Get slot popularity
   */
  getSlotPopularity(time) {
    // This would typically come from analytics
    // Return a score from 0-10
    const hour = parseInt(time.split(':')[0]);
    
    if (hour >= 9 && hour <= 11) return 8; // High popularity
    if (hour >= 14 && hour <= 16) return 7;
    if (hour >= 16 && hour <= 18) return 6;
    return 4; // Lower popularity
  }

  /**
   * Calculate slot wait time
   */
  calculateSlotWaitTime(slot, schedule) {
    // Calculate expected wait time based on schedule
    return slot.estimatedWaitTime || 15;
  }

  /**
   * Process refund
   */
  async processRefund(appointment, cancellationFee) {
    try {
      const refundData = {
        appointmentId: appointment.id,
        originalAmount: appointment.amount || 0,
        cancellationFee,
        refundAmount: (appointment.amount || 0) - cancellationFee,
        reason: 'appointment_cancellation'
      };

      return await appointmentsAPI.processRefund(refundData);
    } catch (error) {
      console.warn('Failed to process refund:', error);
    }
  }

  // ============================================================================
  // EVENT LISTENERS & CACHE MANAGEMENT
  // ============================================================================

  /**
   * Add event listener
   */
  addEventListener(listener) {
    this.listeners.push(listener);
  }

  /**
   * Remove event listener
   */
  removeEventListener(listener) {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Notify listeners
   */
  notifyListeners(event, data) {
    this.listeners.forEach(listener => {
      try {
        listener(event, data);
      } catch (error) {
        console.warn('Listener error:', error);
      }
    });
  }

  /**
   * Clear cache
   */
  clearCache(keys = null) {
    if (keys) {
      keys.forEach(key => {
        for (const cacheKey of this.cache.keys()) {
          if (cacheKey.includes(key)) {
            this.cache.delete(cacheKey);
          }
        }
      });
    } else {
      this.cache.clear();
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

// Create singleton instance
const appointmentService = new AppointmentService();

export default appointmentService;

// Export constants
export {
  APPOINTMENT_STATUS,
  APPOINTMENT_TYPES,
  PRIORITY_LEVELS,
  REMINDER_TYPES,
  TIME_SLOTS
};
