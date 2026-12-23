import { getCached, setCached } from "./cache.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function fetchHolidays(year, cca2) {
  if (!year || !cca2) {
    return { supported: false, items: [] };
  }

  const code = cca2.toUpperCase();
  const key = `trip:holidays:${year}:${code}`;
  const cached = getCached(key);
  if (cached) return cached;

  const res = await fetch(
    `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`
  );

  if (res.status === 404 || res.status === 204) {
    const result = { supported: false, items: [] };
    setCached(key, result, DAY_MS);
    return result;
  }

  if (!res.ok) {
    throw new Error(`Не удалось загрузить праздники (HTTP ${res.status})`);
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : [];
  const result = {
    supported: true,
    items: Array.isArray(data) ? data : [],
  };
  setCached(key, result, DAY_MS);
  return result;
}
