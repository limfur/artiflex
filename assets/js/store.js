import { storageGet, storageSet } from './utils.js';

const KEY = 'artiflex:v1';
const THEME_KEY = 'artiflex:theme';

const defaults = {
  bookmarks: [],
  unlocked: [],
  checklists: {},
  recents: []
};

function read() {
  const raw = storageGet(KEY, null);
  if (!raw || typeof raw !== 'object') return { ...defaults };
  return {
    bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks.filter((x) => typeof x === 'string') : [],
    unlocked: Array.isArray(raw.unlocked) ? raw.unlocked.filter((x) => typeof x === 'string') : [],
    checklists: raw.checklists && typeof raw.checklists === 'object' ? raw.checklists : {},
    recents: Array.isArray(raw.recents) ? raw.recents.filter((x) => typeof x === 'string').slice(0, 6) : []
  };
}

let state = read();

function persist() {
  storageSet(KEY, state);
  window.dispatchEvent(new CustomEvent('artiflex:store', { detail: { ...state } }));
}

export const store = {
  get bookmarks() {
    return state.bookmarks.slice();
  },
  isBookmarked(id) {
    return state.bookmarks.includes(id);
  },
  toggleBookmark(id) {
    if (state.bookmarks.includes(id)) state.bookmarks = state.bookmarks.filter((x) => x !== id);
    else state.bookmarks = [id, ...state.bookmarks];
    persist();
    return state.bookmarks.includes(id);
  },

  isUnlocked(id) {
    return state.unlocked.includes(id);
  },
  get unlocked() {
    return state.unlocked.slice();
  },
  unlock(id) {
    if (!state.unlocked.includes(id)) state.unlocked = [id, ...state.unlocked];
    persist();
  },
  unlockMany(ids) {
    ids.forEach((id) => {
      if (!state.unlocked.includes(id)) state.unlocked.push(id);
    });
    persist();
  },

  isChecked(materialId, index) {
    const list = state.checklists[materialId];
    return Array.isArray(list) && list.includes(index);
  },
  toggleCheck(materialId, index) {
    const list = Array.isArray(state.checklists[materialId]) ? state.checklists[materialId].slice() : [];
    const at = list.indexOf(index);
    if (at >= 0) list.splice(at, 1);
    else list.push(index);
    state.checklists = { ...state.checklists, [materialId]: list };
    persist();
    return list.includes(index);
  },
  checklistProgress(materialId, total) {
    const list = state.checklists[materialId];
    const done = Array.isArray(list) ? list.filter((i) => i < total).length : 0;
    return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
  },

  recents() {
    return state.recents.slice();
  },
  addRecent(query) {
    const q = String(query || '').trim();
    if (q.length < 2) return;
    state.recents = [q, ...state.recents.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5);
    persist();
  },
  clearRecents() {
    state.recents = [];
    persist();
  }
};

export function preferredTheme() {
  const saved = storageGet(THEME_KEY, null);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const value = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', value);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', value === 'dark' ? '#141219' : '#F3EFE7');
  const toggles = document.querySelectorAll('[data-theme-toggle]');
  toggles.forEach((btn) => {
    btn.setAttribute('aria-pressed', value === 'dark' ? 'true' : 'false');
    btn.setAttribute('aria-label', value === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    btn.setAttribute('title', value === 'dark' ? 'Светлая тема' : 'Тёмная тема');
  });
}

export function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  storageSet(THEME_KEY, next);
  applyTheme(next);
  window.dispatchEvent(new CustomEvent('artiflex:theme', { detail: { theme: next } }));
  return next;
}
