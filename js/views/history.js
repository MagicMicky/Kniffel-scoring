/**
 * History View
 * Game history list and detail views
 */

import { S } from '../state.js';
import { color, formatDate, formatTime, escapeHtml } from '../utils/helpers.js';
import { gameView } from './game.js';
import { PageHeader, EmptyState } from '../components/ui.js';

/**
 * Render history list view
 * @returns {string} HTML string
 */
export function historyListView() {
  const gamesList = S.history.length === 0
    ? noHistoryMessage()
    : historyGamesList();

  return `
    <div class="container container-fullheight">
      ${PageHeader({
        title: '📜 History',
        backButton: 'navigateTo(\'setup\')'
      })}
      <div class="space-y-3">${gamesList}</div>
    </div>
  `;
}

/**
 * Create no history message
 */
function noHistoryMessage() {
  return EmptyState({ icon: '📜', title: 'No games yet', text: 'Finished games will show up here' });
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
      label: 'Unknown',
      cssClass: 'mode-badge-unknown',
      needsUpdate: true
    };
  }

  if (game.isBlitzMode) {
    return {
      icon: '⚡',
      label: 'Blitz',
      cssClass: 'mode-badge-blitz',
      needsUpdate: false
    };
  } else if (game.mode === 'play') {
    return {
      icon: '🎲',
      label: 'Play',
      cssClass: 'mode-badge-play',
      needsUpdate: false
    };
  } else {
    return {
      icon: '📝',
      label: 'Score',
      cssClass: 'mode-badge-score',
      needsUpdate: false
    };
  }
}

/**
 * Create history games list
 */
function historyGamesList() {
  return S.history.map(game => {
    const sorted = [...game.players].sort((a, b) => b.total - a.total);
    const topScore = sorted[0].total;

    const playersList = sorted.map(p => {
      const isWinner = p.total === topScore;
      return `
        <div class="history-player ${isWinner ? 'history-player-winner' : ''}">
          <div class="color-dot-sm" style="background:${color(p.pid)}"></div>
          <span class="history-player-name truncate">${escapeHtml(p.name)}${isWinner ? ' 🏆' : ''}</span>
          <span class="history-player-score">${p.total}</span>
        </div>
      `;
    }).join('');

    const duration = game.dur ? ` · ${game.dur}m` : '';
    const modeBadge = getModeBadge(game);
    const isEditing = S.editingGameMode === game.id;

    // Show mode selector if: unknown mode OR currently editing this game
    const showModeSelector = modeBadge.needsUpdate || isEditing;

    const footer = showModeSelector ? `
      <div class="mode-editor" onclick="event.stopPropagation()">
        <p class="mode-editor-label">${modeBadge.needsUpdate ? 'How was this game played?' : 'Change game mode'}</p>
        <div class="mode-editor-options">
          <button class="mode-select-btn mode-badge-score" onclick="updateGameMode(${game.id}, 'score', false)">
            📝 Score
          </button>
          <button class="mode-select-btn mode-badge-play" onclick="updateGameMode(${game.id}, 'play', false)">
            🎲 Play
          </button>
          <button class="mode-select-btn mode-badge-blitz" onclick="updateGameMode(${game.id}, 'play', true)">
            ⚡ Blitz
          </button>
        </div>
      </div>
    ` : `<div class="history-card-foot">View scorecard ›</div>`;

    return `
      <div class="history-card" onclick="${showModeSelector ? '' : `viewHistoryGame(${game.id})`}">
        <div class="history-card-head">
          <div class="min-w-0">
            <p class="history-date">${formatDate(game.date)}</p>
            <p class="history-time">${formatTime(game.date)}${duration}</p>
          </div>
          <div class="history-card-actions">
            <button class="mode-badge mode-badge-btn ${modeBadge.cssClass}"
                    onclick="event.stopPropagation();toggleModeEditor(${game.id})"
                    title="${isEditing ? 'Cancel' : 'Change mode'}">
              ${modeBadge.icon} ${modeBadge.label}
            </button>
            <button class="btn-icon-sm" aria-label="Delete game"
                    onclick="event.stopPropagation();delH(${game.id})">🗑️</button>
          </div>
        </div>
        <div class="history-players">${playersList}</div>
        ${footer}
      </div>
    `;
  }).join('');
}

/**
 * Render history detail view
 * Uses the unified gameView component in review mode
 * @returns {string} HTML string
 */
export function historyDetailView() {
  const game = S.selectedHistoryGame;
  if (!game) return '';

  // Use the unified gameView component in review mode
  return gameView({
    mode: 'review',
    game: game,
    playerIndex: S.historyDetailPlayer
  });
}
