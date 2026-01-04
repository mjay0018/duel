// Boxing Game Scene
class BoxingGameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BoxingGameScene' });
        this.player = null;
        this.opponent = null;
        this.playerHealth = 100;
        this.opponentHealth = 100;
        this.playerStamina = 100;
        this.opponentStamina = 100;
        this.round = 1;
        this.gameActive = false;
    }

    create() {
        window.gameScene = this;
        
        // Prevent default touch behaviors
        this.input.addPointer(2);
        
        // Create background
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x1a1a2e)
            .setOrigin(0, 0);

        // Create ring
        const ringWidth = this.cameras.main.width * 0.8;
        const ringHeight = this.cameras.main.height * 0.6;
        const ringX = (this.cameras.main.width - ringWidth) / 2;
        const ringY = (this.cameras.main.height - ringHeight) / 2;

        this.add.rectangle(ringX, ringY, ringWidth, ringHeight, 0x8B4513)
            .setOrigin(0, 0)
            .setStrokeStyle(4, 0xFFFFFF);

        // Create center line
        this.add.line(ringX + ringWidth / 2, ringY, 0, 0, 0, ringHeight, 0xFFFFFF, 1)
            .setLineWidth(2);

        // Create players (simple rectangles for now)
        const centerX = this.cameras.main.width / 2;
        const centerY = this.cameras.main.height / 2;

        // Player (left side)
        this.player = this.add.rectangle(centerX - 100, centerY, 60, 100, 0xFF0000)
            .setInteractive();
        this.add.text(centerX - 100, centerY - 70, 'YOU', { fontSize: '16px', fill: '#fff' })
            .setOrigin(0.5);

        // Opponent (right side)
        this.opponent = this.add.rectangle(centerX + 100, centerY, 60, 100, 0x0000FF)
            .setInteractive();
        this.add.text(centerX + 100, centerY - 70, 'OPPONENT', { fontSize: '16px', fill: '#fff' })
            .setOrigin(0.5);

        // Setup action buttons
        this.setupActionButtons();

        // Handle window resize
        this.scale.on('resize', this.resize, this);
    }

    setupActionButtons() {
        document.querySelectorAll('.action-btn').forEach(btn => {
            // Click handler
            btn.addEventListener('click', (e) => {
                if (!this.gameActive) return;
                const action = e.target.dataset.action || e.target.closest('.action-btn')?.dataset.action;
                if (action) this.performAction(action);
            });

            // Touch handler for mobile
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                if (!this.gameActive) return;
                const action = e.target.dataset.action || e.target.closest('.action-btn')?.dataset.action;
                if (action) {
                    this.performAction(action);
                    // Visual feedback
                    btn.style.transform = 'scale(0.9)';
                    setTimeout(() => {
                        btn.style.transform = 'scale(1)';
                    }, 100);
                }
            }, { passive: false });
        });
    }

    performAction(action) {
        if (!window.socket || !this.gameActive) return;

        window.socket.emit('player-action', {
            type: action,
            timestamp: Date.now()
        });

        // Visual feedback
        this.animateAction(this.player, action);
    }

    animateAction(sprite, action) {
        const tween = this.tweens.add({
            targets: sprite,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 100,
            yoyo: true,
            ease: 'Power2'
        });

        if (action === 'punch' || action === 'kick') {
            sprite.setTint(0xffff00);
            this.time.delayedCall(100, () => sprite.clearTint());
        }
    }

    setOpponent(opponentData) {
        this.opponentData = opponentData;
    }

    startRound(data) {
        this.round = data.round;
        this.playerHealth = data.yourHealth;
        this.opponentHealth = data.opponentHealth;
        this.gameActive = true;

        document.getElementById('round-info').textContent = `Round ${this.round}`;
        this.time.delayedCall(2000, () => {
            document.getElementById('round-info').textContent = '';
        });

        this.updateHealthBars();
    }

    handleActionResult(data) {
        if (data.player === 'you') {
            this.playerHealth = data.yourHealth;
            this.playerStamina = data.yourStamina;
            this.opponentHealth = data.opponentHealth;
            this.opponentStamina = data.opponentStamina;

            if (data.damage > 0) {
                this.animateHit(this.opponent);
            }
        } else {
            this.opponentHealth = data.yourHealth;
            this.opponentStamina = data.yourStamina;
            this.playerHealth = data.opponentHealth;
            this.playerStamina = data.opponentStamina;

            if (data.damage > 0) {
                this.animateHit(this.player);
            }
        }

        this.updateHealthBars();
    }

    animateHit(sprite) {
        this.tweens.add({
            targets: sprite,
            x: sprite.x + (sprite === this.player ? -20 : 20),
            duration: 100,
            yoyo: true,
            ease: 'Power2'
        });

        sprite.setTint(0xff0000);
        this.time.delayedCall(200, () => sprite.clearTint());
    }

    updateHealthBars() {
        const playerHealthPercent = Math.max(0, Math.min(100, this.playerHealth));
        const opponentHealthPercent = Math.max(0, Math.min(100, this.opponentHealth));
        const playerStaminaPercent = Math.max(0, Math.min(100, this.playerStamina));

        document.getElementById('player-health').style.width = `${playerHealthPercent}%`;
        document.getElementById('opponent-health').style.width = `${opponentHealthPercent}%`;
        document.getElementById('player-stamina').style.width = `${playerStaminaPercent}%`;

        // Update health bar colors
        const healthFill = document.getElementById('player-health');
        if (playerHealthPercent > 60) {
            healthFill.style.background = 'linear-gradient(90deg, #4ecdc4, #44a08d)';
        } else if (playerHealthPercent > 30) {
            healthFill.style.background = 'linear-gradient(90deg, #feca57, #ff9ff3)';
        } else {
            healthFill.style.background = 'linear-gradient(90deg, #ff6b6b, #ee5a6f)';
        }
    }

    endGame(data) {
        this.gameActive = false;
        
        // Animate result
        const resultText = data.won ? 'VICTORY!' : data.draw ? 'DRAW!' : 'DEFEAT!';
        const resultColor = data.won ? '#4ecdc4' : data.draw ? '#feca57' : '#ff6b6b';
        
        document.getElementById('round-info').textContent = resultText;
        document.getElementById('round-info').style.color = resultColor;
        document.getElementById('round-info').style.fontSize = '48px';
    }

    resize(gameSize) {
        const { width, height } = gameSize;
        this.cameras.main.setViewport(0, 0, width, height);
    }
}

// Phaser Game Configuration (must be after class definition)
const gameConfig = {
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    parent: 'game-container',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 300 },
            debug: false
        }
    },
    scene: BoxingGameScene
};

