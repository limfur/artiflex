import { storageGet, storageSet } from './utils.js';

const KEY = 'artiflex:v1';
const THEME_KEY = 'artiflex:theme';
let storageKey = KEY;

export const PROFILE_ACCENTS = ['#8b5cf6', '#a78bfa', '#7c3aed', '#9333ea', '#6d28d9'];
export const PROFILE_COVERS = ['aurora', 'grid', 'rings'];
export const ANNOT_COLORS = ['#facc15', '#4ade80', '#f472b6', '#60a5fa', '#a78bfa'];
export const DRAFT_FONTS = ['manrope', 'unbounded', 'space', 'mono', 'serif'];
export const DRAFT_ACCENTS = ['#8b5cf6', '#a78bfa', '#22d3ee', '#f472b6', '#fbbf24', '#34d399'];
export const DRAFT_BLOCK_TYPES = [
  'text',
  'heading',
  'quote',
  'callout',
  'image',
  'stats',
  'chart',
  'mindmap',
  'flow',
  'sticker',
  'checklist'
];

const CURRENCY_CODES = ['RUB', 'KZT', 'USD', 'EUR'];
const SETTING_LEVELS = ['База', 'Средний', 'Профи'];
const TOPIC_IDS = ['print', 'money', 'software', 'craft', 'practice'];

const defaultSettings = {
  onboarded: false,
  registered: false,
  tutorialDone: false,
  currency: 'RUB',
  topics: [],
  level: ''
};

function normalizeSettings(raw) {
  const value = raw && typeof raw === 'object' ? raw : {};
  return {
    onboarded: Boolean(value.onboarded),
    registered: Boolean(value.registered),
    tutorialDone: Boolean(value.tutorialDone),
    currency: CURRENCY_CODES.includes(value.currency) ? value.currency : 'RUB',
    topics: Array.isArray(value.topics)
      ? Array.from(new Set(value.topics.filter((topic) => TOPIC_IDS.includes(topic))))
      : [],
    level: SETTING_LEVELS.includes(value.level) ? value.level : ''
  };
}

const defaultProfile = {
  name: 'Ваш профиль',
  handle: 'you',
  role: 'Художник · демо',
  city: 'Алматы',
  bio: 'Профиль Artiflex. Настройте имя, роль и оформление — после входа всё синхронизируется с аккаунтом.',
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

function shortText(value, max) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizePacks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((pack) => pack && typeof pack === 'object' && typeof pack.id === 'string')
    .slice(0, 40)
    .map((pack) => ({
      id: pack.id,
      name: cleanText(pack.name, 40, 'Новый пак'),
      ids: Array.isArray(pack.ids) ? Array.from(new Set(pack.ids.filter((id) => typeof id === 'string'))).slice(0, 60) : [],
      createdAt: Number(pack.createdAt) || Date.now()
    }));
}

function normalizeAnnotations(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const result = {};
  Object.entries(raw).forEach(([materialId, list]) => {
    if (!Array.isArray(list)) return;
    const cleaned = list
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
      .slice(0, 400)
      .map((item) => ({
        id: item.id,
        block: Math.max(0, Math.floor(Number(item.block) || 0)),
        start: Math.max(0, Math.floor(Number(item.start) || 0)),
        end: Math.max(0, Math.floor(Number(item.end) || 0)),
        style: ['marker', 'liner', 'quote'].includes(item.style) ? item.style : 'marker',
        color: ANNOT_COLORS.includes(item.color) ? item.color : ANNOT_COLORS[0],
        size: ['s', 'm', 'l'].includes(item.size) ? item.size : 'm',
        note: shortText(item.note, 800),
        text: shortText(item.text, 400),
        createdAt: Number(item.createdAt) || Date.now()
      }))
      .filter((item) => item.end > item.start);
    if (cleaned.length) result[materialId] = cleaned;
  });
  return result;
}

const blockString = (value, max = 2000) => (typeof value === 'string' ? value.slice(0, max) : '');
const blockLines = (value, max = 12, length = 160) =>
  Array.isArray(value)
    ? value.filter((line) => typeof line === 'string' && line.trim()).slice(0, max).map((line) => line.slice(0, length))
    : [];

