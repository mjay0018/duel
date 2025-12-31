# Quick Start Guide

Get Duel Boxing running in 5 minutes!

## Prerequisites

- Node.js 16+ installed
- MongoDB running (local or cloud)
- Git

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up Environment

Create a `.env` file in the root directory:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/duel-boxing
JWT_SECRET=your-random-secret-key-here
STRIPE_SECRET_KEY=sk_test_your_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_key
STRIPE_WEBHOOK_SECRET=whsec_your_secret
CLIENT_URL=http://localhost:3000
```

**Quick JWT Secret Generator:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Step 3: Start MongoDB

**Option A: Local MongoDB**
```bash
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows
# Start MongoDB service from Services
```

**Option B: MongoDB Atlas (Cloud)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free cluster
3. Get connection string
4. Update `MONGODB_URI` in `.env`

## Step 4: Run the Server

```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## Step 5: Open in Browser

Navigate to: **http://localhost:3000**

## Step 6: Test the Game

1. **Register** a new account
2. **Create an avatar** with custom appearance
3. **Upgrade stats** (you start with 100 coins)
4. **Find a match** (you'll need 2 accounts/browsers to test multiplayer)
5. **Fight!** Use the action buttons to punch, kick, block, or dodge

## Testing Payments (Optional)

1. Create Stripe account at https://stripe.com
2. Get test API keys from Dashboard
3. Add to `.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```
4. Use test card: `4242 4242 4242 4242`
   - Any future expiry date
   - Any 3-digit CVC
   - Any ZIP code

## Troubleshooting

### MongoDB Connection Error
- Make sure MongoDB is running
- Check connection string in `.env`
- For Atlas: Whitelist your IP (0.0.0.0/0 for testing)

### Port Already in Use
- Change `PORT` in `.env` to another port (e.g., 3001)
- Or stop the process using port 3000

### Module Not Found
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then `npm install`

### Socket.io Connection Failed
- Check `CLIENT_URL` matches your browser URL
- Ensure CORS is configured correctly

## Next Steps

- Read [README.md](README.md) for full documentation
- Read [DEPLOYMENT.md](DEPLOYMENT.md) to deploy to production
- Customize game mechanics in `server/game/Game.js`
- Customize avatar system in `server/models/Avatar.js`

## Need Help?

- Check server logs for errors
- Check browser console (F12) for frontend errors
- Verify all environment variables are set
- Ensure MongoDB is accessible

Happy boxing! 🥊

