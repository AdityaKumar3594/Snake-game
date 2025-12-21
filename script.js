const board = document.querySelector('.board');
const startButton = document.querySelector('.btn-start');
const modal = document.querySelector('.modal');
const scoreElement = document.querySelector('.Score');
const highScoreElement = document.querySelector('.High-score');
const timeElement = document.querySelector('.Time');

// Game configuration - will be dynamically calculated
let GRID_COLS = 20;
let GRID_ROWS = 15;
let BLOCK_SIZE = 30;
const INITIAL_SPEED = 300;
const SPEED_INCREMENT = 10;

// Calculate responsive grid dimensions
function calculateGridDimensions() {
    const boardContainer = board.parentElement;
    const containerRect = boardContainer.getBoundingClientRect();
    
    // Account for padding and info panel
    const availableWidth = containerRect.width - 80; // 40px padding on each side
    const availableHeight = containerRect.height - 200; // Space for info panel and gaps
    
    // Determine optimal block size based on screen size
    if (window.innerWidth <= 480) {
        BLOCK_SIZE = 20;
    } else if (window.innerWidth <= 768) {
        BLOCK_SIZE = 25;
    } else if (window.innerWidth <= 1024) {
        BLOCK_SIZE = 30;
    } else {
        BLOCK_SIZE = 35;
    }
    
    // Calculate grid dimensions
    GRID_COLS = Math.floor(availableWidth / BLOCK_SIZE);
    GRID_ROWS = Math.floor(availableHeight / BLOCK_SIZE);
    
    // Ensure minimum grid size
    GRID_COLS = Math.max(10, Math.min(GRID_COLS, 25));
    GRID_ROWS = Math.max(8, Math.min(GRID_ROWS, 20));
    
    // Update CSS custom properties
    document.documentElement.style.setProperty('--grid-cols', GRID_COLS);
    document.documentElement.style.setProperty('--grid-rows', GRID_ROWS);
    document.documentElement.style.setProperty('--block-size', BLOCK_SIZE + 'px');
}

// Game state
let snake = [];
let direction = "right";
let nextDirection = "right";
let food = {};
let gameRunning = false;
let intervalId = null;
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameStartTime = 0;
let timeIntervalId = null;

// Game blocks storage
const blocks = {};

// Initialize high score display
highScoreElement.textContent = highScore;

/* Create game grid */
function createGrid() {
    // Calculate responsive dimensions
    calculateGridDimensions();
    
    // Clear existing blocks
    board.innerHTML = '';
    
    // Clear blocks object
    Object.keys(blocks).forEach(key => delete blocks[key]);
    
    // Create new grid
    for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
            const block = document.createElement('div');
            block.classList.add('block');
            board.appendChild(block);
            blocks[`${row}-${col}`] = block;
        }
    }
}

/* Initialize game state */
function initGame() {
    snake = [{ x: Math.floor(GRID_ROWS / 2), y: Math.floor(GRID_COLS / 2) }];
    direction = "right";
    nextDirection = "right";
    score = 0;
    gameStartTime = Date.now();
    updateScore();
    generateFood();
}

/* Generate food at random position */
function generateFood() {
    do {
        food = {
            x: Math.floor(Math.random() * GRID_ROWS),
            y: Math.floor(Math.random() * GRID_COLS)
        };
    } while (snake.some(segment => segment.x === food.x && segment.y === food.y));
}

/* Update score display */
function updateScore() {
    scoreElement.textContent = score;
    if (score > highScore) {
        highScore = score;
        highScoreElement.textContent = highScore;
        localStorage.setItem('snakeHighScore', highScore);
    }
}

/* Update time display */
function updateTime() {
    const elapsed = Math.floor((Date.now() - gameStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60).toString().padStart(2, '0');
    const seconds = (elapsed % 60).toString().padStart(2, '0');
    timeElement.textContent = `${minutes}:${seconds}`;
}

/* Clear all visual elements */
function clearBoard() {
    Object.values(blocks).forEach(block => {
        block.classList.remove('fill', 'food', 'snake-head');
    });
}

/* Render game state */
function render() {
    clearBoard();
    
    // Render snake
    snake.forEach((segment, index) => {
        const block = blocks[`${segment.x}-${segment.y}`];
        if (block) {
            block.classList.add('fill');
            if (index === 0) {
                block.classList.add('snake-head');
            }
        }
    });
    
    // Render food
    const foodBlock = blocks[`${food.x}-${food.y}`];
    if (foodBlock) {
        foodBlock.classList.add('food');
    }
}

/* Game logic update */
function update() {
    if (!gameRunning) return;
    
    // Update direction (prevents rapid direction changes)
    direction = nextDirection;
    
    // Calculate new head position
    const head = { ...snake[0] };
    
    switch (direction) {
        case "up": head.x -= 1; break;
        case "down": head.x += 1; break;
        case "left": head.y -= 1; break;
        case "right": head.y += 1; break;
    }
    
    // Check wall collision
    if (head.x < 0 || head.x >= GRID_ROWS || head.y < 0 || head.y >= GRID_COLS) {
        gameOver("Hit the wall!");
        return;
    }
    
    // Check self collision
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver("Hit yourself!");
        return;
    }
    
    // Add new head
    snake.unshift(head);
    
    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        score++;
        updateScore();
        generateFood();
        
        // Increase speed slightly
        if (intervalId) {
            clearInterval(intervalId);
            const newSpeed = Math.max(100, INITIAL_SPEED - (score * SPEED_INCREMENT));
            intervalId = setInterval(update, newSpeed);
        }
    } else {
        // Remove tail if no food eaten
        snake.pop();
    }
    
    render();
}

