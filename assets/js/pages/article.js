import {
  h,
  clear,
  formatDate,
  copyText,
  setMeta,
  plural
} from '../utils.js';
import { formatMoney } from '../money.js';
import { icon } from '../icons.js';
import { avatarSvg } from '../art.js';
import { materialById, topicById, authorById, authorMaterials, packs } from '../data.js';
import { store } from '../store.js';
import { lockBadge, bookmarkButton } from '../ui/cards.js';
import { openPaywall } from '../ui/overlay.js';
import { showToast } from '../ui/toast.js';
import { initAnnotations } from '../annotations.js';

let cleanup = null;

export function cleanupArticle() {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
}

export function renderArticle(route) {
  cleanupArticle();
  const material = materialById(route.parts[1]);
  if (!material) {
    return h(
      'div',
      { class: 'page page-article' },
      h(
        'div',
        { class: 'container empty-state empty-state-page' },
        h('span', { class: 'empty-icon' }, icon('file-text', { size: 26 })),
        h('h1', {}, 'Материал не найден'),
        h('p', {}, 'Возможно, ссылка устарела. Откройте каталог и выберите материал заново.'),
        h('a', { class: 'btn btn-primary', href: '#/catalog' }, 'В каталог')
      )
    );
  }

  const topic = topicById(material.topic);
  const author = authorById(material.authorId);
  const unlocked = !material.locked || store.isUnlocked(material.id);
  setMeta(material.title, material.summary);

  const page = h('div', { class: 'page page-article' });
  const progressBar = h('div', { class: 'reading-progress', 'aria-hidden': 'true' }, h('span', {}));
  page.appendChild(progressBar);

  const container = h('div', { class: 'container' });

  const packControl = createPackControl(material);
  const actions = h(
    'div',
    { class: 'article-actions' },
    packControl.button,
    bookmarkButton(material, { size: 17 }),
    h(
      'button',
      {
        class: 'icon-btn',
        type: 'button',
        'aria-label': 'Скопировать ссылку',
        title: 'Скопировать ссылку',
        onclick: async () => {
          const ok = await copyText(window.location.href);
          showToast(ok ? 'Ссылка скопирована' : 'Не удалось скопировать ссылку', { tone: ok ? 'success' : 'warn' });
        }
      },
      icon('share', { size: 17 })
    )
  );

  const head = h(
    'header',
    { class: 'article-head' },
    h(
      'nav',
      { class: 'breadcrumbs', 'aria-label': 'Хлебные крошки' },
      h('a', { href: '#/catalog' }, 'Каталог'),
      icon('chevron-right', { size: 13 }),
      h('a', { href: `#/catalog?topic=${material.topic}` }, topic ? topic.name : 'Раздел'),
      icon('chevron-right', { size: 13 }),
      h('span', {}, material.subtopic)
    ),
    h(
      'div',
      { class: 'article-title-row' },
      h('div', {}, h('span', { class: 'kicker' }, material.subtopic), h('h1', {}, material.title)),
      actions
    ),
    h('p', { class: 'article-subtitle' }, material.subtitle),
    h(
      'div',
      { class: 'article-meta' },
      h('span', { class: 'meta-item' }, icon('refresh', { size: 14 }), `Обновлено ${formatDate(material.updatedAt)}`),
      h('span', { class: 'meta-sep' }),
      h('span', { class: 'meta-item' }, material.level),
      h('span', { class: 'meta-sep' }),
      h('span', { class: 'meta-item' }, material.region)
    ),
    h(
      'div',
      { class: 'article-author-row' },
      author
        ? h(
            'a',
            { class: 'article-author', href: `#/authors/${author.id}` },
            h('span', { class: 'article-author-avatar', html: avatarSvg(author) }),
            h(
              'span',
              { class: 'article-author-text' },
              h('strong', {}, author.name),
              h('span', {}, author.role)
            ),
            icon('arrow-up-right', { size: 15 })
          )
        : null,
      h(
        'span',
        { class: 'article-version mono-note' },
        material.version
      )
    )
  );
  container.appendChild(head);

  if (material.locked && unlocked) {
    container.appendChild(
      h(
        'div',
        { class: 'unlocked-banner' },
        icon('circle-check', { size: 18 }),
        h('span', {}, 'Демо-доступ открыт на этом устройстве. Все разделы и файлы доступны.')
      )
    );
  }

  const layout = h('div', { class: 'article-layout' });
  const content = h('article', { class: 'article-content', id: 'article-content' });
  content.appendChild(mobileToc(material, unlocked));
  content.appendChild(renderBlocks(material));
  content.appendChild(sourcesSection(material));
  content.appendChild(articleTags(material));

  layout.appendChild(content);
  layout.appendChild(sidebar(material, topic, author, unlocked));
  container.appendChild(layout);

  const related = material.related.map(materialById).filter(Boolean);
  if (related.length) {
    container.appendChild(
      h(
        'section',
        { class: 'related-section' },
        h(
          'div',
          { class: 'section-head section-head-tight' },
          h('div', {}, h('span', { class: 'kicker' }, 'Дальше'), h('h2', {}, 'Связанные материалы')),
          h('a', { class: 'section-link', href: '#/catalog' }, 'В каталог', icon('arrow-right', { size: 16 }))
        ),
        h('div', { class: 'material-grid material-grid-3' }, related.map((m) => relatedCard(m)))
      )
    );
  }

  page.appendChild(container);
  const setup = initArticleBehavior(page, material);
  const annotationCleanup = initAnnotations(page, material);
  cleanup = () => {
    setup();
    annotationCleanup();
    packControl.destroy();
  };
  return page;
}

