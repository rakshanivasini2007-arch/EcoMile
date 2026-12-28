const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

const router = express.Router();

const updateFactorSchema = z.object({
  kgPerKm: z.coerce
    .number()
    .min(0, 'Emission factor cannot be negative.')
    .max(5, 'Emission factor must be at most 5 kg CO2/km.')
    .optional(),
  costPerKmInr: z.coerce
    .number()
    .min(0, 'Cost per km cannot be negative.')
    .max(200, 'Cost per km must be realistic.')
    .optional(),
  label: z.string().min(2).max(50).optional(),
  description: z.string().max(180).optional(),
});

router.use(authenticate, requireRole('ADMIN'));
router.get('/stats', adminController.getPlatformStats);
router.get('/users', adminController.listUsers);
router.put(
  '/emission-factors/:id',
  validate(updateFactorSchema),
  adminController.updateEmissionFactor
);

module.exports = router;
