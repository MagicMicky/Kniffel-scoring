/**
 * Main Application Entry Point
 * Initializes the app and exposes global functions for onclick handlers
 */

import { S, resetDiceState, resetGameState } from './state.js';
import { COLORS, UPPER, LOWER, BLITZ_TIMER_DURATION, BLITZ_SPEED_BONUS_POINTS, shouldAwardSpeedBonus } from './constants.js';
import { upTot, upBonus, loTot, grand, calcScore, getPossibleScores } from './utils/scoring.js';
import { save, saveCurrentGame, clearSavedGame, empty, isGameComplete, createGameRecord, ensureSpeedBonuses } from './utils/storage.js';
import { color, vibrate, escapeHtml } from './utils/helpers.js';
import { rollDice as rollDiceService, toggleHold as toggleHoldService, resetDiceForTurn, startTurn as startTurnService, setupShakeDetection, dieFace, stopBlitzTimer } from './services/dice.js';
import { showToast } from './services/toast.js';
import { showFireworks, startFireworksCanvas } from './services/fireworks.js';
import { exportData as exportDataService, triggerImport as triggerImportService } from './services/export.js';
import { initPWA, forceUpdate as forceUpdateService, loadVersion } from './services/pwa.js';
import { initRouter, navigateTo as navigateToRouter, navigateToHistoryDetail, goBack, updateThemeColor } from './router.js';
import { setupView } from './views/setup.js';
import { gameView } from './views/game.js';
import { historyListView, historyDetailView } from './views/history.js';
import { endScreenView, animateReveal, skipReveal as skipRevealFn } from './views/endScreen.js';
import { leaderboardView } from './views/leaderboard.js';
import { confirmDialog } from './views/components/modal.js';

// ============================================
// RENDER FUNCTION
// ============================================

// Track the last rendered player for carousel animation
let lastRenderedPlayer = null;
let savedCarouselScroll = 0;

function R() {
  // Save carousel scroll position BEFORE re-render
  const carousel = document.getElementById('playerCarousel');
  if (carousel) {
    savedCarouselScroll = carousel.scrollLeft;
  }

  // Check if player changed (for animation decision)
  const playerChanged = lastRenderedPlayer !== null && lastRenderedPlayer !== S.cur;

  const app = document.getElementById('app');

  if (S.view === 'setup') {
    app.innerHTML = setupView();
    lastRenderedPlayer = null; // Reset when leaving game view
  } else if (S.view === 'history') {
    if (S.selectedHistoryGame) {
      app.innerHTML = historyDetailView();
    } else {
      app.innerHTML = historyListView();
    }
    lastRenderedPlayer = null;
  } else if (S.view === 'leaderboard') {
    app.innerHTML = leaderboardView();
    lastRenderedPlayer = null;
  } else if (S.view === 'endScreen') {
    app.innerHTML = endScreenView();
    setTimeout(() => {
      startFireworksCanvas();
      animateReveal();
    }, 100);
    lastRenderedPlayer = null;
  } else {
    // Game view
    app.innerHTML = gameView();

    // Handle carousel scroll position
    const newCarousel = document.getElementById('playerCarousel');
    if (newCarousel && !carousel) {
      // Entering the game view: jump straight to the active player
      scrollCarouselToActivePlayer(newCarousel, 'auto');
    } else if (newCarousel) {
      // Always restore scroll position immediately first (prevents jump to 0)
      newCarousel.scrollLeft = savedCarouselScroll;

      if (playerChanged) {
        // Player changed: animate from current (restored) position to new player
        // Use double RAF to ensure the scroll restoration has taken effect
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            scrollCarouselToActivePlayer(newCarousel);
          });
        });
      }
    }

    lastRenderedPlayer = S.cur;
  }

  // App-level confirm dialog (rendered on top of any view)
  if (S.confirm) {
    app.insertAdjacentHTML('beforeend', confirmDialog());
  }

  updateThemeColor();
}

/**
 * Scroll the carousel to show the active player card with smooth animation
 * @param {HTMLElement} [carousel] - Optional carousel element (avoids re-query)
 */
