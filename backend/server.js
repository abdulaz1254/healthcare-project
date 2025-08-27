const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const fileUpload = require('express-fileupload');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');
require('dotenv').config();

// Import utilities
const logger = require('./utils/logger');
const connectDB = require('./config/database');

// Import routes
const userRoutes = require('./routes/userRoutes');
const hospitalRoutes = require('./routes/hospitalroutes');
const healthRoutes = require('./routes/healthRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const diagnosticRoutes = require('./routes/diagnosticRoutes');
const aiDoctorRoutes = require('./routes/aiDoctorRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Import middleware
const errorHandler = require('./middleware/errorHandler');
const { authenticateUser } = require('./middleware/auth');

// Import services
const geminiAI = require('./services/geminiAIService');
const aiModel = require('./services/aiModelService');
const medicalDataset = require('./services/medicalDatasetService');
const appointmentService = require('./services/appointmentService');
const notificationService = require('./services/notificationService');

const app = express();
const server = createServer(app);

// Socket.io configuration
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Make io available globally
app.set('io', io);

// Trust proxy
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://apis.google.com"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://generativelanguage.googleapis.com"]
    }
  }
}));

app.use(compression());

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'https://yourdomain.com'
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// File upload middleware
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max file size
  useTempFiles: true,
  tempFileDir: '/tmp/'
}));

// Logging
app.use(morgan('combined', {
  stream: {
    write: (message) => logger.info(message.trim())
  }
}));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Database connection
connectDB();

// Socket.io configuration
io.on('connection', (socket) => {
  logger.info(`User connected: ${socket.id}`);
  
  // Join user-specific room
  socket.on('join-user-room', (userId) => {
    socket.join(`user-${userId}`);
    logger.info(`User ${userId} joined their room`);
  });
  
  // Join hospital-specific room
  socket.on('join-hospital-room', (hospitalId) => {
    socket.join(`hospital-${hospitalId}`);
    logger.info(`Hospital ${hospitalId} joined their room`);
  });
  
  // Handle AI consultation events
  socket.on('start-consultation', async (data) => {
    try {
      const { userId, symptoms, healthData } = data;
      // Start AI consultation process
      socket.emit('consultation-started', { message: 'AI consultation initiated' });
    } catch (error) {
      socket.emit('consultation-error', { message: 'Failed to start consultation' });
    }
  });
  
  // Handle appointment booking events
  socket.on('book-appointment', async (data) => {
    try {
      const { userId, appointmentData } = data;
      // Emit to hospital
      io.to(`hospital-${appointmentData.hospitalId}`).emit('new-appointment-request', {
        userId,
        appointmentData,
        timestamp: new Date()
      });
    } catch (error) {
      socket.emit('booking-error', { message: 'Failed to process appointment booking' });
    }
  });
  
  // Health alerts
  socket.on('health-alert', (data) => {
    const { userId, alertType, healthData } = data;
    // Broadcast to relevant medical professionals
    io.emit('urgent-health-alert', {
      userId,
      alertType,
      healthData,
      timestamp: new Date()
    });
  });
  
  socket.on('disconnect', (reason) => {
    logger.info(`User disconnected: ${socket.id}, reason: ${reason}`);
  });
});

// Health check endpoint
app.get('/api/health-check', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/diagnostic', diagnosticRoutes);
app.use('/api/ai-doctor', aiDoctorRoutes);
app.use('/api/admin', adminRoutes);

// File upload endpoint
app.post('/api/upload', authenticateUser, (req, res) => {
  try {
    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({ message: 'No files were uploaded.' });
    }

    const uploadedFile = req.files.file;
    const uploadPath = path.join(__dirname, 'uploads', `${Date.now()}-${uploadedFile.name}`);

    uploadedFile.mv(uploadPath, (err) => {
      if (err) {
        return res.status(500).json({ message: 'File upload failed', error: err.message });
      }

      res.json({
        message: 'File uploaded successfully',
        filename: path.basename(uploadPath),
        path: `/uploads/${path.basename(uploadPath)}`
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error during file upload', error: error.message });
  }
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build', 'index.html'));
  });
}

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    message: 'Route not found',
    path: req.originalUrl,
    method: req.method 
  });
});

// Initialize AI services
async function initializeServices() {
  try {
    logger.info('Initializing AI services...');
    
    // Initialize Gemini AI
    await geminiAI.initializeModel();
    logger.info('Gemini AI initialized');
    
    // Initialize TensorFlow model
    await aiModel.initializeModel();
    logger.info('TensorFlow model initialized');
    
    // Load medical datasets
    await medicalDataset.initializeDatasets();
    logger.info('Medical datasets loaded');
    
    // Start periodic training
    aiModel.scheduleRetraining();
    logger.info('Model retraining scheduled');
    
    // Start appointment reminder service
    appointmentService.scheduleReminders();
    logger.info('Appointment reminders scheduled');
    
    // Initialize notification service
    await notificationService.initialize();
    logger.info('Notification service initialized');
    
    logger.info('All AI services initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize AI services:', error);
  }
}

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Initialize services after server starts
  await initializeServices();
});

// Graceful shutdown
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

function gracefulShutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);
  
  server.close(() => {
    logger.info('HTTP server closed');
    
    mongoose.connection.close(false, () => {
      logger.info('MongoDB connection closed');
      process.exit(0);
    });
  });
  
  // Force close server after 10secs
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  logger.error('Unhandled Promise Rejection:', err);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

module.exports = { app, server, io };
