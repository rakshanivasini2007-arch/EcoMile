const express = require('express');
const authRoutes = require('./authRoutes');
const tripRoutes = require('./tripRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const emissionFactorRoutes = require('./emissionFactorRoutes');
const rewardRoutes = require('./rewardRoutes');
const adminRoutes = require('./adminRoutes');
const userRoutes = require('./userRoutes');
const routingRoutes = require('./routingRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'EcoMile API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/trips', tripRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/emission-factors', emissionFactorRoutes);
router.use('/rewards', rewardRoutes);
router.use('/admin', adminRoutes);
router.use('/users', userRoutes);
router.use('/routing', routingRoutes);

module.exports = router;
