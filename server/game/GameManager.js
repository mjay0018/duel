const Game = require('./Game');

class GameManager {
  constructor(io) {
    this.io = io;
    this.matchmakingQueue = [];
    this.activeGames = new Map();
  }

  addToMatchmaking(socket, data) {
    // Remove from queue if already there
    this.removeFromMatchmaking(socket);

    const player = {
      socketId: socket.id,
      userId: socket.userId,
      avatar: data.avatar,
      socket: socket
    };

    this.matchmakingQueue.push(player);
    socket.emit('matchmaking-status', { inQueue: true, position: this.matchmakingQueue.length });

    // Try to match players
    this.tryMatchPlayers();
  }

  removeFromMatchmaking(socket) {
    this.matchmakingQueue = this.matchmakingQueue.filter(p => p.socketId !== socket.id);
  }

  tryMatchPlayers() {
    if (this.matchmakingQueue.length >= 2) {
      const player1 = this.matchmakingQueue.shift();
      const player2 = this.matchmakingQueue.shift();

      // Create game
      const gameId = `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const game = new Game(gameId, player1, player2, this.io);
      this.activeGames.set(gameId, game);

      // Notify players
      player1.socket.emit('match-found', { gameId, opponent: player2.avatar });
      player2.socket.emit('match-found', { gameId, opponent: player1.avatar });

      // Start game
      setTimeout(() => {
        game.start();
      }, 2000);
    }
  }

  handlePlayerAction(socket, data) {
    const game = Array.from(this.activeGames.values()).find(
      g => g.player1.socketId === socket.id || g.player2.socketId === socket.id
    );

    if (game) {
      game.handleAction(socket.id, data);
    }
  }

  handleDisconnect(socket) {
    this.removeFromMatchmaking(socket);

    // Find and end any active games
    for (const [gameId, game] of this.activeGames.entries()) {
      if (game.player1.socketId === socket.id || game.player2.socketId === socket.id) {
        game.handleDisconnect(socket.id);
        this.activeGames.delete(gameId);
        break;
      }
    }
  }

  endGame(gameId) {
    this.activeGames.delete(gameId);
  }
}

module.exports = GameManager;

