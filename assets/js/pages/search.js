import { h, clear, plural, setMeta, highlightNode, trapFocus } from '../utils.js';
import { formatMoney } from '../money.js';
import { icon } from '../icons.js';
import { avatarSvg } from '../art.js';
import { searchLibrary } from '../search.js';
import { store } from '../store.js';
import { navigate } from '../router.js';
import { searchResult, materialCard } from '../ui/cards.js';
import { topics, materials } from '../data.js';
import { openPalette } from '../ui/overlay.js';

export function renderSearch(route) {
  const q = (route.query.q || '').trim();
  setMeta(q ? `Поиск: ${q}` : 'Поиск', 'Поиск по технической библиотеке Artiflex.');

  const page = h('div', { class: 'page page-search' });
  const container = h('div', { class: 'container' });

  const input = h('input', {
    class: 'search-page-input',
    type: 'search',
    value: q,
    placeholder: 'Что нужно сделать?',
    'aria-label': 'Поиск по библиотеке',
    autocomplete: 'off'
  });
  const form = h(
    'form',
    { class: 'search-page-form', role: 'search' },
    icon('search', { size: 21 }),
    input,
    h('button', { class: 'btn btn-primary', type: 'submit' }, 'Найти')
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    store.addRecent(value);
    navigate(`/search?q=${encodeURIComponent(value)}`);
  });

  const head = h(
    'header',
    { class: 'page-head search-head' },
    h('span', { class: 'kicker' }, 'Поиск'),
    h('h1', {}, q ? h('span', { class: 'search-query-title' }, `«${q}»`) : 'Что нужно найти?'),
    h(
      'p',
      { class: 'page-lead' },
      q
        ? 'Ищем по названиям, темам, авторам и содержимому материалов.'
        : 'Введите задачу, материал, автора или термин. Например: TAC, 1688, ставка, договор.'
    ),
    form
  );
  container.appendChild(head);

  const body = h('div', { class: 'search-body' });
  container.appendChild(body);
  page.appendChild(container);

  if (!q) {
    body.appendChild(discovery(input));
    return page;
  }

  const found = searchLibrary(q);
  let type = 'all';
  let topicFilter = '';

  const filters = h('div', { class: 'search-filters' });
  const summary = h('p', { class: 'search-summary', 'aria-live': 'polite' });
  const results = h('div', { class: 'search-results' });

  const typeDefs = [
    ['all', 'Все', found.total],
    ['materials', 'Материалы', found.materials.length],
    ['packs', 'Комплекты', found.packs.length],
    ['authors', 'Авторы', found.authors.length],
    ['topics', 'Темы', found.topics.length]
  ];
  const typeButtons = typeDefs.map(([key, label, count]) =>
    h(
      'button',
      {
        class: `filter-chip${key === 'all' ? ' is-active' : ''}`,
        type: 'button',
        'data-type': key,
        onclick: () => {
          type = key;
          typeButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.type === type));
          paint();
        }
      },
      label,
      h('span', {}, String(count))
    )
  );
  filters.append(...typeButtons);

  const select = h(
    'select',
    { class: 'select', 'aria-label': 'Фильтр по разделу' },
    h('option', { value: '' }, 'Все разделы'),
    topics.map((t) => h('option', { value: t.id }, t.name))
  );
  select.addEventListener('change', () => {
    topicFilter = select.value;
    if (topicFilter && type === 'all') {
      type = 'materials';
      typeButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.type === type));
    }
    paint();
  });
  filters.appendChild(select);

  const allBtn = h(
    'button',
    {
      class: 'filter-reset',
      type: 'button',
      onclick: () => openPalette(q)
    },
    icon('command', { size: 14 }),
    'Открыть палитру'
  );
  filters.appendChild(allBtn);

  body.append(filters, summary, results);

  function paint() {
    clear(results);
    const filteredMaterials = topicFilter ? found.materials.filter((m) => m.topic === topicFilter) : found.materials;
    const total =
      type === 'materials'
        ? filteredMaterials.length
        : type === 'packs'
          ? found.packs.length
          : type === 'authors'
            ? found.authors.length
            : type === 'topics'
              ? found.topics.length
              : filteredMaterials.length + found.packs.length + found.authors.length + found.topics.length;

    summary.textContent =
      total === 0
        ? 'Ничего не найдено'
        : `${total} ${plural(total, ['результат', 'результата', 'результатов'])} по запросу «${q}»`;

    if (!total) {
      results.appendChild(emptySearch(q));
      return;
    }

    const wantMaterials = type === 'all' || type === 'materials';
    const wantPacks = type === 'all' || type === 'packs';
    const wantAuthors = type === 'all' || type === 'authors';
    const wantTopics = type === 'all' || type === 'topics';

    if (wantMaterials && filteredMaterials.length) {
      results.appendChild(resultGroup('Материалы', filteredMaterials.length));
      filteredMaterials.forEach((m) => results.appendChild(searchResult(m, q)));
    }
    if (wantPacks && found.packs.length) {
      results.appendChild(resultGroup('Комплекты', found.packs.length));
      found.packs.forEach((pack) => results.appendChild(packResult(pack, q)));
    }
    if (wantAuthors && found.authors.length) {
      results.appendChild(resultGroup('Авторы', found.authors.length));
      found.authors.forEach((author) => results.appendChild(authorResult(author, q)));
    }
    if (wantTopics && found.topics.length) {
      results.appendChild(resultGroup('Темы', found.topics.length));
      found.topics.forEach((topic) => results.appendChild(topicResult(topic, q)));
    }
  }

  paint();
  return page;
}

