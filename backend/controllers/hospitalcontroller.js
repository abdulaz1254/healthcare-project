const Hospital = require('../models/Hospital');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const HealthRecord = require('../models/HealthRecord');
const { validationResult } = require('express-validator');
const { calculateDistance, generatePassword, hashPassword } = require('../utils/helpers');
const emailService = require('../services/emailService');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * Hospital Registration
 */
const registerHospital = async (req, res) => {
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
      address,
      location,
      licenseNumber,
      accreditation,
      description,
      website,
      services,
      facilities,
      emergencyServices,
      departments,
      operatingHours,
      insuranceAccepted
    } = req.body;

    // Check if hospital already exists
    const existingHospital = await Hospital.findOne({
      $or: [{ email }, { licenseNumber }]
    });

    if (existingHospital) {
      return res.status(400).json({
        success: false,
        message: 'Hospital with this email or license number already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create hospital
    const hospital = new Hospital({
      name,
      email,
      password: hashedPassword,
      contact: {
        phone,
        email,
        website: website || ''
      },
      address: {
        street: address.street,
        city: address.city,
        state: address.state,
        zipCode: address.zipCode,
        country: address.country || 'India'
      },
      location: {
        type: 'Point',
        coordinates: [location.longitude, location.latitude]
      },
      licenseNumber,
      accreditation: accreditation || [],
      description: description || '',
      services: services || [],
      facilities: facilities || [],
      hasEmergencyServices: emergencyServices || false,
      departments: departments || [],
      operatingHours: operatingHours || {
        monday: { open: '09:00', close: '18:00', isOpen: true },
        tuesday: { open: '09:00', close: '18:00', isOpen: true },
        wednesday: { open: '09:00', close: '18:00', isOpen: true },
        thursday: { open: '09:00', close: '18:00', isOpen: true },
        friday: { open: '09:00', close: '18:00', isOpen: true },
        saturday: { open: '09:00', close: '14:00', isOpen: true },
        sunday: { open: '10:00', close: '14:00', isOpen: false }
      },
      insuranceAccepted: insuranceAccepted || [],
      registrationDate: new Date(),
      status: 'pending', // Pending admin approval
      isActive: false,
      isVerified: false
    });

    await hospital.save();

    // Send verification email
    await emailService.sendHospitalRegistrationConfirmation(hospital);

    // Send notification to admin
    await emailService.notifyAdminNewHospitalRegistration(hospital);

    res.status(201).json({
      success: true,
      message: 'Hospital registration successful. Please wait for admin approval.',
      data: {
        hospitalId: hospital._id,
        name: hospital.name,
        email: hospital.email,
        status: hospital.status
      }
    });

  } catch (error) {
    console.error('Hospital registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register hospital',
      error: error.message
    });
  }
};

/**
 * Hospital Login
 */
const loginHospital = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find hospital
    const hospital = await Hospital.findOne({ email }).select('+password');
    if (!hospital) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if hospital is approved and active
    if (hospital.status !== 'approved' || !hospital.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Hospital account is not active or pending approval'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, hospital.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        hospitalId: hospital._id,
        email: hospital.email,
        type: 'hospital'
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // Update last login
    hospital.lastLogin = new Date();
    await hospital.save();

    // Remove password from response
    hospital.password = undefined;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        hospital,
        token
      }
    });

  } catch (error) {
    console.error('Hospital login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

/**
 * Get Hospital Profile
 */
const getHospitalProfile = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;

    const hospital = await Hospital.findById(hospitalId)
      .populate('doctors', 'name specialization experience rating')
      .populate('departments', 'name specializations headDoctor');

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }

    // Get hospital statistics
    const stats = await getHospitalStatistics(hospitalId);

    res.json({
      success: true,
      data: {
        hospital,
        statistics: stats
      }
    });

  } catch (error) {
    console.error('Get hospital profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get hospital profile',
      error: error.message
    });
  }
};

/**
 * Update Hospital Profile
 */
const updateHospitalProfile = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const updates = { ...req.body };

    // Remove sensitive fields from updates
    delete updates.password;
    delete updates.licenseNumber;
    delete updates.status;
    delete updates.isVerified;

    updates.lastModified = new Date();

    const hospital = await Hospital.findByIdAndUpdate(
      hospitalId,
      updates,
      { new: true, runValidators: true }
    ).populate('doctors', 'name specialization experience rating')
     .populate('departments', 'name specializations');

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }

    res.json({
      success: true,
      message: 'Hospital profile updated successfully',
      data: hospital
    });

  } catch (error) {
    console.error('Update hospital profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update hospital profile',
      error: error.message
    });
  }
};

