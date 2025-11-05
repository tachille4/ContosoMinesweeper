// Minesweeper Pro - Advanced Minesweeper with Powerups

class MinesweeperGame {
    constructor() {
        this.board = [];
        this.width = 9;
        this.height = 9;
        this.mineCount = 10;
        this.gameState = 'waiting'; // waiting, playing, won, lost
        this.timeStarted = null;
        this.timer = 0;
        this.timerInterval = null;
        this.score = 0;
        this.revealedCells = 0;
        this.flaggedCells = 0;
        this.currentDifficulty = 'easy';
        this.soundEnabled = true;
        this.isTimeFrozen = false;
        this.scoreMultiplier = 1;
        this.hasShield = false;
        
        // Powerups
        this.powerups = {
            scanner: 3,
            detector: 2,
            shield: 1,
            freezer: 2,
            revealer: 1,
            multiplier: 1
        };
        
        this.activePowerup = null;
        
        // Achievements system
        this.achievements = [
            { id: 'first_win', name: 'First Victory', description: 'Win your first game', unlocked: false },
            { id: 'speed_demon', name: 'Speed Demon', description: 'Win easy mode in under 30 seconds', unlocked: false },
            { id: 'no_flags', name: 'Pure Skill', description: 'Win without using any flags', unlocked: false },
            { id: 'powerup_master', name: 'Powerup Master', description: 'Use all powerups in a single game', unlocked: false },
            { id: 'lucky_click', name: 'Lucky Click', description: 'Win by clicking a mine with shield active', unlocked: false },
            { id: 'perfect_game', name: 'Perfect Game', description: 'Win without making any wrong moves', unlocked: false },
            { id: 'marathon', name: 'Marathon Runner', description: 'Play for 100 games', unlocked: false },
            { id: 'mine_hunter', name: 'Mine Hunter', description: 'Find 1000 mines total', unlocked: false }
        ];
        
        // Statistics
        this.stats = this.loadStats();
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.updatePowerupDisplay();
        this.loadAchievements();
        this.updateLeaderboard();
        this.newGame();
        
        // Load saved achievements
        const savedAchievements = localStorage.getItem('minesweeper_achievements');
        if (savedAchievements) {
            this.achievements = JSON.parse(savedAchievements);
        }
        this.displayAchievements();
    }
    
