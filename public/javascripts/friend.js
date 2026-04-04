const statusComponent = document.getElementById('friend-status');
const codeCardComponent = document.getElementById('friend-code-card');
const boardComponent = document.getElementById('board');
const nextComponent = document.getElementById('next');
const roomCodeSection = document.getElementById('room-code-section');
const roomCodeInput = document.getElementById('room-code');
const createRoomButton = document.getElementById('create-room');
const joinRoomButton = document.getElementById('join-room');
const cancelRoomButton = document.getElementById('cancel-room');
const rematchButton = document.getElementById('rematch');
const declineRematchButton = document.getElementById('decline-rematch');
const playAgainButton = document.getElementById('play-again');

const socket = io();
let gameId = null;
let playerSymbol = null;
let currentTurn = null;
let gameOver = false;
let boardState = ['', '', '', '', '', '', '', '', ''];
let waitingRoomCode = null;
let rematchMode = 'idle';

function renderBoard(board) {
  boardComponent.innerHTML = '';

  for (let index = 0; index < 9; index += 1) {
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.type = 'button';
    cell.textContent = board[index];
    cell.disabled = board[index] !== '' || currentTurn !== playerSymbol || gameOver;
    cell.addEventListener('click', function() {
      socket.emit('make-move', {
        gameId: gameId,
        index: index,
      });
    });
    boardComponent.appendChild(cell);
  }
}

function resetGameState() {
  gameId = null;
  playerSymbol = null;
  currentTurn = null;
  gameOver = false;
  boardState = ['', '', '', '', '', '', '', '', ''];
  rematchMode = 'idle';
}

function setRematchControls(mode) {
  rematchMode = mode;

  if (mode === 'incoming') {
    rematchButton.classList.remove('hidden');
    rematchButton.disabled = false;
    rematchButton.textContent = 'Accept rematch';
    declineRematchButton.classList.remove('hidden');
    return;
  }

  if (mode === 'requested') {
    rematchButton.classList.remove('hidden');
    rematchButton.disabled = true;
    rematchButton.textContent = 'Waiting...';
    declineRematchButton.classList.add('hidden');
    return;
  }

  if (mode === 'available') {
    rematchButton.classList.remove('hidden');
    rematchButton.disabled = false;
    rematchButton.textContent = 'Rematch';
    declineRematchButton.classList.add('hidden');
    return;
  }

  rematchButton.classList.add('hidden');
  rematchButton.disabled = false;
  rematchButton.textContent = 'Rematch';
  declineRematchButton.classList.add('hidden');
}

function showLobbyState(message) {
  resetGameState();
  waitingRoomCode = null;
  statusComponent.textContent = message;
  codeCardComponent.classList.add('hidden');
  codeCardComponent.textContent = '';
  nextComponent.classList.add('hidden');
  nextComponent.textContent = '';
  boardComponent.classList.add('hidden');
  boardComponent.innerHTML = '';
  roomCodeSection.classList.remove('hidden');
  roomCodeInput.disabled = false;
  createRoomButton.classList.remove('hidden');
  joinRoomButton.classList.remove('hidden');
  cancelRoomButton.classList.add('hidden');
  setRematchControls('idle');
  playAgainButton.classList.add('hidden');
}

function showWaitingState(roomCode) {
  resetGameState();
  waitingRoomCode = roomCode;
  statusComponent.textContent = 'Waiting for your friend to join.';
  codeCardComponent.textContent = 'Share this code: ' + roomCode;
  codeCardComponent.classList.remove('hidden');
  nextComponent.textContent = 'Ask your friend to open the Play with Friend page and enter the code.';
  nextComponent.classList.remove('hidden');
  boardComponent.classList.add('hidden');
  roomCodeSection.classList.remove('hidden');
  roomCodeInput.value = roomCode;
  roomCodeInput.disabled = true;
  createRoomButton.classList.add('hidden');
  joinRoomButton.classList.add('hidden');
  cancelRoomButton.classList.remove('hidden');
  setRematchControls('idle');
  playAgainButton.classList.add('hidden');
}

