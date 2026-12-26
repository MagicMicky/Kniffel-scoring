/**
 * Standings Component
 * Displays player standings/rankings
 */

import { color, escapeHtml } from '../../utils/helpers.js';

/**
 * Render ranked rows: medal, name + score, proportional bar
 * @param {Array} players - Players sorted by score (highest first)
 * @param {number} maxScore - Highest score
 * @param {Object} [options]
 * @param {number} [options.visibleCount] - How many rows are revealed (from last place up)
 * @param {boolean} [options.highlightWinner] - Emphasise the winning row(s)
 * @param {boolean} [options.animateNewest] - Animate the most recently revealed row
 * @returns {string} HTML string
 */
function standingRows(players, maxScore, options = {}) {
  const {
    visibleCount = players.length,
    highlightWinner = false,
    animateNewest = false
  } = options;
  const firstVisible = players.length - visibleCount;

  return players.map((p, idx) => {
    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : (idx + 1);
    const isVisible = idx >= firstVisible;
    const classes = [
      'standing-row',
      isVisible ? '' : 'standing-row-hidden',
      highlightWinner && p.total === maxScore ? 'standing-row-winner' : '',
      animateNewest && idx === firstVisible ? 'reveal-slide-up' : ''
    ].filter(Boolean).join(' ');
    const width = maxScore > 0 ? Math.max(4, (p.total / maxScore) * 100) : 4;

    return `
      <div class="${classes}">
        <span class="standing-medal">${medal}</span>
        <div class="standing-main">
          <div class="standing-head">
            <span class="standing-name truncate">${escapeHtml(p.name)}</span>
            <span class="standing-score">${p.total}</span>
          </div>
          <div class="standing-track">
            <div class="standing-fill" style="width:${width}%;background:${color(p.pid)}"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Create standings display for end screen
 * Rows are revealed from last place up so the winner comes last.
 * @param {Array} players - Array of player objects sorted by score
 * @param {number} maxScore - Highest score
 * @param {boolean} isRevealing - Whether in reveal animation
 * @param {number} visibleCount - Number of visible players
 * @param {boolean} revealComplete - Whether reveal is finished
 * @returns {string} HTML string
 */
export function standings(players, maxScore, isRevealing, visibleCount, revealComplete) {
  return standingRows(players, maxScore, {
    visibleCount,
    highlightWinner: revealComplete,
    animateNewest: isRevealing
  });
}

/**
 * Create standings display for history detail view
 * @param {Array} players - Array of player objects sorted by score
 * @param {number} maxScore - Highest score
 * @returns {string} HTML string
 */
export function historyStandings(players, maxScore) {
  return standingRows(players, maxScore, { highlightWinner: true });
}
