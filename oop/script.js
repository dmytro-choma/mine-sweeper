/* ================= MODEL ================= */

class Cell {
    constructor(row, col) {
        this.row = row;
        this.col = col;
        this.isMine = false;
        this.isOpen = false;
        this.isFlagged = false;
        this.neighborCount = 0;
    }
}

class MinesweeperGame {
    constructor(rows, cols, mines) {
        this.rows = rows;
        this.cols = cols;
        this.totalMines = mines;
        this.grid = [];
        this.gameOver = false;
        this.won = false;
        this.flagsUsed = 0;

        this.init();
    }

    init() {
        this.createGrid();
        this.placeMines();
        this.calculateNumbers();
    }

    createGrid() {
        this.grid = [];
        for (let r = 0; r < this.rows; r++) {
            const row = [];
            for (let c = 0; c < this.cols; c++) {
                row.push(new Cell(r, c));
            }
            this.grid.push(row);
        }
    }

    placeMines() {
        let placed = 0;
        while (placed < this.totalMines) {
            const r = Math.floor(Math.random() * this.rows);
            const c = Math.floor(Math.random() * this.cols);
            if (!this.grid[r][c].isMine) {
                this.grid[r][c].isMine = true;
                placed++;
            }
        }
    }

    calculateNumbers() {
        const getNeighbors = (r, c) => {
            const neighbors = [];
            for (let i = -1; i <= 1; i++) {
                for (let j = -1; j <= 1; j++) {
                    if (i === 0 && j === 0) continue;
                    const nr = r + i, nc = c + j;
                    if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
                        neighbors.push(this.grid[nr][nc]);
                    }
                }
            }
            return neighbors;
        };

        this.grid.forEach(row => {
            row.forEach(cell => {
                if (!cell.isMine) {
                    const neighbors = getNeighbors(cell.row, cell.col);
                    cell.neighborCount = neighbors.filter(n => n.isMine).length;
                }
            });
        });
    }

    // Returns true if state changed and UI needs update
    openCell(r, c) {
        if (this.gameOver) return false;
        const cell = this.grid[r][c];

        if (cell.isOpen || cell.isFlagged) return false;

        if (cell.isMine) {
            cell.isOpen = true;
            this.gameOver = true;
            this.won = false;
            return true;
        }

        this.floodFill(r, c);

        if (this.checkWin()) {
            this.gameOver = true;
            this.won = true;
        }
        return true;
    }

    toggleFlag(r, c) {
        if (this.gameOver) return false;
        const cell = this.grid[r][c];

        if (cell.isOpen) return false;

        if (!cell.isFlagged && this.flagsUsed < this.totalMines) {
            cell.isFlagged = true;
            this.flagsUsed++;
        } else if (cell.isFlagged) {
            cell.isFlagged = false;
            this.flagsUsed--;
        }
        return true;
    }

    floodFill(r, c) {
        if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return;
        const cell = this.grid[r][c];

        if (cell.isOpen || cell.isFlagged || cell.isMine) return;

        cell.isOpen = true;

        if (cell.neighborCount > 0) return;

        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i !== 0 || j !== 0) this.floodFill(r + i, c + j);
            }
        }
    }

    checkWin() {
        return this.grid.every(row => row.every(cell => cell.isMine || cell.isOpen));
    }

    revealAllMines() {
        this.grid.forEach(row => row.forEach(cell => {
            if (cell.isMine) cell.isOpen = true;
        }));
    }
}

/* ================= VIEW / CONTROLLER ================= */

class MinesweeperUI {
    elements = {
        board: document.getElementById('game-board'),
        mineCount: document.getElementById('mine-count'),
        status: document.getElementById('game-status'),
        resetBtn: document.getElementById('reset-btn')
    }

    constructor(game) {
        this.game = game;
        this.elements = {
            board: document.getElementById('game-board'),
            mineCount: document.getElementById('mine-count'),
            status: document.getElementById('game-status'),
            resetBtn: document.getElementById('reset-btn')
        };

        // Bind 'this' for event listeners
        this.handleLeftClick = this.handleLeftClick.bind(this);
        this.handleRightClick = this.handleRightClick.bind(this);
        this.reset = this.reset.bind(this);

        this.init();
    }

    static init() {
        this.renderBoard();
        this.attachEvents();
        this.update();
    }

    renderBoard() {
        this.elements.board.innerHTML = '';
        for (let r = 0; r < this.game.rows; r++) {
            const tr = document.createElement('tr');
            for (let c = 0; c < this.game.cols; c++) {
                const td = document.createElement('td');
                // No data attributes needed, relying on rowIndex/cellIndex
                tr.appendChild(td);
            }
            this.elements.board.appendChild(tr);
        }
    }

    attachEvents() {
        // Event delegation using standard DOM indices
        this.elements.board.addEventListener('click', this.handleLeftClick);
        this.elements.board.addEventListener('contextmenu', this.handleRightClick);
        this.elements.resetBtn.addEventListener('click', this.reset);
    }

    getCoords(e) {
        const td = e.target.closest('td');
        if (!td) return null;

        // STANDARD DOM PROPERTIES
        return {
            r: td.parentNode.rowIndex,
            c: td.cellIndex
        };
    }

    handleLeftClick(e) {
        const coords = this.getCoords(e);
        if (coords) {
            const changed = this.game.openCell(coords.r, coords.c);
            if (changed) this.update();
        }
    }

    handleRightClick(e) {
        e.preventDefault();
        const coords = this.getCoords(e);
        if (coords) {
            const changed = this.game.toggleFlag(coords.r, coords.c);
            if (changed) this.update();
        }
    }

    reset() {
        // Re-initialize Game Model
        this.game = new MinesweeperGame(this.game.rows, this.game.cols, this.game.totalMines);
        // Re-render
        this.renderBoard();
        this.update();
        this.elements.status.textContent = "Playing";
        this.elements.status.style.color = "black";
    }

    update() {
        // Sync DOM with Model
        const rows = this.elements.board.rows;

        // Check for Game Over state
        if (this.game.gameOver) {
            this.elements.status.textContent = this.game.won ? "YOU WIN! 🎉" : "GAME OVER 💀";
            this.elements.status.style.color = this.game.won ? "green" : "red";
            if (!this.game.won) this.game.revealAllMines();
        }

        // Render Grid
        for (let r = 0; r < this.game.rows; r++) {
            for (let c = 0; c < this.game.cols; c++) {
                const cell = this.game.grid[r][c];
                const td = rows[r].cells[c];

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
            }
        }

        this.elements.mineCount.textContent = this.game.totalMines - this.game.flagsUsed;
    }
}

/* ================= INITIALIZATION ================= */

// Instantiate Game with config
const gameLogic = new MinesweeperGame(10, 10, 15);
// Instantiate UI with game logic
new MinesweeperUI(gameLogic);



class Name {

}