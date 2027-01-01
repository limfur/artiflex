import { supabase, getSession } from './supabase.js';
import { store } from './store.js';

const TABLE = 'user_data';

let activeUserId;
let loadingUserData = false;
let cloudLoaded = false;
let applyingRemoteData = false;
let pendingLocalSnapshot = null;
let hasOfflineEdits = false;
let pendingSaveTimer = 0;
let savingInFlight = false;
let saveQueued = false;
let activeSavePromise = null;
let lastSyncedJson = '';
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

async function saveCurrentSnapshot() {
  if (!activeUserId || !cloudLoaded) return;
  if (savingInFlight) {
    saveQueued = true;
    if (activeSavePromise) await activeSavePromise;
    return;
  }
  const userId = activeUserId;
  const snapshot = store.snapshot();
  const serialized = JSON.stringify(snapshot);
  if (serialized === lastSyncedJson) {
    if (activeUserId === userId) setSyncStatus('synced', 'Все изменения синхронизированы.');
    return;
  }
  savingInFlight = true;
  const run = (async () => {
    try {
      await saveSnapshot(userId, snapshot);
      if (activeUserId === userId) {
        lastSyncedJson = serialized;
        setSyncStatus('synced', 'Все изменения синхронизированы.');
      }
    } finally {
      savingInFlight = false;
      activeSavePromise = null;
      if (saveQueued && activeUserId === userId && cloudLoaded) {
        saveQueued = false;
        scheduleSave();
      }
    }
  })();
  activeSavePromise = run;
  await run;
}

function scheduleSave() {
  if (!activeUserId || applyingRemoteData) return;
  if (loadingUserData) {
    pendingLocalSnapshot = store.snapshot();
    return;
  }
  if (!cloudLoaded) {
    hasOfflineEdits = true;
    setSyncStatus(
      'error',
      'Облако ещё не загружено — изменения сохранены в браузере, чтобы не перезаписать аккаунт. Нажмите «Повторить».'
    );
    return;
  }
  window.clearTimeout(pendingSaveTimer);
  setSyncStatus('saving', 'Сохраняем изменения в аккаунте…');
  pendingSaveTimer = window.setTimeout(() => {
    pendingSaveTimer = 0;
    saveCurrentSnapshot().catch((error) => {
      setSyncStatus('error', `Не удалось синхронизировать: ${error.message}`);
    });
  }, 700);
}

