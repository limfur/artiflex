import { h, clear, isTypingTarget } from './utils.js';
import { applyTheme, preferredTheme, toggleTheme } from './store.js';
import { startRouter } from './router.js';
import { renderSidebar, renderHeader, renderFooter, renderBottomNav, updateChrome, refreshProfileChrome } from './ui/chrome.js';
import { openPalette, closeOverlay } from './ui/overlay.js';
import { refreshBookmarkCounts } from './ui/cards.js';
import { renderHome } from './pages/home.js';
import { renderCatalog } from './pages/catalog.js';
import { renderArticle, cleanupArticle } from './pages/article.js';
import { renderPacks, renderPack } from './pages/packs.js';
import { renderMyPack } from './pages/myPack.js';
import { renderAuthors, renderAuthor } from './pages/authors.js';
import { renderProfile } from './pages/profile.js';
import { renderSettings } from './pages/settings.js';
import { renderStudio } from './pages/studio.js';
import { renderDraft } from './pages/draft.js';
import { renderSearch } from './pages/search.js';
import { renderBookmarks } from './pages/bookmarks.js';
import { renderNotFound } from './pages/notFound.js';
import { initOnboarding } from './ui/onboarding.js';
import { initCloudSync } from './sync.js';
import { showToast } from './ui/toast.js';

applyTheme(preferredTheme());
initCloudSync();

const app = document.getElementById('app');
const sidebar = renderSidebar();
const header = renderHeader();
const main = h('main', { id: 'main', class: 'site-main', tabindex: '-1' });
const footer = renderFooter();
const bottomNav = renderBottomNav();
const content = h('div', { class: 'app-content' }, header, main, footer);
const shell = h('div', { class: 'app-shell' }, sidebar, content);
app.append(shell, bottomNav);
applyTheme(preferredTheme());

let currentRoute = null;
let pendingSyncRerender = false;
let lastStorageToastAt = 0;

function resolvePage(route) {
  if (route.path === '/') return renderHome();
  if (route.path === '/catalog') return renderCatalog(route);
  if (route.parts[0] === 'material') return renderArticle(route);
  if (route.path === '/packs') return renderPacks();
  if (route.parts[0] === 'packs') return renderPack(route);
  if (route.parts[0] === 'pack') return renderMyPack(route);
  if (route.path === '/authors') return renderAuthors();
  if (route.parts[0] === 'authors') return renderAuthor(route);
  if (route.path === '/profile') return renderProfile(route);
  if (route.path === '/settings') return renderSettings();
  if (route.path === '/studio') return renderStudio(route);
  if (route.parts[0] === 'draft') return renderDraft(route);
  if (route.path === '/search') return renderSearch(route);
  if (route.path === '/bookmarks') return renderBookmarks();
  return renderNotFound();
}

function renderRoute(route, opts = {}) {
  cleanupArticle();
  currentRoute = route;
  pendingSyncRerender = false;
  clear(main);
  let page;
  try {
    page = resolvePage(route);
  } catch (error) {
    console.error(error);
    page = renderNotFound();
  }
  page.classList.add('page-enter');
  main.appendChild(page);
  updateChrome(route);
  refreshBookmarkCounts();
  updateTitleFromPage();
  if (!opts.skipFocus) {
    requestAnimationFrame(() => {
      try {
        main.focus({ preventScroll: true });
      } catch {
        main.focus();
      }
    });
  }
  setTimeout(() => page.classList.remove('page-enter'), 420);
}

function updateTitleFromPage() {
  if (!document.title || document.title === 'Artiflex') {
    document.title = 'Artiflex — технические знания для художников';
  }
}

function rerenderCurrent(opts = {}) {
  if (currentRoute) renderRoute(currentRoute, { skipFocus: true, ...opts });
}

startRouter((route) => {
  renderRoute(route);
});

initOnboarding();

