import { NavLink, Route, Routes } from "react-router-dom";
import "./App.css";
import { TripsProvider, useTrips } from "./context/TripsContext.jsx";
import MyTripsPage from "./pages/MyTripsPage.jsx";
import NewTripPage from "./pages/NewTripPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import TripPage from "./pages/TripPage.jsx";

function NavBar() {
  const { trips } = useTrips();
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <NavLink to="/" className="brand">
          ✈ Планировщик поездки
        </NavLink>
        <nav className="nav-links">
          <NavLink to="/" end>
            Новая поездка
          </NavLink>
          <NavLink to="/trips">Мои поездки ({trips.length})</NavLink>
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <TripsProvider>
      <div className="app-shell">
        <NavBar />
        <main className="container main-content">
          <Routes>
            <Route path="/" element={<NewTripPage />} />
            <Route path="/trip" element={<TripPage />} />
            <Route path="/trips" element={<MyTripsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </TripsProvider>
  );
}
