import { getCached, setCached } from "./cache.js";

const COUNTRIES_URL =
  "https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json";
const CACHE_KEY = "trip:countries:v1";

export function flagUrl(cca2) {
  if (typeof cca2 !== "string" || !cca2.trim()) return "";
  return `https://flagcdn.com/w80/${cca2.trim().toLowerCase()}.png`;
}

export function countryDisplayName(country) {
  return (
    country?.translations?.rus?.common ||
    country?.name?.common ||
    country?.cca3 ||
    ""
  );
}

export async function fetchCountries() {
  const cached = getCached(CACHE_KEY, { storage: "session" });
  if (cached) return cached;

  const res = await fetch(COUNTRIES_URL);
  if (!res.ok) {
    throw new Error(`Не удалось загрузить список стран (HTTP ${res.status})`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error("Некорректный формат списка стран");
  }

  // Keep only fields needed by the app to stay lightweight in sessionStorage
  const slim = data.map((c) => ({
    cca3: c.cca3,
    cca2: c.cca2,
    name: c.name,
    translations: c.translations?.rus ? { rus: c.translations.rus } : undefined,
    capital: Array.isArray(c.capital) ? c.capital : [],
    currencies: c.currencies || {},
    borders: Array.isArray(c.borders) ? c.borders : [],
  }));

  setCached(CACHE_KEY, slim, null, { storage: "session" });
  return slim;
}
