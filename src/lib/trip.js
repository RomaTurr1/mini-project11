export const MAX_TRIP_DAYS = 30;
export const MAX_TRIPS = 10;
export const initialTrips = { trips: [] };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CCA3_RE = /^[A-Z]{3}$/;
const MS_PER_DAY = 86_400_000;

function parseUtcDate(str) {
  if (typeof str !== "string" || !DATE_RE.test(str)) return null;
  const [y, m, d] = str.split("-").map(Number);
  const ms = Date.UTC(y, m - 1, d);
  const dt = new Date(ms);
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return ms;
}

function formatUtcDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function round2(val) {
  return Math.round(val * 100) / 100;
}

export function tripDates(start, end) {
  const startMs = parseUtcDate(start);
  const endMs = parseUtcDate(end);
  if (startMs === null || endMs === null) return null;
  if (endMs < startMs) return [];

  const count = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  if (count > MAX_TRIP_DAYS) return null;

  const dates = [];
  for (let i = 0; i < count; i += 1) {
    dates.push(formatUtcDate(startMs + i * MS_PER_DAY));
  }
  return dates;
}

export function currencyOf(country) {
  if (!country || !country.currencies || typeof country.currencies !== "object") {
    return null;
  }
  const codes = Object.keys(country.currencies)
    .filter((k) => typeof k === "string" && k.trim().length > 0)
    .map((k) => k.trim().toUpperCase())
    .sort();

  if (codes.length === 0) return null;

  const cca2 = typeof country.cca2 === "string" ? country.cca2.trim().toUpperCase() : "";
  if (cca2) {
    const matched = codes.find((code) => code.startsWith(cca2));
    if (matched) return matched;
  }
  return codes[0];
}

export function toKzt(amount, code, rates) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return null;
  if (typeof code !== "string" || !code.trim()) return null;

  const upper = code.trim().toUpperCase();
  if (upper === "KZT") return round2(amount);

  if (!rates || typeof rates !== "object") return null;
  const rate = rates[upper.toLowerCase()];
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return null;

  return round2(amount / rate);
}

export function tripBudget({ dailyLocal, days, code, rates, extraKzt = 0 }) {
  if (typeof dailyLocal !== "number" || !Number.isFinite(dailyLocal) || dailyLocal < 0) {
    return null;
  }
  if (!Number.isInteger(days) || days < 0) {
    return null;
  }
  if (typeof extraKzt !== "number" || !Number.isFinite(extraKzt) || extraKzt < 0) {
    return null;
  }

  const totalLocal = round2(dailyLocal * days);
  const converted = toKzt(totalLocal, code, rates);
  if (converted === null) return null;

  const totalKzt = round2(converted + extraKzt);
  return { totalLocal, totalKzt };
}

export function pickCapital(results, cca2) {
  if (!Array.isArray(results) || typeof cca2 !== "string" || !cca2.trim()) {
    return null;
  }
  const code = cca2.trim().toUpperCase();
  const pplc = results.find(
    (r) =>
      r &&
      typeof r.country_code === "string" &&
      r.country_code.toUpperCase() === code &&
      r.feature_code === "PPLC"
  );
  const found =
    pplc ||
    results.find(
      (r) =>
        r &&
        typeof r.country_code === "string" &&
        r.country_code.toUpperCase() === code
    );

  if (!found) return null;
  return {
    name: found.name,
    lat: found.latitude,
    lon: found.longitude,
  };
}

export function holidaysInTrip(holidays, dates) {
  if (!Array.isArray(holidays) || !Array.isArray(dates) || dates.length === 0) {
    return [];
  }
  const dateSet = new Set(dates);
  const matched = holidays
    .filter((h) => h && typeof h.date === "string" && dateSet.has(h.date))
    .map((h) => ({ date: h.date, name: h.name || h.localName || "" }));

  matched.sort((a, b) => a.date.localeCompare(b.date));

  const seen = new Set();
  const result = [];
  for (const item of matched) {
    if (!seen.has(item.date)) {
      seen.add(item.date);
      result.push(item);
    }
  }
  return result;
}