function relatedCard(material) {
  return h(
    'a',
    { class: 'related-card', href: `#/material/${material.id}` },
    h(
      'span',
      { class: 'related-body' },
      h('span', { class: 'm-topic' }, material.subtopic),
      h('h3', {}, material.title),
      h('span', { class: 'related-meta' }, material.level)
    )
  );
}

function tocItems(material, unlocked) {
  const list = [];
  material.blocks.forEach((block, index) => {
    if (block.type === 'h2' && block.id !== 'sources') {
      list.push({
        id: block.id,
        text: block.text,
        locked: material.locked && !unlocked && index >= 4
      });
    }
  });
  if (material.sources && material.sources.length) {
    list.push({ id: 'sources', text: 'Источники', locked: false });
  }
  return list;
}

function mobileToc(material, unlocked) {
  const items = tocItems(material, unlocked);
  return h(
    'details',
    { class: 'mobile-toc' },
    h('summary', {}, icon('list', { size: 17 }), 'На этой странице', h('span', {}, String(items.length))),
    h(
      'ol',
      {},
      items.map((item) =>
        h(
          'li',
          {},
          item.locked
            ? h(
                'button',
                {
                  class: 'toc-link toc-locked',
                  type: 'button',
                  onclick: () => openPaywall(material)
                },
                item.text,
                icon('lock', { size: 12 })
              )
            : h(
                'button',
                {
                  class: 'toc-link',
                  type: 'button',
                  onclick: () => scrollToHeading(item.id)
                },
                item.text
              )
        )
      )
    )
  );
}