/**
 * Add Doctor to Hospital
 */
const addDoctor = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const {
      name,
      email,
      phone,
      specialization,
      experience,
      qualifications,
      consultationFee,
      availability,
      languages,
      bio
    } = req.body;

    // Check if doctor email already exists in this hospital
    const hospital = await Hospital.findById(hospitalId);
    const existingDoctor = hospital.doctors.find(doc => doc.email === email);
    
    if (existingDoctor) {
      return res.status(400).json({
        success: false,
        message: 'Doctor with this email already exists in hospital'
      });
    }

    // Generate temporary password for doctor
    const tempPassword = generatePassword();
    const hashedPassword = await hashPassword(tempPassword);

    const doctorData = {
      name,
      email,
      phone,
      specialization,
      experience: experience || 0,
      qualifications: qualifications || [],
      consultationFee: consultationFee || 0,
      availability: availability || {
        monday: { isAvailable: true, slots: [] },
        tuesday: { isAvailable: true, slots: [] },
        wednesday: { isAvailable: true, slots: [] },
        thursday: { isAvailable: true, slots: [] },
        friday: { isAvailable: true, slots: [] },
        saturday: { isAvailable: true, slots: [] },
        sunday: { isAvailable: false, slots: [] }
      },
      languages: languages || ['English'],
      bio: bio || '',
      joinedDate: new Date(),
      isActive: true,
      tempPassword: hashedPassword
    };

    // Add doctor to hospital
    hospital.doctors.push(doctorData);
    await hospital.save();

    // Send credentials to doctor
    await emailService.sendDoctorCredentials({
      name,
      email,
      hospitalName: hospital.name,
      tempPassword
    });

    const addedDoctor = hospital.doctors[hospital.doctors.length - 1];

    res.status(201).json({
      success: true,
      message: 'Doctor added successfully',
      data: addedDoctor
    });

  } catch (error) {
    console.error('Add doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add doctor',
      error: error.message
    });
  }
};

/**
 * Update Doctor Information
 */
const updateDoctor = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const { doctorId } = req.params;
    const updates = { ...req.body };

    const hospital = await Hospital.findById(hospitalId);
    const doctor = hospital.doctors.id(doctorId);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Update doctor fields
    Object.keys(updates).forEach(key => {
      if (key !== 'tempPassword' && updates[key] !== undefined) {
        doctor[key] = updates[key];
      }
    });

    doctor.lastModified = new Date();
    await hospital.save();

    res.json({
      success: true,
      message: 'Doctor information updated successfully',
      data: doctor
    });

  } catch (error) {
    console.error('Update doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update doctor information',
      error: error.message
    });
  }
};

/**
 * Remove Doctor from Hospital
 */
