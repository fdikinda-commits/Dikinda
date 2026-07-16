/**
 * Velho Ntoya - Jogo da Velha com IA
 * Javascript Puro (Vanilla JS)
 */

// Global Game State
let board = ['', '', '', '', '', '', '', '', ''];
let difficulty = 'medium'; // 'easy' | 'medium' | 'hard'
let playerSymbol = 'X';
let aiSymbol = 'O';
let isGameActive = false;
let currentPlayer = 'player'; // 'player' | 'ai'
let soundEnabled = true;

// Stats Structure
let stats = {
  played: 0,
  wins: 0,
  losses: 0,
  draws: 0
};

// Web Audio API Context
let audioCtx = null;

// Winning combinations map
const winningCombinations = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Winning combinations to line classes mapping
const winLineClasses = [
  'row-0', 'row-1', 'row-2',
  'col-0', 'col-1', 'col-2',
  'diag-0', 'diag-1'
];

// DOM Elements
let menuScreen;
let gameScreen;
let resultOverlay;
let cellElements;
let aiStatusEl;
let winningLineEl;
let soundToggleBtn;
let creatorOverlay;
let creatorToggleBtn;
let closeCreatorBtn;
let footerCreatorLink;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  // Grab elements
  menuScreen = document.getElementById('menu-screen');
  gameScreen = document.getElementById('game-screen');
  resultOverlay = document.getElementById('result-overlay');
  cellElements = document.querySelectorAll('.cell');
  aiStatusEl = document.getElementById('ai-status');
  winningLineEl = document.getElementById('winning-line');
  soundToggleBtn = document.getElementById('sound-toggle');
  creatorOverlay = document.getElementById('creator-overlay');
  creatorToggleBtn = document.getElementById('creator-toggle');
  closeCreatorBtn = document.getElementById('close-creator-btn');
  footerCreatorLink = document.getElementById('footer-creator-link');

  // Load Saved Stats and Audio Preferences
  loadStats();
  loadAudioPreference();
  updateStatsUI();

  // Set up Event Listeners
  setupEventListeners();
});

// Setup All DOM Event Listeners
function setupEventListeners() {
  // Sound toggle click
  soundToggleBtn.addEventListener('click', toggleSound);

  // Difficulty selections
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('selected'));
      e.currentTarget.classList.add('selected');
      difficulty = e.currentTarget.getAttribute('data-difficulty');
      playSynthesizedSound('click');
    });
  });

  // Symbol selections
  document.querySelectorAll('.symbol-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.symbol-btn').forEach(b => b.classList.remove('selected'));
      e.currentTarget.classList.add('selected');
      playerSymbol = e.currentTarget.getAttribute('data-symbol');
      aiSymbol = playerSymbol === 'X' ? 'O' : 'X';
      playSynthesizedSound('click');
    });
  });

  // Iniciar jogo button
  document.getElementById('start-btn').addEventListener('click', () => {
    playSynthesizedSound('click');
    initGame();
  });

  // Cell clicks
  cellElements.forEach(cell => {
    cell.addEventListener('click', handleCellClick);
  });

  // Modal Buttons
  document.getElementById('play-again-btn').addEventListener('click', () => {
    playSynthesizedSound('click');
    resetBoardOnly();
  });

  document.getElementById('back-menu-btn').addEventListener('click', () => {
    playSynthesizedSound('click');
    returnToMenu();
  });

  // Clear stats button
  document.getElementById('clear-stats-btn').addEventListener('click', () => {
    playSynthesizedSound('defeat');
    clearStats();
  });

  // Creator profile overlay listeners
  if (creatorToggleBtn) {
    creatorToggleBtn.addEventListener('click', () => {
      initAudio();
      playSynthesizedSound('click');
      creatorOverlay.classList.add('active');
    });
  }

  if (footerCreatorLink) {
    footerCreatorLink.addEventListener('click', () => {
      initAudio();
      playSynthesizedSound('click');
      creatorOverlay.classList.add('active');
    });
  }

  if (closeCreatorBtn) {
    closeCreatorBtn.addEventListener('click', () => {
      playSynthesizedSound('click');
      creatorOverlay.classList.remove('active');
    });
  }

  if (creatorOverlay) {
    creatorOverlay.addEventListener('click', (e) => {
      if (e.target === creatorOverlay) {
        playSynthesizedSound('click');
        creatorOverlay.classList.remove('active');
      }
    });
  }
}

// Initialize Web Audio Context (Browser security requires user interaction)
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// Toggle Sound State
function toggleSound() {
  initAudio();
  soundEnabled = !soundEnabled;
  localStorage.setItem('velho_ntoya_sound', soundEnabled ? 'true' : 'false');
  updateSoundUI();
  playSynthesizedSound('click');
}

