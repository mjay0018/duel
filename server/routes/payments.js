const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_your_key_here');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Coin packages
const COIN_PACKAGES = {
  small: { coins: 100, price: 299 }, // $2.99
  medium: { coins: 500, price: 999 }, // $9.99
  large: { coins: 1200, price: 1999 }, // $19.99
  xlarge: { coins: 3000, price: 3999 } // $39.99
};

// Create payment intent
router.post('/create-intent', authenticate, async (req, res) => {
  try {
    const { packageId } = req.body;

    if (!COIN_PACKAGES[packageId]) {
      return res.status(400).json({ error: 'Invalid package' });
    }

    const package = COIN_PACKAGES[packageId];

    const paymentIntent = await stripe.paymentIntents.create({
      amount: package.price,
      currency: 'usd',
      metadata: {
        userId: req.user._id.toString(),
        packageId,
        coins: package.coins
      }
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      package: {
        id: packageId,
        coins: package.coins,
        price: package.price / 100
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Webhook for Stripe (should be called by Stripe)
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const { userId, coins } = paymentIntent.metadata;

    try {
      const user = await User.findById(userId);
      if (user) {
        user.coins += parseInt(coins);
        await user.save();

        await Transaction.create({
          userId,
          type: 'purchase',
          amount: parseInt(coins),
          description: `Purchased ${coins} coins`,
          stripePaymentId: paymentIntent.id,
          status: 'completed'
        });
      }
    } catch (error) {
      console.error('Error processing payment:', error);
    }
  }

  res.json({ received: true });
});

// Get available packages
router.get('/packages', (req, res) => {
  const packages = Object.entries(COIN_PACKAGES).map(([id, pkg]) => ({
    id,
    coins: pkg.coins,
    price: pkg.price / 100,
    priceCents: pkg.price
  }));
  res.json(packages);
});

// Get Stripe publishable key (for frontend)
router.get('/publishable-key', (req, res) => {
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY || '';
  res.json({ publishableKey });
});

module.exports = router;

