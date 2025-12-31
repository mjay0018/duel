const express = require('express');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get matchmaking status
router.get('/matchmaking-status', authenticate, (req, res) => {
  // This would be handled by WebSocket, but we can provide a status endpoint
  res.json({ status: 'ready' });
});

module.exports = router;