function sidebar(material, topic, author, unlocked) {
  const items = tocItems(material, unlocked);
  const toc = h(
    'div',
    { class: 'aside-card toc-card' },
    h('span', { class: 'aside-label mono-note' }, 'На этой странице'),
    h(
      'ol',
      { class: 'toc-list' },
      items.map((item) =>
        h(
          'li',
          {},
          item.locked
            ? h(
                'button',
                {
                  class: 'toc-link toc-locked',
                  type: 'button',
                  onclick: () => openPaywall(material)
                },
                item.text,
                icon('lock', { size: 12 })
              )
            : h(
                'button',
                {
                  class: 'toc-link',
                  type: 'button',
                  'data-toc': item.id,
                  onclick: () => scrollToHeading(item.id)
                },
                item.text
              )
        )
      )
    )
  );

  const files = (material.files || []).map((file) => {
    const canDownload = !material.locked || unlocked || file.free;
    if (canDownload) {
      return h(
        'a',
        { class: 'file-row', href: file.href, download: '', },
        h('span', { class: 'file-icon' }, icon('download', { size: 16 })),
        h(
          'span',
          { class: 'file-text' },
          h('strong', {}, file.label),
          h('span', {}, `${file.name} · ${file.size}${file.free && material.locked && !unlocked ? ' · бесплатно' : ''}`)
        ),
        icon('arrow-up-right', { size: 14 })
      );
    }
    return h(
      'button',
      { class: 'file-row is-locked', type: 'button', onclick: () => openPaywall(material) },
      h('span', { class: 'file-icon' }, icon('lock', { size: 16 })),
      h(
        'span',
        { class: 'file-text' },
        h('strong', {}, file.label),
        h('span', {}, `${file.name} · ${file.size}`)
      ),
      icon('arrow-up-right', { size: 14 })
    );
  });

  const filesCard = h(
    'div',
    { class: 'aside-card files-card' },
    h('span', { class: 'aside-label mono-note' }, 'Файлы'),
    h('div', { class: 'file-list' }, files),
    material.locked && !unlocked
      ? h('p', { class: 'aside-note' }, 'Файлы открываются вместе с материалом.')
      : null
  );

  const authorCard = author
    ? h(
        'div',
        { class: 'aside-card aside-author-card' },
        h('span', { class: 'aside-label mono-note' }, 'Автор'),
        h(
          'a',
          { class: 'aside-author', href: `#/authors/${author.id}` },
          h('span', { class: 'aside-author-avatar', html: avatarSvg(author) }),
          h(
            'span',
            {},
            h('strong', {}, author.name),
            h('span', {}, author.role)
          )
        ),
        h(
          'p',
          { class: 'aside-author-count' },
          `${authorMaterials(author.id).length} ${plural(authorMaterials(author.id).length, ['материал', 'материала', 'материалов'])} · ${packs.filter((p) => p.authorId === author.id).length} комплект`
        ),
        h('a', { class: 'aside-link', href: `#/authors/${author.id}` }, 'Профиль автора', icon('arrow-right', { size: 14 }))
      )
    : null;

  const verifyCard = h(
    'div',
    { class: 'aside-card verify-card' },
    h('span', { class: 'aside-label mono-note' }, 'Источники'),
    h('div', { class: 'verify-row' }, h('span', {}, 'Версия'), h('strong', {}, material.version.split(',')[0])),
    h('div', { class: 'verify-row' }, h('span', {}, 'Источники'), h('strong', {}, String(material.sources ? material.sources.length : 0))),
    h(
      'p',
      { class: 'aside-note' },
      'У каждого материала есть автор и список источников. Если требования изменились — материал получает новую версию.'
    ),
    h(
      'a',
      {
        class: 'aside-link',
        href: `mailto:hello@artiflex.example?subject=${encodeURIComponent(`Правка материала: ${material.title}`)}`
      },
      'Предложить правку',
      icon('arrow-up-right', { size: 14 })
    )
  );

  const purchase = material.locked && !unlocked
    ? h(
        'div',
        { class: 'aside-card purchase-card' },
        h('span', { class: 'aside-label mono-note' }, 'Доступ'),
        h('span', { class: 'purchase-price' }, formatMoney(material.price)),
        h('span', { class: 'purchase-note' }, 'Единый доступ, без подписки'),
        h(
          'button',
          { class: 'btn btn-primary btn-block', type: 'button', onclick: () => openPaywall(material) },
          icon('lock', { size: 15 }),
          'Открыть материал'
        )
      )
    : null;

  const aside = h(
    'aside',
    { class: 'article-aside' },
    toc,
    purchase,
    filesCard,
    authorCard,
    verifyCard
  );
  return aside;
}

