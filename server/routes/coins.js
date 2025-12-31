const express = require('express');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get coin balance
router.get('/balance', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ coins: user.coins });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get transaction history
router.get('/transactions', authenticate, async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add coins (for rewards)
router.post('/add', authenticate, async (req, res) => {
  try {
    const { amount, description } = req.body;
    const user = await User.findById(req.user._id);

    user.coins += amount;
    await user.save();

    // Record transaction
    const transaction = new Transaction({
      userId: user._id,
      type: 'reward',
      amount,
      description: description || 'Game reward'
    });
    await transaction.save();

    res.json({ coins: user.coins });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

