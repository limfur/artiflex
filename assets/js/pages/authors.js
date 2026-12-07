import { h, plural, formatDate, setMeta } from '../utils.js';
import { icon } from '../icons.js';
import { authors, authorById, authorMaterials, packs, packMaterials } from '../data.js';
import { authorCard, materialCard, packCard, verifiedBadge } from '../ui/cards.js';
import { avatarSvg } from '../art.js';

export function renderAuthors() {
  setMeta('Авторы', 'Авторы Artiflex — практики: полиграфисты, мерчеделы, колористы и юристы для креаторов.');
  const page = h('div', { class: 'page page-authors' });
  const container = h('div', { class: 'container' });

  const totalMaterials = authors.reduce((sum, a) => sum + authorMaterials(a.id).length, 0);
  container.appendChild(
    h(
      'header',
      { class: 'page-head authors-head' },
      h('span', { class: 'kicker' }, 'Авторы'),
      h('h1', {}, 'Те, кто делает'),
      h(
        'p',
        { class: 'page-lead' },
        'Каждый автор — практик с проверяемой экспертизой. Мы указываем, что человек делает в профессии, а не сколько у него подписчиков.'
      ),
      h(
        'div',
        { class: 'catalog-stats' },
        h('span', {}, `${authors.length} автора`),
        h('span', { class: 'meta-dot' }),
        h('span', {}, `${totalMaterials} материалов`),
        h('span', { class: 'meta-dot' }),
        h('span', {}, '100% с источниками')
      )
    )
  );

  container.appendChild(h('div', { class: 'authors-grid' }, authors.map((author) => authorCard(author))));

  container.appendChild(
    h(
      'section',
      { class: 'author-join' },
      h(
        'div',
        { class: 'author-join-copy' },
        h('span', { class: 'kicker kicker-light' }, 'Для авторов'),
        h('h2', {}, 'У вас есть процесс, который работает?'),
        h(
          'p',
          {},
          'Мы публикуем не «вдохновение», а проверяемые технические знания: регламенты, расчёты, шаблоны и разборы ошибок. Если вы можете подтвердить практикой — напишите.'
        ),
        h(
          'a',
          { class: 'btn btn-light', href: 'mailto:hello@artiflex.example?subject=Хочу%20стать%20автором%20Artiflex' },
          'Предложить материал',
          icon('arrow-up-right', { size: 16 })
        )
      ),
      h(
        'ul',
        { class: 'author-criteria' },
        [
          ['01', 'Практика', 'Вы делаете это в работе: печатаете, считаете, оформляете, рисуете.'],
          ['02', 'Проверяемость', 'Источники, даты, версии и файлы, а не «я так делаю».'],
          ['03', 'Польза', 'Материал заканчивается действием: чек-лист, шаблон, формула.']
        ].map(([num, title, text]) =>
          h('li', {}, h('span', { class: 'mono-note' }, num), h('div', {}, h('strong', {}, title), h('span', {}, text)))
        )
      )
    )
  );

  page.appendChild(container);
  return page;
}

