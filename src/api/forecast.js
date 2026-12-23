import { getCached, setCached } from "./cache.js";

const HALF_HOUR_MS = 30 * 60 * 1000;

export async function fetchForecast(lat, lon, startDate, endDate) {
  const key = `trip:forecast:${lat.toFixed(2)}:${lon.toFixed(2)}:${startDate}:${endDate}`;
  const cached = getCached(key);
  if (cached) return cached;

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    daily:
      "temperature_2m_max,precipitation_probability_max,sunshine_duration,wind_speed_10m_max",
    start_date: startDate,
    end_date: endDate,
    timezone: "UTC",
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Не удалось загрузить прогноз погоды (HTTP ${res.status})`);
  }

  const data = await res.json();
  const daily = data?.daily;
  if (!daily || !Array.isArray(daily.time)) {
    throw new Error("Некорректный ответ сервиса погоды");
  }

  const days = daily.time.map((date, idx) => ({
    date,
    temperature_2m_max: daily.temperature_2m_max?.[idx] ?? null,
    precipitation_probability_max: daily.precipitation_probability_max?.[idx] ?? null,
    sunshine_duration: daily.sunshine_duration?.[idx] ?? null,
    wind_speed_10m_max: daily.wind_speed_10m_max?.[idx] ?? null,
  }));

  setCached(key, days, HALF_HOUR_MS);
  return days;
}