function renderBlocks(material) {
  const unlocked = !material.locked || store.isUnlocked(material.id);
  const previewLimit = 4;
  const limit = unlocked ? material.blocks.length : previewLimit;
  const wrapper = h('div', { class: 'prose' });
  let checklistIndex = 0;

  material.blocks.slice(0, limit).forEach((block, blockIndex) => {
    if (block.type === 'h2' && block.id === 'sources') return;
    const annotate = { 'data-annot-block': String(blockIndex) };
    switch (block.type) {
      case 'lead':
        wrapper.appendChild(h('p', { class: 'prose-lead', ...annotate }, block.text));
        break;
      case 'h2':
        wrapper.appendChild(h('h2', { id: block.id, ...annotate }, block.text));
        break;
      case 'h3':
        wrapper.appendChild(h('h3', { id: block.id, ...annotate }, block.text));
        break;
      case 'p':
        wrapper.appendChild(h('p', annotate, block.text));
        break;
      case 'quote':
        wrapper.appendChild(h('blockquote', annotate, h('p', {}, block.text), block.cite ? h('cite', {}, block.cite) : null));
        break;
      case 'callout':
        wrapper.appendChild(renderCallout(block, annotate));
        break;
      case 'table':
        wrapper.appendChild(renderTable(block));
        break;
      case 'formula':
        wrapper.appendChild(renderFormula(block, annotate));
        break;
      case 'figure':
        wrapper.appendChild(renderFigure(block));
        break;
      case 'checklist': {
        const result = renderChecklist(material, block, checklistIndex);
        checklistIndex += block.items.length;
        wrapper.appendChild(result);
        break;
      }
      case 'code':
        wrapper.appendChild(renderCode(block));
        break;
      default:
        break;
    }
  });

  if (material.locked && !unlocked) {
    wrapper.appendChild(paywallCard(material));
  }

  return wrapper;
}

function renderCallout(block, annotate) {
  const tone = block.tone || 'note';
  const iconName = tone === 'warn' ? 'alert-triangle' : tone === 'tip' ? 'sparkles' : 'info';
  return h(
    'div',
    { class: `callout callout-${tone}` },
    h('span', { class: 'callout-icon' }, icon(iconName, { size: 18 })),
    h('div', {}, block.title ? h('strong', {}, block.title) : null, h('p', annotate || {}, block.text))
  );
}

function renderTable(block) {
  return h(
    'figure',
    { class: 'table-figure' },
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        { class: 'data-table' },
        block.caption ? h('caption', {}, block.caption) : null,
        h('thead', {}, h('tr', {}, block.head.map((cell) => h('th', { scope: 'col' }, cell)))),
        h(
          'tbody',
          {},
          block.rows.map((row) => h('tr', {}, row.map((cell, i) => (i === 0 ? h('th', { scope: 'row' }, cell) : h('td', {}, cell)))))
        )
      )
    )
  );
}

function renderFormula(block, annotate) {
  const codeText = block.expression;
  return h(
    'div',
    { class: 'formula-block' },
    h(
      'div',
      { class: 'formula-head' },
      h('span', { class: 'formula-label' }, block.label || 'Формула'),
      h(
        'button',
        {
          class: 'formula-copy',
          type: 'button',
          onclick: async () => {
            const ok = await copyText(codeText);
            showToast(ok ? 'Формула скопирована' : 'Не удалось скопировать', { tone: ok ? 'success' : 'warn' });
          }
        },
        icon('copy', { size: 14 }),
        'Копировать'
      )
    ),
    h('code', { class: 'formula-expression' }, codeText),
    block.note ? h('p', { class: 'formula-note', ...(annotate || {}) }, block.note) : null
  );
}

function renderCode(block) {
  return h(
    'div',
    { class: 'code-block' },
    h(
      'div',
      { class: 'code-head' },
      h('span', {}, block.label || block.lang || 'code'),
      h(
        'button',
        {
          type: 'button',
          class: 'formula-copy',
          onclick: async () => {
            const ok = await copyText(block.code);
            showToast(ok ? 'Код скопирован' : 'Не удалось скопировать', { tone: ok ? 'success' : 'warn' });
          }
        },
        icon('copy', { size: 14 }),
        'Копировать'
      )
    ),
    h('pre', {}, h('code', {}, block.code))
  );
}

function renderFigure(block) {
  return h(
    'figure',
    { class: 'prose-figure' },
    h('div', { class: 'diagram', html: diagram(block.kind) }),
    block.caption ? h('figcaption', {}, block.caption) : null
  );
}