export function renderAuthor(route) {
  const author = authorById(route.parts[1]);
  if (!author) {
    return h(
      'div',
      { class: 'page page-author' },
      h(
        'div',
        { class: 'container empty-state empty-state-page' },
        h('span', { class: 'empty-icon' }, icon('users', { size: 26 })),
        h('h1', {}, 'Автор не найден'),
        h('p', {}, 'Вернитесь к списку авторов.'),
        h('a', { class: 'btn btn-primary', href: '#/authors' }, 'К авторам')
      )
    );
  }

  setMeta(author.name, `${author.name} — ${author.role}. Материалы Artiflex.`);
  const items = authorMaterials(author.id);
  const authorPacks = packs.filter((p) => p.authorId === author.id);
  const page = h('div', { class: 'page page-author' });
  const container = h('div', { class: 'container' });

  container.appendChild(
    h(
      'nav',
      { class: 'breadcrumbs', 'aria-label': 'Хлебные крошки' },
      h('a', { href: '#/authors' }, 'Авторы'),
      icon('chevron-right', { size: 13 }),
      h('span', {}, author.name)
    )
  );

  const hero = h(
    'header',
    { class: 'author-hero', style: { '--author-accent': author.accent } },
    h('div', { class: 'author-hero-pattern', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'author-hero-main' },
      h('span', { class: 'author-hero-avatar', html: avatarSvg(author) }),
      h(
        'div',
        { class: 'author-hero-copy' },
        h(
          'div',
          { class: 'author-name-row' },
          h('h1', {}, author.name),
          verifiedBadge(author.verified ? '2026-11-12' : null, true)
        ),
        h('span', { class: 'author-handle' }, `@${author.handle}`),
        h('p', { class: 'author-role-line' }, author.role),
        h('p', { class: 'author-bio-line' }, author.bio),
        h(
          'ul',
          { class: 'tag-list' },
          author.expertise.map((tag) => h('li', { class: 'tag' }, tag))
        ),
        h(
          'div',
          { class: 'author-hero-stats' },
          stat(items.length, plural(items.length, ['материал', 'материала', 'материалов'])),
          stat(authorPacks.length, plural(authorPacks.length, ['комплект', 'комплекта', 'комплектов'])),
          stat(author.followers.toLocaleString('ru-RU'), 'читателей'),
          h(
            'span',
            { class: 'author-location' },
            icon('info', { size: 14 }),
            `${author.location} · с ${author.since}`
          )
        )
      ),
      h(
        'div',
        { class: 'author-hero-actions' },
        h(
          'button',
          {
            class: 'btn btn-secondary',
            type: 'button',
            onclick: () => {
              const el = document.getElementById('author-materials');
              if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 88, behavior: 'smooth' });
            }
          },
          'Материалы',
          icon('arrow-down', { size: 15 })
        ),
        h(
          'a',
          {
            class: 'btn btn-ghost',
            href: `mailto:hello@artiflex.example?subject=${encodeURIComponent(`Письмо автору: ${author.name}`)}`
          },
          'Написать',
          icon('arrow-up-right', { size: 15 })
        )
      )
    )
  );

  container.appendChild(hero);

  const materialsSection = h(
    'section',
    { class: 'author-materials', id: 'author-materials' },
    h(
      'div',
      { class: 'section-head section-head-tight' },
      h('div', {}, h('span', { class: 'kicker' }, 'Материалы'), h('h2', {}, `От ${author.name}`)),
      h('a', { class: 'section-link', href: '#/catalog' }, 'В каталог', icon('arrow-right', { size: 16 }))
    ),
    h('div', { class: 'material-grid' }, items.map((m) => materialCard(m)))
  );
  container.appendChild(materialsSection);

  if (authorPacks.length) {
    container.appendChild(
      h(
        'section',
        { class: 'author-packs' },
        h(
          'div',
          { class: 'section-head section-head-tight' },
          h('div', {}, h('span', { class: 'kicker' }, 'Комплекты'), h('h2', {}, 'Собрано в процесс'))
        ),
        h('div', { class: 'packs-grid' }, authorPacks.map((p) => packCard(p)))
      )
    );
  }

  container.appendChild(
    h(
      'section',
      { class: 'author-verify' },
      h('span', { class: 'kicker' }, 'Экспертиза'),
      h('h2', {}, 'Что проверяет автор'),
      h(
        'p',
        {},
        `${author.name} отвечает за материалы по темам: ${author.expertise.join(', ')}. Ревизии фиксируются в каждом материале, а спорные утверждения сопровождаются источниками.`
      ),
      h(
        'div',
        { class: 'author-verify-meta' },
        h('span', {}, icon('shield-check', { size: 15 }), 'Проверен редакцией Artiflex'),
        h('span', { class: 'meta-dot' }),
        h('span', {}, `С нами с ${author.since}`)
      )
    )
  );

  page.appendChild(container);
  return page;
}

function stat(value, label) {
  return h('span', { class: 'author-hero-stat' }, h('strong', {}, String(value)), h('span', {}, label));
}
