import { h, setMeta } from '../utils.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { topics } from '../data.js';
import { CURRENCIES, CURRENCY_CODES, rateSummary } from '../money.js';
import { showToast } from '../ui/toast.js';
import { startTour, startOnboarding } from '../ui/onboarding.js';

const LEVELS = [
  { value: '', label: 'Любой' },
  { value: 'База', label: 'База' },
  { value: 'Средний', label: 'Средний' },
  { value: 'Профи', label: 'Профи' }
];

function refreshPage() {
  const y = window.scrollY;
  window.dispatchEvent(new Event('artiflex:navigate'));
  requestAnimationFrame(() => window.scrollTo(0, y));
}

export function renderSettings() {
  setMeta('Настройки', 'Валюта, предпочтения и обучение в Artiflex.');
  const settings = store.settings;
  const page = h('div', { class: 'page page-settings' });
  const container = h('div', { class: 'container' });

  container.append(
    h(
      'header',
      { class: 'settings-head' },
      h('span', { class: 'kicker' }, 'Личное'),
      h('h1', {}, 'Настройки'),
      h(
        'p',
        { class: 'page-lead' },
        'Валюта, интересы и обучение. Без входа настройки хранятся в этом браузере, а с аккаунтом синхронизируются между устройствами.'
      )
    ),
    currencySection(settings),
    preferencesSection(settings),
    learningSection(),
    h(
      'section',
      { class: 'settings-card settings-profile-card' },
      h(
        'div',
        { class: 'settings-card-head' },
        h('div', {}, h('span', { class: 'kicker' }, 'Профиль'), h('h2', {}, 'Имя, роль и оформление')),
        h('a', { class: 'btn btn-secondary btn-sm', href: '#/profile' }, icon('users', { size: 15 }), 'Открыть профиль')
      ),
      h(
        'p',
        { class: 'settings-note' },
        'Без входа паки, заметки, черновики и прогресс чек-листов хранятся только в этом браузере. Войдите в профиле, чтобы синхронизировать их с аккаунтом.'
      )
    )
  );

  page.appendChild(container);
  return page;
}

function currencySection(settings) {
  const grid = h('div', { class: 'settings-currency-grid' });
  CURRENCY_CODES.forEach((code) => {
    const currency = CURRENCIES[code];
    const active = settings.currency === code;
    const button = h(
      'button',
      {
        class: `settings-currency${active ? ' is-active' : ''}`,
        type: 'button',
        'aria-pressed': String(active)
      },
      h('span', { class: 'settings-currency-symbol' }, currency.symbol),
      h('span', { class: 'settings-currency-label' }, currency.label),
      h('span', { class: 'settings-currency-hint mono-note' }, currency.code)
    );
    button.addEventListener('click', () => {
      if (store.settings.currency === code) return;
      store.updateSettings({ currency: code });
      showToast(`Валюта изменена: ${currency.label}`, { tone: 'success' });
      refreshPage();
    });
    grid.appendChild(button);
  });

  return h(
    'section',
    { class: 'settings-card' },
    h(
      'div',
      { class: 'settings-card-head' },
      h(
        'div',
        {},
        h('span', { class: 'kicker' }, 'Цены'),
        h('h2', {}, 'Валюта'),
        h('p', { class: 'settings-card-lead' }, 'Цены материалов и комплектов пересчитываются автоматически.')
      ),
      h('span', { class: 'settings-badge mono-note' }, `сейчас ${CURRENCIES[settings.currency].symbol}`)
    ),
    grid,
    h(
      'p',
      { class: 'settings-rate' },
      icon('refresh', { size: 15 }),
      h('span', {}, `Демо-курс: ${rateSummary()}. В продакшене курс приходит с сервера.`)
    )
  );
}

function preferencesSection(settings) {
  const selected = new Set(settings.topics);
  let level = settings.level;
  const topicGrid = h(
    'div',
    { class: 'settings-topics' },
    topics.map((topic) => {
      const active = selected.has(topic.id);
      const button = h(
        'button',
        {
          class: `settings-topic${active ? ' is-active' : ''}`,
          type: 'button',
          'aria-pressed': String(active)
        },
        h('span', { class: 'settings-topic-icon' }, icon(topicIcon(topic.id), { size: 17 })),
        h('span', {}, h('strong', {}, topic.name), h('small', {}, topic.short))
      );
      button.addEventListener('click', () => {
        if (selected.has(topic.id)) selected.delete(topic.id);
        else selected.add(topic.id);
        const on = selected.has(topic.id);
        button.classList.toggle('is-active', on);
        button.setAttribute('aria-pressed', String(on));
      });
      return button;
    })
  );

  const levelWrap = h('div', { class: 'settings-levels' });
  LEVELS.forEach((item) => {
    const button = h(
      'button',
      {
        class: `settings-level${level === item.value ? ' is-active' : ''}`,
        type: 'button',
        'aria-pressed': String(level === item.value)
      },
      item.label
    );
    button.addEventListener('click', () => {
      level = item.value;
      levelWrap.querySelectorAll('button').forEach((el) => {
        const on = el === button;
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-pressed', String(on));
      });
    });
    levelWrap.appendChild(button);
  });

  const save = h(
    'button',
    {
      class: 'btn btn-primary',
      type: 'button',
      onclick: () => {
        store.updateSettings({ topics: Array.from(selected), level });
        showToast('Предпочтения сохранены', { tone: 'success' });
        refreshPage();
      }
    },
    'Сохранить предпочтения'
  );

  return h(
    'section',
    { class: 'settings-card' },
    h(
      'div',
      { class: 'settings-card-head' },
      h(
        'div',
        {},
        h('span', { class: 'kicker' }, 'Подборка'),
        h('h2', {}, 'Что вам ближе'),
        h(
          'p',
          { class: 'settings-card-lead' },
          'Выбранные направления поднимаются выше на главной. Это не фильтр — каталог остаётся полным.'
        )
      )
    ),
    topicGrid,
    h(
      'div',
      { class: 'settings-level-row' },
      h('span', { class: 'settings-level-label' }, 'Уровень материалов'),
      levelWrap
    ),
    h('div', { class: 'settings-actions' }, save)
  );
}

function learningSection() {
  return h(
    'section',
    { class: 'settings-card' },
    h(
      'div',
      { class: 'settings-card-head' },
      h(
        'div',
        {},
        h('span', { class: 'kicker' }, 'Обучение'),
        h('h2', {}, 'Интерфейс за две минуты'),
        h(
          'p',
          { class: 'settings-card-lead' },
          'Короткое обучение с подсказками: поиск, каталог, личные паки, пометки и студия.'
        )
      ),
      h('span', { class: 'settings-badge mono-note' }, store.settings.tutorialDone ? 'пройдено' : 'не пройдено')
    ),
    h(
      'div',
      { class: 'settings-actions settings-actions-split' },
      h(
        'button',
        { class: 'btn btn-primary', type: 'button', onclick: () => startTour({ force: true }) },
        icon('play', { size: 15 }),
        'Запустить обучение'
      ),
      h(
        'button',
        {
          class: 'btn btn-secondary',
          type: 'button',
          onclick: () => {
            store.resetOnboarding();
            startOnboarding({ force: true });
          }
        },
        icon('rotate-ccw', { size: 15 }),
        'Начать знакомство заново'
      )
    )
  );
}

function topicIcon(id) {
  return {
    print: 'printer',
    money: 'wallet',
    software: 'tablet',
    craft: 'palette',
    practice: 'battery'
  }[id] || 'grid';
}
