const CACHE_KEY = 'wattdesk.api.plants-page.v1';

function storage() {
  return typeof window === 'undefined' ? null : window.localStorage;
}

function cacheablePlant(plant) {
  const {raw, ...safe} = plant;
  return safe;
}

export function readPlantsCache(source = 'test') {
  try {
    const parsed = JSON.parse(storage()?.getItem(CACHE_KEY) || 'null');
    if (!parsed || parsed.version !== 1 || parsed.source !== source ||
      !Array.isArray(parsed.items)) return null;
    return {
      items: parsed.items,
      total: Number(parsed.total || parsed.items.length),
      companyTree: parsed.companyTree || null,
      savedAt: Number(parsed.savedAt || 0),
    };
  } catch {
    return null;
  }
}

export function writePlantsCache(source, {items = [], total = 0, companyTree = null} = {}) {
  try {
    storage()?.setItem(CACHE_KEY, JSON.stringify({
      version: 1,
      source,
      total,
      companyTree,
      items: items.map(cacheablePlant),
      savedAt: Date.now(),
    }));
  } catch {
    // A full or blocked storage area must not affect the live page.
  }
}

export function clearPlantsCache() {
  try {
    storage()?.removeItem(CACHE_KEY);
  } catch {
    // Ignore blocked storage.
  }
}