    setupEventListeners() {
        // Difficulty buttons
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', () => this.setDifficulty(btn.dataset.difficulty));
        });
        
        // Action buttons
        document.getElementById('newGameBtn').addEventListener('click', () => this.newGame());
        document.getElementById('pauseBtn').addEventListener('click', () => this.pauseGame());
        document.getElementById('hintsBtn').addEventListener('click', () => this.showHints());
        document.getElementById('soundToggle').addEventListener('click', () => this.toggleSound());
        
        // Powerup items
        document.querySelectorAll('.powerup-item').forEach(item => {
            item.addEventListener('click', () => this.activatePowerup(item.dataset.powerup));
        });
        
        // Leaderboard tabs
        document.querySelectorAll('.leaderboard-tab').forEach(tab => {
            tab.addEventListener('click', () => this.showLeaderboard(tab.dataset.difficulty));
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === ' ') {
                e.preventDefault();
                this.newGame();
            } else if (e.key === 'p' || e.key === 'P') {
                this.pauseGame();
            } else if (e.key >= '1' && e.key <= '6') {
                const powerupIndex = parseInt(e.key) - 1;
                const powerupNames = ['scanner', 'detector', 'shield', 'freezer', 'revealer', 'multiplier'];
                this.activatePowerup(powerupNames[powerupIndex]);
            }
        });
    }
    
    setDifficulty(difficulty) {
        document.querySelectorAll('.difficulty-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-difficulty="${difficulty}"]`).classList.add('active');
        
        this.currentDifficulty = difficulty;
        
        switch(difficulty) {
            case 'easy':
                this.width = 9;
                this.height = 9;
                this.mineCount = 10;
                break;
            case 'medium':
                this.width = 16;
                this.height = 16;
                this.mineCount = 40;
                break;
            case 'hard':
                this.width = 30;
                this.height = 16;
                this.mineCount = 99;
                break;
            case 'custom':
                this.showCustomModal();
                return;
        }
        
        this.newGame();
    }
    
    showCustomModal() {
        document.getElementById('customModal').style.display = 'block';
    }
    
    newGame() {
        this.gameState = 'waiting';
        this.timeStarted = null;
        this.timer = 0;
        this.score = 0;
        this.revealedCells = 0;
        this.flaggedCells = 0;
        this.hasShield = false;
        this.isTimeFrozen = false;
        this.scoreMultiplier = 1;
        this.activePowerup = null;
        
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        
        this.createBoard();
        this.updateDisplay();
        this.hideGameOver();
        this.updatePowerupDisplay();
        
        // Reset powerup visual states
        document.querySelectorAll('.powerup-item').forEach(item => {
            item.classList.remove('active');
        });
    }
    
    createBoard() {
        this.board = [];
        for (let y = 0; y < this.height; y++) {
            this.board[y] = [];
            for (let x = 0; x < this.width; x++) {
                this.board[y][x] = {
                    isMine: false,
                    isRevealed: false,
                    isFlagged: false,
                    neighborCount: 0
                };
            }
        }
        
        this.placeMines();
        this.calculateNeighbors();
        this.renderBoard();
    }
    
    placeMines() {
        let minesPlaced = 0;
        while (minesPlaced < this.mineCount) {
            const x = Math.floor(Math.random() * this.width);
            const y = Math.floor(Math.random() * this.height);
            
            if (!this.board[y][x].isMine) {
                this.board[y][x].isMine = true;
                minesPlaced++;
            }
        }
    }
    
    calculateNeighbors() {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (!this.board[y][x].isMine) {
                    let count = 0;
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            const ny = y + dy;
                            const nx = x + dx;
                            if (ny >= 0 && ny < this.height && nx >= 0 && nx < this.width) {
                                if (this.board[ny][nx].isMine) {
                                    count++;
                                }
                            }
                        }
                    }
                    this.board[y][x].neighborCount = count;
                }
            }
        }
    }
    
    renderBoard() {
        const gameBoard = document.getElementById('gameBoard');
        gameBoard.innerHTML = '';
        gameBoard.style.gridTemplateColumns = `repeat(${this.width}, 1fr)`;
        gameBoard.style.gridTemplateRows = `repeat(${this.height}, 1fr)`;
        
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.x = x;
                cell.dataset.y = y;
                
                cell.addEventListener('click', (e) => this.handleCellClick(e, x, y));
                cell.addEventListener('contextmenu', (e) => this.handleRightClick(e, x, y));
                
                gameBoard.appendChild(cell);
            }
        }
    }
    
    handleCellClick(e, x, y) {
        e.preventDefault();
        
        if (this.gameState !== 'playing' && this.gameState !== 'waiting') return;
        
        const cell = this.board[y][x];
        if (cell.isRevealed || cell.isFlagged) return;
        
        // Start timer on first click
        if (this.gameState === 'waiting') {
            this.startGame();
        }
        
        // Handle powerups
        if (this.activePowerup) {
            this.handlePowerupClick(x, y);
            return;
        }
        
        if (cell.isMine) {
            if (this.hasShield) {
                this.hasShield = false;
                this.updatePowerupDisplay();
                this.playSound('shield');
                this.createParticleEffect(e.clientX, e.clientY, '#3498db');
                this.showNotification('Shield protected you!', 'success');
                
                // Check for achievement
                this.checkAchievement('lucky_click');
                return;
            } else {
                this.revealMine(x, y);
                this.gameOver(false);
                return;
            }
        }
        
        this.revealCell(x, y);
        this.updateDisplay();
        this.checkWinCondition();
    }
    
    handleRightClick(e, x, y) {
        e.preventDefault();
        
        if (this.gameState !== 'playing' && this.gameState !== 'waiting') return;
        
        const cell = this.board[y][x];
        if (cell.isRevealed) return;
        
        cell.isFlagged = !cell.isFlagged;
        this.flaggedCells += cell.isFlagged ? 1 : -1;
        
        const cellElement = document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
        if (cell.isFlagged) {
            cellElement.classList.add('flagged');
            cellElement.innerHTML = '<i class="fas fa-flag"></i>';
        } else {
            cellElement.classList.remove('flagged');
            cellElement.innerHTML = '';
        }
        
        this.updateDisplay();
        this.playSound('flag');
    }
    
    handlePowerupClick(x, y) {
        switch(this.activePowerup) {
            case 'scanner':
                this.useScannerPowerup(x, y);
                break;
            case 'revealer':
                this.useRevealerPowerup();
                break;
        }
        
        this.activePowerup = null;
        document.querySelectorAll('.powerup-item').forEach(item => {
            item.classList.remove('active');
        });
    }
    
    revealCell(x, y) {
        const cell = this.board[y][x];
        if (cell.isRevealed || cell.isFlagged) return;
        
        cell.isRevealed = true;
        this.revealedCells++;
        
        const cellElement = document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
        cellElement.classList.add('revealed');
        
        if (cell.neighborCount > 0) {
            cellElement.textContent = cell.neighborCount;
            cellElement.dataset.count = cell.neighborCount;
        }
        
        // Add score
        this.score += (10 * this.scoreMultiplier);
        
        // Auto-reveal if no neighboring mines
        if (cell.neighborCount === 0) {
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const ny = y + dy;
                    const nx = x + dx;
                    if (ny >= 0 && ny < this.height && nx >= 0 && nx < this.width) {
                        this.revealCell(nx, ny);
                    }
                }
            }
        }
        
        this.playSound('reveal');
    }
    
    revealMine(x, y) {
        const cellElement = document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
        cellElement.classList.add('exploded');
        cellElement.innerHTML = '<i class="fas fa-bomb"></i>';
        
        // Reveal all mines
        setTimeout(() => {
            for (let y = 0; y < this.height; y++) {
                for (let x = 0; x < this.width; x++) {
                    const cell = this.board[y][x];
                    if (cell.isMine && !cell.isRevealed) {
                        const mineElement = document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
                        mineElement.classList.add('mine');
                        mineElement.innerHTML = '<i class="fas fa-bomb"></i>';
                    }
                }
            }
        }, 300);
        
        this.playSound('explosion');
    }
    
    activatePowerup(powerupType) {
        if (this.powerups[powerupType] <= 0) {
            this.showNotification('No more ' + powerupType + ' powerups!', 'error');
            return;
        }
        
        if (this.gameState !== 'playing' && this.gameState !== 'waiting') return;
        
        this.powerups[powerupType]--;
        
        // Clear previous active powerup
        document.querySelectorAll('.powerup-item').forEach(item => {
            item.classList.remove('active');
        });
        
        switch(powerupType) {
            case 'scanner':
                this.activePowerup = 'scanner';
                document.querySelector('[data-powerup="scanner"]').classList.add('active');
                this.showNotification('Click on a cell to scan 3x3 area', 'info');
                break;
                
            case 'detector':
                this.useDetectorPowerup();
                break;
                
            case 'shield':
                this.hasShield = true;
                this.showNotification('Shield activated! Next mine click will be safe', 'success');
                break;
                
            case 'freezer':
                this.useFreezerPowerup();
                break;
                
            case 'revealer':
                this.activePowerup = 'revealer';
                document.querySelector('[data-powerup="revealer"]').classList.add('active');
                this.useRevealerPowerup();
                break;
                
            case 'multiplier':
                this.useMultiplierPowerup();
                break;
        }
        
        this.updatePowerupDisplay();
        this.playSound('powerup');
        
        // Track powerup usage for achievement
        if (!this.usedPowerupsThisGame) {
            this.usedPowerupsThisGame = [];
        }
        if (!this.usedPowerupsThisGame.includes(powerupType)) {
            this.usedPowerupsThisGame.push(powerupType);
        }
    }
    
    useScannerPowerup(x, y) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const ny = y + dy;
                const nx = x + dx;
                if (ny >= 0 && ny < this.height && nx >= 0 && nx < this.width) {
                    const cell = this.board[ny][nx];
                    if (!cell.isMine && !cell.isRevealed) {
                        this.revealCell(nx, ny);
                    }
                }
            }
        }
        this.showNotification('Area scanned!', 'success');
        this.updateDisplay();
        this.checkWinCondition();
    }
    
    useDetectorPowerup() {
        // Highlight all mines for 3 seconds
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.board[y][x].isMine && !this.board[y][x].isRevealed) {
                    const cellElement = document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
                    cellElement.classList.add('mine-highlight');
                }
            }
        }
        
        setTimeout(() => {
            document.querySelectorAll('.mine-highlight').forEach(cell => {
                cell.classList.remove('mine-highlight');
            });
        }, 3000);
        
        this.showNotification('Mines highlighted for 3 seconds!', 'success');
    }
    
    useFreezerPowerup() {
        this.isTimeFrozen = true;
        setTimeout(() => {
            this.isTimeFrozen = false;
        }, 10000);
        this.showNotification('Timer frozen for 10 seconds!', 'success');
    }
    
    useRevealerPowerup() {
        const safeCells = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                const cell = this.board[y][x];
                if (!cell.isMine && !cell.isRevealed && !cell.isFlagged) {
                    safeCells.push({x, y});
                }
            }
        }
        
        // Reveal 5 random safe cells
        for (let i = 0; i < Math.min(5, safeCells.length); i++) {
            const randomIndex = Math.floor(Math.random() * safeCells.length);
            const cell = safeCells.splice(randomIndex, 1)[0];
            this.revealCell(cell.x, cell.y);
        }
        
        this.showNotification('5 safe cells revealed!', 'success');
        this.updateDisplay();
        this.checkWinCondition();
    }
    
    useMultiplierPowerup() {
        this.scoreMultiplier = 2;
        setTimeout(() => {
            this.scoreMultiplier = 1;
        }, 30000);
        this.showNotification('2x Score multiplier for 30 seconds!', 'success');
    }
    
    startGame() {
        this.gameState = 'playing';
        this.timeStarted = Date.now();
        this.usedPowerupsThisGame = [];
        this.wrongMoves = 0;
        
        this.timerInterval = setInterval(() => {
            if (!this.isTimeFrozen) {
                this.timer = Math.floor((Date.now() - this.timeStarted) / 1000);
                this.updateDisplay();
            }
        }, 1000);
    }
    
    pauseGame() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            clearInterval(this.timerInterval);
            document.getElementById('pauseBtn').innerHTML = '<i class="fas fa-play"></i> Resume';
            this.showNotification('Game paused', 'info');
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.timeStarted = Date.now() - (this.timer * 1000);
            this.timerInterval = setInterval(() => {
                if (!this.isTimeFrozen) {
                    this.timer = Math.floor((Date.now() - this.timeStarted) / 1000);
                    this.updateDisplay();
                }
            }, 1000);
            document.getElementById('pauseBtn').innerHTML = '<i class="fas fa-pause"></i> Pause';
            this.showNotification('Game resumed', 'info');
        }
    }
    
    checkWinCondition() {
        const totalCells = this.width * this.height;
        const safeCells = totalCells - this.mineCount;
        
        if (this.revealedCells >= safeCells) {
            this.gameOver(true);
        }
    }
    
    gameOver(won) {
        this.gameState = won ? 'won' : 'lost';
        clearInterval(this.timerInterval);
        
        if (won) {
            this.handleWin();
        } else {
            this.handleLoss();
        }
        
        this.showGameOver(won);
        this.updateStats(won);
    }
    
    handleWin() {
        // Calculate bonus score
        const timeBonus = Math.max(0, 1000 - (this.timer * 10));
        const difficultyBonus = {
            'easy': 100,
            'medium': 300,
            'hard': 500,
            'custom': 200
        }[this.currentDifficulty];
        
        this.score += timeBonus + difficultyBonus;
        
        // Check achievements
        this.checkWinAchievements();
        
        // Save best time
        this.saveBestTime();
        
        this.playSound('victory');
        this.createVictoryParticles();
    }
    
    handleLoss() {
        this.playSound('defeat');
    }
    
    checkWinAchievements() {
        // First win
        this.checkAchievement('first_win');
        
        // Speed demon (easy < 30s)
        if (this.currentDifficulty === 'easy' && this.timer < 30) {
            this.checkAchievement('speed_demon');
        }
        
        // No flags used
        if (this.flaggedCells === 0) {
            this.checkAchievement('no_flags');
        }
        
        // All powerups used
        if (this.usedPowerupsThisGame && this.usedPowerupsThisGame.length >= 6) {
            this.checkAchievement('powerup_master');
        }
        
        // Perfect game (no wrong moves)
        if (this.wrongMoves === 0) {
            this.checkAchievement('perfect_game');
        }
    }
    
    checkAchievement(achievementId) {
        const achievement = this.achievements.find(a => a.id === achievementId);
        if (achievement && !achievement.unlocked) {
            achievement.unlocked = true;
            this.showNotification(`Achievement Unlocked: ${achievement.name}!`, 'achievement');
            this.saveAchievements();
            this.displayAchievements();
            this.playSound('achievement');
        }
    }
    
    showGameOver(won) {
        const overlay = document.getElementById('gameOverlay');
        const message = document.getElementById('overlayMessage');
        const stats = document.getElementById('overlayStats');
        const icon = overlay.querySelector('.overlay-icon i');
        
        if (won) {
            message.textContent = 'Victory!';
            icon.className = 'fas fa-trophy';
            icon.style.color = '#f39c12';
        } else {
            message.textContent = 'Game Over';
            icon.className = 'fas fa-bomb';
            icon.style.color = '#e74c3c';
        }
        
        stats.innerHTML = `
            <div>Time: ${this.formatTime(this.timer)}</div>
            <div>Score: ${this.score.toLocaleString()}</div>
            <div>Cells Revealed: ${this.revealedCells}</div>
        `;
        
        overlay.style.display = 'flex';
    }
    
    hideGameOver() {
        document.getElementById('gameOverlay').style.display = 'none';
    }
    
    updateDisplay() {
        document.getElementById('minesCount').textContent = this.mineCount - this.flaggedCells;
        document.getElementById('timer').textContent = this.formatTime(this.timer);
        document.getElementById('score').textContent = this.score.toLocaleString();
    }
    
    updatePowerupDisplay() {
        Object.keys(this.powerups).forEach(powerup => {
            const countElement = document.getElementById(powerup + 'Count');
            if (countElement) {
                countElement.textContent = this.powerups[powerup];
                
                const powerupElement = document.querySelector(`[data-powerup="${powerup}"]`);
                if (this.powerups[powerup] <= 0) {
                    powerupElement.classList.add('disabled');
                } else {
                    powerupElement.classList.remove('disabled');
                }
            }
        });
        
        // Update shield indicator
        if (this.hasShield) {
            document.querySelector('[data-powerup="shield"]').classList.add('active');
        } else {
            document.querySelector('[data-powerup="shield"]').classList.remove('active');
        }
    }
    
    formatTime(seconds) {
        return seconds.toString().padStart(3, '0');
    }
    
    playSound(type) {
        if (!this.soundEnabled) return;
        
        // Create audio context and play procedural sounds
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        switch(type) {
            case 'reveal':
                oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                break;
            case 'flag':
                oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                break;
            case 'explosion':
                oscillator.frequency.setValueAtTime(100, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.5);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
                break;
            case 'victory':
                oscillator.frequency.setValueAtTime(523, audioContext.currentTime);
                oscillator.frequency.setValueAtTime(659, audioContext.currentTime + 0.2);
                oscillator.frequency.setValueAtTime(784, audioContext.currentTime + 0.4);
                gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.6);
                break;
            case 'powerup':
                oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.2);
                gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                break;
            case 'achievement':
                for (let i = 0; i < 3; i++) {
                    setTimeout(() => {
                        const osc = audioContext.createOscillator();
                        const gain = audioContext.createGain();
                        osc.connect(gain);
                        gain.connect(audioContext.destination);
                        osc.frequency.setValueAtTime(523 + (i * 131), audioContext.currentTime);
                        gain.gain.setValueAtTime(0.1, audioContext.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                        osc.start();
                        osc.stop(audioContext.currentTime + 0.2);
                    }, i * 100);
                }
                return;
        }
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.5);
    }
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        const button = document.getElementById('soundToggle');
        
        if (this.soundEnabled) {
            button.innerHTML = '<i class="fas fa-volume-up"></i>';
            button.classList.remove('muted');
        } else {
            button.innerHTML = '<i class="fas fa-volume-mute"></i>';
            button.classList.add('muted');
        }
    }
    
    createParticleEffect(x, y, color) {
        const container = document.getElementById('particleContainer');
        
        for (let i = 0; i < 10; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            particle.style.backgroundColor = color;
            particle.style.width = Math.random() * 10 + 5 + 'px';
            particle.style.height = particle.style.width;
            
            const angle = (Math.PI * 2 * i) / 10;
            const velocity = Math.random() * 50 + 25;
            const vx = Math.cos(angle) * velocity;
            const vy = Math.sin(angle) * velocity;
            
            particle.style.setProperty('--vx', vx + 'px');
            particle.style.setProperty('--vy', vy + 'px');
            
            container.appendChild(particle);
            
            setTimeout(() => {
                container.removeChild(particle);
            }, 2000);
        }
    }
    
    createVictoryParticles() {
        const colors = ['#f39c12', '#e74c3c', '#3498db', '#27ae60', '#9b59b6'];
        
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const x = Math.random() * window.innerWidth;
                const y = Math.random() * window.innerHeight;
                const color = colors[Math.floor(Math.random() * colors.length)];
                this.createParticleEffect(x, y, color);
            }, i * 50);
        }
    }
    
    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 2rem;
            border-radius: 10px;
            color: white;
            font-weight: bold;
            z-index: 10000;
            animation: slideInRight 0.3s ease;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        `;
        
        switch(type) {
            case 'success':
                notification.style.background = 'linear-gradient(135deg, #27ae60, #2ecc71)';
                break;
            case 'error':
                notification.style.background = 'linear-gradient(135deg, #e74c3c, #c0392b)';
                break;
            case 'achievement':
                notification.style.background = 'linear-gradient(135deg, #f39c12, #e67e22)';
                break;
            default:
                notification.style.background = 'linear-gradient(135deg, #3498db, #2980b9)';
        }
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => document.body.removeChild(notification), 300);
        }, 3000);
    }
    
    displayAchievements() {
        const container = document.getElementById('achievementsGrid');
        container.innerHTML = this.achievements.map(achievement => `
            <div class="achievement-item ${achievement.unlocked ? 'unlocked' : ''}">
                <div class="achievement-icon">
                    <i class="fas fa-medal"></i>
                </div>
                <div class="achievement-info">
                    <div class="achievement-name">${achievement.name}</div>
                    <div class="achievement-description">${achievement.description}</div>
                </div>
            </div>
        `).join('');
    }
    
    loadStats() {
        const saved = localStorage.getItem('minesweeper_stats');
        return saved ? JSON.parse(saved) : {
            gamesPlayed: 0,
            gamesWon: 0,
            totalMinesFound: 0,
            bestTimes: { easy: null, medium: null, hard: null }
        };
    }
    
    updateStats(won) {
        this.stats.gamesPlayed++;
        if (won) this.stats.gamesWon++;
        this.stats.totalMinesFound += this.mineCount;
        
        // Check achievements based on stats
        if (this.stats.gamesPlayed >= 100) {
            this.checkAchievement('marathon');
        }
        if (this.stats.totalMinesFound >= 1000) {
            this.checkAchievement('mine_hunter');
        }
        
        localStorage.setItem('minesweeper_stats', JSON.stringify(this.stats));
    }
    
    saveBestTime() {
        if (!this.stats.bestTimes[this.currentDifficulty] || 
            this.timer < this.stats.bestTimes[this.currentDifficulty]) {
            this.stats.bestTimes[this.currentDifficulty] = this.timer;
            localStorage.setItem('minesweeper_stats', JSON.stringify(this.stats));
            this.updateLeaderboard();
        }
    }
    
    saveAchievements() {
        localStorage.setItem('minesweeper_achievements', JSON.stringify(this.achievements));
    }
    
    loadAchievements() {
        const saved = localStorage.getItem('minesweeper_achievements');
        if (saved) {
            this.achievements = JSON.parse(saved);
        }
    }
    
    updateLeaderboard() {
        document.querySelectorAll('.leaderboard-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.leaderboard-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.showLeaderboard(tab.dataset.difficulty);
            });
        });
        
        this.showLeaderboard('easy');
    }
    
    showLeaderboard(difficulty) {
        const container = document.getElementById('leaderboardContent');
        const bestTime = this.stats.bestTimes[difficulty];
        
        if (bestTime) {
            container.innerHTML = `
                <div class="leaderboard-entry">
                    <div class="leaderboard-rank">#1</div>
                    <div>Your Best</div>
                    <div class="leaderboard-time">${this.formatTime(bestTime)}s</div>
                </div>
            `;
        } else {
            container.innerHTML = '<p style="text-align: center; color: #7f8c8d; padding: 2rem;">No times recorded yet</p>';
        }
    }
    
    showHints() {
        const hints = [
            "Right-click to flag suspected mines",
            "Numbers show how many mines are adjacent",
            "Use the Scanner powerup in crowded areas",
            "Save your Shield powerup for risky moves",
            "The Detector powerup reveals all mines briefly",
            "Corners and edges are often safer starting points",
            "Use keyboard shortcuts 1-6 for quick powerup access"
        ];
        
        const randomHint = hints[Math.floor(Math.random() * hints.length)];
        this.showNotification(`Hint: ${randomHint}`, 'info');
    }
}

// Global functions for modal handling
function closeModal() {
    document.getElementById('customModal').style.display = 'none';
}

function startCustomGame() {
    const width = parseInt(document.getElementById('customWidth').value);
    const height = parseInt(document.getElementById('customHeight').value);
    const mines = parseInt(document.getElementById('customMines').value);
    
    if (mines >= width * height) {
        alert('Too many mines for the board size!');
        return;
    }
    
    game.width = width;
    game.height = height;
    game.mineCount = mines;
    game.currentDifficulty = 'custom';
    
    closeModal();
    game.newGame();
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Initialize game when page loads
let game;
document.addEventListener('DOMContentLoaded', () => {
    game = new MinesweeperGame();
});