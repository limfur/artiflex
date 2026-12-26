import { h, plural, setMeta } from '../utils.js';
import { formatMoney } from '../money.js';
import { icon } from '../icons.js';
import { packs, packById, packMaterials, authorById } from '../data.js';
import { packCard } from '../ui/cards.js';
import { avatarSvg } from '../art.js';
import { openPackCheckout } from '../ui/overlay.js';
import { store } from '../store.js';

export function renderPacks() {
  setMeta('Комплекты процесса', 'Комплекты Artiflex: материалы, файлы и шаблоны, собранные в один процесс.');
  const page = h('div', { class: 'page page-packs' });
  const container = h('div', { class: 'container' });

  if (!packs.length) {
    container.append(
      h('header', { class: 'page-head packs-head' }, h('h1', {}, 'Комплекты')),
      h(
        'div',
        { class: 'empty-state empty-state-page' },
        h('span', { class: 'empty-icon' }, icon('package', { size: 26 })),
        h('h2', {}, 'Пока пусто'),
        h('p', {}, 'Здесь появятся подборки после наполнения каталога материалами.')
      )
    );
    page.appendChild(container);
    return page;
  }

  container.appendChild(
    h(
      'header',
      { class: 'page-head packs-head' },
      h('span', { class: 'kicker' }, 'Комплекты процесса'),
      h('h1', {}, 'Не курсы. Комплекты.'),
      h(
        'p',
        { class: 'page-lead' },
        'Комплект — это несколько материалов и файлов, собранных вокруг одного процесса: запустить печать, выйти на фриланс, сделать первый мерч.'
      )
    )
  );

  container.appendChild(
    h('div', { class: 'packs-grid' }, packs.map((pack) => packCard(pack)))
  );

  container.appendChild(
    h(
      'section',
      { class: 'section section-packs-how' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('span', { class: 'kicker' }, 'Как это работает'), h('h2', {}, 'Один процесс — один комплект'))
      ),
      h(
        'div',
        { class: 'how-grid' },
        [
          ['01', 'Выберите комплект', 'Печать, деньги или запуск мерча. Комплект собирает материалы в последовательность.'],
          ['02', 'Откройте доступ', 'Все материалы и файлы комплекта открываются вместе. Единый платёж, без подписки.'],
          ['03', 'Примените сегодня', 'Чек-листы, таблицы и шаблоны рассчитаны на работу, а не на конспект.']
        ].map(([num, title, text]) =>
          h('div', { class: 'how-card' }, h('span', { class: 'how-num mono-note' }, num), h('h3', {}, title), h('p', {}, text))
        )
      )
    )
  );

  page.appendChild(container);
  return page;
}