function mergeConcurrentChanges(remote, local) {
  const safeRemote = remote && typeof remote === 'object' ? remote : {};
  const safeLocal = local && typeof local === 'object' ? local : {};
  const merged = { ...safeRemote, ...safeLocal };
  merged.bookmarks = Array.from(new Set([...(safeRemote.bookmarks || []), ...(safeLocal.bookmarks || [])]));
  merged.unlocked = Array.from(new Set([...(safeRemote.unlocked || []), ...(safeLocal.unlocked || [])]));
  merged.recents = Array.from(new Set([...(safeLocal.recents || []), ...(safeRemote.recents || [])])).slice(0, 6);

  merged.checklists = { ...(safeRemote.checklists || {}) };
  Object.entries(safeLocal.checklists || {}).forEach(([materialId, indexes]) => {
    merged.checklists[materialId] = Array.from(
      new Set([...(merged.checklists[materialId] || []), ...(indexes || [])])
    );
  });

  const packs = new Map((safeRemote.packs || []).map((item) => [item.id, item]));
  (safeLocal.packs || []).forEach((item) => packs.set(item.id, item));
  merged.packs = Array.from(packs.values()).slice(0, 40);

  merged.annotations = { ...(safeRemote.annotations || {}) };
  Object.entries(safeLocal.annotations || {}).forEach(([materialId, records]) => {
    const items = new Map(
      (merged.annotations[materialId] || []).map((item) => [`${item.id}:${item.block}:${item.start}:${item.end}`, item])
    );
    (records || []).forEach((item) => items.set(`${item.id}:${item.block}:${item.start}:${item.end}`, item));
    merged.annotations[materialId] = Array.from(items.values()).slice(0, 400);
  });

  const drafts = new Map((safeRemote.drafts || []).map((item) => [item.id, item]));
  (safeLocal.drafts || []).forEach((item) => {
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
        if (activeUserId !== userId || loadingUserData || !cloudLoaded || pendingSaveTimer || savingInFlight) return;
        if (payload.eventType === 'DELETE' || !payload.new || !payload.new.updated_at) return;
        const updatedAt = Date.parse(payload.new.updated_at || '');
        if (!updatedAt || updatedAt <= lastCloudUpdate) return;
        const incomingJson = JSON.stringify(payload.new.data || {});
        if (incomingJson === lastSyncedJson) {
          lastCloudUpdate = updatedAt;
          return;
        }
        applyingRemoteData = true;
        try {
          store.replaceSnapshot(payload.new.data, 'remote');
          lastCloudUpdate = updatedAt;
          lastSyncedJson = JSON.stringify(store.snapshot());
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

async function activateAccount(userId, options = {}) {
  const isRetry = Boolean(options.force && activeUserId === userId);
  if (!isRetry && activeUserId === userId) return;
  const version = ++loadVersion;
  window.clearTimeout(pendingSaveTimer);
  pendingSaveTimer = 0;
  saveQueued = false;
  if (channel) {
    await supabase.removeChannel(channel);
    channel = null;
  }
  if (version !== loadVersion) return;

  activeUserId = userId;
  cloudLoaded = false;
  lastCloudUpdate = 0;
  lastSyncedJson = '';
  const offlineSnapshot = isRetry && hasOfflineEdits ? store.snapshot() : null;
  pendingLocalSnapshot = offlineSnapshot;
  if (!isRetry) hasOfflineEdits = false;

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
  if (isRetry) {
    const snap = store.snapshot();
    local = { previous: snap, hasLocalData: true, data: snap };
  } else {
    applyingRemoteData = true;
    try {
      local = store.switchAccount(userId);
    } finally {
      applyingRemoteData = false;
    }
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
        store.replaceSnapshot(nextData, isRetry ? 'remote' : 'account');
      } finally {
        applyingRemoteData = false;
      }
      const normalized = store.snapshot();
      lastCloudUpdate = Date.parse(data.updated_at || '') || 0;
      if (pendingLocalSnapshot) {
        await saveSnapshot(userId, normalized);
        lastSyncedJson = JSON.stringify(normalized);
      } else {
        lastSyncedJson = JSON.stringify(normalized);
      }
    } else {
      const baseData = local.hasLocalData ? local.data : local.previous;
      const initialData = pendingLocalSnapshot
        ? mergeConcurrentChanges(baseData, pendingLocalSnapshot)
        : baseData;
      applyingRemoteData = true;
      try {
        store.replaceSnapshot(initialData, isRetry ? 'remote' : 'account');
      } finally {
        applyingRemoteData = false;
      }
      const normalized = store.snapshot();
      await saveSnapshot(userId, normalized);
      lastSyncedJson = JSON.stringify(normalized);
    }
    if (activeUserId !== userId || version !== loadVersion) return;
    cloudLoaded = true;
    hasOfflineEdits = false;
    subscribeToChanges(userId);
    setSyncStatus('synced', 'Синхронизация между устройствами включена.');
  } catch (error) {
    if (activeUserId === userId && version === loadVersion) {
      cloudLoaded = false;
      setSyncStatus('error', `Не удалось синхронизировать данные: ${error.message}. Проверьте интернет и SQL-настройку Supabase.`);
    }
  } finally {
    if (version === loadVersion) {
      loadingUserData = false;
      pendingLocalSnapshot = null;
    }
  }
}

export function retryCloudSync() {
  if (!activeUserId) {
    return getSession()
      .then((session) => activateAccount(session?.user?.id || null, { force: true }))
      .catch((error) => setSyncStatus('error', `Не удалось проверить аккаунт: ${error.message}`));
  }
  return activateAccount(activeUserId, { force: true });
}

export function initCloudSync() {
  window.addEventListener('artiflex:store', scheduleSave);
  window.addEventListener('online', () => {
    if (activeUserId && !cloudLoaded && !loadingUserData) {
      retryCloudSync();
    }
  });
  supabase.auth.onAuthStateChange((event, session) => {
    window.dispatchEvent(new CustomEvent('artiflex:auth-event', { detail: { event, session } }));
    window.setTimeout(() => {
      activateAccount(session?.user?.id || null).catch((error) => {
        setSyncStatus('error', `Не удалось подключить аккаунт: ${error.message}`);
      });
    }, 0);
  });
  getSession()
    .then((session) => activateAccount(session?.user?.id || null))
    .catch((error) => setSyncStatus('error', `Не удалось проверить аккаунт: ${error.message}`));
}

export async function flushCloudSync() {
  window.clearTimeout(pendingSaveTimer);
  pendingSaveTimer = 0;
  if (activeUserId && cloudLoaded) await saveCurrentSnapshot();
}
