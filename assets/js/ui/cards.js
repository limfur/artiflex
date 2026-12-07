import { h, formatDate, formatPrice, plural, highlightNode } from '../utils.js';
import { icon } from '../icons.js';
import { coverSvg, packCoverSvg, avatarSvg } from '../art.js';
import { authorById, authorMaterials, packs, packMaterials, topicById } from '../data.js';
import { store } from '../store.js';
import { showToast } from './toast.js';

export function verifiedBadge(date, compact = false) {
  return h(
    'span',
    { class: 'verified-badge' },
    icon('shield-check', { size: compact ? 13 : 14 }),
    h('span', {}, compact ? 'Проверено' : `Проверено · ${formatDate(date, { short: true })}`)
  );
}

export function lockBadge() {
  return h('span', { class: 'lock-badge' }, icon('lock', { size: 12 }), 'Платный');
}

export function levelBadge(level) {
  return h('span', { class: 'level-badge' }, level);
}

export function bookmarkButton(material, opts = {}) {
  const active = store.isBookmarked(material.id);
  const button = h(
    'button',
    {
      class: `bookmark-toggle${active ? ' is-active' : ''}`,
      type: 'button',
      'aria-pressed': String(active),
      'aria-label': active ? 'Убрать из закладок' : 'Добавить в закладки',
      title: active ? 'Убрать из закладок' : 'В закладки'
    },
    icon('bookmark', { size: opts.size || 16 })
  );
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const on = store.toggleBookmark(material.id);
    button.classList.toggle('is-active', on);
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? 'Убрать из закладок' : 'Добавить в закладки');
    refreshBookmarkCounts();
    window.dispatchEvent(new CustomEvent('artiflex:bookmark', { detail: { id: material.id, on } }));
    showToast(on ? 'Материал в закладках' : 'Материал убран из закладок', {
      tone: on ? 'success' : 'default'
    });
  });
  return button;
}

export function refreshBookmarkCounts() {
  const count = store.bookmarks.length;
  document.querySelectorAll('[data-bookmark-count]').forEach((el) => {
    el.textContent = String(count);
    el.toggleAttribute('hidden', count === 0);
  });
}

export function materialCard(material, opts = {}) {
  const wide = opts.variant === 'wide';
  const topic = topicById(material.topic);
  const author = authorById(material.authorId);
  const unlocked = !material.locked || store.isUnlocked(material.id);
  const priceLabel = material.locked
    ? unlocked
      ? 'Доступ открыт'
      : formatPrice(material.price, material.currency)
    : 'Бесплатно';

  const card = h('article', { class: `m-card${wide ? ' m-card-wide' : ''}`, 'data-material-id': material.id });

  const cover = h(
    'a',
    {
      class: 'm-cover',
      href: `#/material/${material.id}`,
      tabindex: '-1',
      'aria-hidden': 'true'
    },
    h('span', { class: 'm-cover-art', html: coverSvg(material) }),
    material.locked && !unlocked ? h('span', { class: 'm-cover-lock' }, icon('lock', { size: 14 })) : null
  );
  cover.appendChild(bookmarkButton(material));

  const eyebrow = h(
    'div',
    { class: 'm-eyebrow' },
    h('span', { class: 'm-topic' }, `${topic ? topic.short : 'Материал'} / ${material.subtopic}`),
    verifiedBadge(material.verifiedAt, true)
  );

  const title = h(
    'h3',
    { class: 'm-title' },
    h('a', { href: `#/material/${material.id}` }, material.title)
  );

  const summary = wide ? h('p', { class: 'm-summary' }, material.summary) : null;

  const meta = h(
    'div',
    { class: 'm-meta' },
    author
      ? h(
          'a',
          { class: 'author-mini', href: `#/authors/${author.id}` },
          h('span', { class: 'author-avatar', html: avatarSvg(author) }),
          h('span', {}, author.name)
        )
      : null,
    h('span', { class: 'meta-dot' }),
    h('span', { class: 'meta-item' }, icon('clock', { size: 14 }), `${material.readingTime} мин`),
    h('span', { class: 'meta-dot' }),
    h('span', { class: 'meta-item' }, material.level)
  );

  const foot = h(
    'div',
    { class: 'm-foot' },
    h('span', { class: `m-price${!material.locked ? ' is-free' : ''}${unlocked && material.locked ? ' is-open' : ''}` }, priceLabel),
    material.files && material.files.length
      ? h(
          'span',
          { class: 'm-format' },
          icon('file-text', { size: 13 }),
          material.files[0].label
        )
      : null
  );

  const body = h(
    'div',
    { class: 'm-body' },
    eyebrow,
    title,
    summary,
    opts.showTags
      ? h(
          'ul',
          { class: 'tag-list' },
          material.tags.slice(0, 4).map((tag) => h('li', { class: 'tag' }, tag))
        )
      : null,
    meta,
    foot
  );

  card.append(cover, body);
  return card;
}

