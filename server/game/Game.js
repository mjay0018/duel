const User = require('../models/User');
const Transaction = require('../models/Transaction');

class Game {
  constructor(gameId, player1, player2, io) {
    this.gameId = gameId;
    this.player1 = player1;
    this.player2 = player2;
    this.io = io;
    this.state = 'waiting'; // waiting, playing, finished
    this.round = 0;
    this.maxRounds = 3;
    this.roundTime = 60; // seconds
    this.player1Health = 100;
    this.player2Health = 100;
    this.player1Stamina = 100;
    this.player2Stamina = 100;
    this.lastActionTime = Date.now();
  }

  start() {
    this.state = 'playing';
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.player1Health = 100;
    this.player2Health = 100;
    this.player1Stamina = 100;
    this.player2Stamina = 100;
    this.lastActionTime = Date.now();

    this.io.to(this.player1.socketId).emit('round-start', {
      round: this.round,
      time: this.roundTime,
      yourHealth: this.player1Health,
      opponentHealth: this.player2Health
    });

    this.io.to(this.player2.socketId).emit('round-start', {
      round: this.round,
      time: this.roundTime,
      yourHealth: this.player2Health,
      opponentHealth: this.player1Health
    });

    // Round timer
    this.roundTimer = setInterval(() => {
      const elapsed = (Date.now() - this.lastActionTime) / 1000;
      if (elapsed >= this.roundTime) {
        this.endRound();
      }
    }, 1000);
  }

  handleAction(socketId, action) {
    if (this.state !== 'playing') return;

    const isPlayer1 = socketId === this.player1.socketId;
    const attacker = isPlayer1 ? this.player1 : this.player2;
    const defender = isPlayer1 ? this.player2 : this.player1;
    let attackerHealth = isPlayer1 ? this.player1Health : this.player2Health;
    let attackerStamina = isPlayer1 ? this.player1Stamina : this.player2Stamina;
    let defenderHealth = isPlayer1 ? this.player2Health : this.player1Health;

    // Check stamina
    const staminaCost = { punch: 10, kick: 15, block: 5, dodge: 8 };
    if (attackerStamina < staminaCost[action.type]) {
      this.io.to(socketId).emit('action-failed', { reason: 'insufficient_stamina' });
      return;
    }

    // Process action
    attackerStamina -= staminaCost[action.type];
    this.lastActionTime = Date.now();

    if (action.type === 'punch' || action.type === 'kick') {
      const baseDamage = action.type === 'punch' ? 10 : 15;
      const strengthMultiplier = (attacker.avatar?.stats?.strength || 10) / 10;
      const damage = Math.floor(baseDamage * strengthMultiplier);
      
      defenderHealth = Math.max(0, defenderHealth - damage);

      // Update health
      if (isPlayer1) {
        this.player2Health = defenderHealth;
      } else {
        this.player1Health = defenderHealth;
      }

      // Emit to both players
      this.io.to(this.player1.socketId).emit('action-result', {
        action: action.type,
        player: 'you',
        damage: isPlayer1 ? damage : 0,
        yourHealth: this.player1Health,
        yourStamina: isPlayer1 ? attackerStamina : this.player1Stamina,
        opponentHealth: this.player2Health,
        opponentStamina: isPlayer1 ? this.player2Stamina : attackerStamina
      });

      this.io.to(this.player2.socketId).emit('action-result', {
        action: action.type,
        player: 'opponent',
        damage: isPlayer1 ? 0 : damage,
        yourHealth: this.player2Health,
        yourStamina: isPlayer1 ? attackerStamina : this.player2Stamina,
        opponentHealth: this.player1Health,
        opponentStamina: isPlayer1 ? this.player1Stamina : attackerStamina
      });

      // Check for knockout
      if (defenderHealth <= 0) {
        this.endRound(isPlayer1 ? this.player1 : this.player2);
      }
    } else if (action.type === 'block' || action.type === 'dodge') {
      // Update stamina only
      if (isPlayer1) {
        this.player1Stamina = attackerStamina;
      } else {
        this.player2Stamina = attackerStamina;
      }

      this.io.to(this.player1.socketId).emit('action-result', {
        action: action.type,
        yourStamina: this.player1Stamina,
        opponentStamina: this.player2Stamina
      });

      this.io.to(this.player2.socketId).emit('action-result', {
        action: action.type,
        yourStamina: this.player2Stamina,
        opponentStamina: this.player1Stamina
      });
    }

    // Regenerate stamina
    this.regenerateStamina();
  }

  regenerateStamina() {
    const regenRate = 0.5; // per second
    this.player1Stamina = Math.min(100, this.player1Stamina + regenRate);
    this.player2Stamina = Math.min(100, this.player2Stamina + regenRate);
  }

  endRound(winner = null) {
    if (this.roundTimer) {
      clearInterval(this.roundTimer);
    }

    if (winner) {
      // Knockout
      this.finishGame(winner);
    } else {
      // Time's up - check health
      if (this.player1Health > this.player2Health) {
        this.finishGame(this.player1);
      } else if (this.player2Health > this.player1Health) {
        this.finishGame(this.player2);
      } else {
        // Draw - continue to next round
        this.round++;
        if (this.round > this.maxRounds) {
          // Final draw
          this.finishGame(null);
        } else {
          setTimeout(() => this.startRound(), 3000);
        }
      }
    }
  }

  async finishGame(winner) {
    this.state = 'finished';

    const player1Won = winner === this.player1;
    const player2Won = winner === this.player2;

    // Award coins
    const winCoins = 50;
    const lossCoins = 10;

    try {
      const user1 = await User.findById(this.player1.userId);
      const user2 = await User.findById(this.player2.userId);

      if (player1Won) {
        user1.coins += winCoins;
        user1.wins += 1;
        user2.coins += lossCoins;
        user2.losses += 1;

        await Transaction.create({
          userId: user1._id,
          type: 'reward',
          amount: winCoins,
          description: 'Match victory reward'
        });

        await Transaction.create({
          userId: user2._id,
          type: 'reward',
          amount: lossCoins,
          description: 'Match participation reward'
        });
      } else if (player2Won) {
        user2.coins += winCoins;
        user2.wins += 1;
        user1.coins += lossCoins;
        user1.losses += 1;

        await Transaction.create({
          userId: user2._id,
          type: 'reward',
          amount: winCoins,
          description: 'Match victory reward'
        });

        await Transaction.create({
          userId: user1._id,
          type: 'reward',
          amount: lossCoins,
          description: 'Match participation reward'
        });
      } else {
        // Draw
        user1.coins += lossCoins;
        user2.coins += lossCoins;
      }

      user1.totalGames += 1;
      user2.totalGames += 1;

      await user1.save();
      await user2.save();
    } catch (error) {
      console.error('Error updating user stats:', error);
    }

    // Notify players
    this.io.to(this.player1.socketId).emit('game-end', {
      won: player1Won,
      draw: !player1Won && !player2Won,
      coinsEarned: player1Won ? winCoins : lossCoins
    });

    this.io.to(this.player2.socketId).emit('game-end', {
      won: player2Won,
      draw: !player1Won && !player2Won,
      coinsEarned: player2Won ? winCoins : lossCoins
    });
  }

  handleDisconnect(socketId) {
    const disconnectedPlayer = socketId === this.player1.socketId ? this.player1 : this.player2;
    const remainingPlayer = socketId === this.player1.socketId ? this.player2 : this.player1;

    if (this.state === 'playing') {
      // Award win to remaining player
      this.finishGame(remainingPlayer);
    }

    this.io.to(remainingPlayer.socketId).emit('opponent-disconnected');
  }
}

module.exports = Game;

