/**
 * Score Picker Component
 * Modal for selecting scores in score mode
 */

import { S } from '../../state.js';
import { modal } from './modal.js';

const CLOSE = 'S.picker=null;R()';

/**
 * Create the score picker modal
 * @returns {string} HTML string or empty if no picker active
 */
export function picker() {
  if (!S.picker) return '';

  const c = S.picker;

  if (c.t === 'upper') {
    return upperPicker(c);
  } else if (c.t === 'fixed') {
    return fixedPicker(c);
  } else {
    return sumPicker(c);
  }
}

/**
 * Shared picker layout
 */
function pickerShell(title, subtitle, body) {
  return modal(`
    <div class="picker-header">
      <h3 class="picker-title">${title}</h3>
      ${subtitle ? `<p class="picker-subtitle">${subtitle}</p>` : ''}
    </div>
    ${body}
  `, CLOSE, 'picker-modal');
}

/**
 * Zero / Cancel action row used by lower-section pickers
 */
function zeroCancelActions() {
  return `
    <div class="picker-actions">
      <button class="btn-danger" onclick="sel(0)">Zero</button>
      <button class="btn-secondary" onclick="${CLOSE}">Cancel</button>
    </div>
  `;
}

/**
 * Create upper section picker (count multiplier)
 * @param {Object} config - Picker config
 * @returns {string} HTML string
 */
function upperPicker(config) {
  const buttons = [0, 1, 2, 3, 4, 5].map(n => `
    <button class="picker-btn" onclick="sel(${n * config.v})">
      <span class="picker-btn-value">${n * config.v}</span>
      <span class="picker-btn-hint">${n} × ${config.v}</span>
    </button>
  `).join('');

  return pickerShell(config.name, `How many ${config.v}s did you roll?`, `
    <div class="picker-grid">${buttons}</div>
    <button class="btn-secondary w-full" onclick="${CLOSE}">Cancel</button>
  `);
}

/**
 * Create fixed score picker (0 or fixed value)
 * @param {Object} config - Picker config
 * @returns {string} HTML string
 */
function fixedPicker(config) {
  return pickerShell(config.name, `Worth ${config.v} points`, `
    <button class="picker-btn picker-btn-hero" onclick="sel(${config.v})">
      <span class="picker-btn-value">${config.v}</span>
      <span class="picker-btn-hint">Got it</span>
    </button>
    ${zeroCancelActions()}
  `);
}

/**
 * Create sum picker (custom value input)
 * @param {Object} config - Picker config
 * @returns {string} HTML string
 */
function sumPicker(config) {
  const quickButtons = [5, 10, 15, 20, 25, 30].map(n => `
    <button class="picker-btn" onclick="sel(${n})">
      <span class="picker-btn-value">${n}</span>
    </button>
  `).join('');

  return pickerShell(config.name, 'Sum of all dice (5–30)', `
    <div class="picker-custom">
      <input type="number" id="cust" min="0" max="30" inputmode="numeric"
             class="input picker-input" placeholder="Enter total"
             onkeydown="if(event.key==='Enter')subCust()">
      <button class="btn-primary" onclick="subCust()">OK</button>
    </div>
    <p class="picker-label">Quick select</p>
    <div class="picker-grid">${quickButtons}</div>
    ${zeroCancelActions()}
  `);
}
