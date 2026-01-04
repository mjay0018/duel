// API Configuration
const API_URL = window.location.origin;
let authToken = localStorage.getItem('authToken');
let currentUser = null;
let currentAvatar = null;
let socket = null;
let stripePublishableKey = null;

// Load Stripe publishable key
loadStripeKey();

async function loadStripeKey() {
    try {
        const response = await fetch(`${API_URL}/api/payments/publishable-key`);
        const data = await response.json();
        stripePublishableKey = data.publishableKey;
    } catch (error) {
        console.warn('Could not load Stripe key:', error);
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    if (authToken) {
        checkAuth();
    } else {
        showScreen('login-screen');
    }
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    // Login/Register
    document.getElementById('login-btn').addEventListener('click', handleLogin);
    document.getElementById('register-btn').addEventListener('click', handleRegister);
    document.getElementById('show-register').addEventListener('click', () => {
        document.getElementById('login-form').style.display = 'none';
        document.getElementById('register-form').style.display = 'block';
    });
    document.getElementById('show-login').addEventListener('click', () => {
        document.getElementById('register-form').style.display = 'none';
        document.getElementById('login-form').style.display = 'block';
    });

    // Menu
    document.getElementById('avatar-btn').addEventListener('click', () => {
        loadAvatars();
        showScreen('avatar-screen');
    });
    document.getElementById('shop-btn').addEventListener('click', () => {
        loadShop();
        showScreen('shop-screen');
    });
    document.getElementById('play-btn').addEventListener('click', startMatchmaking);
    document.getElementById('stats-btn').addEventListener('click', showStats);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('back-to-menu-btn').addEventListener('click', () => showScreen('menu-screen'));
    document.getElementById('back-to-menu-from-shop-btn').addEventListener('click', () => showScreen('menu-screen'));
    document.getElementById('back-to-menu-from-game-btn').addEventListener('click', () => showScreen('menu-screen'));

    // Avatar
    document.getElementById('create-avatar-btn').addEventListener('click', () => showScreen('create-avatar-screen'));
    document.getElementById('save-avatar-btn').addEventListener('click', createAvatar);
    document.getElementById('cancel-avatar-btn').addEventListener('click', () => showScreen('avatar-screen'));
    document.getElementById('back-to-avatars-btn').addEventListener('click', () => {
        loadAvatars();
        showScreen('avatar-screen');
    });
    document.getElementById('activate-avatar-btn').addEventListener('click', activateAvatar);

    // Shop
    document.getElementById('cancel-matchmaking-btn').addEventListener('click', cancelMatchmaking);
    document.getElementById('play-again-btn').addEventListener('click', startMatchmaking);
}

// Authentication
async function checkAuth() {
    try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            updateUserDisplay();
            await loadActiveAvatar();
            showScreen('menu-screen');
        } else {
            localStorage.removeItem('authToken');
            showScreen('login-screen');
        }
    } catch (error) {
        console.error('Auth check failed:', error);
        showScreen('login-screen');
    }
}

async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errorDiv = document.getElementById('login-error');

    try {
        const response = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        if (response.ok) {
            authToken = data.token;
            localStorage.setItem('authToken', authToken);
            currentUser = data.user;
            updateUserDisplay();
            await loadActiveAvatar();
            showScreen('menu-screen');
        } else {
            errorDiv.textContent = data.error || 'Login failed';
        }
    } catch (error) {
        errorDiv.textContent = 'Connection error';
    }
}

