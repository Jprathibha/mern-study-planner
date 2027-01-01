export function Header({
  theme,
  onToggleTheme,
  onNewTask,
  timerOpen,
  timerStatus,
  onToggleTimer,
  remindersOpen,
  reminderCount,
  onToggleReminders,
  user,
  onOpenProfile,
  bgPickerOpen,
  onToggleBgPicker
}) {
  const initials = (user?.name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">SF</span>
          <div>
            <h1 className="brand-name">StudyFlow</h1>
            <p className="brand-sub">MERN Task &amp; Study Planner</p>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className={`timer-header-btn ${timerStatus?.running ? "is-running" : ""} ${
              timerOpen ? "is-active" : ""
            }`}
            onClick={onToggleTimer}
            aria-expanded={timerOpen}
            title="Toggle Pomodoro Focus Timer"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2.5 1.5M9 2h6M12 2v3" />
            </svg>
            <span className="mono">
              {timerStatus?.running || timerStatus?.isModified
                ? timerStatus.clock
                : "Focus"}
            </span>
          </button>

          <button
            type="button"
            className={`icon-btn reminders-bell-btn ${remindersOpen ? "is-active" : ""}`}
            onClick={onToggleReminders}
            aria-expanded={remindersOpen}
            aria-label={`Reminders (${reminderCount} urgent)`}
            title="Due today & overdue reminders"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
            {reminderCount > 0 && (
              <span className="bell-badge mono">{reminderCount > 9 ? "9+" : reminderCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`icon-btn ${bgPickerOpen ? "is-active-icon" : ""}`}
            onClick={onToggleBgPicker}
            aria-expanded={bgPickerOpen}
            aria-label="Appearance settings"
            title="Background & text size"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect width="18" height="18" x="3" y="3" rx="3" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
            </svg>
          </button>

          <button
            type="button"
            className="icon-btn"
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

          <button type="button" className="btn btn-primary" onClick={onNewTask}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Task
          </button>

          {user && (
            <button
              type="button"
              className="user-pill-btn"
              onClick={onOpenProfile}
              title={`Open profile (${user.name})`}
              aria-label={`Open profile for ${user.name}`}
            >
              <span className="user-avatar" aria-hidden="true">
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="user-avatar-img" />
                ) : (
                  initials
                )}
              </span>
              <span className="user-logout-label">{user.name.split(" ")[0]}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
