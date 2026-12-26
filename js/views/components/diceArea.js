/**
 * Dice Area Component
 * Renders the dice rolling area for play mode
 */

import { S } from '../../state.js';
import { dieFace } from '../../services/dice.js';
import { calcScore } from '../../utils/scoring.js';
import { BLITZ_TIMER_DURATION, BLITZ_SPEED_BONUS_WINDOW, BLITZ_SPEED_BONUS_POINTS, shouldAwardSpeedBonus } from '../../constants.js';

/**
 * Create the dice area component
 * @returns {string} HTML string
 */
export function diceArea() {
  if (S.mode !== 'play') return '';

  if (!S.turnStarted) {
    const blitzHint = S.isBlitzMode
      ? `<p class="dice-ready-blitz">⚡ ${BLITZ_TIMER_DURATION}s timer • 2 rolls • Score in ${BLITZ_SPEED_BONUS_WINDOW}s for +${BLITZ_SPEED_BONUS_POINTS}</p>`
      : '';
    return `
      <div class="dice-area dice-ready">
        <p class="dice-ready-title">Ready to roll?</p>
        ${blitzHint}
        <p class="dice-hint">Tap the button when you're ready</p>
        <button class="roll-btn" onclick="startTurn()">
          👆 Start My Turn
        </button>
      </div>
    `;
  }

  const diceHtml = S.dice.map((d, i) => {
    const heldClass = S.held[i] ? 'held' : '';
    const rollingClass = S.rolling && !S.held[i] ? 'rolling' : '';
    return `
      <div class="die ${heldClass} ${rollingClass}" onclick="toggleHold(${i})">
        ${dieFace(d)}
      </div>
    `;
  }).join('');

  const maxRolls = S.isBlitzMode ? 2 : 3;
  const rollBtnText = S.rollCount === 0
    ? '🎲 Roll Dice!'
    : S.rollCount >= maxRolls
      ? 'Select a score below'
      : `🎲 Roll Again (${S.rollCount}/${maxRolls})`;

  const rollBtnDisabled = S.rollCount >= maxRolls || S.rolling ? 'disabled' : '';

  const rollCountText = S.rollCount === 0 ? 'Roll to start!' : `Roll ${S.rollCount} of ${maxRolls}`;
  const shakeHint = S.rollCount >= maxRolls ? '' : S.shakeEnabled ? '📳 Shake to roll' : 'Tap button to roll';

  // Check if bonus Yahtzee is rolled
  const currentPlayer = S.game[S.cur];
  const isBonusYahtzee = S.rollCount > 0 &&
                         calcScore(S.dice, 'yahtzee') === 50 &&
                         currentPlayer.scores.yahtzee === 50;

  // Timer display for blitz mode
  const timerDisplay = S.isBlitzMode ? blitzTimerDisplay() : '';

  return `
    <div class="dice-area">
      ${timerDisplay}
      <div class="roll-info">
        <span class="roll-count">${rollCountText}</span>
        <span class="shake-hint">${shakeHint}</span>
      </div>
      <div class="dice-container">
        ${diceHtml}
      </div>
      ${isBonusYahtzee ? bonusYahtzeeBanner() : ''}
      <button class="roll-btn" onclick="rollDice()" ${rollBtnDisabled}>
        ${rollBtnText}
      </button>
      ${S.rollCount > 0 && S.rollCount < maxRolls && !S.rolling ? '<p class="dice-hint dice-hint-below">Tap dice to hold or release</p>' : ''}
    </div>
  `;
}

/**
 * Create blitz mode timer display
 * @returns {string} HTML string
 */
function blitzTimerDisplay() {
  const timeRemaining = Math.ceil(S.turnTimeRemaining);
  const percentage = (S.turnTimeRemaining / BLITZ_TIMER_DURATION) * 100;
  const isWarning = timeRemaining <= 10;
  const warningClass = isWarning ? 'timer-warning' : '';
  const speedBonusActive = shouldAwardSpeedBonus(S.turnTimeRemaining);
  const speedBonusClass = speedBonusActive ? 'speed-bonus-active' : '';

  // Show bonus indicator inline with timer label
  const timerLabel = speedBonusActive
    ? `<span class="timer-label">⚡ Time <span class="speed-bonus-badge">+${BLITZ_SPEED_BONUS_POINTS} Bonus!</span></span>`
    : '<span class="timer-label">⚡ Time Remaining</span>';

  return `
    <div class="blitz-timer ${warningClass}">
      <div class="timer-header">
        ${timerLabel}
        <span class="timer-value ${isWarning ? 'timer-value-warning' : ''}">${timeRemaining}s</span>
      </div>
      <div class="timer-bar-container">
        <div class="timer-bar ${speedBonusClass}" style="width: ${percentage}%"></div>
      </div>
    </div>
  `;
}

/**
 * Create bonus Yahtzee informational banner
 * @returns {string} HTML string
 */
function bonusYahtzeeBanner() {
  return `
    <div class="bonus-banner">
      <div class="bonus-banner-title">🎉 Bonus Yahtzee!</div>
      <div class="bonus-banner-text">+100 bonus points with this roll</div>
      <div class="bonus-banner-note">Now pick a category to score these dice</div>
    </div>
  `;
}