export function splitByForecast(dates, today) {
  if (!Array.isArray(dates) || typeof today !== "string") {
    return { forecast: [], beyond: [] };
  }
  const todayMs = parseUtcDate(today);
  if (todayMs === null) return { forecast: [], beyond: [] };

  const limit = formatUtcDate(todayMs + 15 * MS_PER_DAY);
  const forecast = [];
  const beyond = [];

  for (const d of dates) {
    if (typeof d !== "string") continue;
    if (d >= today && d <= limit) {
      forecast.push(d);
    } else if (d > limit) {
      beyond.push(d);
    }
  }
  return { forecast, beyond };
}

export function pluralRu(n, [one, few, many]) {
  const abs = Math.abs(Math.trunc(n)) % 100;
  const n1 = abs % 10;
  if (abs >= 11 && abs <= 14) return many;
  if (n1 === 1) return one;
  if (n1 >= 2 && n1 <= 4) return few;
  return many;
}

export function routeLabel(path) {
  if (!Array.isArray(path) || path.length === 0) {
    return "Только самолётом";
  }
  if (path.length === 1) {
    return "Вы уже здесь";
  }
  const borders = path.length - 1;
  return `По суше: ${borders} ${pluralRu(borders, ["граница", "границы", "границ"])}`;
}

export function tripsReducer(state, action) {
  if (!state || !Array.isArray(state.trips) || !action || typeof action.type !== "string") {
    return state;
  }

  switch (action.type) {
    case "ADD": {
      const trip = action.trip;
      if (!trip || typeof trip !== "object") return state;
      if (trip.id === undefined || trip.id === null || trip.id === "") return state;
      if (typeof trip.country !== "string" || !CCA3_RE.test(trip.country)) return state;
      if (typeof trip.daily !== "number" || !Number.isFinite(trip.daily) || trip.daily < 0) {
        return state;
      }

      const dates = tripDates(trip.start, trip.end);
      if (!dates || dates.length < 1 || dates.length > MAX_TRIP_DAYS) return state;

      if (state.trips.length >= MAX_TRIPS) return state;

      const duplicate = state.trips.some(
        (t) => t.id === trip.id || (t.country === trip.country && t.start === trip.start)
      );
      if (duplicate) return state;

      const nextTrips = [
        ...state.trips,
        {
          id: trip.id,
          country: trip.country,
          start: trip.start,
          end: trip.end,
          daily: trip.daily,
        },
      ].sort((a, b) => a.start.localeCompare(b.start));

      return { ...state, trips: nextTrips };
    }

    case "REMOVE": {
      const exists = state.trips.some((t) => t.id === action.id);
      if (!exists) return state;
      return {
        ...state,
        trips: state.trips.filter((t) => t.id !== action.id),
      };
    }

    case "SET_DAILY": {
      if (typeof action.daily !== "number" || !Number.isFinite(action.daily) || action.daily < 0) {
        return state;
      }
      const exists = state.trips.some((t) => t.id === action.id);
      if (!exists) return state;
      return {
        ...state,
        trips: state.trips.map((t) =>
          t.id === action.id ? { ...t, daily: action.daily } : t
        ),
      };
    }

    default:
      return state;
  }
}

export function encodeTrip(trip) {
  if (!trip || typeof trip !== "object") return "";
  const params = new URLSearchParams();
  params.set("c", trip.country || "");
  params.set("s", trip.start || "");
  params.set("e", trip.end || "");
  params.set("d", String(Number.isFinite(trip.daily) ? trip.daily : 0));
  return `?${params.toString()}`;
}

export function decodeTrip(search) {
  if (typeof search !== "string" || !search.trim()) return null;
  const query = search.startsWith("?") ? search.slice(1) : search;
  const params = new URLSearchParams(query);

  const country = params.get("c");
  const start = params.get("s");
  const end = params.get("e");
  const dailyRaw = params.get("d");

  if (typeof country !== "string" || !CCA3_RE.test(country)) return null;
  const dates = tripDates(start, end);
  if (!dates || dates.length === 0) return null;

  const parsedDaily = dailyRaw !== null && dailyRaw !== "" ? Number(dailyRaw) : 0;
  const daily = Number.isFinite(parsedDaily) && parsedDaily >= 0 ? parsedDaily : 0;

  return { country, start, end, daily };
}
