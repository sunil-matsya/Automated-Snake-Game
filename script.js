/**
 * Automated Snake Game
 * Uses algorithms to play itself.
 */

// Game Configuration
const GRID_SIZE = 20; // 20x20 grid
const CELL_SIZE = 20; // 20px per cell
const CANVAS_SIZE = 400;

// DOM Elements
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const overlay = document.getElementById('overlay');
const overlayMessage = document.getElementById('overlayMessage');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stepBtn = document.getElementById('stepBtn');
const speedSlider = document.getElementById('speedSlider');

const targetStatusEl = document.getElementById('targetStatus');
const pathLengthEl = document.getElementById('pathLength');
const strategyTypeEl = document.getElementById('strategyType');

// Game State
let snake = [];
let food = { x: 0, y: 0 };
let score = 0;
let highScore = 0;
let gameInterval;
let isPaused = false;
let isGameOver = false;
let tickRate = 50; // ms per frame
let currentPath = [];

// Directions
const UP = { x: 0, y: -1 };
const DOWN = { x: 0, y: 1 };
const LEFT = { x: -1, y: 0 };
const RIGHT = { x: 1, y: 0 };
const DIRS = [UP, RIGHT, DOWN, LEFT];

// Initialize Game
function initGame() {
    // Starting position (middle of grid)
    const startX = Math.floor(GRID_SIZE / 2);
    const startY = Math.floor(GRID_SIZE / 2);
    
    // Initial snake size: 3 blocks
    snake = [
        { x: startX, y: startY },
        { x: startX, y: startY + 1 },
        { x: startX, y: startY + 2 }
    ];
    
    score = 0;
    scoreEl.textContent = score;
    currentPath = [];
    isGameOver = false;
    
    spawnFood();
    overlay.classList.add('hidden');
    
    if (gameInterval) clearInterval(gameInterval);
    if (!isPaused) {
        startGameLoop();
    }
    draw();
}

function startGameLoop() {
    gameInterval = setInterval(gameStep, tickRate);
}

function stopGameLoop() {
    clearInterval(gameInterval);
}

function spawnFood() {
    let newFood;
    let safe = false;
    
    while (!safe) {
        newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
        
        // Ensure food doesn't spawn on the snake
        safe = !snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    
    food = newFood;
}

// Draw the game board
function draw() {
    // Clear canvas
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    
    // Draw grid lines
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= CANVAS_SIZE; i += CELL_SIZE) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, CANVAS_SIZE);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(CANVAS_SIZE, i);
        ctx.stroke();
    }
    
    // Draw current intended path overlay
    if (currentPath && currentPath.length > 0) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.4)';
        for (let node of currentPath) {
            ctx.fillRect(node.x * CELL_SIZE, node.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
    }
    
    // Draw food
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(
        food.x * CELL_SIZE + CELL_SIZE / 2, 
        food.y * CELL_SIZE + CELL_SIZE / 2, 
        CELL_SIZE / 2 - 2, 
        0, Math.PI * 2
    );
    ctx.fill();
    
    // Draw snake
    for (let i = 0; i < snake.length; i++) {
        const segment = snake[i];
        
        // Head is a different color
        if (i === 0) {
            ctx.fillStyle = '#22c55e';
        } else {
            // Gradient slightly from head to tail
            const lightness = Math.max(40, 80 - (i * 1));
            ctx.fillStyle = `hsl(142, 71%, ${lightness}%)`;
        }
        
        ctx.fillRect(
            segment.x * CELL_SIZE + 1, 
            segment.y * CELL_SIZE + 1, 
            CELL_SIZE - 2, 
            CELL_SIZE - 2
        );
    }
}

// ----------------------------------------------------
// AUTO-PLAYER LOGIC (THE BRAIN)
// ----------------------------------------------------

/**
 * Returns valid neighbors for a given position
 * Avoids walls and snake body
 */
function getValidNeighbors(pos, currentSnake, willGrow = false) {
    const neighbors = [];
    for (const dir of DIRS) {
        const nx = pos.x + dir.x;
        const ny = pos.y + dir.y;
        
        if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
        
        const hitBody = currentSnake.some((segment, index) => {
            // If the snake won't grow on this step, the tail will move, freeing up space.
            if (!willGrow && index === currentSnake.length - 1) return false;
            return segment.x === nx && segment.y === ny;
        });
        
        if (!hitBody) {
            neighbors.push({ x: nx, y: ny });
        }
    }
    return neighbors;
}

/**
 * BFS to find shortest path from start to target
 */
function bfs(startPos, targetPos, currentSnake) {
    const queue = [{ pos: startPos, path: [] }];
    const visited = new Set();
    visited.add(`${startPos.x},${startPos.y}`);
    
    while (queue.length > 0) {
        const { pos, path } = queue.shift();
        
        if (pos.x === targetPos.x && pos.y === targetPos.y) {
            return path;
        }
        
        for (const neighbor of getValidNeighbors(pos, currentSnake, false)) {
            const key = `${neighbor.x},${neighbor.y}`;
            if (!visited.has(key)) {
                visited.add(key);
                queue.push({
                    pos: neighbor,
                    path: [...path, neighbor]
                });
            }
        }
    }
    return null;
}

function simulatePath(path, currentSnake) {
    let simSnake = [...currentSnake];
    for (let pos of path) {
        simSnake.unshift(pos);
        if (pos.x === food.x && pos.y === food.y) {
            // Tail does not move when food is eaten
        } else {
            simSnake.pop();
        }
    }
    return simSnake;
}

