import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { countryDisplayName } from "../api/countries.js";
import { DEFAULT_COUNTRY } from "../config.js";
import { useTrips } from "../context/TripsContext.jsx";
import { currencyOf, encodeTrip, tripDates } from "../lib/trip.js";

function addUtcDays(dateStr, days) {
  const ms = Date.parse(`${dateStr}T00:00:00Z`) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export default function NewTripPage() {
  const navigate = useNavigate();
  const { countries, countriesLoading, countriesError } = useTrips();

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [search, setSearch] = useState("");
  const [start, setStart] = useState(() => addUtcDays(today, 1));
  const [end, setEnd] = useState(() => addUtcDays(today, 5));
  const [daily, setDaily] = useState("1500");

  const sortedCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...countries]
      .filter((c) => {
        if (!q) return true;
        const ru = c.translations?.rus?.common?.toLowerCase() || "";
        const en = c.name?.common?.toLowerCase() || "";
        const code = c.cca3?.toLowerCase() || "";
        return ru.includes(q) || en.includes(q) || code.includes(q);
      })
      .sort((a, b) => countryDisplayName(a).localeCompare(countryDisplayName(b), "ru"));
  }, [countries, search]);

  const selectedCountry = useMemo(
    () => countries.find((c) => c.cca3 === country),
    [countries, country]
  );

  const currencyCode = selectedCountry ? currencyOf(selectedCountry) : null;
  const dates = useMemo(() => tripDates(start, end), [start, end]);

  let dateError = "";
  if (dates === null) {
    dateError = "Некорректные даты или поездка длиннее 30 дней.";
  } else if (dates.length === 0) {
    dateError = "Дата окончания не может быть раньше даты начала.";
  }

  const dailyNum = Number(daily);
  const dailyInvalid = daily === "" || !Number.isFinite(dailyNum) || dailyNum < 0;

  function handleSubmit(e) {
    e.preventDefault();
    if (dateError || dailyInvalid || !country) return;
    const query = encodeTrip({
      country,
      start,
      end,
      daily: dailyNum,
    });
    navigate(`/trip${query}`);
  }

  return (
    <section className="card">
      <h1>Планировщик поездки</h1>
      <p className="muted">
        Выберите страну, даты и дневной бюджет — приложение проверит маршрут по суше,
        прогноз погоды, праздники и стоимость в тенге.
      </p>

      {countriesError && <div className="alert error">{countriesError}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label className="field">
          <span>Поиск страны</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Например: Турция, Georgia, JPN..."
          />
        </label>

        <label className="field">
          <span>Страна назначения</span>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            disabled={countriesLoading}
          >
            {countriesLoading && <option value={country}>Загрузка стран...</option>}
            {!countriesLoading &&
              sortedCountries.map((c) => (
                <option key={c.cca3} value={c.cca3}>
                  {countryDisplayName(c)} ({c.cca3})
                </option>
              ))}
          </select>
        </label>

        <div className="row-2">
          <label className="field">
            <span>Дата начала</span>
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>Дата окончания</span>
            <input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
            />
          </label>
        </div>

        {dateError && <div className="alert error">{dateError}</div>}

        <label className="field">
          <span>
            Расходы в день {currencyCode ? `(${currencyCode})` : "(местная валюта)"}
          </span>
          <input
            type="number"
            min="0"
            step="any"
            value={daily}
            onChange={(e) => setDaily(e.target.value)}
            required
          />
        </label>

        {dailyInvalid && (
          <div className="alert error">Введите неотрицательную сумму расходов в день.</div>
        )}

        <button
          type="submit"
          className="btn primary"
          disabled={Boolean(dateError) || dailyInvalid || countriesLoading}
        >
          Проверить поездку
        </button>
      </form>
    </section>
  );
}
