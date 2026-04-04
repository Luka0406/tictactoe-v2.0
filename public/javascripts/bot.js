const boardElement = document.getElementById('board');
const restartButton = document.getElementById('restart-button');

const board = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0]
];

const nextPlayer = (currentBoard) => {
    let x = 0;
    let o = 0;

    currentBoard.forEach((row) => {
        row.forEach((cell) => {
            if (cell === 1) {
                x++;
            } else if (cell === -1) {
                o++;
            }
        });
    });

    return x > o ? -1 : 1;
};

const possibleActions = (currentBoard) => {
    const actions = [];

    currentBoard.forEach((row, i) => {
        row.forEach((cell, j) => {
            if (cell === 0) {
                actions.push([i, j]);
            }
        });
    });

    return actions;
};

const winner = (currentBoard) => {
    const lines = [...currentBoard];

    for (let col = 0; col < currentBoard.length; col++) {
        const column = [];

        for (let row = 0; row < currentBoard.length; row++) {
            column.push(currentBoard[row][col]);
        }

        lines.push(column);
    }

    lines.push([currentBoard[0][0], currentBoard[1][1], currentBoard[2][2]]);
    lines.push([currentBoard[0][2], currentBoard[1][1], currentBoard[2][0]]);

    for (const line of lines) {
        if (line.every((value) => value === 1)) {
            return 1;
        }

        if (line.every((value) => value === -1)) {
            return -1;
        }
    }

    return 0;
};

const isTerminal = (currentBoard) => {
    if (winner(currentBoard) !== 0) {
        return true;
    }

    return currentBoard.every((row) => row.every((cell) => cell !== 0));
};

const result = (currentBoard, action) => {
    const newBoard = currentBoard.map((row) => [...row]);
    newBoard[action[0]][action[1]] = nextPlayer(currentBoard);
    return newBoard;
};

const minValue = (currentBoard) => {
    if (isTerminal(currentBoard)) {
        return winner(currentBoard);
    }

    let value = Infinity;

    possibleActions(currentBoard).forEach((action) => {
        value = Math.min(value, maxValue(result(currentBoard, action)));
    });

    return value;
};

const maxValue = (currentBoard) => {
    if (isTerminal(currentBoard)) {
        return winner(currentBoard);
    }

    let value = -Infinity;

    possibleActions(currentBoard).forEach((action) => {
        value = Math.max(value, minValue(result(currentBoard, action)));
    });

    return value;
};

const minimax = (currentBoard) => {
    const player = nextPlayer(currentBoard);
    const actions = possibleActions(currentBoard);

    let bestAction = null;

    if (player === 1) {
        let value = -Infinity;

        actions.forEach((action) => {
            const score = minValue(result(currentBoard, action));

            if (score > value) {
                value = score;
                bestAction = action;
            }
        });
    } else {
        let value = Infinity;

        actions.forEach((action) => {
            const score = maxValue(result(currentBoard, action));

            if (score < value) {
                value = score;
                bestAction = action;
            }
        });
    }

    return bestAction;
};

const winnerLabel = (currentBoard) => {
    const winningPlayer = winner(currentBoard);

    if (winningPlayer === 1) {
        return 'X';
    }

    if (winningPlayer === -1) {
        return 'O';
    }

    return 'Draw';
};

const updateCell = (row, col, value) => {
    const element = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);

    if (!element) {
        return;
    }

    element.textContent = value === 1 ? 'X' : 'O';
};

const resetBoard = () => {
    board.forEach((row, rowIndex) => {
        row.forEach((cell, colIndex) => {
            board[rowIndex][colIndex] = 0;
            const element = document.querySelector(`[data-row="${rowIndex}"][data-col="${colIndex}"]`);

            if (element) {
                element.textContent = '';
            }
        });
    });
};

const finishIfNeeded = () => {
    if (!isTerminal(board)) {
        return false;
    }

    alert(`Game ended. Winner: ${winnerLabel(board)}`);
    return true;
};

const playBot = () => {
    if (nextPlayer(board) !== -1) {
        alert('Player is on move!');
        return;
    }

    if (finishIfNeeded()) {
        return;
    }

    const action = minimax(board);

    if (!action) {
        finishIfNeeded();
        return;
    }

    board[action[0]][action[1]] = -1;
    updateCell(action[0], action[1], -1);

    finishIfNeeded();
};

const makeMove = (row, col) => {
    if (nextPlayer(board) !== 1) {
        alert('Bot is on move!');
        return;
    }

    if (isTerminal(board)) {
        finishIfNeeded();
        return;
    }

    if (board[row][col] !== 0) {
        alert('Illegal move!');
        return;
    }

    board[row][col] = 1;
    updateCell(row, col, 1);

    if (!finishIfNeeded()) {
        playBot();
    }
};

board.forEach((row, i) => {
    row.forEach((cell, j) => {
        const div = document.createElement('div');

        div.classList.add('cell');
        div.dataset.row = `${i}`;
        div.dataset.col = `${j}`;
        div.addEventListener('click', () => makeMove(i, j));

        boardElement.appendChild(div);
    });
});

if (restartButton) {
    restartButton.addEventListener('click', resetBoard);
}
