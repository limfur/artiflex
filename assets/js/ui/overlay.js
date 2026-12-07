import { h, clear, highlightNode, formatPrice, plural, trapFocus, scrollTop } from '../utils.js';
import { icon } from '../icons.js';
import { navigate } from '../router.js';
import { materials, topics, packMaterials } from '../data.js';
import { store } from '../store.js';
import { searchLibrary } from '../search.js';
import { showToast } from './toast.js';

let overlay = null;
let backdrop = null;
let stage = null;
let trapCleanup = null;
let lastFocus = null;
let epoch = 0;

function ensureOverlay() {
  if (overlay) return;
  backdrop = h('div', { class: 'overlay-backdrop', 'data-overlay-close': '' });
  stage = h('div', { class: 'overlay-stage' });
  overlay = h('div', { class: 'overlay', hidden: '' }, backdrop, stage);
  document.body.appendChild(overlay);
  backdrop.addEventListener('click', closeOverlay);
}

function openPanel(panel, focusEl) {
  ensureOverlay();
  const token = ++epoch;
  lastFocus = document.activeElement;
  clear(stage);
  stage.appendChild(panel);
  overlay.hidden = false;
  overlay.scrollTop = 0;
  requestAnimationFrame(() => {
    if (token === epoch) overlay.classList.add('is-visible');
  });
  document.documentElement.classList.add('is-locked');
  trapCleanup = trapFocus(panel);
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOverlay();
    }
  });
  requestAnimationFrame(() => {
    if (token !== epoch) return;
    const target = focusEl || panel.querySelector('[data-autofocus]') || panel.querySelector('button, input, a[href]');
    if (target) target.focus({ preventScroll: true });
  });
}

export function closeOverlay() {
  if (!overlay || overlay.hidden) return;
  const token = ++epoch;
  overlay.classList.remove('is-visible');
  document.documentElement.classList.remove('is-locked');
  if (trapCleanup) trapCleanup();
  trapCleanup = null;
  setTimeout(() => {
    if (token === epoch && !overlay.classList.contains('is-visible')) {
      overlay.hidden = true;
      clear(stage);
    }
  }, 180);
  if (lastFocus && typeof lastFocus.focus === 'function') {
    try {
      lastFocus.focus({ preventScroll: true });
    } catch {
      /* ignore */
    }
  }
}

