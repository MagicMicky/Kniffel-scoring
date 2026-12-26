/**
 * Game View
 * Main game screen with scoring (supports both active gameplay and history review)
 */

import { S } from '../state.js';
import { UPPER, LOWER } from '../constants.js';
import { upTot, upBonus, loTot, grand, getPossibleScores } from '../utils/scoring.js';
import { color, escapeHtml, formatDate, formatTime } from '../utils/helpers.js';
import { playerCarousel } from './components/playerCard.js';
import { diceArea } from './components/diceArea.js';
import { picker } from './components/picker.js';
import { modal, confirmModal } from './components/modal.js';
import { PageHeader, Button } from '../components/ui.js';
import {
  upperScoreRow, lowerScoreRow,
  upperScoreRowPlay, lowerScoreRowPlay,
  readOnlyScoreRow
} from './components/scoreRow.js';
import { historyStandings } from './components/standings.js';

/**
 * Render the game view
 * @param {Object} options - Options for rendering
 * @param {string} options.mode - 'active' or 'review'
 * @param {Object} options.game - Game data (for review mode)
 * @param {number} options.playerIndex - Current player index (for review mode)
 * @returns {string} HTML string
 */
export function gameView(options = {}) {
  const mode = options.mode || 'active';
  const isReviewMode = mode === 'review';

  if (isReviewMode) {
    return gameViewReview(options.game, options.playerIndex);
  }

  // Active game mode (original logic)
  const currentPlayer = S.game[S.cur];
  const scores = currentPlayer.scores;
  const isPlayMode = S.mode === 'play';
  const possibleScores = isPlayMode && S.rollCount > 0 ? getPossibleScores(S.dice) : {};
  const canSelectScore = isPlayMode && S.rollCount > 0 && !S.rolling;

  // Check if sections should be shown (for blitz mode filtering)
  const hasUpperCategories = !S.isBlitzMode || UPPER.some(c => S.blitzCategories.includes(c.id));
  const hasLowerCategories = !S.isBlitzMode || LOWER.some(c => S.blitzCategories.includes(c.id));

  return `
    <div class="game-container ${S.isBlitzMode ? 'blitz-mode' : ''}">
      <div class="game-sticky-header">
        ${gameHeader(isPlayMode)}
        ${playerCarousel(S.game, S.cur)}
      </div>
      <div class="game-content">
        ${diceArea()}
        ${S.bonusJustClaimed && !isPlayMode ? bonusReminderBanner() : ''}
        ${hasUpperCategories ? upperSection(scores, isPlayMode, possibleScores, canSelectScore) : ''}
        ${hasLowerCategories ? lowerSection(scores, isPlayMode, possibleScores, canSelectScore) : ''}
      </div>
    </div>
    ${picker()}
    ${S.finishModal ? finishConfirmModal() : ''}
    ${S.earlyFinishModal ? earlyFinishModal() : ''}
    ${S.playerDetailsModal ? playerDetailsModal(currentPlayer) : ''}
  `;
}

/**
 * Get game mode badge info
 * @param {Object} game - Game record
 * @returns {Object} Badge info with icon, label, and cssClass
 */
function getModeBadge(game) {
  // Check if mode is not set (undefined or null)
  if (!game.mode && game.isBlitzMode !== true && game.isBlitzMode !== false) {
    return {
      icon: '❓',
      label: 'Unknown Mode',
      cssClass: 'mode-badge-unknown'
    };
  }

  if (game.isBlitzMode) {
    return {
      icon: '⚡',
      label: 'Blitz Mode',
      cssClass: 'mode-badge-blitz'
    };
  } else if (game.mode === 'play') {
    return {
      icon: '🎲',
      label: 'Virtual Dice',
      cssClass: 'mode-badge-play'
    };
  } else {
    return {
      icon: '📝',
      label: 'Score Mode',
      cssClass: 'mode-badge-score'
    };
  }
}

