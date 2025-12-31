const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const avatarRoutes = require('./routes/avatars');
const coinRoutes = require('./routes/coins');
const paymentRoutes = require('./routes/payments');
const gameRoutes = require('./routes/game');

const GameManager = require('./game/GameManager');
const authenticateSocket = require('./middleware/socketAuth');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/duel-boxing', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/avatars', avatarRoutes);
app.use('/api/coins', coinRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/game', gameRoutes);

// Game Manager
const gameManager = new GameManager(io);

// Socket.io connection handling
io.use(authenticateSocket);

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('join-matchmaking', (data) => {
    gameManager.addToMatchmaking(socket, data);
  });

  socket.on('leave-matchmaking', () => {
    gameManager.removeFromMatchmaking(socket);
  });

  socket.on('player-action', (data) => {
    gameManager.handlePlayerAction(socket, data);
  });

  socket.on('disconnect', () => {
    gameManager.handleDisconnect(socket);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