export function openPalette(initialQuery = '') {
  const input = h('input', {
    class: 'palette-input',
    type: 'text',
    placeholder: 'Материал, тема, автор или запрос',
    autocomplete: 'off',
    spellcheck: 'false',
    'aria-label': 'Поиск по библиотеке',
    'aria-controls': 'palette-results'
  });
  const results = h('div', { class: 'palette-results', id: 'palette-results' });
  const counter = h('span', { class: 'palette-count' }, '');

  const closeBtn = h(
    'button',
    { class: 'icon-btn palette-close', type: 'button', 'aria-label': 'Закрыть поиск', onclick: closeOverlay },
    icon('x', { size: 18 })
  );

  const header = h(
    'div',
    { class: 'palette-head' },
    h('span', { class: 'palette-search-icon' }, icon('search', { size: 20 })),
    input,
    h('kbd', { class: 'kbd kbd-quiet' }, 'Esc'),
    closeBtn
  );

  const foot = h(
    'div',
    { class: 'palette-foot' },
    h('span', { class: 'palette-hints' }, h('kbd', {}, '↑'), h('kbd', {}, '↓'), ' навигация', h('span', { class: 'palette-sep' }), h('kbd', {}, 'Enter'), ' открыть'),
    h('span', { class: 'palette-count-wrap' }, counter),
    h('a', { class: 'palette-all', href: '#/search', onclick: () => closeOverlay() }, 'Все результаты', icon('arrow-right', { size: 14 }))
  );

  const panel = h('div', {
    class: 'palette-panel',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': 'Поиск по библиотеке'
  }, header, results, foot);

  let flat = [];
  let active = 0;
  let currentQuery = '';

  function paintActive() {
    flat.forEach((entry, i) => {
      entry.el.classList.toggle('is-active', i === active);
      if (i === active) entry.el.setAttribute('aria-selected', 'true');
      else entry.el.removeAttribute('aria-selected');
    });
  }

  function addGroup(title, items, renderItem) {
    if (!items.length) return;
    results.appendChild(h('div', { class: 'palette-group-label' }, title, h('span', {}, String(items.length))));
    items.forEach((item) => {
      const el = renderItem(item);
      el.classList.add('palette-item');
      el.setAttribute('role', 'option');
      el.setAttribute('aria-selected', 'false');
      el.addEventListener('click', () => {
        store.addRecent(currentQuery || item.title || '');
        closeOverlay();
        navigate(el.getAttribute('data-href'));
      });
      results.appendChild(el);
      flat.push({ el, href: el.getAttribute('data-href') });
    });
  }

  function itemBase(iconName, label, sub, dataHref, right) {
    return h(
      'button',
      { class: 'palette-item', type: 'button', 'data-href': String(dataHref || '').replace(/^#/, '') },
      h('span', { class: 'palette-item-icon' }, icon(iconName, { size: 17 })),
      h(
        'span',
        { class: 'palette-item-text' },
        h('span', { class: 'palette-item-title' }, label),
        h('span', { class: 'palette-item-sub' }, sub)
      ),
      right ? h('span', { class: 'palette-item-right' }, right) : h('span', { class: 'palette-item-arrow' }, icon('arrow-up-right', { size: 15 }))
    );
  }

  function render(query) {
    currentQuery = query;
    clear(results);
    flat = [];
    active = 0;
    const q = query.trim();
    if (!q) {
      counter.textContent = `${materials.length} материалов в библиотеке`;
      const recents = store.recents();
      if (recents.length) {
        results.appendChild(
          h(
            'div',
            { class: 'palette-group-label' },
            'Недавние запросы',
            h(
              'button',
              {
                class: 'palette-clear',
                type: 'button',
                onclick: () => {
                  store.clearRecents();
                  render(input.value);
                }
              },
              'Очистить'
            )
          )
        );
        recents.forEach((text) => {
          const el = h(
            'button',
            { class: 'palette-item', type: 'button', 'data-query': text },
            h('span', { class: 'palette-item-icon' }, icon('clock', { size: 17 })),
            h('span', { class: 'palette-item-text' }, h('span', { class: 'palette-item-title' }, text), h('span', { class: 'palette-item-sub' }, 'Недавний запрос')),
            h('span', { class: 'palette-item-arrow' }, icon('arrow-up-right', { size: 15 }))
          );
          el.addEventListener('click', () => {
            input.value = text;
            render(text);
            input.focus();
          });
          results.appendChild(el);
          flat.push({ el, href: null, query: text });
        });
      }
      addGroup(
        'Темы',
        topics,
        (topic) =>
          itemBase(
            'grid',
            topic.name,
            topic.description,
            `#/catalog?topic=${topic.id}`,
            `${materials.filter((m) => m.topic === topic.id).length}`
          )
      );
      addGroup(
        'Проверенные материалы',
        materials.slice(0, 4),
        (m) => itemBase('file-text', m.title, `${m.subtopic} · ${m.readingTime} мин`, `#/material/${m.id}`, m.locked ? formatPrice(m.price, m.currency) : 'Бесплатно')
      );
      paintActive();
      return;
    }

    const found = searchLibrary(q);
    counter.textContent = `${found.total} ${plural(found.total, ['результат', 'результата', 'результатов'])}`;
    addGroup(
      'Материалы',
      found.materials.slice(0, 5),
      (m) =>
        itemBase(
          'file-text',
          highlightNode(m.title, q),
          `${m.subtopic} · ${m.readingTime} мин`,
          `#/material/${m.id}`,
          m.locked && !store.isUnlocked(m.id) ? formatPrice(m.price, m.currency) : m.locked ? 'Открыто' : 'Бесплатно'
        )
    );
    addGroup(
      'Комплекты',
      found.packs.slice(0, 3),
      (p) => itemBase('package', highlightNode(p.title, q), `${packMaterials(p).length} материала`, `#/packs/${p.id}`, formatPrice(p.price, p.currency))
    );
    addGroup(
      'Темы',
      found.topics.slice(0, 3),
      (t) => itemBase('grid', highlightNode(t.name, q), t.description, `#/catalog?topic=${t.id}`)
    );
    addGroup(
      'Авторы',
      found.authors.slice(0, 3),
      (a) => itemBase('users', highlightNode(a.name, q), a.role, `#/authors/${a.id}`)
    );
    if (!found.total) {
      results.appendChild(
        h(
          'div',
          { class: 'palette-empty' },
          h('span', { class: 'palette-empty-icon' }, icon('search', { size: 22 })),
          h('strong', {}, 'Ничего не нашли'),
          h('p', {}, 'Попробуйте другой запрос или откройте каталог.'),
          h('a', { class: 'btn btn-secondary btn-sm', href: '#/catalog', onclick: closeOverlay }, 'Открыть каталог')
        )
      );
    }
    paintActive();
  }

  input.addEventListener('input', () => render(input.value));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      active = Math.min(flat.length - 1, active + 1);
      paintActive();
      if (flat[active]) flat[active].el.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      active = Math.max(0, active - 1);
      paintActive();
      if (flat[active]) flat[active].el.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      if (flat[active]) {
        event.preventDefault();
        const entry = flat[active];
        if (entry.query) {
          input.value = entry.query;
          render(entry.query);
          input.focus();
          return;
        }
        store.addRecent(input.value || '');
        closeOverlay();
        navigate(entry.href);
      }
    }
  });

  input.value = initialQuery;
  render(initialQuery);
  openPanel(panel, input);
}

