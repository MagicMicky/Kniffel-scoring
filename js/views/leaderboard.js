/**
 * Leaderboard View
 * Shows player rankings and fun statistics
 */

import { S } from '../state.js';
import { COLORS } from '../constants.js';
import { escapeHtml } from '../utils/helpers.js';
import { PageHeader, EmptyState } from '../components/ui.js';
import { confirmModal } from './components/modal.js';

/**
 * Calculate player statistics from history
 * @param {number} playerId - Player ID
 * @param {string} modeFilter - Filter by mode: 'normal' (score + play without blitz) or 'blitz'
 * @returns {Object} Player statistics
 */
function calculatePlayerStats(playerId, modeFilter = 'normal') {
  // Filter games by mode
  let games = S.history.filter(g => g.players.some(p => p.pid === playerId));

  if (modeFilter === 'blitz') {
    // Only blitz mode games
    games = games.filter(g => g.isBlitzMode === true);
  } else {
    // Normal mode: score mode OR play mode without blitz (exclude blitz games)
    games = games.filter(g => g.isBlitzMode !== true);
  }

  const playerResults = games.map(g => g.players.find(p => p.pid === playerId)).filter(Boolean);

  if (playerResults.length === 0) {
    return {
      gamesPlayed: 0,
      wins: 0,
      winRate: 0,
      avgScore: 0,
      bestScore: 0,
      worstScore: 0,
      totalScore: 0,
      totalYahtzees: 0,
      perfectGames: 0,
      currentStreak: 0,
      bestStreak: 0
    };
  }

  // Calculate wins
  const wins = games.filter(g => {
    const sorted = [...g.players].sort((a, b) => b.total - a.total);
    return sorted[0]?.pid === playerId;
  }).length;

  // Calculate scores
  const scores = playerResults.map(r => r.total);
  const totalScore = scores.reduce((sum, s) => sum + s, 0);
  const avgScore = Math.round(totalScore / scores.length);
  const bestScore = Math.max(...scores);
  const worstScore = Math.min(...scores);

  // Calculate Yahtzees (initial + bonuses)
  const totalYahtzees = playerResults.reduce((sum, r) => {
    const initial = r.scores.yahtzee === 50 ? 1 : 0;
    const bonuses = (r.scores.bonus || 0) / 100;
    return sum + initial + bonuses;
  }, 0);

  // Count perfect games (300+)
  const perfectGames = scores.filter(s => s >= 300).length;

  // Calculate win streaks
  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;

  for (let i = games.length - 1; i >= 0; i--) {
    const game = games[i];
    const sorted = [...game.players].sort((a, b) => b.total - a.total);
    const isWin = sorted[0]?.pid === playerId;

    if (isWin) {
      tempStreak++;
      if (i === games.length - 1) currentStreak = tempStreak;
      bestStreak = Math.max(bestStreak, tempStreak);
    } else {
      if (i === games.length - 1) currentStreak = 0;
      tempStreak = 0;
    }
  }

  return {
    gamesPlayed: playerResults.length,
    wins,
    winRate: Math.round((wins / playerResults.length) * 100),
    avgScore,
    bestScore,
    worstScore,
    totalScore,
    totalYahtzees,
    perfectGames,
    currentStreak,
    bestStreak
  };
}

/**
 * Get achievements for a player
 * @param {Object} stats - Player statistics
 * @param {boolean} isChampion - Is this player the champion?
 * @param {boolean} isSharpshooter - Highest average score?
 * @param {boolean} isLucky - Most Yahtzees?
 * @returns {Array} Array of achievement objects
 */
function getAchievements(stats, isChampion, isSharpshooter, isLucky) {
  const achievements = [];

  if (isChampion && stats.wins > 0) {
    achievements.push({ icon: '🏆', name: 'Champion', desc: 'Most wins' });
  }

  if (isSharpshooter && stats.gamesPlayed >= 3) {
    achievements.push({ icon: '🎯', name: 'Sharpshooter', desc: 'Highest avg' });
  }

  if (isLucky && stats.totalYahtzees > 0) {
    achievements.push({ icon: '🎲', name: 'Lucky', desc: 'Most Yahtzees' });
  }

  if (stats.currentStreak >= 3) {
    achievements.push({ icon: '🔥', name: 'Hot Streak', desc: `${stats.currentStreak} wins` });
  }

  if (stats.gamesPlayed >= 100) {
    achievements.push({ icon: '💯', name: 'Century Club', desc: '100+ games' });
  } else if (stats.gamesPlayed >= 50) {
    achievements.push({ icon: '🎪', name: 'Veteran', desc: '50+ games' });
  }

  if (stats.perfectGames > 0) {
    achievements.push({ icon: '⭐', name: 'Perfect Game', desc: '300+ score' });
  }

  if (stats.bestStreak >= 5) {
    achievements.push({ icon: '🌟', name: 'Dominator', desc: `${stats.bestStreak} streak` });
  }

  return achievements;
}

/**
 * Count games per leaderboard tab
 * @returns {{normal: number, blitz: number}}
 */
function gameCounts() {
  const blitz = S.history.filter(g => g.isBlitzMode === true).length;
  return { normal: S.history.length - blitz, blitz };
}

/**
 * Page shell shared by all leaderboard states
 * @param {string} body - Page content below the header
 * @param {boolean} [showTabs] - Whether to show the mode tabs
 * @returns {string} HTML string
 */
