const { Router } = require('express');
const reportsController = require('../controllers/reports.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

const router = Router({ mergeParams: true });

// Public route — no authentication required
router.get('/public/:projectId', reportsController.getPublicProjectReport);

// Protected routes
router.use(authenticateToken);
router.get('/projects/:projectId', reportsController.getProjectReport);

module.exports = router;
