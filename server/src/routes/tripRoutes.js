const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const tripController = require('../controllers/tripController');
const { VALID_MODES } = require('../utils/emissions');

const router = express.Router();

const createTripSchema = z.object({
  origin: z.string().min(2, 'Origin location is required.').max(120),
  destination: z.string().min(2, 'Destination location is required.').max(120),
  distanceKm: z.coerce
    .number()
    .positive('Distance must be greater than 0 km.')
    .max(2000, 'Distance cannot exceed 2000 km per trip.'),
  mode: z.enum(VALID_MODES, {
    errorMap: () => ({ message: 'Please select a valid transport mode.' }),
  }),
  tripDate: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid trip date.')
    .optional(),
  notes: z.string().max(400).optional().nullable(),
});

const updateTripSchema = createTripSchema.partial();

router.use(authenticate);

router.get('/export', tripController.exportTripsCsv);
router.get('/', tripController.listTrips);
router.post('/', validate(createTripSchema), tripController.createTrip);
router.get('/:id', tripController.getTrip);
router.put('/:id', validate(updateTripSchema), tripController.updateTrip);
router.delete('/:id', tripController.deleteTrip);

module.exports = router;