function leaderboardPage(body, showTabs = true) {
  const counts = gameCounts();
  const tab = (id, label, count) => `
    <button class="tab-btn ${S.leaderboardTab === id ? 'active' : ''}"
            onclick="switchLeaderboardTab('${id}')">
      ${label}${count > 0 ? ` <span class="tab-count">${count}</span>` : ''}
    </button>`;

  const tabs = showTabs ? `
    <div class="leaderboard-tabs">
      ${tab('normal', '📝 Normal', counts.normal)}
      ${tab('blitz', '⚡ Blitz', counts.blitz)}
    </div>` : '';

  return `
    <div class="container container-fullheight">
      ${PageHeader({
        title: '🏆 Leaderboard',
        backButton: 'navigateTo(\'setup\')'
      })}
      ${tabs}
      ${body}
    </div>
  `;
}

/**
 * Render the leaderboard view
 * @returns {string} HTML string
 */
export function leaderboardView() {
  if (S.known.length === 0) {
    return leaderboardPage(EmptyState({
      icon: '🏆', title: 'No players yet', text: 'Add some players to get started'
    }), false);
  }

  if (S.history.length === 0) {
    return leaderboardPage(EmptyState({
      icon: '🎮', title: 'No games played yet', text: 'Finish a game to see the leaderboard'
    }), false);
  }

  const isBlitz = S.leaderboardTab === 'blitz';

  // Calculate stats for all players using the selected tab mode
  const playerStats = S.known.map((player, index) => {
    const stats = calculatePlayerStats(player.id, S.leaderboardTab);
    return {
      ...player,
      ...stats,
      color: COLORS[index % COLORS.length]
    };
  }).filter(p => p.gamesPlayed > 0);

  // Check if there are no games for this mode
  if (playerStats.length === 0) {
    return leaderboardPage(EmptyState({
      icon: isBlitz ? '⚡' : '📝',
      title: `No ${isBlitz ? 'blitz' : 'normal'} games yet`,
      text: `Play a ${isBlitz ? 'blitz' : 'normal'} game to see rankings here`
    }));
  }

  // Sort by average score (primary) and win rate (secondary)
  playerStats.sort((a, b) => {
    if (b.avgScore !== a.avgScore) return b.avgScore - a.avgScore;
    return b.winRate - a.winRate;
  });

  // Find champions
  const maxWins = Math.max(...playerStats.map(p => p.wins));
  const maxAvgScore = Math.max(...playerStats.map(p => p.avgScore));
  const maxYahtzees = Math.max(...playerStats.map(p => p.totalYahtzees));

  const statBox = (value, label) => `
    <div class="stat-box">
      <div class="stat-value">${value}</div>
      <div class="stat-label">${label}</div>
    </div>`;

  // Generate leaderboard HTML
  const leaderboardHtml = playerStats.map((player, index) => {
    const rank = index + 1;
    const rankEmoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank;

    const isChampion = player.wins === maxWins && maxWins > 0;
    const isSharpshooter = player.avgScore === maxAvgScore && player.gamesPlayed >= 3;
    const isLucky = player.totalYahtzees === maxYahtzees && maxYahtzees > 0;

    const achievements = getAchievements(player, isChampion, isSharpshooter, isLucky);
    const achievementsBadges = achievements.length > 0
      ? `<div class="achievements-row">
          ${achievements.map(a => `
            <button class="achievement-badge" onclick="showBadgeInfo('${a.icon}', '${a.name}', '${escapeHtml(a.desc)}')">
              <span class="achievement-icon">${a.icon}</span>${a.name}
            </button>
          `).join('')}
         </div>`
      : '';

    const plural = (n, word) => `${n} ${word}${n !== 1 ? 's' : ''}`;

    return `
      <div class="leaderboard-card" style="border-left-color:${player.color}">
        <div class="leaderboard-head">
          <div class="rank-badge ${rank <= 3 ? 'rank-top' : ''}">${rankEmoji}</div>
          <div class="min-w-0 flex-1">
            <h3 class="leaderboard-name truncate">${escapeHtml(player.name)}</h3>
            <p class="leaderboard-meta">
              ${plural(player.gamesPlayed, 'game')} · ${plural(player.wins, 'win')} · ${player.winRate}% win rate
            </p>
          </div>
        </div>
        ${achievementsBadges}
        <div class="stats-grid">
          ${statBox(player.avgScore, 'Average')}
          ${statBox(player.bestScore, 'Best')}
          ${statBox(player.worstScore, 'Worst')}
          ${statBox(player.totalYahtzees, 'Yahtzees')}
        </div>
      </div>
    `;
  }).join('');

  // Badge info modal
  const badgeModal = S.selectedBadge ? confirmModal({
    icon: S.selectedBadge.icon,
    title: escapeHtml(S.selectedBadge.name),
    message: escapeHtml(S.selectedBadge.desc),
    onClose: 'closeBadgeInfo()',
    buttons: [{ text: 'Got it', variant: 'primary', onClick: 'closeBadgeInfo()' }]
  }) : '';

  return leaderboardPage(`
    <p class="leaderboard-caption">Ranked by average score across ${isBlitz ? 'blitz' : 'normal'} games</p>
    ${leaderboardHtml}
  `) + badgeModal;
}
