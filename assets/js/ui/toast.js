import { h } from '../utils.js';
import { icon } from '../icons.js';

let host = null;

function ensureHost() {
  if (!host) {
    host = h('div', { class: 'toast-host', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(host);
  }
  return host;
}

export function showToast(message, opts = {}) {
  const root = ensureHost();
  const tone = opts.tone || 'default';
  const item = h(
    'div',
    { class: `toast toast-${tone}` },
    h('span', { class: 'toast-icon' }, icon(tone === 'success' ? 'circle-check' : tone === 'warn' ? 'alert-triangle' : 'info', { size: 18 })),
    h('span', { class: 'toast-text' }, message),
    opts.action
      ? h(
          'button',
          {
            class: 'toast-action',
            type: 'button',
            onclick: () => {
              opts.action.run();
              dismiss();
            }
          },
          opts.action.label
        )
      : null
  );
  root.appendChild(item);
  requestAnimationFrame(() => item.classList.add('is-visible'));
  let done = false;
  const dismiss = () => {
    if (done) return;
    done = true;
    item.classList.remove('is-visible');
    setTimeout(() => item.remove(), 220);
  };
  const timer = setTimeout(dismiss, opts.duration || 3200);
  item.addEventListener('click', (event) => {
    if (event.target.closest('.toast-action')) return;
    clearTimeout(timer);
    dismiss();
  });
  return dismiss;
}
