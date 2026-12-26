/**
 * Side Menu Component
 * Hamburger menu with app options
 */

import { S } from '../../state.js';

/**
 * Create the hamburger button (doubles as close button while the menu is open)
 * @returns {string} HTML string
 */
export function hamburgerButton() {
  const label = S.sideMenuOpen ? 'Close menu' : 'Open menu';
  return `<button class="hamburger-btn" aria-label="${label}" onclick="toggleSideMenu()">${S.sideMenuOpen ? '✕' : '☰'}</button>`;
}

function menuItem(icon, text, onClick) {
  return `
    <button class="side-menu-item" onclick="${onClick}">
      <span class="side-menu-icon">${icon}</span>${text}
    </button>
  `;
}

/**
 * Create the side menu
 * @returns {string} HTML string
 */
export function sideMenu() {
  const openClass = S.sideMenuOpen ? 'open' : '';

  return `
    <div class="side-menu-overlay ${openClass}" onclick="toggleSideMenu()"></div>
    <div class="side-menu ${openClass}">
      <div class="side-menu-header">
        <h2 class="side-menu-title">Menu</h2>
      </div>
      <div class="side-menu-content">
        ${menuItem('🏆', 'Leaderboard', "navigateTo('leaderboard');toggleSideMenu()")}
        ${menuItem('📜', 'Game History', "navigateTo('history');toggleSideMenu()")}
        ${menuItem('📥', 'Export Data', 'exportData();toggleSideMenu()')}
        ${menuItem('📤', 'Import Data', 'triggerImport();toggleSideMenu()')}
        ${menuItem('🔄', 'Update App', 'forceUpdate()')}
      </div>
      <div class="side-menu-footer">${S.version}</div>
    </div>
  `;
}
