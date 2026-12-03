import {persistentStorage} from './persistent-storage.js';

const SESSION_STORAGE_KEY = 'wattdesk.api.session.v1';

function defaultLegacyStorage() {
  try {
    return globalThis.sessionStorage || null;
  } catch {
    return null;
  }
}

function safeStorage(storage) {
  if (storage) return storage;
  const memory = {value: null};
  return {
    getItem() {
      return memory.value;
    },
    setItem(_key, value) {
      memory.value = String(value);
    },
    removeItem() {
      memory.value = null;
    },
  };
}

export function createAuthSession(
  storage = persistentStorage,
  legacyStorage = defaultLegacyStorage(),
) {
  const store = safeStorage(storage);
  const legacy = legacyStorage && legacyStorage !== storage
    ? safeStorage(legacyStorage)
    : null;

  function getTokens() {
    try {
      const parsed = JSON.parse(store.getItem(SESSION_STORAGE_KEY) || 'null');
      if (parsed && typeof parsed === 'object') {
        const accessToken = typeof parsed.accessToken === 'string' ? parsed.accessToken : '';
        const refreshToken = typeof parsed.refreshToken === 'string' ? parsed.refreshToken : '';
        if (accessToken || refreshToken) return {accessToken, refreshToken};
      }
      const legacyTokens = JSON.parse(legacy?.getItem?.(SESSION_STORAGE_KEY) || 'null');
      if (legacyTokens && typeof legacyTokens === 'object') {
        const accessToken = typeof legacyTokens.accessToken === 'string' ? legacyTokens.accessToken : '';
        const refreshToken = typeof legacyTokens.refreshToken === 'string' ? legacyTokens.refreshToken : '';
        if (accessToken || refreshToken) {
          store.setItem(SESSION_STORAGE_KEY, JSON.stringify({accessToken, refreshToken}));
          legacy.removeItem(SESSION_STORAGE_KEY);
          return {accessToken, refreshToken};
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  function setTokens(tokens = {}) {
    const accessToken = typeof tokens.accessToken === 'string' ? tokens.accessToken : '';
    const refreshToken = typeof tokens.refreshToken === 'string' ? tokens.refreshToken : '';
    if (!accessToken && !refreshToken) return clear();
    try {
      store.setItem(SESSION_STORAGE_KEY, JSON.stringify({accessToken, refreshToken}));
      legacy?.removeItem?.(SESSION_STORAGE_KEY);
    } catch {
      // A blocked storage implementation still leaves the current page usable;
      // the caller will receive the login response but cannot persist it.
    }
    return {accessToken, refreshToken};
  }

  function clear() {
    try {
      store.removeItem(SESSION_STORAGE_KEY);
      legacy?.removeItem?.(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup failures.
    }
  }

  return Object.freeze({
    getTokens,
    setTokens,
    clear,
    hasSession: () => Boolean(getTokens()?.accessToken),
  });
}

export const apiSession = createAuthSession(
  persistentStorage,
  defaultLegacyStorage(),
);
