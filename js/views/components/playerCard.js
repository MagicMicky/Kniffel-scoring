/**
 * Player Card Component
 * Used in the player carousel during game
 */

import { color, escapeHtml } from '../../utils/helpers.js';
import { grand } from '../../utils/scoring.js';

/**
 * Create an active player card (full stats)
 * @param {Object} player - Player object
 * @returns {string} HTML string
 */
export function activePlayerCard(player) {
  return `
    <div class="player-card player-card-active"
         style="border-left-color:${color(player.id)}"
         onclick="showPlayerDetails()">
      <div class="player-card-header">
        <h3 class="player-name truncate">${escapeHtml(player.name)}</h3>
        <div class="pulse-dot-small"></div>
      </div>
      <div class="stat-main">
        <div class="stat-label">Total</div>
        <div class="stat-value-large">${grand(player.scores)}</div>
      </div>
    </div>
  `;
}

/**
 * Create an inactive player card (name + running total)
 * @param {Object} player - Player object
 * @param {number} index - Player index in game
 * @returns {string} HTML string
 */
export function inactivePlayerCard(player, index) {
  return `
    <div class="player-card player-card-inactive"
         style="border-left-color:${color(player.id)}"
         onclick="switchPlayer(${index})">
      <h3 class="player-name player-name-inactive truncate">${escapeHtml(player.name)}</h3>
      <div class="player-card-total">${grand(player.scores)}</div>
    </div>
  `;
}

/**
 * Create the player carousel
 * @param {Array} players - Array of player objects
 * @param {number} currentIndex - Index of current player
 * @returns {string} HTML string
 */
export function playerCarousel(players, currentIndex) {
  const cards = players.map((player, index) => {
    return index === currentIndex
      ? activePlayerCard(player)
      : inactivePlayerCard(player, index);
  }).join('');

  return `
    <div class="player-carousel-container">
      <div class="player-carousel" id="playerCarousel">${cards}</div>
    </div>
  `;
}
