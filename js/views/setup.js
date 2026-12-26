/**
 * Setup View
 * Main setup/home screen
 * REFACTORED: Uses component system, removed inline styles
 */

import { S } from '../state.js';
import { COLORS } from '../constants.js';
import { escapeHtml } from '../utils/helpers.js';
import { hamburgerButton, sideMenu } from './components/sideMenu.js';
import { modal } from './components/modal.js';
import { upTot, grand, upBonus, loTot } from '../utils/scoring.js';
import { Button, InfoBox, PageHeader } from '../components/ui.js';

/**
 * Render the setup view
 * @returns {string} HTML string
 */
export function setupView() {
  const playerList = S.known.length === 0
    ? noPlayersMessage()
    : playerSelectionList();

  const playOrder = S.game.length > 0
    ? `<div class="session-info">
        <span class="session-label">Play order:</span>
        <span class="session-value">${S.game.map(p => escapeHtml(p.name)).join(' → ')}</span>
       </div>`
    : '';

  const resumeButton = S.savedGame ? resumeGameSection() : '';

  return `
    <div class="container container-fullheight">
      ${hamburgerButton()}
      ${sideMenu()}
      ${PageHeader({
        title: 'SCHNITZEL',
        subtitle: 'Your Travel Yahtzee Companion',
        showLogo: true
      })}
      ${savedGameBanner()}
      ${resumeButton}
      <div class="card mb-md">
        <div class="flex justify-between items-center mb-md">
          <h2 class="card-title">Select Players</h2>
          ${Button({ text: 'Manage', variant: 'secondary', size: 'sm', onClick: 'S.mgr=true;R()' })}
        </div>
        <div class="space-y-2">${playerList}</div>
        ${playOrder}
      </div>
      ${gameModeButtons()}
    </div>
    ${S.mgr ? managerModal() : ''}
    ${S.stats ? statsModal() : ''}
  `;
}

/**
 * Create no players message
 */
function noPlayersMessage() {
  return `
    <div class="no-players-msg">
      <p class="mb-md">Add the people you play with to get started.</p>
      ${Button({ text: '+ Add Players', variant: 'secondary', onClick: 'S.mgr=true;R()' })}
    </div>
  `;
}

/**
 * Create player selection list
 */
function playerSelectionList() {
  return S.known.map((p, i) => {
    const isSelected = S.game.some(g => g.id === p.id);
    const gameIndex = S.game.findIndex(g => g.id === p.id);
    const playerColor = COLORS[i % COLORS.length];

    const rowClasses = [
      'player-row',
      'player-row-clickable',
      isSelected ? 'player-row-selected' : ''
    ].filter(Boolean).join(' ');

    // Add border-color inline only (dynamic player color)
    const borderStyle = isSelected ? `border-color:${playerColor}` : '';

    const orderButtons = isSelected
      ? `${Button({ icon: '▲', variant: 'icon-sm', onClick: `event.stopPropagation();mv(${gameIndex},-1)` })}
         ${Button({ icon: '▼', variant: 'icon-sm', onClick: `event.stopPropagation();mv(${gameIndex},1)` })}`
      : '';

    return `
      <div class="${rowClasses}"
           style="${borderStyle}"
           onclick="tog(${p.id})">
        <div class="checkbox">${isSelected ? '<div class="checkbox-inner"></div>' : ''}</div>
        <div class="color-dot" style="background:${playerColor}"></div>
        <span class="flex-1 font-medium player-name-text">${escapeHtml(p.name)}</span>
        ${orderButtons}
        <button class="btn-icon-sm" aria-label="Statistics"
                onclick="event.stopPropagation();S.stats=S.known.find(x=>x.id===${p.id});R()">📊</button>
      </div>
    `;
  }).join('');
}

/**
 * Create saved game banner
 */
function savedGameBanner() {
  if (!S.savedGame) return '';

  let modeIcon = S.savedGame.mode === 'play' ? '🎲' : '📝';
  if (S.savedGame.isBlitzMode) {
    modeIcon = '⚡';
  }
  const players = S.savedGame.game.map(p => escapeHtml(p.name)).join(', ');
  const savedDate = new Date(S.savedGame.savedAt).toLocaleString();

  return InfoBox({
    title: `Paused Game ${modeIcon}`,
    icon: '📌',
    subtitle: players,
    meta: savedDate,
    variant: 'default'
  });
}

/**
 * Create resume game buttons
 */
function resumeGameSection() {
  return `
    <div class="grid grid-cols-2 gap-3 mb-md">
      ${Button({ text: 'Discard', icon: '🗑️', variant: 'secondary', onClick: 'discardSaved()' })}
      ${Button({ text: 'Resume', icon: '▶️', variant: 'primary', onClick: 'resumeGame()' })}
    </div>
  `;
}

/**
 * Create game mode selection buttons
 */