function diagram(kind) {
  if (kind === 'layers') {
    return `<svg viewBox="0 0 680 340" role="img" aria-label="Схема слоёв акрила">
      <rect width="680" height="340" fill="#F4F0E7"/>
      <g font-family="'JetBrains Mono', monospace" fill="#2A2620">
        <text x="40" y="48" font-size="11" letter-spacing="2">СЛОИ / АКРИЛ</text>
        <text x="640" y="48" font-size="10" text-anchor="end" opacity=".55">2.5 MM</text>
      </g>
      <g transform="translate(70 90)">
        <polygon points="0,80 230,0 460,80 230,160" fill="#DCEAF2" stroke="#2A2620" stroke-opacity=".5"/>
        <text x="230" y="88" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10" opacity=".6">ACRYLIC</text>
      </g>
      <g transform="translate(70 140)">
        <polygon points="0,80 230,0 460,80 230,160" fill="#FFFFFF" stroke="#2A2620" stroke-opacity=".5"/>
        <text x="230" y="88" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10" opacity=".6">WHITE INK / 100%</text>
      </g>
      <g transform="translate(70 190)">
        <polygon points="0,80 230,0 460,80 230,160" fill="#5B4BE0" fill-opacity=".55" stroke="#2A2620" stroke-opacity=".5"/>
        <text x="230" y="88" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10" fill="#17161B">CMYK IMAGE</text>
      </g>
      <g font-family="'JetBrains Mono', monospace" fill="#2A2620" opacity=".6">
        <text x="590" y="140" font-size="10">1 / ОСНОВА</text>
        <text x="590" y="188" font-size="10">2 / БЕЛЫЙ</text>
        <text x="590" y="236" font-size="10">3 / ОТТИСК</text>
      </g>
    </svg>`;
  }
  if (kind === 'wave') {
    return `<svg viewBox="0 0 680 340" role="img" aria-label="Кривая восстановления после арт-блока">
      <rect width="680" height="340" fill="#F4F0E7"/>
      <g stroke="#2A2620" stroke-opacity=".12">
        <path d="M50 90h580M50 160h580M50 230h580"/>
      </g>
      <path d="M50 130c56-46 84 34 132 18s70-76 132-58 64 70 116 58 62-54 108-42 78 44 142 18" fill="none" stroke="#C1543B" stroke-width="2"/>
      <path d="M50 168c58-30 92 8 140-10s72-42 128-24 64 44 112 32 66-34 108-20 74 22 140 8" fill="none" stroke="#2A2620" stroke-width="2.2" opacity=".8"/>
      <path d="M50 230h580" stroke="#1F7A5A" stroke-width="2.4"/>
      <g font-family="'JetBrains Mono', monospace" fill="#2A2620" opacity=".6">
        <text x="50" y="262" font-size="10">0h / СНИЗИТЬ</text>
        <text x="256" y="262" font-size="10">24h / РУКА</text>
        <text x="456" y="262" font-size="10">48h / КОНТУР</text>
        <text x="630" y="262" font-size="10" text-anchor="end">72h / РАБОТА</text>
      </g>
      <circle cx="620" cy="230" r="12" fill="#1F7A5A"/>
      <path d="m614 230 4 4 7-8" fill="none" stroke="#fff" stroke-width="2"/>
      <text x="40" y="50" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="2" fill="#2A2620">ПРОТОКОЛ / 72 ЧАСА</text>
    </svg>`;
  }
  return `<svg viewBox="0 0 680 340" role="img" aria-label="Схема вылетов и безопасного поля">
    <rect width="680" height="340" fill="#F4F0E7"/>
    <g transform="translate(170 46)">
      <rect x="0" y="0" width="340" height="240" fill="#EAE4F8" stroke="#2A2620" stroke-opacity=".4"/>
      <rect x="0" y="0" width="340" height="240" fill="none" stroke="#5B4BE0" stroke-width="2" stroke-dasharray="7 6"/>
      <rect x="18" y="18" width="304" height="204" fill="none" stroke="#2A2620" stroke-opacity=".5"/>
      <rect x="52" y="52" width="236" height="136" fill="none" stroke="#1F7A5A" stroke-dasharray="5 5"/>
      <g font-family="'JetBrains Mono', monospace" fill="#2A2620">
        <text x="170" y="126" text-anchor="middle" font-size="11" letter-spacing="1.6">БЕЗОПАСНОЕ ПОЛЕ</text>
        <text x="170" y="146" text-anchor="middle" font-size="9" opacity=".55">4 ММ ОТ РЕЗА</text>
      </g>
      <g stroke="#5B4BE0" stroke-width="1.2">
        <path d="M18 266v-18M34 266v-18M18 258h16" fill="none"/>
        <text x="42" y="264" font-family="'JetBrains Mono', monospace" font-size="9" fill="#5B4BE0">ВЫЛЕТ 2 ММ</text>
      </g>
      <g stroke="#2A2620" stroke-width="1" opacity=".55">
        <path d="M0 240v18M340 240v18M-8 258h16M332 258h16"/>
      </g>
      <text x="170" y="292" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="9" fill="#2A2620" opacity=".55">ЛИНИЯ РЕЗА / TRIM</text>
    </g>
    <text x="40" y="42" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="2" fill="#2A2620">СХЕМА / BLEED</text>
  </svg>`;
}

