import { useState } from "react";
import Slides from "./Slides.jsx";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL;
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const CURRENT_YEAR = new Date().getFullYear();
const CURRENT_MONTH = new Date().getMonth() + 1;

export default function App() {
  const [username, setUsername] = useState("");
  const [year, setYear] = useState(CURRENT_YEAR);
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    if (!API_URL) {
      setError("The API server is not configured. Set VITE_API_URL and restart the app.");
      setLoading(false);
      return;
    }

    try {
      const url = `${API_URL}/api/wrapped/${encodeURIComponent(username.trim())}/${year}/${month}`;
      const response = await fetch(url);

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || "Could not create your Wrapped. Please try again.");
      }

      setStats(await response.json());
    } catch (requestError) {
      setError(requestError.message === "Failed to fetch"
        ? "Could not reach the server. Check that the API is running and try again."
        : requestError.message);
    } finally {
      setLoading(false);
    }
  }

  if (stats) {
    return <Slides stats={stats} onBack={() => setStats(null)} />;
  }

  return (
    <main className="home">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="Chess Wrapped home">
          <span className="wordmark-icon" aria-hidden="true">♞</span>
          CHESS<span>WRAPPED</span>
        </a>
        <span className="topbar-note">YOUR YEAR, IN MOVES</span>
      </header>

      <section className="hero-panel" aria-labelledby="page-title">
        <div className="hero-copy">
          <p className="eyebrow"><span /> YOUR MONTH ON THE BOARD</p>
          <h1 id="page-title">Every game<br />has a <span>story.</span></h1>
          <p className="intro">
            Turn your Chess.com games into a recap worth replaying.
            Pick a month, enter your username, and see how you played.
          </p>
          <form className="wrapped-form" onSubmit={handleSubmit}>
            <label htmlFor="username">Chess.com username</label>
            <input
              id="username"
              autoComplete="username"
              placeholder="Your username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
            <div className="form-row">
              <div className="field">
                <label htmlFor="month">Month</label>
                <select
                  id="month"
                  value={month}
                  onChange={(event) => setMonth(Number(event.target.value))}
                >
                  {MONTHS.map((name, index) => (
                    <option key={name} value={index + 1}>{name}</option>
                  ))}
                </select>
              </div>
              <div className="field year-field">
                <label htmlFor="year">Year</label>
                <input
                  id="year"
                  type="number"
                  min="2007"
                  max={CURRENT_YEAR}
                  value={year}
                  onChange={(event) => setYear(Number(event.target.value))}
                  required
                />
              </div>
            </div>
            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? "Gathering your games..." : "Build my Wrapped"}
              {!loading && <span aria-hidden="true">↗</span>}
            </button>
            {loading && (
              <p className="form-note" role="status">
                Fetching your games. This can take up to a minute if the server is waking up.
              </p>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
          </form>
        </div>

        <aside className="hero-art" aria-label="Chess Wrapped preview">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="chess-piece" aria-hidden="true">♞</div>
          <div className="preview-card">
            <span className="preview-label">YOUR MONTH IN CHESS</span>
            <strong>Make every<br />move count.</strong>
            <span className="preview-spark">✳</span>
          </div>
          <div className="floating-note note-top">01 <span>THE OPENING</span></div>
          <div className="floating-note note-bottom">♟ <span>YOUR STORY AWAITS</span></div>
        </aside>
      </section>

      <footer className="home-footer">
        <span>MADE FOR THE LOVE OF THE GAME</span>
        <span>♟ &nbsp; ONE MONTH. ALL YOUR MOVES.</span>
      </footer>
    </main>
  );
}
