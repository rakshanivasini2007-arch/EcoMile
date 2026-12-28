const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { computeTripMetrics } = require('../src/utils/emissions');

const prisma = new PrismaClient();

const EMISSION_FACTORS = [
  {
    mode: 'car',
    kgPerKm: 0.17,
    costPerKmInr: 8.5,
    label: 'Petrol Car',
    description: 'Single-occupancy petrol hatchback/sedan baseline',
    color: '#ef4444',
  },
  {
    mode: 'bike',
    kgPerKm: 0.08,
    costPerKmInr: 3.2,
    label: 'Motorbike',
    description: 'Standard commuter petrol two-wheeler',
    color: '#f97316',
  },
  {
    mode: 'bus',
    kgPerKm: 0.05,
    costPerKmInr: 1.5,
    label: 'City Bus',
    description: 'TNSTC / shared municipal bus per passenger-km',
    color: '#eab308',
  },
  {
    mode: 'metro',
    kgPerKm: 0.03,
    costPerKmInr: 2.0,
    label: 'Metro Rail',
    description: 'High-efficiency electric urban rail transit',
    color: '#3b82f6',
  },
  {
    mode: 'ev',
    kgPerKm: 0.02,
    costPerKmInr: 1.2,
    label: 'Electric Vehicle',
    description: 'Battery EV car or e-scooter (grid-adjusted)',
    color: '#10b981',
  },
  {
    mode: 'cycle',
    kgPerKm: 0,
    costPerKmInr: 0,
    label: 'Bicycle',
    description: 'Zero tailpipe emissions & active fitness commute',
    color: '#059669',
  },
  {
    mode: 'walk',
    kgPerKm: 0,
    costPerKmInr: 0,
    label: 'Walking',
    description: 'Zero-emission short-distance commute',
    color: '#0d9488',
  },
];

const REWARDS = [
  {
    title: '₹100 Campus Canteen Voucher',
    description: 'Redeem at PSG, Kumaraguru, or partner campus eco-cafes.',
    category: 'canteen',
    pointsCost: 250,
    partnerName: 'GreenBite Campus Cafes',
    codePrefix: 'CAFE',
    stock: 40,
  },
  {
    title: '₹150 EV Fast-Charge Credit',
    description: 'Instant credit valid at Ather Grid & Zeon Charging hubs across Coimbatore.',
    category: 'ev',
    pointsCost: 350,
    partnerName: 'Zeon Charge Coimbatore',
    codePrefix: 'EVCHG',
    stock: 30,
  },
  {
    title: '5 Free Metro / Bus Pass Rides',
    description: 'Commuter pass top-up usable on city bus & upcoming metro corridors.',
    category: 'transit',
    pointsCost: 450,
    partnerName: 'Coimbatore Transit Card',
    codePrefix: 'RIDE',
    stock: 25,
  },
  {
    title: 'Plant 1 Native Tree in Siruvani',
    description: 'Sponsored sapling plantation with GPS tag certificate under your name.',
    category: 'impact',
    pointsCost: 500,
    partnerName: 'Siruvani Eco Collective',
    codePrefix: 'TREE',
    stock: 100,
  },
  {
    title: '₹250 Eco-Gear Store Discount',
    description: 'Off on cycling lights, steel bottles, helmets, and commuter backpacks.',
    category: 'retail',
    pointsCost: 600,
    partnerName: 'CycleHub RS Puram',
    codePrefix: 'GEAR',
    stock: 20,
  },
  {
    title: 'Weekend Bike Rental Pass',
    description: 'Two-day complimentary city e-cycle rental for Race Course & Lake rides.',
    category: 'transit',
    pointsCost: 300,
    partnerName: 'EcoWheels Kovai',
    codePrefix: 'BIKE',
    stock: 35,
  },
];

function daysAgo(days) {
  const d = new Date();
  d.setHours(9, 15, 0, 0);
  d.setDate(d.getDate() - days);
  return d;
}