export function searchResult(material, query) {
  const topic = topicById(material.topic);
  return h(
    'article',
    { class: 'search-result' },
    h(
      'div',
      { class: 'search-result-main' },
      h(
        'div',
        { class: 'm-eyebrow' },
        h('span', { class: 'm-topic' }, `${topic ? topic.short : ''} / ${material.subtopic}`),
        verifiedBadge(material.verifiedAt, true)
      ),
      h(
        'h3',
        { class: 'search-result-title' },
        h('a', { href: `#/material/${material.id}` }, highlightNode(material.title, query))
      ),
      h('p', { class: 'search-result-summary' }, highlightNode(material.summary, query)),
      h(
        'div',
        { class: 'm-meta' },
        h('span', { class: 'meta-item' }, icon('clock', { size: 14 }), `${material.readingTime} мин`),
        h('span', { class: 'meta-dot' }),
        h('span', { class: 'meta-item' }, material.level),
        h('span', { class: 'meta-dot' }),
        h('span', { class: 'meta-item' }, topic ? topic.name : '')
      )
    ),
    h(
      'div',
      { class: 'search-result-side' },
      h(
        'span',
        { class: 'm-price' },
        material.locked && !store.isUnlocked(material.id) ? formatPrice(material.price, material.currency) : material.locked ? 'Открыто' : 'Бесплатно'
      ),
      bookmarkButton(material)
    )
  );
}

export function authorCard(author) {
  const count = authorMaterials(author.id).length;
  const authorPacks = packs.filter((p) => p.authorId === author.id).length;
  return h(
    'a',
    { class: 'author-card', href: `#/authors/${author.id}` },
    h(
      'div',
      { class: 'author-card-top' },
      h('span', { class: 'author-card-avatar', html: avatarSvg(author) }),
      h(
        'div',
        { class: 'author-card-id' },
        h('h3', {}, author.name),
        h('span', { class: 'author-handle' }, `@${author.handle}`),
        h('span', { class: 'author-role' }, author.role)
      )
    ),
    h('p', { class: 'author-bio' }, author.bio),
    h(
      'ul',
      { class: 'tag-list tag-list-tight' },
      author.expertise.map((tag) => h('li', { class: 'tag' }, tag))
    ),
    h(
      'div',
      { class: 'author-card-foot' },
      h('span', { class: 'author-stat' }, `${count} ${plural(count, ['материал', 'материала', 'материалов'])}`),
      h('span', { class: 'meta-dot' }),
      h('span', { class: 'author-stat' }, `${author.followers.toLocaleString('ru-RU')} читателей`),
      authorPacks
        ? h('span', { class: 'author-pack-count' }, `${authorPacks} ${plural(authorPacks, ['комплект', 'комплекта', 'комплектов'])}`)
        : null,
      h('span', { class: 'author-open' }, icon('arrow-up-right', { size: 15 }))
    )
  );
}

export function packCard(pack) {
  const list = packMaterials(pack);
  return h(
    'a',
    { class: 'pack-card', href: `#/packs/${pack.id}` },
    h('div', { class: 'pack-cover', html: packCoverSvg(pack) }),
    h(
      'div',
      { class: 'pack-body' },
      h('span', { class: 'pack-kicker' }, `${list.length} материала · ${pack.filesCount} файлов`),
      h('h3', { class: 'pack-title' }, pack.title),
      h('p', { class: 'pack-subtitle' }, pack.subtitle),
      h(
        'ul',
        { class: 'pack-list' },
        list.map((m) =>
          h(
            'li',
            {},
            icon('check', { size: 14 }),
            h('span', {}, m.title)
          )
        )
      ),
      h(
        'div',
        { class: 'pack-foot' },
        h(
          'div',
          { class: 'pack-price' },
          h('span', { class: 'price-old' }, formatPrice(pack.oldPrice, '₸')),
          h('strong', {}, formatPrice(pack.price, '₸'))
        ),
        h('span', { class: 'btn btn-primary btn-sm' }, 'Смотреть', icon('arrow-right', { size: 15 }))
      )
    )
  );
}

export function topicTile(topic, opts = {}) {
  const count = opts.count || 0;
  return h(
    'a',
    { class: 'topic-tile', href: `#/catalog?topic=${topic.id}` },
    h(
      'div',
      { class: 'topic-tile-head' },
      h('span', { class: 'topic-index' }, `${String(opts.index || 1).padStart(2, '0')}`),
      h('span', { class: 'topic-count' }, `${count} ${plural(count, ['материал', 'материала', 'материалов'])}`)
    ),
    h('h3', {}, topic.name),
    h('p', {}, topic.description),
    h(
      'ul',
      { class: 'topic-subtopics' },
      topic.subtopics.slice(0, 3).map((s) => h('li', {}, s))
    ),
    h('span', { class: 'topic-open' }, 'Открыть раздел', icon('arrow-up-right', { size: 15 }))
  );
}

export function emptyState(opts) {
  return h(
    'div',
    { class: 'empty-state' },
    h('span', { class: 'empty-icon' }, icon(opts.icon || 'search', { size: 26 })),
    h('h3', {}, opts.title),
    h('p', {}, opts.text),
    opts.action
      ? h('a', { class: opts.actionClass || 'btn btn-primary', href: opts.action.href }, opts.action.label)
      : null
  );
}
