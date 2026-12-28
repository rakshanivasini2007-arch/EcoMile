const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

async function getProfile(req, res) {
  return res.status(200).json({
    success: true,
    data: { user: req.user },
  });
}

async function updateProfile(req, res, next) {
  try {
    const { name, defaultMode, monthlyGoalKg, department } = req.body;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: name !== undefined ? name.trim() : req.user.name,
        defaultMode: defaultMode !== undefined ? defaultMode : req.user.defaultMode,
        monthlyGoalKg:
          monthlyGoalKg !== undefined ? Number(monthlyGoalKg) : req.user.monthlyGoalKg,
        department:
          department !== undefined ? department.trim() : req.user.department,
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
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Profile preferences saved.',
      data: { user: updated },
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError('Current password is incorrect.', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function clearTrips(req, res, next) {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const deleted = await tx.trip.deleteMany({
        where: { userId: req.user.id },
      });

      const updatedUser = await tx.user.update({
        where: { id: req.user.id },
        data: { ecoPoints: 0 },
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

      return { deletedCount: deleted.count, user: updatedUser };
    });

    return res.status(200).json({
      success: true,
      message: `Cleared ${result.deletedCount} trip(s) and reset EcoPoints.`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  clearTrips,
};
