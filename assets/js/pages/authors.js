import { h, plural, setMeta, clear, normalize } from '../utils.js';
import { icon } from '../icons.js';
import { roleSuggestions } from '../data.js';
import { supabase } from '../supabase.js';
import { openAuthDialog } from '../ui/auth.js';

const PUBLIC_PROFILE_FIELDS = 'user_id, name, handle, role, city, bio, rating';

export function renderAuthors() {
  setMeta('Авторы', 'Найдите автора по имени, роли, городу и рейтингу.');
  const page = h('div', { class: 'page page-authors' });
  const container = h('div', { class: 'container' });
  const query = h('input', {
    class: 'authors-filter-input',
    type: 'search',
    placeholder: 'Имя, роль или специализация',
    'aria-label': 'Поиск по имени, роли или специализации'
  });
  const role = h(
    'select',
    { class: 'authors-filter-input', 'aria-label': 'Фильтр по роли' },
    h('option', { value: '' }, 'Любая роль')
  );
  const city = h('input', {
    class: 'authors-filter-input',
    type: 'search',
    placeholder: 'Любой город',
    'aria-label': 'Фильтр по городу'
  });
  const rating = h('input', {
    class: 'authors-filter-input authors-rating-input',
    type: 'number',
    min: '0',
    max: '5',
    step: '0.1',
    placeholder: 'От 0 до 5',
    'aria-label': 'Минимальный рейтинг'
  });
  const summary = h('p', { class: 'authors-summary', 'aria-live': 'polite' }, 'Загружаем авторов…');
  const results = h('div', { class: 'authors-grid' });
  let profiles = [];
  let loadError = null;

  const filters = h(
    'form',
    { class: 'authors-filters', role: 'search' },
    filterField('Поиск', query),
    filterField('Роль', role),
    filterField('Город', city),
    filterField('Рейтинг от', rating),
    h('button', { class: 'btn btn-ghost authors-filter-reset', type: 'reset' }, 'Сбросить')
  );
  filters.addEventListener('submit', (event) => event.preventDefault());
  filters.addEventListener('input', paint);
  filters.addEventListener('change', paint);
  filters.addEventListener('reset', () => window.setTimeout(paint, 0));

  container.append(
    h(
      'header',
      { class: 'page-head authors-head' },
      h('h1', {}, 'Найти автора'),
      h('p', { class: 'page-lead' }, 'Показываются только профили, которые автор сам разрешил находить.')
    ),
    filters,
    summary,
    results
  );
  page.appendChild(container);

  function paint() {
    clear(results);
    if (loadError) {
      summary.textContent = 'Не удалось загрузить авторов.';
      const state = emptyState('Не удалось загрузить профили', 'Проверь интернет и попробуй ещё раз.');
      const retry = h('button', { class: 'btn btn-secondary', type: 'button' }, 'Повторить');
      retry.addEventListener('click', loadProfiles);
      state.appendChild(retry);
      results.appendChild(state);
      return;
    }

    const search = normalize(query.value);
    const selectedRole = normalize(role.value);
    const selectedCity = normalize(city.value);
    const minimumRating = rating.value === '' ? null : Number(rating.value);
    const filtered = profiles.filter((profile) => {
      const text = normalize(`${profile.name} ${profile.handle} ${profile.role} ${profile.city} ${profile.bio}`);
      const score = profile.rating === null ? null : Number(profile.rating);
      return (!search || text.includes(search)) &&
        (!selectedRole || normalize(profile.role).includes(selectedRole)) &&
        (!selectedCity || normalize(profile.city).includes(selectedCity)) &&
        (minimumRating === null || (Number.isFinite(score) && score >= minimumRating));
    });

    summary.textContent = filtered.length
      ? `${filtered.length} ${plural(filtered.length, ['автор', 'автора', 'авторов'])}`
      : 'Нет результатов';
    if (!filtered.length) {
      results.appendChild(
        emptyState(
          profiles.length ? 'Нет подходящих авторов' : 'Пока нет авторов',
          profiles.length
            ? 'Измени роль, город, запрос или минимальный рейтинг.'
            : 'Здесь появятся авторы, которые включат показ профиля в каталоге.',
          profiles.length ? null : {
            label: 'Создать профиль автора',
            onClick: () => openAuthDialog('register')
          }
        )
      );
      return;
    }
    filtered.forEach((profile) => results.appendChild(authorProfileCard(profile)));
  }

  function loadProfiles() {
    loadError = null;
    summary.textContent = 'Загружаем авторов…';
    clear(results);
    supabase
      .from('author_profiles')
      .select(PUBLIC_PROFILE_FIELDS)
      .eq('is_public', true)
      .order('name')
      .then(({ data, error }) => {
        if (error) throw error;
        profiles = data || [];
        const customRoles = profiles
          .map((profile) => profile.role?.trim())
          .filter((value) => value && !roleSuggestions.includes(value))
          .sort((left, right) => left.localeCompare(right, 'ru'));
        role.replaceChildren(
          h('option', { value: '' }, 'Любая роль'),
          ...[...roleSuggestions, ...new Set(customRoles)].map((value) => h('option', { value }, value))
        );
        paint();
      })
      .catch((error) => {
        loadError = error;
        paint();
      });
  }

  loadProfiles();

  return page;
}

