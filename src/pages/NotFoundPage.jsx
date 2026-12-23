import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="card">
      <h1>404 — Страница не найдена</h1>
      <p className="muted">Такого маршрута в приложении нет.</p>
      <Link to="/" className="btn primary">
        На главную
      </Link>
    </section>
  );
}
