const memoryCache = new Map();

function getStorage(type) {
  try {
    return type === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function getCached(key, { storage = "local" } = {}) {
  const mem = memoryCache.get(key);
  if (mem && (mem.expiresAt === null || Date.now() < mem.expiresAt)) {
    return mem.value;
  }

  const store = getStorage(storage);
  if (!store) return null;

  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.expiresAt !== null && Date.now() >= parsed.expiresAt) {
      store.removeItem(key);
      return null;
    }
    memoryCache.set(key, parsed);
    return parsed.value;
  } catch {
    return null;
  }
}

export function setCached(key, value, ttlMs, { storage = "local" } = {}) {
  const entry = {
    value,
    expiresAt: typeof ttlMs === "number" ? Date.now() + ttlMs : null,
  };
  memoryCache.set(key, entry);

  const store = getStorage(storage);
  if (!store) return;

  try {
    store.setItem(key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private mode errors
  }
}