/* Game over handler */
function gameOver(reason) {
    gameRunning = false;
    clearInterval(intervalId);
    clearInterval(timeIntervalId);
    intervalId = null;
    timeIntervalId = null;
    
    // Re-enable page scrolling
    document.body.classList.remove('game-active');
    
    setTimeout(() => {
        showGameOverModal(reason);
    }, 100);
}

/* Show game over modal */
function showGameOverModal(reason) {
    const gameOverHtml = `
        <div class="game-over">
            <h3>Game Over!</h3>
            <p>${reason}</p>
            <p>Score: ${score}</p>
            <p>High Score: ${highScore}</p>
            <div>
                <button class="btn btn-restart">Play Again</button>
                <button class="btn btn-menu">Main Menu</button>
            </div>
        </div>
    `;
    
    modal.innerHTML = gameOverHtml;
    modal.style.display = "grid";
    
    // Add event listeners
    modal.querySelector('.btn-restart').addEventListener('click', startGame);
    modal.querySelector('.btn-menu').addEventListener('click', showMainMenu);
}

/* Show main menu */
function showMainMenu() {
    const mainMenuHtml = `
        <div class="start-game">
            <h3>Welcome to Snake Game</h3>
            <button class="btn btn-start">Start Game</button>
        </div>
    `;
    
    modal.innerHTML = mainMenuHtml;
    modal.style.display = "grid";
    
    // Re-enable page scrolling
    document.body.classList.remove('game-active');
    
    // Reset displays
    scoreElement.textContent = "0";
    timeElement.textContent = "00:00";
    clearBoard();
    
    // Add event listener
    modal.querySelector('.btn-start').addEventListener('click', startGame);
}

/* Start game */
function startGame() {
    modal.style.display = "none";
    gameRunning = true;
    
    // Prevent page scrolling during game
    document.body.classList.add('game-active');
    
    initGame();
    render();
    
    // Start game loop
    if (intervalId) clearInterval(intervalId);
    if (timeIntervalId) clearInterval(timeIntervalId);
    
    intervalId = setInterval(update, INITIAL_SPEED);
    timeIntervalId = setInterval(updateTime, 1000);
}

/* Keyboard controls */
document.addEventListener("keydown", (event) => {
    // Check if it's an arrow key or spacebar
    const gameKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "];
    
    if (gameKeys.includes(event.key)) {
        // Always prevent default behavior (scrolling) for game keys
        event.preventDefault();
        
        // Only handle game controls when game is running
        if (!gameRunning) return;
        
        switch (event.key) {
            case "ArrowUp":
                if (direction !== "down") nextDirection = "up";
                break;
            case "ArrowDown":
                if (direction !== "up") nextDirection = "down";
                break;
            case "ArrowLeft":
                if (direction !== "right") nextDirection = "left";
                break;
            case "ArrowRight":
                if (direction !== "left") nextDirection = "right";
                break;
            case " ": // Spacebar to pause/resume
                if (intervalId) {
                    clearInterval(intervalId);
                    clearInterval(timeIntervalId);
                    intervalId = null;
                    timeIntervalId = null;
                } else {
                    const currentSpeed = Math.max(100, INITIAL_SPEED - (score * SPEED_INCREMENT));
                    intervalId = setInterval(update, currentSpeed);
                    timeIntervalId = setInterval(updateTime, 1000);
                }
                break;
        }
    }
});

/* Initialize game */
createGrid();
startButton.addEventListener('click', startGame);

// Handle window resize
window.addEventListener('resize', () => {
    if (!gameRunning) {
        createGrid();
        clearBoard();
    }
});

// Handle orientation change on mobile
window.addEventListener('orientationchange', () => {
    setTimeout(() => {
        if (!gameRunning) {
            createGrid();
            clearBoard();
        }
    }, 100);
});
