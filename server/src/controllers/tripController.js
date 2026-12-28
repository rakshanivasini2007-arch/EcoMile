const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { calculateForTrip } = require('../utils/emissions');
const { buildCsv } = require('../utils/csv');

function buildTripWhere(userId, query) {
  const where = { userId };

  if (query.mode && query.mode !== 'all') {
    where.mode = query.mode;
  }

  if (query.startDate || query.endDate) {
    where.tripDate = {};
    if (query.startDate) {
      where.tripDate.gte = new Date(`${query.startDate}T00:00:00.000Z`);
    }
    if (query.endDate) {
      where.tripDate.lte = new Date(`${query.endDate}T23:59:59.999Z`);
    }
  }

  if (query.search && query.search.trim()) {
    const q = query.search.trim();
    where.OR = [
      { origin: { contains: q } },
      { destination: { contains: q } },
      { notes: { contains: q } },
    ];
  }

  return where;
}

async function listTrips(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const sortByAllowed = new Set([
      'tripDate',
      'distanceKm',
      'co2EmittedKg',
      'co2SavedKg',
      'ecoPointsEarned',
      'createdAt',
    ]);
    const sortBy = sortByAllowed.has(req.query.sortBy) ? req.query.sortBy : 'tripDate';
    const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc';

    const where = buildTripWhere(req.user.id, req.query);

    const [total, trips] = await Promise.all([
      prisma.trip.count({ where }),
      prisma.trip.findMany({
        where,
        orderBy: [{ [sortBy]: sortOrder }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        trips,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getTrip(req, res, next) {
  try {
    const trip = await prisma.trip.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!trip) {
      throw new AppError('Trip not found.', 404);
    }

    return res.status(200).json({
      success: true,
      data: { trip },
    });
  } catch (err) {
    return next(err);
  }
}

async function createTrip(req, res, next) {
  try {
    const { origin, destination, distanceKm, mode, tripDate, notes } = req.body;

    // Server-side authoritative calculation — ignores any client-submitted CO2 or points
    const metrics = await calculateForTrip(distanceKm, mode);
    const parsedDate = tripDate ? new Date(tripDate) : new Date();

    const result = await prisma.$transaction(async (tx) => {
      const trip = await tx.trip.create({
        data: {
          userId: req.user.id,
          origin: origin.trim(),
          destination: destination.trim(),
          distanceKm: metrics.distanceKm,
          mode,
          co2EmittedKg: metrics.co2EmittedKg,
          co2SavedKg: metrics.co2SavedKg,
          costEstimateInr: metrics.costEstimateInr,
          ecoPointsEarned: metrics.ecoPointsEarned,
          tripDate: parsedDate,
          notes: notes?.trim() || null,
        },
      });

      const updatedUser = await tx.user.update({
        where: { id: req.user.id },
        data: {
          ecoPoints: {
            increment: metrics.ecoPointsEarned,
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          ecoPoints: true,
          defaultMode: true,
          monthlyGoalKg: true,
          department: true,
        },
      });

      return { trip, updatedUser };
    });

    return res.status(201).json({
      success: true,
      data: {
        trip: result.trip,
        ecoPoints: result.updatedUser.ecoPoints,
        metrics,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateTrip(req, res, next) {
  try {
    const existing = await prisma.trip.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!existing) {
      throw new AppError('Trip not found.', 404);
    }

    const nextDistance = req.body.distanceKm ?? existing.distanceKm;
    const nextMode = req.body.mode ?? existing.mode;
    const nextDate = req.body.tripDate ? new Date(req.body.tripDate) : existing.tripDate;

    // Recalculate authoritative values server-side
    const metrics = await calculateForTrip(nextDistance, nextMode);
    const pointsDelta = metrics.ecoPointsEarned - existing.ecoPointsEarned;

    const result = await prisma.$transaction(async (tx) => {
      const trip = await tx.trip.update({
        where: { id: existing.id },
        data: {
          origin: req.body.origin !== undefined ? req.body.origin.trim() : existing.origin,
          destination:
            req.body.destination !== undefined
              ? req.body.destination.trim()
              : existing.destination,
          distanceKm: metrics.distanceKm,
          mode: nextMode,
          co2EmittedKg: metrics.co2EmittedKg,
          co2SavedKg: metrics.co2SavedKg,
          costEstimateInr: metrics.costEstimateInr,
          ecoPointsEarned: metrics.ecoPointsEarned,
          tripDate: nextDate,
          notes:
            req.body.notes !== undefined
              ? req.body.notes?.trim() || null
              : existing.notes,
        },
      });

      const currentUser = await tx.user.findUnique({
        where: { id: req.user.id },
        select: { ecoPoints: true },
      });

      const updatedPoints = Math.max(0, (currentUser?.ecoPoints || 0) + pointsDelta);
      const updatedUser = await tx.user.update({
        where: { id: req.user.id },
        data: { ecoPoints: updatedPoints },
        select: { ecoPoints: true },
      });

      return { trip, ecoPoints: updatedUser.ecoPoints };
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteTrip(req, res, next) {
  try {
    const existing = await prisma.trip.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!existing) {
      throw new AppError('Trip not found.', 404);
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.trip.delete({ where: { id: existing.id } });

      const currentUser = await tx.user.findUnique({
        where: { id: req.user.id },
        select: { ecoPoints: true },
      });

      const updatedPoints = Math.max(
        0,
        (currentUser?.ecoPoints || 0) - existing.ecoPointsEarned
      );

      const updatedUser = await tx.user.update({
        where: { id: req.user.id },
        data: { ecoPoints: updatedPoints },
        select: { ecoPoints: true },
      });

      return { ecoPoints: updatedUser.ecoPoints };
    });

    return res.status(200).json({
      success: true,
      message: 'Trip deleted successfully.',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function exportTripsCsv(req, res, next) {
  try {
    const where = buildTripWhere(req.user.id, req.query);
    const trips = await prisma.trip.findMany({
      where,
      orderBy: [{ tripDate: 'desc' }, { createdAt: 'desc' }],
    });

    const headers = [
      { key: 'tripDate', label: 'Date' },
      { key: 'origin', label: 'Origin' },
      { key: 'destination', label: 'Destination' },
      { key: 'mode', label: 'Transport Mode' },
      { key: 'distanceKm', label: 'Distance (km)' },
      { key: 'co2EmittedKg', label: 'CO2 Emitted (kg)' },
      { key: 'co2SavedKg', label: 'CO2 Saved vs Car (kg)' },
      { key: 'costEstimateInr', label: 'Estimated Cost (INR)' },
      { key: 'ecoPointsEarned', label: 'EcoPoints Earned' },
      { key: 'notes', label: 'Notes' },
    ];

    const rows = trips.map((trip) => ({
      tripDate: new Date(trip.tripDate).toISOString().split('T')[0],
      origin: trip.origin,
      destination: trip.destination,
      mode: trip.mode.toUpperCase(),
      distanceKm: trip.distanceKm.toFixed(2),
      co2EmittedKg: trip.co2EmittedKg.toFixed(3),
      co2SavedKg: trip.co2SavedKg.toFixed(3),
      costEstimateInr: (trip.costEstimateInr || 0).toFixed(2),
      ecoPointsEarned: trip.ecoPointsEarned,
      notes: trip.notes || '',
    }));

    // Append totals summary row
    const totals = trips.reduce(
      (acc, t) => {
        acc.distanceKm += t.distanceKm;
        acc.co2EmittedKg += t.co2EmittedKg;
        acc.co2SavedKg += t.co2SavedKg;
        acc.costEstimateInr += t.costEstimateInr || 0;
        acc.ecoPointsEarned += t.ecoPointsEarned;
        return acc;
      },
      { distanceKm: 0, co2EmittedKg: 0, co2SavedKg: 0, costEstimateInr: 0, ecoPointsEarned: 0 }
    );

    if (rows.length > 0) {
      rows.push({
        tripDate: 'TOTAL',
        origin: `${trips.length} trips`,
        destination: '',
        mode: '',
        distanceKm: totals.distanceKm.toFixed(2),
        co2EmittedKg: totals.co2EmittedKg.toFixed(3),
        co2SavedKg: totals.co2SavedKg.toFixed(3),
        costEstimateInr: totals.costEstimateInr.toFixed(2),
        ecoPointsEarned: totals.ecoPointsEarned,
        notes: 'EcoMile Sustainability Report',
      });
    }

    const csv = buildCsv(headers, rows);
    const filename = `ecomile-report-${new Date().toISOString().split('T')[0]}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listTrips,
  getTrip,
  createTrip,
  updateTrip,
  deleteTrip,
  exportTripsCsv,
};
