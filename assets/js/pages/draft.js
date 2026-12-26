import { h, setMeta, formatDate, plural } from '../utils.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { topicById } from '../data.js';
import { formatMoneyFrom } from '../money.js';
import { showToast } from '../ui/toast.js';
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
  const paywall = draft.paywall;
  const paid = paywall.freeBlocks > 0 && paywall.price > 0 && paywall.freeBlocks < draft.blocks.length;
  const locked = paid && !store.isUnlocked(`draft:${draft.id}`);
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
        h('span', { class: 'meta-item' }, `Обновлено ${formatDate(new Date(draft.updatedAt).toISOString(), { short: true })}`),
        paid
          ? h(
              'span',
              { class: `meta-item draft-access${locked ? ' is-locked' : ' is-open'}` },
              icon(locked ? 'lock' : 'circle-check', { size: 14 }),
              locked ? 'Часть закрыта' : 'Доступ открыт'
            )
          : null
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
    h(
      'article',
      { class: 'draft-body' },
      renderDraftContent(draft, locked ? { limit: paywall.freeBlocks } : {}),
      locked ? draftPaywall(draft) : null
    ),
    h(
      'p',
      { class: 'draft-note' },
      'Это личный черновик из студии. Без входа он хранится в этом браузере; после входа синхронизируется с аккаунтом и не публикуется в общей библиотеке.'
    )
  );

  page.appendChild(container);
  return page;
}

function draftPaywall(draft) {
  const free = draft.paywall.freeBlocks;
  const hidden = draft.blocks.length - free;
  return h(
    'div',
    { class: 'draft-paywall' },
    h(
      'div',
      { class: 'draft-paywall-card' },
      h('span', { class: 'draft-paywall-icon' }, icon('lock', { size: 22 })),
      h('span', { class: 'kicker' }, 'Платная часть'),
      h('h2', {}, 'Дальше — по доступу'),
      h(
        'p',
        {},
        `Бесплатно открыто ${free} ${plural(free, ['блок', 'блока', 'блоков'])}. Ещё ${hidden} ${plural(hidden, ['блок', 'блока', 'блоков'])} откроются после покупки.`
      ),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: () => {
            store.unlock(`draft:${draft.id}`);
            showToast('Доступ открыт на этом устройстве', { tone: 'success' });
            window.dispatchEvent(new CustomEvent('artiflex:unlock', { detail: { ids: [`draft:${draft.id}`] } }));
          }
        },
        icon('lock', { size: 16 }),
        `Открыть за ${formatMoneyFrom(draft.paywall.price, 'RUB')}`
      ),
      h('p', { class: 'draft-paywall-note' }, 'Демо: оплата не подключена, доступ сохранится локально.')
    )
  );
}
