export function AnalyticsView({ stats, onAddTask }) {
  const total = stats.total || 0;
  const completed = stats.completed || 0;
  const overdue = stats.overdue || 0;
  const onTrackPending = Math.max(0, (stats.pending || 0) - overdue);

  const byCourse = Array.isArray(stats.byCourse) ? stats.byCourse : [];
  const byCategory = Array.isArray(stats.byCategory) ? stats.byCategory : [];
  const byPriority = Array.isArray(stats.byPriority) ? stats.byPriority : [];
  const activity = Array.isArray(stats.completedLast7Days) ? stats.completedLast7Days : [];
  const subtasks = stats.subtasks || { total: 0, completed: 0 };

  if (total === 0) {
    return (
      <div className="empty-state">
        <h3>No analytics yet</h3>
        <p>Add a few study tasks and courses to see your progress charts here.</p>
        <button type="button" className="btn btn-primary" onClick={() => onAddTask()}>
          Add First Task
        </button>
      </div>
    );
  }

  // SVG Donut ring geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const completedLen = (completed / total) * circumference;
  const pendingLen = (onTrackPending / total) * circumference;
  const overdueLen = (overdue / total) * circumference;
  const completionPct = Math.round((completed / total) * 100);
  const subPct = subtasks.total > 0 ? Math.round((subtasks.completed / subtasks.total) * 100) : 0;

  const maxActivity = Math.max(1, ...activity.map((d) => d.count));
  const maxCategory = Math.max(1, ...byCategory.map((c) => c.count));

  return (
    <section className="analytics-grid" aria-label="Study analytics and charts">
      {/* Completion Overview Donut */}
      <article className="analytics-card">
        <div className="analytics-card-head">
          <h3>Completion Overview</h3>
          <span className="mono analytics-meta">{total} total</span>
        </div>

        <div className="donut-layout">
          <div className="donut-wrap">
            <svg viewBox="0 0 140 140" className="donut-svg" aria-hidden="true">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                strokeWidth="16"
                className="donut-track"
              />
              {completed > 0 && (
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  strokeWidth="16"
                  className="donut-seg seg-completed"
                  strokeDasharray={`${completedLen} ${circumference}`}
                  strokeDashoffset={0}
                  transform="rotate(-90 70 70)"
                />
              )}
              {onTrackPending > 0 && (
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  strokeWidth="16"
                  className="donut-seg seg-pending"
                  strokeDasharray={`${pendingLen} ${circumference}`}
                  strokeDashoffset={-completedLen}
                  transform="rotate(-90 70 70)"
                />
              )}
              {overdue > 0 && (
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  strokeWidth="16"
                  className="donut-seg seg-overdue"
                  strokeDasharray={`${overdueLen} ${circumference}`}
                  strokeDashoffset={-(completedLen + pendingLen)}
                  transform="rotate(-90 70 70)"
                />
              )}
            </svg>
            <div className="donut-center">
              <strong className="donut-pct">{completionPct}%</strong>
              <span>done</span>
            </div>
          </div>

          <ul className="donut-legend">
            <li>
              <span className="legend-dot seg-completed" aria-hidden="true" />
              <span>Completed</span>
              <strong className="mono">{completed}</strong>
            </li>
            <li>
              <span className="legend-dot seg-pending" aria-hidden="true" />
              <span>Pending</span>
              <strong className="mono">{onTrackPending}</strong>
            </li>
            <li>
              <span className="legend-dot seg-overdue" aria-hidden="true" />
              <span>Overdue</span>
              <strong className="mono">{overdue}</strong>
            </li>
            <li className="legend-divider">
              <span>Checklist Steps</span>
              <strong className="mono">
                {subtasks.completed}/{subtasks.total} ({subPct}%)
              </strong>
            </li>
          </ul>
        </div>
      </article>

      {/* Last 7 Days Completed */}
      <article className="analytics-card">
        <div className="analytics-card-head">
          <h3>Last 7 Days Activity</h3>
          <span className="mono analytics-meta">
            {activity.reduce((sum, d) => sum + d.count, 0)} completed
          </span>
        </div>

        <div className="activity-chart" role="img" aria-label="Tasks completed over the last 7 days">
          {activity.map((day) => {
            const pct = Math.round((day.count / maxActivity) * 100);
            return (
              <div key={day.date} className="activity-col">
                <span className="activity-count mono">{day.count}</span>
                <div className="activity-track">
                  <div
                    className={`activity-bar ${day.count === 0 ? "is-empty" : ""}`}
                    style={{ height: day.count === 0 ? "4px" : `${Math.max(12, pct)}%` }}
                  />
                </div>
                <span className="activity-label">{day.label}</span>
              </div>
            );
          })}
        </div>
      </article>

      {/* Course / Subject Breakdown */}
      <article className="analytics-card analytics-card-wide">
        <div className="analytics-card-head">
          <h3>Course &amp; Subject Breakdown</h3>
          <span className="mono analytics-meta">{byCourse.length} subjects</span>
        </div>

        <ul className="bar-list">
          {byCourse.map((item) => {
            const pct = item.total > 0 ? Math.round((item.completed / item.total) * 100) : 0;
            return (
              <li key={item.course} className="bar-row">
                <div className="bar-row-head">
                  <div className="bar-row-title">
                    <strong className={item.course === "General" ? "" : "mono"}>
                      {item.course}
                    </strong>
                    {item.overdue > 0 && (
                      <span className="badge priority-high">
                        {item.overdue} overdue
                      </span>
                    )}
                  </div>
                  <span className="mono bar-row-meta">
                    {item.completed}/{item.total} ({pct}%)
                  </span>
                </div>
                <div className="analytics-bar-track">
                  <div className="analytics-bar-fill fill-success" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </article>

      {/* By Category */}
      <article className="analytics-card">
        <div className="analytics-card-head">
          <h3>By Category</h3>
          <span className="mono analytics-meta">{byCategory.length} active</span>
        </div>

        <ul className="bar-list">
          {byCategory.map((item) => {
            const widthPct = Math.round((item.count / maxCategory) * 100);
            return (
              <li key={item.category} className="bar-row">
                <div className="bar-row-head">
                  <strong>{item.category}</strong>
                  <span className="mono bar-row-meta">
                    {item.completed}/{item.count} done
                  </span>
                </div>
                <div className="analytics-bar-track">
                  <div className="analytics-bar-fill fill-accent" style={{ width: `${widthPct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </article>

      {/* By Priority */}
      <article className="analytics-card">
        <div className="analytics-card-head">
          <h3>By Priority</h3>
          <span className="mono analytics-meta">{total} tasks</span>
        </div>

        <div className="priority-stacked-bar" aria-hidden="true">
          {byPriority.map((item) => {
            if (item.count === 0) return null;
            const widthPct = (item.count / total) * 100;
            return (
              <div
                key={item.priority}
                className={`stacked-seg stacked-${item.priority}`}
                style={{ width: `${widthPct}%` }}
                title={`${item.priority}: ${item.count}`}
              />
            );
          })}
        </div>

        <ul className="priority-breakdown-list">
          {byPriority.map((item) => {
            const share = Math.round((item.count / total) * 100);
            return (
              <li key={item.priority}>
                <span className={`badge badge-priority priority-${item.priority}`}>
                  {item.priority}
                </span>
                <span className="priority-share mono">{share}%</span>
                <strong className="mono">{item.completed}/{item.count} done</strong>
              </li>
            );
          })}
        </ul>
      </article>
    </section>
  );
}
