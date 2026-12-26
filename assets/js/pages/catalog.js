import { h, plural, setMeta } from '../utils.js';
import { icon } from '../icons.js';
import { topics, materials, materialsInTopic, topicById } from '../data.js';
import { materialCard } from '../ui/cards.js';
import { openPalette } from '../ui/overlay.js';
import { openAuthDialog } from '../ui/auth.js';

export function renderCatalog(route) {
  setMeta('Каталог', 'Все технические материалы Artiflex: печать, коммерция, софт, рисунок и практика.');
  const activeId = route.query.topic && topicById(route.query.topic) ? route.query.topic : null;
  const visibleTopics = activeId ? [topicById(activeId)] : topics;

  const page = h('div', { class: 'page page-catalog' });
  const container = h('div', { class: 'container' });

  if (!materials.length) {
    container.append(
      h(
        'header',
        { class: 'page-head catalog-head' },
        h('h1', {}, 'Каталог'),
        h('p', { class: 'page-lead' }, 'В каталоге пока нет опубликованных материалов.')
      ),
      h(
        'div',
        { class: 'empty-state empty-state-page' },
        h('span', { class: 'empty-icon' }, icon('layers', { size: 26 })),
        h('h2', {}, 'Материалов пока нет'),
        h('p', {}, 'Создай профиль автора и разреши показывать его в каталоге авторов.'),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openAuthDialog('register') }, 'Войти или зарегистрироваться')
      )
    );
    page.appendChild(container);
    return page;
  }

  container.appendChild(
    h(
      'header',
      { class: 'page-head catalog-head' },
      h('span', { class: 'kicker' }, 'Каталог'),
      h('h1', {}, 'Библиотека'),
      h(
        'p',
        { class: 'page-lead' },
        'Технические материалы без курсовой воды. Выберите раздел или ищите по задаче.'
      ),
      h(
        'div',
        { class: 'catalog-tools' },
        h(
          'button',
          { class: 'catalog-search', type: 'button', onclick: () => openPalette() },
          icon('search', { size: 18 }),
          h('span', {}, 'Найти материал, тему или автора'),
          h('kbd', { class: 'kbd' }, 'Ctrl K')
        ),
        h(
          'div',
          { class: 'catalog-stats' },
          h('span', {}, `${materials.length} ${plural(materials.length, ['материал', 'материала', 'материалов'])}`),
          h('span', { class: 'meta-dot' }),
          h('span', {}, `${topics.length} разделов`)
        )
      )
    )
  );

  const chips = h(
    'nav',
    { class: 'filter-row', 'aria-label': 'Разделы каталога' },
    h(
      'a',
      { class: `filter-chip${!activeId ? ' is-active' : ''}`, href: '#/catalog' },
      'Все',
      h('span', {}, String(materials.length))
    ),
    topics.map((topic) => {
      const count = materialsInTopic(topic.id).length;
      return h(
        'a',
        {
          class: `filter-chip${activeId === topic.id ? ' is-active' : ''}`,
          href: `#/catalog?topic=${topic.id}`
        },
        topic.name,
        h('span', {}, String(count))
      );
    })
  );
  container.appendChild(chips);

  const list = h('div', { class: 'catalog-sections' });
  let index = 0;
  visibleTopics.forEach((topic) => {
    const items = materialsInTopic(topic.id);
    if (!items.length) return;
    index += 1;
    const subtopics = topic.subtopics
      .map((sub) => ({ sub, count: items.filter((m) => m.subtopic === sub).length }))
      .filter((x) => x.count > 0);
    list.appendChild(
      h(
        'section',
        { class: 'catalog-topic', id: `topic-${topic.id}` },
        h(
          'div',
          { class: 'catalog-topic-head' },
          h('span', { class: 'catalog-topic-index mono-note' }, String(topics.indexOf(topic) + 1).padStart(2, '0')),
          h(
            'div',
            { class: 'catalog-topic-copy' },
            h('h2', {}, topic.name),
            h('p', {}, topic.description)
          ),
          h('span', { class: 'catalog-topic-count' }, `${items.length} ${plural(items.length, ['материал', 'материала', 'материалов'])}`)
        ),
        h(
          'div',
          { class: 'subtopic-row' },
          subtopics.map(({ sub, count }) =>
            h(
              'a',
              { class: 'subtopic-chip', href: `#/search?q=${encodeURIComponent(sub)}` },
              sub,
              h('span', {}, String(count))
            )
          )
        ),
        h('div', { class: 'material-grid' }, items.map((m) => materialCard(m)))
      )
    );
  });

  if (!index) {
    list.appendChild(
      h(
        'div',
        { class: 'empty-state' },
        h('span', { class: 'empty-icon' }, icon('layers', { size: 26 })),
        h('h3', {}, 'В этом разделе пока нет материалов'),
        h('p', {}, 'Мы добавляем темы только после проверки. Попробуйте другой раздел или поиск.'),
        h('a', { class: 'btn btn-primary', href: '#/catalog' }, 'Показать все')
      )
    );
  }

  container.appendChild(list);
  page.appendChild(container);
  return page;
}