/**
 * Render game view in review mode (for history)
 * @param {Object} game - Game data
 * @param {number} playerIndex - Current player index (unused, kept for compatibility)
 * @returns {string} HTML string
 */
function gameViewReview(game, playerIndex) {
  const players = game.players;
  const duration = game.dur ? ` · ${game.dur} min` : '';
  const modeBadge = getModeBadge(game);
  const isBlitzGame = game.isBlitzMode === true;

  // Render all players' scorecards
  const allPlayersScores = players.map((player, index) => {
    const scores = player.scores;

    return `
      <section class="review-player" id="player-${index}">
        <div class="review-player-head" style="border-left-color:${color(player.pid)}">
          <h2 class="review-player-name truncate">${escapeHtml(player.name)}</h2>
          <span class="review-player-total">${player.total}</span>
        </div>

        ${upperSection(scores, 'review', null, null, isBlitzGame)}
        ${lowerSection(scores, 'review', null, null, isBlitzGame)}

        <div class="total-card">
          <div class="label">Grand Total</div>
          <div class="value">${player.total}</div>
          <div class="breakdown">
            <span>Upper ${upTot(scores)}${!isBlitzGame && upTot(scores) >= 63 ? ' + 35' : ''}</span>
            <span>Lower ${LOWER.reduce((sum, c) => sum + (scores[c.id] || 0), 0) + (isBlitzGame ? 0 : (scores.bonus || 0))}</span>
          </div>
        </div>
      </section>
    `;
  }).join('');

  // Standings
  const sortedPlayers = [...players].sort((a, b) => b.total - a.total);
  const maxScore = sortedPlayers[0].total;
  const standingsHtml = historyStandings(sortedPlayers, maxScore);

  return `
    <div class="game-container">
      <div class="game-sticky-header">
        ${reviewHeader()}
      </div>

      <div class="game-content">
        <div class="review-meta">
          <span>${formatDate(game.date)} · ${formatTime(game.date)}${duration}</span>
          <span class="mode-badge ${modeBadge.cssClass}">
            ${modeBadge.icon} ${modeBadge.label}
          </span>
        </div>

        <div class="card">
          <h3 class="section-title">Final Standings</h3>
          ${standingsHtml}
        </div>

        ${allPlayersScores}
      </div>
    </div>
  `;
}

/**
 * Create game header
 */
function gameHeader(isPlayMode) {
  return `
    <div class="game-header">
      <div class="game-header-content">
        ${Button({ text: '← Back', variant: 'text', onClick: 'pauseG()' })}
        <h1>SCHNITZEL</h1>
        ${Button({ text: 'Finish', variant: 'primary', size: 'sm', onClick: 'finishG()' })}
      </div>
    </div>
  `;
}

/**
 * Create upper section card
 * @param {Object} scores - Player scores
 * @param {boolean|string} isPlayMode - Play mode flag or mode string ('review')
 * @param {Object} possibleScores - Possible scores for current dice
 * @param {boolean} canSelectScore - Whether player can select a score
 * @returns {string} HTML string
 */
