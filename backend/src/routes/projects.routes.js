const { Router } = require('express');
const { body } = require('express-validator');
const projectsController = require('../controllers/projects.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

const router = Router();

router.use(authenticateToken);

router.get('/', projectsController.getProjects);
router.get('/:id', projectsController.getProject);

router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Project name is required')],
  projectsController.createProject
);

router.put(
  '/:id',
  [body('name').optional().trim().notEmpty()],
  projectsController.updateProject
);

router.delete('/:id', projectsController.deleteProject);

module.exports = router;
