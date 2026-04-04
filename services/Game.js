class Game {
  constructor(playerX, playerO) {
    this.id = `game-${playerX.id}-${playerO.id}-${Date.now()}`;
    this.players = {
      X: playerX,
      O: playerO,
    };
    this.board = ['', '', '', '', '', '', '', '', ''];
    this.turn = 'X';
    this.winner = null;
    this.isOver = false;
    this.pendingRematchBy = null;
  }

  getPlayerData() {
    return [
      {
        socket: this.players.X,
        payload: {
          gameId: this.id,
          symbol: 'X',
          opponentId: this.players.O.id,
          board: this.board,
          turn: this.turn,
        },
      },
      {
        socket: this.players.O,
        payload: {
          gameId: this.id,
          symbol: 'O',
          opponentId: this.players.X.id,
          board: this.board,
          turn: this.turn,
        },
      },
    ];
  }

  getSymbolBySocketId(socketId) {
    if (this.players.X.id === socketId) {
      return 'X';
    }

    if (this.players.O.id === socketId) {
      return 'O';
    }

    return null;
  }

  getOpponentSymbol(symbol) {
    return symbol === 'X' ? 'O' : 'X';
  }

  makeMove(socketId, index) {
    var symbol = this.getSymbolBySocketId(socketId);

    if (symbol === null || this.isOver) {
      return { ok: false };
    }

    if (this.turn !== symbol) {
      return { ok: false };
    }

    if (index < 0 || index > 8 || this.board[index] !== '') {
      return { ok: false };
    }

    this.board[index] = symbol;
    this.winner = this.calculateWinner();

    if (this.winner) {
      this.isOver = true;
    } else if (this.board.every(function(cell) { return cell !== ''; })) {
      this.isOver = true;
      this.winner = 'draw';
    } else {
      this.turn = this.getOpponentSymbol(symbol);
    }

    return {
      ok: true,
      state: this.getState(),
    };
  }

  getState() {
    return {
      gameId: this.id,
      board: this.board,
      turn: this.turn,
      winner: this.winner,
      isOver: this.isOver,
    };
  }

  requestRematch(socketId) {
    var symbol = this.getSymbolBySocketId(socketId);

    if (symbol === null || !this.isOver) {
      return { ok: false };
    }

    if (this.pendingRematchBy && this.pendingRematchBy !== symbol) {
      return {
        ok: true,
        incomingPending: true,
        requestedBy: this.pendingRematchBy,
      };
    }

    if (this.pendingRematchBy === symbol) {
      return {
        ok: true,
        alreadyPending: true,
        requestedBy: symbol,
      };
    }

    this.pendingRematchBy = symbol;

    return {
      ok: true,
      pending: true,
      requestedBy: symbol,
    };
  }

  acceptRematch(socketId) {
    var symbol = this.getSymbolBySocketId(socketId);

    if (symbol === null || !this.isOver || !this.pendingRematchBy) {
      return { ok: false };
    }

    if (this.pendingRematchBy === symbol) {
      return { ok: false };
    }

    return { ok: true };
  }

  declineRematch(socketId) {
    var symbol = this.getSymbolBySocketId(socketId);

    if (symbol === null || !this.isOver || !this.pendingRematchBy) {
      return { ok: false };
    }

    if (this.pendingRematchBy === symbol) {
      return { ok: false };
    }

    this.pendingRematchBy = null;
    return { ok: true };
  }

  calculateWinner() {
    var lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];

    for (var index = 0; index < lines.length; index += 1) {
      var line = lines[index];
      var first = this.board[line[0]];

      if (first && first === this.board[line[1]] && first === this.board[line[2]]) {
        return first;
      }
    }

    return null;
  }
}

module.exports = Game;
