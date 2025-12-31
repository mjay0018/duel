# Deployment Guide

This guide will help you deploy Duel Boxing to production.

## Quick Deploy Options

### Option 1: Railway (Recommended for Quick Start)

1. **Create Railway Account**
   - Go to https://railway.app
   - Sign up with GitHub

2. **Deploy from GitHub**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository

3. **Add MongoDB**
   - Click "New" → "Database" → "MongoDB"
   - Railway will provide connection string automatically

4. **Set Environment Variables**
   - Go to project settings → Variables
   - Add:
     ```
     PORT=3000
     MONGODB_URI=<from MongoDB service>
     JWT_SECRET=<generate a strong random string>
     STRIPE_SECRET_KEY=sk_live_...
     STRIPE_WEBHOOK_SECRET=whsec_...
     CLIENT_URL=https://your-app.railway.app
     ```

5. **Deploy**
   - Railway auto-deploys on git push
   - Get your app URL from the service

### Option 2: Render

1. **Create Render Account**
   - Go to https://render.com
   - Sign up

2. **Create Web Service**
   - Click "New" → "Web Service"
   - Connect your GitHub repository
   - Settings:
     - Build Command: `npm install`
     - Start Command: `npm start`
     - Environment: Node

3. **Create MongoDB Database**
   - Click "New" → "MongoDB"
   - Note the connection string

4. **Set Environment Variables**
   - In Web Service settings → Environment:
     ```
     PORT=3000
     MONGODB_URI=<from MongoDB service>
     JWT_SECRET=<strong random string>
     STRIPE_SECRET_KEY=sk_live_...
     STRIPE_WEBHOOK_SECRET=whsec_...
     CLIENT_URL=https://your-app.onrender.com
     ```

5. **Deploy**
   - Render will build and deploy automatically

### Option 3: Heroku

1. **Install Heroku CLI**
   ```bash
   npm install -g heroku
   heroku login
   ```

2. **Create App**
   ```bash
   heroku create your-app-name
   ```

3. **Add MongoDB**
   ```bash
   heroku addons:create mongolab:sandbox
   ```

4. **Set Config Vars**
   ```bash
   heroku config:set JWT_SECRET=your-secret-key
   heroku config:set STRIPE_SECRET_KEY=sk_live_...
   heroku config:set STRIPE_WEBHOOK_SECRET=whsec_...
   ```

5. **Deploy**
   ```bash
   git push heroku main
   ```

### Option 4: Docker

1. **Build Image**
   ```bash
   docker build -t duel-boxing .
   ```

2. **Run with Docker Compose**
   ```bash
   docker-compose up -d
   ```

3. **Or Run Manually**
   ```bash
   docker run -d \
     -p 3000:3000 \
     -e MONGODB_URI=mongodb://host.docker.internal:27017/duel-boxing \
     -e JWT_SECRET=your-secret \
     -e STRIPE_SECRET_KEY=sk_live_... \
     duel-boxing
   ```

## Stripe Setup

### 1. Create Stripe Account
- Go to https://stripe.com
- Create account and verify

### 2. Get API Keys
- Dashboard → Developers → API keys
- Copy "Secret key" (starts with `sk_live_` for production)

### 3. Set Up Webhook
- Dashboard → Developers → Webhooks
- Click "Add endpoint"
- Endpoint URL: `https://your-domain.com/api/payments/webhook`
- Events to send: `payment_intent.succeeded`
- Copy "Signing secret" (starts with `whsec_`)

### 4. Test Mode
- Use test keys (`sk_test_...`) for development
- Use test card: `4242 4242 4242 4242`

## MongoDB Setup

### Option 1: MongoDB Atlas (Cloud)
1. Create account at https://www.mongodb.com/cloud/atlas
2. Create free cluster
3. Create database user
4. Whitelist IP (0.0.0.0/0 for all, or your server IP)
5. Get connection string:
   ```
   mongodb+srv://username:password@cluster.mongodb.net/duel-boxing
   ```

### Option 2: Self-Hosted
- Install MongoDB on your server
- Connection string: `mongodb://localhost:27017/duel-boxing`

## Environment Variables

Create `.env` file or set in your hosting platform:

```env
# Server
PORT=3000
NODE_ENV=production
CLIENT_URL=https://your-domain.com

# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/duel-boxing

# Security
JWT_SECRET=generate-a-very-strong-random-string-here-min-32-chars

# Stripe
STRIPE_SECRET_KEY=sk_live_your_live_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

### Generate JWT Secret
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Domain & SSL

### Using Custom Domain

1. **Point DNS to your hosting**
   - Add A record or CNAME pointing to your server

2. **SSL Certificate**
   - Most platforms (Railway, Render, Heroku) provide SSL automatically
   - For custom servers, use Let's Encrypt:
     ```bash
     certbot --nginx -d your-domain.com
     ```

## Post-Deployment Checklist

- [ ] Environment variables set correctly
- [ ] MongoDB connected and accessible
- [ ] Stripe webhook configured
- [ ] SSL/HTTPS enabled
- [ ] Test user registration
- [ ] Test avatar creation
- [ ] Test matchmaking
- [ ] Test payment flow (use test mode first)
- [ ] Monitor logs for errors
- [ ] Set up error tracking (optional: Sentry)

## Monitoring

### Health Check Endpoint
Add to your server:
```javascript
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});
```

### Logs
- Railway: View in dashboard
- Render: View in dashboard
- Heroku: `heroku logs --tail`
- Docker: `docker logs <container-id>`

## Scaling

### Horizontal Scaling
- Use load balancer (nginx, cloud load balancer)
- Ensure MongoDB is accessible from all instances
- Use Redis for session storage if needed

### Database Scaling
- MongoDB Atlas auto-scales
- Consider read replicas for high traffic

## Backup

### MongoDB Backup
- Atlas: Automatic backups enabled
- Self-hosted: Set up regular backups:
  ```bash
  mongodump --uri="mongodb://..." --out=/backup
  ```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Check connection string
   - Verify IP whitelist
   - Check firewall rules

2. **Stripe Webhook Not Working**
   - Verify webhook URL is correct
   - Check webhook secret matches
   - View webhook logs in Stripe dashboard

3. **Socket.io Connection Issues**
   - Ensure CORS is configured
   - Check CLIENT_URL matches your domain
   - Verify JWT authentication

4. **Payment Not Processing**
   - Check Stripe keys are correct
   - Verify webhook is receiving events
   - Check server logs for errors

## Support

For deployment issues, check:
- Server logs
- MongoDB connection status
- Stripe webhook logs
- Browser console for frontend errors

