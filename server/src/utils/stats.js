const { KG_CO2_PER_TREE_YEAR, roundTo } = require('./emissions');

function toDateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function calculateGreenStreaks(trips) {
  const greenDaysSet = new Set();
  for (const trip of trips) {
    if (trip.mode !== 'car') {
      greenDaysSet.add(toDateKey(trip.tripDate));
    }
  }

  if (greenDaysSet.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const sortedDays = Array.from(greenDaysSet).sort();

  // Compute longest streak across all history
  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < sortedDays.length; i += 1) {
    const prev = new Date(`${sortedDays[i - 1]}T00:00:00`);
    const curr = new Date(`${sortedDays[i]}T00:00:00`);
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  // Compute current streak ending today or yesterday
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toDateKey(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toDateKey(yesterday);

  let currentStreak = 0;
  let cursor = null;

  if (greenDaysSet.has(todayKey)) {
    cursor = new Date(today);
  } else if (greenDaysSet.has(yesterdayKey)) {
    cursor = new Date(yesterday);
  }

  while (cursor && greenDaysSet.has(toDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { currentStreak, longestStreak };
}

function summarizeTrips(trips) {
  let totalCo2EmittedKg = 0;
  let totalCo2SavedKg = 0;
  let totalDistanceKm = 0;
  let totalCostInr = 0;
  let totalPointsEarnedFromTrips = 0;
  let greenTripsCount = 0;
  let zeroEmissionTripsCount = 0;
  let zeroEmissionDistanceKm = 0;
  const modeStats = {};

  for (const trip of trips) {
    totalCo2EmittedKg += trip.co2EmittedKg;
    totalCo2SavedKg += trip.co2SavedKg;
    totalDistanceKm += trip.distanceKm;
    totalCostInr += trip.costEstimateInr || 0;
    totalPointsEarnedFromTrips += trip.ecoPointsEarned;

    if (trip.mode !== 'car') greenTripsCount += 1;
    if (trip.mode === 'cycle' || trip.mode === 'walk') {
      zeroEmissionTripsCount += 1;
      zeroEmissionDistanceKm += trip.distanceKm;
    }

    if (!modeStats[trip.mode]) {
      modeStats[trip.mode] = {
        mode: trip.mode,
        trips: 0,
        distanceKm: 0,
        co2EmittedKg: 0,
        co2SavedKg: 0,
      };
    }
    modeStats[trip.mode].trips += 1;
    modeStats[trip.mode].distanceKm = roundTo(
      modeStats[trip.mode].distanceKm + trip.distanceKm,
      2
    );
    modeStats[trip.mode].co2EmittedKg = roundTo(
      modeStats[trip.mode].co2EmittedKg + trip.co2EmittedKg,
      3
    );
    modeStats[trip.mode].co2SavedKg = roundTo(
      modeStats[trip.mode].co2SavedKg + trip.co2SavedKg,
      3
    );
  }

  const { currentStreak, longestStreak } = calculateGreenStreaks(trips);

  return {
    totalTrips: trips.length,
    greenTripsCount,
    zeroEmissionTripsCount,
    zeroEmissionDistanceKm: roundTo(zeroEmissionDistanceKm, 2),
    totalDistanceKm: roundTo(totalDistanceKm, 2),
    totalCo2EmittedKg: roundTo(totalCo2EmittedKg, 2),
    totalCo2SavedKg: roundTo(totalCo2SavedKg, 2),
    treesEquivalent: roundTo(totalCo2SavedKg / KG_CO2_PER_TREE_YEAR, 2),
    totalCostInr: roundTo(totalCostInr, 2),
    totalPointsEarnedFromTrips,
    currentStreak,
    longestStreak,
    modeStats,
  };
}

function buildTimeSeries(trips, range = 'weekly') {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  if (range === 'monthly') {
    // Last 6 months
    const buckets = [];
    const bucketMap = new Map();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const entry = { key, label, emitted: 0, saved: 0, trips: 0 };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }

    for (const trip of trips) {
      const d = new Date(trip.tripDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.emitted = roundTo(bucket.emitted + trip.co2EmittedKg, 2);
        bucket.saved = roundTo(bucket.saved + trip.co2SavedKg, 2);
        bucket.trips += 1;
      }
    }

    return buckets.map(({ label, emitted, saved, trips: count }) => ({
      label,
      emitted,
      saved,
      trips: count,
    }));
  }

  // Default: last 7 days (weekly)
  const buckets = [];
  const bucketMap = new Map();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = toDateKey(d);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
    const entry = { key, label, emitted: 0, saved: 0, trips: 0 };
    buckets.push(entry);
    bucketMap.set(key, entry);
  }

  for (const trip of trips) {
    const key = toDateKey(trip.tripDate);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.emitted = roundTo(bucket.emitted + trip.co2EmittedKg, 2);
      bucket.saved = roundTo(bucket.saved + trip.co2SavedKg, 2);
      bucket.trips += 1;
    }
  }

  return buckets.map(({ label, emitted, saved, trips: count }) => ({
    label,
    emitted,
    saved,
    trips: count,
  }));
}

function computeBadges(stats) {
  const badges = [
    {
      id: 'first-green-trip',
      title: 'First Green Mile',
      description: 'Log your first eco-friendly trip (non-petrol car).',
      threshold: 1,
      progress: stats.greenTripsCount,
      unlocked: stats.greenTripsCount >= 1,
      tier: 'bronze',
    },
    {
      id: 'streak-3',
      title: '3-Day Streak',
      description: 'Maintain green commutes for 3 consecutive days.',
      threshold: 3,
      progress: stats.longestStreak,
      unlocked: stats.longestStreak >= 3,
      tier: 'bronze',
    },
    {
      id: 'streak-7',
      title: 'Week Warrior',
      description: 'Hit a 7-day continuous green commute streak.',
      threshold: 7,
      progress: stats.longestStreak,
      unlocked: stats.longestStreak >= 7,
      tier: 'silver',
    },
    {
      id: 'co2-saver-25',
      title: 'Carbon Cutter',
      description: 'Save 25 kg of CO2 compared to petrol car travel.',
      threshold: 25,
      progress: roundTo(stats.totalCo2SavedKg, 1),
      unlocked: stats.totalCo2SavedKg >= 25,
      tier: 'silver',
    },
    {
      id: 'zero-emission-hero',
      title: 'Active Commuter',
      description: 'Complete 20 km of zero-emission cycling or walking.',
      threshold: 20,
      progress: roundTo(stats.zeroEmissionDistanceKm, 1),
      unlocked: stats.zeroEmissionDistanceKm >= 20,
      tier: 'gold',
    },
    {
      id: 'tree-planter',
      title: 'Tree Equivalent Hero',
      description: 'Offset the annual CO2 absorption of 1 full tree (21 kg).',
      threshold: 21,
      progress: roundTo(stats.totalCo2SavedKg, 1),
      unlocked: stats.totalCo2SavedKg >= 21,
      tier: 'gold',
    },
  ];

  return badges;
}

module.exports = {
  toDateKey,
  calculateGreenStreaks,
  summarizeTrips,
  buildTimeSeries,
  computeBadges,
};