function loadAudioPreference() {
  const savedSound = localStorage.getItem('velho_ntoya_sound');
  if (savedSound !== null) {
    soundEnabled = savedSound === 'true';
  }
  updateSoundUI();
}

function updateSoundUI() {
  const icon = soundToggleBtn.querySelector('svg');
  if (soundEnabled) {
    icon.innerHTML = `
      <path d="M11 5L6 9H2v6h4l5 4V5z"/>
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
    `;
    soundToggleBtn.title = "Desativar Sons";
  } else {
    icon.innerHTML = `
      <path d="M11 5L6 9H2v6h4l5 4V5z"/>
      <line x1="22" y1="9" x2="16" y2="15"/>
      <line x1="16" y1="9" x2="22" y2="15"/>
    `;
    soundToggleBtn.title = "Ativar Sons";
  }
}

// Synthesize sound effects using Web Audio API
function playSynthesizedSound(type) {
  if (!soundEnabled) return;
  
  try {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    const now = audioCtx.currentTime;
    
    if (type === 'click') {
      // Crisp click / high-pitch pop
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } 
    else if (type === 'victory') {
      // Warm major success chord arpeggio
      const notes = [293.66, 369.99, 440.00, 587.33]; // D4, F#4, A4, D5 (D Major)
      notes.forEach((freq, index) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g);
        g.connect(audioCtx.destination);
        
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + index * 0.08);
        
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(0.12, now + index * 0.08 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.3);
        
        o.start(now + index * 0.08);
        o.stop(now + index * 0.08 + 0.35);
      });
    } 
    else if (type === 'defeat') {
      // Sad, descending minor / low frequency slide
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(80, now + 0.45);
      
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.45);
      
      osc.start(now);
      osc.stop(now + 0.45);
    } 
    else if (type === 'draw') {
      // Double neutral chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
      
      setTimeout(() => {
        if (!soundEnabled) return;
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(320, audioCtx.currentTime);
        gain2.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
        osc2.start(audioCtx.currentTime);
        osc2.stop(audioCtx.currentTime + 0.12);
      }, 150);
    }
  } catch (error) {
    console.warn("Audio Context error:", error);
  }
}

