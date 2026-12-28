const crypto = require('crypto');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { summarizeTrips, computeBadges } = require('../utils/stats');
const { roundTo } = require('../utils/emissions');

async function getRewardsOverview(req, res, next) {
  try {
    const [rewards, redemptions, trips, user] = await Promise.all([
      prisma.reward.findMany({
        where: { isActive: true },
        orderBy: { pointsCost: 'asc' },
      }),
      prisma.redemption.findMany({
        where: { userId: req.user.id },
        include: {
          reward: {
            select: {
              id: true,
              title: true,
              category: true,
              partnerName: true,
            },
          },
        },
        orderBy: { redeemedAt: 'desc' },
      }),
      prisma.trip.findMany({
        where: { userId: req.user.id },
      }),
      prisma.user.findUnique({
        where: { id: req.user.id },
        select: { ecoPoints: true },
      }),
    ]);

    const stats = summarizeTrips(trips);
    const badges = computeBadges(stats);

    return res.status(200).json({
      success: true,
      data: {
        ecoPoints: user?.ecoPoints || 0,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        totalCo2SavedKg: stats.totalCo2SavedKg,
        rewards,
        redemptions,
        badges,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function redeemReward(req, res, next) {
  try {
    const rewardId = req.params.id;

    const result = await prisma.$transaction(async (tx) => {
      const reward = await tx.reward.findUnique({ where: { id: rewardId } });
      if (!reward || !reward.isActive) {
        throw new AppError('Reward not found or no longer available.', 404);
      }

      if (reward.stock <= 0) {
        throw new AppError('This reward is currently out of stock.', 409);
      }

      const user = await tx.user.findUnique({
        where: { id: req.user.id },
        select: { id: true, ecoPoints: true },
      });

      if (!user || user.ecoPoints < reward.pointsCost) {
        throw new AppError(
          `Insufficient EcoPoints. You need ${reward.pointsCost} pts to redeem this perk.`,
          400
        );
      }

      const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
      const voucherCode = `${reward.codePrefix}-${randomCode}`;

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          ecoPoints: { decrement: reward.pointsCost },
        },
        select: { ecoPoints: true },
      });

      const updatedReward = await tx.reward.update({
        where: { id: reward.id },
        data: {
          stock: { decrement: 1 },
        },
      });

      const redemption = await tx.redemption.create({
        data: {
          userId: user.id,
          rewardId: reward.id,
          pointsSpent: reward.pointsCost,
          voucherCode,
          status: 'active',
        },
        include: {
          reward: {
            select: {
              id: true,
              title: true,
              category: true,
              partnerName: true,
            },
          },
        },
      });

      return {
        redemption,
        ecoPoints: updatedUser.ecoPoints,
        rewardStock: updatedReward.stock,
      };
    });

    return res.status(201).json({
      success: true,
      message: `Redeemed! Your voucher code is ${result.redemption.voucherCode}.`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function getLeaderboard(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        department: true,
        ecoPoints: true,
        defaultMode: true,
        trips: {
          select: {
            co2SavedKg: true,
            distanceKm: true,
            mode: true,
            tripDate: true,
          },
        },
      },
    });

    const ranked = users
      .map((u) => {
        const stats = summarizeTrips(u.trips);
        return {
          id: u.id,
          name: u.name,
          department: u.department,
          defaultMode: u.defaultMode,
          ecoPoints: u.ecoPoints,
          totalTrips: stats.totalTrips,
          greenTripsCount: stats.greenTripsCount,
          totalDistanceKm: stats.totalDistanceKm,
          totalCo2SavedKg: roundTo(stats.totalCo2SavedKg, 2),
          currentStreak: stats.currentStreak,
          isCurrentUser: u.id === req.user.id,
        };
      })
      .sort((a, b) => {
        if (b.totalCo2SavedKg !== a.totalCo2SavedKg) {
          return b.totalCo2SavedKg - a.totalCo2SavedKg;
        }
        return b.ecoPoints - a.ecoPoints;
      })
      .map((item, idx) => ({
        rank: idx + 1,
        ...item,
      }));

    return res.status(200).json({
      success: true,
      data: {
        leaderboard: ranked,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getRewardsOverview,
  redeemReward,
  getLeaderboard,
};
