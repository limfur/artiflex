import { h, setMeta, formatDate, plural } from '../utils.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { topicById } from '../data.js';
import { renderDraftContent, applyDraftTheme, FONT_LABELS } from '../ui/blocks.js';

export function renderDraft(route) {
  const draft = store.draftById(route.parts[1]);
  if (!draft) {
    setMeta('Материал не найден');
    return h(
      'div',
      { class: 'page page-draft' },
      h(
        'div',
        { class: 'container empty-state empty-state-page' },
        h('span', { class: 'empty-icon' }, icon('file-text', { size: 26 })),
        h('h1', {}, 'Материал не найден'),
        h('p', {}, 'Возможно, черновик удалён. Откройте студию и создайте новый материал.'),
        h('a', { class: 'btn btn-primary', href: '#/studio' }, 'В студию')
      )
    );
  }

  setMeta(draft.title, draft.subtitle || 'Материал из студии Artiflex.');
  const topic = topicById(draft.topic);
  const page = h('div', { class: 'page page-draft' });
  const container = h('div', { class: 'container' });

  const hero = applyDraftTheme(h('header', { class: 'draft-head' }), draft);
  const cover = h(
    'div',
    { class: 'draft-head-cover' },
    h('span', { class: 'mono-note' }, `ARTIFLEX / ${(topic ? topic.short : 'материал').toUpperCase()}`),
    h('span', { class: 'mono-note' }, draft.status === 'published' ? 'LOCAL / PUBLISHED' : 'LOCAL / DRAFT')
  );
  cover.style.background = `linear-gradient(120deg, ${draft.accent}, color-mix(in srgb, ${draft.accent} 10%, #101014))`;

  hero.append(
    cover,
    h(
      'div',
      { class: 'draft-head-body' },
      h(
        'div',
        { class: 'draft-head-top' },
        h('span', { class: 'kicker' }, topic ? topic.name : 'Материал'),
        h(
          'span',
          { class: `draft-status-chip${draft.status === 'published' ? ' is-published' : ''}` },
          draft.status === 'published' ? 'Опубликован локально' : 'Черновик'
        )
      ),
      h('h1', {}, draft.title),
      draft.subtitle ? h('p', { class: 'draft-subtitle' }, draft.subtitle) : null,
      h(
        'div',
        { class: 'draft-meta' },
        h('span', { class: 'meta-item' }, icon('type', { size: 14 }), FONT_LABELS[draft.font] || draft.font),
        h('span', { class: 'meta-dot' }),
        h('span', { class: 'meta-item' }, `${draft.blocks.length} ${plural(draft.blocks.length, ['блок', 'блока', 'блоков'])}`),
        h('span', { class: 'meta-dot' }),
        h('span', { class: 'meta-item' }, `Обновлено ${formatDate(new Date(draft.updatedAt).toISOString(), { short: true })}`)
      ),
      h(
        'div',
        { class: 'draft-actions' },
        h('a', { class: 'btn btn-primary', href: `#/studio?id=${draft.id}` }, icon('pencil', { size: 15 }), 'Редактировать'),
        h('a', { class: 'btn btn-ghost', href: '#/studio' }, icon('arrow-left', { size: 15 }), 'Все материалы')
      )
    )
  );

  container.append(
    h(
      'nav',
      { class: 'breadcrumbs', 'aria-label': 'Хлебные крошки' },
      h('a', { href: '#/studio' }, 'Студия'),
      icon('chevron-right', { size: 13 }),
      h('span', {}, draft.title)
    ),
    hero,
    h('article', { class: 'draft-body' }, renderDraftContent(draft)),
    h(
      'p',
      { class: 'draft-note' },
      'Это локальный материал из студии. Он не опубликован в общей библиотеке и виден только в этом браузере.'
    )
  );

  page.appendChild(container);
  return page;
}