// LocalStorage Stats Persistence
function loadStats() {
  const saved = localStorage.getItem('velho_ntoya_stats');
  if (saved) {
    try {
      stats = JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
  }
}

function saveStats() {
  localStorage.setItem('velho_ntoya_stats', JSON.stringify(stats));
  updateStatsUI();
}

function updateStatsUI() {
  // Update Menu stats
  document.getElementById('stat-played').textContent = stats.played;
  document.getElementById('stat-wins').textContent = stats.wins;
  document.getElementById('stat-draws').textContent = stats.draws;
  document.getElementById('stat-losses').textContent = stats.losses;

  // Update Game Screen placar
  document.getElementById('placar-wins').textContent = stats.wins;
  document.getElementById('placar-draws').textContent = stats.draws;
  document.getElementById('placar-losses').textContent = stats.losses;
}

function clearStats() {
  stats = { played: 0, wins: 0, losses: 0, draws: 0 };
  saveStats();
}

// Screen Navigation
function initGame() {
  initAudio();
  
  // Clean up board array and UI
  board = ['', '', '', '', '', '', '', '', ''];
  cellElements.forEach(cell => {
    cell.innerHTML = '';
    cell.className = 'cell';
  });
  winningLineEl.className = 'winning-line';

  // Config Game Screen placar
  document.getElementById('p1-symbol-wrapper').innerHTML = getSymbolSVG(playerSymbol);
  document.getElementById('p2-symbol-wrapper').innerHTML = getSymbolSVG(aiSymbol);
  
  const badge = document.getElementById('difficulty-badge');
  badge.className = `level-badge ${difficulty}`;
  badge.textContent = difficulty === 'easy' ? 'Fácil' : difficulty === 'medium' ? 'Médio' : 'Difícil';

  // Body data turn helper for cell hover preview
  document.body.setAttribute('data-turn-symbol', playerSymbol);

  // Switch screens
  menuScreen.classList.remove('active');
  gameScreen.classList.add('active');

  isGameActive = true;

  // Rule: X always starts
  if (playerSymbol === 'X') {
    currentPlayer = 'player';
    document.getElementById('player-card').classList.add('active');
    document.getElementById('ai-card').classList.remove('active');
    aiStatusEl.classList.add('hidden');
  } else {
    currentPlayer = 'ai';
    document.getElementById('player-card').classList.remove('active');
    document.getElementById('ai-card').classList.add('active');
    triggerAiTurn();
  }
}

function returnToMenu() {
  resultOverlay.classList.remove('active');
  gameScreen.classList.remove('active');
  menuScreen.classList.add('active');
  isGameActive = false;
}

function resetBoardOnly() {
  resultOverlay.classList.remove('active');
  
  board = ['', '', '', '', '', '', '', '', ''];
  cellElements.forEach(cell => {
    cell.innerHTML = '';
    cell.className = 'cell';
  });
  winningLineEl.className = 'winning-line';

  isGameActive = true;
  document.body.setAttribute('data-turn-symbol', playerSymbol);

  if (playerSymbol === 'X') {
    currentPlayer = 'player';
    document.getElementById('player-card').classList.add('active');
    document.getElementById('ai-card').classList.remove('active');
    aiStatusEl.classList.add('hidden');
  } else {
    currentPlayer = 'ai';
    document.getElementById('player-card').classList.remove('active');
    document.getElementById('ai-card').classList.add('active');
    triggerAiTurn();
  }
}

// Handle player board clicking
function handleCellClick(e) {
  if (!isGameActive || currentPlayer !== 'player') return;

  const cell = e.currentTarget;
  const index = parseInt(cell.getAttribute('data-index'));

  if (board[index] !== '') return;

  // Place player mark
  makeMove(index, playerSymbol);

  // Check state
  const check = checkWinner(board);
  if (check.winner) {
    handleGameOver(check);
  } else {
    currentPlayer = 'ai';
    document.getElementById('player-card').classList.remove('active');
    document.getElementById('ai-card').classList.add('active');
    triggerAiTurn();
  }
}

// Common Move Executor
function makeMove(index, symbol) {
  board[index] = symbol;
  const cell = cellElements[index];
  cell.classList.add('occupied');
  cell.innerHTML = getSymbolSVG(symbol);
  playSynthesizedSound('click');
}

// AI logic execution with latency for UX
function triggerAiTurn() {
  if (!isGameActive) return;

  // Show "Ntoya está pensando..."
  aiStatusEl.classList.remove('hidden');
  
  // Set next hover symbol just in case, though interaction is blocked
  document.body.setAttribute('data-turn-symbol', aiSymbol);

  // Random natural thinking time (600ms - 1000ms)
  const thinkingTime = 600 + Math.random() * 400;

  setTimeout(() => {
    if (!isGameActive) return;

    // Pick cell based on difficulty
    const aiMoveIndex = getAiMove();
    
    // Hide status
    aiStatusEl.classList.add('hidden');

    if (aiMoveIndex !== -1) {
      makeMove(aiMoveIndex, aiSymbol);

      // Check state
      const check = checkWinner(board);
      if (check.winner) {
        handleGameOver(check);
      } else {
        currentPlayer = 'player';
        document.getElementById('player-card').classList.add('active');
        document.getElementById('ai-card').classList.remove('active');
        document.body.setAttribute('data-turn-symbol', playerSymbol);
      }
    }
  }, thinkingTime);
}

// AI Brain - Route difficulty selections
function getAiMove() {
  if (difficulty === 'easy') {
    return getEasyMove();
  } else if (difficulty === 'medium') {
    return getMediumMove();
  } else {
    return getHardMove();
  }
}

// Easy Mode - Random spot selection
function getEasyMove() {
  const emptyIndices = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === '') emptyIndices.push(i);
  }
  if (emptyIndices.length === 0) return -1;
  const randomIndex = Math.floor(Math.random() * emptyIndices.length);
  return emptyIndices[randomIndex];
}

// Medium Mode - Strategic blocks & opportunities, otherwise mostly smart
function getMediumMove() {
  // 1. Can AI win right now?
  for (let i = 0; i < 9; i++) {
    if (board[i] === '') {
      board[i] = aiSymbol;
      const isWin = checkWinner(board).winner === aiSymbol;
      board[i] = '';
      if (isWin) return i;
    }
  }

  // 2. Can player win right now (Needs blocking)?
  for (let i = 0; i < 9; i++) {
    if (board[i] === '') {
      board[i] = playerSymbol;
      const isWin = checkWinner(board).winner === playerSymbol;
      board[i] = '';
      if (isWin) return i;
    }
  }

  // 3. 65% chance of optimal move (Minimax), 35% chance of random move
  if (Math.random() < 0.65) {
    return getHardMove();
  } else {
    return getEasyMove();
  }
}

