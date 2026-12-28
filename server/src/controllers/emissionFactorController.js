const prisma = require('../config/prisma');
const { compareAllModes } = require('../utils/emissions');

async function listFactors(_req, res, next) {
  try {
    const factors = await prisma.emissionFactor.findMany({
      orderBy: [{ kgPerKm: 'desc' }, { mode: 'asc' }],
    });

    return res.status(200).json({
      success: true,
      data: { factors },
    });
  } catch (err) {
    return next(err);
  }
}

async function compareRoutes(req, res, next) {
  try {
    const { distanceKm } = req.body;
    const comparisons = await compareAllModes(distanceKm);

    return res.status(200).json({
      success: true,
      data: {
        distanceKm,
        comparisons,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listFactors,
  compareRoutes,
};
