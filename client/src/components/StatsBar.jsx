export function StatsBar({ stats }) {
  const completionPct =
    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <section className="stats-section" aria-label="Study task summary">
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Tasks</span>
          <strong className="stat-value">{stats.total}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Pending</span>
          <strong className="stat-value">{stats.pending}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Due This Week</span>
          <strong className="stat-value stat-accent">{stats.dueThisWeek}</strong>
        </div>
        <div className={`stat-card ${stats.overdue > 0 ? "stat-card-danger" : ""}`}>
          <span className="stat-label">Overdue</span>
          <strong className="stat-value">{stats.overdue}</strong>
        </div>
        <div className="stat-card stat-card-success">
          <span className="stat-label">Completed</span>
          <strong className="stat-value">{stats.completed}</strong>
        </div>
      </div>

      <div className="progress-card">
        <div className="progress-head">
          <span>Overall Progress</span>
          <span className="mono">{completionPct}% done</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-fill" style={{ width: `${completionPct}%` }} />
        </div>
      </div>
    </section>
  );
}