function renderChecklist(material, block, startIndex) {
  const card = h('div', { class: 'checklist-card' });
  const itemsWrap = h('div', { class: 'checklist-items' });
  const countEl = h('span', { class: 'check-count' }, '');
  const bar = h('span', { class: 'check-bar-fill' });
  let checked = 0;

  const inputs = block.items.map((item, i) => {
    const globalIndex = startIndex + i;
    const id = `check-${material.id}-${globalIndex}`;
    const isChecked = store.isChecked(material.id, globalIndex);
    if (isChecked) checked += 1;
    const input = h('input', {
      type: 'checkbox',
      id,
      class: 'check-input',
      'data-index': String(globalIndex)
    });
    input.checked = isChecked;
    const text = typeof item === 'string' ? item : item.text;
    const note = typeof item === 'object' ? item.note : '';
    const label = h(
      'label',
      { class: 'check-item', for: id },
      input,
      h('span', { class: 'check-box' }, icon('check', { size: 12 })),
      h('span', { class: 'check-text' }, h('span', {}, text), note ? h('small', {}, note) : null)
    );
    input.addEventListener('change', () => {
      store.toggleCheck(material.id, globalIndex);
      label.classList.toggle('is-checked', input.checked);
      refresh();
    });
    label.classList.toggle('is-checked', isChecked);
    itemsWrap.appendChild(label);
    return input;
  });

  function refresh() {
    const done = inputs.filter((input) => input.checked).length;
    countEl.textContent = `${done} / ${block.items.length}`;
    bar.style.width = `${(done / block.items.length) * 100}%`;
    card.classList.toggle('is-complete', done === block.items.length);
  }

  const reset = h(
    'button',
    {
      class: 'check-reset',
      type: 'button',
      onclick: () => {
        inputs.forEach((input) => {
          if (input.checked) {
            input.checked = false;
            store.toggleCheck(material.id, Number(input.dataset.index));
            input.closest('.check-item').classList.remove('is-checked');
          }
        });
        refresh();
      }
    },
    'Сбросить'
  );

  card.append(
    h(
      'div',
      { class: 'checklist-head' },
      h('div', {}, h('span', { class: 'aside-label mono-note' }, 'Чек-лист'), h('h3', {}, block.title)),
      h('div', { class: 'checklist-progress' }, countEl, reset)
    ),
    h('div', { class: 'check-bar' }, bar),
    itemsWrap
  );
  refresh();
  return card;
}

