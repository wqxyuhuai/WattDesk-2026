const CACHE_KEY = 'wattdesk.api.plant-details.v1';
const MAX_ENTRIES = 12;

function storage() {
  return typeof window === 'undefined' ? null : window.localStorage;
}

export function readPlantDetailCache(source, plantId) {
  try {
    const parsed = JSON.parse(storage()?.getItem(CACHE_KEY) || 'null');
    if (!parsed || parsed.version !== 5 || parsed.source !== source) return null;
    const entry = parsed.entries?.[plantId];
    if (!entry || !entry.bundle?.plant || entry.bundle.plant.id !== plantId) return null;
    return entry.bundle;
  } catch {
    return null;
  }
}

export function writePlantDetailCache(source, plantId, bundle) {
  try {
    const parsed = JSON.parse(storage()?.getItem(CACHE_KEY) || 'null');
    const entries = parsed?.version === 5 && parsed.source === source
      ? {...(parsed.entries || {})}
      : {};
    entries[plantId] = {savedAt: Date.now(), bundle};
    const retained = Object.entries(entries)
      .sort((left, right) => Number(right[1]?.savedAt || 0) - Number(left[1]?.savedAt || 0))
      .slice(0, MAX_ENTRIES);
    storage()?.setItem(CACHE_KEY, JSON.stringify({
      version: 5,
      source,
      entries: Object.fromEntries(retained),
    }));
  } catch {
    // Detail caching is an optional refresh accelerator.
  }
}

export function clearPlantDetailCache() {
  try {
    storage()?.removeItem(CACHE_KEY);
  } catch {
    // Ignore blocked storage.
  }
}
