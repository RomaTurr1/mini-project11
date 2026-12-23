import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { countryDisplayName, flagUrl } from "../api/countries.js";
import { loadTrip } from "../api/loadTrip.js";
import { HOME_COUNTRY } from "../config.js";
import { useTrips } from "../context/TripsContext.jsx";
import { buildGraph, shortestPath } from "../lib/borders.js";
import { packingChecklist } from "../lib/packing.js";
import {
  decodeTrip,
  encodeTrip,
  routeLabel,
  tripBudget,
  tripDates,
} from "../lib/trip.js";

export default function TripPage() {
  const location = useLocation();
  const { countries, countriesLoading, trips, dispatch } = useTrips();
  const trip = useMemo(() => decodeTrip(location.search), [location.search]);

  const [loading, setLoading] = useState(false);
  const [blocks, setBlocks] = useState(null);
  const [copied, setCopied] = useState(false);

  const countryObj = useMemo(
    () => (trip ? countries.find((c) => c.cca3 === trip.country) : null),
    [countries, trip]
  );

  const dates = useMemo(
    () => (trip ? tripDates(trip.start, trip.end) : null),
    [trip]
  );

  const routePath = useMemo(() => {
    if (!trip || countries.length === 0) return null;
    const graph = buildGraph(countries);
    return shortestPath(graph, HOME_COUNTRY, trip.country);
  }, [countries, trip]);

  useEffect(() => {
    if (!countryObj || !dates) return;
    let active = true;
    setLoading(true);
    loadTrip({ country: countryObj, dates })
      .then((res) => {
        if (active) setBlocks(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [countryObj, dates]);

  if (!trip || !dates) {
    return (
      <section className="card">
        <h1>Некорректная ссылка на поездку</h1>
        <p className="muted">Проверьте параметры страны и дат (до 30 дней).</p>
        <Link to="/" className="btn primary">
          Создать новую поездку
        </Link>
      </section>
    );
  }

  if (countriesLoading) {
    return (
      <section className="card">
        <p>Загружаем справочник стран...</p>
      </section>
    );
  }

  if (!countryObj) {
    return (
      <section className="card">
        <h1>Страна {trip.country} не найдена</h1>
        <Link to="/" className="btn primary">
          Вернуться к выбору
        </Link>
      </section>
    );
  }

  const isSaved = trips.some(
    (t) => t.country === trip.country && t.start === trip.start
  );

  function handleSave() {
    if (isSaved) return;
    dispatch({
      type: "ADD",
      trip: {
        id: `${trip.country}-${trip.start}-${Date.now()}`,
        country: trip.country,
        start: trip.start,
        end: trip.end,
        daily: trip.daily,
      },
    });
  }

  async function handleCopy() {
    const url = `${window.location.origin}/trip${encodeTrip(trip)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard unavailable
    }
  }

  const ratesData = blocks?.rates?.data;
  const budget =
    ratesData && ratesData.code && ratesData.rates
      ? tripBudget({
          dailyLocal: trip.daily,
          days: dates.length,
          code: ratesData.code,
          rates: ratesData.rates,
        })
      : null;

  return (
    <div className="stack">
      <section className="card trip-header">
        <div className="trip-title">
          {countryObj.cca2 && (
            <img
              src={flagUrl(countryObj.cca2)}
              alt={`Флаг ${countryDisplayName(countryObj)}`}
              className="flag"
            />
          )}
          <div>
            <h1>{countryDisplayName(countryObj)}</h1>
            <p className="muted">
              {trip.start} — {trip.end} ({dates.length} дн.) · Столица:{" "}
              {countryObj.capital?.[0] || "не указана"}
            </p>
          </div>
        </div>

        <div className="actions">
          <button
            type="button"
            className="btn primary"
            onClick={handleSave}
            disabled={isSaved}
          >
            {isSaved ? "Сохранено ✓" : "Сохранить поездку"}
          </button>
          <button type="button" className="btn" onClick={handleCopy}>
            {copied ? "Ссылка скопирована ✓" : "Скопировать ссылку"}
          </button>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Маршрут по суше</h2>
          <p className="big-stat">{routeLabel(routePath)}</p>
          {routePath && routePath.length > 1 && (
            <p className="muted">{routePath.join(" → ")}</p>
          )}
        </section>

        <section className="card">
          <h2>Бюджет</h2>
          {loading && !blocks && <p className="muted">Загрузка курсов валют...</p>}
          {blocks?.rates?.status === "error" && (
            <div className="alert error">{blocks.rates.error}</div>
          )}
          {blocks?.rates?.status === "ok" && !ratesData.code && (
            <div className="alert warn">У страны не указана валюта.</div>
          )}
          {blocks?.rates?.status === "ok" && ratesData.code && !budget && (
            <div className="alert warn">
              Курс для {ratesData.code} к тенге не найден.
            </div>
          )}
          {budget && (
            <div>
              <p className="big-stat">
                {budget.totalKzt.toLocaleString("ru-RU")} ₸
              </p>
              <p className="muted">
                {trip.daily} {ratesData.code}/день × {dates.length} дн. ={" "}
                {budget.totalLocal.toLocaleString("ru-RU")} {ratesData.code}
              </p>
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <h2>Погода в столице</h2>
        {loading && !blocks && <p className="muted">Загрузка прогноза...</p>}
        {blocks?.weather?.status === "error" && (
          <div className="alert error">{blocks.weather.error}</div>
        )}
        {blocks?.weather?.status === "ok" && (
          <div className="forecast-list">
            {blocks.weather.data.forecastDays.map((day) => (
              <div key={day.date} className="forecast-item">
                <strong>{day.date}</strong>
                <span>{day.temperature_2m_max ?? "—"} °C</span>
                <span>Осадки: {day.precipitation_probability_max ?? "—"}%</span>
                <span>Ветер: {day.wind_speed_10m_max ?? "—"} км/ч</span>
                <span className="badge">Оценка: {day.score}/100</span>
              </div>
            ))}
            {blocks.weather.data.beyondDates.map((date) => (
              <div key={date} className="forecast-item muted">
                <strong>{date}</strong>
                <span>прогноза пока нет</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Чек-лист вещей</h2>
        <ul className="list">
          {packingChecklist(blocks?.weather?.data?.forecastDays || []).map((item) => (
            <li key={item.id}>
              <strong>{item.label}</strong>{" "}
              <span className="muted">({item.reason})</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Праздники в стране</h2>
        {loading && !blocks && <p className="muted">Загрузка праздников...</p>}
        {blocks?.holidays?.status === "error" && (
          <div className="alert error">{blocks.holidays.error}</div>
        )}
        {blocks?.holidays?.status === "ok" && !blocks.holidays.data.supported && (
          <p className="muted">
            Для этой страны нет данных о праздниках в сервисе Nager.Date.
          </p>
        )}
        {blocks?.holidays?.status === "ok" &&
          blocks.holidays.data.supported &&
          blocks.holidays.data.items.length === 0 && (
            <p className="muted">На выбранные даты государственных праздников нет.</p>
          )}
        {blocks?.holidays?.status === "ok" &&
          blocks.holidays.data.items.length > 0 && (
            <ul className="list">
              {blocks.holidays.data.items.map((h) => (
                <li key={h.date}>
                  <strong>{h.date}</strong> — {h.name}
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  );
}