function gameModeButtons() {
  const disabled = S.game.length === 0 ? 'disabled' : '';
  const isExpanded = S.virtualDiceExpanded;
  const hint = S.game.length === 0
    ? '<p class="mode-select-hint">Select at least one player to start</p>'
    : '';

  return `
    ${hint}
    <div class="mode-select-container">
      <button class="game-mode-btn" onclick="startGameWithMode('score')" ${disabled}>
        <div class="icon">🎲</div>
        <div class="title">Physical Dice</div>
        <div class="desc">Roll real dice, enter scores</div>
      </button>

      <button class="game-mode-btn" onclick="startGameWithMode('play', false)" ${disabled}>
        <div class="icon">📱</div>
        <div class="title">Virtual Dice</div>
        <div class="desc">Roll on phone, auto-scoring</div>
      </button>

      <button class="expand-toggle ${isExpanded ? 'expanded' : ''}"
              aria-expanded="${isExpanded}"
              onclick="toggleVirtualDiceExpanded()">
        <span>Virtual dice variants</span><span class="expand-icon">▼</span>
      </button>

      <div class="expandable-content ${isExpanded ? 'expanded' : ''}">
        <button class="mode-variant-btn"
                onclick="startGameWithMode('play', false)" ${disabled}>
          <div class="variant-icon">📱</div>
          <div class="variant-info">
            <div class="variant-title">Standard Game</div>
            <div class="variant-desc">3 rolls • All 13 categories</div>
          </div>
        </button>

        <button class="mode-variant-btn"
                onclick="startGameWithMode('play', true)" ${disabled}>
          <div class="variant-icon">⚡</div>
          <div class="variant-info">
            <div class="variant-title">Blitz Mode</div>
            <div class="variant-desc">2 rolls • 6 categories • 15s timer</div>
          </div>
        </button>
      </div>
    </div>
  `;
}

/**
 * Create player manager modal
 */
function managerModal() {
  const playerList = S.known.map((p, i) => `
    <div class="manager-row">
      <div class="color-dot" style="background:${COLORS[i % COLORS.length]}"></div>
      <input type="text" class="input input-compact flex-1" value="${escapeHtml(p.name)}"
             aria-label="Player name" onchange="ren(${p.id},this.value)">
      <button class="btn-icon btn-icon-danger" aria-label="Delete ${escapeHtml(p.name)}" onclick="del(${p.id})">🗑️</button>
    </div>
  `).join('');

  return modal(`
    <h2 class="modal-title">Manage Players</h2>
    ${S.known.length ? `<div class="manager-list">${playerList}</div>` : ''}
    <div class="manager-row manager-add">
      <input type="text" id="np" class="input input-compact flex-1" placeholder="New player name" maxlength="24"
             onkeydown="if(event.key==='Enter')addP()">
      ${Button({ text: 'Add', variant: 'primary', size: 'sm', onClick: 'addP()' })}
    </div>
    ${Button({ text: 'Done', variant: 'secondary', className: 'w-full', onClick: 'S.mgr=false;save();R()' })}
  `, 'S.mgr=false;save();R()');
}

/**
 * Create statistics modal
 */
function statsModal() {
  const p = S.stats;
  const games = S.history.filter(g => g.players.some(x => x.pid === p.id));
  const results = games.map(g => g.players.find(x => x.pid === p.id)).filter(Boolean);
  const wins = games.filter(g => {
    const sorted = [...g.players].sort((a, b) => b.total - a.total);
    return sorted[0]?.pid === p.id;
  }).length;
  const highScore = results.length ? Math.max(...results.map(r => r.total)) : 0;
  const avgScore = results.length ? Math.round(results.reduce((a, r) => a + r.total, 0) / results.length) : 0;
  const yahtzees = results.reduce((a, r) => a + (r.scores.yahtzee === 50 ? 1 : 0) + ((r.scores.bonus || 0) / 100), 0);

  const stat = (label, value) => `
    <div class="stat">
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}</div>
    </div>`;

  const statsContent = results.length === 0
    ? '<p class="modal-text text-center mb-md">No finished games yet</p>'
    : `
      <div class="stats">
        ${stat('Games', results.length)}
        ${stat('Wins', wins)}
        ${stat('Yahtzees', yahtzees)}
      </div>
      <div class="stats stats-grid-2col">
        ${stat('High Score', highScore)}
        ${stat('Average', avgScore)}
      </div>
    `;

  return modal(`
    <div class="modal-hero">
      <h2 class="modal-title font-display truncate">${escapeHtml(p.name)}</h2>
      <p class="modal-text">Statistics</p>
    </div>
    ${statsContent}
    ${Button({ text: 'Close', variant: 'secondary', className: 'w-full', onClick: 'S.stats=null;R()' })}
  `, 'S.stats=null;R()');
}