const removeDoctor = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const { doctorId } = req.params;

    const hospital = await Hospital.findById(hospitalId);
    const doctor = hospital.doctors.id(doctorId);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Check for pending appointments
    const pendingAppointments = await Appointment.countDocuments({
      hospitalId,
      doctorId,
      status: { $in: ['scheduled', 'confirmed'] },
      appointmentDate: { $gte: new Date() }
    });

    if (pendingAppointments > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot remove doctor with ${pendingAppointments} pending appointments`
      });
    }

    // Soft delete - mark as inactive instead of removing
    doctor.isActive = false;
    doctor.removedDate = new Date();
    await hospital.save();

    res.json({
      success: true,
      message: 'Doctor removed successfully'
    });

  } catch (error) {
    console.error('Remove doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove doctor',
      error: error.message
    });
  }
};

/**
 * Add Department to Hospital
 */
const addDepartment = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const {
      name,
      description,
      specializations,
      headDoctor,
      services,
      facilities,
      contactPhone
    } = req.body;

    const hospital = await Hospital.findById(hospitalId);

    // Check if department already exists
    const existingDepartment = hospital.departments.find(dept => dept.name === name);
    if (existingDepartment) {
      return res.status(400).json({
        success: false,
        message: 'Department with this name already exists'
      });
    }

    const departmentData = {
      name,
      description: description || '',
      specializations: specializations || [],
      headDoctor: headDoctor || null,
      services: services || [],
      facilities: facilities || [],
      contactPhone: contactPhone || hospital.contact.phone,
      establishedDate: new Date(),
      isActive: true
    };

    hospital.departments.push(departmentData);
    await hospital.save();

    const addedDepartment = hospital.departments[hospital.departments.length - 1];

    res.status(201).json({
      success: true,
      message: 'Department added successfully',
      data: addedDepartment
    });

  } catch (error) {
    console.error('Add department error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add department',
      error: error.message
    });
  }
};

/**
 * Update Department
 */
const updateDepartment = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const { departmentId } = req.params;
    const updates = { ...req.body };

    const hospital = await Hospital.findById(hospitalId);
    const department = hospital.departments.id(departmentId);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    // Update department fields
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        department[key] = updates[key];
      }
    });

    department.lastModified = new Date();
    await hospital.save();

    res.json({
      success: true,
      message: 'Department updated successfully',
      data: department
    });

  } catch (error) {
    console.error('Update department error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update department',
      error: error.message
    });
  }
};

/**
 * Get Hospital Dashboard Data
 */
const getHospitalDashboard = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const { period = '30d' } = req.query;

    // Get date filter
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

    // Get appointment statistics
    const appointmentStats = await Appointment.aggregate([
      { $match: { hospitalId: hospitalId, bookingDate: dateFilter } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          scheduled: { $sum: { $cond: [{ $eq: ['$status', 'scheduled'] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }
        }
      }
    ]);

    // Get daily appointment trends
    const appointmentTrends = await Appointment.aggregate([
      { $match: { hospitalId: hospitalId, bookingDate: dateFilter } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Get department-wise appointment distribution
    const departmentStats = await Appointment.aggregate([
      { $match: { hospitalId: hospitalId, bookingDate: dateFilter } },
      {
        $lookup: {
          from: 'hospitals',
          localField: 'hospitalId',
          foreignField: '_id',
          as: 'hospital'
        }
      },
      {
        $group: {
          _id: '$departmentId',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent appointments
    const recentAppointments = await Appointment.find({
      hospitalId: hospitalId
    })
    .populate('userId', 'name email phone')
    .populate('doctorId', 'name specialization')
    .sort({ bookingDate: -1 })
    .limit(10);

    // Get top performing doctors
    const doctorStats = await Appointment.aggregate([
      { 
        $match: { 
          hospitalId: hospitalId, 
          bookingDate: dateFilter,
          status: 'completed' 
        } 
      },
      {
        $group: {
          _id: '$doctorId',
          appointmentCount: { $sum: 1 },
          avgRating: { $avg: '$rating' }
        }
      },
      { $sort: { appointmentCount: -1 } },
      { $limit: 5 }
    ]);

    // Get hospital statistics
    const hospital = await Hospital.findById(hospitalId);
    
    res.json({
      success: true,
      data: {
        overview: {
          totalDoctors: hospital.doctors.filter(doc => doc.isActive).length,
          totalDepartments: hospital.departments.filter(dept => dept.isActive).length,
          totalAppointments: appointmentStats[0]?.total || 0,
          hospitalRating: hospital.rating || 0
        },
        appointmentStats: appointmentStats[0] || {
          total: 0,
          scheduled: 0,
          completed: 0,
          cancelled: 0
        },
        trends: {
          appointments: appointmentTrends,
          departments: departmentStats
        },
        recentAppointments,
        topDoctors: doctorStats,
        period
      }
    });

  } catch (error) {
    console.error('Get hospital dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard data',
      error: error.message
    });
  }
};

/**
 * Search Hospitals (Public)
 */
const searchHospitals = async (req, res) => {
  try {
    const {
      query,
      location,
      specialization,
      services,
      rating,
      radius = 50,
      page = 1,
      limit = 20
    } = req.query;

    let searchQuery = {
      status: 'approved',
      isActive: true
    };

    // Text search
    if (query) {
      searchQuery.$or = [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { 'address.city': { $regex: query, $options: 'i' } }
      ];
    }

    // Location-based search
    if (location) {
      const [lat, lng] = location.split(',').map(parseFloat);
      searchQuery.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      };
    }

    // Specialization filter
    if (specialization) {
      searchQuery['departments.specializations'] = { $in: [specialization] };
    }

    // Services filter
    if (services) {
      const serviceArray = services.split(',');
      searchQuery.services = { $in: serviceArray };
    }

    // Rating filter
    if (rating) {
      searchQuery.rating = { $gte: parseFloat(rating) };
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      populate: [
        { path: 'doctors', select: 'name specialization experience rating' },
        { path: 'departments', select: 'name specializations' }
      ],
      select: '-password -tempPassword',
      sort: location ? {} : { rating: -1, name: 1 }
    };

    const hospitals = await Hospital.paginate(searchQuery, options);

    // Add distance calculation if location provided
    if (location) {
      const [lat, lng] = location.split(',').map(parseFloat);
      hospitals.docs = hospitals.docs.map(hospital => {
        const distance = calculateDistance(
          lat, lng,
          hospital.location.coordinates[1],
          hospital.location.coordinates[0]
        );
        return {
          ...hospital.toObject(),
          distance: Math.round(distance * 100) / 100
        };
      });
    }

    res.json({
      success: true,
      data: hospitals
    });

  } catch (error) {
    console.error('Search hospitals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search hospitals',
      error: error.message
    });
  }
};

/**
 * Get Hospital Details (Public)
 */
const getHospitalDetails = async (req, res) => {
  try {
    const { hospitalId } = req.params;

    const hospital = await Hospital.findOne({
      _id: hospitalId,
      status: 'approved',
      isActive: true
    })
    .populate('doctors', 'name specialization experience rating qualifications consultationFee')
    .populate('departments', 'name description specializations services')
    .select('-password -tempPassword');

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }

    // Get hospital statistics (public info only)
    const stats = await getPublicHospitalStatistics(hospitalId);

    // Get recent reviews/ratings
    const reviews = await getHospitalReviews(hospitalId);

    res.json({
      success: true,
      data: {
        hospital,
        statistics: stats,
        reviews
      }
    });

  } catch (error) {
    console.error('Get hospital details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get hospital details',
      error: error.message
    });
  }
};

/**
 * Update Hospital Operating Hours
 */
const updateOperatingHours = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const { operatingHours } = req.body;

    const hospital = await Hospital.findByIdAndUpdate(
      hospitalId,
      { 
        operatingHours,
        lastModified: new Date()
      },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Operating hours updated successfully',
      data: { operatingHours: hospital.operatingHours }
    });

  } catch (error) {
    console.error('Update operating hours error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update operating hours',
      error: error.message
    });
  }
};

/**
 * Get Patient Records (for hospital staff)
 */
const getPatientRecords = async (req, res) => {
  try {
    const hospitalId = req.hospital.id;
    const { patientId, search, page = 1, limit = 20 } = req.query;

    let query = {};

    if (patientId) {
      query.userId = patientId;
    }

    if (search) {
      // Get user IDs matching search criteria
      const users = await User.find({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');

      query.userId = { $in: users.map(user => user._id) };
    }

    // Get appointments for this hospital to identify patients
    const appointments = await Appointment.find({ 
      hospitalId: hospitalId,
      status: { $in: ['completed', 'scheduled'] }
    }).distinct('userId');

    query.userId = query.userId ? 
      { $in: query.userId.$in?.filter(id => appointments.includes(id)) || [query.userId] } :
      { $in: appointments };

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      populate: {
        path: 'userId',
        select: 'name email phone age gender'
      },
      sort: { recordDate: -1 }
    };

    const healthRecords = await HealthRecord.paginate(query, options);

    res.json({
      success: true,
      data: healthRecords
    });

  } catch (error) {
    console.error('Get patient records error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get patient records',
      error: error.message
    });
  }
};

// Helper Functions
const getHospitalStatistics = async (hospitalId) => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const stats = await Appointment.aggregate([
    { $match: { hospitalId: hospitalId } },
    {
      $group: {
        _id: null,
        totalAppointments: { $sum: 1 },
        completedAppointments: { 
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } 
        },
        cancelledAppointments: { 
          $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } 
        },
        recentAppointments: {
          $sum: { $cond: [{ $gte: ['$bookingDate', thirtyDaysAgo] }, 1, 0] }
        }
      }
    }
  ]);

  return stats[0] || {
    totalAppointments: 0,
    completedAppointments: 0,
    cancelledAppointments: 0,
    recentAppointments: 0
  };
};

const getPublicHospitalStatistics = async (hospitalId) => {
  const stats = await Appointment.aggregate([
    { $match: { hospitalId: hospitalId, status: 'completed' } },
    {
      $group: {
        _id: null,
        totalCompletedAppointments: { $sum: 1 },
        averageRating: { $avg: '$rating' }
      }
    }
  ]);

  return stats[0] || {
    totalCompletedAppointments: 0,
    averageRating: 0
  };
};

const getHospitalReviews = async (hospitalId) => {
  return await Appointment.find({
    hospitalId: hospitalId,
    status: 'completed',
    rating: { $exists: true },
    review: { $exists: true, $ne: '' }
  })
  .populate('userId', 'name')
  .select('rating review consultationDate userId')
  .sort({ consultationDate: -1 })
  .limit(5);
};

module.exports = {
  registerHospital,
  loginHospital,
  getHospitalProfile,
  updateHospitalProfile,
  addDoctor,
  updateDoctor,
  removeDoctor,
  addDepartment,
  updateDepartment,
  getHospitalDashboard,
  searchHospitals,
  getHospitalDetails,
  updateOperatingHours,
  getPatientRecords
};