function paywallCard(material) {
  const remaining = material.blocks
    .slice(4)
    .filter((b) => b.type === 'h2' && b.id !== 'sources')
    .map((b) => b.text);
  return h(
    'div',
    { class: 'paywall' },
    h('span', { class: 'paywall-lock' }, icon('lock', { size: 22 })),
    h('span', { class: 'kicker' }, 'Закрытая часть'),
    h('h2', {}, 'Дальше — проверки, шаблоны и файлы'),
    h(
      'p',
      { class: 'paywall-lead' },
      'Первые разделы открыты, чтобы вы могли оценить подход. Полный материал содержит рабочие таблицы, формулы и файлы, которые можно применить сегодня.'
    ),
    remaining.length
      ? h(
          'ul',
          { class: 'paywall-list' },
          remaining.map((text) => h('li', {}, icon('check', { size: 14 }), h('span', {}, text)))
        )
      : null,
    h(
      'div',
      { class: 'paywall-actions' },
      h(
        'button',
        { class: 'btn btn-primary', type: 'button', onclick: () => openPaywall(material) },
        `Открыть доступ · ${formatMoney(material.price)}`
      ),
      h('span', { class: 'paywall-note' }, 'Единый доступ. Без подписки. Демо: оплата не подключена.')
    )
  );
}

function sourcesSection(material) {
  if (!material.sources || !material.sources.length) return h('div');
  return h(
    'section',
    { class: 'sources-section', id: 'sources' },
    h('h2', {}, 'Источники'),
    h(
      'ol',
      { class: 'source-list' },
      material.sources.map((source) =>
        h(
          'li',
          {},
          h(
            'span',
            { class: 'source-main' },
            source.href
              ? h('a', { href: source.href, target: '_blank', rel: 'noopener noreferrer' }, source.title, icon('external-link', { size: 13 }))
              : h('span', { class: 'source-title' }, source.title),
            h('span', { class: 'source-meta' }, `${source.publisher} · ${source.date}`)
          )
        )
      )
    ),
    material.changelog && material.changelog.length
      ? h(
          'div',
          { class: 'changelog' },
          h('h3', {}, 'Журнал изменений'),
          h(
            'ol',
            {},
            material.changelog.map((entry) =>
              h(
                'li',
                {},
                h('time', { datetime: entry.date }, formatDate(entry.date, { short: true })),
                h('span', {}, entry.note)
              )
            )
          )
        )
      : null
  );
}

function articleTags(material) {
  return h(
    'div',
    { class: 'article-tags' },
    h('span', { class: 'aside-label mono-note' }, 'Темы'),
    h('ul', { class: 'tag-list' }, material.tags.map((tag) => h('li', { class: 'tag' }, h('a', { href: `#/search?q=${encodeURIComponent(tag)}` }, tag))))
  );
}

function scrollToHeading(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 92;
  window.scrollTo({ top, behavior: 'smooth' });
}

