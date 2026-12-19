import { createContext, useContext, useEffect, useRef, useState } from "react";
import "./Slides.css";
import { createElectronicLoop } from "./electronicLoop.js";
import html2canvas from "html2canvas";
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function formatDate(iso) {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// A number that counts up from 0
// When true, numbers show their final value immediately (used for the saved images)
const InstantContext = createContext(false);

function CountUp({ to, duration = 1200, decimals = 0 }) {
  const instant = useContext(InstantContext);
  const [value, setValue] = useState(instant ? to : 0);

  useEffect(() => {
    if (instant) return;

    let frame;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(to * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, duration, instant]);

  return <>{value.toFixed(decimals)}</>;
}

function buildSlides(stats) {
  const slides = [];

  slides.push({
    theme: "blue",
    content: (
      <>
        <p className="small">You played</p>
        <div className="big"><CountUp to={stats.totalGames} /></div>
        <p>games</p>
        <p className="detail">
          {stats.wins} wins · {stats.losses} losses · {stats.draws} draws
        </p>
      </>
    ),
  });

  slides.push({
    theme: "purple",
    content: (
      <>
        <p className="small">Your win rate</p>
        <div className="big">
          <CountUp to={stats.winRate} decimals={Number.isInteger(stats.winRate) ? 0 : 1} />%
        </div>
        <p className="detail">
          {stats.winRate >= 50
            ? "You won more than half of your games."
            : "Every loss is a lesson."}
        </p>
      </>
    ),
  });

  slides.push({
    theme: "orange",
    content: (
      <>
        <p className="small">Your ratings</p>
        {stats.byTimeClass.map((t) => {
          const diff = t.endRating - t.startRating;
          return (
            <div className="row" key={t.timeClass}>
              <strong>{capitalize(t.timeClass)}</strong>
              <span>
                {t.startRating} → {t.endRating} ({diff >= 0 ? "+" : ""}{diff})
              </span>
            </div>
          );
        })}
      </>
    ),
  });

  if (stats.topOpenings.length > 0) {
    slides.push({
      theme: "pink",
      content: (
        <>
          <p className="small">Your top openings</p>
          {stats.topOpenings.map((o, i) => (
            <div className="row" key={o.name}>
              <strong>{i + 1}. {o.name}</strong>
              <span>{o.games} games</span>
            </div>
          ))}
        </>
      ),
    });
  }

  if (stats.longestWinStreak > 0) {
    slides.push({
      theme: "red",
      content: (
        <>
          <p className="small">Your longest win streak</p>
          <div className="big"><CountUp to={stats.longestWinStreak} /></div>
          <p>{stats.longestWinStreak === 1 ? "win" : "wins in a row"}</p>
        </>
      ),
    });
  }

  if (stats.busiestDay) {
    slides.push({
      theme: "teal",
      content: (
        <>
          <p className="small">Your busiest day</p>
          <div className="mid">{formatDate(stats.busiestDay.date)}</div>
          <p>{stats.busiestDay.games} games</p>
        </>
      ),
    });
  }

  if (stats.biggestWin) {
    slides.push({
      theme: "gold",
      content: (
        <>
          <p className="small">Your biggest win</p>
          <div className="mid">{stats.biggestWin.opponent}</div>
          <p>rated {stats.biggestWin.opponentRating}</p>
        </>
      ),
    });
  }

  if (stats.mostPlayedOpponent && stats.mostPlayedOpponent.games >= 2) {
    slides.push({
      theme: "blue",
      content: (
        <>
          <p className="small">Your most frequent opponent</p>
          <div className="mid">{stats.mostPlayedOpponent.username}</div>
          <p>{stats.mostPlayedOpponent.games} games</p>
        </>
      ),
    });
  }

  return slides;
}

async function capture(node, filename) {
  if (!node) {
    throw new Error("The slide is not ready to save. Please try again.");
  }

  const canvas = await html2canvas(node, { scale: 3, backgroundColor: null });
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export default function Slides({ stats, onBack }) {
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const musicRef = useRef(null);
  const exportRefs = useRef([]);
  const [audioError, setAudioError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    musicRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => () => {
    musicRef.current?.stop();
    musicRef.current = null;
  }, []);

  if (stats.totalGames === 0) {
    return (
      <div className="stage">
        <p>
          No games found for {stats.username} in {MONTHS[stats.month - 1]} {stats.year}.
        </p>
        <button onClick={onBack}>Try again</button>
      </div>
    );
  }

  const slides = buildSlides(stats);
  const slide = slides[index];
  const last = slides.length - 1;

  async function start() {
    try {
      if (!window.AudioContext) {
        throw new Error("Audio is not supported in this browser.");
      }

      const context = new window.AudioContext();
      await context.resume();
      musicRef.current = createElectronicLoop(context);
    } catch (error) {
      setAudioError(error instanceof Error ? error.message : "Audio could not be started.");
    }
    setStarted(true);
  }

  const next = () => setIndex((i) => Math.min(i + 1, last));
  const prev = () => setIndex((i) => Math.max(i - 1, 0));

  const filenameUser = String(stats.username).replace(/[^a-z0-9_-]+/gi, "-") || "player";

  async function saveCurrent() {
    setSaving(true);
    setSaveError("");
    try {
      await capture(exportRefs.current[index], `chess-wrapped-${filenameUser}-${index + 1}.png`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save this slide.");
    } finally {
      setSaving(false);
    }
  }

  async function saveAll() {
    setSaving(true);
    setSaveError("");
    try {
      for (let i = 0; i < slides.length; i += 1) {
        await capture(exportRefs.current[i], `chess-wrapped-${filenameUser}-${i + 1}.png`);
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save all slides.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stage">
      {!started ? (
        <div className="story">
          <div className="slide green">
            <p className="small">{stats.username}</p>
            <h1>Your {MONTHS[stats.month - 1]} {stats.year}</h1>
            <h2>Chess Wrapped</h2>
            <button className="start" onClick={start}>Tap to start ▶</button>
          </div>
        </div>
      ) : (
        <>
          <div className="story">
            <div className="bars">
              {slides.map((_, i) => (
                <div
                  key={i}
                  className={`bar ${i < index ? "done" : i === index ? "active" : ""}`}
                >
                  <span onAnimationEnd={i === index && i < last ? next : undefined} />
                </div>
              ))}
            </div>

            <button className="mute" onClick={() => setMuted((m) => !m)}>
              {muted ? "🔇" : "🔊"}
            </button>

            <div className={`slide ${slide.theme}`} key={index}>
              {slide.content}
            </div>

            <div className="tap left" onClick={prev} />
            <div className="tap right" onClick={next} />
          </div>
          <p className="hint">Tap the right side for next, the left side for back</p>
          <div className="save">
            <button onClick={saveCurrent} disabled={saving}>
              {saving ? "Saving..." : "Save this slide"}
            </button>
            <button onClick={saveAll} disabled={saving}>Save all slides</button>
          </div>
          {saveError && <p className="save-error" role="alert">{saveError}</p>}

          <InstantContext.Provider value={true}>
            <div className="export" aria-hidden="true">
              {slides.map((savedSlide, i) => (
                <div
                  className="export-item"
                  key={i}
                  ref={(element) => { exportRefs.current[i] = element; }}
                >
                  <div className={`slide capture ${savedSlide.theme}`}>{savedSlide.content}</div>
                </div>
              ))}
            </div>
          </InstantContext.Provider>
        </>
      )}

      {audioError && <p className="audio-error" role="status">{audioError}</p>}
      <button className="link" onClick={onBack}>Try another username</button>
    </div>
  );
}