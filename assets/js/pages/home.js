import { h, setMeta } from '../utils.js';
import { icon } from '../icons.js';
import { openPalette } from '../ui/overlay.js';
import { materialCard, topicTile } from '../ui/cards.js';
import { topics, featuredMaterials, workflows, principles, materials, authors } from '../data.js';
import { navigate } from '../router.js';
import { store } from '../store.js';

export function renderHome() {
  setMeta(
    'Библиотека технических знаний',
    'Artiflex — библиотека, где художники публикуют и продают технические знания: препресс, производство мерча, юридические документы, ставки и софт.',
  );

  const page = h('div', { class: 'page page-home' });
  page.append(heroSection(), routesSection(), featuredSection(), topicsSection(), authorsSection(), principlesSection());
  return page;
}

function heroSection() {
  const input = h('input', {
    class: 'home-search-input',
    type: 'search',
    name: 'q',
    placeholder: 'Например: вылеты под обрез, MOQ, TAC 300%',
    'aria-label': 'Поиск по библиотеке',
    autocomplete: 'off'
  });
  const form = h(
    'form',
    { class: 'home-search', role: 'search' },
    h('span', { class: 'home-search-icon' }, icon('search', { size: 20 })),
    input,
    h('button', { class: 'btn btn-primary home-search-btn', type: 'submit' }, 'Найти')
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const q = input.value.trim();
    if (!q) {
      openPalette();
      return;
    }
    store.addRecent(q);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  });

  const chips = ['вылеты 2 мм', 'CMYK и TAC', '1688 и MOQ', 'расчёт ставки', 'договор'].map((text) =>
    h(
      'button',
      {
        class: 'suggest-chip',
        type: 'button',
        onclick: () => {
          input.value = text;
          input.focus();
        }
      },
      text
    )
  );

  return h(
    'section',
    { class: 'home-hero' },
    h(
      'div',
      { class: 'container home-hero-inner' },
      h(
        'span',
        { class: 'kicker' },
        h('span', { class: 'kicker-dot' }),
        'Библиотека знаний · KZ / RU'
      ),
      h(
        'h1',
        { class: 'home-hero-title' },
        'Меньше шума.',
        h('br'),
        h('span', { class: 'accent-text' }, 'Больше мастерства.')
      ),
      h(
        'p',
        { class: 'home-hero-lead' },
        'Artiflex — библиотека, где художники публикуют и продают технические знания: препресс, производство мерча, юридические документы, ставки и софт. Без уроков рисования — только то, что нужно для работы.'
      ),
      form,
      h('div', { class: 'home-suggestions' }, h('span', { class: 'suggest-label' }, 'Часто ищут:'), chips),
      h(
        'div',
        { class: 'home-stats' },
        statItem(String(materials.length), 'материалов'),
        statItem(String(authors.length), 'автора'),
        statItem(String(topics.length), 'разделов'),
        statItem('100%', 'с источниками')
      )
    )
  );
}

function statItem(value, label) {
  return h('div', { class: 'home-stat' }, h('strong', {}, value), h('span', {}, label));
}

function routesSection() {
  return h(
    'section',
    { class: 'section section-routes' },
    h(
      'div',
      { class: 'container' },
      sectionHead(
        'С чего начать',
        'Маршруты, а не курсы',
        'Соберите последовательность действий — от файла до тиража или от ставки до оплаты.'
      ),
      h(
        'div',
        { class: 'route-grid' },
        workflows.map((flow, index) =>
          h(
            'a',
            { class: 'route-card', href: `#/material/${flow.materialId}` },
            h('span', { class: 'route-index mono-note' }, `${String(index + 1).padStart(2, '0')} / маршрут`),
            h('h3', {}, flow.title, icon('arrow-up-right', { size: 17 })),
            h('p', {}, flow.description),
            h(
              'ol',
              { class: 'route-steps' },
              flow.steps.map((step, i) => h('li', {}, h('span', {}, String(i + 1).padStart(2, '0')), step))
            )
          )
        )
      )
    )
  );
}

function sectionHead(kicker, title, text, link) {
  return h(
    'div',
    { class: 'section-head' },
    h('div', {}, h('span', { class: 'kicker' }, kicker), h('h2', {}, title), text ? h('p', { class: 'section-lead' }, text) : null),
    link ? h('a', { class: 'section-link', href: link.href }, link.label, icon('arrow-right', { size: 16 })) : null
  );
}

