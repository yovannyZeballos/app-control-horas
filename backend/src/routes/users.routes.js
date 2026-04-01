const { Router } = require('express');
const { body } = require('express-validator');
const usersController = require('../controllers/users.controller');
const { authenticateToken } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/roles.middleware');

const router = Router();

router.use(authenticateToken, requireAdmin);

router.get('/', usersController.getUsers);
router.get('/:id', usersController.getUser);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
  ],
  usersController.createUser
);

router.put(
  '/:id',
  [
    body('email').optional().isEmail().normalizeEmail(),
    body('password').optional().isLength({ min: 8 }),
  ],
  usersController.updateUser
);

router.delete('/:id', usersController.deleteUser);

module.exports = router;
