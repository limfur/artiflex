import { h } from '../utils.js';
import { icon } from '../icons.js';
import { openPalette } from '../ui/overlay.js';
import { materialCard, topicTile } from '../ui/cards.js';
import { showToast } from '../ui/toast.js';
import { topics, tasks, featuredMaterials, workflows, principles, materials, authors, packs, materialById } from '../data.js';
import { navigate } from '../router.js';
import { store } from '../store.js';
import { setMeta } from '../utils.js';

export function renderHome() {
  setMeta(
    'Технические знания для художников',
    'Artiflex — библиотека технических знаний: препресс, акрил, ставки, договоры, софт и практика. Проверенные регламенты, шаблоны и расчёты.',
  );

  const page = h('div', { class: 'page page-home' });
  page.append(heroSection(), tasksSection(), featuredSection(), workflowsSection(), topicsSection(), manifestSection());
  return page;
}

function heroSection() {
  const input = h('input', {
    class: 'hero-search-input',
    type: 'search',
    name: 'q',
    placeholder: 'Например: вылеты под обрез, MOQ, TAC 300%',
    'aria-label': 'Поиск по библиотеке',
    autocomplete: 'off'
  });
  const form = h(
    'form',
    { class: 'hero-search', role: 'search' },
    h('span', { class: 'hero-search-icon' }, icon('search', { size: 20 })),
    input,
    h('button', { class: 'btn btn-primary hero-search-btn', type: 'submit' }, 'Найти')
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

  const stats = h(
    'div',
    { class: 'hero-stats' },
    statItem(String(materials.length), 'материалов'),
    statItem(String(authors.length), 'автора'),
    statItem(String(topics.length), 'разделов'),
    statItem('100%', 'с источниками')
  );

  const copy = h(
    'div',
    { class: 'hero-copy' },
    h(
      'div',
      { class: 'kicker' },
      h('span', { class: 'kicker-dot' }),
      'База технических знаний · KZ / RU'
    ),
    h(
      'h1',
      { class: 'hero-title' },
      'Технические знания, ',
      h('em', {}, 'проверенные'),
      ' тиражом.'
    ),
    h(
      'p',
      { class: 'hero-lead' },
      'Вылеты, цвет, фабрики, ставка, договоры и софт. Короткие регламенты, шаблоны и расчёты от художников, которые уже отпечатали тираж и получили оплату.'
    ),
    form,
    h('div', { class: 'hero-suggestions' }, h('span', { class: 'suggest-label' }, 'Часто ищут:'), chips),
    stats
  );

  const visual = h(
    'div',
    { class: 'hero-visual' },
    specCard(),
    h(
      'div',
      { class: 'hero-float' },
      h('span', { class: 'hero-float-icon' }, icon('shield-check', { size: 18 })),
      h(
        'span',
        {},
        h('strong', {}, 'Проверено 12.11.2026'),
        h('span', {}, 'автор, источники, ревизия')
      )
    )
  );

  return h('section', { class: 'hero' }, h('div', { class: 'container hero-grid' }, copy, visual));
}

function statItem(value, label) {
  return h('div', { class: 'hero-stat' }, h('strong', {}, value), h('span', {}, label));
}

function specCard() {
  const rows = [
    ['Bleed', '2 мм'],
    ['Safe', '4 мм'],
    ['TAC', '≤ 300%'],
    ['Profile', 'ISO Coated v2']
  ];
  const swatches = [
    ['C', '100', '#2FA8D7'],
    ['M', '80', '#D9418A'],
    ['Y', '90', '#F0C020'],
    ['K', '60', '#2B2830']
  ];
  return h(
    'aside',
    { class: 'spec-card', 'aria-label': 'Пример технической спецификации печати' },
    h(
      'div',
      { class: 'spec-top' },
      h('span', {}, 'ARTIFLEX / SPEC 01'),
      h('span', {}, 'REV. 2026.11')
    ),
    h('div', { class: 'spec-title' }, 'PRINT', h('span', {}, 'READY')),
    h('div', { class: 'spec-sub' }, 'FILE PREFLIGHT / PRINT SPEC'),
    h(
      'div',
      { class: 'spec-swatches' },
      swatches.map(([letter, value, color]) =>
        h(
          'div',
          { class: 'spec-swatch' },
          h('span', { class: 'spec-swatch-color', style: { background: color } }),
          h('span', { class: 'spec-swatch-label' }, `${letter} ${value}`)
        )
      )
    ),
    h(
      'div',
      { class: 'spec-table' },
      rows.map(([key, value]) =>
        h('div', { class: 'spec-row' }, h('span', {}, key), h('strong', {}, value))
      )
    ),
    h('div', { class: 'spec-stamp' }, h('span', {}, 'Verified'), h('span', {}, '12.11.26')),
    h(
      'div',
      { class: 'spec-foot' },
      h('span', {}, 'PAPER / 300 G/M²'),
      h('span', {}, '4 + 0')
    )
  );
}

function tasksSection() {
  const grid = h(
    'div',
    { class: 'task-grid' },
    tasks.map((task, i) =>
      h(
        'a',
        {
          class: `task-card task-${task.accent}`,
          href: `#/search?q=${encodeURIComponent(task.query)}`
        },
        h('span', { class: 'task-index mono-note' }, String(i + 1).padStart(2, '0')),
        h('span', { class: 'task-icon' }, icon(task.icon, { size: 21 })),
        h('h3', {}, task.title),
        h('p', {}, task.text),
        h('span', { class: 'task-arrow' }, icon('arrow-up-right', { size: 16 }))
      )
    )
  );

  return h(
    'section',
    { class: 'section section-tasks' },
    h(
      'div',
      { class: 'container' },
      sectionHead('С чего начать', 'Выберите задачу', 'Библиотека собрана вокруг задач, а не вокруг «курсов». Найдите нужное за один шаг.'),
      grid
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
        'Каждый материал имеет автора, дату ревизии и список источников. То, что устарело, помечается, а не тихо исчезает.',
        { href: '#/catalog', label: 'Все материалы' }
      ),
      grid
    )
  );
}