function isSafe(path, currentSnake) {
    if (!path || path.length === 0) return false;
    const simSnake = simulatePath(path, currentSnake);
    const simHead = simSnake[0];
    const simTail = simSnake[simSnake.length - 1];
    
    // Check if there's a path from simulated head to simulated tail
    const pathToTail = bfs(simHead, simTail, simSnake);
    return pathToTail !== null;
}

function findSafeFallback(currentSnake) {
    const head = currentSnake[0];
    const neighbors = getValidNeighbors(head, currentSnake, false);
    
    let bestMove = null;
    let maxDist = -1;
    
    // Attempt 1: Take the longest path that leads to the tail
    for (const neighbor of neighbors) {
        const simSnake = simulatePath([neighbor], currentSnake);
        const simTail = simSnake[simSnake.length - 1]; // Current simulated tail
        const pathToTail = bfs(simSnake[0], simTail, simSnake);
        
        if (pathToTail) {
            if (pathToTail.length > maxDist) {
                maxDist = pathToTail.length;
                bestMove = neighbor;
            }
        }
    }
    
    // Attempt 2: If no path to tail, just pick the neighbor with the most open space
    if (!bestMove && neighbors.length > 0) {
        let maxSpace = -1;
        for (const neighbor of neighbors) {
            const space = countFreeSpace(neighbor, currentSnake, 50);
            if (space > maxSpace) {
                maxSpace = space;
                bestMove = neighbor;
            }
        }
    }
    
    return bestMove ? [bestMove] : null;
}

function countFreeSpace(startPos, currentSnake, limit) {
    const queue = [startPos];
    const visited = new Set();
    visited.add(`${startPos.x},${startPos.y}`);
    let count = 0;
    
    while (queue.length > 0 && count < limit) {
        const pos = queue.shift();
        count++;
        // Notice we assume snake won't grow during arbitrary space wandering
        for (const neighbor of getValidNeighbors(pos, currentSnake, false)) {
             const key = `${neighbor.x},${neighbor.y}`;
             if (!visited.has(key)) {
                 visited.add(key);
                 queue.push(neighbor);
             }
        }
    }
    return count;
}

function decideNextMove() {
    const head = snake[0];
    
    let pathToFood = bfs(head, food, snake);
    let strategy = "Food Search (BFS)";
    
    // Unsafe check
    if (pathToFood && !isSafe(pathToFood, snake)) {
        pathToFood = null; 
    }
    
    // Fallback
    if (!pathToFood) {
        strategy = "Survival Fallback";
        pathToFood = findSafeFallback(snake);
    }
    
    // Display status
    targetStatusEl.textContent = strategy;
    strategyTypeEl.textContent = pathToFood ? "Path Analyzed" : "Trapped / Blind Step";
    pathLengthEl.textContent = pathToFood ? pathToFood.length : 0;
    
    if (pathToFood && pathToFood.length > 0) {
        currentPath = pathToFood;
        return currentPath[0]; 
    }
    
    // End of the line, just pick any valid neighbor to delay death
    const neighbors = getValidNeighbors(head, snake, false);
    if (neighbors.length > 0) {
         return neighbors[0];
    }
    
    // Guaranteed death move
    return { x: head.x + DIRS[0].x, y: head.y + DIRS[0].y }; 
}

function gameStep() {
    const nextMove = decideNextMove();
    
    // Collision checking (boundary)
    if (nextMove.x < 0 || nextMove.x >= GRID_SIZE || nextMove.y < 0 || nextMove.y >= GRID_SIZE) {
        gameOver();
        return;
    }
    
    const isEating = (nextMove.x === food.x && nextMove.y === food.y);
    
    // Self collision
    const hitSelf = snake.some((segment, index) => {
        if (!isEating && index === snake.length - 1) return false;
        return segment.x === nextMove.x && segment.y === nextMove.y;
    });
    
    if (hitSelf) {
        gameOver();
        return;
    }
    
    snake.unshift(nextMove);
    
    if (isEating) {
        score += 10;
        scoreEl.textContent = score;
        spawnFood();
    } else {
        snake.pop(); 
    }
    
    draw();
}

function gameOver() {
    isGameOver = true;
    stopGameLoop();
    overlayMessage.textContent = "Game Over";
    overlay.classList.remove('hidden');
    
    if (score > highScore) {
        highScore = score;
        highScoreEl.textContent = highScore;
    }
}

// Event Listeners
restartBtn.addEventListener('click', () => {
    initGame();
});

pauseBtn.addEventListener('click', () => {
    if (isGameOver) return;
    
    isPaused = !isPaused;
    if (isPaused) {
        pauseBtn.textContent = 'Resume Simulation';
        stepBtn.disabled = false;
        stopGameLoop();
    } else {
        pauseBtn.textContent = 'Pause Simulation';
        stepBtn.disabled = true;
        startGameLoop();
    }
});

stepBtn.addEventListener('click', () => {
    if (isPaused && !isGameOver) {
        gameStep();
    }
});

speedSlider.addEventListener('input', (e) => {
    // Invert the slider value so sliding right makes it faster (lower delay)
    // Slider is 10 to 200. Let's say max speed = 10ms, min = 200ms
    tickRate = parseInt(e.target.value);
    if (!isPaused && !isGameOver) {
        stopGameLoop();
        startGameLoop();
    }
});

// Start the game initially
initGame();
