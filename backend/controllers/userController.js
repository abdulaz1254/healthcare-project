const User = require('../models/User');
const HealthRecord = require('../models/HealthRecord');
const Appointment = require('../models/Appointment');
const Hospital = require('../models/Hospital');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const emailService = require('../services/emailService');
const geminiAIService = require('../services/geminiAIService');
const { calculateAge, generateHealthScore } = require('../utils/helpers');

/**
 * User Registration
 */
const registerUser = async (req, res) => {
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
      name,
      email,
      password,
      phone,
      dateOfBirth,
      gender,
      address,
      emergencyContact,
      medicalHistory,
      allergies,
      medications,
      bloodType,
      height,
      weight
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { phone }]
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or phone number already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Calculate age
    const age = calculateAge(new Date(dateOfBirth));

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      phone,
      dateOfBirth: new Date(dateOfBirth),
      age,
      gender,
      address: {
        street: address?.street || '',
        city: address?.city || '',
        state: address?.state || '',
        zipCode: address?.zipCode || '',
        country: address?.country || 'India'
      },
      emergencyContact: {
        name: emergencyContact?.name || '',
        phone: emergencyContact?.phone || '',
        relationship: emergencyContact?.relationship || ''
      },
      medicalHistory: medicalHistory || [],
      allergies: allergies || [],
      currentMedications: medications || [],
      bloodType: bloodType || '',
      physicalAttributes: {
        height: height || 0,
        weight: weight || 0
      },
      registrationDate: new Date(),
      isActive: true,
      isVerified: false
    });

    await user.save();

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    user.verificationToken = verificationToken;
    user.verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    await user.save();

    // Send verification email
    await emailService.sendEmailVerification(user, verificationToken);

    // Create initial health record if basic info provided
    if (height && weight) {
      const initialHealthRecord = new HealthRecord({
        userId: user._id,
        recordDate: new Date(),
        vitals: {
          height: { value: height, unit: 'cm' },
          weight: { value: weight, unit: 'kg' },
          bmi: {
            value: (weight / Math.pow(height / 100, 2)).toFixed(1),
            category: getBMICategory((weight / Math.pow(height / 100, 2)).toFixed(1))
          }
        },
        deviceSource: 'registration',
        status: 'active'
      });

      await initialHealthRecord.save();
    }

    // Remove password from response
    user.password = undefined;
    user.verificationToken = undefined;

    res.status(201).json({
      success: true,
      message: 'User registration successful. Please check your email for verification.',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          isVerified: user.isVerified
        }
      }
    });

  } catch (error) {
    console.error('User registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register user',
      error: error.message
    });
  }
};

/**
 * User Login
 */
const loginUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { email, password, rememberMe } = req.body;

    // Find user with password
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate JWT token
    const tokenExpiry = rememberMe ? '30d' : '24h';
    const token = jwt.sign(
      {
        userId: user._id,
        email: user.email,
        type: 'user'
      },
      process.env.JWT_SECRET,
      { expiresIn: tokenExpiry }
    );

    // Update last login
    user.lastLogin = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    // Get user's health summary
    const healthSummary = await getUserHealthSummary(user._id);

    // Remove password from response
    user.password = undefined;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token,
        healthSummary
      }
    });

  } catch (error) {
    console.error('User login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

/**
 * Get User Profile
 */
const getUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get latest health record
    const latestHealthRecord = await HealthRecord.findOne({
      userId,
      status: 'active'
    }).sort({ recordDate: -1 });

    // Get recent appointments
    const recentAppointments = await Appointment.find({
      userId,
      status: { $in: ['scheduled', 'completed', 'confirmed'] }
    })
    .populate('hospitalId', 'name address contact')
    .populate('doctorId', 'name specialization')
    .sort({ appointmentDate: -1 })
    .limit(5);

    // Calculate profile completion percentage
    const profileCompletion = calculateProfileCompletion(user);

    res.json({
      success: true,
      data: {
        user,
        latestHealthRecord,
        recentAppointments,
        profileCompletion
      }
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user profile',
      error: error.message
    });
  }
};