async function handleRegister() {
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const errorDiv = document.getElementById('register-error');

    try {
        const response = await fetch(`${API_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();
        if (response.ok) {
            authToken = data.token;
            localStorage.setItem('authToken', authToken);
            currentUser = data.user;
            updateUserDisplay();
            showScreen('menu-screen');
        } else {
            errorDiv.textContent = data.error || data.errors?.[0]?.msg || 'Registration failed';
        }
    } catch (error) {
        errorDiv.textContent = 'Connection error';
    }
}

function handleLogout() {
    authToken = null;
    currentUser = null;
    currentAvatar = null;
    localStorage.removeItem('authToken');
    if (socket) {
        socket.disconnect();
        socket = null;
    }
    showScreen('login-screen');
}

// User Display
function updateUserDisplay() {
    if (currentUser) {
        document.getElementById('username-display').textContent = currentUser.username;
        document.getElementById('coins-display').textContent = currentUser.coins;
        document.getElementById('wins-display').textContent = currentUser.wins || 0;
        document.getElementById('losses-display').textContent = currentUser.losses || 0;
    }
}

// Avatar Management
async function loadActiveAvatar() {
    try {
        const response = await fetch(`${API_URL}/api/avatars/active`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (response.ok) {
            currentAvatar = await response.json();
        }
    } catch (error) {
        console.error('Failed to load avatar:', error);
    }
}

async function loadAvatars() {
    try {
        const response = await fetch(`${API_URL}/api/avatars`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const avatars = await response.json();
        const listDiv = document.getElementById('avatar-list');
        listDiv.innerHTML = '';

        if (avatars.length === 0) {
            listDiv.innerHTML = '<p>No avatars yet. Create one!</p>';
        } else {
            avatars.forEach(avatar => {
                const avatarDiv = document.createElement('div');
                avatarDiv.className = 'avatar-item';
                avatarDiv.style.cssText = 'background: rgba(255,255,255,0.1); padding: 15px; margin: 10px 0; border-radius: 10px; cursor: pointer;';
                avatarDiv.innerHTML = `
                    <h3>${avatar.name}</h3>
                    <p>Level ${avatar.level} | Strength: ${avatar.stats.strength} | Speed: ${avatar.stats.speed}</p>
                    ${avatar.isActive ? '<p style="color: #4ecdc4;">Active</p>' : ''}
                `;
                avatarDiv.addEventListener('click', () => showAvatarDetails(avatar));
                listDiv.appendChild(avatarDiv);
            });
        }
    } catch (error) {
        console.error('Failed to load avatars:', error);
    }
}

async function createAvatar() {
    const name = document.getElementById('avatar-name').value;
    if (!name) {
        alert('Please enter an avatar name');
        return;
    }

    const appearance = {
        skinColor: document.getElementById('skin-color').value,
        hairColor: document.getElementById('hair-color').value,
        outfitColor: document.getElementById('outfit-color').value
    };

    try {
        const response = await fetch(`${API_URL}/api/avatars`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, appearance })
        });

        if (response.ok) {
            currentAvatar = await response.json();
            loadAvatars();
            showScreen('avatar-screen');
        } else {
            alert('Failed to create avatar');
        }
    } catch (error) {
        alert('Connection error');
    }
}

function showAvatarDetails(avatar) {
    currentAvatar = avatar;
    document.getElementById('avatar-details-name').textContent = avatar.name;
    document.getElementById('stat-strength').textContent = avatar.stats.strength;
    document.getElementById('stat-speed').textContent = avatar.stats.speed;
    document.getElementById('stat-defense').textContent = avatar.stats.defense;
    document.getElementById('stat-stamina').textContent = avatar.stats.stamina;

    // Render avatar preview
    renderAvatarPreview('avatar-details-preview', avatar.appearance);

    // Update upgrade buttons
    document.querySelectorAll('.upgrade-btn').forEach(btn => {
        btn.onclick = () => upgradeStat(btn.dataset.stat);
    });

    showScreen('avatar-details-screen');
}

async function upgradeStat(stat) {
    if (!currentAvatar) return;

    try {
        const response = await fetch(`${API_URL}/api/avatars/${currentAvatar._id}/upgrade`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ stat, amount: 1 })
        });

        if (response.ok) {
            const data = await response.json();
            currentAvatar = data.avatar;
            currentUser.coins = data.coins;
            updateUserDisplay();
            showAvatarDetails(currentAvatar);
        } else {
            const error = await response.json();
            alert(error.error || 'Upgrade failed');
        }
    } catch (error) {
        alert('Connection error');
    }
}

async function activateAvatar() {
    if (!currentAvatar) return;

    try {
        const response = await fetch(`${API_URL}/api/avatars/${currentAvatar._id}/activate`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            currentAvatar = await response.json();
            alert('Avatar activated!');
            loadAvatars();
            showScreen('avatar-screen');
        }
    } catch (error) {
        alert('Failed to activate avatar');
    }
}

// Shop
async function loadShop() {
    try {
        const response = await fetch(`${API_URL}/api/payments/packages`);
        const packages = await response.json();
        const packagesDiv = document.getElementById('coin-packages');
        packagesDiv.innerHTML = '';

        packages.forEach(pkg => {
            const pkgDiv = document.createElement('div');
            pkgDiv.className = 'coin-package';
            pkgDiv.innerHTML = `
                <h3>${pkg.coins} Coins</h3>
                <p class="price">$${pkg.price}</p>
            `;
            pkgDiv.addEventListener('click', () => purchaseCoins(pkg));
            packagesDiv.appendChild(pkgDiv);
        });

        document.getElementById('shop-coins-display').textContent = currentUser?.coins || 0;
    } catch (error) {
        console.error('Failed to load shop:', error);
    }
}

async function purchaseCoins(packageData) {
    try {
        const response = await fetch(`${API_URL}/api/payments/create-intent`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ packageId: packageData.id })
        });

        const data = await response.json();
        if (response.ok) {
            // Show payment modal
            showPaymentModal(data.clientSecret, packageData);
        } else {
            alert('Failed to create payment');
        }
    } catch (error) {
        alert('Payment failed: ' + error.message);
    }
}

function showPaymentModal(clientSecret, packageData) {
    // Create modal
    const modal = document.createElement('div');
    modal.id = 'payment-modal';
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 10000;';
    modal.innerHTML = `
        <div style="background: #1a1a2e; padding: 30px; border-radius: 20px; max-width: 400px; width: 90%;">
            <h2>Purchase ${packageData.coins} Coins</h2>
            <p style="margin: 15px 0;">Amount: $${packageData.price}</p>
            <div id="card-element" style="background: white; padding: 10px; border-radius: 5px; margin: 15px 0;"></div>
            <div id="card-errors" style="color: #ff6b6b; margin: 10px 0; min-height: 20px;"></div>
            <button id="confirm-payment-btn" style="width: 100%; padding: 12px; background: #667eea; color: white; border: none; border-radius: 8px; cursor: pointer; margin: 10px 0;">Pay $${packageData.price}</button>
            <button id="cancel-payment-btn" style="width: 100%; padding: 12px; background: #666; color: white; border: none; border-radius: 8px; cursor: pointer;">Cancel</button>
        </div>
    `;
    document.body.appendChild(modal);

    // Initialize Stripe
    if (typeof Stripe !== 'undefined' && stripePublishableKey && stripePublishableKey.startsWith('pk_')) {
        const stripe = Stripe(stripePublishableKey);
        const elements = stripe.elements();
        const cardElement = elements.create('card');
        cardElement.mount('#card-element');

        cardElement.on('change', (event) => {
            const displayError = document.getElementById('card-errors');
            if (event.error) {
                displayError.textContent = event.error.message;
            } else {
                displayError.textContent = '';
            }
        });

        document.getElementById('confirm-payment-btn').onclick = async () => {
            const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
                payment_method: {
                    card: cardElement
                }
            });

            if (error) {
                document.getElementById('card-errors').textContent = error.message;
            } else if (paymentIntent.status === 'succeeded') {
                alert('Payment successful! Coins will be added to your account.');
                modal.remove();
                await updateUserStats();
                loadShop();
            }
        };
    } else {
        // Fallback if Stripe not configured
        document.getElementById('card-element').innerHTML = '<p style="color: #999;">Stripe not configured. Please add STRIPE_PUBLISHABLE_KEY to enable payments.</p>';
    }

    document.getElementById('cancel-payment-btn').onclick = () => modal.remove();
}

// Matchmaking
function startMatchmaking() {
    if (!currentAvatar) {
        alert('Please create and activate an avatar first!');
        showScreen('avatar-screen');
        return;
    }

    showScreen('matchmaking-screen');
    connectSocket();

    socket.emit('join-matchmaking', { avatar: currentAvatar });
}

function cancelMatchmaking() {
    if (socket) {
        socket.emit('leave-matchmaking');
    }
    showScreen('menu-screen');
}

function connectSocket() {
    if (socket) {
        socket.disconnect();
    }

    socket = io(API_URL, {
        auth: { token: authToken }
    });

    socket.on('matchmaking-status', (data) => {
        document.getElementById('matchmaking-status').textContent = 
            `In queue... Position: ${data.position}`;
    });

    socket.on('match-found', (data) => {
        showScreen('game-screen');
        startGame(data.gameId, data.opponent);
    });

    socket.on('round-start', (data) => {
        if (window.gameScene) {
            window.gameScene.startRound(data);
        }
    });

    socket.on('action-result', (data) => {
        if (window.gameScene) {
            window.gameScene.handleActionResult(data);
        }
    });

    socket.on('game-end', async (data) => {
        if (window.gameScene) {
            window.gameScene.endGame(data);
        }
        await updateUserStats();
        showGameEndScreen(data);
    });

    socket.on('opponent-disconnected', () => {
        alert('Opponent disconnected');
        showScreen('menu-screen');
    });
}

// Game
function startGame(gameId, opponent) {
    if (!window.gameInstance) {
        window.gameInstance = new Phaser.Game(gameConfig);
    }
    // Wait for scene to be ready before setting opponent
    const waitForScene = () => {
        if (window.gameScene) {
            window.gameScene.setOpponent(opponent);
        } else {
            setTimeout(waitForScene, 100);
        }
    };
    waitForScene();
}

function showGameEndScreen(data) {
    document.getElementById('game-result-title').textContent = 
        data.won ? 'Victory!' : data.draw ? 'Draw!' : 'Defeat!';
    document.getElementById('game-result-message').textContent = 
        data.won ? 'You won the match!' : data.draw ? 'The match ended in a draw' : 'You lost the match';
    document.getElementById('coins-earned').textContent = data.coinsEarned || 0;
    showScreen('game-end-screen');
}

async function updateUserStats() {
    try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            updateUserDisplay();
        }
    } catch (error) {
        console.error('Failed to update stats:', error);
    }
}

function showStats() {
    alert(`Wins: ${currentUser?.wins || 0}\nLosses: ${currentUser?.losses || 0}\nTotal Games: ${currentUser?.totalGames || 0}`);
}

// Avatar Rendering
function renderAvatarPreview(containerId, appearance) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const skinColor = appearance?.skinColor || '#FDBCB4';
    const hairColor = appearance?.hairColor || '#000000';
    const outfitColor = appearance?.outfitColor || '#FF0000';

    container.innerHTML = `
        <svg viewBox="0 0 100 140" width="100%" height="100%" style="max-width: 150px; max-height: 200px;">
            <!-- Hair -->
            <ellipse cx="50" cy="25" rx="22" ry="15" fill="${hairColor}"/>
            <!-- Head -->
            <ellipse cx="50" cy="35" rx="18" ry="20" fill="${skinColor}"/>
            <!-- Eyes -->
            <circle cx="43" cy="32" r="3" fill="#000"/>
            <circle cx="57" cy="32" r="3" fill="#000"/>
            <!-- Mouth -->
            <path d="M 44 42 Q 50 46 56 42" stroke="#000" stroke-width="2" fill="none"/>
            <!-- Body (tank top) -->
            <path d="M 32 55 L 32 95 L 68 95 L 68 55 Q 50 50 32 55" fill="${outfitColor}"/>
            <!-- Neck -->
            <rect x="44" y="52" width="12" height="8" fill="${skinColor}"/>
            <!-- Arms -->
            <rect x="18" y="58" width="14" height="35" rx="7" fill="${skinColor}"/>
            <rect x="68" y="58" width="14" height="35" rx="7" fill="${skinColor}"/>
            <!-- Boxing Gloves -->
            <circle cx="25" cy="98" r="12" fill="#CC0000"/>
            <circle cx="75" cy="98" r="12" fill="#CC0000"/>
            <!-- Shorts -->
            <rect x="35" y="95" width="30" height="20" fill="${outfitColor}" opacity="0.8"/>
            <!-- Legs -->
            <rect x="35" y="115" width="12" height="25" rx="4" fill="${skinColor}"/>
            <rect x="53" y="115" width="12" height="25" rx="4" fill="${skinColor}"/>
        </svg>
    `;
}

function setupAvatarPreviewListeners() {
    const skinColor = document.getElementById('skin-color');
    const hairColor = document.getElementById('hair-color');
    const outfitColor = document.getElementById('outfit-color');

    const updatePreview = () => {
        renderAvatarPreview('avatar-preview', {
            skinColor: skinColor.value,
            hairColor: hairColor.value,
            outfitColor: outfitColor.value
        });
    };

    skinColor?.addEventListener('input', updatePreview);
    hairColor?.addEventListener('input', updatePreview);
    outfitColor?.addEventListener('input', updatePreview);

    // Initial render
    updatePreview();
}

// Utility
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');

    // Render avatar preview when showing create screen
    if (screenId === 'create-avatar-screen') {
        setupAvatarPreviewListeners();
    }
}