// Hard Mode - Flawless Minimax
function getHardMove() {
  let bestScore = -Infinity;
  let bestMove = -1;

  for (let i = 0; i < 9; i++) {
    if (board[i] === '') {
      board[i] = aiSymbol;
      const score = minimax(board, 0, false);
      board[i] = '';
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }
  return bestMove;
}

// Minimax algorithm core
function minimax(tempBoard, depth, isMaximizing) {
  const evaluation = checkWinner(tempBoard);
  
  if (evaluation.winner === aiSymbol) return 10 - depth;
  if (evaluation.winner === playerSymbol) return depth - 10;
  if (evaluation.winner === 'draw') return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (tempBoard[i] === '') {
        tempBoard[i] = aiSymbol;
        const score = minimax(tempBoard, depth + 1, false);
        tempBoard[i] = '';
        bestScore = Math.max(bestScore, score);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (tempBoard[i] === '') {
        tempBoard[i] = playerSymbol;
        const score = minimax(tempBoard, depth + 1, true);
        tempBoard[i] = '';
        bestScore = Math.min(bestScore, score);
      }
    }
    return bestScore;
  }
}

// Board Evaluator
function checkWinner(targetBoard) {
  // Check win combinations
  for (let i = 0; i < winningCombinations.length; i++) {
    const [a, b, c] = winningCombinations[i];
    if (targetBoard[a] && targetBoard[a] === targetBoard[b] && targetBoard[a] === targetBoard[c]) {
      return { winner: targetBoard[a], combination: winningCombinations[i], index: i };
    }
  }

  // Check for spaces
  const hasEmpty = targetBoard.includes('');
  if (!hasEmpty) {
    return { winner: 'draw', combination: null, index: -1 };
  }

  // Game still running
  return { winner: null, combination: null, index: -1 };
}

// Game Over handler
function handleGameOver(result) {
  isGameActive = false;
  aiStatusEl.classList.add('hidden');
  document.body.removeAttribute('data-turn-symbol');

  // Update Statistics object
  stats.played++;

  const emojiEl = document.getElementById('result-emoji');
  const titleEl = document.getElementById('result-title');
  const descEl = document.getElementById('result-text');

  if (result.winner === 'draw') {
    stats.draws++;
    saveStats();

    emojiEl.textContent = '🤝';
    titleEl.className = 'result-title draw';
    titleEl.textContent = 'Empate!';
    descEl.textContent = 'Um duelo de gigantes! Nenhum dos dois conseguiu abrir espaço para vencer.';
    
    setTimeout(() => {
      playSynthesizedSound('draw');
      resultOverlay.classList.add('active');
    }, 600);

  } else {
    const isPlayer = result.winner === playerSymbol;
    
    // Highlight winning cells
    result.combination.forEach(idx => {
      cellElements[idx].classList.add('winning-cell');
    });

    // Animate glowing winning line
    const winLineClass = winLineClasses[result.index];
    winningLineEl.classList.add('active', winLineClass);

    if (isPlayer) {
      stats.wins++;
      saveStats();

      emojiEl.textContent = '🏆';
      titleEl.className = 'result-title player-won';
      titleEl.textContent = 'Você venceu!';
      descEl.textContent = 'Fantástico! Você conseguiu ser mais esperto que a IA do Velho Ntoya.';

      setTimeout(() => {
        playSynthesizedSound('victory');
        resultOverlay.classList.add('active');
      }, 1000);

    } else {
      stats.losses++;
      saveStats();

      emojiEl.textContent = '🤖';
      titleEl.className = 'result-title ai-won';
      titleEl.textContent = 'Velho Ntoya venceu!';
      descEl.textContent = 'Não foi desta vez! A inteligência do Velho Ntoya prevaleceu.';

      setTimeout(() => {
        playSynthesizedSound('defeat');
        resultOverlay.classList.add('active');
      }, 1000);
    }
  }
}

// Generate inline animated SVGs for Tic Tac Toe marks
function getSymbolSVG(symbol) {
  if (symbol === 'X') {
    return `
      <svg class="symbol-svg" viewBox="0 0 100 100">
        <path class="path-x1" d="M25,25 L75,75" stroke="#00f0ff" stroke-width="12" stroke-linecap="round" fill="none" />
        <path class="path-x2" d="M75,25 L25,75" stroke="#00f0ff" stroke-width="12" stroke-linecap="round" fill="none" />
      </svg>
    `;
  } else {
    return `
      <svg class="symbol-svg" viewBox="0 0 100 100">
        <circle class="path-o" cx="50" cy="50" r="28" stroke="#ffffff" stroke-width="12" stroke-linecap="round" fill="none" />
      </svg>
    `;
  }
}