/**
 * Update User Profile
 */
const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const updates = { ...req.body };

    // Remove sensitive fields from updates
    delete updates.password;
    delete updates.email; // Email changes should be handled separately
    delete updates.isVerified;
    delete updates.registrationDate;

    // Update age if date of birth is updated
    if (updates.dateOfBirth) {
      updates.age = calculateAge(new Date(updates.dateOfBirth));
    }

    updates.lastModified = new Date();

    const user = await User.findByIdAndUpdate(
      userId,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });

  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: error.message
    });
  }
};

/**
 * Change Password
 */
const changePassword = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);
    user.password = hashedNewPassword;
    user.passwordChangedAt = new Date();
    await user.save();

    // Send password change notification email
    await emailService.sendPasswordChangeNotification(user);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password',
      error: error.message
    });
  }
};

/**
 * Forgot Password
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if email exists or not
      return res.json({
        success: true,
        message: 'If email exists, password reset instructions have been sent'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await user.save();

    // Send reset email
    await emailService.sendPasswordResetEmail(user, resetToken);

    res.json({
      success: true,
      message: 'Password reset instructions sent to your email'
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process password reset request',
      error: error.message
    });
  }
};

/**
 * Reset Password
 */
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token and new password are required'
      });
    }

    // Hash token and find user
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpiry: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }

    // Update password
    user.password = await bcrypt.hash(newPassword, 12);
    user.passwordResetToken = undefined;
    user.passwordResetExpiry = undefined;
    user.passwordChangedAt = new Date();
    await user.save();

    // Send confirmation email
    await emailService.sendPasswordResetConfirmation(user);

    res.json({
      success: true,
      message: 'Password reset successful'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password',
      error: error.message
    });
  }
};

/**
 * Verify Email
 */
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({
      verificationToken: token,
      verificationTokenExpiry: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification token'
      });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiry = undefined;
    user.verifiedAt = new Date();
    await user.save();

    // Send welcome email
    await emailService.sendWelcomeEmail(user);

    res.json({
      success: true,
      message: 'Email verified successfully'
    });

  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Email verification failed',
      error: error.message
    });
  }
};

/**
 * Resend Email Verification
 */
const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'Email is already verified'
      });
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    user.verificationToken = verificationToken;
    user.verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    await user.save();

    // Send verification email
    await emailService.sendEmailVerification(user, verificationToken);

    res.json({
      success: true,
      message: 'Verification email sent'
    });

  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend verification email',
      error: error.message
    });
  }
};

/**
 * Get User Dashboard
 */
const getUserDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user basic info
    const user = await User.findById(userId).select('-password');

    // Get health summary
    const healthSummary = await getUserHealthSummary(userId);

    // Get upcoming appointments
    const upcomingAppointments = await Appointment.find({
      userId,
      status: { $in: ['scheduled', 'confirmed'] },
      appointmentDate: { $gte: new Date() }
    })
    .populate('hospitalId', 'name address contact')
    .populate('doctorId', 'name specialization')
    .sort({ appointmentDate: 1 })
    .limit(5);

    // Get health trends (last 30 days)
    const healthTrends = await getHealthTrends(userId, 30);

    // Get AI health insights
    const aiInsights = await geminiAIService.getUserHealthInsights(userId);

    // Get recent activities
    const recentActivities = await getRecentActivities(userId);

    // Get health alerts/recommendations
    const healthAlerts = await getHealthAlerts(userId);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          age: user.age,
          gender: user.gender,
          isVerified: user.isVerified
        },
        healthSummary,
        upcomingAppointments,
        healthTrends,
        aiInsights,
        recentActivities,
        healthAlerts
      }
    });

  } catch (error) {
    console.error('Get user dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard data',
      error: error.message
    });
  }
};

/**
 * Update Health Goals
 */