function upperSection(scores, isPlayMode, possibleScores, canSelectScore, reviewBlitz = false) {
  const isReviewMode = isPlayMode === 'review';
  // Blitz rules: only the drawn categories count and there are no bonuses.
  // In review the game record decides, not whatever game was played last.
  const isBlitz = isReviewMode ? reviewBlitz : S.isBlitzMode;

  const categories = !isBlitz
    ? UPPER
    : isReviewMode
      ? UPPER.filter(c => scores[c.id] !== null && scores[c.id] !== undefined)
      : UPPER.filter(c => S.blitzCategories.includes(c.id));

  if (categories.length === 0) return '';

  const rows = categories.map(c => {
    if (isReviewMode) {
      return readOnlyScoreRow(c.name, scores[c.id], 'score-filled-blue', c.id, scores);
    } else if (isPlayMode) {
      return upperScoreRowPlay(c, scores[c.id], possibleScores[c.id], canSelectScore && scores[c.id] === null, scores);
    } else {
      return upperScoreRow(c, scores[c.id]);
    }
  }).join('');

  const upperTotal = upTot(scores);
  const bonusAchieved = upperTotal >= 63;
  const bonusText = bonusAchieved ? '+35' : '0';
  const bonusClass = bonusAchieved ? 'achieved' : 'not-achieved';
  const progressClass = bonusAchieved ? 'complete' : '';
  const bonusNote = bonusAchieved ? 'reached 63' : `${63 - upperTotal} to go`;

  const showBonus = !isBlitz;

  return `
    <div class="card">
      <div class="score-section-header">
        <h2>Upper Section</h2>
        <span class="section-progress ${progressClass}">${isBlitz ? upperTotal : `${upperTotal}/63`}</span>
      </div>
      ${rows}
      ${showBonus ? `
        <div class="score-section-footer">
          <div>
            <span class="label">Upper Bonus</span>
            <span class="label-note">${bonusNote}</span>
          </div>
          <span class="value ${bonusClass}">${bonusText}</span>
        </div>
      ` : ''}
    </div>
  `;
}

/**
 * Create lower section card
 * @param {Object} scores - Player scores
 * @param {boolean|string} isPlayMode - Play mode flag or mode string ('review')
 * @param {Object} possibleScores - Possible scores for current dice
 * @param {boolean} canSelectScore - Whether player can select a score
 * @returns {string} HTML string
 */
function lowerSection(scores, isPlayMode, possibleScores, canSelectScore, reviewBlitz = false) {
  const isReviewMode = isPlayMode === 'review';
  const isBlitz = isReviewMode ? reviewBlitz : S.isBlitzMode;

  const categories = !isBlitz
    ? LOWER
    : isReviewMode
      ? LOWER.filter(c => scores[c.id] !== null && scores[c.id] !== undefined)
      : LOWER.filter(c => S.blitzCategories.includes(c.id));

  if (categories.length === 0) return '';

  const rows = categories.map(c => {
    if (isReviewMode) {
      return readOnlyScoreRow(c.name, scores[c.id], 'score-filled-purple', c.id, scores);
    } else if (isPlayMode) {
      return lowerScoreRowPlay(c, scores[c.id], possibleScores[c.id], canSelectScore && scores[c.id] === null, scores);
    } else {
      return lowerScoreRow(c, scores[c.id]);
    }
  }).join('');

  const hasYahtzee = !isBlitz;
  const bonusAmount = scores.bonus || 0;

  const bonusClass = bonusAmount > 0 ? 'achieved' : 'not-achieved';
  const bonusValue = `<span class="value ${bonusClass}">${bonusAmount > 0 ? '+' + bonusAmount : '0'}</span>`;
  const claimButton = !isReviewMode && !isPlayMode
    ? `<button class="btn-sm ${scores.yahtzee === 50 ? 'btn-primary' : 'btn-secondary'}"
               onclick="addBonus()" ${scores.yahtzee !== 50 ? 'disabled' : ''}>+100</button>`
    : '';

  const yahtzeeBonus = hasYahtzee
    ? `<div class="score-section-footer">
        <div>
          <span class="label">Yahtzee Bonus</span>
          <span class="label-note">+100 each</span>
        </div>
        <div class="score-row-actions">
          ${bonusValue}
          ${claimButton}
        </div>
       </div>`
    : '';

  const lowerTotal = LOWER.reduce((sum, c) => sum + (scores[c.id] || 0), 0) + (isBlitz ? 0 : bonusAmount);

  return `
    <div class="card">
      <div class="score-section-header">
        <h2>Lower Section</h2>
        <span class="section-progress">${lowerTotal}</span>
      </div>
      ${rows}
      ${yahtzeeBonus}
    </div>
  `;
}

/**
 * Create review header
 */