async function seed() {
  console.log('Seeding EcoMile database...');

  // 1. Upsert emission factors
  const factorMap = new Map();
  for (const factor of EMISSION_FACTORS) {
    const row = await prisma.emissionFactor.upsert({
      where: { mode: factor.mode },
      update: {
        kgPerKm: factor.kgPerKm,
        costPerKmInr: factor.costPerKmInr,
        label: factor.label,
        description: factor.description,
        color: factor.color,
      },
      create: factor,
    });
    factorMap.set(row.mode, row);
  }

  // 2. Clear existing rewards only if none exist to keep seed idempotent
  const existingRewards = await prisma.reward.count();
  let createdRewards = [];
  if (existingRewards === 0) {
    for (const r of REWARDS) {
      createdRewards.push(await prisma.reward.create({ data: r }));
    }
  } else {
    createdRewards = await prisma.reward.findMany();
  }

  // 3. Create users idempotently
  const demoPassword = await bcrypt.hash('EcoMile@123', 10);
  const adminPassword = await bcrypt.hash('Admin@123', 10);

  const usersSpec = [
    {
      name: 'Ananya Krishnan',
      email: 'demo@ecomile.in',
      passwordHash: demoPassword,
      role: 'USER',
      defaultMode: 'metro',
      monthlyGoalKg: 45,
      department: 'Product Engineering',
    },
    {
      name: 'Karthik Sundaram',
      email: 'admin@ecomile.in',
      passwordHash: adminPassword,
      role: 'ADMIN',
      defaultMode: 'ev',
      monthlyGoalKg: 40,
      department: 'Sustainability Ops',
    },
    {
      name: 'Priya Dharshini',
      email: 'priya@ecomile.in',
      passwordHash: demoPassword,
      role: 'USER',
      defaultMode: 'cycle',
      monthlyGoalKg: 30,
      department: 'Design Studio',
    },
    {
      name: 'Rohan Nair',
      email: 'rohan@ecomile.in',
      passwordHash: demoPassword,
      role: 'USER',
      defaultMode: 'ev',
      monthlyGoalKg: 45,
      department: 'Data Science',
    },
    {
      name: 'Divya Bharathi',
      email: 'divya@ecomile.in',
      passwordHash: demoPassword,
      role: 'USER',
      defaultMode: 'bus',
      monthlyGoalKg: 50,
      department: 'Campus Relations',
    },
    {
      name: 'Vikram Menon',
      email: 'vikram@ecomile.in',
      passwordHash: demoPassword,
      role: 'USER',
      defaultMode: 'metro',
      monthlyGoalKg: 40,
      department: 'Cloud Platform',
    },
  ];

  const users = {};
  for (const spec of usersSpec) {
    const u = await prisma.user.upsert({
      where: { email: spec.email },
      update: {},
      create: spec,
    });
    users[spec.email] = u;
  }

  // Only seed trips if database has no trips yet (idempotent re-runs)
  const existingTrips = await prisma.trip.count();
  if (existingTrips > 0) {
    console.log('Trips already exist — skipping trip seed.');
    console.log('Demo User: demo@ecomile.in / EcoMile@123');
    console.log('Admin User: admin@ecomile.in / Admin@123');
    return;
  }

  const demoTrips = [
    // Recent 6-day continuous green streak for demo user!
    { origin: 'RS Puram', destination: 'Tidel Park Coimbatore', distanceKm: 11.4, mode: 'metro', daysBack: 0, notes: 'Morning office commute via Gandhipuram' },
    { origin: 'Tidel Park Coimbatore', destination: 'RS Puram', distanceKm: 11.4, mode: 'ev', daysBack: 0, notes: 'Evening EV cab pool' },
    { origin: 'Gandhipuram', destination: 'PSG Tech Campus', distanceKm: 6.2, mode: 'bus', daysBack: 1, notes: 'Peak-hour town bus #16A' },
    { origin: 'RS Puram', destination: 'Race Course', distanceKm: 3.1, mode: 'cycle', daysBack: 2, notes: 'Morning fitness ride around Race Course' },
    { origin: 'Kuniamuthur', destination: 'Gandhipuram', distanceKm: 8.8, mode: 'metro', daysBack: 3, notes: 'Saved ~20 min skipping traffic' },
    { origin: 'Saibaba Colony', destination: 'Coimbatore Junction', distanceKm: 4.5, mode: 'ev', daysBack: 4, notes: 'Electric auto drop' },
    { origin: 'RS Puram', destination: 'Brookefields Mall', distanceKm: 2.2, mode: 'walk', daysBack: 5, notes: 'Evening errand walk' },
    { origin: 'Peelamedu', destination: 'Singanallur', distanceKm: 5.8, mode: 'bus', daysBack: 6, notes: 'Cross-town route' },
    // Earlier this month & past months for rich analytics charts
    { origin: 'Gandhipuram', destination: 'Saravanampatti', distanceKm: 12.5, mode: 'ev', daysBack: 9, notes: 'Client meeting at IT Park' },
    { origin: 'RS Puram', destination: 'Kuniamuthur', distanceKm: 7.4, mode: 'bike', daysBack: 11, notes: 'Quick visit to family' },
    { origin: 'Vadavalli', destination: 'RS Puram', distanceKm: 6.1, mode: 'cycle', daysBack: 14, notes: 'Weekend coffee ride' },
    { origin: 'Peelamedu', destination: 'Coimbatore Airport', distanceKm: 4.8, mode: 'car', daysBack: 16, notes: 'Heavy luggage airport run' },
    { origin: 'Kuniamuthur', destination: 'Ukkadam', distanceKm: 4.2, mode: 'bus', daysBack: 19, notes: 'Market shopping commute' },
    { origin: 'RS Puram', destination: 'Tidel Park Coimbatore', distanceKm: 11.4, mode: 'metro', daysBack: 24, notes: 'Monthly townhall' },
    { origin: 'Gandhipuram', destination: 'Hope College', distanceKm: 7.6, mode: 'ev', daysBack: 36, notes: 'Workshop commute' },
    { origin: 'Kovaipudur', destination: 'Ukkadam', distanceKm: 9.2, mode: 'bus', daysBack: 44, notes: 'Campus visit' },
    { origin: 'RS Puram', destination: 'Peelamedu', distanceKm: 8.5, mode: 'metro', daysBack: 62, notes: 'Hackathon prep' },
    { origin: 'Gandhipuram', destination: 'Singanallur', distanceKm: 8.1, mode: 'bike', daysBack: 75, notes: 'Early shift' },
    { origin: 'Tidel Park Coimbatore', destination: 'Saibaba Colony', distanceKm: 10.6, mode: 'ev', daysBack: 95, notes: 'Carpool EV sedan' },
    { origin: 'RS Puram', destination: 'Race Course', distanceKm: 3.1, mode: 'walk', daysBack: 120, notes: 'Sunday morning walk' },
    { origin: 'Gandhipuram', destination: 'Saravanampatti', distanceKm: 12.5, mode: 'bus', daysBack: 140, notes: 'Express city bus' },
  ];

  const peerTrips = [
    // Priya (top zero-emission cyclist)
    { email: 'priya@ecomile.in', origin: 'RS Puram', destination: 'Tidel Park Coimbatore', distanceKm: 11.4, mode: 'cycle', daysBack: 0 },
    { email: 'priya@ecomile.in', origin: 'Vadavalli', destination: 'RS Puram', distanceKm: 6.1, mode: 'cycle', daysBack: 1 },
    { email: 'priya@ecomile.in', origin: 'Race Course', destination: 'Peelamedu', distanceKm: 7.2, mode: 'ev', daysBack: 2 },
    { email: 'priya@ecomile.in', origin: 'Gandhipuram', destination: 'Saravanampatti', distanceKm: 12.5, mode: 'metro', daysBack: 3 },
    { email: 'priya@ecomile.in', origin: 'Kuniamuthur', destination: 'RS Puram', distanceKm: 7.4, mode: 'cycle', daysBack: 5 },
    { email: 'priya@ecomile.in', origin: 'Saibaba Colony', destination: 'Hope College', distanceKm: 9.8, mode: 'ev', daysBack: 8 },
    // Rohan (EV commuter)
    { email: 'rohan@ecomile.in', origin: 'Saravanampatti', destination: 'Tidel Park Coimbatore', distanceKm: 9.5, mode: 'ev', daysBack: 0 },
    { email: 'rohan@ecomile.in', origin: 'Gandhipuram', destination: 'Kuniamuthur', distanceKm: 8.8, mode: 'ev', daysBack: 1 },
    { email: 'rohan@ecomile.in', origin: 'Peelamedu', destination: 'RS Puram', distanceKm: 8.5, mode: 'metro', daysBack: 4 },
    { email: 'rohan@ecomile.in', origin: 'Kovaipudur', destination: 'Gandhipuram', distanceKm: 13.2, mode: 'ev', daysBack: 7 },
    { email: 'rohan@ecomile.in', origin: 'Singanallur', destination: 'Hope College', distanceKm: 5.4, mode: 'bus', daysBack: 12 },
    // Divya (bus & rail)
    { email: 'divya@ecomile.in', origin: 'Kuniamuthur', destination: 'PSG Tech Campus', distanceKm: 10.2, mode: 'bus', daysBack: 0 },
    { email: 'divya@ecomile.in', origin: 'Ukkadam', destination: 'Gandhipuram', distanceKm: 5.1, mode: 'bus', daysBack: 2 },
    { email: 'divya@ecomile.in', origin: 'RS Puram', destination: 'Race Course', distanceKm: 3.1, mode: 'walk', daysBack: 3 },
    { email: 'divya@ecomile.in', origin: 'Gandhipuram', destination: 'Tidel Park Coimbatore', distanceKm: 9.4, mode: 'metro', daysBack: 6 },
    // Vikram
    { email: 'vikram@ecomile.in', origin: 'Saibaba Colony', destination: 'Tidel Park Coimbatore', distanceKm: 10.8, mode: 'metro', daysBack: 1 },
    { email: 'vikram@ecomile.in', origin: 'Peelamedu', destination: 'Singanallur', distanceKm: 5.8, mode: 'bike', daysBack: 3 },
    { email: 'vikram@ecomile.in', origin: 'RS Puram', destination: 'Coimbatore Junction', distanceKm: 3.4, mode: 'car', daysBack: 5 },
    // Admin
    { email: 'admin@ecomile.in', origin: 'Race Course', destination: 'Tidel Park Coimbatore', distanceKm: 8.6, mode: 'ev', daysBack: 0 },
    { email: 'admin@ecomile.in', origin: 'Gandhipuram', destination: 'PSG Tech Campus', distanceKm: 6.2, mode: 'metro', daysBack: 2 },
    { email: 'admin@ecomile.in', origin: 'RS Puram', destination: 'Saibaba Colony', distanceKm: 4.1, mode: 'cycle', daysBack: 4 },
  ];

  const allTripEntries = [
    ...demoTrips.map((t) => ({ ...t, email: 'demo@ecomile.in' })),
    ...peerTrips,
  ];

  const pointsByUser = {};
  for (const entry of allTripEntries) {
    const user = users[entry.email];
    const metrics = computeTripMetrics({
      distanceKm: entry.distanceKm,
      mode: entry.mode,
      factorMap,
    });

    await prisma.trip.create({
      data: {
        userId: user.id,
        origin: entry.origin,
        destination: entry.destination,
        distanceKm: metrics.distanceKm,
        mode: entry.mode,
        co2EmittedKg: metrics.co2EmittedKg,
        co2SavedKg: metrics.co2SavedKg,
        costEstimateInr: metrics.costEstimateInr,
        ecoPointsEarned: metrics.ecoPointsEarned,
        tripDate: daysAgo(entry.daysBack),
        notes: entry.notes || null,
      },
    });

    pointsByUser[user.id] = (pointsByUser[user.id] || 0) + metrics.ecoPointsEarned;
  }

  for (const [userId, totalPts] of Object.entries(pointsByUser)) {
    await prisma.user.update({
      where: { id: userId },
      data: { ecoPoints: totalPts },
    });
  }

  // Add one sample redemption for demo user if points allow
  const demoUser = users['demo@ecomile.in'];
  const refreshedDemo = await prisma.user.findUnique({ where: { id: demoUser.id } });
  const canteenReward = createdRewards.find((r) => r.category === 'canteen');
  if (canteenReward && refreshedDemo.ecoPoints >= canteenReward.pointsCost) {
    await prisma.$transaction([
      prisma.redemption.create({
        data: {
          userId: demoUser.id,
          rewardId: canteenReward.id,
          pointsSpent: canteenReward.pointsCost,
          voucherCode: 'CAFE-ECO2026',
          status: 'active',
        },
      }),
      prisma.user.update({
        where: { id: demoUser.id },
        data: { ecoPoints: { decrement: canteenReward.pointsCost } },
      }),
      prisma.reward.update({
        where: { id: canteenReward.id },
        data: { stock: { decrement: 1 } },
      }),
    ]);
  }

  console.log('Seed complete!');
  console.log('Demo User: demo@ecomile.in / EcoMile@123');
  console.log('Admin User: admin@ecomile.in / Admin@123');
}

seed()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
