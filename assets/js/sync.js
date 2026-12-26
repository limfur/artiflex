import { supabase, getSession } from './supabase.js';
import { store } from './store.js';

const TABLE = 'user_data';

let activeUserId;
let loadingUserData = false;
let applyingRemoteData = false;
let pendingLocalSnapshot = null;
let pendingSaveTimer = 0;
let channel = null;
let lastCloudUpdate = 0;
let loadVersion = 0;
let syncStatus = {
  state: 'signed-out',
  message: 'Войдите, чтобы синхронизировать данные между устройствами.'
};

function setSyncStatus(state, message) {
  syncStatus = { state, message };
  window.dispatchEvent(new CustomEvent('artiflex:sync-status', { detail: syncStatus }));
}

export function getSyncStatus() {
  return { ...syncStatus };
}

async function saveSnapshot(userId, snapshot) {
  const { data, error } = await supabase
    .from(TABLE)
    .upsert({ user_id: userId, data: snapshot }, { onConflict: 'user_id' })
    .select('updated_at')
    .single();
  if (error) throw error;
  lastCloudUpdate = Date.parse(data.updated_at) || Date.now();
}

async function savePublicProfile(userId, profile) {
  if (!profile.showInDirectory) {
    const { error } = await supabase
      .from('author_profiles')
      .delete()
      .eq('user_id', userId);
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from('author_profiles')
    .upsert({
      user_id: userId,
      name: profile.name,
      handle: profile.handle,
      role: profile.role,
      city: profile.city,
      bio: profile.bio,
      is_public: true
    }, { onConflict: 'user_id' });
  if (error) throw error;
}

async function saveCurrentSnapshot() {
  if (!activeUserId) return;
  const userId = activeUserId;
  await saveSnapshot(userId, store.snapshot());
  await savePublicProfile(userId, store.profile);
  if (activeUserId === userId) setSyncStatus('synced', 'Все изменения синхронизированы.');
}

function scheduleSave() {
  if (!activeUserId || applyingRemoteData) return;
  if (loadingUserData) {
    pendingLocalSnapshot = store.snapshot();
    return;
  }
  window.clearTimeout(pendingSaveTimer);
  setSyncStatus('saving', 'Сохраняем изменения в аккаунте…');
  pendingSaveTimer = window.setTimeout(() => {
    saveCurrentSnapshot().catch((error) => {
      setSyncStatus('error', `Не удалось синхронизировать: ${error.message}`);
    });
  }, 700);
}

function mergeConcurrentChanges(remote, local) {
  const merged = { ...remote, ...local };
  merged.bookmarks = Array.from(new Set([...(remote.bookmarks || []), ...(local.bookmarks || [])]));
  merged.unlocked = Array.from(new Set([...(remote.unlocked || []), ...(local.unlocked || [])]));
  merged.recents = Array.from(new Set([...(local.recents || []), ...(remote.recents || [])])).slice(0, 6);

  merged.checklists = { ...(remote.checklists || {}) };
  Object.entries(local.checklists || {}).forEach(([materialId, indexes]) => {
    merged.checklists[materialId] = Array.from(
      new Set([...(merged.checklists[materialId] || []), ...(indexes || [])])
    );
  });

  const packs = new Map((remote.packs || []).map((item) => [item.id, item]));
  (local.packs || []).forEach((item) => packs.set(item.id, item));
  merged.packs = Array.from(packs.values()).slice(0, 40);

  merged.annotations = { ...(remote.annotations || {}) };
  Object.entries(local.annotations || {}).forEach(([materialId, records]) => {
    const items = new Map(
      (merged.annotations[materialId] || []).map((item) => [`${item.id}:${item.block}:${item.start}:${item.end}`, item])
    );
    records.forEach((item) => items.set(`${item.id}:${item.block}:${item.start}:${item.end}`, item));
    merged.annotations[materialId] = Array.from(items.values()).slice(0, 400);
  });

  const drafts = new Map((remote.drafts || []).map((item) => [item.id, item]));
  (local.drafts || []).forEach((item) => {
    const current = drafts.get(item.id);
    if (!current || Number(item.updatedAt) >= Number(current.updatedAt)) drafts.set(item.id, item);
  });
  merged.drafts = Array.from(drafts.values())
    .sort((left, right) => Number(right.updatedAt) - Number(left.updatedAt))
    .slice(0, 30);
  return merged;
}

function subscribeToChanges(userId) {
  channel = supabase
    .channel(`user-data-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLE, filter: `user_id=eq.${userId}` },
      (payload) => {
        if (activeUserId !== userId || loadingUserData || pendingSaveTimer) return;
        const updatedAt = Date.parse(payload.new.updated_at || '');
        if (!updatedAt || updatedAt <= lastCloudUpdate) return;
        applyingRemoteData = true;
        try {
          store.replaceSnapshot(payload.new.data);
          lastCloudUpdate = updatedAt;
          setSyncStatus('synced', 'Данные обновлены с другого устройства.');
        } finally {
          applyingRemoteData = false;
        }
      }
    )
    .subscribe((state) => {
      if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') {
        setSyncStatus('error', 'Не удалось подключиться к синхронизации. Проверьте интернет.');
      }
    });
}

function applyAuthProfile(user) {
  const metadata = user?.user_metadata || {};
  const profile = store.profile;
  const patch = {};
  const name = metadata.full_name || metadata.name;
  const handle = metadata.user_name || metadata.preferred_username;
  if (profile.name === 'Ваш профиль' && typeof name === 'string') patch.name = name;
  if (profile.handle === 'you' && typeof handle === 'string') patch.handle = handle;
  if (Object.keys(patch).length) {
    store.updateProfile(patch);
    return true;
  }
  return false;
}

async function activateAccount(userId, user) {
  if (activeUserId === userId) return;
  const version = ++loadVersion;
  window.clearTimeout(pendingSaveTimer);
  pendingSaveTimer = 0;
  if (channel) {
    await supabase.removeChannel(channel);
    channel = null;
  }

  activeUserId = userId;
  lastCloudUpdate = 0;
  pendingLocalSnapshot = null;
  if (!userId) {
    loadingUserData = false;
    applyingRemoteData = true;
    try {
      store.switchAccount(null);
    } finally {
      applyingRemoteData = false;
    }
    setSyncStatus('signed-out', 'Войдите, чтобы синхронизировать данные между устройствами.');
    return;
  }

  let local;
  applyingRemoteData = true;
  try {
    local = store.switchAccount(userId);
  } finally {
    applyingRemoteData = false;
  }
  loadingUserData = true;
  setSyncStatus('loading', 'Загружаем данные аккаунта…');

  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select('data, updated_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    if (activeUserId !== userId || version !== loadVersion) return;

    if (data) {
      const nextData = pendingLocalSnapshot
        ? mergeConcurrentChanges(data.data, pendingLocalSnapshot)
        : data.data;
      applyingRemoteData = true;
      try {
        store.replaceSnapshot(nextData);
      } finally {
        applyingRemoteData = false;
      }
      lastCloudUpdate = Date.parse(data.updated_at || '') || 0;
      if (pendingLocalSnapshot) await saveSnapshot(userId, store.snapshot());
    } else {
      const initialData = pendingLocalSnapshot
        ? mergeConcurrentChanges(local.hasLocalData ? local.data : local.previous, pendingLocalSnapshot)
        : local.hasLocalData ? local.data : local.previous;
      applyingRemoteData = true;
      try {
        store.replaceSnapshot(initialData);
      } finally {
        applyingRemoteData = false;
      }
      await saveSnapshot(userId, store.snapshot());
    }
    if (activeUserId !== userId || version !== loadVersion) return;
    if (applyAuthProfile(user)) await saveSnapshot(userId, store.snapshot());
    await savePublicProfile(userId, store.profile);
    subscribeToChanges(userId);
    setSyncStatus('synced', 'Синхронизация между устройствами включена.');
  } catch (error) {
    setSyncStatus('error', `Не удалось синхронизировать данные: ${error.message}. Проверьте настройки синхронизации.`);
  } finally {
    if (version === loadVersion) {
      loadingUserData = false;
      pendingLocalSnapshot = null;
    }
  }
}

export function initCloudSync() {
  window.addEventListener('artiflex:store', scheduleSave);
  supabase.auth.onAuthStateChange((_event, session) => {
    window.setTimeout(() => {
      activateAccount(session?.user?.id || null, session?.user || null).catch((error) => {
        setSyncStatus('error', `Не удалось подключить аккаунт: ${error.message}`);
      });
    }, 0);
  });
  getSession()
    .then((session) => activateAccount(session?.user?.id || null, session?.user || null))
    .catch((error) => setSyncStatus('error', `Не удалось проверить аккаунт: ${error.message}`));
}

export async function flushCloudSync() {
  window.clearTimeout(pendingSaveTimer);
  pendingSaveTimer = 0;
  if (activeUserId) await saveCurrentSnapshot();
}