function reviewHeader() {
  return `
    <div class="game-header">
      <div class="game-header-content">
        <button class="btn-text" onclick="closeHistoryDetail()">← Back</button>
        <h1>Scorecard</h1>
        <div class="game-header-spacer"></div>
      </div>
    </div>
  `;
}

/**
 * Create finish confirmation modal
 */
function finishConfirmModal() {
  return confirmModal({
    icon: '🎉',
    title: 'Game Complete!',
    message: 'All scores have been entered.',
    buttons: [
      { text: '🏆 Reveal Winners', variant: 'primary', onClick: 'confirmFinish()' },
      { text: 'Keep Playing', variant: 'secondary', onClick: 'S.finishModal=false;R()' }
    ]
  });
}

/**
 * Create early finish warning modal
 */
function earlyFinishModal() {
  const emptyCount = S.game.reduce((sum, p) => {
    const categories = S.isBlitzMode && S.blitzCategories.length > 0
      ? S.blitzCategories
      : [...UPPER, ...LOWER].map(c => c.id);
    return sum + categories.filter(k => p.scores[k] === null).length;
  }, 0);

  return confirmModal({
    icon: '⚠️',
    title: 'Finish Early?',
    message: `There ${emptyCount === 1 ? 'is' : 'are'} still <strong class="text-danger">${emptyCount} empty score${emptyCount === 1 ? '' : 's'}</strong>.`,
    submessage: 'Empty categories will count as zero.',
    onClose: 'S.earlyFinishModal=false;R()',
    buttons: [
      { text: 'Finish Anyway', variant: 'primary', onClick: 'confirmEarlyFinish()' },
      { text: 'Keep Playing', variant: 'secondary', onClick: 'S.earlyFinishModal=false;R()' }
    ]
  });
}

/**
 * Create player details modal
 */
function playerDetailsModal(player) {
  const scores = player.scores;
  const upperTotal = upTot(scores);
  const upperBonusVal = upBonus(scores);
  const lowerTotal = loTot(scores);
  const grandTotal = grand(scores);
  const categories = S.isBlitzMode && S.blitzCategories.length > 0
    ? S.blitzCategories
    : [...UPPER, ...LOWER].map(c => c.id);
  const filledScores = categories.filter(k => scores[k] !== null).length;
  const close = 'S.playerDetailsModal=false;R()';

  const row = (label, value, sub = false) => `
    <div class="detail-row ${sub ? 'detail-row-sub' : ''}">
      <span>${label}</span>
      <span class="detail-value">${value}</span>
    </div>`;

  return modal(`
    <button class="modal-close" aria-label="Close" onclick="${close}">✕</button>
    <div class="modal-hero">
      <h3 class="modal-title font-display truncate">${escapeHtml(player.name)}</h3>
      <p class="modal-text">${filledScores} of ${categories.length} categories scored</p>
    </div>
    <div class="total-card">
      <div class="label">Grand Total</div>
      <div class="value">${grandTotal}</div>
    </div>
    <div class="detail-list">
      ${row('Upper Section', upperTotal)}
      ${S.isBlitzMode ? '' : row('Upper bonus', upperBonusVal ? '+35' : `${Math.max(0, 63 - upperTotal)} to go`, true)}
      ${row('Lower Section', lowerTotal)}
      ${S.isBlitzMode ? '' : row('Yahtzee bonus', scores.bonus ? '+' + scores.bonus : '0', true)}
    </div>
  `, close, 'modal-details', `border-left-color:${color(player.id)}`);
}

/**
 * Create bonus reminder banner for Score Mode
 * @returns {string} HTML string
 */
function bonusReminderBanner() {
  return `
    <div class="bonus-banner">
      <div class="bonus-banner-title">✅ Bonus Claimed! +100</div>
      <div class="bonus-banner-text">Now score your roll in any category below</div>
      <div class="bonus-banner-note">Use it as a joker: Chance, 3 or 4 of a Kind…</div>
    </div>
  `;
}
