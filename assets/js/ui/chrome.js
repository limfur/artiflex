import { h } from '../utils.js';
import { icon } from '../icons.js';
import { logoSvg } from '../art.js';
import { store } from '../store.js';

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');

const navItems = [
  { key: 'home', label: 'Библиотека', href: '#/', icon: 'grid' },
  { key: 'catalog', label: 'Каталог', href: '#/catalog', icon: 'list' },
  { key: 'packs', label: 'Комплекты', href: '#/packs', icon: 'package' },
  { key: 'authors', label: 'Авторы', href: '#/authors', icon: 'users' }
];

const personalItems = [
  { key: 'profile', label: 'Профиль', href: '#/profile', icon: 'users' },
  { key: 'bookmarks', label: 'Закладки', href: '#/bookmarks', icon: 'bookmark' },
  { key: 'settings', label: 'Настройки', href: '#/settings', icon: 'settings' }
];

const tourTargets = { search: 'search', catalog: 'catalog', profile: 'profile', bookmarks: 'bookmarks', studio: 'studio', settings: 'settings' };

function profileInitials(name) {
  return String(name || '')
    .replace(/\./g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function refreshProfileChrome() {
  const profile = store.profile;
  document.querySelectorAll('[data-profile-block]').forEach((block) => {
    const avatar = block.querySelector('[data-profile-avatar]');
    const name = block.querySelector('[data-profile-name]');
    const sub = block.querySelector('[data-profile-sub]');
    if (avatar) {
      avatar.textContent = profileInitials(profile.name);
      avatar.style.background = profile.accent;
    }
    if (name) name.textContent = profile.name;
    if (sub) sub.textContent = `@${profile.handle}`;
  });
}

function brandBlock(className = 'brand') {
  return h(
    'a',
    { class: className, href: '#/', 'aria-label': 'Artiflex — на главную' },
    h('span', { class: 'brand-mark', html: logoSvg(34) }),
    h(
      'span',
      { class: 'brand-text' },
      h('span', { class: 'brand-name' }, 'Artiflex'),
      h('span', { class: 'brand-sub' }, 'библиотека знаний')
    )
  );
}

function themeButton() {
  return h(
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
}

function navLink(item) {
  return h('a', { class: 'nav-link', href: item.href, 'data-nav': item.key }, item.label);
}

function sidebarLink(item) {
  const isBookmarks = item.key === 'bookmarks';
  const attrs = { class: 'sidebar-link', href: item.href, 'data-nav': item.key };
  if (tourTargets[item.key]) attrs['data-tour'] = tourTargets[item.key];
  return h(
    'a',
    attrs,
    icon(item.icon, { size: 18 }),
    h('span', { class: 'sidebar-link-label' }, item.label),
    isBookmarks
      ? h('span', { class: 'sidebar-count', 'data-bookmark-count': '', hidden: '' }, '0')
      : null
  );
}

export function renderSidebar() {
  const sidebar = h('aside', { class: 'sidebar', 'aria-label': 'Боковая навигация' });

  const search = h(
    'button',
    {
      class: 'sidebar-search',
      type: 'button',
      'data-open-search': '',
      'data-tour': 'search',
      'aria-label': 'Открыть поиск'
    },
    icon('search', { size: 16 }),
    h('span', {}, 'Поиск'),
    h('kbd', { class: 'kbd' }, isMac ? '⌘ K' : 'Ctrl K')
  );

  const nav = h(
    'nav',
    { class: 'sidebar-nav', 'aria-label': 'Основная навигация' },
    h('span', { class: 'sidebar-label' }, 'Библиотека'),
    navItems.map(sidebarLink),
    h('span', { class: 'sidebar-label sidebar-label-spaced' }, 'Личное'),
    personalItems.map(sidebarLink)
  );

  const publish = h(
    'a',
    { class: 'sidebar-cta', href: '#/studio', 'data-nav': 'studio', 'data-tour': 'studio' },
    icon('pencil', { size: 16 }),
    'Создать материал'
  );

  const foot = h(
    'div',
    { class: 'sidebar-foot' },
    h(
      'div',
      { class: 'sidebar-theme' },
      h('span', { class: 'sidebar-theme-label' }, 'Оформление'),
      themeButton()
    ),
    h('span', { class: 'sidebar-note mono-note' }, 'Локально · синк с аккаунтом')
  );

  const profile = store.profile;

  sidebar.append(
    brandBlock('brand sidebar-brand'),
    h(
      'a',
      { class: 'sidebar-profile', href: '#/profile', 'data-nav': 'profile', 'data-tour': 'profile', 'data-profile-block': '' },
      h(
        'span',
        { class: 'profile-avatar', 'data-profile-avatar': '', style: { background: profile.accent } },
        profileInitials(profile.name)
      ),
      h(
        'span',
        { class: 'profile-text' },
        h('strong', { 'data-profile-name': '' }, profile.name),
        h('span', { 'data-profile-sub': '' }, `@${profile.handle}`)
      )
    ),
    search,
    nav,
    publish,
    foot
  );

  return sidebar;
}

export function renderHeader() {
  const header = h('header', { class: 'site-header', id: 'site-header' });
  const inner = h('div', { class: 'container header-inner' });

  const searchTrigger = h(
    'button',
    {
      class: 'search-trigger',
      type: 'button',
      'data-open-search': '',
      'data-tour': 'search',
      'aria-label': 'Открыть поиск'
    },
    icon('search', { size: 17 }),
    h('span', { class: 'search-trigger-label' }, 'Поиск'),
    h('kbd', { class: 'kbd' }, isMac ? '⌘ K' : 'Ctrl K')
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
      'aria-label': 'Меню',
      'data-tour': 'menu'
    },
    icon('menu', { size: 20 })
  );

  inner.append(
    brandBlock(),
    h('div', { class: 'header-actions' }, searchTrigger, bookmarks, themeButton(), menuBtn)
  );

  const mobileMenu = h(
    'div',
    { class: 'mobile-menu', id: 'mobile-menu', hidden: '' },
    h(
      'div',
      { class: 'container mobile-menu-inner' },
      h(
        'nav',
        { class: 'mobile-nav', 'aria-label': 'Мобильная навигация' },
        [...navItems, ...personalItems].map(navLink)
      ),
      h(
        'div',
        { class: 'mobile-menu-footer' },
        h('a', { class: 'btn btn-primary btn-sm', href: '#/studio' }, 'Создать материал'),
        themeButton()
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
      brandBlock(),
      h('p', { class: 'footer-lead' }, 'Библиотека технических знаний для художников, которые работают с печатью, правом и производством.'),
      h('p', { class: 'footer-note mono-note' }, 'Демо-интерфейс · синк через Supabase')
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
        ['Мой профиль', '#/profile'],
        ['Закладки', '#/bookmarks']
      ]),
      footerCol('Авторам', [
        ['Студия материала', '#/studio'],
        ['Как продавать', '#/packs'],
        ['Обновления', '#/material/cmyk-bleed'],
        ['Написать нам', 'mailto:hello@artiflex.example']
      ])
    )
  );

  const bottom = h(
    'div',
    { class: 'footer-bottom' },
    h('span', {}, '© 2026 Artiflex'),
    h('span', { class: 'footer-bottom-note' }, 'Технические знания, а не уроки рисования.'),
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
  if (route.path.startsWith('/pack/')) active.add('profile');
  if (route.path.startsWith('/authors')) active.add('authors');
  if (route.path.startsWith('/profile')) active.add('profile');
  if (route.path.startsWith('/settings')) active.add('settings');
  if (route.path.startsWith('/studio') || route.path.startsWith('/draft/')) active.add('studio');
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
