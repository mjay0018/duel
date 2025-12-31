# Duel Boxing - Multiplayer Boxing Game

A mobile-friendly multiplayer boxing game built with Phaser3, featuring user authentication, avatar customization, in-game currency, and payment integration.

## Features

- 🥊 **Real-time Multiplayer Boxing** - Fight against players worldwide
- 👤 **User Authentication** - Secure login and registration system
- 🎨 **Avatar System** - Create and customize your fighter
- ⚡ **Stat Upgrades** - Improve strength, speed, defense, and stamina
- 💰 **Coin System** - Earn coins through victories or purchase them
- 💳 **Payment Integration** - Buy coins using Stripe
- 📱 **Mobile-Friendly** - Responsive design optimized for mobile devices
- 🏆 **Statistics Tracking** - Track wins, losses, and performance

## Tech Stack

- **Frontend**: Phaser3, HTML5, CSS3, JavaScript
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Real-time**: Socket.io
- **Payments**: Stripe
- **Authentication**: JWT

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd duel
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and add your configuration:
   - MongoDB connection string
   - JWT secret key
   - Stripe API keys (for payment processing)

4. **Start MongoDB**
   Make sure MongoDB is running on your system or use a cloud service like MongoDB Atlas.

5. **Run the server**
   ```bash
   npm start
   ```
   For development with auto-reload:
   ```bash
   npm run dev
   ```

6. **Open in browser**
   Navigate to `http://localhost:3000`

## Configuration

### MongoDB Setup

For local development:
- Install MongoDB locally, or
- Use MongoDB Atlas (free tier available)

Update `MONGODB_URI` in `.env`:
```
MONGODB_URI=mongodb://localhost:27017/duel-boxing
```

### Stripe Setup

1. Create a Stripe account at https://stripe.com
2. Get your API keys from the Stripe Dashboard
3. Add them to `.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```
4. Set up webhook endpoint in Stripe Dashboard pointing to:
   `https://yourdomain.com/api/payments/webhook`

### JWT Secret

**IMPORTANT**: Change the JWT secret in production:
```
JWT_SECRET=your-very-secure-random-string-here
```

## Gameplay

1. **Register/Login** - Create an account or login
2. **Create Avatar** - Customize your fighter's appearance and name
3. **Upgrade Stats** - Spend coins to improve your fighter's abilities
4. **Find Match** - Enter matchmaking to find an opponent
5. **Fight** - Use punch, kick, block, and dodge to defeat your opponent
6. **Earn Rewards** - Win matches to earn coins and improve your record

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Avatars
- `GET /api/avatars` - Get user's avatars
- `GET /api/avatars/active` - Get active avatar
- `POST /api/avatars` - Create new avatar
- `PUT /api/avatars/:id` - Update avatar
- `POST /api/avatars/:id/upgrade` - Upgrade avatar stats
- `POST /api/avatars/:id/activate` - Set avatar as active

### Coins
- `GET /api/coins/balance` - Get coin balance
- `GET /api/coins/transactions` - Get transaction history
- `POST /api/coins/add` - Add coins (admin/reward)

### Payments
- `GET /api/payments/packages` - Get coin packages
- `POST /api/payments/create-intent` - Create payment intent
- `POST /api/payments/webhook` - Stripe webhook handler

### Game
- WebSocket events for real-time gameplay

## Deployment

### Prerequisites
- Node.js 16+ installed
- MongoDB database (local or cloud)
- Stripe account for payments

### Steps

1. **Environment Variables**
   - Set all required environment variables on your hosting platform
   - Use strong, unique values for `JWT_SECRET`
   - Add your production MongoDB URI
   - Add production Stripe keys

2. **Database**
   - Set up MongoDB Atlas or your preferred MongoDB hosting
   - Update `MONGODB_URI` in production environment

3. **Stripe Webhook**
   - Configure webhook endpoint in Stripe Dashboard
   - Point to: `https://yourdomain.com/api/payments/webhook`
   - Select events: `payment_intent.succeeded`

4. **Deploy**
   - Deploy to platforms like:
     - Heroku
     - Railway
     - Render
     - DigitalOcean
     - AWS/Azure/GCP

5. **Domain & SSL**
   - Configure your domain
   - Ensure SSL/HTTPS is enabled (required for Stripe)

## Revenue Model

- Players can purchase coins through Stripe
- Coin packages available:
  - Small: 100 coins - $2.99
  - Medium: 500 coins - $9.99
  - Large: 1200 coins - $19.99
  - X-Large: 3000 coins - $39.99
- Players also earn coins through gameplay (50 for wins, 10 for losses)

## Security Considerations

- Passwords are hashed using bcrypt
- JWT tokens for authentication
- Input validation on all endpoints
- CORS configuration
- Environment variables for sensitive data
- HTTPS required for production

## Future Enhancements

- [ ] Leaderboards
- [ ] Tournaments
- [ ] More avatar customization options
- [ ] Special moves and combos
- [ ] Spectator mode
- [ ] Replay system
- [ ] Social features (friends, chat)
- [ ] Daily challenges
- [ ] Achievement system

## License

MIT License - see LICENSE file for details

## Support

For issues and questions, please open an issue on the repository.

