import { h } from '../utils.js';
import { icon } from '../icons.js';
import { logoSvg } from '../art.js';
import { store } from '../store.js';

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');

const navItems = [
  { key: 'home', label: 'Библиотека', href: '#/' },
  { key: 'catalog', label: 'Каталог', href: '#/catalog' },
  { key: 'packs', label: 'Комплекты', href: '#/packs' },
  { key: 'authors', label: 'Авторы', href: '#/authors' }
];

function navLink(item) {
  return h(
    'a',
    { class: 'nav-link', href: item.href, 'data-nav': item.key },
    item.label
  );
}

export function renderHeader() {
  const header = h('header', { class: 'site-header', id: 'site-header' });
  const inner = h('div', { class: 'container header-inner' });

  const brand = h(
    'a',
    { class: 'brand', href: '#/', 'aria-label': 'Artiflex — на главную' },
    h('span', { class: 'brand-mark', html: logoSvg(34) }),
    h(
      'span',
      { class: 'brand-text' },
      h('span', { class: 'brand-name' }, 'Artiflex'),
      h('span', { class: 'brand-sub' }, 'tech library')
    )
  );

  const nav = h('nav', { class: 'main-nav', 'aria-label': 'Основная навигация' }, navItems.map(navLink));

  const searchTrigger = h(
    'button',
    {
      class: 'search-trigger',
      type: 'button',
      'data-open-search': '',
      'aria-label': 'Открыть поиск'
    },
    icon('search', { size: 17 }),
    h('span', { class: 'search-trigger-label' }, 'Поиск по библиотеке'),
    h('kbd', { class: 'kbd' }, isMac ? '⌘ K' : 'Ctrl K')
  );

  const themeBtn = h(
    'button',
    {
      class: 'icon-btn theme-toggle',
      type: 'button',
      'data-theme-toggle': '',
      'aria-pressed': 'false',
      'aria-label': 'Переключить тему',
      title: 'Тема'
    },
    h('span', { class: 'theme-icon theme-icon-sun', html: icon('sun', { size: 18 }).outerHTML }),
    h('span', { class: 'theme-icon theme-icon-moon', html: icon('moon', { size: 18 }).outerHTML })
  );

  const bookmarks = h(
    'a',
    {
      class: 'icon-btn bookmark-link',
      href: '#/bookmarks',
      'aria-label': 'Закладки',
      title: 'Закладки'
    },
    icon('bookmark', { size: 18 }),
    h('span', { class: 'icon-count', 'data-bookmark-count': '' }, '0')
  );

  const menuBtn = h(
    'button',
    {
      class: 'icon-btn menu-btn',
      type: 'button',
      'data-menu-toggle': '',
      'aria-expanded': 'false',
      'aria-controls': 'mobile-menu',
      'aria-label': 'Меню'
    },
    icon('menu', { size: 20 })
  );

  inner.append(brand, nav, h('div', { class: 'header-actions' }, searchTrigger, bookmarks, themeBtn, menuBtn));

  const mobileMenu = h(
    'div',
    { class: 'mobile-menu', id: 'mobile-menu', hidden: '' },
    h(
      'div',
      { class: 'container mobile-menu-inner' },
      h('nav', { class: 'mobile-nav', 'aria-label': 'Мобильная навигация' }, navItems.map(navLink)),
      h(
        'div',
        { class: 'mobile-menu-footer' },
        h('span', { class: 'mono-note' }, 'База технических знаний'),
        themeBtn.cloneNode(true)
      )
    )
  );

  header.append(inner, mobileMenu);
  return header;
}

