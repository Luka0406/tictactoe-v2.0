const loadingComponent = document.getElementById('loading');
const boardComponent = document.getElementById('board');
const nextComponent = document.getElementById('next');
const startButton = document.getElementById('start');
const leaveButton = document.getElementById('leave');
const rematchButton = document.getElementById('rematch');
const declineRematchButton = document.getElementById('decline-rematch');
const newMatchButton = document.getElementById('new-match');

const socket = io();
let gameId = null;
let playerSymbol = null;
let currentTurn = null;
let gameOver = false;
let boardState = ['', '', '', '', '', '', '', '', ''];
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

function showQueueState(message) {
  rematchMode = 'idle';
  loadingComponent.textContent = message;
  loadingComponent.classList.remove('hidden');
  nextComponent.classList.remove('hidden');
  boardComponent.classList.add('hidden');
  leaveButton.classList.remove('hidden');
  startButton.classList.add('hidden');
  setRematchControls('idle');
  newMatchButton.classList.add('hidden');
}

function showIdleState(message) {
  gameId = null;
  playerSymbol = null;
  currentTurn = null;
  gameOver = false;
  boardState = ['', '', '', '', '', '', '', '', ''];
  rematchMode = 'idle';
  loadingComponent.textContent = message;
  loadingComponent.classList.remove('hidden');
  nextComponent.textContent = 'Waiting to start a match.';
  nextComponent.classList.remove('hidden');
  boardComponent.classList.add('hidden');
  leaveButton.classList.add('hidden');
  startButton.classList.remove('hidden');
  setRematchControls('idle');
  newMatchButton.classList.add('hidden');
}

function showMatchState(data) {
  gameId = data.gameId;
  playerSymbol = data.symbol;
  currentTurn = data.turn;
  gameOver = false;
  boardState = data.board.slice();
  loadingComponent.classList.add('hidden');
  nextComponent.textContent = 'You are ' + data.symbol + '. ' + (data.turn === data.symbol ? 'Your move.' : 'Opponent starts.');
  nextComponent.classList.remove('hidden');
  boardComponent.classList.remove('hidden');
  leaveButton.classList.add('hidden');
  startButton.classList.add('hidden');
  setRematchControls('idle');
  newMatchButton.classList.remove('hidden');
  renderBoard(boardState);
}

function showGameState(data) {
  currentTurn = data.turn;
  gameOver = data.isOver;
  boardState = data.board.slice();
  boardComponent.classList.remove('hidden');
  renderBoard(boardState);

  if (!data.isOver) {
    setRematchControls('idle');
    newMatchButton.classList.remove('hidden');
    nextComponent.textContent = data.turn === playerSymbol ? 'Your move.' : 'Opponent move.';
    return;
  }

  setRematchControls(rematchMode === 'requested' || rematchMode === 'incoming' ? rematchMode : 'available');
  newMatchButton.classList.remove('hidden');

  if (data.winner === 'draw') {
    nextComponent.textContent = 'Draw game.';
    return;
  }

  if (data.winner) {
    nextComponent.textContent = data.winner === playerSymbol ? 'You won.' : 'You lost.';
  }
}

startButton.addEventListener('click', function() {
  socket.emit('join-queue');
  showQueueState('Searching for a random player...');
});

leaveButton.addEventListener('click', function() {
  socket.emit('leave-queue');
  showIdleState('You left the queue.');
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
  nextComponent.textContent = 'Rematch requested. Waiting for opponent.';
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

newMatchButton.addEventListener('click', function() {
  socket.emit('leave-current-game', { gameId: gameId });
  socket.emit('join-queue');
  showQueueState('Searching for a random player...');
});

socket.on('queue-status', function(data) {
  if (data.status === 'waiting') {
    showQueueState('Searching for a random player...');
    nextComponent.textContent = 'You are in queue.';
    return;
  }

  showIdleState('Press start to find a random player.');
});

socket.on('match-found', function(data) {
  showMatchState(data);
});

socket.on('game-updated', function(data) {
  showGameState(data);
});

socket.on('rematch-requested', function() {
  setRematchControls('requested');
  newMatchButton.classList.remove('hidden');
  nextComponent.textContent = 'Rematch requested. Waiting for opponent.';
});

socket.on('rematch-request-received', function() {
  setRematchControls('incoming');
  newMatchButton.classList.remove('hidden');
  nextComponent.textContent = 'Opponent wants a rematch.';
  window.alert('Opponent wants a rematch.');
});

socket.on('rematch-declined', function() {
  setRematchControls('available');
  nextComponent.textContent = 'Rematch was declined.';
});

socket.on('opponent-left', function() {
  gameOver = true;
  setRematchControls('idle');
  nextComponent.textContent = 'Opponent left the game.';
  newMatchButton.classList.remove('hidden');
  renderBoard(boardState);
});

showIdleState('Press start to find a random player.');