function scrollCarouselToActivePlayer(carousel, behavior = 'smooth') {
  const el = carousel || document.getElementById('playerCarousel');
  if (!el) return;

  const activeCard = el.querySelector('.player-card-active');
  if (!activeCard) return;

  // Calculate target scroll position (align card to start with padding)
  const targetScroll = activeCard.offsetLeft - el.offsetLeft - 20; // 20px = carousel side padding

  el.scrollTo({
    left: Math.max(0, targetScroll),
    behavior
  });
}

// Make R, S, and save available globally for onclick handlers
window.R = R;
window.S = S;
window.save = save;

// ============================================
// GLOBAL FUNCTIONS FOR ONCLICK HANDLERS
// ============================================

// In-app confirm dialog (window.confirm is unavailable in some embedded contexts)
let confirmAction = null;

function askConfirm(options, action) {
  confirmAction = action;
  S.confirm = options;
  R();
}

window.confirmYes = () => {
  const action = confirmAction;
  confirmAction = null;
  S.confirm = null;
  if (action) action();
  R();
};

window.confirmNo = () => {
  confirmAction = null;
  S.confirm = null;
  R();
};

// Navigation
window.navigateTo = (view) => navigateToRouter(view);
window.viewHistoryGame = (gameId) => navigateToHistoryDetail(gameId);
window.closeHistoryDetail = () => goBack();
window.switchHistoryPlayer = (index) => {
  S.historyDetailPlayer = index;
  R();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Badge info modal
window.showBadgeInfo = (icon, name, desc) => {
  S.selectedBadge = { icon, name, desc };
  R();
};

window.closeBadgeInfo = () => {
  S.selectedBadge = null;
  R();
};

// Leaderboard tab switching
window.switchLeaderboardTab = (tab) => {
  S.leaderboardTab = tab;
  R();
};

// Side menu
window.toggleSideMenu = () => {
  S.sideMenuOpen = !S.sideMenuOpen;
  R();
};

// Export/Import
window.exportData = () => exportDataService();
window.triggerImport = () => triggerImportService(R);
window.forceUpdate = () => forceUpdateService();

// Player management
window.tog = (id) => {
  const p = S.known.find(x => x.id === id);
  const existing = S.game.find(x => x.id === id);
  if (existing) {
    S.game = S.game.filter(x => x.id !== id);
  } else if (S.game.length < 8) {
    S.game.push({ ...p, scores: empty() });
  }
  R();
};

window.mv = (i, d) => {
  const ni = i + d;
  if (ni < 0 || ni >= S.game.length) return;
  const t = S.game[i];
  S.game[i] = S.game[ni];
  S.game[ni] = t;
  R();
};

window.addP = () => {
  const inp = document.getElementById('np');
  if (inp && inp.value.trim()) {
    S.known.push({ id: Date.now(), name: inp.value.trim() });
    inp.value = '';
    save();
    R();
  }
};

window.ren = (id, name) => {
  const p = S.known.find(x => x.id === id);
  if (p && name.trim()) p.name = name.trim();
  save();
};

window.del = (id) => {
  const player = S.known.find(x => x.id === id);
  if (!player) return;
  askConfirm({
    icon: '🗑️',
    title: 'Delete player?',
    message: `${escapeHtml(player.name)} will be removed from the player list. Past games stay in the history.`,
    confirmText: 'Delete',
    danger: true
  }, () => {
    S.known = S.known.filter(x => x.id !== id);
    S.game = S.game.filter(x => x.id !== id);
    save();
  });
};

window.delH = (id) => {
  askConfirm({
    icon: '🗑️',
    title: 'Delete game?',
    message: 'This game will be removed from the history and the leaderboard.',
    confirmText: 'Delete',
    danger: true
  }, () => {
    S.history = S.history.filter(x => x.id !== id);
    save();
  });
};

window.updateGameMode = (gameId, mode, isBlitzMode) => {
  const game = S.history.find(g => g.id === gameId);
  if (game) {
    game.mode = mode;
    game.isBlitzMode = isBlitzMode;
    save();
    showToast(`Game mode updated to ${isBlitzMode ? 'Blitz' : mode === 'play' ? 'Play' : 'Score'}`);
    S.editingGameMode = null; // Close editor after update
    R();
  }
};

window.toggleModeEditor = (gameId) => {
  S.editingGameMode = S.editingGameMode === gameId ? null : gameId;
  R();
};

// ============================================
// BLITZ MODE HELPERS
// ============================================

/**
 * Generate 6 random categories for blitz mode
 * @returns {string[]} Array of 6 category IDs
 */
function generateBlitzCategories() {
  const allCategories = [
    ...UPPER.map(c => c.id),
    ...LOWER.map(c => c.id)
  ];

  // Shuffle and take first 6
  const shuffled = allCategories.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 6);
}