export function renderAuthor(route) {
  const page = h('div', { class: 'page page-author' });
  const container = h('div', { class: 'container' });
  const content = emptyState('Загружаем профиль…', '');
  container.appendChild(content);
  page.appendChild(container);
  setMeta('Профиль автора', 'Публичный профиль автора Artiflex.');

  supabase
    .from('author_profiles')
    .select(PUBLIC_PROFILE_FIELDS)
    .eq('user_id', route.parts[1])
    .eq('is_public', true)
    .maybeSingle()
    .then(({ data, error }) => {
      if (error) throw error;
      content.replaceWith(data ? authorProfileDetails(data) : emptyState('Автор не найден', 'Профиль скрыт или больше не существует.'));
    })
    .catch(() => {
      content.replaceWith(emptyState('Не удалось загрузить профиль', 'Проверь интернет и попробуй ещё раз.'));
    });
  return page;
}

function filterField(label, input) {
  return h('label', { class: 'authors-filter-field' }, h('span', {}, label), input);
}

function authorProfileCard(profile) {
  const ratingLabel = profile.rating === null ? 'Без оценки' : `${Number(profile.rating).toFixed(1)} / 5`;
  return h(
    'a',
    { class: 'author-card', href: `#/authors/${encodeURIComponent(profile.user_id)}` },
    h('div', { class: 'author-card-top' }, h('span', { class: 'author-card-avatar' }, icon('user', { size: 22 })),
      h(
        'div',
        { class: 'author-card-id' },
        h('h3', {}, profile.name),
        h('span', { class: 'author-handle' }, `@${profile.handle}`),
        h('span', { class: 'author-role' }, profile.role)
      )
    ),
    profile.bio ? h('p', { class: 'author-bio' }, profile.bio) : null,
    h(
      'div',
      { class: 'author-card-foot' },
      h('span', { class: 'author-stat' }, profile.city || 'Город не указан'),
      h('span', { class: 'meta-dot' }),
      h('span', { class: 'author-stat' }, `Рейтинг ${ratingLabel}`),
      h('span', { class: 'author-open' }, icon('arrow-up-right', { size: 15 }))
    )
  );
}

function authorProfileDetails(profile) {
  const ratingLabel = profile.rating === null ? 'Пока нет оценок' : `${Number(profile.rating).toFixed(1)} из 5`;
  return h(
    'section',
    { class: 'author-profile-details' },
    h('a', { class: 'section-link', href: '#/authors' }, icon('arrow-left', { size: 15 }), 'К поиску авторов'),
    h('div', { class: 'author-profile-heading' }, h('h1', {}, profile.name), h('span', { class: 'author-handle' }, `@${profile.handle}`)),
    h('p', { class: 'author-role-line' }, profile.role),
    profile.city ? h('p', { class: 'author-profile-city' }, profile.city) : null,
    profile.bio ? h('p', { class: 'author-bio-line' }, profile.bio) : null,
    h('p', { class: 'author-profile-rating' }, `Рейтинг: ${ratingLabel}`)
  );
}

function emptyState(title, message, action = null) {
  return h(
    'div',
    { class: 'empty-state' },
    h('span', { class: 'empty-icon' }, icon('users', { size: 26 })),
    h('h3', {}, title),
    message ? h('p', {}, message) : null,
    action ? h('button', { class: 'btn btn-secondary', type: 'button', onclick: action.onClick }, action.label) : null
  );
}
