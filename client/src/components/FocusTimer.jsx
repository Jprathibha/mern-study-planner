import { useEffect, useRef, useState } from "react";

const MODES = {
  focus: { label: "Focus", seconds: 25 * 60 },
  short: { label: "Short Break", seconds: 5 * 60 },
  long: { label: "Long Break", seconds: 15 * 60 }
};

const STORAGE_KEY = "studyflow-pomodoro-sessions";

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function loadTodaySessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return parsed.date === getTodayKey() ? Number(parsed.count) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveTodaySessions(count) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: getTodayKey(), count }));
  } catch {}
}

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // soft C5-E5-G5 chord
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.75);
    });
  } catch {}
}

export function FocusTimer({ open, onClose, tasks, onStatusChange }) {
  const [mode, setMode] = useState("focus");
  const [secondsLeft, setSecondsLeft] = useState(MODES.focus.seconds);
  const [running, setRunning] = useState(false);
  const [sessionsToday, setSessionsToday] = useState(loadTodaySessions);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [notice, setNotice] = useState("");
  const originalTitleRef = useRef(document.title);

  const pendingTasks = tasks.filter((t) => !t.completed);
  const totalSeconds = MODES[mode].seconds;
  const progress = 1 - secondsLeft / totalSeconds;
  const ringRadius = 58;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const dashOffset = ringCircumference * (1 - progress);

  // Sync compact status back to header pill & document title
  useEffect(() => {
    const clock = formatClock(secondsLeft);
    onStatusChange?.({
      clock,
      running,
      modeLabel: MODES[mode].label,
      isModified: secondsLeft !== totalSeconds
    });

    if (running) {
      document.title = `${clock} · ${MODES[mode].label} — StudyFlow`;
    } else {
      document.title = originalTitleRef.current;
    }

    return () => {
      document.title = originalTitleRef.current;
    };
  }, [secondsLeft, running, mode, totalSeconds, onStatusChange]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          playGentleChime();

          if (mode === "focus") {
            setSessionsToday((count) => {
              const next = count + 1;
              saveTodaySessions(next);
              return next;
            });
            setNotice("Focus session complete! Take a short break.");
          } else {
            setNotice("Break finished! Ready for your next focus session?");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode]);

  const switchMode = (nextMode) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(MODES[nextMode].seconds);
    setNotice("");
  };

  const handleToggleRun = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(totalSeconds);
    }
    setNotice("");
    setRunning((prev) => !prev);
  };

  const handleReset = () => {
    setRunning(false);
    setSecondsLeft(totalSeconds);
    setNotice("");
  };

  return (
    <aside
      className={`focus-timer-panel ${open ? "is-open" : ""}`}
      aria-label="Study focus timer"
      aria-hidden={!open}
    >
      <div className="timer-card">
        <div className="timer-head">
          <div>
            <h3>Focus Timer</h3>
            <p className="timer-meta mono">
              {sessionsToday} {sessionsToday === 1 ? "session" : "sessions"} today
            </p>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={onClose}
            aria-label="Minimize focus timer"
            title="Minimize (timer keeps running)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="timer-modes" role="tablist" aria-label="Timer mode">
          {Object.entries(MODES).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              className={`pill-btn timer-mode-btn ${mode === key ? "active" : ""}`}
              onClick={() => switchMode(key)}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        <div className="timer-ring-wrap">
          <svg className="timer-ring" viewBox="0 0 140 140" aria-hidden="true">
            <circle
              className="timer-ring-track"
              cx="70"
              cy="70"
              r={ringRadius}
              fill="none"
              strokeWidth="8"
            />
            <circle
              className={`timer-ring-fill ${mode !== "focus" ? "is-break" : ""}`}
              cx="70"
              cy="70"
              r={ringRadius}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 70 70)"
            />
          </svg>
          <div className="timer-readout">
            <span className="timer-clock mono">{formatClock(secondsLeft)}</span>
            <span className="timer-mode-label">{MODES[mode].label}</span>
          </div>
        </div>

        {notice && (
          <div className="timer-notice" role="status" aria-live="polite">
            {notice}
          </div>
        )}

        <div className="timer-task-select field">
          <label htmlFor="focus-task-select">Working on (optional)</label>
          <select
            id="focus-task-select"
            value={selectedTaskId}
            onChange={(e) => setSelectedTaskId(e.target.value)}
          >
            <option value="">No specific task</option>
            {pendingTasks.map((task) => (
              <option key={task._id} value={task._id}>
                {task.course ? `[${task.course}] ` : ""}
                {task.title}
              </option>
            ))}
          </select>
        </div>

        <div className="timer-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleToggleRun}
          >
            {running ? "Pause" : secondsLeft === 0 ? "Restart" : "Start"}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReset}
          >
            Reset
          </button>
        </div>
      </div>
    </aside>
  );
}
