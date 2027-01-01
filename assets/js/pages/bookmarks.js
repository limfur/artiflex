import { h, plural, setMeta, formatDate } from '../utils.js';
import { icon } from '../icons.js';
import { materialById } from '../data.js';
import { store } from '../store.js';
import { materialCard, emptyState, bookmarkButton } from '../ui/cards.js';
import { showToast } from '../ui/toast.js';

export function renderBookmarks() {
  setMeta('Закладки', 'Сохранённые материалы Artiflex.');
  const saved = store.bookmarks.map(materialById).filter(Boolean);
  const unlocked = store.unlocked.map(materialById).filter(Boolean);

  const page = h('div', { class: 'page page-bookmarks' });
  const container = h('div', { class: 'container' });

  container.appendChild(
    h(
      'header',
      { class: 'page-head bookmarks-head' },
      h('span', { class: 'kicker' }, 'Закладки'),
      h('h1', {}, 'Сохранённое'),
      h(
        'p',
        { class: 'page-lead' },
        'Материалы, к которым вы хотите вернуться. Без аккаунта закладки остаются в браузере; после входа синхронизируются между устройствами.'
      ),
      h(
        'div',
        { class: 'catalog-stats' },
        h('span', {}, `${saved.length} ${plural(saved.length, ['материал', 'материала', 'материалов'])}`),
        h('span', { class: 'meta-dot' }),
        h('span', {}, `${unlocked.length} ${plural(unlocked.length, ['доступ', 'доступа', 'доступов'])}`)
      )
    )
  );

  if (!saved.length) {
    container.appendChild(
      emptyState({
        icon: 'bookmark',
        title: 'Пока ничего не сохранено',
        text: 'Нажимайте на закладку в карточке материала, чтобы вернуться к нему позже. Это работает без аккаунта.',
        action: { href: '#/catalog', label: 'Открыть каталог' }
      })
    );
    container.appendChild(bookmarksInfo());
  } else {
    container.appendChild(
      h(
        'section',
        { class: 'bookmarks-section' },
        h(
          'div',
          { class: 'section-head section-head-tight' },
          h('div', {}, h('span', { class: 'kicker' }, 'Библиотека'), h('h2', {}, 'Ваши материалы')),
          h('a', { class: 'section-link', href: '#/catalog' }, 'Добавить ещё', icon('arrow-right', { size: 16 }))
        ),
        h('div', { class: 'material-grid' }, saved.map((m) => materialCard(m)))
      )
    );
  }

  if (unlocked.length) {
    container.appendChild(
      h(
        'section',
        { class: 'unlocked-section' },
        h(
          'div',
          { class: 'section-head section-head-tight' },
          h('div', {}, h('span', { class: 'kicker' }, 'Доступы'), h('h2', {}, 'Открытые материалы')),
          h('span', { class: 'mono-note' }, 'демо · синк')
        ),
        h(
          'div',
          { class: 'unlocked-list' },
          unlocked.map((m) =>
            h(
              'div',
              { class: 'unlocked-row' },
              h('span', { class: 'unlocked-icon' }, icon('circle-check', { size: 17 })),
              h(
                'span',
                { class: 'unlocked-main' },
                h('a', { href: `#/material/${m.id}` }, m.title),
                h('span', {}, `${m.subtopic} · обновлено ${formatDate(m.updatedAt, { short: true })}`)
              ),
              bookmarkButton(m)
            )
          )
        ),
        h(
          'p',
          { class: 'unlocked-note' },
          'В демо доступ открывается на клиенте (и синхронизируется с аккаунтом), но не является покупкой. В продакшене доступ должен проверяться на сервере.'
        )
      )
    );
  }

  page.appendChild(container);
  return page;
}

function bookmarksInfo() {
  return h(
    'section',
    { class: 'bookmarks-info' },
    h(
      'div',
      { class: 'info-card' },
      h('span', { class: 'aside-label mono-note' }, 'Как это работает'),
      h('h3', {}, 'Без аккаунта'),
      h('p', {}, 'Без аккаунта закладки и прогресс хранятся в браузере. Войдите в аккаунт, чтобы сохранить их в облаке.')
    ),
    h(
      'div',
      { class: 'info-card' },
      h('span', { class: 'aside-label mono-note' }, 'Скоро'),
      h('h3', {}, 'Синхронизация'),
      h('p', {}, 'В будущем — аккаунт и перенос закладок между устройствами. Сейчас это осознанно локальный прототип.')
    ),
    h(
      'div',
      { class: 'info-card' },
      h('span', { class: 'aside-label mono-note' }, 'Совет'),
      h('h3', {}, 'Начните с задачи'),
      h('p', {}, 'Откройте каталог и выберите раздел, который нужен в работе сейчас: печать, деньги или софт.')
    )
  );
}
