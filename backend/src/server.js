import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './auth/routes.js';
import alumniRoutes from './alumni/routes.js';
import jobRoutes from './jobs/routes.js';
import donationRoutes from './donations/routes.js';
import eventRoutes from './events/routes.js';
import storyRoutes from './routes/stories.js';
import debugRoutes from './routes/debug.js';

const app = express();

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true, // Allow credentials (cookies, authorization headers)
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'x-request-timestamp',
    'cache-control',
    'pragma'
  ],
  exposedHeaders: ['Authorization'],
  optionsSuccessStatus: 200 // Some legacy browsers choke on 204
};

// Middleware
app.use(cors(corsOptions));

// Handle JSON parsing errors
app.use(express.json({
  verify: (req, res, buf, encoding) => {
    try {
      if (buf && buf.length) {
        JSON.parse(buf.toString(encoding || 'utf8'));
      }
    } catch (e) {
      console.error('JSON Parse Error:', e);
      throw new Error('Invalid JSON payload');
    }
    return true;
  },
  strict: true
}));

// Health check endpoint
app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  
  // Get list of collections
  mongoose.connection.db.listCollections().toArray((err, collections) => {
    if (err) {
      return res.status(500).json({
        status: 'error',
        message: 'Failed to list collections',
        error: err.message
      });
    }
    
    res.status(200).json({
      status: 'ok',
      database: dbStatus,
      collections: collections.map(c => c.name),
      timestamp: new Date().toISOString()
    });
  });
});

// Test stories endpoint
app.get('/api/test/stories', async (req, res) => {
  try {
    const Story = mongoose.model('Story');
    const count = await Story.countDocuments();
    res.json({
      success: true,
      storyCount: count,
      sampleStories: await Story.find().limit(2).lean()
    });
  } catch (error) {
    console.error('Test stories error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/alumni', alumniRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/debug', debugRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Alumni Association Platform API',
    version: '1.0.0',
    status: 'running',
    documentation: '/api-docs' // TODO: Add API documentation
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error Stack:', err.stack);
  console.error('Error Details:', {
    message: err.message,
    name: err.name,
    code: err.code,
    keyValue: err.keyValue,
    errors: err.errors
  });
  
  // Handle specific error types
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: messages
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
      error: 'Not authorized, token failed'
    });
  }

  // Handle duplicate key errors
  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: 'Duplicate field value entered',
      error: `Duplicate value for ${Object.keys(err.keyValue)[0]}`
    });
  }

  // Default to 500 server error
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : {}
  });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/alumni_platform';

const startServer = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('Connected to MongoDB');
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  // Close server & exit process
  // server.close(() => process.exit(1));
});

// Start the server
startServer();
