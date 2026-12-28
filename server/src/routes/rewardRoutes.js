const express = require('express');
const { authenticate } = require('../middleware/auth');
const rewardController = require('../controllers/rewardController');

const router = express.Router();

router.use(authenticate);
router.get('/', rewardController.getRewardsOverview);
router.get('/leaderboard', rewardController.getLeaderboard);
router.post('/:id/redeem', rewardController.redeemReward);

module.exports = router;
