import { describe, expect, it } from "vitest";
import {
  MAX_TRIP_DAYS,
  MAX_TRIPS,
  currencyOf,
  decodeTrip,
  encodeTrip,
  holidaysInTrip,
  initialTrips,
  pickCapital,
  pluralRu,
  routeLabel,
  splitByForecast,
  toKzt,
  tripBudget,
  tripDates,
  tripsReducer,
} from "../trip.js";

describe("tripDates", () => {
  it("returns inclusive UTC dates up to 30 days", () => {
    expect(tripDates("2027-03-01", "2027-03-03")).toEqual([
      "2027-03-01",
      "2027-03-02",
      "2027-03-03",
    ]);
    expect(tripDates("2027-01-01", "2027-01-30")).toHaveLength(MAX_TRIP_DAYS);
  });

  it("returns [] when end is before start", () => {
    expect(tripDates("2027-03-05", "2027-03-01")).toEqual([]);
  });

  it("returns null for > 30 days or invalid calendar dates", () => {
    expect(tripDates("2027-01-01", "2027-01-31")).toBeNull();
    expect(tripDates("2027-02-30", "2027-03-01")).toBeNull();
    expect(tripDates("2027/03/01", "2027-03-02")).toBeNull();
  });
});

describe("currencyOf", () => {
  it("prefers currency starting with cca2 (Panama: PAB vs USD)", () => {
    expect(
      currencyOf({ cca2: "PA", currencies: { USD: {}, PAB: {} } })
    ).toBe("PAB");
  });

  it("picks first alphabetically when none matches cca2 (Palestine)", () => {
    expect(
      currencyOf({ cca2: "PS", currencies: { JOD: {}, ILS: {}, EGP: {} } })
    ).toBe("EGP");
  });

  it("returns null when country has no currencies", () => {
    expect(currencyOf({ cca2: "AQ", currencies: {} })).toBeNull();
    expect(currencyOf(null)).toBeNull();
  });
});

describe("toKzt and tripBudget", () => {
  const rates = { try: 0.068, usd: 0.002 };

  it("converts currency to KZT rounded to 2 decimals", () => {
    expect(toKzt(100, "TRY", rates)).toBe(1470.59);
    expect(toKzt(500, "KZT", rates)).toBe(500);
    expect(toKzt(100, "EUR", rates)).toBeNull();
  });

  it("calculates tripBudget and rejects invalid inputs", () => {
    expect(
      tripBudget({ dailyLocal: 100, days: 3, code: "USD", rates, extraKzt: 5000 })
    ).toEqual({ totalLocal: 300, totalKzt: 155000 });

    expect(
      tripBudget({ dailyLocal: -10, days: 3, code: "USD", rates })
    ).toBeNull();
    expect(
      tripBudget({ dailyLocal: 100, days: 2.5, code: "USD", rates })
    ).toBeNull();
    expect(
      tripBudget({ dailyLocal: 100, days: 3, code: "XYZ", rates })
    ).toBeNull();
  });
});

describe("pickCapital", () => {
  const results = [
    { name: "Paris", latitude: 33.66, longitude: -95.55, country_code: "US", feature_code: "PPL" },
    { name: "Paris", latitude: 48.85, longitude: 2.35, country_code: "FR", feature_code: "PPLC" },
    { name: "Lyon", latitude: 45.75, longitude: 4.85, country_code: "FR", feature_code: "PPLA" },
  ];

  it("selects PPLC matching cca2 over other countries", () => {
    expect(pickCapital(results, "FR")).toEqual({
      name: "Paris",
      lat: 48.85,
      lon: 2.35,
    });
  });

  it("falls back to first matching country_code when no PPLC", () => {
    expect(pickCapital(results, "US")).toEqual({
      name: "Paris",
      lat: 33.66,
      lon: -95.55,
    });
    expect(pickCapital(results, "DE")).toBeNull();
  });
});

describe("holidaysInTrip and splitByForecast", () => {
  it("filters, sorts, and deduplicates holidays by date", () => {
    const holidays = [
      { date: "2027-05-09", name: "Victory Day" },
      { date: "2027-05-01", name: "First" },
      { date: "2027-05-01", name: "Duplicate" },
      { date: "2027-06-01", name: "Outside" },
    ];
    expect(
      holidaysInTrip(holidays, ["2027-05-01", "2027-05-05", "2027-05-09"])
    ).toEqual([
      { date: "2027-05-01", name: "First" },
      { date: "2027-05-09", name: "Victory Day" },
    ]);
  });

  it("splits dates into today..today+15 forecast and beyond", () => {
    const dates = ["2027-03-01", "2027-03-16", "2027-03-17"];
    expect(splitByForecast(dates, "2027-03-01")).toEqual({
      forecast: ["2027-03-01", "2027-03-16"],
      beyond: ["2027-03-17"],
    });
  });
});