function featuredSection() {
  const featured = featuredMaterials();
  const grid = h(
    'div',
    { class: 'featured-grid' },
    materialCard(featured[0], { variant: 'wide' }),
    featured.slice(1).map((m) => materialCard(m))
  );

  return h(
    'section',
    { class: 'section section-featured' },
    h(
      'div',
      { class: 'container' },
      sectionHead(
        'Проверено и обновлено',
        'Свежие материалы',
        'У каждого материала есть автор, дата ревизии и список источников. Устаревшее помечается, а не исчезает молча.',
        { href: '#/catalog', label: 'Все материалы' }
      ),
      grid
    )
  );
}

function topicsSection() {
  return h(
    'section',
    { class: 'section section-topics' },
    h(
      'div',
      { class: 'container' },
      sectionHead(
        'Навигация по знаниям',
        'Что хотите узнать?',
        'Печать, деньги, софт, производство и практика. Только темы, где есть проверенные материалы.',
        { href: '#/catalog', label: 'Весь каталог' }
      ),
      h(
        'div',
        { class: 'topics-grid' },
        topics.map((topic, i) => topicTile(topic, { count: materials.filter((m) => m.topic === topic.id).length, index: i + 1 })),
        h(
          'a',
          { class: 'topic-tile topic-tile-all', href: '#/catalog' },
          h(
            'div',
            { class: 'topic-tile-head' },
            h('span', { class: 'topic-index' }, '→'),
            h('span', { class: 'topic-count' }, `${materials.length} материалов`)
          ),
          h('h3', {}, 'Все материалы'),
          h('p', {}, 'Полный каталог без фильтров: свежие, платные и бесплатные материалы.'),
          h('span', { class: 'topic-open' }, 'Открыть каталог', icon('arrow-up-right', { size: 15 }))
        )
      )
    )
  );
}

function authorsSection() {
  return h(
    'section',
    { class: 'section section-authors-cta' },
    h(
      'div',
      { class: 'container' },
      h(
        'div',
        { class: 'authors-cta' },
        h(
          'div',
          { class: 'authors-cta-copy' },
          h('span', { class: 'kicker' }, 'Авторам'),
          h('h2', {}, 'Публикуйте знания.', h('br'), h('span', { class: 'accent-text' }, 'Получайте оплату.')),
          h(
            'p',
            {},
            'Artiflex — не только библиотека для чтения. Авторы публикуют регламенты, юридические документы и полные руководства, собирают их в комплекты и продают доступ.'
          ),
          h(
            'div',
            { class: 'authors-cta-actions' },
            h('a', { class: 'btn btn-primary', href: '#/authors' }, 'Стать автором', icon('arrow-right', { size: 16 })),
            h('a', { class: 'btn btn-secondary', href: '#/packs' }, 'Как устроены комплекты')
          )
        ),
        h(
          'ol',
          { class: 'authors-steps' },
          [
            ['Опубликуйте материал', 'Текст, файлы, источники и дата ревизии.'],
            ['Пройдите проверку', 'Куратор смотрит факты, применимость и права.'],
            ['Продавайте доступ', 'Отдельный материал или комплект целиком.']
          ].map(([title, text], index) =>
            h(
              'li',
              {},
              h('span', { class: 'authors-step-num' }, String(index + 1).padStart(2, '0')),
              h('div', {}, h('strong', {}, title), h('p', {}, text))
            )
          )
        )
      )
    )
  );
}

function principlesSection() {
  return h(
    'section',
    { class: 'section section-principles' },
    h(
      'div',
      { class: 'container' },
      sectionHead('Как устроена библиотека', 'Три правила', 'Без «полезных советов» без происхождения и материалов, которые устаревают молча.'),
      h(
        'div',
        { class: 'principles-grid' },
        principles.map((p, index) =>
          h(
            'article',
            { class: 'principle-card' },
            h('span', { class: 'principle-num mono-note' }, String(index + 1).padStart(2, '0')),
            h('h3', {}, p.title),
            h('p', {}, p.text)
          )
        )
      )
    )
  );
}
