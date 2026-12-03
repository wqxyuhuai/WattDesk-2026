import {persistentStorage} from './persistent-storage.js';

export const API_DATA_SOURCES = Object.freeze(['stub', 'test', 'production']);

const DEFAULT_TIMEOUT_MS = 20_000;
const DATA_SOURCE_STORAGE_KEY = 'wattdesk.api.data-source.v1';
const DIRECT_LOCAL_TEST_API_BASE = 'http://121.40.203.12:8888';

function metaContent(documentRef, name) {
  return documentRef?.querySelector?.(`meta[name="${name}"]`)?.getAttribute('content')?.trim() || '';
}

function normalizedSource(value) {
  const source = String(value || '').trim().toLowerCase();
  return API_DATA_SOURCES.includes(source) ? source : 'stub';
}

function isLocalHost(hostname) {
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1';
}

function isStandalonePreviewPath(pathname) {
  const normalized = String(pathname || '').replace(/\/+$/, '') || '/';
  return normalized === '/settings' ||
    normalized === '/setup/20kw' ||
    normalized === '/setup/50kw';
}

function defaultLegacyStorage() {
  try {
    return globalThis.sessionStorage || null;
  } catch {
    return null;
  }
}

export function setApiDataSource(source, storage = persistentStorage) {
  const normalized = normalizedSource(source);
  try {
    if (normalized === 'stub') storage?.removeItem?.(DATA_SOURCE_STORAGE_KEY);
    else storage?.setItem?.(DATA_SOURCE_STORAGE_KEY, normalized);
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
  return normalized;
}

export function createApiConfig({
  source = 'stub',
  apiBase = '',
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const normalized = normalizedSource(source);
  const parsedTimeout = Number(timeoutMs);
  const resolvedBase = normalized === 'stub'
    ? ''
    : String(apiBase || `/api/${normalized}`).trim().replace(/\/+$/, '');

  return Object.freeze({
    source: normalized,
    live: normalized !== 'stub',
    apiBase: resolvedBase,
    timeoutMs: Number.isFinite(parsedTimeout) && parsedTimeout > 0
      ? parsedTimeout
      : DEFAULT_TIMEOUT_MS,
  });
}

export function readApiConfig(
  documentRef = globalThis.document,
  locationRef = globalThis.location,
  storage = persistentStorage,
  legacyStorage = defaultLegacyStorage(),
) {
  const metaSource = normalizedSource(metaContent(documentRef, 'wattdesk-data-source'));
  let requestedSource = '';
  try {
    requestedSource = new URLSearchParams(locationRef?.search || '').get('dataSource') || '';
  } catch {
    requestedSource = '';
  }
  if (requestedSource && isLocalHost(locationRef?.hostname)) {
    setApiDataSource(requestedSource, storage);
  }
  let storedSource = '';
  try {
    storedSource = storage?.getItem?.(DATA_SOURCE_STORAGE_KEY) || '';
    if (!storedSource) {
      const legacySource = legacyStorage?.getItem?.(DATA_SOURCE_STORAGE_KEY) || '';
      if (legacySource) {
        storedSource = legacySource;
        storage?.setItem?.(DATA_SOURCE_STORAGE_KEY, legacySource);
        legacyStorage?.removeItem?.(DATA_SOURCE_STORAGE_KEY);
      }
    }
  } catch {
    storedSource = '';
  }
  const selectedSource = isStandalonePreviewPath(locationRef?.pathname)
    ? 'stub'
    : storedSource || metaSource;
  const metaBase = metaContent(documentRef, 'wattdesk-api-base');
  const localOverride = selectedSource !== 'stub' &&
    metaSource === 'stub' &&
    isLocalHost(locationRef?.hostname);
  return createApiConfig({
    source: selectedSource,
    apiBase: localOverride && selectedSource === 'test'
      ? DIRECT_LOCAL_TEST_API_BASE
      : metaBase,
    timeoutMs: metaContent(documentRef, 'wattdesk-api-timeout-ms'),
  });
}
