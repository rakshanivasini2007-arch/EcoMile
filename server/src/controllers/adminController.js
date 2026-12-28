const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { buildTimeSeries } = require('../utils/stats');
const { KG_CO2_PER_TREE_YEAR, roundTo } = require('../utils/emissions');

async function getPlatformStats(_req, res, next) {
  try {
    const [usersCount, trips, factors, redemptionsCount] = await Promise.all([
      prisma.user.count(),
      prisma.trip.findMany({
        orderBy: { tripDate: 'asc' },
      }),
      prisma.emissionFactor.findMany({
        orderBy: [{ kgPerKm: 'desc' }, { mode: 'asc' }],
      }),
      prisma.redemption.count(),
    ]);

    let totalCo2EmittedKg = 0;
    let totalCo2SavedKg = 0;
    let totalDistanceKm = 0;
    let greenTripsCount = 0;
    const modeCounts = {};

    for (const trip of trips) {
      totalCo2EmittedKg += trip.co2EmittedKg;
      totalCo2SavedKg += trip.co2SavedKg;
      totalDistanceKm += trip.distanceKm;
      if (trip.mode !== 'car') greenTripsCount += 1;

      if (!modeCounts[trip.mode]) {
        modeCounts[trip.mode] = {
          mode: trip.mode,
          trips: 0,
          distanceKm: 0,
          co2EmittedKg: 0,
          co2SavedKg: 0,
        };
      }
      modeCounts[trip.mode].trips += 1;
      modeCounts[trip.mode].distanceKm = roundTo(
        modeCounts[trip.mode].distanceKm + trip.distanceKm,
        2
      );
      modeCounts[trip.mode].co2EmittedKg = roundTo(
        modeCounts[trip.mode].co2EmittedKg + trip.co2EmittedKg,
        2
      );
      modeCounts[trip.mode].co2SavedKg = roundTo(
        modeCounts[trip.mode].co2SavedKg + trip.co2SavedKg,
        2
      );
    }

    const factorMap = new Map(factors.map((f) => [f.mode, f]));
    const modeAdoption = Object.values(modeCounts)
      .map((item) => ({
        ...item,
        label: factorMap.get(item.mode)?.label || item.mode,
        color: factorMap.get(item.mode)?.color || '#059669',
      }))
      .sort((a, b) => b.trips - a.trips);

    const monthlyTrend = buildTimeSeries(trips, 'monthly');
    const greenAdoptionPct =
      trips.length > 0 ? roundTo((greenTripsCount / trips.length) * 100, 1) : 0;

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers: usersCount,
          totalTrips: trips.length,
          greenAdoptionPct,
          totalDistanceKm: roundTo(totalDistanceKm, 2),
          totalCo2EmittedKg: roundTo(totalCo2EmittedKg, 2),
          totalCo2SavedKg: roundTo(totalCo2SavedKg, 2),
          treesEquivalent: roundTo(totalCo2SavedKg / KG_CO2_PER_TREE_YEAR, 2),
          redemptionsCount,
        },
        modeAdoption,
        monthlyTrend,
        emissionFactors: factors,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateEmissionFactor(req, res, next) {
  try {
    const { id } = req.params;
    const { kgPerKm, costPerKmInr, label, description } = req.body;

    const existing = await prisma.emissionFactor.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Emission factor not found.', 404);
    }

    const updated = await prisma.emissionFactor.update({
      where: { id },
      data: {
        kgPerKm: kgPerKm !== undefined ? Number(kgPerKm) : existing.kgPerKm,
        costPerKmInr:
          costPerKmInr !== undefined ? Number(costPerKmInr) : existing.costPerKmInr,
        label: label !== undefined ? label.trim() : existing.label,
        description:
          description !== undefined ? description.trim() : existing.description,
      },
    });

    return res.status(200).json({
      success: true,
      message: `${updated.label} emission factor updated.`,
      data: { factor: updated },
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(_req, res, next) {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        defaultMode: true,
        ecoPoints: true,
        monthlyGoalKg: true,
        createdAt: true,
        trips: {
          select: {
            co2EmittedKg: true,
            co2SavedKg: true,
          },
        },
      },
    });

    const formatted = users.map((u) => {
      const co2EmittedKg = roundTo(
        u.trips.reduce((sum, t) => sum + t.co2EmittedKg, 0),
        2
      );
      const co2SavedKg = roundTo(
        u.trips.reduce((sum, t) => sum + t.co2SavedKg, 0),
        2
      );
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
        defaultMode: u.defaultMode,
        ecoPoints: u.ecoPoints,
        monthlyGoalKg: u.monthlyGoalKg,
        tripCount: u.trips.length,
        co2EmittedKg,
        co2SavedKg,
        createdAt: u.createdAt,
      };
    });

    return res.status(200).json({
      success: true,
      data: { users: formatted },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPlatformStats,
  updateEmissionFactor,
  listUsers,
};