export function renderPack(route) {
  const pack = packById(route.parts[1]);
  if (!pack) {
    return h(
      'div',
      { class: 'page page-pack' },
      h(
        'div',
        { class: 'container empty-state empty-state-page' },
        h('span', { class: 'empty-icon' }, icon('package', { size: 26 })),
        h('h1', {}, 'Комплект не найден'),
        h('p', {}, 'Откройте список комплектов и выберите подходящий.'),
        h('a', { class: 'btn btn-primary', href: '#/packs' }, 'К комплектам')
      )
    );
  }
  setMeta(pack.title, pack.description);
  const list = packMaterials(pack);
  const author = authorById(pack.authorId);
  const allOpen = list.every((m) => !m.locked || store.isUnlocked(m.id));

  const page = h('div', { class: 'page page-pack' });
  const container = h('div', { class: 'container' });

  container.appendChild(
    h(
      'nav',
      { class: 'breadcrumbs', 'aria-label': 'Хлебные крошки' },
      h('a', { href: '#/packs' }, 'Комплекты'),
      icon('chevron-right', { size: 13 }),
      h('span', {}, pack.title)
    )
  );

  const hero = h(
    'section',
    { class: 'pack-hero' },
    h(
      'div',
      { class: 'pack-hero-copy' },
      h('span', { class: 'kicker' }, 'Комплект процесса'),
      h('h1', {}, pack.title),
      h('p', { class: 'pack-hero-sub' }, pack.subtitle),
      h('p', { class: 'pack-hero-text' }, pack.description),
      h(
        'div',
        { class: 'pack-meta' },
        h('span', { class: 'meta-item' }, icon('layers', { size: 15 }), `${list.length} ${plural(list.length, ['материал', 'материала', 'материалов'])}`),
        h('span', { class: 'meta-dot' }),
        h('span', { class: 'meta-item' }, icon('file-text', { size: 15 }), `${pack.filesCount} файлов`),
        h('span', { class: 'meta-dot' }),
        h('span', { class: 'meta-item' }, pack.level)
      ),
      h(
        'div',
        { class: 'pack-buy' },
        h(
          'div',
          { class: 'pack-buy-price' },
          h('span', { class: 'price-old' }, formatMoney(pack.oldPrice)),
          h('strong', {}, formatMoney(pack.price)),
          h('span', {}, 'единый доступ')
        ),
        allOpen
          ? h(
              'a',
              { class: 'btn btn-secondary btn-lg', href: `#/material/${list[0].id}` },
              icon('circle-check', { size: 17 }),
              'Доступ открыт'
            )
          : h(
              'button',
              {
                class: 'btn btn-primary btn-lg',
                type: 'button',
                onclick: () => openPackCheckout(pack)
              },
              icon('lock', { size: 16 }),
              `Открыть комплект · ${formatMoney(pack.price)}`
            ),
        h('span', { class: 'pack-buy-note' }, 'Демо: оплата не подключена. Доступ откроется локально.')
      )
    )
  );
  container.appendChild(hero);

  const contents = h(
    'section',
    { class: 'pack-contents' },
    h(
      'div',
      { class: 'section-head section-head-tight' },
      h('div', {}, h('span', { class: 'kicker' }, 'Состав'), h('h2', {}, 'Что внутри')),
      h('span', { class: 'mono-note' }, `${list.length} материала · ${pack.filesCount} файлов`)
    ),
    h(
      'ol',
      { class: 'pack-material-list' },
      list.map((material, index) => {
        const open = !material.locked || store.isUnlocked(material.id) || allOpen;
        return h(
          'li',
          { class: 'pack-material' },
          h('span', { class: 'pack-material-num mono-note' }, String(index + 1).padStart(2, '0')),
          h(
            'span',
            { class: 'pack-material-main' },
            h('span', { class: 'm-topic' }, material.subtopic),
            h('h3', {}, h('a', { href: `#/material/${material.id}` }, material.title)),
            h('span', { class: 'pack-material-sum' }, material.summary)
          ),
          h(
            'span',
            { class: `pack-material-status${open ? ' is-open' : ''}` },
            icon(open ? 'check' : 'lock', { size: 13 }),
            open ? 'Включено' : 'Платный'
          )
        );
      })
    )
  );
  container.appendChild(contents);

  const files = [];
  list.forEach((m) => m.files.forEach((f) => files.push({ ...f, material: m })));
  const filesSection = h(
    'section',
    { class: 'pack-files' },
    h('h2', {}, 'Файлы комплекта'),
    h(
      'div',
      { class: 'pack-file-grid' },
      files.map((file) => {
        const can = allOpen || !file.material.locked || file.free || store.isUnlocked(file.material.id);
        return can
          ? h(
              'a',
              { class: 'pack-file', href: file.href, download: '' },
              h('span', { class: 'file-icon' }, icon('download', { size: 16 })),
              h('span', { class: 'file-text' }, h('strong', {}, file.label), h('span', {}, `${file.name} · ${file.size}`)),
              icon('arrow-up-right', { size: 14 })
            )
          : h(
              'button',
              {
                class: 'pack-file is-locked',
                type: 'button',
                onclick: () => openPackCheckout(pack)
              },
              h('span', { class: 'file-icon' }, icon('lock', { size: 16 })),
              h('span', { class: 'file-text' }, h('strong', {}, file.label), h('span', {}, `${file.name} · ${file.size}`)),
              icon('arrow-up-right', { size: 14 })
            );
      })
    )
  );
  container.appendChild(filesSection);

  const aside = h(
    'section',
    { class: 'pack-info' },
    h(
      'div',
      { class: 'pack-info-card' },
      h('span', { class: 'kicker' }, 'Кому подходит'),
      h(
        'ul',
        { class: 'check-simple' },
        [
          'Художнику, который запускает первый мерч',
          'Иллюстратору, который готовит файлы к печати',
          'Тем, кто хочет закрыть процесс, а не читать теорию'
        ].map((t) => h('li', {}, icon('check', { size: 14 }), t))
      )
    ),
    h(
      'div',
      { class: 'pack-info-card' },
      h('span', { class: 'kicker' }, 'Источники'),
      h('p', {}, 'У каждого материала комплекта есть автор и список источников. Файлы обновляются вместе с материалами.')
    ),
    author
      ? h(
          'div',
          { class: 'pack-author' },
          h('span', { class: 'aside-label mono-note' }, 'Куратор комплекта'),
          h(
            'a',
            { class: 'aside-author', href: `#/authors/${author.id}` },
            h('span', { class: 'aside-author-avatar', html: avatarSvg(author) }),
            h('span', {}, h('strong', {}, author.name), h('span', {}, author.role)),
            icon('arrow-up-right', { size: 15 })
          )
        )
      : null
  );
  container.appendChild(aside);

  page.appendChild(container);
  return page;
}
