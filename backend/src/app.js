const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const childRoutes = require('./routes/childRoutes');
const measurementRoutes = require('./routes/measurementRoutes');
const referralRoutes = require('./routes/referralRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const centreUserRoutes = require('./routes/centreUserRoutes');
const taskNotificationRoutes = require('./routes/taskNotificationRoutes');

const app = express();

// Global Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Mount API v1 Routes according to SUPOSHIT Specification
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/children', childRoutes);
app.use('/api/v1/measurements', measurementRoutes);
app.use('/api/v1/referrals', referralRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1', centreUserRoutes); // /users & /centres
app.use('/api/v1', taskNotificationRoutes); // /followups & /notifications

// Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