describe("pluralRu and routeLabel", () => {
  it("formats Russian plurals accurately", () => {
    expect(pluralRu(1, ["граница", "границы", "границ"])).toBe("граница");
    expect(pluralRu(2, ["граница", "границы", "границ"])).toBe("границы");
    expect(pluralRu(11, ["граница", "границы", "границ"])).toBe("границ");
    expect(pluralRu(21, ["граница", "границы", "границ"])).toBe("граница");
    expect(pluralRu(111, ["граница", "границы", "границ"])).toBe("границ");
  });

  it("formats routeLabel for null, single, and multi-border paths", () => {
    expect(routeLabel(null)).toBe("Только самолётом");
    expect(routeLabel(["KAZ"])).toBe("Вы уже здесь");
    expect(routeLabel(["KAZ", "RUS", "POL", "DEU", "FRA"])).toBe(
      "По суше: 4 границы"
    );
  });
});

describe("tripsReducer", () => {
  it("adds, sorts, updates daily, and removes trips immutably", () => {
    const s1 = tripsReducer(initialTrips, {
      type: "ADD",
      trip: { id: "1", country: "TUR", start: "2027-05-10", end: "2027-05-12", daily: 1000 },
    });
    const s2 = tripsReducer(s1, {
      type: "ADD",
      trip: { id: "2", country: "GEO", start: "2027-04-01", end: "2027-04-03", daily: 200 },
    });
    expect(s2.trips.map((t) => t.country)).toEqual(["GEO", "TUR"]);

    // duplicate country+start ignored -> same reference
    const dup = tripsReducer(s2, {
      type: "ADD",
      trip: { id: "3", country: "TUR", start: "2027-05-10", end: "2027-05-12", daily: 500 },
    });
    expect(dup).toBe(s2);

    const updated = tripsReducer(s2, { type: "SET_DAILY", id: "1", daily: 1500 });
    expect(updated.trips.find((t) => t.id === "1").daily).toBe(1500);

    const removed = tripsReducer(updated, { type: "REMOVE", id: "2" });
    expect(removed.trips).toHaveLength(1);
  });

  it("enforces MAX_TRIPS limit and returns same state on invalid actions", () => {
    let state = initialTrips;
    for (let i = 0; i < MAX_TRIPS; i += 1) {
      state = tripsReducer(state, {
        type: "ADD",
        trip: {
          id: String(i),
          country: "TUR",
          start: `2027-06-${String(i + 1).padStart(2, "0")}`,
          end: `2027-06-${String(i + 2).padStart(2, "0")}`,
          daily: 100,
        },
      });
    }
    expect(state.trips).toHaveLength(MAX_TRIPS);

    const overflow = tripsReducer(state, {
      type: "ADD",
      trip: { id: "extra", country: "GEO", start: "2027-07-01", end: "2027-07-02", daily: 100 },
    });
    expect(overflow).toBe(state);
    expect(tripsReducer(state, { type: "SET_DAILY", id: "0", daily: -5 })).toBe(state);
    expect(tripsReducer(state, { type: "REMOVE", id: "missing" })).toBe(state);
  });
});

describe("encodeTrip and decodeTrip", () => {
  it("round-trips valid trip search params", () => {
    const query = encodeTrip({
      country: "TUR",
      start: "2027-03-01",
      end: "2027-03-05",
      daily: 1500,
    });
    expect(query).toBe("?c=TUR&s=2027-03-01&e=2027-03-05&d=1500");
    expect(decodeTrip(query)).toEqual({
      country: "TUR",
      start: "2027-03-01",
      end: "2027-03-05",
      daily: 1500,
    });
  });

  it("returns null on bad country/dates and defaults bad daily to 0", () => {
    expect(decodeTrip("?c=tu&s=2027-03-01&e=2027-03-05&d=100")).toBeNull();
    expect(decodeTrip("?c=TUR&s=2027-02-30&e=2027-03-05&d=100")).toBeNull();
    expect(decodeTrip("?c=TUR&s=2027-03-01&e=2027-03-05&d=-50")).toEqual({
      country: "TUR",
      start: "2027-03-01",
      end: "2027-03-05",
      daily: 0,
    });
  });
});
