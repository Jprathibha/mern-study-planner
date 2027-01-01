import { useState } from "react";
import { loginUser, registerUser } from "../api.js";

export function AuthScreen({ theme, onToggleTheme, onAuthenticated }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (mode === "register" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === "register"
          ? await registerUser({ name: name.trim(), email: trimmedEmail, password })
          : await loginUser({ email: trimmedEmail, password });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err.message || "Authentication failed.");
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <button
        type="button"
        className="icon-btn auth-theme-btn"
        onClick={onToggleTheme}
        aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        title="Toggle light/dark mode"
      >
        {theme === "dark" ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        )}
      </button>

      <main className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">SF</span>
          <div>
            <h1>StudyFlow</h1>
            <p>MERN Task &amp; Study Planner</p>
          </div>
        </div>

        <p className="auth-tagline">
          Keep your assignments, labs, schedules, focus timer, and study analytics in one calm space.
        </p>

        <div className="status-pills auth-tabs" role="tablist" aria-label="Account mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`pill-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`pill-btn ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          {error && <div className="alert alert-error" role="alert">{error}</div>}

          {mode === "register" && (
            <div className="field">
              <label htmlFor="auth-name">Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Janadhi Prathibha"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder={mode === "register" ? "At least 6 characters" : "Enter your password"}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
            {submitting
              ? mode === "register"
                ? "Creating account..."
                : "Signing in..."
              : mode === "register"
              ? "Create Account"
              : "Sign In"}
          </button>
        </form>
      </main>
    </div>
  );
}
