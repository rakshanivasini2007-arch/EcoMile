const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const userController = require('../controllers/userController');
const { VALID_MODES } = require('../utils/emissions');

const router = express.Router();

const updateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.').max(80).optional(),
  defaultMode: z.enum(VALID_MODES).optional(),
  monthlyGoalKg: z.coerce
    .number()
    .min(1, 'Monthly goal must be at least 1 kg.')
    .max(2000, 'Monthly goal cannot exceed 2000 kg.')
    .optional(),
  department: z.string().min(2).max(60).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters.')
    .max(100),
});

router.use(authenticate);
router.get('/profile', userController.getProfile);
router.put('/profile', validate(updateProfileSchema), userController.updateProfile);
router.put('/password', validate(changePasswordSchema), userController.changePassword);
router.delete('/trips', userController.clearTrips);

module.exports = router;
