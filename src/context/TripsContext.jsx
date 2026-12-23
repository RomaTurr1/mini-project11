import { createContext, useContext, useEffect, useReducer, useState } from "react";
import { fetchCountries } from "../api/countries.js";
import { initialTrips, tripsReducer } from "../lib/trip.js";

const STORAGE_KEY = "trip:saved:v1";
const TripsContext = createContext(null);

function loadInitialTrips() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialTrips;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.trips)) {
      return { trips: parsed.trips };
    }
  } catch {
    // Ignore storage read errors
  }
  return initialTrips;
}

export function TripsProvider({ children }) {
  const [state, dispatch] = useReducer(tripsReducer, undefined, loadInitialTrips);
  const [countries, setCountries] = useState([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [countriesError, setCountriesError] = useState(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write errors
    }
  }, [state]);

  useEffect(() => {
    let active = true;
    fetchCountries()
      .then((list) => {
        if (!active) return;
        setCountries(list);
        setCountriesError(null);
      })
      .catch((err) => {
        if (!active) return;
        setCountriesError(err?.message || "Не удалось загрузить страны");
      })
      .finally(() => {
        if (active) setCountriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <TripsContext.Provider
      value={{
        trips: state.trips,
        dispatch,
        countries,
        countriesLoading,
        countriesError,
      }}
    >
      {children}
    </TripsContext.Provider>
  );
}

export function useTrips() {
  const ctx = useContext(TripsContext);
  if (!ctx) throw new Error("useTrips must be used within TripsProvider");
  return ctx;
}