function resultGroup(title, count) {
  return h(
    'div',
    { class: 'result-group-head' },
    h('h2', {}, title),
    h('span', { class: 'mono-note' }, String(count))
  );
}

function packResult(pack, q) {
  return h(
    'a',
    { class: 'result-row', href: `#/packs/${pack.id}` },
    h('span', { class: 'result-icon' }, icon('package', { size: 19 })),
    h(
      'span',
      { class: 'result-main' },
      h('span', { class: 'm-topic' }, 'Комплект процесса'),
      h('strong', {}, highlightNode(pack.title, q)),
      h('span', { class: 'result-sub' }, pack.subtitle)
    ),
    h('span', { class: 'result-side' }, formatMoney(pack.price), icon('arrow-up-right', { size: 15 }))
  );
}

function authorResult(author, q) {
  return h(
    'a',
    { class: 'result-row', href: `#/authors/${author.id}` },
    h('span', { class: 'result-avatar', html: avatarSvg(author) }),
    h(
      'span',
      { class: 'result-main' },
      h('span', { class: 'm-topic' }, `@${author.handle}`),
      h('strong', {}, highlightNode(author.name, q)),
      h('span', { class: 'result-sub' }, author.role)
    ),
    h('span', { class: 'result-side' }, 'Профиль', icon('arrow-up-right', { size: 15 }))
  );
}

function topicResult(topic, q) {
  const count = materials.filter((m) => m.topic === topic.id).length;
  return h(
    'a',
    { class: 'result-row', href: `#/catalog?topic=${topic.id}` },
    h('span', { class: 'result-icon' }, icon('grid', { size: 19 })),
    h(
      'span',
      { class: 'result-main' },
      h('span', { class: 'm-topic' }, 'Раздел'),
      h('strong', {}, highlightNode(topic.name, q)),
      h('span', { class: 'result-sub' }, topic.description)
    ),
    h('span', { class: 'result-side' }, `${count} ${plural(count, ['материал', 'материала', 'материалов'])}`, icon('arrow-up-right', { size: 15 }))
  );
}

function emptySearch(q) {
  return h(
    'div',
    { class: 'empty-state' },
    h('span', { class: 'empty-icon' }, icon('search', { size: 26 })),
    h('h3', {}, 'Ничего не нашли'),
    h('p', {}, `По запросу «${q}» нет материалов. Попробуйте другое слово или сообщите о пробеле — мы ищем авторов.`),
    h(
      'div',
      { class: 'empty-actions' },
      h('a', { class: 'btn btn-primary', href: '#/catalog' }, 'Открыть каталог'),
      h(
        'a',
        {
          class: 'btn btn-secondary',
          href: `mailto:hello@artiflex.example?subject=${encodeURIComponent(`Пробел в библиотеке: ${q}`)}`
        },
        'Сообщить о пробеле'
      )
    )
  );
}

function discovery(input) {
  const wrap = h('div', { class: 'search-discovery' });
  if (!materials.length) {
    wrap.appendChild(
      h(
        'div',
        { class: 'empty-state' },
        h('span', { class: 'empty-icon' }, icon('search', { size: 26 })),
        h('h2', {}, 'Пока нечего искать'),
        h('p', {}, 'Когда появятся авторы и материалы, их можно будет найти здесь.'),
        h('a', { class: 'btn btn-primary', href: '#/authors' }, 'Найти автора')
      )
    );
    return wrap;
  }
  const popular = ['вылеты', 'TAC', 'акрил 1688', 'ставка', 'договор', 'Procreate'];

  const recents = store.recents();
  if (recents.length) {
    wrap.appendChild(
      h(
        'section',
        { class: 'discovery-section' },
        h(
          'div',
          { class: 'discovery-head' },
          h('h2', {}, 'Недавние'),
          h(
            'button',
            {
              class: 'text-btn',
              type: 'button',
              onclick: () => {
                store.clearRecents();
                wrap.querySelector('.discovery-recents')?.remove();
              }
            },
            'Очистить'
          )
        ),
        h(
          'div',
          { class: 'discovery-recents chips-row' },
          recents.map((text) =>
            h(
              'button',
              { class: 'suggest-chip', type: 'button', onclick: () => goSearch(text) },
              icon('clock', { size: 13 }),
              text
            )
          )
        )
      )
    );
  }

  wrap.appendChild(
    h(
      'section',
      { class: 'discovery-section' },
      h('h2', {}, 'Часто ищут'),
      h(
        'div',
        { class: 'chips-row' },
        popular.map((text) =>
          h('button', { class: 'suggest-chip', type: 'button', onclick: () => goSearch(text) }, text)
        )
      )
    )
  );

  wrap.appendChild(
    h(
      'section',
      { class: 'discovery-section' },
      h('h2', {}, 'Разделы'),
      h(
        'div',
        { class: 'discovery-topics' },
        topics.map((topic) =>
          h(
            'a',
            { class: 'discovery-topic', href: `#/catalog?topic=${topic.id}` },
            h('span', { class: 'discovery-topic-count' }, String(materials.filter((m) => m.topic === topic.id).length)),
            h('strong', {}, topic.name),
            h('span', {}, topic.description),
            icon('arrow-up-right', { size: 15 })
          )
        )
      )
    )
  );

  return wrap;
}

function goSearch(q) {
  store.addRecent(q);
  navigate(`/search?q=${encodeURIComponent(q)}`);
}