function normalizeDraftBlock(block) {
  if (!block || typeof block !== 'object' || !DRAFT_BLOCK_TYPES.includes(block.type)) return null;
  const base = {
    uid: typeof block.uid === 'string' && block.uid ? block.uid : makeId('b'),
    type: block.type
  };
  switch (block.type) {
    case 'text':
      return { ...base, text: blockString(block.text, 5000) };
    case 'heading':
      return { ...base, text: blockString(block.text, 160) };
    case 'quote':
      return { ...base, text: blockString(block.text, 1200), cite: blockString(block.cite, 120) };
    case 'callout':
      return {
        ...base,
        title: blockString(block.title, 120),
        text: blockString(block.text, 1200),
        tone: ['note', 'tip', 'warn'].includes(block.tone) ? block.tone : 'note'
      };
    case 'image':
      return {
        ...base,
        src: blockString(block.src, 1000000),
        alt: blockString(block.alt, 140),
        caption: blockString(block.caption, 160),
        fit: ['wide', 'natural'].includes(block.fit) ? block.fit : 'wide'
      };
    case 'stats':
      return {
        ...base,
        items: Array.isArray(block.items)
          ? block.items
              .filter((item) => item && typeof item === 'object')
              .slice(0, 6)
              .map((item) => ({ value: blockString(item.value, 32), label: blockString(item.label, 80) }))
          : []
      };
    case 'chart':
      return {
        ...base,
        caption: blockString(block.caption, 160),
        items: Array.isArray(block.items)
          ? block.items
              .filter((item) => item && typeof item === 'object')
              .slice(0, 10)
              .map((item) => ({
                label: blockString(item.label, 60),
                value: Math.max(0, Math.min(999999, Number(item.value) || 0))
              }))
          : []
      };
    case 'mindmap':
      return { ...base, center: blockString(block.center, 80), branches: blockLines(block.branches, 8, 60) };
    case 'flow':
      return { ...base, steps: blockLines(block.steps, 8, 90) };
    case 'sticker':
      return {
        ...base,
        text: blockString(block.text, 60),
        tone: ['accent', 'warm', 'cool', 'mono'].includes(block.tone) ? block.tone : 'accent'
      };
    case 'checklist':
      return { ...base, title: blockString(block.title, 120), items: blockLines(block.items, 16, 160) };
    default:
      return null;
  }
}

function normalizePaywall(raw) {
  const value = raw && typeof raw === 'object' ? raw : {};
  return {
    freeBlocks: Math.max(0, Math.min(60, Math.floor(Number(value.freeBlocks) || 0))),
    price: Math.max(0, Math.min(1000000, Math.floor(Number(value.price) || 0)))
  };
}

function normalizeDraft(raw) {
  const blocks = Array.isArray(raw.blocks)
    ? raw.blocks.map(normalizeDraftBlock).filter(Boolean).slice(0, 60)
    : [];
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeId('d'),
    title: cleanText(raw.title, 80, 'Без названия'),
    subtitle: blockString(raw.subtitle, 200),
    topic: blockString(raw.topic, 30) || 'print',
    font: DRAFT_FONTS.includes(raw.font) ? raw.font : 'manrope',
    accent: DRAFT_ACCENTS.includes(raw.accent) ? raw.accent : DRAFT_ACCENTS[0],
    status: raw.status === 'published' ? 'published' : 'draft',
    paywall: normalizePaywall(raw.paywall),
    updatedAt: Number(raw.updatedAt) || Date.now(),
    blocks
  };
}

function normalizeDrafts(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((draft) => draft && typeof draft === 'object').slice(0, 30).map(normalizeDraft);
}

const defaults = {
  bookmarks: [],
  unlocked: [],
  checklists: {},
  recents: [],
  profile: normalizeProfile(null),
  settings: normalizeSettings(null),
  packs: [],
  annotations: {},
  drafts: []
};

