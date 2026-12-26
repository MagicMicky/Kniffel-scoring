/**
 * End Screen View
 * Game completion and winner reveal
 */

import { S } from '../state.js';
import { color, escapeHtml } from '../utils/helpers.js';
import { standings } from './components/standings.js';

/**
 * Render end screen view
 * @returns {string} HTML string
 */
export function endScreenView() {
  if (!S.finishedGame) {
    return '';
  }

  const players = [...S.finishedGame.players].sort((a, b) => b.total - a.total);
  const maxScore = players[0].total;
  const winners = players.filter(p => p.total === maxScore);

  const isRevealing = !S.revealComplete;
  const visibleCount = S.revealComplete ? players.length : Math.max(0, S.revealIndex + 1);

  // Hero: suspense while revealing, winner once complete
  const hero = isRevealing
    ? `<p class="end-eyebrow animate-pulse">Revealing…</p>
       <p class="end-hint">Tap anywhere to skip</p>`
    : winners.length === 1
      ? `<p class="end-eyebrow">🏆 Champion</p>
         <h1 class="end-winner">${escapeHtml(winners[0].name)}</h1>
         <p class="end-hint">${maxScore} points</p>`
      : `<p class="end-eyebrow">🤝 It's a tie</p>
         <h1 class="end-winner end-winner-tie">${winners.map(w => escapeHtml(w.name)).join(' & ')}</h1>
         <p class="end-hint">${maxScore} points each</p>`;

  // Standings
  const standingsHtml = standings(players, maxScore, isRevealing, visibleCount, S.revealComplete);

  // Game stats (shown once the reveal is complete)
  const duration = S.finishedGame.dur ? `${S.finishedGame.dur}m` : '—';
  const avgScore = Math.round(players.reduce((sum, p) => sum + p.total, 0) / players.length);
  const stat = (label, value) => `
    <div class="stat">
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}</div>
    </div>`;

  // Fun stats (if Play Mode with dice history)
  const hasDiceHistory = S.finishedGame.diceHistory && S.finishedGame.diceHistory.length > 0;
  const funStatsHtml = hasDiceHistory ? renderFunStats(S.finishedGame.diceHistory) : '';

  const afterReveal = S.revealComplete ? `
    <div class="card reveal-slide-up">
      <h3 class="section-title">Game Stats</h3>
      <div class="stats stats-4">
        ${stat('Players', players.length)}
        ${stat('High', maxScore)}
        ${stat('Average', avgScore)}
        ${stat('Time', duration)}
      </div>
    </div>
    ${funStatsHtml}
    <button class="btn-primary w-full reveal-slide-up" onclick="event.stopPropagation();saveAndExit()">
      Save &amp; Continue
    </button>
  ` : '';

  return `
    <div class="end-screen" ${isRevealing ? 'onclick="skipReveal()"' : ''}>
      <canvas id="fireworks-canvas" class="end-canvas"></canvas>
      <div class="end-content">
        <div class="end-hero">${hero}</div>
        <div class="card">
          <h3 class="section-title">Final Standings</h3>
          ${standingsHtml}
        </div>
        ${afterReveal}
      </div>
    </div>
  `;
}

/**
 * Animate the reveal sequence
 */
export function animateReveal() {
  if (!S.finishedGame || S.revealComplete) return;

  const totalPlayers = S.finishedGame.players.length;
  const delayPerPlayer = Math.max(600, Math.min(1000, 3000 / totalPlayers));

  function revealNext() {
    if (S.revealComplete || S.view !== 'endScreen') return;

    S.revealIndex++;

    if (S.revealIndex >= totalPlayers - 1) {
      // Final reveal
      setTimeout(() => {
        if (S.view === 'endScreen') {
          S.revealComplete = true;
          if (navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
          }
          window.R();
        }
      }, 400);
      window.R();
      return;
    }

    window.R();

    if (!S.revealComplete) {
      setTimeout(revealNext, delayPerPlayer);
    }
  }

  setTimeout(revealNext, 800);
}

/**
 * Skip the reveal animation
 */
export function skipReveal() {
  if (S.revealComplete) return;
  S.revealComplete = true;
  S.revealIndex = S.finishedGame.players.length - 1;
  window.R();
}

/**
 * Render fun stats section showing dice roll distribution
 * @param {number[]} diceHistory - Array of all dice values rolled
 * @returns {string} HTML string
 */
function renderFunStats(diceHistory) {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  diceHistory.forEach(value => {
    if (value >= 1 && value <= 6) {
      distribution[value]++;
    }
  });

  const totalRolls = diceHistory.length;
  const counts = Object.values(distribution);
  const maxCount = Math.max(...counts);
  const minCount = Math.min(...counts);
  const mostRolled = Object.keys(distribution).filter(k => distribution[k] === maxCount);
  const leastRolled = Object.keys(distribution).filter(k => distribution[k] === minCount);

  const barsHtml = [1, 2, 3, 4, 5, 6].map(num => {
    const count = distribution[num];
    const percentage = totalRolls > 0 ? Math.round(count / totalRolls * 100) : 0;
    const barWidth = maxCount > 0 ? (count / maxCount * 100) : 0;
    const isMost = mostRolled.includes(String(num));

    return `
      <div class="dist-row ${isMost ? 'dist-row-top' : ''}">
        <span class="dist-face">${num}</span>
        <div class="dist-track"><div class="dist-fill" style="width:${barWidth}%"></div></div>
        <span class="dist-count">${count} <span class="dist-pct">· ${percentage}%</span></span>
      </div>
    `;
  }).join('');

  const summary = mostRolled.length === 6
    ? 'Perfectly even dice!'
    : `Most rolled: <strong>${mostRolled.join(', ')}</strong> · Least rolled: <strong>${leastRolled.join(', ')}</strong>`;

  return `
    <div class="card reveal-slide-up">
      <h3 class="section-title">Dice Rolled · ${totalRolls}</h3>
      ${barsHtml}
      <p class="dist-summary">${summary}</p>
    </div>
  `;
}
