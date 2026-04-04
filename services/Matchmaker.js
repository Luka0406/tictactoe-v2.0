const Game = require('./Game');

class Matchmaker {
  constructor() {
    this.queue = [];
    this.games = new Map();
    this.friendRooms = new Map();
  }

  addPlayer(socket) {
    if (this.isQueued(socket.id) || this.getGameByPlayer(socket.id) || this.getFriendRoomByPlayer(socket.id)) {
      return null;
    }

    this.queue.push(socket);

    if (this.queue.length < 2) {
      return null;
    }

    const playerX = this.queue.shift();
    const playerO = this.queue.shift();
    return this.createGame(playerX, playerO);
  }

  createGame(playerX, playerO) {
    const game = new Game(playerX, playerO);
    this.games.set(game.id, game);
    return game;
  }

  removePlayer(socketId) {
    this.queue = this.queue.filter((socket) => socket.id !== socketId);
  }

  createFriendRoom(socket) {
    var roomCode;

    if (this.isQueued(socket.id) || this.getGameByPlayer(socket.id) || this.getFriendRoomByPlayer(socket.id)) {
      return null;
    }

    roomCode = this.generateRoomCode();
    this.friendRooms.set(roomCode, {
      code: roomCode,
      host: socket,
    });

    return roomCode;
  }

  joinFriendRoom(roomCode, socket) {
    var normalizedCode = String(roomCode || '').trim().toUpperCase();
    var room = this.friendRooms.get(normalizedCode);
    var game;

    if (!room) {
      return { ok: false, reason: 'not-found' };
    }

    if (room.host.id === socket.id) {
      return { ok: false, reason: 'same-player' };
    }

    if (this.isQueued(socket.id) || this.getGameByPlayer(socket.id) || this.getFriendRoomByPlayer(socket.id)) {
      return { ok: false, reason: 'busy' };
    }

    game = this.createGame(room.host, socket);
    this.friendRooms.delete(normalizedCode);

    return {
      ok: true,
      game: game,
      roomCode: normalizedCode,
    };
  }

  getFriendRoomByPlayer(socketId) {
    for (const room of this.friendRooms.values()) {
      if (room.host.id === socketId) {
        return room;
      }
    }

    return null;
  }

  removeFriendRoomByPlayer(socketId) {
    for (const [code, room] of this.friendRooms.entries()) {
      if (room.host.id === socketId) {
        this.friendRooms.delete(code);
        return room;
      }
    }

    return null;
  }

  getGameByPlayer(socketId) {
    for (const game of this.games.values()) {
      if (game.getSymbolBySocketId(socketId)) {
        return game;
      }
    }

    return null;
  }

  removeGame(gameId) {
    this.games.delete(gameId);
  }

  createRematch(game, acceptedBySocketId) {
    var acceptedSymbol = game.getSymbolBySocketId(acceptedBySocketId);
    var requesterSymbol = game.getOpponentSymbol(acceptedSymbol);
    var acceptedSocket = game.players[acceptedSymbol];
    var requesterSocket = game.players[requesterSymbol];
    var rematchGame = this.createGame(requesterSocket, acceptedSocket);

    this.removeGame(game.id);
    return rematchGame;
  }

  isQueued(socketId) {
    return this.queue.some((socket) => socket.id === socketId);
  }

  generateRoomCode() {
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var roomCode = '';
    var index;

    do {
      roomCode = '';

      for (index = 0; index < 6; index += 1) {
        roomCode += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      }
    } while (this.friendRooms.has(roomCode));

    return roomCode;
  }
}

module.exports = Matchmaker;
