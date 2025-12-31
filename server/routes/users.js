const express = require('express');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get user stats
router.get('/stats', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      wins: user.wins,
      losses: user.losses,
      totalGames: user.totalGames,
      winRate: user.totalGames > 0 ? ((user.wins / user.totalGames) * 100).toFixed(1) : 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user stats after game
router.post('/update-stats', authenticate, async (req, res) => {
  try {
    const { won, coinsEarned } = req.body;
    const user = await User.findById(req.user._id);

    if (won) {
      user.wins += 1;
    } else {
      user.losses += 1;
    }
    user.totalGames += 1;
    user.coins += coinsEarned || 0;

    await user.save();
    res.json({ coins: user.coins, wins: user.wins, losses: user.losses });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