document.addEventListener('click', (event) => {
  const searchTrigger = event.target.closest('[data-open-search]');
  if (searchTrigger) {
    event.preventDefault();
    openPalette();
    return;
  }
  const themeTrigger = event.target.closest('[data-theme-toggle]');
  if (themeTrigger) {
    event.preventDefault();
    toggleTheme();
    return;
  }
  const menuTrigger = event.target.closest('[data-menu-toggle]');
  if (menuTrigger) {
    event.preventDefault();
    toggleMobileMenu();
    return;
  }
  const navLink = event.target.closest('.mobile-menu a[href]');
  if (navLink) {
    closeMobileMenu();
  }
});

function toggleMobileMenu() {
  const headerEl = document.getElementById('site-header');
  const menu = headerEl.querySelector('.mobile-menu');
  const btn = headerEl.querySelector('[data-menu-toggle]');
  const next = !headerEl.classList.contains('menu-open');
  headerEl.classList.toggle('menu-open', next);
  menu.hidden = !next;
  btn.setAttribute('aria-expanded', String(next));
}

function closeMobileMenu() {
  const headerEl = document.getElementById('site-header');
  if (!headerEl) return;
  headerEl.classList.remove('menu-open');
  const menu = headerEl.querySelector('.mobile-menu');
  const btn = headerEl.querySelector('[data-menu-toggle]');
  if (menu) menu.hidden = true;
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function isProtectedEditState() {
  if (isTypingTarget(document.activeElement)) return true;
  if (currentRoute && currentRoute.path === '/studio' && currentRoute.query && currentRoute.query.id) return true;
  const profileEditor = document.getElementById('profile-editor');
  if (profileEditor && !profileEditor.hidden) return true;
  return false;
}

document.addEventListener('keydown', (event) => {
  const overlayOpen = document.querySelector('.overlay:not([hidden])');
  const guided = document.querySelector('.onboard-root, .tour-root');
  if (!guided && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (overlayOpen) closeOverlay();
    else openPalette();
    return;
  }
  if (!guided && event.key === '/' && !isTypingTarget(event.target) && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    openPalette();
    return;
  }
  if (event.key === 'Escape') {
    closeMobileMenu();
    if (overlayOpen) closeOverlay();
  }
});

document.addEventListener('focusout', () => {
  if (!pendingSyncRerender) return;
  setTimeout(() => {
    if (pendingSyncRerender && !isProtectedEditState()) {
      pendingSyncRerender = false;
      rerenderCurrent();
    }
  }, 0);
});

window.addEventListener('artiflex:store', () => {
  refreshBookmarkCounts();
});

window.addEventListener('artiflex:profile', () => {
  refreshProfileChrome();
});

window.addEventListener('artiflex:bookmark', () => {
  if (currentRoute && currentRoute.path === '/bookmarks') {
    rerenderCurrent();
  }
});

window.addEventListener('artiflex:unlock', () => {
  rerenderCurrent();
});

window.addEventListener('artiflex:sync-data', (event) => {
  refreshProfileChrome();
  refreshBookmarkCounts();
  const reason = event.detail && event.detail.reason;
  if (reason === 'remote' && isProtectedEditState()) {
    pendingSyncRerender = true;
    showToast('Данные обновлены с другого устройства — экран обновится после правки', { tone: 'default' });
    return;
  }
  rerenderCurrent();
});

window.addEventListener('artiflex:sync-status', (event) => {
  const status = document.querySelector('[data-sync-status]');
  if (status) {
    status.textContent = event.detail.message;
    status.dataset.state = event.detail.state;
  }
  const retry = document.querySelector('[data-sync-retry]');
  if (retry) {
    retry.hidden = event.detail.state !== 'error';
  }
});

window.addEventListener('artiflex:storage-error', () => {
  const now = Date.now();
  if (now - lastStorageToastAt < 8000) return;
  lastStorageToastAt = now;
  showToast('В браузере не хватает места для сохранения — уменьшите размер картинок в студии', { tone: 'warn' });
});

window.addEventListener('artiflex:auth-event', (event) => {
  if (event.detail && event.detail.event === 'PASSWORD_RECOVERY') {
    window.location.hash = '#/profile?mode=reset';
  }
});