function createPackControl(material) {
  const button = h(
    'button',
    {
      class: 'icon-btn',
      type: 'button',
      'aria-label': 'Добавить в пак',
      title: 'Добавить в пак'
    },
    icon('folder-plus', { size: 17 })
  );
  const pop = h('div', { class: 'pack-pop', hidden: '', role: 'dialog', 'aria-label': 'Добавить в пак' });
  document.body.appendChild(pop);
  let open = false;

  const close = () => {
    open = false;
    pop.hidden = true;
    button.classList.remove('is-active');
    button.setAttribute('aria-expanded', 'false');
  };

  const position = () => {
    const rect = button.getBoundingClientRect();
    const width = pop.offsetWidth || 320;
    const height = pop.offsetHeight || 240;
    let left = rect.right - width;
    left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
    let top = rect.bottom + 8;
    if (top + height > window.innerHeight - 12) top = rect.top - height - 8;
    top = Math.max(12, Math.min(top, window.innerHeight - height - 12));
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  };

  function paint() {
    clear(pop);
    const input = h('input', {
      class: 'pack-pop-input',
      type: 'text',
      maxlength: '40',
      placeholder: 'Название нового пака',
      'aria-label': 'Название нового пака'
    });
    const packs = store.packs;
    const list = h('div', { class: 'pack-pop-list' });
    if (!packs.length) {
      list.appendChild(
        h('p', { class: 'pack-pop-empty' }, 'Паков пока нет. Создайте первый — материал сразу попадёт в него.')
      );
    } else {
      packs.forEach((pack) => {
        const has = pack.ids.includes(material.id);
        const checkbox = h('input', { type: 'checkbox', class: 'pack-choice-input' });
        checkbox.checked = has;
        const row = h(
          'label',
          { class: `pack-choice${has ? ' is-checked' : ''}` },
          checkbox,
          h('span', { class: 'pack-choice-box' }, icon('check', { size: 12 })),
          h(
            'span',
            { class: 'pack-choice-text' },
            h('strong', {}, pack.name),
            h('span', {}, `${pack.ids.length} ${plural(pack.ids.length, ['материал', 'материала', 'материалов'])}`)
          )
        );
        checkbox.addEventListener('change', () => {
          const on = store.togglePackMaterial(pack.id, material.id);
          row.classList.toggle('is-checked', on);
          row.querySelector('.pack-choice-text span').textContent = `${store.packById(pack.id).ids.length} ${plural(
            store.packById(pack.id).ids.length,
            ['материал', 'материала', 'материалов']
          )}`;
          showToast(on ? `Добавлено в «${pack.name}»` : `Убрано из «${pack.name}»`, {
            tone: on ? 'success' : 'default'
          });
        });
        list.appendChild(row);
      });
    }

    const form = h(
      'form',
      { class: 'pack-pop-create' },
      input,
      h('button', { class: 'btn btn-secondary btn-sm', type: 'submit' }, icon('plus', { size: 14 }), 'Создать')
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = input.value.trim() || 'Новый пак';
      const pack = store.createPack(name, [material.id]);
      input.value = '';
      showToast(`Пак «${pack.name}» создан`, { tone: 'success' });
      paint();
      position();
    });

    pop.append(
      h(
        'div',
        { class: 'pack-pop-head' },
        h(
          'div',
          {},
          h('span', { class: 'kicker' }, 'Личные паки'),
          h('h3', {}, 'Добавить в пак')
        ),
        h(
          'button',
          { class: 'icon-btn', type: 'button', 'aria-label': 'Закрыть', onclick: close },
          icon('x', { size: 16 })
        )
      ),
      h('p', { class: 'pack-pop-note' }, 'Разложите материалы по пакам — они видны только вам и синхронизируются с аккаунтом.'),
      list,
      form
    );
  }

  const openPop = () => {
    paint();
    pop.hidden = false;
    open = true;
    button.classList.add('is-active');
    button.setAttribute('aria-expanded', 'true');
    position();
  };

  button.addEventListener('click', () => {
    if (open) close();
    else openPop();
  });

  const onPointerDown = (event) => {
    if (!open) return;
    if (pop.contains(event.target) || button.contains(event.target)) return;
    close();
  };
  const onKeyDown = (event) => {
    if (event.key === 'Escape' && open) close();
  };
  const onScroll = () => {
    if (open) close();
  };
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('scroll', onScroll, { passive: true });

  return {
    button,
    destroy() {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
      pop.remove();
    }
  };
}

function initArticleBehavior(page, material) {
  const bar = page.querySelector('.reading-progress span');
  const content = page.querySelector('.article-content');
  const tocLinks = Array.from(page.querySelectorAll('[data-toc]'));
  let raf = 0;

  const update = () => {
    raf = 0;
    if (!content) return;
    const rect = content.getBoundingClientRect();
    const total = content.offsetHeight - window.innerHeight * 0.4;
    const passed = Math.max(0, Math.min(total, -rect.top + 120));
    const ratio = total > 0 ? Math.min(1, passed / total) : 0;
    if (bar) bar.style.transform = `scaleX(${ratio})`;

    const headings = tocLinks
      .map((link) => ({ link, el: document.getElementById(link.getAttribute('data-toc')) }))
      .filter((x) => x.el);
    let current = null;
    for (const item of headings) {
      if (item.el.getBoundingClientRect().top <= 140) current = item;
    }
    tocLinks.forEach((link) => link.classList.toggle('is-active', current && link === current.link));
  };

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (raf) cancelAnimationFrame(raf);
  };
}
