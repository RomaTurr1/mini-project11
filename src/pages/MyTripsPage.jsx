import { useState } from "react";
import { Link } from "react-router-dom";
import { countryDisplayName, flagUrl } from "../api/countries.js";
import { useTrips } from "../context/TripsContext.jsx";
import { encodeTrip, tripDates } from "../lib/trip.js";

export default function MyTripsPage() {
  const { trips, dispatch, countries } = useTrips();
  const [copiedId, setCopiedId] = useState(null);

  async function handleCopy(trip) {
    const url = `${window.location.origin}/trip${encodeTrip(trip)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(trip.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="row-between">
          <h1>Мои поездки ({trips.length}/10)</h1>
          <Link to="/" className="btn primary">
            + Новая поездка
          </Link>
        </div>

        {trips.length === 0 ? (
          <p className="muted">
            Сохранённых поездок пока нет. Запланируйте поездку и нажмите «Сохранить поездку».
          </p>
        ) : (
          <div className="stack">
            {trips.map((trip) => {
              const countryObj = countries.find((c) => c.cca3 === trip.country);
              const days = tripDates(trip.start, trip.end)?.length ?? 0;
              return (
                <div key={trip.id} className="saved-card">
                  <div className="trip-title">
                    {countryObj?.cca2 && (
                      <img
                        src={flagUrl(countryObj.cca2)}
                        alt={trip.country}
                        className="flag-sm"
                      />
                    )}
                    <div>
                      <strong>
                        {countryObj ? countryDisplayName(countryObj) : trip.country}
                      </strong>
                      <div className="muted">
                        {trip.start} — {trip.end} ({days} дн.)
                      </div>
                    </div>
                  </div>

                  <div className="saved-controls">
                    <label className="inline-field">
                      <span>В день:</span>
                      <input
                        type="number"
                        min="0"
                        value={trip.daily}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val) && val >= 0) {
                            dispatch({ type: "SET_DAILY", id: trip.id, daily: val });
                          }
                        }}
                      />
                    </label>

                    <Link to={`/trip${encodeTrip(trip)}`} className="btn">
                      Открыть
                    </Link>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleCopy(trip)}
                    >
                      {copiedId === trip.id ? "Скопировано ✓" : "Скопировать ссылку"}
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => dispatch({ type: "REMOVE", id: trip.id })}
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
