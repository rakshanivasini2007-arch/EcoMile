const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const emissionFactorController = require('../controllers/emissionFactorController');

const router = express.Router();

const compareSchema = z.object({
  distanceKm: z.coerce
    .number()
    .positive('Distance must be greater than 0 km.')
    .max(2000, 'Distance cannot exceed 2000 km.'),
});

router.get('/', emissionFactorController.listFactors);
router.post('/compare', validate(compareSchema), emissionFactorController.compareRoutes);

module.exports = router;
