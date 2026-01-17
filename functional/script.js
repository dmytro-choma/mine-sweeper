/* ================= CONFIGURATION ================= */
const CONFIG = {
    ROWS: 10,
    COLS: 10,
    MINES: 15
};

/* ================= STATE MANAGEMENT (FUNCTIONAL) ================= */

const createGrid = (rows, cols) => {
    const grid = [];
    for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
            row.push({
                row: r,
                col: c,
                isMine: false,
                isOpen: false,
                isFlagged: false,
                neighborCount: 0
            });
        }
        grid.push(row);
    }
    return grid;
};

const placeMines = (grid, mineCount) => {
    let minesPlaced = 0;
    const totalCells = grid.length * grid[0].length;
    if (mineCount >= totalCells) return grid;

    while (minesPlaced < mineCount) {
        const r = Math.floor(Math.random() * grid.length);
        const c = Math.floor(Math.random() * grid[0].length);
        if (!grid[r][c].isMine) {
            grid[r][c].isMine = true;
            minesPlaced++;
        }
    }
    return grid;
};

const calculateNumbers = (grid) => {
    const rows = grid.length;
    const cols = grid[0].length;

    const getNeighbors = (r, c) => {
        const neighbors = [];
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i === 0 && j === 0) continue;
                const nr = r + i;
                const nc = c + j;
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
                    neighbors.push(grid[nr][nc]);
                }
            }
        }
        return neighbors;
    };

    grid.forEach(row => {
        row.forEach(cell => {
            if (!cell.isMine) {
                const neighbors = getNeighbors(cell.row, cell.col);
                cell.neighborCount = neighbors.filter(n => n.isMine).length;
            }
        });
    });
    return grid;
};

const floodFill = (grid, r, c) => {
    const rows = grid.length;
    const cols = grid[0].length;

    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    const cell = grid[r][c];

    if (cell.isOpen || cell.isFlagged || cell.isMine) return;

    cell.isOpen = true;

    if (cell.neighborCount > 0) return;

    for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            if (i !== 0 || j !== 0) floodFill(grid, r + i, c + j);
        }
    }
};

const checkWinCondition = (grid) => {
    return grid.every(row => row.every(cell => cell.isMine || cell.isOpen));
};

/* ================= DOM / UI FUNCTIONS ================= */

const elements = {
    board: document.getElementById('game-board'),
    mineCount: document.getElementById('mine-count'),
    status: document.getElementById('game-status'),
    resetBtn: document.getElementById('reset-btn')
};

let gameState = {
    grid: [],
    gameOver: false,
    flagsUsed: 0
};

const renderBoard = (grid) => {
    elements.board.innerHTML = '';

    // We do NOT add data attributes here anymore.
    // We rely on the natural DOM order.
    grid.forEach(() => {
        const tr = document.createElement('tr');
        grid[0].forEach(() => {
            const td = document.createElement('td');
            tr.appendChild(td);
        });
        elements.board.appendChild(tr);
    });
};

const updateUI = (grid) => {
    const tableRows = elements.board.rows;

    grid.forEach((row, r) => {
        row.forEach((cell, c) => {
            const td = tableRows[r].cells[c]; // Access via Table API

            td.className = '';
            td.textContent = '';
            td.removeAttribute('data-val');

            if (cell.isOpen) {
                td.classList.add('open');
                if (cell.isMine) {
                    td.classList.add('mine');
                    td.textContent = '💣';
                } else if (cell.neighborCount > 0) {
                    td.textContent = cell.neighborCount;
                    td.setAttribute('data-val', cell.neighborCount);
                }
            } else if (cell.isFlagged) {
                td.classList.add('flagged');
                td.textContent = '🚩';
            }
        });
    });

    elements.mineCount.textContent = CONFIG.MINES - gameState.flagsUsed;
};

const setGameOver = (won) => {
    gameState.gameOver = true;
    elements.status.textContent = won ? "YOU WIN! 🎉" : "GAME OVER 💀";
    elements.status.style.color = won ? "green" : "red";

    if (!won) {
        gameState.grid.forEach(row => row.forEach(cell => {
            if (cell.isMine) cell.isOpen = true;
        }));
        updateUI(gameState.grid);
    }
};

/* ================= GAME CONTROLLER ================= */

const handleCellClick = (r, c) => {
    if (gameState.gameOver) return;
    const cell = gameState.grid[r][c];

    if (cell.isFlagged || cell.isOpen) return;

    if (cell.isMine) {
        cell.isOpen = true;
        setGameOver(false);
    } else {
        floodFill(gameState.grid, r, c);
        updateUI(gameState.grid);
        if (checkWinCondition(gameState.grid)) setGameOver(true);
    }
};

const handleRightClick = (r, c) => {
    if (gameState.gameOver) return;
    const cell = gameState.grid[r][c];

    if (cell.isOpen) return;

    if (!cell.isFlagged && gameState.flagsUsed < CONFIG.MINES) {
        cell.isFlagged = true;
        gameState.flagsUsed++;
    } else if (cell.isFlagged) {
        cell.isFlagged = false;
        gameState.flagsUsed--;
    }
    updateUI(gameState.grid);
};

/* ================= HELPER: GET COORDINATES ================= */

/**
 * Extracts row and column index from the clicked DOM element
 * utilizing standard DOM properties .rowIndex and .cellIndex
 */
const getCoordsFromEvent = (e) => {
    // Ensure we are clicking a TD (or something inside it)
    const td = e.target.closest('td');
    if (!td) return null;

    // The TR is the parent of the TD
    const tr = td.parentNode;

    // Check if valid table row/cell
    if (tr.tagName !== 'TR') return null;

    return {
        r: tr.rowIndex,
        c: td.cellIndex
    };
};

/* ================= EVENT LISTENERS ================= */

elements.board.addEventListener('click', (e) => {
    const coords = getCoordsFromEvent(e);
    if (coords) {
        handleCellClick(coords.r, coords.c);
    }
});

elements.board.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const coords = getCoordsFromEvent(e);
    if (coords) {
        handleRightClick(coords.r, coords.c);
    }
});

elements.resetBtn.addEventListener('click', initGame);

/* ================= INITIALIZATION ================= */

function initGame() {
    let grid = createGrid(CONFIG.ROWS, CONFIG.COLS);
    grid = placeMines(grid, CONFIG.MINES);
    grid = calculateNumbers(grid);

    gameState = {
        grid: grid,
        gameOver: false,
        flagsUsed: 0
    };

    renderBoard(grid);
    updateUI(grid);
    elements.status.textContent = "Playing";
    elements.status.style.color = "black";
}

initGame();