const updateHealthGoals = async (req, res) => {
  try {
    const userId = req.user.id;
    const { healthGoals } = req.body;

    if (!healthGoals || !Array.isArray(healthGoals)) {
      return res.status(400).json({
        success: false,
        message: 'Valid health goals array is required'
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { 
        healthGoals,
        lastModified: new Date()
      },
      { new: true, runValidators: true }
    ).select('-password');

    // Generate AI recommendations for goals
    const goalRecommendations = await geminiAIService.generateGoalRecommendations(
      healthGoals,
      userId
    );

    res.json({
      success: true,
      message: 'Health goals updated successfully',
      data: {
        healthGoals: user.healthGoals,
        recommendations: goalRecommendations
      }
    });

  } catch (error) {
    console.error('Update health goals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update health goals',
      error: error.message
    });
  }
};

/**
 * Update Preferences
 */
const updatePreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const { preferences } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { 
        preferences: {
          ...preferences,
          updatedAt: new Date()
        },
        lastModified: new Date()
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Preferences updated successfully',
      data: { preferences: user.preferences }
    });

  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update preferences',
      error: error.message
    });
  }
};

/**
 * Delete User Account
 */
const deleteUserAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const { password, reason } = req.body;

    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Password is incorrect'
      });
    }

    // Check for pending appointments
    const pendingAppointments = await Appointment.countDocuments({
      userId,
      status: { $in: ['scheduled', 'confirmed'] },
      appointmentDate: { $gte: new Date() }
    });

    if (pendingAppointments > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete account with ${pendingAppointments} pending appointments. Please cancel them first.`
      });
    }

    // Soft delete - deactivate account
    user.isActive = false;
    user.deletedAt = new Date();
    user.deletionReason = reason || '';
    await user.save();

    // Send account deletion confirmation
    await emailService.sendAccountDeletionConfirmation(user);

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });

  } catch (error) {
    console.error('Delete user account error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete account',
      error: error.message
    });
  }
};

/**
 * Get User Statistics
 */
const getUserStatistics = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get health records count
    const healthRecordsCount = await HealthRecord.countDocuments({
      userId,
      status: 'active'
    });

    // Get appointments statistics
    const appointmentStats = await Appointment.aggregate([
      { $match: { userId: userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          scheduled: { $sum: { $cond: [{ $eq: ['$status', 'scheduled'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }
        }
      }
    ]);

    // Get health score trends (last 6 months)
    const healthScoreTrends = await HealthRecord.aggregate([
      {
        $match: {
          userId: userId,
          status: 'active',
          recordDate: { $gte: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$recordDate' },
            month: { $month: '$recordDate' }
          },
          avgHealthScore: { $avg: '$healthScore' },
          recordCount: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Get most visited hospitals
    const visitedHospitals = await Appointment.aggregate([
      { $match: { userId: userId, status: 'completed' } },
      { $group: { _id: '$hospitalId', visitCount: { $sum: 1 } } },
      { $lookup: { from: 'hospitals', localField: '_id', foreignField: '_id', as: 'hospital' } },
      { $sort: { visitCount: -1 } },
      { $limit: 5 }
    ]);

    const stats = {
      healthRecordsCount,
      appointments: appointmentStats[0] || {
        total: 0,
        completed: 0,
        scheduled: 0,
        cancelled: 0
      },
      healthScoreTrends,
      visitedHospitals,
      accountAge: Math.floor((new Date() - req.user.registrationDate) / (1000 * 60 * 60 * 24))
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Get user statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user statistics',
      error: error.message
    });
  }
};

// Helper Functions
const getBMICategory = (bmi) => {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

const calculateProfileCompletion = (user) => {
  const fields = [
    'name', 'email', 'phone', 'dateOfBirth', 'gender',
    'address.city', 'address.state', 'bloodType',
    'physicalAttributes.height', 'physicalAttributes.weight'
  ];

  const completedFields = fields.filter(field => {
    const fieldPath = field.split('.');
    let value = user;
    for (const path of fieldPath) {
      value = value?.[path];
    }
    return value && value !== '';
  });

  return Math.round((completedFields.length / fields.length) * 100);
};

const getUserHealthSummary = async (userId) => {
  const latestRecord = await HealthRecord.findOne({
    userId,
    status: 'active'
  }).sort({ recordDate: -1 });

  if (!latestRecord) {
    return {
      hasData: false,
      message: 'No health records found'
    };
  }

  return {
    hasData: true,
    lastRecordDate: latestRecord.recordDate,
    healthScore: latestRecord.healthScore,
    vitals: latestRecord.vitals,
    riskLevel: latestRecord.aiAnalysis?.riskLevel || 'low',
    alerts: latestRecord.aiAnalysis?.alerts || []
  };
};

const getHealthTrends = async (userId, days) => {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  
  const records = await HealthRecord.find({
    userId,
    status: 'active',
    recordDate: { $gte: startDate }
  }).sort({ recordDate: 1 });

  const trends = {
    bloodPressure: [],
    heartRate: [],
    weight: [],
    healthScore: []
  };

  records.forEach(record => {
    const date = record.recordDate.toISOString().split('T')[0];
    
    if (record.vitals.bloodPressure?.systolic) {
      trends.bloodPressure.push({
        date,
        systolic: record.vitals.bloodPressure.systolic,
        diastolic: record.vitals.bloodPressure.diastolic
      });
    }
    
    if (record.vitals.heartRate?.value) {
      trends.heartRate.push({
        date,
        value: record.vitals.heartRate.value
      });
    }
    
    if (record.vitals.weight?.value) {
      trends.weight.push({
        date,
        value: record.vitals.weight.value
      });
    }
    
    if (record.healthScore) {
      trends.healthScore.push({
        date,
        score: record.healthScore
      });
    }
  });

  return trends;
};

const getRecentActivities = async (userId) => {
  const activities = [];

  // Recent health records
  const recentRecords = await HealthRecord.find({
    userId,
    status: 'active'
  }).sort({ recordDate: -1 }).limit(3);

  recentRecords.forEach(record => {
    activities.push({
      type: 'health_record',
      title: 'Health data recorded',
      description: `Blood pressure: ${record.vitals.bloodPressure?.systolic}/${record.vitals.bloodPressure?.diastolic} mmHg`,
      date: record.recordDate,
      icon: 'health'
    });
  });

  // Recent appointments
  const recentAppointments = await Appointment.find({
    userId
  })
  .populate('hospitalId', 'name')
  .populate('doctorId', 'name')
  .sort({ bookingDate: -1 })
  .limit(3);

  recentAppointments.forEach(appointment => {
    activities.push({
      type: 'appointment',
      title: `Appointment ${appointment.status}`,
      description: `Dr. ${appointment.doctorId?.name} at ${appointment.hospitalId?.name}`,
      date: appointment.appointmentDate,
      icon: 'calendar'
    });
  });

  // Sort by date
  return activities.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
};

const getHealthAlerts = async (userId) => {
  const alerts = [];
  
  // Get latest health record
  const latestRecord = await HealthRecord.findOne({
    userId,
    status: 'active'
  }).sort({ recordDate: -1 });

  if (!latestRecord) return alerts;

  // Check for high blood pressure
  if (latestRecord.vitals.bloodPressure?.systolic > 140) {
    alerts.push({
      type: 'warning',
      title: 'High Blood Pressure',
      message: 'Your latest blood pressure reading is elevated. Consider consulting a doctor.',
      priority: 'high',
      date: latestRecord.recordDate
    });
  }

  // Check for low health score
  if (latestRecord.healthScore < 60) {
    alerts.push({
      type: 'info',
      title: 'Health Score Alert',
      message: 'Your health score has decreased. Review your recent activities and consider lifestyle changes.',
      priority: 'medium',
      date: latestRecord.recordDate
    });
  }

  // Add AI analysis alerts
  if (latestRecord.aiAnalysis?.alerts) {
    latestRecord.aiAnalysis.alerts.forEach(alert => {
      alerts.push({
        type: 'ai_insight',
        title: 'AI Health Insight',
        message: alert,
        priority: 'medium',
        date: latestRecord.recordDate
      });
    });
  }

  return alerts;
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  getUserDashboard,
  updateHealthGoals,
  updatePreferences,
  deleteUserAccount,
  getUserStatistics
};
