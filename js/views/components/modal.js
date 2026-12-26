/**
 * Modal Component
 * Reusable modal overlay wrapper
 */

import { S } from '../../state.js';

/**
 * Create a modal wrapper
 * @param {string} content - Inner content HTML
 * @param {string} [onClose] - Click handler for closing modal
 * @param {string} [customClass] - Additional classes for modal
 * @param {string} [customStyle] - Additional inline styles (dynamic values only)
 * @returns {string} Modal HTML
 */
export function modal(content, onClose = '', customClass = '', customStyle = '') {
  const closeHandler = onClose ? `onclick="${onClose}"` : '';
  const styleAttr = customStyle ? `style="${customStyle}"` : '';
  return `
    <div class="modal-overlay" ${closeHandler}>
      <div class="modal ${customClass}" onclick="event.stopPropagation()" ${styleAttr}>
        ${content}
      </div>
    </div>
  `;
}

/**
 * Create a confirmation-style modal (icon, title, message, stacked actions)
 * @param {Object} options - Modal options
 * @param {string} [options.icon] - Emoji icon
 * @param {string} options.title - Modal title
 * @param {string} [options.message] - Main message (trusted HTML)
 * @param {string} [options.submessage] - Secondary message
 * @param {Array} options.buttons - Array of button configs {text, variant, onClick}
 * @param {string} [options.onClose] - Handler for tapping the backdrop
 * @returns {string} Modal HTML
 */
export function confirmModal({ icon = '', title, message = '', submessage = '', buttons, onClose = '' }) {
  const buttonsHtml = buttons.map(btn =>
    `<button class="btn-${btn.variant || 'secondary'} w-full" onclick="${btn.onClick}">${btn.text}</button>`
  ).join('');

  return modal(`
    <div class="modal-hero">
      ${icon ? `<div class="modal-hero-icon">${icon}</div>` : ''}
      <h3 class="modal-title">${title}</h3>
      ${message ? `<p class="modal-text">${message}</p>` : ''}
      ${submessage ? `<p class="modal-subtext">${submessage}</p>` : ''}
    </div>
    <div class="modal-actions">
      ${buttonsHtml}
    </div>
  `, onClose, 'modal-confirm');
}

/**
 * Render the app-level confirm dialog (replacement for window.confirm)
 * Driven by S.confirm = { title, message, confirmText, danger }
 * @returns {string} Modal HTML or empty string
 */
export function confirmDialog() {
  if (!S.confirm) return '';
  const c = S.confirm;
  return confirmModal({
    icon: c.icon || '',
    title: c.title,
    message: c.message || '',
    onClose: 'confirmNo()',
    buttons: [
      { text: c.confirmText || 'Confirm', variant: c.danger ? 'danger' : 'primary', onClick: 'confirmYes()' },
      { text: 'Cancel', variant: 'secondary', onClick: 'confirmNo()' }
    ]
  });
}
