const express = require('express');
const { body, validationResult } = require('express-validator');
const Avatar = require('../models/Avatar');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get user's avatars
router.get('/', authenticate, async (req, res) => {
  try {
    const avatars = await Avatar.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(avatars);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get active avatar
router.get('/active', authenticate, async (req, res) => {
  try {
    const avatar = await Avatar.findOne({ userId: req.user._id, isActive: true });
    if (!avatar) {
      return res.status(404).json({ error: 'No active avatar found' });
    }
    res.json(avatar);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create avatar
router.post('/', authenticate, [
  body('name').trim().isLength({ min: 1, max: 20 }).withMessage('Name must be 1-20 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, appearance } = req.body;

    // Deactivate other avatars
    await Avatar.updateMany({ userId: req.user._id }, { isActive: false });

    // Create new avatar
    const avatar = new Avatar({
      userId: req.user._id,
      name,
      appearance: appearance || {}
    });
    await avatar.save();

    res.status(201).json(avatar);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update avatar
router.put('/:id', authenticate, async (req, res) => {
  try {
    const avatar = await Avatar.findOne({ _id: req.params.id, userId: req.user._id });
    if (!avatar) {
      return res.status(404).json({ error: 'Avatar not found' });
    }

    if (req.body.appearance) {
      avatar.appearance = { ...avatar.appearance, ...req.body.appearance };
    }
    if (req.body.name) {
      avatar.name = req.body.name;
    }

    await avatar.save();
    res.json(avatar);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upgrade avatar stats
router.post('/:id/upgrade', authenticate, async (req, res) => {
  try {
    const { stat, amount } = req.body;
    const user = await User.findById(req.user._id);
    const avatar = await Avatar.findOne({ _id: req.params.id, userId: req.user._id });

    if (!avatar) {
      return res.status(404).json({ error: 'Avatar not found' });
    }

    const upgradeCost = amount * 10; // 10 coins per stat point
    if (user.coins < upgradeCost) {
      return res.status(400).json({ error: 'Insufficient coins' });
    }

    if (!['strength', 'speed', 'defense', 'stamina'].includes(stat)) {
      return res.status(400).json({ error: 'Invalid stat' });
    }

    const currentStat = avatar.stats[stat];
    if (currentStat + amount > 100) {
      return res.status(400).json({ error: 'Stat cannot exceed 100' });
    }

    // Deduct coins
    user.coins -= upgradeCost;
    await user.save();

    // Upgrade stat
    avatar.stats[stat] += amount;
    await avatar.save();

    res.json({ avatar, coins: user.coins });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Set active avatar
router.post('/:id/activate', authenticate, async (req, res) => {
  try {
    await Avatar.updateMany({ userId: req.user._id }, { isActive: false });
    const avatar = await Avatar.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isActive: true },
      { new: true }
    );

    if (!avatar) {
      return res.status(404).json({ error: 'Avatar not found' });
    }

    res.json(avatar);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

