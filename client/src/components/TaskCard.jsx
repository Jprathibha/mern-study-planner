import { useState } from "react";

function formatDueInfo(dueDate, completed) {
  if (!dueDate) return { label: "No deadline", state: "none" };

  const target = new Date(dueDate);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diffDays = Math.round((targetStart - todayStart) / (1000 * 60 * 60 * 24));

  const formatted = target.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: target.getFullYear() !== now.getFullYear() ? "numeric" : undefined
  });

  if (completed) return { label: `Due ${formatted}`, state: "done" };
  if (diffDays < 0) {
    return {
      label: `Overdue ${Math.abs(diffDays)}d · ${formatted}`,
      state: "overdue"
    };
  }
  if (diffDays === 0) return { label: `Due today · ${formatted}`, state: "today" };
  if (diffDays === 1) return { label: `Due tomorrow · ${formatted}`, state: "soon" };
  if (diffDays <= 3) return { label: `In ${diffDays}d · ${formatted}`, state: "soon" };
  return { label: formatted, state: "normal" };
}

export function TaskCard({ task, onToggleComplete, onToggleSubtask, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const due = formatDueInfo(task.dueDate, task.completed);
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const doneCount = subtasks.filter((s) => s.completed).length;
  const subPct = subtasks.length > 0 ? Math.round((doneCount / subtasks.length) * 100) : 0;

  return (
    <article className={`task-card ${task.completed ? "is-completed" : ""} due-${due.state}`}>
      <div className="task-card-top">
        <label className="check-wrap">
          <input
            type="checkbox"
            checked={task.completed}
            onChange={() => onToggleComplete(task)}
            aria-label={`Mark "${task.title}" as ${task.completed ? "pending" : "completed"}`}
          />
          <span className="checkmark" aria-hidden="true">
            {task.completed && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            )}
          </span>
        </label>

        <div className="task-badges">
          <span className="badge badge-category">{task.category}</span>
          {task.course && <span className="badge badge-course mono">{task.course}</span>}
          <span className={`badge badge-priority priority-${task.priority}`}>
            {task.priority}
          </span>
        </div>

        <div className="task-actions">
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => onEdit(task)}
            aria-label={`Edit "${task.title}"`}
            title="Edit task"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-sm icon-btn-danger"
            onClick={() => onDelete(task)}
            aria-label={`Delete "${task.title}"`}
            title="Delete task"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="m19 6-1 14H6L5 6" />
            </svg>
          </button>
        </div>
      </div>

      <h3 className="task-title">{task.title}</h3>
      {task.description && <p className="task-desc">{task.description}</p>}

      {subtasks.length > 0 && (
        <div className="card-subtasks">
          <button
            type="button"
            className="subtask-toggle-btn"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span className="subtask-summary">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 11 3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
              <span>Checklist</span>
              <span className="mono">{doneCount}/{subtasks.length}</span>
            </span>
            <span className="subtask-chevron" aria-hidden="true">
              {expanded ? "▲" : "▼"}
            </span>
          </button>

          <div className="subtask-progress-track" aria-hidden="true">
            <div className="subtask-progress-fill" style={{ width: `${subPct}%` }} />
          </div>

          {expanded && (
            <ul className="card-subtask-list">
              {subtasks.map((sub) => (
                <li key={sub._id}>
                  <label className="subtask-check-label">
                    <input
                      type="checkbox"
                      checked={Boolean(sub.completed)}
                      onChange={() => onToggleSubtask(task._id, sub._id, !sub.completed)}
                    />
                    <span className={sub.completed ? "subtask-done" : ""}>
                      {sub.title}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="task-footer">
        <span className={`due-chip due-chip-${due.state}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="18" height="18" x="3" y="4" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          {due.label}
        </span>

        {task.recurrence && task.recurrence !== "none" && (
          <span className="badge badge-recur" title={`Repeats ${task.recurrence}`}>
            ↻ {task.recurrence}
          </span>
        )}
      </div>
    </article>
  );
}
