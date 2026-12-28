const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const routingController = require('../controllers/routingController');
const { VALID_MODES } = require('../utils/emissions');

const router = express.Router();

const geocodeQuerySchema = z.object({
  q: z
    .string({ required_error: 'Search query (q) is required.' })
    .trim()
    .min(2, 'Please enter at least 2 characters to search locations.')
    .max(120, 'Search query is too long.'),
  limit: z.coerce.number().int().min(1).max(10).optional().default(6),
  country: z.string().trim().min(2).max(5).optional().default('IN'),
  focusLat: z.coerce.number().min(-90).max(90).optional(),
  focusLon: z.coerce.number().min(-180).max(180).optional(),
});

const coordSchema = z.object({
  lat: z.coerce
    .number({ required_error: 'Latitude is required.' })
    .min(-90, 'Latitude must be between -90 and 90.')
    .max(90, 'Latitude must be between -90 and 90.'),
  lon: z.coerce
    .number({ required_error: 'Longitude is required.' })
    .min(-180, 'Longitude must be between -180 and 180.')
    .max(180, 'Longitude must be between -180 and 180.'),
});

const directionsBodySchema = z.object({
  origin: coordSchema,
  destination: coordSchema,
  mode: z.enum(VALID_MODES).optional().default('car'),
  profile: z
    .enum(['driving-car', 'cycling-regular', 'foot-walking'])
    .optional(),
});

// Require authenticated users so the server-side ORS API key quota is protected
router.use(authenticate);

router.get('/geocode', validate(geocodeQuerySchema, 'query'), routingController.searchLocations);
router.post('/directions', validate(directionsBodySchema), routingController.calculateRoute);

module.exports = router;
