const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');
const handlebars = require('handlebars');
const { format } = require('date-fns');

class EmailService {
  constructor() {
    this.transporter = null;
    this.templates = new Map();
    this.initializeTransporter();
    this.loadEmailTemplates();
  }

  /**
   * Initialize Email Transporter
   */
  async initializeTransporter() {
    try {
      // Configure based on email provider
      const emailConfig = {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD || process.env.EMAIL_APP_PASSWORD
        },
        tls: {
          rejectUnauthorized: false
        }
      };

      // Alternative configurations for different providers
      if (process.env.EMAIL_PROVIDER === 'outlook') {
        emailConfig.host = 'smtp-mail.outlook.com';
        emailConfig.port = 587;
      } else if (process.env.EMAIL_PROVIDER === 'yahoo') {
        emailConfig.host = 'smtp.mail.yahoo.com';
        emailConfig.port = 587;
      }

      this.transporter = nodemailer.createTransporter(emailConfig);

      // Verify connection
      await this.transporter.verify();
      console.log('Email service initialized successfully');

    } catch (error) {
      console.error('Failed to initialize email service:', error);
      // Create a mock transporter for development
      if (process.env.NODE_ENV === 'development') {
        this.transporter = {
          sendMail: async (mailOptions) => {
            console.log('Mock Email Sent:', mailOptions.subject);
            console.log('To:', mailOptions.to);
            return { messageId: 'mock-' + Date.now() };
          }
        };
      }
    }
  }

  /**
   * Load Email Templates
   */
  async loadEmailTemplates() {
    try {
      const templatesPath = path.join(__dirname, '../templates/emails');
      
      // Create templates directory if it doesn't exist
      try {
        await fs.access(templatesPath);
      } catch {
        await fs.mkdir(templatesPath, { recursive: true });
        await this.createDefaultTemplates(templatesPath);
      }

      // Load all template files
      const templateFiles = await fs.readdir(templatesPath);
      
      for (const file of templateFiles) {
        if (file.endsWith('.hbs') || file.endsWith('.html')) {
          const templateName = file.replace(/\.(hbs|html)$/, '');
          const templateContent = await fs.readFile(
            path.join(templatesPath, file), 
            'utf-8'
          );
          
          // Compile handlebars template
          this.templates.set(templateName, handlebars.compile(templateContent));
        }
      }

      console.log(`Loaded ${this.templates.size} email templates`);

    } catch (error) {
      console.error('Failed to load email templates:', error);
      await this.createInlineTemplates();
    }
  }

  /**
   * Send Email Verification
   */
  async sendEmailVerification(user, token) {
    try {
      const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${token}`;
      
      const templateData = {
        userName: user.name,
        verificationUrl,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        supportEmail: process.env.SUPPORT_EMAIL || 'support@healthcare-ai.com',
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('email-verification', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: 'Verify Your Email Address',
        html: htmlContent,
        text: `Hi ${user.name},\n\nPlease verify your email address by clicking this link: ${verificationUrl}\n\nIf you didn't create an account, please ignore this email.\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Email verification sent:', result.messageId);
      
      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send email verification error:', error);
      throw error;
    }
  }

  /**
   * Send Welcome Email
   */
  async sendWelcomeEmail(user) {
    try {
      const templateData = {
        userName: user.name,
        dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        supportEmail: process.env.SUPPORT_EMAIL,
        year: new Date().getFullYear(),
        features: [
          'Track your health metrics daily',
          'Get AI-powered health insights',
          'Book appointments with nearby hospitals',
          'Receive personalized treatment recommendations',
          'Monitor your health trends over time'
        ]
      };

      const htmlContent = this.renderTemplate('welcome', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: `Welcome to ${process.env.PLATFORM_NAME}!`,
        html: htmlContent,
        text: `Welcome to ${process.env.PLATFORM_NAME}, ${user.name}!\n\nYour email has been verified successfully. You can now access all platform features.\n\nGet started: ${process.env.FRONTEND_URL}/dashboard\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Welcome email sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send welcome email error:', error);
      throw error;
    }
  }

  /**
   * Send Password Reset Email
   */
  async sendPasswordResetEmail(user, resetToken) {
    try {
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
      
      const templateData = {
        userName: user.name,
        resetUrl,
        expirationTime: '15 minutes',
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        supportEmail: process.env.SUPPORT_EMAIL,
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('password-reset', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: 'Password Reset Request',
        html: htmlContent,
        text: `Hi ${user.name},\n\nYou requested a password reset. Click this link to reset your password: ${resetUrl}\n\nThis link will expire in 15 minutes.\n\nIf you didn't request this reset, please ignore this email.\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Password reset email sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send password reset email error:', error);
      throw error;
    }
  }

  /**
   * Send Password Reset Confirmation
   */
  async sendPasswordResetConfirmation(user) {
    try {
      const templateData = {
        userName: user.name,
        loginUrl: `${process.env.FRONTEND_URL}/login`,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        supportEmail: process.env.SUPPORT_EMAIL,
        year: new Date().getFullYear(),
        resetTime: format(new Date(), 'PPpp')
      };

      const htmlContent = this.renderTemplate('password-reset-confirmation', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: 'Password Reset Successful',
        html: htmlContent,
        text: `Hi ${user.name},\n\nYour password has been successfully reset on ${format(new Date(), 'PPpp')}.\n\nIf you didn't make this change, please contact us immediately at ${process.env.SUPPORT_EMAIL}.\n\nLogin here: ${process.env.FRONTEND_URL}/login\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Password reset confirmation sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send password reset confirmation error:', error);
      throw error;
    }
  }

  /**
   * Send Password Change Notification
   */
  async sendPasswordChangeNotification(user) {
    try {
      const templateData = {
        userName: user.name,
        changeTime: format(new Date(), 'PPpp'),
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        supportEmail: process.env.SUPPORT_EMAIL,
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('password-change-notification', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: 'Password Changed Successfully',
        html: htmlContent,
        text: `Hi ${user.name},\n\nYour password was successfully changed on ${format(new Date(), 'PPpp')}.\n\nIf you didn't make this change, please contact us immediately.\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Password change notification sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send password change notification error:', error);
      throw error;
    }
  }

  /**
   * Send Appointment Confirmation
   */
  async sendAppointmentConfirmation(appointment) {
    try {
      const templateData = {
        patientName: appointment.userId.name,
        hospitalName: appointment.hospitalId.name,
        doctorName: appointment.doctorId.name,
        doctorSpecialization: appointment.doctorId.specialization,
        appointmentDate: format(new Date(appointment.appointmentDate), 'PPP'),
        appointmentTime: appointment.appointmentTime,
        hospitalAddress: `${appointment.hospitalId.address.street}, ${appointment.hospitalId.address.city}`,
        hospitalPhone: appointment.hospitalId.contact.phone,
        confirmationNumber: appointment.confirmationNumber,
        consultationType: appointment.consultationType,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('appointment-confirmation', templateData);

      // Send to patient
      const patientMailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: appointment.userId.email,
        subject: `Appointment Confirmed - ${format(new Date(appointment.appointmentDate), 'PPP')}`,
        html: htmlContent,
        text: `Dear ${appointment.userId.name},\n\nYour appointment has been confirmed:\n\nDoctor: ${appointment.doctorId.name}\nHospital: ${appointment.hospitalId.name}\nDate: ${format(new Date(appointment.appointmentDate), 'PPP')}\nTime: ${appointment.appointmentTime}\nConfirmation: ${appointment.confirmationNumber}\n\nPlease arrive 15 minutes early.\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const patientResult = await this.transporter.sendMail(patientMailOptions);

      // Send to hospital (if they have email notifications enabled)
      if (appointment.hospitalId.contact.email) {
        const hospitalMailOptions = {
          from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
          to: appointment.hospitalId.contact.email,
          subject: `New Appointment Booking - ${appointment.confirmationNumber}`,
          html: this.renderTemplate('hospital-appointment-notification', {
            ...templateData,
            hospitalName: appointment.hospitalId.name
          }),
          text: `New appointment booking:\n\nPatient: ${appointment.userId.name}\nDoctor: ${appointment.doctorId.name}\nDate: ${format(new Date(appointment.appointmentDate), 'PPP')}\nTime: ${appointment.appointmentTime}\nConfirmation: ${appointment.confirmationNumber}`
        };

        await this.transporter.sendMail(hospitalMailOptions);
      }

      console.log('Appointment confirmation emails sent:', patientResult.messageId);

      return {
        success: true,
        messageId: patientResult.messageId
      };

    } catch (error) {
      console.error('Send appointment confirmation error:', error);
      throw error;
    }
  }

  /**
   * Send Appointment Status Update
   */
  async sendAppointmentStatusUpdate(appointment) {
    try {
      const templateData = {
        patientName: appointment.userId.name,
        hospitalName: appointment.hospitalId.name,
        doctorName: appointment.doctorId.name,
        appointmentDate: format(new Date(appointment.appointmentDate), 'PPP'),
        appointmentTime: appointment.appointmentTime,
        newStatus: appointment.status,
        confirmationNumber: appointment.confirmationNumber,
        statusMessage: this.getStatusMessage(appointment.status),
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('appointment-status-update', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: appointment.userId.email,
        subject: `Appointment ${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)} - ${appointment.confirmationNumber}`,
        html: htmlContent,
        text: `Dear ${appointment.userId.name},\n\nYour appointment status has been updated:\n\nConfirmation: ${appointment.confirmationNumber}\nStatus: ${appointment.status}\nDoctor: ${appointment.doctorId.name}\nDate: ${format(new Date(appointment.appointmentDate), 'PPP')}\nTime: ${appointment.appointmentTime}\n\n${this.getStatusMessage(appointment.status)}\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Appointment status update sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send appointment status update error:', error);
      throw error;
    }
  }

  /**
   * Send Appointment Cancellation
   */
  async sendAppointmentCancellation(appointment) {
    try {
      const templateData = {
        patientName: appointment.userId.name,
        hospitalName: appointment.hospitalId.name,
        doctorName: appointment.doctorId.name,
        appointmentDate: format(new Date(appointment.appointmentDate), 'PPP'),
        appointmentTime: appointment.appointmentTime,
        confirmationNumber: appointment.confirmationNumber,
        cancellationReason: appointment.cancellationReason || 'No reason provided',
        cancelledBy: appointment.cancelledBy === 'user' ? 'you' : 'the hospital',
        rebookUrl: `${process.env.FRONTEND_URL}/book-appointment`,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('appointment-cancellation', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: appointment.userId.email,
        subject: `Appointment Cancelled - ${appointment.confirmationNumber}`,
        html: htmlContent,
        text: `Dear ${appointment.userId.name},\n\nYour appointment has been cancelled:\n\nConfirmation: ${appointment.confirmationNumber}\nDoctor: ${appointment.doctorId.name}\nDate: ${format(new Date(appointment.appointmentDate), 'PPP')}\nTime: ${appointment.appointmentTime}\nCancelled by: ${templateData.cancelledBy}\nReason: ${appointment.cancellationReason || 'No reason provided'}\n\nYou can book a new appointment at: ${process.env.FRONTEND_URL}/book-appointment\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Appointment cancellation email sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send appointment cancellation error:', error);
      throw error;
    }
  }

  /**
   * Send Appointment Reminder
   */
  async sendAppointmentReminder(appointment, reminderType = '24h') {
    try {
      const reminderTimes = {
        '24h': '24 hours',
        '2h': '2 hours',
        '30m': '30 minutes'
      };

      const templateData = {
        patientName: appointment.userId.name,
        hospitalName: appointment.hospitalId.name,
        doctorName: appointment.doctorId.name,
        doctorSpecialization: appointment.doctorId.specialization,
        appointmentDate: format(new Date(appointment.appointmentDate), 'PPP'),
        appointmentTime: appointment.appointmentTime,
        hospitalAddress: `${appointment.hospitalId.address.street}, ${appointment.hospitalId.address.city}`,
        hospitalPhone: appointment.hospitalId.contact.phone,
        confirmationNumber: appointment.confirmationNumber,
        reminderTime: reminderTimes[reminderType],
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        year: new Date().getFullYear(),
        preparationTips: [
          'Bring a valid ID and insurance card',
          'Arrive 15 minutes early',
          'Bring a list of current medications',
          'Prepare any questions you want to ask'
        ]
      };

      const htmlContent = this.renderTemplate('appointment-reminder', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: appointment.userId.email,
        subject: `Appointment Reminder - ${reminderTimes[reminderType]} to go`,
        html: htmlContent,
        text: `Dear ${appointment.userId.name},\n\nThis is a reminder about your upcoming appointment:\n\nDoctor: ${appointment.doctorId.name}\nHospital: ${appointment.hospitalId.name}\nDate: ${format(new Date(appointment.appointmentDate), 'PPP')}\nTime: ${appointment.appointmentTime}\nConfirmation: ${appointment.confirmationNumber}\n\nPlease arrive 15 minutes early.\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log(`Appointment reminder (${reminderType}) sent:`, result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send appointment reminder error:', error);
      throw error;
    }
  }

  /**
   * Send Health Alert Email
   */
  async sendHealthAlert(user, alertData) {
    try {
      const templateData = {
        userName: user.name,
        alertType: alertData.type,
        alertMessage: alertData.message,
        alertLevel: alertData.level,
        recommendations: alertData.recommendations || [],
        vitalSigns: alertData.vitalSigns,
        recordDate: format(new Date(alertData.recordDate), 'PPpp'),
        dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        year: new Date().getFullYear(),
        urgencyLevel: alertData.urgencyLevel || 'medium'
      };

      const htmlContent = this.renderTemplate('health-alert', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: `Health Alert: ${alertData.type}`,
        html: htmlContent,
        text: `Health Alert for ${user.name}\n\nAlert: ${alertData.message}\nLevel: ${alertData.level}\nDate: ${format(new Date(alertData.recordDate), 'PPpp')}\n\nRecommendations:\n${(alertData.recommendations || []).map(r => `- ${r}`).join('\n')}\n\nView your dashboard: ${process.env.FRONTEND_URL}/dashboard`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Health alert email sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send health alert error:', error);
      throw error;
    }
  }

  /**
   * Send Hospital Registration Confirmation
   */
  async sendHospitalRegistrationConfirmation(hospital) {
    try {
      const templateData = {
        hospitalName: hospital.name,
        registrationDate: format(new Date(hospital.registrationDate), 'PPP'),
        licenseNumber: hospital.licenseNumber,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        supportEmail: process.env.SUPPORT_EMAIL,
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('hospital-registration-confirmation', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: hospital.email,
        subject: 'Hospital Registration Received',
        html: htmlContent,
        text: `Dear ${hospital.name},\n\nThank you for registering with ${process.env.PLATFORM_NAME}.\n\nYour registration has been received and is under review. You will be notified once your account is approved.\n\nRegistration Date: ${format(new Date(hospital.registrationDate), 'PPP')}\nLicense Number: ${hospital.licenseNumber}\n\nFor questions, contact: ${process.env.SUPPORT_EMAIL}\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Hospital registration confirmation sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send hospital registration confirmation error:', error);
      throw error;
    }
  }

  /**
   * Notify Admin of New Hospital Registration
   */
  async notifyAdminNewHospitalRegistration(hospital) {
    try {
      const adminEmail = process.env.ADMIN_EMAIL;
      if (!adminEmail) return;

      const templateData = {
        hospitalName: hospital.name,
        hospitalEmail: hospital.email,
        licenseNumber: hospital.licenseNumber,
        registrationDate: format(new Date(hospital.registrationDate), 'PPP'),
        address: `${hospital.address.street}, ${hospital.address.city}, ${hospital.address.state}`,
        phone: hospital.contact.phone,
        adminPanelUrl: `${process.env.ADMIN_URL || process.env.FRONTEND_URL}/admin/hospitals`,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('admin-hospital-registration', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: adminEmail,
        subject: 'New Hospital Registration - Approval Required',
        html: htmlContent,
        text: `New hospital registration requiring approval:\n\nHospital: ${hospital.name}\nEmail: ${hospital.email}\nLicense: ${hospital.licenseNumber}\nRegistered: ${format(new Date(hospital.registrationDate), 'PPP')}\nAddress: ${hospital.address.street}, ${hospital.address.city}\n\nReview: ${process.env.ADMIN_URL || process.env.FRONTEND_URL}/admin/hospitals`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Admin notification sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send admin notification error:', error);
      throw error;
    }
  }

  /**
   * Send Doctor Credentials
   */
  async sendDoctorCredentials(doctorData) {
    try {
      const templateData = {
        doctorName: doctorData.name,
        hospitalName: doctorData.hospitalName,
        email: doctorData.email,
        temporaryPassword: doctorData.tempPassword,
        loginUrl: `${process.env.FRONTEND_URL}/hospital/login`,
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        supportEmail: process.env.SUPPORT_EMAIL,
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('doctor-credentials', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: doctorData.email,
        subject: `Welcome to ${process.env.PLATFORM_NAME} - Account Credentials`,
        html: htmlContent,
        text: `Welcome Dr. ${doctorData.name},\n\nYou have been added to ${doctorData.hospitalName} on ${process.env.PLATFORM_NAME}.\n\nYour login credentials:\nEmail: ${doctorData.email}\nTemporary Password: ${doctorData.tempPassword}\n\nPlease login and change your password: ${process.env.FRONTEND_URL}/hospital/login\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Doctor credentials email sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send doctor credentials error:', error);
      throw error;
    }
  }

  /**
   * Send Account Deletion Confirmation
   */
  async sendAccountDeletionConfirmation(user) {
    try {
      const templateData = {
        userName: user.name,
        deletionDate: format(new Date(), 'PPpp'),
        platformName: process.env.PLATFORM_NAME || 'HealthCare AI',
        supportEmail: process.env.SUPPORT_EMAIL,
        year: new Date().getFullYear()
      };

      const htmlContent = this.renderTemplate('account-deletion-confirmation', templateData);

      const mailOptions = {
        from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: 'Account Deletion Confirmation',
        html: htmlContent,
        text: `Dear ${user.name},\n\nYour account has been successfully deleted on ${format(new Date(), 'PPpp')}.\n\nIf you didn't request this deletion, please contact us immediately at ${process.env.SUPPORT_EMAIL}.\n\nThank you for using ${process.env.PLATFORM_NAME}.\n\nBest regards,\n${process.env.PLATFORM_NAME} Team`
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Account deletion confirmation sent:', result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('Send account deletion confirmation error:', error);
      throw error;
    }
  }

  /**
   * Send Bulk Email (for newsletters, announcements)
   */
  async sendBulkEmail(recipients, subject, templateName, templateData) {
    try {
      const results = [];
      const batchSize = 10; // Send in batches to avoid rate limiting

      for (let i = 0; i < recipients.length; i += batchSize) {
        const batch = recipients.slice(i, i + batchSize);
        const batchPromises = batch.map(async (recipient) => {
          try {
            const personalizedData = {
              ...templateData,
              recipientName: recipient.name || 'Valued User',
              recipientEmail: recipient.email
            };

            const htmlContent = this.renderTemplate(templateName, personalizedData);

            const mailOptions = {
              from: `"${process.env.PLATFORM_NAME}" <${process.env.EMAIL_USER}>`,
              to: recipient.email,
              subject: subject,
              html: htmlContent
            };

            const result = await this.transporter.sendMail(mailOptions);
            return {
              email: recipient.email,
              success: true,
              messageId: result.messageId
            };

          } catch (error) {
            return {
              email: recipient.email,
              success: false,
              error: error.message
            };
          }
        });

        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);

        // Small delay between batches
        if (i + batchSize < recipients.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      const successful = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;

      console.log(`Bulk email sent: ${successful} successful, ${failed} failed`);

      return {
        success: true,
        total: results.length,
        successful,
        failed,
        results
      };

    } catch (error) {
      console.error('Send bulk email error:', error);
      throw error;
    }
  }

  // Helper Methods

  /**
   * Render Template
   */
  renderTemplate(templateName, data) {
    const template = this.templates.get(templateName);
    if (!template) {
      console.warn(`Template '${templateName}' not found, using fallback`);
      return this.createFallbackTemplate(templateName, data);
    }
    return template(data);
  }

  /**
   * Get Status Message
   */
  getStatusMessage(status) {
    const messages = {
      'scheduled': 'Your appointment is confirmed and scheduled.',
      'confirmed': 'Your appointment has been confirmed by the hospital.',
      'rescheduled': 'Your appointment has been rescheduled.',
      'completed': 'Your appointment has been completed.',
      'cancelled': 'Your appointment has been cancelled.',
      'no_show': 'You missed your scheduled appointment.'
    };
    return messages[status] || 'Your appointment status has been updated.';
  }

  /**
   * Create Default Templates
   */
  async createDefaultTemplates(templatesPath) {
    const templates = {
      'email-verification': this.getEmailVerificationTemplate(),
      'welcome': this.getWelcomeTemplate(),
      'password-reset': this.getPasswordResetTemplate(),
      'appointment-confirmation': this.getAppointmentConfirmationTemplate(),
      'health-alert': this.getHealthAlertTemplate()
    };

    for (const [name, content] of Object.entries(templates)) {
      await fs.writeFile(
        path.join(templatesPath, `${name}.hbs`),
        content,
        'utf-8'
      );
    }
  }

  /**
   * Create Inline Templates (fallback)
   */
  async createInlineTemplates() {
    console.log('Creating inline email templates...');
    
    this.templates.set('email-verification', handlebars.compile(this.getEmailVerificationTemplate()));
    this.templates.set('welcome', handlebars.compile(this.getWelcomeTemplate()));
    this.templates.set('password-reset', handlebars.compile(this.getPasswordResetTemplate()));
    this.templates.set('appointment-confirmation', handlebars.compile(this.getAppointmentConfirmationTemplate()));
    this.templates.set('health-alert', handlebars.compile(this.getHealthAlertTemplate()));
  }

  /**
   * Create Fallback Template
   */
  createFallbackTemplate(templateName, data) {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${templateName}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #007bff; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f8f9fa; }
            .footer { padding: 20px; text-align: center; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${data.platformName || 'HealthCare AI'}</h1>
            </div>
            <div class="content">
              <p>Hello ${data.userName || data.recipientName || 'User'},</p>
              <p>This is a notification from ${data.platformName || 'HealthCare AI'}.</p>
              <pre>${JSON.stringify(data, null, 2)}</pre>
            </div>
            <div class="footer">
              <p>&copy; ${data.year || new Date().getFullYear()} ${data.platformName || 'HealthCare AI'}. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  // Template Definitions

  getEmailVerificationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Email Verification</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .button { display: inline-block; background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>Verify Your Email Address</h1>
        </div>
        <div class="content">
            <h2>Hello {{userName}}!</h2>
            <p>Thank you for registering with {{platformName}}. To complete your registration, please verify your email address by clicking the button below:</p>
            <div style="text-align: center;">
                <a href="{{verificationUrl}}" class="button">Verify Email Address</a>
            </div>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #007bff;">{{verificationUrl}}</p>
            <p><strong>This verification link will expire in 24 hours.</strong></p>
            <p>If you didn't create an account with {{platformName}}, you can safely ignore this email.</p>
        </div>
        <div class="footer">
            <p>Need help? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getWelcomeTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Welcome to {{platformName}}</title>
    <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .button { display: inline-block; background: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .features { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .feature-item { margin: 10px 0; padding-left: 20px; position: relative; }
        .feature-item:before { content: "✓"; position: absolute; left: 0; color: #28a745; font-weight: bold; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>Welcome to Your Health Journey!</h1>
        </div>
        <div class="content">
            <h2>Hello {{userName}}!</h2>
            <p>🎉 Congratulations! Your email has been verified successfully, and you now have full access to {{platformName}}.</p>
            
            <div class="features">
                <h3>What you can do now:</h3>
                {{#each features}}
                <div class="feature-item">{{this}}</div>
                {{/each}}
            </div>
            
            <div style="text-align: center;">
                <a href="{{dashboardUrl}}" class="button">Go to Your Dashboard</a>
            </div>
            
            <p>We're excited to help you on your health journey. If you have any questions or need assistance, don't hesitate to reach out to our support team.</p>
            
            <p>Best regards,<br>The {{platformName}} Team</p>
        </div>
        <div class="footer">
            <p>Need help? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getPasswordResetTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Password Reset Request</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #fd7e14 0%, #e83e8c 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .button { display: inline-block; background: #fd7e14; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>Password Reset Request</h1>
        </div>
        <div class="content">
            <h2>Hello {{userName}}!</h2>
            <p>We received a request to reset your password for your {{platformName}} account.</p>
            
            <div style="text-align: center;">
                <a href="{{resetUrl}}" class="button">Reset Your Password</a>
            </div>
            
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #fd7e14;">{{resetUrl}}</p>
            
            <div class="warning">
                <p><strong>⚠️ Important:</strong></p>
                <ul>
                    <li>This password reset link will expire in {{expirationTime}}</li>
                    <li>If you didn't request this reset, please ignore this email</li>
                    <li>Your password will remain unchanged unless you click the link above</li>
                </ul>
            </div>
            
            <p>If you continue to have problems, please contact our support team.</p>
        </div>
        <div class="footer">
            <p>Need help? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getPasswordResetConfirmationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Password Reset Successful</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .button { display: inline-block; background: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .success { background: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0; color: #155724; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>Password Reset Successful</h1>
        </div>
        <div class="content">
            <h2>Hello {{userName}}!</h2>
            
            <div class="success">
                <p><strong>✅ Success!</strong> Your password has been successfully reset.</p>
                <p><strong>Reset Time:</strong> {{resetTime}}</p>
            </div>
            
            <p>You can now log in to your account using your new password.</p>
            
            <div style="text-align: center;">
                <a href="{{loginUrl}}" class="button">Login to Your Account</a>
            </div>
            
            <p><strong>Security Notice:</strong> If you didn't make this change, please contact our support team immediately at {{supportEmail}}.</p>
        </div>
        <div class="footer">
            <p>Need help? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getPasswordChangeNotificationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Password Changed</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #6f42c1 0%, #e83e8c 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .info { background: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0; color: #0c5460; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>Password Changed Successfully</h1>
        </div>
        <div class="content">
            <h2>Hello {{userName}}!</h2>
            
            <div class="info">
                <p><strong>🔒 Security Notification</strong></p>
                <p>Your account password was successfully changed on {{changeTime}}.</p>
            </div>
            
            <p>This is a security notification to confirm that your password has been updated.</p>
            
            <p><strong>What to do next:</strong></p>
            <ul>
                <li>If you made this change, no further action is required</li>
                <li>If you did not make this change, please contact our support team immediately</li>
            </ul>
            
            <p><strong>Security Tips:</strong></p>
            <ul>
                <li>Use a strong, unique password for your account</li>
                <li>Enable two-factor authentication if available</li>
                <li>Never share your password with anyone</li>
            </ul>
        </div>
        <div class="footer">
            <p>Security concerns? Contact us immediately at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getAppointmentConfirmationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Appointment Confirmed</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #007bff 0%, #6f42c1 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .appointment-details { background: #f8f9fa; border: 1px solid #dee2e6; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .detail-row { display: flex; justify-content: space-between; margin: 10px 0; padding: 5px 0; border-bottom: 1px solid #eee; }
        .detail-label { font-weight: bold; color: #495057; }
        .detail-value { color: #007bff; }
        .confirmation-number { background: #007bff; color: white; padding: 10px; text-align: center; border-radius: 5px; font-size: 18px; font-weight: bold; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
        .instructions { background: #e7f3ff; border: 1px solid #b3d9ff; padding: 15px; border-radius: 5px; margin: 20px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>✅ Appointment Confirmed</h1>
        </div>
        <div class="content">
            <h2>Hello {{patientName}}!</h2>
            <p>Your appointment has been successfully confirmed. Here are your appointment details:</p>
            
            <div class="confirmation-number">
                Confirmation Number: {{confirmationNumber}}
            </div>
            
            <div class="appointment-details">
                <h3>📅 Appointment Details</h3>
                <div class="detail-row">
                    <span class="detail-label">Doctor:</span>
                    <span class="detail-value">{{doctorName}}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Specialization:</span>
                    <span class="detail-value">{{doctorSpecialization}}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Hospital:</span>
                    <span class="detail-value">{{hospitalName}}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Date:</span>
                    <span class="detail-value">{{appointmentDate}}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Time:</span>
                    <span class="detail-value">{{appointmentTime}}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Type:</span>
                    <span class="detail-value">{{consultationType}}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Address:</span>
                    <span class="detail-value">{{hospitalAddress}}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Phone:</span>
                    <span class="detail-value">{{hospitalPhone}}</span>
                </div>
            </div>
            
            <div class="instructions">
                <h3>📋 Important Instructions</h3>
                <ul>
                    <li><strong>Arrive 15 minutes early</strong> for check-in and registration</li>
                    <li>Bring a valid photo ID and insurance card</li>
                    <li>Bring a list of your current medications</li>
                    <li>Prepare any questions you want to discuss with the doctor</li>
                    <li>Bring any relevant medical records or test results</li>
                </ul>
            </div>
            
            <p>If you need to reschedule or cancel your appointment, please contact the hospital directly or use our platform.</p>
            
            <p>We look forward to seeing you!</p>
        </div>
        <div class="footer">
            <p>Questions? Contact {{hospitalName}} at {{hospitalPhone}}</p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getAppointmentStatusUpdateTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Appointment Status Update</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #17a2b8 0%, #007bff 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .status-update { background: #e7f3ff; border: 1px solid #b3d9ff; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; }
        .status-badge { display: inline-block; background: #17a2b8; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; text-transform: uppercase; }
        .appointment-details { background: #f8f9fa; border: 1px solid #dee2e6; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>📋 Appointment Status Update</h1>
        </div>
        <div class="content">
            <h2>Hello {{patientName}}!</h2>
            <p>Your appointment status has been updated:</p>
            
            <div class="status-update">
                <h3>New Status</h3>
                <div class="status-badge">{{newStatus}}</div>
                <p style="margin-top: 15px;"><em>{{statusMessage}}</em></p>
            </div>
            
            <div class="appointment-details">
                <h3>📅 Appointment Information</h3>
                <p><strong>Confirmation Number:</strong> {{confirmationNumber}}</p>
                <p><strong>Doctor:</strong> {{doctorName}}</p>
                <p><strong>Hospital:</strong> {{hospitalName}}</p>
                <p><strong>Date:</strong> {{appointmentDate}}</p>
                <p><strong>Time:</strong> {{appointmentTime}}</p>
            </div>
            
            <p>If you have any questions about this status update, please contact the hospital directly.</p>
        </div>
        <div class="footer">
            <p>Questions? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getAppointmentCancellationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Appointment Cancelled</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #dc3545 0%, #fd7e14 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .cancellation-notice { background: #f8d7da; border: 1px solid #f5c6cb; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .appointment-details { background: #f8f9fa; border: 1px solid #dee2e6; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .button { display: inline-block; background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>❌ Appointment Cancelled</h1>
        </div>
        <div class="content">
            <h2>Hello {{patientName}},</h2>
            
            <div class="cancellation-notice">
                <h3>Appointment Cancellation</h3>
                <p>Your appointment has been cancelled by {{cancelledBy}}.</p>
                <p><strong>Reason:</strong> {{cancellationReason}}</p>
            </div>
            
            <div class="appointment-details">
                <h3>📅 Cancelled Appointment Details</h3>
                <p><strong>Confirmation Number:</strong> {{confirmationNumber}}</p>
                <p><strong>Doctor:</strong> {{doctorName}}</p>
                <p><strong>Hospital:</strong> {{hospitalName}}</p>
                <p><strong>Date:</strong> {{appointmentDate}}</p>
                <p><strong>Time:</strong> {{appointmentTime}}</p>
            </div>
            
            <p>We apologize for any inconvenience this may cause. You can easily book a new appointment with us.</p>
            
            <div style="text-align: center;">
                <a href="{{rebookUrl}}" class="button">Book New Appointment</a>
            </div>
            
            <p>If you have any questions or concerns, please don't hesitate to contact us.</p>
        </div>
        <div class="footer">
            <p>Need assistance? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getAppointmentReminderTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Appointment Reminder</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #ffc107 0%, #fd7e14 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .reminder-notice { background: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .appointment-details { background: #f8f9fa; border: 1px solid #dee2e6; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .preparation-tips { background: #e7f3ff; border: 1px solid #b3d9ff; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>⏰ Appointment Reminder</h1>
        </div>
        <div class="content">
            <h2>Hello {{patientName}},</h2>
            
            <div class="reminder-notice">
                <h3>🔔 Upcoming Appointment</h3>
                <p><strong>You have an appointment in {{reminderTime}}!</strong></p>
            </div>
            
            <div class="appointment-details">
                <h3>📅 Appointment Details</h3>
                <p><strong>Doctor:</strong> {{doctorName}} ({{doctorSpecialization}})</p>
                <p><strong>Hospital:</strong> {{hospitalName}}</p>
                <p><strong>Date:</strong> {{appointmentDate}}</p>
                <p><strong>Time:</strong> {{appointmentTime}}</p>
                <p><strong>Address:</strong> {{hospitalAddress}}</p>
                <p><strong>Phone:</strong> {{hospitalPhone}}</p>
                <p><strong>Confirmation:</strong> {{confirmationNumber}}</p>
            </div>
            
            <div class="preparation-tips">
                <h3>📋 Preparation Checklist</h3>
                <ul>
                    {{#each preparationTips}}
                    <li>{{this}}</li>
                    {{/each}}
                </ul>
            </div>
            
            <p>We look forward to seeing you soon. If you need to reschedule or have any questions, please contact the hospital directly.</p>
        </div>
        <div class="footer">
            <p>Questions? Contact {{hospitalName}} at {{hospitalPhone}}</p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getHealthAlertTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Health Alert</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #dc3545 0%, #fd7e14 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .alert-box { border: 2px solid #dc3545; background: #f8d7da; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .alert-high { border-color: #dc3545; background: #f8d7da; }
        .alert-medium { border-color: #fd7e14; background: #fff3cd; }
        .alert-low { border-color: #28a745; background: #d4edda; }
        .vital-signs { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .recommendations { background: #e7f3ff; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .button { display: inline-block; background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>🚨 Health Alert</h1>
        </div>
        <div class="content">
            <h2>Hello {{userName}},</h2>
            
            <div class="alert-box alert-{{urgencyLevel}}">
                <h3>⚠️ {{alertType}}</h3>
                <p><strong>{{alertMessage}}</strong></p>
                <p><em>Alert Level: {{alertLevel}}</em></p>
                <p><em>Recorded: {{recordDate}}</em></p>
            </div>
            
            {{#if vitalSigns}}
            <div class="vital-signs">
                <h3>📊 Your Vital Signs</h3>
                {{#if vitalSigns.bloodPressure}}
                <p><strong>Blood Pressure:</strong> {{vitalSigns.bloodPressure.systolic}}/{{vitalSigns.bloodPressure.diastolic}} mmHg</p>
                {{/if}}
                {{#if vitalSigns.heartRate}}
                <p><strong>Heart Rate:</strong> {{vitalSigns.heartRate.value}} bpm</p>
                {{/if}}
                {{#if vitalSigns.temperature}}
                <p><strong>Temperature:</strong> {{vitalSigns.temperature.value}}°C</p>
                {{/if}}
            </div>
            {{/if}}
            
            {{#if recommendations}}
            <div class="recommendations">
                <h3>💡 Recommendations</h3>
                <ul>
                    {{#each recommendations}}
                    <li>{{this}}</li>
                    {{/each}}
                </ul>
            </div>
            {{/if}}
            
            <p><strong>Important:</strong> This alert is generated by our AI health monitoring system. If you're experiencing severe symptoms, please seek immediate medical attention.</p>
            
            <div style="text-align: center;">
                <a href="{{dashboardUrl}}" class="button">View Full Health Dashboard</a>
            </div>
            
            <p><em>Disclaimer: This alert is for informational purposes only and should not replace professional medical advice.</em></p>
        </div>
        <div class="footer">
            <p>Emergency? Call your local emergency services immediately</p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getHospitalRegistrationConfirmationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Hospital Registration Received</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #6f42c1 0%, #007bff 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .registration-info { background: #f8f9fa; border: 1px solid #dee2e6; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .status-box { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>🏥 Registration Received</h1>
        </div>
        <div class="content">
            <h2>Dear {{hospitalName}},</h2>
            
            <p>Thank you for your interest in joining {{platformName}} as a healthcare partner!</p>
            
            <div class="registration-info">
                <h3>📋 Registration Details</h3>
                <p><strong>Hospital Name:</strong> {{hospitalName}}</p>
                <p><strong>Registration Date:</strong> {{registrationDate}}</p>
                <p><strong>License Number:</strong> {{licenseNumber}}</p>
            </div>
            
            <div class="status-box">
                <h3>⏳ What happens next?</h3>
                <p><strong>Your registration is currently under review.</strong></p>
                <ul>
                    <li>Our team will verify your hospital credentials</li>
                    <li>We'll review your license and accreditation details</li>
                    <li>You'll receive approval notification within 2-3 business days</li>
                    <li>Once approved, you can start accepting patient appointments</li>
                </ul>
            </div>
            
            <p>If you have any questions during the review process, please don't hesitate to contact our support team.</p>
            
            <p>We appreciate your commitment to providing quality healthcare through our platform.</p>
            
            <p>Best regards,<br>The {{platformName}} Team</p>
        </div>
        <div class="footer">
            <p>Questions? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getDoctorCredentialsTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Doctor Account Credentials</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .credentials-box { background: #f8f9fa; border: 2px solid #007bff; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .button { display: inline-block; background: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .security-notice { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>👨‍⚕️ Welcome Doctor!</h1>
        </div>
        <div class="content">
            <h2>Dear Dr. {{doctorName}},</h2>
            
                        <p>Welcome to {{platformName}}! You have been added to <strong>{{hospitalName}}</strong> as a healthcare provider.</p>
            
            <div class="credentials-box">
                <h3>🔐 Your Login Credentials</h3>
                <p><strong>Email:</strong> {{email}}</p>
                <p><strong>Temporary Password:</strong> <code style="background: #e9ecef; padding: 4px 8px; border-radius: 4px; font-family: monospace;">{{temporaryPassword}}</code></p>
            </div>
            
            <div class="security-notice">
                <h3>🔒 Important Security Information</h3>
                <ul>
                    <li><strong>Change your password immediately</strong> after first login</li>
                    <li>Use a strong, unique password for your account</li>
                    <li>Never share your login credentials with anyone</li>
                    <li>Log out completely when using shared computers</li>
                </ul>
            </div>
            
            <div style="text-align: center;">
                <a href="{{loginUrl}}" class="button">Login to Your Account</a>
            </div>
            
            <p><strong>What you can do with your account:</strong></p>
            <ul>
                <li>Manage your appointment schedule</li>
                <li>View patient information and health records</li>
                <li>Update your availability and consultation hours</li>
                <li>Communicate with patients through the platform</li>
                <li>Access AI-powered diagnostic insights</li>
            </ul>
            
            <p>If you have any questions or need assistance getting started, please contact our support team.</p>
            
            <p>We're excited to have you as part of our healthcare network!</p>
            
            <p>Best regards,<br>The {{platformName}} Team</p>
        </div>
        <div class="footer">
            <p>Need help? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getAccountDeletionConfirmationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Account Deletion Confirmation</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #6c757d 0%, #495057 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .deletion-notice { background: #f8d7da; border: 1px solid #f5c6cb; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .info-box { background: #e2e3e5; border: 1px solid #d6d8db; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>Account Deleted</h1>
        </div>
        <div class="content">
            <h2>Dear {{userName}},</h2>
            
            <div class="deletion-notice">
                <h3>✅ Account Deletion Confirmed</h3>
                <p>Your account has been successfully deleted on <strong>{{deletionDate}}</strong>.</p>
            </div>
            
            <div class="info-box">
                <h3>What this means:</h3>
                <ul>
                    <li>Your personal information has been removed from our active systems</li>
                    <li>You will no longer receive emails from us (except this confirmation)</li>
                    <li>Your health data and appointment history have been anonymized</li>
                    <li>You can no longer access your account or use our services</li>
                </ul>
            </div>
            
            <p><strong>Important:</strong> If you did not request this account deletion, please contact our support team immediately at {{supportEmail}}.</p>
            
            <p><strong>Data Retention:</strong> Some anonymized data may be retained for legitimate business purposes such as improving our AI models and maintaining medical records as required by law.</p>
            
            <p>Thank you for using {{platformName}}. We're sorry to see you go and hope you'll consider rejoining us in the future.</p>
            
            <p>Take care of your health!</p>
            
            <p>Best regards,<br>The {{platformName}} Team</p>
        </div>
        <div class="footer">
            <p>Questions? Contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a></p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getHospitalAppointmentNotificationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>New Appointment Booking</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #007bff 0%, #0056b3 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .appointment-details { background: #f8f9fa; border: 1px solid #dee2e6; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .patient-info { background: #e7f3ff; border: 1px solid #b3d9ff; padding: 15px; border-radius: 5px; margin: 15px 0; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}}</div>
            <h1>🏥 New Appointment Booking</h1>
        </div>
        <div class="content">
            <h2>Dear {{hospitalName}},</h2>
            
            <p>You have received a new appointment booking through {{platformName}}.</p>
            
            <div class="appointment-details">
                <h3>📅 Appointment Details</h3>
                <p><strong>Confirmation Number:</strong> {{confirmationNumber}}</p>
                <p><strong>Doctor:</strong> {{doctorName}}</p>
                <p><strong>Date:</strong> {{appointmentDate}}</p>
                <p><strong>Time:</strong> {{appointmentTime}}</p>
                <p><strong>Type:</strong> {{consultationType}}</p>
            </div>
            
            <div class="patient-info">
                <h3>👤 Patient Information</h3>
                <p><strong>Name:</strong> {{patientName}}</p>
                <p><strong>Contact:</strong> Available in your hospital dashboard</p>
            </div>
            
            <p>Please ensure the doctor and staff are informed about this appointment. The patient will receive a confirmation email with all the details.</p>
            
            <p>You can manage this appointment through your hospital dashboard on {{platformName}}.</p>
            
            <p>Thank you for being a valued healthcare partner.</p>
            
            <p>Best regards,<br>The {{platformName}} Team</p>
        </div>
        <div class="footer">
            <p>Manage appointments in your hospital dashboard</p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  getAdminHospitalRegistrationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>New Hospital Registration - Admin Review</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); color: white; padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .hospital-details { background: #f8f9fa; border: 1px solid #dee2e6; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .action-required { background: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .button { display: inline-block; background: #dc3545; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 5px; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; border-top: 1px solid #dee2e6; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">{{platformName}} Admin</div>
            <h1>🏥 New Hospital Registration</h1>
        </div>
        <div class="content">
            <h2>Admin Review Required</h2>
            
            <p>A new hospital has registered and is awaiting approval:</p>
            
            <div class="hospital-details">
                <h3>🏥 Hospital Information</h3>
                <p><strong>Name:</strong> {{hospitalName}}</p>
                <p><strong>Email:</strong> {{hospitalEmail}}</p>
                <p><strong>Phone:</strong> {{phone}}</p>
                <p><strong>License Number:</strong> {{licenseNumber}}</p>
                <p><strong>Registration Date:</strong> {{registrationDate}}</p>
                <p><strong>Address:</strong> {{address}}</p>
            </div>
            
            <div class="action-required">
                <h3>⚠️ Action Required</h3>
                <p>Please review the hospital's credentials and documentation before approving their registration.</p>
                <ul>
                    <li>Verify medical license and accreditation</li>
                    <li>Check hospital credentials and certifications</li>
                    <li>Review contact information and address</li>
                    <li>Approve or reject the registration request</li>
                </ul>
            </div>
            
            <div style="text-align: center;">
                <a href="{{adminPanelUrl}}" class="button">Review in Admin Panel</a>
            </div>
            
            <p><strong>Timeline:</strong> Please review this application within 2-3 business days to maintain our service standards.</p>
            
            <p>This is an automated notification from the {{platformName}} system.</p>
        </div>
        <div class="footer">
            <p>{{platformName}} Admin System</p>
            <p>&copy; {{year}} {{platformName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }
}

// Export singleton instance
const emailService = new EmailService();

module.exports = emailService;
