import { pickCapital } from "../lib/trip.js";
import { getCached, setCached } from "./cache.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function fetchCapitalCoords(capitalName, cca2) {
  if (!capitalName || !cca2) {
    throw new Error("У страны не указана столица");
  }

  const key = `trip:geo:${cca2.toUpperCase()}:${capitalName.toLowerCase()}`;
  const cached = getCached(key);
  if (cached) return cached;

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    capitalName
  )}&count=10`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Ошибка геокодинга (HTTP ${res.status})`);
  }
  const data = await res.json();
  const capital = pickCapital(data?.results, cca2);
  if (!capital) {
    throw new Error(`Координаты столицы «${capitalName}» не найдены`);
  }

  setCached(key, capital, DAY_MS);
  return capital;
}