export function openPaywall(material) {
  const fileList = (material.files || []).map((f) => `${f.label} (${f.size})`);
  const includes = [
    'Полный текст материала и все схемы',
    `${material.blocks.filter((b) => b.type === 'h2').length} разделов с проверками`,
    ...fileList.slice(0, 3)
  ];
  openCheckout({
    kicker: 'Доступ к материалу',
    title: material.title,
    price: material.price,
    currency: material.currency,
    includes,
    ids: [material.id],
    note: 'Оплата в демо не подключена. Кнопка ниже откроет материал локально — чтобы оценить чтение и файлы.'
  });
}

export function openPackCheckout(pack) {
  const list = packMaterials(pack);
  openCheckout({
    kicker: 'Комплект процесса',
    title: pack.title,
    price: pack.price,
    oldPrice: pack.oldPrice,
    currency: '₸',
    includes: list.map((m) => m.title).concat([`${pack.filesCount} рабочих файлов и шаблонов`]),
    ids: list.map((m) => m.id),
    note: 'Демо: оплата не подключена. Доступ откроется локально на этом устройстве.'
  });
}

function openCheckout(opts) {
  const closeBtn = h(
    'button',
    { class: 'icon-btn overlay-close', type: 'button', 'aria-label': 'Закрыть', onclick: closeOverlay },
    icon('x', { size: 18 })
  );

  const panel = h(
    'div',
    { class: 'checkout-panel', role: 'dialog', tabindex: '-1', 'aria-modal': 'true', 'aria-labelledby': 'checkout-title' },
    h(
      'div',
      { class: 'checkout-head' },
      h('span', { class: 'checkout-kicker mono-note' }, opts.kicker),
      closeBtn
    ),
    h('h2', { class: 'checkout-title', id: 'checkout-title' }, opts.title),
    h(
      'div',
      { class: 'checkout-price' },
      opts.oldPrice ? h('span', { class: 'price-old' }, formatPrice(opts.oldPrice, opts.currency)) : null,
      h('strong', {}, formatPrice(opts.price, opts.currency)),
      h('span', { class: 'checkout-price-note' }, 'единый доступ, без подписки')
    ),
    h(
      'div',
      { class: 'checkout-includes' },
      h('span', { class: 'checkout-label mono-note' }, 'Что входит'),
      h(
        'ul',
        {},
        opts.includes.map((text) => h('li', {}, icon('check', { size: 15 }), h('span', {}, text)))
      )
    ),
    h(
      'ol',
      { class: 'checkout-steps' },
      h('li', {}, h('span', {}, '01'), 'Оплата'),
      h('li', {}, h('span', {}, '02'), 'Проверка'),
      h('li', {}, h('span', {}, '03'), 'Доступ')
    ),
    h(
      'div',
      { class: 'checkout-note' },
      icon('info', { size: 17 }),
      h('p', {}, opts.note)
    ),
    h(
      'div',
      { class: 'checkout-actions' },
      h(
        'button',
        {
          class: 'btn btn-primary btn-block',
          type: 'button',
          'data-autofocus': '',
          onclick: () => {
            store.unlockMany(opts.ids);
            closeOverlay();
            showToast(
              opts.ids.length > 1
                ? 'Демо-доступ открыт. Материалы доступны на этом устройстве.'
                : 'Демо-доступ открыт. Материал доступен на этом устройстве.',
              { tone: 'success' }
            );
            window.dispatchEvent(new CustomEvent('artiflex:unlock', { detail: { ids: opts.ids } }));
          }
        },
        icon('lock', { size: 16 }),
        'Открыть демо-доступ'
      ),
      h('button', { class: 'btn btn-ghost btn-block', type: 'button', onclick: closeOverlay }, 'Вернуться позже')
    )
  );

  openPanel(panel, panel);
}