function workflowsSection() {
  return h(
    'section',
    { class: 'section section-workflows' },
    h(
      'div',
      { class: 'container' },
      sectionHead('Маршруты', 'Процессы, а не курсы', 'Соберите последовательность действий — от файла до тиража или от ставки до оплаты.'),
      h(
        'div',
        { class: 'workflow-grid' },
        workflows.map((flow) =>
          h(
            'a',
            { class: 'workflow-card', href: `#/material/${flow.materialId}` },
            h('span', { class: 'workflow-kicker mono-note' }, flow.kicker),
            h('h3', {}, flow.title),
            h('p', {}, flow.description),
            h(
              'ol',
              { class: 'workflow-steps' },
              flow.steps.map((step, i) =>
                h(
                  'li',
                  {},
                  h('span', { class: 'workflow-num' }, String(i + 1).padStart(2, '0')),
                  h('span', {}, step)
                )
              )
            ),
            h('span', { class: 'workflow-link' }, 'Открыть маршрут', icon('arrow-right', { size: 15 }))
          )
        )
      )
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
        'Каталог',
        'Пять разделов',
        'Печать, деньги, софт, рисунок и практика. Только темы, где есть проверенные материалы.',
        { href: '#/catalog', label: 'Весь каталог' }
      ),
      h(
        'div',
        { class: 'topics-grid' },
        topics.map((topic, i) => topicTile(topic, { count: materials.filter((m) => m.topic === topic.id).length, index: i + 1 }))
      )
    )
  );
}

function manifestSection() {
  return h(
    'section',
    { class: 'section section-manifest', id: 'manifest' },
    h(
      'div',
      { class: 'container' },
      h(
        'div',
        { class: 'manifest-panel' },
        h(
          'div',
          { class: 'manifest-copy' },
          h('span', { class: 'kicker kicker-light' }, 'Манифест'),
          h('h2', {}, 'Не курс.', h('br'), 'Не лента.', h('br'), h('em', {}, 'Инструмент.')),
          h('p', {}, 'Artiflex не учит рисовать. Он помогает довести работу до результата: отпечатать, продать, оформить, не выгореть.'),
          h('a', { class: 'btn btn-light', href: '#/catalog' }, 'Открыть библиотеку', icon('arrow-right', { size: 16 }))
        ),
        h(
          'ol',
          { class: 'principles-list', id: 'principles' },
          principles.map((p, i) =>
            h(
              'li',
              {},
              h('span', { class: 'principle-num mono-note' }, String(i + 1).padStart(2, '0')),
              h('div', {}, h('h3', {}, p.title), h('p', {}, p.text))
            )
          )
        )
      )
    )
  );
}
