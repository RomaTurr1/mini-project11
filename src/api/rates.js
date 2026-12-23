import { getCached, setCached } from "./cache.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const RATES_URL =
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/kzt.json";
const CACHE_KEY = "trip:rates:kzt";

export async function fetchKztRates() {
  const cached = getCached(CACHE_KEY);
  if (cached) return cached;

  const res = await fetch(RATES_URL);
  if (!res.ok) {
    throw new Error(`Не удалось загрузить курсы валют (HTTP ${res.status})`);
  }

  const data = await res.json();
  if (!data || !data.kzt || typeof data.kzt !== "object") {
    throw new Error("Некорректный формат курсов валют");
  }

  const result = {
    date: data.date || "",
    rates: data.kzt,
  };
  setCached(CACHE_KEY, result, DAY_MS);
  return result;
}
