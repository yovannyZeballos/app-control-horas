const { Router } = require('express');
const { body } = require('express-validator');
const hourBagsController = require('../controllers/hourBags.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

const router = Router({ mergeParams: true });

router.use(authenticateToken);

router.get('/', hourBagsController.getHourBags);
router.get('/:id', hourBagsController.getHourBag);

router.post(
  '/',
  [
    body('totalHours')
      .isFloat({ min: 0.01 })
      .withMessage('Total hours must be a positive number'),
    body('hourlyRate')
      .isFloat({ min: 0 })
      .withMessage('Hourly rate must be a non-negative number'),
  ],
  hourBagsController.createHourBag
);

router.put(
  '/:id',
  [
    body('totalHours').optional().isFloat({ min: 0.01 }),
    body('hourlyRate').optional().isFloat({ min: 0 }),
  ],
  hourBagsController.updateHourBag
);

router.delete('/:id', hourBagsController.deleteHourBag);

module.exports = router;