export function renderFooter() {
  const footer = h('footer', { class: 'site-footer' });
  const inner = h('div', { class: 'container' });

  const top = h(
    'div',
    { class: 'footer-top' },
    h(
      'div',
      { class: 'footer-brand' },
      h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark', html: logoSvg(32) }), h('span', { class: 'brand-text' }, h('span', { class: 'brand-name' }, 'Artiflex'), h('span', { class: 'brand-sub' }, 'tech library'))),
      h('p', { class: 'footer-lead' }, 'Не курс. Не лента. Инструмент для тех, кто делает вещи руками.'),
      h('p', { class: 'footer-note mono-note' }, 'Демо-интерфейс · данные хранятся локально')
    ),
    h(
      'div',
      { class: 'footer-cols' },
      footerCol('Библиотека', [
        ['Все материалы', '#/catalog'],
        ['Печать и крафт', '#/catalog?topic=print'],
        ['Коммерция', '#/catalog?topic=money'],
        ['Софт', '#/catalog?topic=software']
      ]),
      footerCol('Форматы', [
        ['Комплекты процесса', '#/packs'],
        ['Авторы', '#/authors'],
        ['Закладки', '#/bookmarks'],
        ['Поиск', '#/search']
      ]),
      footerCol('О проекте', [
        ['Манифест', '#/'],
        ['Как проверяем', '#/authors'],
        ['Обновления', '#/material/cmyk-bleed'],
        ['Написать нам', 'mailto:hello@artiflex.example']
      ])
    )
  );

  const bottom = h(
    'div',
    { class: 'footer-bottom' },
    h('span', {}, '© 2026 Artiflex'),
    h('span', { class: 'footer-bottom-note' }, 'Сделано художниками, которые печатают тиражи.'),
    h('span', { class: 'mono-note' }, 'KZ / RU')
  );

  inner.append(top, bottom);
  footer.append(inner);
  return footer;
}

function footerCol(title, links) {
  return h(
    'div',
    { class: 'footer-col' },
    h('h4', {}, title),
    h('ul', {}, links.map(([label, href]) => h('li', {}, h('a', { href }, label))))
  );
}

export function renderBottomNav() {
  return h(
    'nav',
    { class: 'bottom-nav', 'aria-label': 'Быстрая навигация' },
    bottomItem('home', 'Библиотека', '#/', 'grid'),
    bottomItem('catalog', 'Каталог', '#/catalog', 'list'),
    h(
      'button',
      { class: 'bottom-item', type: 'button', 'data-open-search': '', 'data-nav': 'search' },
      h('span', { class: 'bottom-icon' }, icon('search', { size: 21 })),
      h('span', { class: 'bottom-label' }, 'Поиск')
    ),
    bottomItem('bookmarks', 'Закладки', '#/bookmarks', 'bookmark')
  );
}

function bottomItem(key, label, href, iconName) {
  return h(
    'a',
    { class: 'bottom-item', href, 'data-nav': key },
    h('span', { class: 'bottom-icon' }, icon(iconName, { size: 21 })),
    h('span', { class: 'bottom-label' }, label)
  );
}

export function updateChrome(route) {
  const active = new Set();
  if (route.path === '/') active.add('home');
  if (route.path.startsWith('/catalog') || route.path.startsWith('/material')) active.add('catalog');
  if (route.path.startsWith('/packs')) active.add('packs');
  if (route.path.startsWith('/authors')) active.add('authors');
  if (route.path.startsWith('/bookmarks')) active.add('bookmarks');
  if (route.path.startsWith('/search')) active.add('search');

  document.querySelectorAll('[data-nav]').forEach((el) => {
    const key = el.getAttribute('data-nav');
    el.classList.toggle('is-active', active.has(key));
    if (el.tagName === 'A') {
      if (active.has(key)) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    }
  });

  const countEls = document.querySelectorAll('[data-bookmark-count]');
  const count = store.bookmarks.length;
  countEls.forEach((el) => {
    el.textContent = String(count);
    el.toggleAttribute('hidden', count === 0);
  });

  const header = document.getElementById('site-header');
  if (header) {
    header.classList.remove('menu-open');
    const btn = header.querySelector('[data-menu-toggle]');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    const menu = header.querySelector('.mobile-menu');
    if (menu) menu.hidden = true;
  }
}
