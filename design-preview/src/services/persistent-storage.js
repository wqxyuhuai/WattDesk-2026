const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function canMirrorCookie(locationRef) {
  const hostname = locationRef?.hostname;
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1';
}

function readCookie(documentRef, key) {
  try {
    const entries = String(documentRef?.cookie || '').split(';');
    for (const entry of entries) {
      const separator = entry.indexOf('=');
      if (separator < 0) continue;
      const name = decodeURIComponent(entry.slice(0, separator).trim());
      if (name !== key) continue;
      return decodeURIComponent(entry.slice(separator + 1).trim());
    }
  } catch {
    // Cookie access can be blocked by the embedding browser.
  }
  return null;
}

function writeCookie(documentRef, locationRef, key, value) {
  if (!documentRef) return false;
  try {
    const secure = locationRef?.protocol === 'https:' ? '; Secure' : '';
    const encodedKey = encodeURIComponent(key);
    const encodedValue = encodeURIComponent(String(value));
    documentRef.cookie = `${encodedKey}=${encodedValue}; Path=/; ` +
      `Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
    return true;
  } catch {
    return false;
  }
}

function removeCookie(documentRef, locationRef, key) {
  if (!documentRef) return;
  try {
    const secure = locationRef?.protocol === 'https:' ? '; Secure' : '';
    documentRef.cookie = `${encodeURIComponent(key)}=; Path=/; Max-Age=0; ` +
      `Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${secure}`;
  } catch {
    // Removing an unavailable cookie is a no-op.
  }
}

/**
 * Storage-compatible persistence with a first-party cookie fallback.
 *
 * localStorage remains the primary store. The cookie mirror only carries the
 * small test-session and data-source values, so a browser that discards or
 * blocks tab storage does not force another sign-in on refresh.
 */
export function createPersistentStorage({
  storage,
  documentRef = globalThis.document,
  locationRef = globalThis.location,
} = {}) {
  let primaryStorage = storage;
  if (primaryStorage === undefined) {
    try {
      primaryStorage = globalThis.localStorage;
    } catch {
      primaryStorage = null;
    }
  }
  return Object.freeze({
    getItem(key) {
      try {
        const stored = primaryStorage?.getItem?.(key);
        if (stored !== null && stored !== undefined) {
          // Keep existing localStorage-only sessions valid by creating the
          // cookie mirror the next time they are read.
          if (canMirrorCookie(locationRef)) {
            writeCookie(documentRef, locationRef, key, stored);
          }
          return stored;
        }
      } catch {
        // Fall through to the cookie mirror.
      }
      const mirrored = canMirrorCookie(locationRef) ? readCookie(documentRef, key) : null;
      if (mirrored !== null) {
        try {
          primaryStorage?.setItem?.(key, mirrored);
        } catch {
          // The cookie remains the persistence source for this load.
        }
      }
      return mirrored;
    },
    setItem(key, value) {
      const stringValue = String(value);
      try {
        primaryStorage?.setItem?.(key, stringValue);
      } catch {
        // Mirror below.
      }
      if (canMirrorCookie(locationRef)) {
        writeCookie(documentRef, locationRef, key, stringValue);
      }
    },
    removeItem(key) {
      try {
        primaryStorage?.removeItem?.(key);
      } catch {
        // Mirror removal below.
      }
      if (canMirrorCookie(locationRef)) {
        removeCookie(documentRef, locationRef, key);
      }
    },
  });
}

export const persistentStorage = createPersistentStorage();
