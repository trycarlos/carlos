/**
 * @file The site sheet's pure helpers: the scripts that read and clear a page's storage, the
 * answer the estimate gives, and the words for a size. The Browser view runs them in the active
 * tab; test/site-sheet.test.js checks them without a DOM.
 */

/**
 * JavaScript source, run in a frame, that asks the page how much it stores and answers a JSON
 * string of the usage and quota.
 * @returns {string}
 */
export function estimateCode() {
  return `(async () => {
    try {
      const estimate = await navigator.storage.estimate();
      return JSON.stringify({
        usage: Number(estimate && estimate.usage) || 0,
        quota: Number(estimate && estimate.quota) || 0,
      });
    } catch {
      return JSON.stringify({ usage: 0, quota: 0 });
    }
  })()`;
}

/**
 * JavaScript source, run in a frame, that clears the page's local and session storage, every
 * IndexedDB database, every Cache Storage cache, its service workers and its non-HttpOnly cookies.
 * @returns {string}
 */
export function clearCode() {
  return `(async () => {
    try { localStorage.clear(); } catch {}
    try { sessionStorage.clear(); } catch {}
    try {
      if (typeof indexedDB !== "undefined" && typeof indexedDB.databases === "function") {
        const databases = await indexedDB.databases();
        for (const database of databases) {
          const name = database && typeof database.name === "string" ? database.name : "";
          if (name.length === 0) continue;
          await new Promise((resolve) => {
            try {
              const request = indexedDB.deleteDatabase(name);
              request.onsuccess = request.onerror = request.onblocked = () => resolve(undefined);
            } catch {
              resolve(undefined);
            }
          });
        }
      }
    } catch {}
    try {
      if (typeof caches !== "undefined") {
        const keys = await caches.keys();
        for (const key of keys) await caches.delete(key);
      }
    } catch {}
    try {
      if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === "function") {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) await registration.unregister();
      }
    } catch {}
    try {
      const cookies = document.cookie ? document.cookie.split(";") : [];
      for (const cookie of cookies) {
        const name = cookie.split("=")[0].trim();
        if (name.length === 0) continue;
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=" + location.pathname;
      }
    } catch {}
    return "cleared";
  })()`;
}

/**
 * The bytes used from what a frame answers, or 0 when it answered nothing usable.
 * @param {unknown} value
 * @returns {number}
 */
export function parseUsage(value) {
  let raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw === "object" && raw !== null && "result" in raw) raw = /** @type {Record<string, unknown>} */ (raw).result;
  /** @type {unknown} */
  let parsed = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return 0;
    }
  }
  if (typeof parsed === "number") return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  if (typeof parsed !== "object" || parsed === null) return 0;
  const usage = Number(/** @type {Record<string, unknown>} */ (parsed).usage);
  return Number.isFinite(usage) && usage > 0 ? usage : 0;
}

/**
 * A stored size in words: bytes under a kilobyte, then one decimal in KB, MB, GB or TB.
 * @param {number} bytes
 * @returns {string}
 */
export function formatSize(bytes) {
  const value = typeof bytes === "number" && Number.isFinite(bytes) ? Math.max(0, bytes) : 0;
  if (value < 1024) return Math.round(value) + " B";
  const units = ["KB", "MB", "GB", "TB"];
  let amount = value / 1024;
  let index = 0;
  while (amount >= 1024 && index < units.length - 1) {
    amount /= 1024;
    index += 1;
  }
  return amount.toFixed(1) + " " + units[index];
}
