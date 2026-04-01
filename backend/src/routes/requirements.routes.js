const { Router } = require('express');
const { body } = require('express-validator');
const requirementsController = require('../controllers/requirements.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

const router = Router({ mergeParams: true });

router.use(authenticateToken);

router.get('/', requirementsController.getRequirements);
router.get('/:id', requirementsController.getRequirement);

router.post(
  '/',
  [
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('hours')
      .isFloat({ min: 0.01 })
      .withMessage('Hours must be a positive number'),
  ],
  requirementsController.createRequirement
);

router.put(
  '/:id',
  [
    body('description').optional().trim().notEmpty(),
    body('hours').optional().isFloat({ min: 0.01 }),
  ],
  requirementsController.updateRequirement
);

router.delete('/:id', requirementsController.deleteRequirement);

module.exports = router;
