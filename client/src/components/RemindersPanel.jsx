export function RemindersPanel({
  open,
  onClose,
  urgentTasks,
  notificationPermission,
  onRequestPermission,
  onEditTask
}) {
  if (!open) return null;

  const supportsNotifications =
    typeof window !== "undefined" && "Notification" in window;

  return (
    <aside className="reminders-panel" aria-label="Due task reminders">
      <div className="reminders-card">
        <div className="timer-head">
          <div>
            <h3>Reminders</h3>
            <p className="timer-meta mono">
              {urgentTasks.length}{" "}
              {urgentTasks.length === 1 ? "task needs attention" : "tasks need attention"}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={onClose}
            aria-label="Close reminders"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {supportsNotifications && (
          <div className="notif-permission-box">
            {notificationPermission === "granted" ? (
              <span className="notif-enabled">
                Browser alerts enabled (once daily summary)
              </span>
            ) : notificationPermission === "denied" ? (
              <span className="notif-muted">
                Browser notifications are blocked in site settings.
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onRequestPermission}
              >
                Enable Browser Notifications
              </button>
            )}
          </div>
        )}

        {urgentTasks.length === 0 ? (
          <p className="reminders-empty">
            All caught up! No overdue or due-today tasks right now.
          </p>
        ) : (
          <ul className="reminders-list">
            {urgentTasks.map((item) => (
              <li key={item._id}>
                <button
                  type="button"
                  className={`reminder-item ${item.isOverdue ? "is-overdue" : "is-today"}`}
                  onClick={() => {
                    onEditTask(item);
                    onClose();
                  }}
                >
                  <div className="reminder-item-top">
                    <span className={`badge ${item.isOverdue ? "priority-high" : "priority-medium"}`}>
                      {item.isOverdue ? "Overdue" : "Due today"}
                    </span>
                    {item.course && <span className="mono reminder-course">{item.course}</span>}
                  </div>
                  <strong className="reminder-title">{item.title}</strong>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