function showMatchState(data) {
  waitingRoomCode = null;
  gameId = data.gameId;
  playerSymbol = data.symbol;
  currentTurn = data.turn;
  gameOver = false;
  boardState = data.board.slice();
  statusComponent.textContent = data.roomCode ? 'Friend room ' + data.roomCode : 'Friend match started.';
  codeCardComponent.classList.add('hidden');
  codeCardComponent.textContent = '';
  nextComponent.textContent = 'You are ' + data.symbol + '. ' + (data.turn === data.symbol ? 'Your move.' : 'Friend starts.');
  nextComponent.classList.remove('hidden');
  boardComponent.classList.remove('hidden');
  roomCodeSection.classList.add('hidden');
  roomCodeInput.disabled = true;
  createRoomButton.classList.add('hidden');
  joinRoomButton.classList.add('hidden');
  cancelRoomButton.classList.add('hidden');
  setRematchControls('idle');
  playAgainButton.classList.remove('hidden');
  renderBoard(boardState);
}

function showGameState(data) {
  currentTurn = data.turn;
  gameOver = data.isOver;
  boardState = data.board.slice();
  renderBoard(boardState);

  if (!data.isOver) {
    setRematchControls('idle');
    nextComponent.textContent = data.turn === playerSymbol ? 'Your move.' : 'Friend move.';
    playAgainButton.classList.add('hidden');
    return;
  }

  playAgainButton.classList.remove('hidden');
  setRematchControls(rematchMode === 'requested' || rematchMode === 'incoming' ? rematchMode : 'available');

  if (data.winner === 'draw') {
    nextComponent.textContent = 'Draw game.';
    return;
  }

  if (data.winner) {
    nextComponent.textContent = data.winner === playerSymbol ? 'You won.' : 'Your friend won.';
  }
}

createRoomButton.addEventListener('click', function() {
  socket.emit('create-friend-room');
});

joinRoomButton.addEventListener('click', function() {
  const roomCode = roomCodeInput.value.trim().toUpperCase();

  if (roomCode.length !== 6) {
    statusComponent.textContent = 'Enter a valid 6-character room code.';
    return;
  }

  socket.emit('join-friend-room', { roomCode: roomCode });
  statusComponent.textContent = 'Joining room ' + roomCode + '...';
});

cancelRoomButton.addEventListener('click', function() {
  socket.emit('leave-friend-room');
  showLobbyState('Friend room canceled.');
});

rematchButton.addEventListener('click', function() {
  if (!gameId || !gameOver) {
    return;
  }

  if (rematchMode === 'incoming') {
    setRematchControls('requested');
    nextComponent.textContent = 'Starting rematch...';
    socket.emit('accept-rematch', { gameId: gameId });
    return;
  }

  if (rematchMode !== 'idle' && rematchMode !== 'available') {
    return;
  }

  setRematchControls('requested');
  nextComponent.textContent = 'Rematch requested. Waiting for your friend.';
  socket.emit('request-rematch', { gameId: gameId });
});

declineRematchButton.addEventListener('click', function() {
  if (!gameId || rematchMode !== 'incoming') {
    return;
  }

  socket.emit('decline-rematch', { gameId: gameId });
  setRematchControls('available');
  nextComponent.textContent = 'You declined the rematch.';
});

playAgainButton.addEventListener('click', function() {
  if (gameId) {
    socket.emit('leave-current-game', { gameId: gameId });
  }

  roomCodeInput.value = '';
  roomCodeInput.disabled = false;
  showLobbyState('Create a new room or join another code.');
});

roomCodeInput.addEventListener('input', function() {
  roomCodeInput.value = roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
});

socket.on('friend-room-created', function(data) {
  showWaitingState(data.roomCode);
});

socket.on('friend-room-error', function(data) {
  statusComponent.textContent = data.message;
});

socket.on('friend-room-closed', function() {
  if (waitingRoomCode) {
    showLobbyState('Friend room closed.');
  }
});

socket.on('match-found', function(data) {
  showMatchState(data);
});

socket.on('game-updated', function(data) {
  showGameState(data);
});

socket.on('rematch-requested', function() {
  setRematchControls('requested');
  playAgainButton.classList.remove('hidden');
  nextComponent.textContent = 'Rematch requested. Waiting for your friend.';
});

socket.on('rematch-request-received', function() {
  setRematchControls('incoming');
  playAgainButton.classList.remove('hidden');
  nextComponent.textContent = 'Your friend wants a rematch.';
  window.alert('Your friend wants a rematch.');
});

socket.on('rematch-declined', function() {
  setRematchControls('available');
  nextComponent.textContent = 'Rematch was declined.';
});

socket.on('opponent-left', function() {
  gameOver = true;
  setRematchControls('idle');
  nextComponent.textContent = 'Your friend left the game.';
  playAgainButton.classList.remove('hidden');
  renderBoard(boardState);
});

showLobbyState('Create a room or enter a code to join.');