// Game control
window.toggleVirtualDiceExpanded = () => {
  S.virtualDiceExpanded = !S.virtualDiceExpanded;
  R();
};

window.startGameWithMode = (mode, isBlitz = false) => {
  if (S.game.length === 0) return;
  S.mode = mode;
  S.isBlitzMode = isBlitz;
  S.start = Date.now();
  S.cur = 0;
  clearSavedGame();

  if (mode === 'play') {
    resetDiceForTurn();
    setupShakeDetection(() => rollDiceService(R));

    // Generate random categories for blitz mode
    if (isBlitz) {
      S.blitzCategories = generateBlitzCategories();
    }
  }

  navigateToRouter('game');
};

window.resumeGame = () => {
  if (S.savedGame) {
    S.game = S.savedGame.game;
    // Ensure backward compatibility with old saved games
    S.game.forEach(player => ensureSpeedBonuses(player.scores));
    S.cur = S.savedGame.cur;
    S.start = S.savedGame.start;
    if (S.savedGame.mode) {
      S.mode = S.savedGame.mode;
      S.isBlitzMode = S.savedGame.isBlitzMode || false;
      S.blitzCategories = S.savedGame.blitzCategories || [];
      S.dice = S.savedGame.dice || [1, 1, 1, 1, 1];
      S.held = S.savedGame.held || [false, false, false, false, false];
      S.rollCount = S.savedGame.rollCount || 0;
      S.turnStarted = S.savedGame.turnStarted || false;
      S.turnStartTime = S.savedGame.turnStartTime || null;
      S.turnTimeRemaining = S.savedGame.turnTimeRemaining || BLITZ_TIMER_DURATION;
      S.speedBonusEarned = S.savedGame.speedBonusEarned || false;
      S.diceHistory = S.savedGame.diceHistory || [];
      if (S.mode === 'play') {
        setupShakeDetection(() => rollDiceService(R));
      }
    }
    showToast('Game resumed!');
    navigateToRouter('game');
  }
};

window.discardSaved = () => {
  askConfirm({
    icon: '🗑️',
    title: 'Discard paused game?',
    message: 'The scores entered so far will be lost.',
    confirmText: 'Discard',
    danger: true
  }, () => {
    clearSavedGame();
    S.game = [];
    S.cur = 0;
  });
};

window.pauseG = () => {
  // Stop timer if in blitz mode
  if (S.isBlitzMode) {
    stopBlitzTimer();
  }
  saveCurrentGame();
  S.game = [];
  S.cur = 0;
  S.isBlitzMode = false;
  S.blitzCategories = [];
  showToast('Game paused and saved');
  navigateToRouter('setup');
};

window.finishG = () => {
  if (isGameComplete()) {
    S.finishModal = true;
  } else {
    S.earlyFinishModal = true;
  }
  R();
};

window.confirmFinish = () => {
  vibrate([100, 50, 100, 50, 200]);
  S.finishedGame = createGameRecord();
  S.revealIndex = -1;
  S.revealComplete = false;
  S.finishModal = false;
  navigateToRouter('endScreen');
};

window.confirmEarlyFinish = () => {
  // Fill remaining null scores with 0
  // (in blitz mode only the drawn categories are part of the game)
  const inPlay = S.isBlitzMode && S.blitzCategories.length > 0 ? S.blitzCategories : null;
  S.game.forEach(p => {
    Object.keys(p.scores).forEach(k => {
      if (k !== 'bonus' && p.scores[k] === null && (!inPlay || inPlay.includes(k))) {
        p.scores[k] = 0;
      }
    });
  });
  vibrate([100, 50, 100]);
  S.earlyFinishModal = false;
  S.finishModal = true;
  R();
};

window.saveAndExit = () => {
  if (S.finishedGame) {
    S.history.unshift(S.finishedGame);
    save();
    S.finishedGame = null;
  }
  clearSavedGame();
  S.game = [];
  S.cur = 0;
  S.isBlitzMode = false;
  S.blitzCategories = [];
  navigateToRouter('setup');
};

