import { storageGet, storageSet } from './utils.js';

const KEY = 'artiflex:v1';
const THEME_KEY = 'artiflex:theme';

export const PROFILE_ACCENTS = ['#8b5cf6', '#a78bfa', '#7c3aed', '#9333ea', '#6d28d9'];
export const PROFILE_COVERS = ['aurora', 'grid', 'rings'];

const defaultProfile = {
  name: 'Ваш профиль',
  handle: 'you',
  role: 'Художник · демо',
  city: 'Алматы',
  bio: 'Локальный демо-профиль. Настройте имя, роль и оформление — всё останется в этом браузере.',
  accent: '#8b5cf6',
  cover: 'aurora'
};

function cleanText(value, max, fallback) {
  if (typeof value !== 'string') return fallback;
  const text = value.trim().slice(0, max);
  return text || fallback;
}

function normalizeProfile(raw) {
  const profile = { ...defaultProfile };
  if (!raw || typeof raw !== 'object') return profile;
  profile.name = cleanText(raw.name, 40, defaultProfile.name);
  profile.handle = cleanText(raw.handle, 24, defaultProfile.handle)
    .replace(/^@+/, '')
    .replace(/[^\p{L}\p{N}_.-]+/gu, '_');
  profile.role = cleanText(raw.role, 60, defaultProfile.role);
  profile.city = cleanText(raw.city, 40, defaultProfile.city);
  profile.bio = cleanText(raw.bio, 240, defaultProfile.bio);
  profile.accent = PROFILE_ACCENTS.includes(raw.accent) ? raw.accent : defaultProfile.accent;
  profile.cover = PROFILE_COVERS.includes(raw.cover) ? raw.cover : defaultProfile.cover;
  return profile;
}

const defaults = {
  bookmarks: [],
  unlocked: [],
  checklists: {},
  recents: [],
  profile: normalizeProfile(null)
};

function read() {
  const raw = storageGet(KEY, null);
  if (!raw || typeof raw !== 'object') return { ...defaults, profile: { ...defaults.profile } };
  return {
    bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks.filter((x) => typeof x === 'string') : [],
    unlocked: Array.isArray(raw.unlocked) ? raw.unlocked.filter((x) => typeof x === 'string') : [],
    checklists: raw.checklists && typeof raw.checklists === 'object' ? raw.checklists : {},
    recents: Array.isArray(raw.recents) ? raw.recents.filter((x) => typeof x === 'string').slice(0, 6) : [],
    profile: normalizeProfile(raw.profile)
  };
}

let state = read();

function persist() {
  storageSet(KEY, state);
  window.dispatchEvent(new CustomEvent('artiflex:store', { detail: { ...state } }));
}

export const store = {
  get profile() {
    return { ...state.profile };
  },
  updateProfile(patch) {
    state.profile = normalizeProfile({ ...state.profile, ...patch });
    persist();
    window.dispatchEvent(new CustomEvent('artiflex:profile', { detail: { ...state.profile } }));
    return { ...state.profile };
  },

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
  return 'dark';
}

export function applyTheme(theme) {
  const value = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', value);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', value === 'dark' ? '#101014' : '#F7F5FB');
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
