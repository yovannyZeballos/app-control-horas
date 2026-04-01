// dotenv loaded in server.js before this module is required
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const projectsRoutes = require('./routes/projects.routes');
const requirementsRoutes = require('./routes/requirements.routes');
const hourBagsRoutes = require('./routes/hourBags.routes');
const reportsRoutes = require('./routes/reports.routes');
const { errorHandler } = require('./middleware/error.middleware');

// Initialize passport configuration
const passport = require('./config/passport');

const app = express();

// Security (relax CSP to allow Google OAuth redirects)
app.use(helmet({
  contentSecurityPolicy: false,
}));

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:4200',
    credentials: true,
  })
);

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Passport (required even for session-less JWT flow)
app.use(passport.initialize());

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/projects/:projectId/requirements', requirementsRoutes);
app.use('/api/projects/:projectId/hour-bags', hourBagsRoutes);
app.use('/api/reports', reportsRoutes);

// 404
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler (must be last)
app.use(errorHandler);

module.exports = app;
