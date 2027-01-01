import { useMemo, useState } from "react";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toDateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function getMonday(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Sun, 1 = Mon...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function buildWeekDays(anchor) {
  const start = getMonday(anchor);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

function buildMonthCells(anchor) {
  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const lastOfMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const start = getMonday(firstOfMonth);
  const endMonday = getMonday(lastOfMonth);
  const end = new Date(endMonday);
  end.setDate(endMonday.getDate() + 6);

  const cells = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    cells.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return cells;
}

export function CalendarView({
  mode, // "week" | "month"
  tasks,
  onEditTask,
  onToggleComplete,
  onAddTaskForDate
}) {
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const todayKey = toDateKey(new Date());

  const { tasksByDay, unscheduled } = useMemo(() => {
    const map = new Map();
    const noDue = [];
    tasks.forEach((task) => {
      if (!task.dueDate) {
        noDue.push(task);
        return;
      }
      const key = toDateKey(task.dueDate);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(task);
    });
    return { tasksByDay: map, unscheduled: noDue };
  }, [tasks]);

  const weekDays = useMemo(() => buildWeekDays(anchorDate), [anchorDate]);
  const monthCells = useMemo(() => buildMonthCells(anchorDate), [anchorDate]);

  const handlePrev = () => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (mode === "week") {
        next.setDate(next.getDate() - 7);
      } else {
        next.setMonth(next.getMonth() - 1, 1);
      }
      return next;
    });
  };

  const handleNext = () => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (mode === "week") {
        next.setDate(next.getDate() + 7);
      } else {
        next.setMonth(next.getMonth() + 1, 1);
      }
      return next;
    });
  };

  const handleToday = () => setAnchorDate(new Date());

  const headerLabel =
    mode === "week"
      ? `${weekDays[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${weekDays[6].toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric"
        })}`
      : anchorDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return (
    <section className="calendar-section" aria-label={`${mode} schedule view`}>
      <div className="calendar-toolbar">
        <h3 className="calendar-range">{headerLabel}</h3>
        <div className="calendar-nav">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handlePrev} aria-label={`Previous ${mode}`}>
            ← Prev
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleToday}>
            Today
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleNext} aria-label={`Next ${mode}`}>
            Next →
          </button>
        </div>
      </div>

      {mode === "week" ? (
        <div className="week-grid">
          {weekDays.map((day) => {
            const key = toDateKey(day);
            const dayTasks = tasksByDay.get(key) || [];
            const isToday = key === todayKey;

            return (
              <div key={key} className={`week-col ${isToday ? "is-today" : ""}`}>
                <div className="week-col-head">
                  <div>
                    <span className="week-day-name">
                      {day.toLocaleDateString(undefined, { weekday: "short" })}
                    </span>
                    <strong className="week-day-num mono">{day.getDate()}</strong>
                  </div>
                  <button
                    type="button"
                    className="cal-add-btn"
                    onClick={() => onAddTaskForDate(key)}
                    aria-label={`Add task due ${day.toDateString()}`}
                    title="Add task for this day"
                  >
                    +
                  </button>
                </div>

                <div className="week-col-body">
                  {dayTasks.length === 0 ? (
                    <span className="cal-empty">—</span>
                  ) : (
                    dayTasks.map((task) => (
                      <div
                        key={task._id}
                        className={`cal-task-card priority-border-${task.priority} ${
                          task.completed ? "is-completed" : ""
                        }`}
                      >
                        <button
                          type="button"
                          className="cal-task-check"
                          onClick={() => onToggleComplete(task)}
                          aria-label={`Mark "${task.title}" as ${
                            task.completed ? "pending" : "completed"
                          }`}
                        >
                          {task.completed ? "✓" : ""}
                        </button>
                        <button
                          type="button"
                          className="cal-task-main"
                          onClick={() => onEditTask(task)}
                        >
                          <span className="cal-task-title">{task.title}</span>
                          <span className="cal-task-meta">
                            {task.course || task.category}
                          </span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="month-scroll">
          <div className="month-grid">
            {DAY_NAMES.map((name) => (
              <div key={name} className="month-day-header">
                {name}
              </div>
            ))}

            {monthCells.map((day) => {
              const key = toDateKey(day);
              const dayTasks = tasksByDay.get(key) || [];
              const isToday = key === todayKey;
              const isOtherMonth = day.getMonth() !== anchorDate.getMonth();
              const visible = dayTasks.slice(0, 3);
              const overflow = dayTasks.length - visible.length;

              return (
                <div
                  key={key}
                  className={`month-cell ${isToday ? "is-today" : ""} ${
                    isOtherMonth ? "is-other-month" : ""
                  }`}
                >
                  <div className="month-cell-head">
                    <span className="month-day-num mono">{day.getDate()}</span>
                    <button
                      type="button"
                      className="cal-add-btn cal-add-btn-sm"
                      onClick={() => onAddTaskForDate(key)}
                      aria-label={`Add task due ${day.toDateString()}`}
                      title="Add task"
                    >
                      +
                    </button>
                  </div>

                  <div className="month-cell-tasks">
                    {visible.map((task) => (
                      <button
                        key={task._id}
                        type="button"
                        className={`month-task-pill priority-bg-${task.priority} ${
                          task.completed ? "is-completed" : ""
                        }`}
                        onClick={() => onEditTask(task)}
                        title={task.title}
                      >
                        {task.title}
                      </button>
                    ))}
                    {overflow > 0 && (
                      <span className="month-overflow mono">+{overflow} more</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {unscheduled.length > 0 && (
        <div className="unscheduled-box">
          <h4>No Deadline ({unscheduled.length})</h4>
          <div className="unscheduled-list">
            {unscheduled.map((task) => (
              <button
                key={task._id}
                type="button"
                className={`unscheduled-chip priority-border-${task.priority} ${
                  task.completed ? "is-completed" : ""
                }`}
                onClick={() => onEditTask(task)}
              >
                <span>{task.title}</span>
                {task.course && <span className="mono">{task.course}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