window.skipReveal = () => skipRevealFn();

// Player switching
window.switchPlayer = (index) => {
  if (index === S.cur) return;
  if (S.mode === 'play') {
    resetDiceForTurn();
  }
  S.cur = index;
  saveCurrentGame();
  R(); // R() automatically animates carousel when player changes
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.showPlayerDetails = () => {
  S.playerDetailsModal = true;
  R();
};

// Dice functions
window.rollDice = () => rollDiceService(R);
window.toggleHold = (index) => toggleHoldService(index, R);
window.startTurn = () => startTurnService(R);

// Score entry (Score Mode)
window.openUp = (id, v, name) => {
  S.picker = { id, v, name, t: 'upper' };
  R();
};

window.openLo = (id, type, v, name) => {
  S.picker = { id, v, name, t: type };
  R();
};

window.sel = (v) => {
  S.game[S.cur].scores[S.picker.id] = v;

  if (S.picker.id === 'yahtzee' && v === 50) {
    showFireworks();
    showToast('🎉 YAHTZEE!');
  }

  S.picker = null;
  S.bonusJustClaimed = false; // Clear reminder after scoring

  if (isGameComplete()) {
    vibrate([100, 50, 100, 50, 200]);
    saveCurrentGame();
    S.finishModal = true;
    R();
    return;
  }

  // Auto-advance
  const nextPlayer = (S.cur + 1) % S.game.length;
  const nextPlayerName = S.game[nextPlayer].name;
  S.cur = nextPlayer;
  saveCurrentGame();
  R(); // R() automatically animates carousel when player changes
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast(nextPlayerName + "'s turn");
};

window.subCust = () => {
  const inp = document.getElementById('cust');
  const v = parseInt(inp.value);
  if (v >= 0 && v <= 30) window.sel(v);
};

window.clr = (id) => {
  S.game[S.cur].scores[id] = null;
  saveCurrentGame();
  R();
};

window.addBonus = () => {
  // Bonuses disabled in blitz mode
  if (S.isBlitzMode) return;

  if (S.game[S.cur].scores.yahtzee === 50) {
    S.game[S.cur].scores.bonus += 100;
    S.bonusJustClaimed = true;
    showFireworks();
    showToast('YAHTZEE BONUS! +100');
    saveCurrentGame();
    R();
  }
};

// Score entry (Play Mode)
window.selectPlayScore = (categoryId, score) => {
  const cp = S.game[S.cur];

  // Handle Yahtzee bonus (disabled in blitz mode)
  if (!S.isBlitzMode && calcScore(S.dice, 'yahtzee') === 50 && cp.scores.yahtzee === 50) {
    cp.scores.bonus += 100;
    showToast('YAHTZEE BONUS! +100');
    showFireworks();
  }

  // Store base score
  cp.scores[categoryId] = score;

  // Track speed bonus separately in blitz mode (scored within time window)
  if (S.isBlitzMode && shouldAwardSpeedBonus(S.turnTimeRemaining) && score !== null && score > 0) {
    cp.scores.speedBonuses[categoryId] = true;
    S.speedBonusEarned = true;
    const totalWithBonus = score + BLITZ_SPEED_BONUS_POINTS;
    showToast(`+${BLITZ_SPEED_BONUS_POINTS} Speed Bonus! ⚡ Total: ${totalWithBonus}`);
    vibrate([50, 30, 50]);
  }

  if (isGameComplete()) {
    vibrate([100, 50, 100, 50, 200]);
    resetDiceForTurn();
    saveCurrentGame();
    S.finishModal = true;
    R();
    return;
  }

  const nextPlayer = (S.cur + 1) % S.game.length;
  const nextPlayerName = S.game[nextPlayer].name;
  S.cur = nextPlayer;
  resetDiceForTurn();
  saveCurrentGame();
  R(); // R() automatically animates carousel when player changes
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast(nextPlayerName + "'s turn");
};

// ============================================
// INITIALIZATION
// ============================================

// Initialize router
initRouter(R);

// Initial render
R();

// Load version
loadVersion(R);

// Initialize PWA
initPWA();
