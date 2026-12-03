const ACCOUNT_CACHE_KEY = 'wattdesk.api.account.v1';
const MAX_AVATAR_LENGTH = 512_000;

function defaultStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function cleanString(value) {
  return typeof value === 'string' ? value : '';
}

function cleanUser(value) {
  if (!value || typeof value !== 'object') return null;
  const name = cleanString(value.name).trim();
  const email = cleanString(value.email).trim();
  if (!name && !email) return null;
  const avatar = cleanString(value.avatar).trim();
  return {
    ...value,
    name,
    email,
    position: cleanString(value.position).trim(),
    avatar: avatar.length <= MAX_AVATAR_LENGTH ? avatar : '',
    mobile: cleanString(value.mobile),
    roleNameList: Array.isArray(value.roleNameList)
      ? value.roleNameList.map(cleanString).filter(Boolean)
      : [],
  };
}

export function readCachedAccountUser(storage = defaultStorage()) {
  if (!storage) return null;
  try {
    return cleanUser(JSON.parse(storage.getItem(ACCOUNT_CACHE_KEY) || 'null'));
  } catch {
    return null;
  }
}

export function writeCachedAccountUser(user, storage = defaultStorage()) {
  const cleaned = cleanUser(user);
  if (!cleaned || !storage) return cleaned;
  try {
    storage.setItem(ACCOUNT_CACHE_KEY, JSON.stringify(cleaned));
  } catch {
    // A blocked or full storage implementation must not break the account UI.
  }
  return cleaned;
}

export function clearCachedAccountUser(storage = defaultStorage()) {
  try {
    storage?.removeItem?.(ACCOUNT_CACHE_KEY);
  } catch {
    // Treat unavailable storage as an already-clear cache.
  }
}
