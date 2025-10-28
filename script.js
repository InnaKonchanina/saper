const gridElement = document.getElementById('gameGrid');
const startButton = document.getElementById('startButton');
const messageElement = document.getElementById('message');
const minesLeftElement = document.getElementById('mines-left');

// --- НАСТРОЙКИ ИГРЫ ---
const ROWS = 10;
const COLS = 10;
const MINES = 10;
let board = [];
let isGameOver = false;
let minesFlagged = 0;

// --- ОБРАБОТЧИК КНОПКИ СТАРТА ---
startButton.addEventListener('click', startGame);

// --- 1. ФУНКЦИЯ НАЧАЛА ИГРЫ ---
function startGame() {
    // Сброс состояния
    isGameOver = false;
    minesFlagged = 0;
    board = [];
    gridElement.innerHTML = '';
    messageElement.classList.add('hidden');
    messageElement.textContent = '';
    minesLeftElement.textContent = MINES;
    
    // Установка стилей сетки (для CSS Grid)
    gridElement.style.gridTemplateColumns = `repeat(${COLS}, 30px)`;
    gridElement.style.gridTemplateRows = `repeat(${ROWS}, 30px)`;

    initializeBoard(); // Инициализация данных
    placeMines();      // Размещение мин
    calculateNumbers(); // Расчет соседних мин
    createDOMGrid();    // Создание HTML-элементов
}

// --- 2. Инициализация массива данных ---
function initializeBoard() {
    for (let r = 0; r < ROWS; r++) {
        board[r] = [];
        for (let c = 0; c < COLS; c++) {
            board[r][c] = {
                isMine: false,
                neighborMines: 0,
                isRevealed: false,
                isFlagged: false,
                element: null // Ссылка на DOM-элемент
            };
        }
    }
}

// --- 3. Размещение мин ---
function placeMines() {
    let minesPlaced = 0;
    while (minesPlaced < MINES) {
        const r = Math.floor(Math.random() * ROWS);
        const c = Math.floor(Math.random() * COLS);

        if (!board[r][c].isMine) {
            board[r][c].isMine = true;
            minesPlaced++;
        }
    }
}

// --- 4. Расчет соседних мин ---
function calculateNumbers() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (!board[r][c].isMine) {
                let count = 0;
                // Проверяем 8 соседей
                getNeighbors(r, c).forEach(([nr, nc]) => {
                    if (board[nr][nc].isMine) {
                        count++;
                    }
                });
                board[r][c].neighborMines = count;
            }
        }
    }
}

// --- 5. Создание DOM-элементов ---
function createDOMGrid() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cellElement = document.createElement('div');
            cellElement.classList.add('cell');
            cellElement.dataset.row = r;
            cellElement.dataset.col = c;
            
            // Сохраняем ссылку на элемент в массиве данных
            board[r][c].element = cellElement;

            // Назначаем обработчики
            cellElement.addEventListener('click', handleLeftClick);
            cellElement.addEventListener('contextmenu', handleRightClick);
            
            gridElement.appendChild(cellElement);
        }
    }
}

// --- 6. Обработка левого клика (Открытие) ---
function handleLeftClick(e) {
    if (isGameOver) return;

    // e.target может быть внутренним содержимым, поэтому используем closest
    const targetCell = e.target.closest('.cell');
    if (!targetCell) return;

    const r = parseInt(targetCell.dataset.row);
    const c = parseInt(targetCell.dataset.col);
    const cellData = board[r][c];

    if (cellData.isRevealed || cellData.isFlagged) return;

    if (cellData.isMine) {
        // Поражение
        cellData.element.classList.add('mine');
        cellData.element.textContent = '💣';
        revealAllMines();
        endGame(false);
    } else {
        // Открытие клетки
        revealCell(r, c);
        checkWin();
    }
}

// --- 7. Обработка правого клика (Флаг) ---
function handleRightClick(e) {
    e.preventDefault(); // Запрещаем вызов контекстного меню браузера
    if (isGameOver) return;

    const r = parseInt(e.target.dataset.row);
    const c = parseInt(e.target.dataset.col);
    const cellData = board[r][c];
    
    if (cellData.isRevealed) return;

    // Переключение флага
    cellData.isFlagged = !cellData.isFlagged;

    if (cellData.isFlagged) {
        cellData.element.classList.add('flag');
        cellData.element.textContent = '🚩';
        minesFlagged++;
    } else {
        cellData.element.classList.remove('flag');
        cellData.element.textContent = '';
        minesFlagged--;
    }
    
    // Обновление счетчика
    minesLeftElement.textContent = MINES - minesFlagged;
    
    checkWin();
}

// --- 8. Рекурсивное открытие пустых клеток ---
function revealCell(r, c) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return; // Выход за пределы
    
    const cellData = board[r][c];
    if (cellData.isRevealed || cellData.isFlagged) return; // Уже открыта или флаг

    cellData.isRevealed = true;
    cellData.element.classList.add('revealed');
    cellData.element.textContent = cellData.neighborMines > 0 ? cellData.neighborMines : '';
    
    // Добавляем класс для цвета числа
    if (cellData.neighborMines > 0) {
         cellData.element.classList.add(`n${cellData.neighborMines}`);
    }

    // Если клетка пустая (0), рекурсивно открываем соседей
    if (cellData.neighborMines === 0) {
        getNeighbors(r, c).forEach(([nr, nc]) => {
            revealCell(nr, nc); // Рекурсивный вызов
        });
    }
}

// --- 9. Вспомогательная функция: Получение соседей ---
function getNeighbors(r, c) {
    const neighbors = [];
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue; // Пропускаем саму клетку
            
            const nr = r + dr;
            const nc = c + dc;

            // Проверка на выход за границы
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                neighbors.push([nr, nc]);
            }
        }
    }
    return neighbors;
}

// --- 10. Проверка на победу ---
function checkWin() {
    let revealedCount = 0;
    
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cellData = board[r][c];
            if (cellData.isRevealed) {
                revealedCount++;
            }
        }
    }

    // Победа: Открыты все клетки, которые не являются минами
    if (revealedCount === (ROWS * COLS) - MINES) {
        endGame(true);
    }
}

// --- 11. Завершение игры ---
function endGame(isWin) {
    isGameOver = true;
    messageElement.classList.remove('hidden');
    if (isWin) {
        messageElement.textContent = '🎉 Перемога! 🎉 Ви зачистили поле!';
    } else {
        messageElement.textContent = '💥 Пораска! Ви нажали на міну.';
    }
}

// --- 12. Показать все мины при проигрыше ---
function revealAllMines() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cellData = board[r][c];
            if (cellData.isMine && !cellData.isRevealed) {
                cellData.element.classList.add('mine');
                cellData.element.textContent = '💣';
            }
        }
    }
}

// Инициализируем игру при загрузке страницы
startGame();