function read(key = KEY) {
  return normalizeState(storageGet(key, null));
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      ...defaults,
      profile: { ...defaults.profile },
      settings: { ...defaults.settings, topics: [] },
      packs: [],
      annotations: {},
      drafts: []
    };
  }
  return {
    bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks.filter((x) => typeof x === 'string') : [],
    unlocked: Array.isArray(raw.unlocked) ? raw.unlocked.filter((x) => typeof x === 'string') : [],
    checklists: raw.checklists && typeof raw.checklists === 'object' ? raw.checklists : {},
    recents: Array.isArray(raw.recents) ? raw.recents.filter((x) => typeof x === 'string').slice(0, 6) : [],
    profile: normalizeProfile(raw.profile),
    settings: normalizeSettings(raw.settings),
    packs: normalizePacks(raw.packs),
    annotations: normalizeAnnotations(raw.annotations),
    drafts: normalizeDrafts(raw.drafts)
  };
}

let state = read();

function persist() {
  const ok = storageSet(storageKey, state);
  if (!ok) {
    window.dispatchEvent(new CustomEvent('artiflex:storage-error', { detail: { key: storageKey } }));
  }
  window.dispatchEvent(new CustomEvent('artiflex:store', { detail: { ...state } }));
  return ok;
}

export const store = {
  snapshot() {
    return JSON.parse(JSON.stringify(state));
  },
  switchAccount(userId) {
    const previous = this.snapshot();
    const nextKey = userId ? `${KEY}:user:${userId}` : KEY;
    if (nextKey === storageKey) return { previous, hasLocalData: true, data: previous };
    if (!storageSet(storageKey, state)) {
      window.dispatchEvent(new CustomEvent('artiflex:storage-error', { detail: { key: storageKey } }));
      throw new Error('Не удалось сохранить данные в этом браузере перед сменой аккаунта.');
    }
    const savedData = storageGet(nextKey, null);
    storageKey = nextKey;
    state = read(storageKey);
    persist();
    window.dispatchEvent(new CustomEvent('artiflex:sync-data', { detail: { reason: 'account' } }));
    return { previous, hasLocalData: savedData !== null, data: this.snapshot() };
  },
  replaceSnapshot(data, reason = 'remote') {
    state = normalizeState(data);
    persist();
    window.dispatchEvent(new CustomEvent('artiflex:sync-data', { detail: { reason } }));
    return this.snapshot();
  },
  get profile() {
    return { ...state.profile };
  },
  updateProfile(patch) {
    state.profile = normalizeProfile({ ...state.profile, ...patch });
    persist();
    window.dispatchEvent(new CustomEvent('artiflex:profile', { detail: { ...state.profile } }));
    return { ...state.profile };
  },

  get settings() {
    return { ...state.settings, topics: state.settings.topics.slice() };
  },
  updateSettings(patch) {
    state.settings = normalizeSettings({ ...state.settings, ...patch });
    persist();
    window.dispatchEvent(new CustomEvent('artiflex:settings', { detail: { ...state.settings } }));
    return { ...state.settings, topics: state.settings.topics.slice() };
  },
  resetOnboarding() {
    state.settings = normalizeSettings({
      ...state.settings,
      onboarded: false,
      tutorialDone: false,
      registered: false
    });
    persist();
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
  },

  get packs() {
    return state.packs.map((pack) => ({ ...pack, ids: pack.ids.slice() }));
  },
  packById(id) {
    const pack = state.packs.find((item) => item.id === id);
    return pack ? { ...pack, ids: pack.ids.slice() } : null;
  },
  packHas(packId, materialId) {
    const pack = state.packs.find((item) => item.id === packId);
    return Boolean(pack && pack.ids.includes(materialId));
  },
  createPack(name, ids = []) {
    const pack = {
      id: makeId('pack'),
      name: cleanText(name, 40, 'Новый пак'),
      ids: Array.from(new Set(ids.filter((id) => typeof id === 'string'))),
      createdAt: Date.now()
    };
    state.packs = [pack, ...state.packs].slice(0, 40);
    persist();
    return { ...pack, ids: pack.ids.slice() };
  },
  renamePack(id, name) {
    const pack = state.packs.find((item) => item.id === id);
    if (!pack) return;
    pack.name = cleanText(name, 40, pack.name);
    persist();
  },
  deletePack(id) {
    state.packs = state.packs.filter((pack) => pack.id !== id);
    persist();
  },
  togglePackMaterial(packId, materialId) {
    const pack = state.packs.find((item) => item.id === packId);
    if (!pack) return false;
    if (pack.ids.includes(materialId)) pack.ids = pack.ids.filter((x) => x !== materialId);
    else pack.ids = [materialId, ...pack.ids];
    persist();
    return pack.ids.includes(materialId);
  },

  annotationsFor(materialId) {
    const list = state.annotations[materialId];
    return Array.isArray(list) ? list.map((item) => ({ ...item })) : [];
  },
  annotationGroups(materialId) {
    const groups = new Map();
    this.annotationsFor(materialId).forEach((item) => {
      if (!groups.has(item.id)) groups.set(item.id, []);
      groups.get(item.id).push(item);
    });
    return Array.from(groups.values());
  },
  annotationsCount() {
    let total = 0;
    Object.values(state.annotations).forEach((list) => {
      if (Array.isArray(list)) total += new Set(list.map((item) => item.id)).size;
    });
    return total;
  },
  annotationsCountFor(materialId) {
    const list = state.annotations[materialId];
    return Array.isArray(list) ? new Set(list.map((item) => item.id)).size : 0;
  },
  addAnnotations(materialId, records) {
    const list = Array.isArray(state.annotations[materialId]) ? state.annotations[materialId].slice() : [];
    const cleaned = normalizeAnnotations({ [materialId]: records })[materialId] || [];
    state.annotations = { ...state.annotations, [materialId]: list.concat(cleaned).slice(0, 400) };
    persist();
    return cleaned;
  },
  updateAnnotation(materialId, id, patch) {
    const list = state.annotations[materialId];
    if (!Array.isArray(list)) return;
    state.annotations = {
      ...state.annotations,
      [materialId]: list.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          note: typeof patch.note === 'string' ? patch.note.slice(0, 800) : item.note,
          color: ANNOT_COLORS.includes(patch.color) ? patch.color : item.color
        };
      })
    };
    persist();
  },
  deleteAnnotation(materialId, id) {
    const list = state.annotations[materialId];
    if (!Array.isArray(list)) return;
    const next = list.filter((item) => item.id !== id);
    state.annotations = { ...state.annotations, [materialId]: next };
    persist();
  },
  clearAnnotations(materialId) {
    const next = { ...state.annotations };
    delete next[materialId];
    state.annotations = next;
    persist();
  },

  get drafts() {
    return state.drafts.map((draft) => normalizeDraft({ ...draft, blocks: draft.blocks.map((block) => ({ ...block })) }));
  },
  draftById(id) {
    const draft = state.drafts.find((item) => item.id === id);
    return draft ? normalizeDraft({ ...draft, blocks: draft.blocks.map((block) => ({ ...block })) }) : null;
  },
  createDraft(partial = {}) {
    const draft = normalizeDraft({
      id: makeId('draft'),
      title: 'Новый материал',
      topic: 'print',
      blocks: [
        { type: 'heading', text: 'Заголовок раздела' },
        { type: 'text', text: 'Начните с тезиса: какую задачу решает материал и что читатель унесёт.' },
        { type: 'callout', title: 'Подсказка', text: 'Добавьте графику — диаграмму, статистику, майндмап или стикер.', tone: 'tip' }
      ],
      ...partial,
      updatedAt: Date.now()
    });
    state.drafts = [draft, ...state.drafts].slice(0, 30);
    persist();
    return draft;
  },
  updateDraft(id, patch) {
    const index = state.drafts.findIndex((draft) => draft.id === id);
    if (index < 0) return null;
    const next = normalizeDraft({ ...state.drafts[index], ...patch, id, updatedAt: Date.now() });
    state.drafts = state.drafts.map((draft, i) => (i === index ? next : draft));
    persist();
    return next;
  },
  deleteDraft(id) {
    state.drafts = state.drafts.filter((draft) => draft.id !== id);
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
