import { h, plural, setMeta } from '../utils.js';
import { icon } from '../icons.js';
import { avatarSvg } from '../art.js';
import { store, PROFILE_ACCENTS, PROFILE_COVERS } from '../store.js';
import { materials, materialById } from '../data.js';
import { materialCard, emptyState } from '../ui/cards.js';
import { showToast } from '../ui/toast.js';

const accentNames = {
  '#8b5cf6': 'Фиолетовый',
  '#a78bfa': 'Лавандовый',
  '#7c3aed': 'Индиго',
  '#9333ea': 'Пурпурный',
  '#6d28d9': 'Тёмный фиолет'
};

const coverNames = {
  aurora: 'Сияние',
  grid: 'Сетка',
  rings: 'Кольца'
};

function checklistTotal(material) {
  return (material.blocks || [])
    .filter((block) => block.type === 'checklist')
    .reduce((sum, block) => sum + block.items.length, 0);
}

export function renderProfile() {
  setMeta('Профиль', 'Локальный профиль Artiflex: настройте имя, роль, аватар и обложку.');
  const profile = store.profile;
  const saved = store.bookmarks.map(materialById).filter(Boolean);
  const unlocked = store.unlocked.map(materialById).filter(Boolean);
  const progress = materials
    .map((material) => {
      const total = checklistTotal(material);
      if (!total) return null;
      const { done, percent } = store.checklistProgress(material.id, total);
      return done > 0 ? { material, total, done, percent } : null;
    })
    .filter(Boolean);
  const checkedTotal = progress.reduce((sum, item) => sum + item.done, 0);

  const page = h('div', { class: 'page page-profile' });
  const container = h('div', { class: 'container' });

  const hero = profileHero(profile, { saved: saved.length, unlocked: unlocked.length, checked: checkedTotal });
  const editor = profileEditor(profile);
  container.append(hero, editor);

  if (saved.length) {
    container.appendChild(
      h(
        'section',
        { class: 'profile-section' },
        sectionHead('Закладки', 'Сохранённое', { href: '#/bookmarks', label: 'Все закладки' }),
        h('div', { class: 'material-grid material-grid-profile' }, saved.slice(0, 3).map((material) => materialCard(material)))
      )
    );
  }

  if (progress.length) {
    container.appendChild(
      h(
        'section',
        { class: 'profile-section' },
        sectionHead('Чек-листы', 'Прогресс', { href: '#/catalog', label: 'Продолжить' }),
        h(
          'div',
          { class: 'profile-progress-list' },
          progress.map(({ material, total, done, percent }) =>
            h(
              'a',
              { class: 'profile-progress-row', href: `#/material/${material.id}` },
              h(
                'span',
                { class: 'profile-progress-main' },
                h('strong', {}, material.title),
                h('span', {}, `${done} из ${total} · ${material.subtopic}`)
              ),
              h('span', { class: 'profile-progress-bar' }, h('span', { style: { width: `${percent}%` } })),
              h('span', { class: 'profile-progress-value mono-note' }, `${percent}%`)
            )
          )
        )
      )
    );
  }

  if (unlocked.length) {
    container.appendChild(
      h(
        'section',
        { class: 'profile-section' },
        sectionHead('Доступы', 'Открытые материалы'),
        h(
          'div',
          { class: 'unlocked-list' },
          unlocked.map((material) =>
            h(
              'div',
              { class: 'unlocked-row' },
              h('span', { class: 'unlocked-icon' }, icon('circle-check', { size: 17 })),
              h(
                'span',
                { class: 'unlocked-main' },
                h('a', { href: `#/material/${material.id}` }, material.title),
                h('span', {}, `${material.subtopic} · ${material.level}`)
              )
            )
          )
        ),
        h(
          'p',
          { class: 'unlocked-note' },
          'В демо доступ открывается локально. В продакшене доступ должен проверяться на сервере.'
        )
      )
    );
  }

  if (!saved.length && !progress.length && !unlocked.length) {
    container.appendChild(
      emptyState({
        icon: 'bookmark',
        title: 'Профиль пока пустой',
        text: 'Сохраняйте материалы в закладки и отмечайте пункты чек-листов — прогресс появится здесь. Аккаунт не нужен.',
        action: { href: '#/catalog', label: 'Открыть каталог' }
      })
    );
  }

  const editButton = hero.querySelector('[data-profile-edit]');
  editButton.addEventListener('click', () => {
    editor.hidden = false;
    editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  page.appendChild(container);
  return page;
}

function profileHero(profile, stats) {
  return h(
    'header',
    { class: 'profile-hero' },
    h(
      'div',
      { class: `profile-cover profile-cover-${profile.cover}` },
      h('span', { class: 'profile-cover-tag mono-note' }, 'Локальный профиль · демо')
    ),
    h(
      'div',
      { class: 'profile-main' },
      h('span', { class: 'profile-avatar-lg', html: avatarSvg(profile) }),
      h(
        'div',
        { class: 'profile-info' },
        h('div', { class: 'profile-name-row' }, h('h1', {}, profile.name), h('span', { class: 'profile-badge' }, 'это вы')),
        h('span', { class: 'author-handle' }, `@${profile.handle}`),
        h('p', { class: 'profile-role' }, profile.role),
        h('p', { class: 'profile-bio' }, profile.bio),
        h(
          'span',
          { class: 'profile-place' },
          icon('info', { size: 14 }),
          `${profile.city} · данные хранятся в этом браузере`
        )
      ),
      h(
        'div',
        { class: 'profile-actions' },
        h('button', { class: 'btn btn-primary', type: 'button', 'data-profile-edit': '' }, icon('pencil', { size: 15 }), 'Редактировать'),
        h('a', { class: 'btn btn-secondary', href: '#/authors' }, 'Профили авторов', icon('arrow-right', { size: 15 }))
      )
    ),
    h(
      'div',
      { class: 'profile-stats' },
      stat(stats.saved, plural(stats.saved, ['закладка', 'закладки', 'закладок'])),
      stat(stats.unlocked, plural(stats.unlocked, ['доступ', 'доступа', 'доступов'])),
      stat(stats.checked, plural(stats.checked, ['пункт отмечен', 'пункта отмечено', 'пунктов отмечено']))
    )
  );
}

function stat(value, label) {
  return h('span', { class: 'profile-stat' }, h('strong', {}, String(value)), h('span', {}, label));
}

function profileEditor(profile) {
  let accent = profile.accent;
  let cover = profile.cover;

  const nameInput = fieldInput({ name: 'name', value: profile.name, maxlength: 40, placeholder: 'Как вас зовут' });
  const handleInput = fieldInput({ name: 'handle', value: profile.handle, maxlength: 24, placeholder: 'nickname' });
  const roleInput = fieldInput({ name: 'role', value: profile.role, maxlength: 60, placeholder: 'Чем вы занимаетесь' });
  const cityInput = fieldInput({ name: 'city', value: profile.city, maxlength: 40, placeholder: 'Город' });
  const bioInput = h('textarea', {
    class: 'profile-input profile-textarea',
    name: 'bio',
    maxlength: 240,
    rows: 3,
    placeholder: 'Пара строк о себе'
  });
  bioInput.value = profile.bio;

  const accentWrap = h('div', { class: 'profile-swatches' });
  PROFILE_ACCENTS.forEach((color) => {
    const active = color === accent;
    const button = h('button', {
      class: `profile-swatch${active ? ' is-active' : ''}`,
      type: 'button',
      style: { background: color },
      'aria-pressed': String(active),
      'aria-label': accentNames[color],
      title: accentNames[color]
    });
    button.addEventListener('click', () => {
      accent = color;
      accentWrap.querySelectorAll('button').forEach((item) => {
        const on = item === button;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-pressed', String(on));
      });
    });
    accentWrap.appendChild(button);
  });

  const coverWrap = h('div', { class: 'profile-cover-options' });
  PROFILE_COVERS.forEach((key) => {
    const active = key === cover;
    const button = h('button', {
      class: `profile-cover-option profile-cover-${key}${active ? ' is-active' : ''}`,
      type: 'button',
      'aria-pressed': String(active),
      'aria-label': coverNames[key],
      title: coverNames[key]
    });
    button.addEventListener('click', () => {
      cover = key;
      coverWrap.querySelectorAll('button').forEach((item) => {
        const on = item === button;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-pressed', String(on));
      });
    });
    coverWrap.appendChild(button);
  });

  const form = h(
    'form',
    { class: 'profile-form' },
    field('Имя', nameInput),
    field('Ник', handleInput, '@'),
    field('Роль', roleInput),
    field('Город', cityInput),
    h('div', { class: 'profile-field profile-field-wide' }, h('label', {}, 'О себе'), bioInput),
    h(
      'div',
      { class: 'profile-field profile-field-wide' },
      h('label', {}, 'Цвет аватара'),
      accentWrap
    ),
    h(
      'div',
      { class: 'profile-field profile-field-wide' },
      h('label', {}, 'Обложка профиля'),
      coverWrap
    ),
    h(
      'div',
      { class: 'profile-form-actions profile-field-wide' },
      h('button', { class: 'btn btn-primary', type: 'submit' }, 'Сохранить'),
      h('button', { class: 'btn btn-ghost', type: 'button', 'data-profile-cancel': '' }, 'Отмена')
    )
  );

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    store.updateProfile({
      name: nameInput.value,
      handle: handleInput.value,
      role: roleInput.value,
      city: cityInput.value,
      bio: bioInput.value,
      accent,
      cover
    });
    showToast('Профиль обновлён', { tone: 'success' });
    window.dispatchEvent(new Event('artiflex:navigate'));
  });

  const section = h(
    'section',
    { class: 'profile-editor', id: 'profile-editor', hidden: true },
    h(
      'div',
      { class: 'profile-editor-head' },
      h('span', { class: 'kicker' }, 'Настройка'),
      h('h2', {}, 'Оформление профиля'),
      h('p', {}, 'Данные хранятся локально в этом браузере. Ничего не уходит на сервер.')
    ),
    form
  );

  section.querySelector('[data-profile-cancel]').addEventListener('click', () => {
    section.hidden = true;
  });

  return section;
}

function fieldInput(attrs) {
  return h('input', { class: 'profile-input', type: 'text', autocomplete: 'off', ...attrs });
}

function field(label, input, prefix) {
  return h(
    'div',
    { class: 'profile-field' },
    h('label', {}, label),
    h('span', { class: `profile-control${prefix ? ' has-prefix' : ''}` }, prefix ? h('span', { class: 'profile-prefix' }, prefix) : null, input)
  );
}

function sectionHead(kicker, title, link) {
  return h(
    'div',
    { class: 'section-head section-head-tight' },
    h('div', {}, h('span', { class: 'kicker' }, kicker), h('h2', {}, title)),
    link ? h('a', { class: 'section-link', href: link.href }, link.label, icon('arrow-right', { size: 16 })) : null
  );
}
