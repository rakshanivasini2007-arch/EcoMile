const prisma = require('../config/prisma');
const { summarizeTrips, buildTimeSeries } = require('../utils/stats');
const { roundTo } = require('../utils/emissions');

async function getSummary(req, res, next) {
  try {
    const [trips, factors] = await Promise.all([
      prisma.trip.findMany({
        where: { userId: req.user.id },
        orderBy: [{ tripDate: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.emissionFactor.findMany(),
    ]);

    const summary = summarizeTrips(trips);
    const factorMap = new Map(factors.map((f) => [f.mode, f]));

    // Current calendar month progress toward monthlyGoalKg
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyTrips = trips.filter((t) => new Date(t.tripDate) >= monthStart);
    const monthlyCo2EmittedKg = roundTo(
      monthlyTrips.reduce((sum, t) => sum + t.co2EmittedKg, 0),
      2
    );
    const monthlyCo2SavedKg = roundTo(
      monthlyTrips.reduce((sum, t) => sum + t.co2SavedKg, 0),
      2
    );
    const goalKg = req.user.monthlyGoalKg || 50;
    const goalUtilizationPct = roundTo(Math.min(100, (monthlyCo2EmittedKg / goalKg) * 100), 1);

    const modeBreakdown = Object.values(summary.modeStats)
      .map((item) => {
        const meta = factorMap.get(item.mode);
        return {
          ...item,
          label: meta?.label || item.mode,
          color: meta?.color || '#059669',
        };
      })
      .sort((a, b) => b.trips - a.trips);

    return res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalTrips: summary.totalTrips,
          totalDistanceKm: summary.totalDistanceKm,
          totalCo2EmittedKg: summary.totalCo2EmittedKg,
          totalCo2SavedKg: summary.totalCo2SavedKg,
          treesEquivalent: summary.treesEquivalent,
          ecoPoints: req.user.ecoPoints,
          currentStreak: summary.currentStreak,
          longestStreak: summary.longestStreak,
          totalCostInr: summary.totalCostInr,
        },
        monthlyProgress: {
          month: now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
          emittedKg: monthlyCo2EmittedKg,
          savedKg: monthlyCo2SavedKg,
          goalKg,
          utilizationPct: goalUtilizationPct,
          remainingKg: roundTo(Math.max(0, goalKg - monthlyCo2EmittedKg), 2),
          tripsCount: monthlyTrips.length,
        },
        modeBreakdown,
        recentTrips: trips.slice(0, 6),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getAnalytics(req, res, next) {
  try {
    const range = req.query.range === 'monthly' ? 'monthly' : 'weekly';
    const [trips, factors] = await Promise.all([
      prisma.trip.findMany({
        where: { userId: req.user.id },
        orderBy: { tripDate: 'asc' },
      }),
      prisma.emissionFactor.findMany(),
    ]);

    const series = buildTimeSeries(trips, range);
    const summary = summarizeTrips(trips);
    const factorMap = new Map(factors.map((f) => [f.mode, f]));

    const modeBreakdown = Object.values(summary.modeStats)
      .map((item) => {
        const meta = factorMap.get(item.mode);
        return {
          ...item,
          label: meta?.label || item.mode,
          color: meta?.color || '#059669',
        };
      })
      .sort((a, b) => b.trips - a.trips);

    return res.status(200).json({
      success: true,
      data: {
        range,
        series,
        modeBreakdown,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getSummary,
  getAnalytics,
};
