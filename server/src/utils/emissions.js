const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

const DEFAULT_FACTORS = {
  car: { kgPerKm: 0.17, costPerKmInr: 8.5, label: 'Petrol Car' },
  bike: { kgPerKm: 0.08, costPerKmInr: 3.2, label: 'Motorbike' },
  bus: { kgPerKm: 0.05, costPerKmInr: 1.5, label: 'City Bus' },
  metro: { kgPerKm: 0.03, costPerKmInr: 2.0, label: 'Metro Rail' },
  ev: { kgPerKm: 0.02, costPerKmInr: 1.2, label: 'Electric Vehicle' },
  cycle: { kgPerKm: 0, costPerKmInr: 0, label: 'Bicycle' },
  walk: { kgPerKm: 0, costPerKmInr: 0, label: 'Walking' },
};

const VALID_MODES = Object.keys(DEFAULT_FACTORS);

// 1 mature tree absorbs roughly 21 kg of CO2 per year
const KG_CO2_PER_TREE_YEAR = 21;

function roundTo(value, decimals = 3) {
  const factor = 10 ** decimals;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

async function getFactorMap() {
  const rows = await prisma.emissionFactor.findMany();
  const map = new Map();
  for (const row of rows) {
    map.set(row.mode, row);
  }
  return map;
}

function computeTripMetrics({ distanceKm, mode, factorMap }) {
  const distance = Number(distanceKm);
  if (!Number.isFinite(distance) || distance <= 0) {
    throw new AppError('Distance must be a positive number.', 400);
  }

  const modeFactor = factorMap.get(mode);
  if (!modeFactor) {
    throw new AppError(`Unsupported transport mode: ${mode}`, 400);
  }

  const carFactor = factorMap.get('car') || {
    mode: 'car',
    kgPerKm: DEFAULT_FACTORS.car.kgPerKm,
    costPerKmInr: DEFAULT_FACTORS.car.costPerKmInr,
  };

  const co2EmittedKg = roundTo(distance * modeFactor.kgPerKm, 3);
  const baselineCarCo2Kg = roundTo(distance * carFactor.kgPerKm, 3);
  const co2SavedKg = roundTo(Math.max(0, baselineCarCo2Kg - co2EmittedKg), 3);
  const costEstimateInr = roundTo(distance * modeFactor.costPerKmInr, 2);
  const carCostEstimateInr = roundTo(distance * carFactor.costPerKmInr, 2);
  const costSavedInr = roundTo(Math.max(0, carCostEstimateInr - costEstimateInr), 2);

  // Server-authoritative EcoPoints formula:
  // 50 points per kg CO2 saved vs car + 2 bonus points/km for active zero-emission travel
  const activeBonus = mode === 'cycle' || mode === 'walk' ? distance * 2 : 0;
  const ecoPointsEarned =
    mode === 'car' ? 0 : Math.max(0, Math.round(co2SavedKg * 50 + activeBonus));

  return {
    mode,
    label: modeFactor.label,
    description: modeFactor.description || '',
    color: modeFactor.color || '#059669',
    kgPerKm: modeFactor.kgPerKm,
    costPerKmInr: modeFactor.costPerKmInr,
    distanceKm: roundTo(distance, 2),
    co2EmittedKg,
    co2SavedKg,
    baselineCarCo2Kg,
    costEstimateInr,
    costSavedInr,
    ecoPointsEarned,
    treesEquivalent: roundTo(co2SavedKg / KG_CO2_PER_TREE_YEAR, 4),
  };
}

async function calculateForTrip(distanceKm, mode) {
  const factorMap = await getFactorMap();
  return computeTripMetrics({ distanceKm, mode, factorMap });
}

async function compareAllModes(distanceKm) {
  const factors = await prisma.emissionFactor.findMany({
    orderBy: [{ kgPerKm: 'desc' }, { mode: 'asc' }],
  });
  const factorMap = new Map(factors.map((f) => [f.mode, f]));

  return factors.map((factor) =>
    computeTripMetrics({ distanceKm, mode: factor.mode, factorMap })
  );
}

module.exports = {
  DEFAULT_FACTORS,
  VALID_MODES,
  KG_CO2_PER_TREE_YEAR,
  roundTo,
  getFactorMap,
  computeTripMetrics,
  calculateForTrip,
  compareAllModes,
};
