import { currencyOf, holidaysInTrip, splitByForecast } from "../lib/trip.js";
import { dayScore } from "../lib/weekend.js";
import { fetchForecast } from "./forecast.js";
import { fetchCapitalCoords } from "./geocoding.js";
import { fetchHolidays } from "./holidays.js";
import { fetchKztRates } from "./rates.js";

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

async function loadWeatherBranch(country, dates) {
  const capitalName = country?.capital?.[0];
  if (!capitalName) {
    throw new Error("У выбранной страны не указана столица");
  }

  const capital = await fetchCapitalCoords(capitalName, country.cca2);
  const { forecast: forecastDates, beyond } = splitByForecast(dates, todayUtc());

  let forecastDays = [];
  if (forecastDates.length > 0) {
    const rawDays = await fetchForecast(
      capital.lat,
      capital.lon,
      forecastDates[0],
      forecastDates[forecastDates.length - 1]
    );
    forecastDays = rawDays.map((day) => ({
      ...day,
      score: dayScore(
        {
          tmax: day.temperature_2m_max,
          rainProb: day.precipitation_probability_max,
          sunSec: day.sunshine_duration,
          windMax: day.wind_speed_10m_max,
        },
        "city"
      ),
    }));
  }

  return {
    capital,
    forecastDays,
    beyondDates: beyond,
  };
}

async function loadHolidaysBranch(country, dates) {
  const years = [...new Set(dates.map((d) => d.slice(0, 4)))];
  const responses = await Promise.all(
    years.map((year) => fetchHolidays(year, country.cca2))
  );

  const supported = responses.some((r) => r.supported);
  const allItems = responses.flatMap((r) => r.items);
  return {
    supported,
    items: holidaysInTrip(allItems, dates),
  };
}

async function loadRatesBranch(country) {
  const code = currencyOf(country);
  if (!code) {
    return { code: null, rates: null, date: "" };
  }
  const { rates, date } = await fetchKztRates();
  return { code, rates, date };
}

export async function loadTrip({ country, dates }) {
  const [weatherRes, holidaysRes, ratesRes] = await Promise.allSettled([
    loadWeatherBranch(country, dates),
    loadHolidaysBranch(country, dates),
    loadRatesBranch(country),
  ]);

  return {
    weather:
      weatherRes.status === "fulfilled"
        ? { status: "ok", data: weatherRes.value, error: null }
        : { status: "error", data: null, error: weatherRes.reason?.message || "Ошибка погоды" },
    holidays:
      holidaysRes.status === "fulfilled"
        ? { status: "ok", data: holidaysRes.value, error: null }
        : { status: "error", data: null, error: holidaysRes.reason?.message || "Ошибка праздников" },
    rates:
      ratesRes.status === "fulfilled"
        ? { status: "ok", data: ratesRes.value, error: null }
        : { status: "error", data: null, error: ratesRes.reason?.message || "Ошибка курсов" },
  };
}
