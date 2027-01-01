export const CATEGORIES = ["Assignment", "Exam", "Lab", "Project", "Reading", "Personal"];
export const PRIORITIES = ["low", "medium", "high"];
export const RECURRENCES = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" }
];

export function TaskFilters({ filters, onChange, onReset }) {
  const hasActiveFilters =
    filters.search ||
    filters.category !== "all" ||
    filters.status !== "all" ||
    filters.priority !== "all";

  return (
    <section className="filters-bar" aria-label="Filter and search tasks">
      <div className="status-pills" role="group" aria-label="Task status">
        {[
          { id: "all", label: "All" },
          { id: "pending", label: "Pending" },
          { id: "overdue", label: "Overdue" },
          { id: "completed", label: "Completed" }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={`pill-btn ${filters.status === item.id ? "active" : ""}`}
            onClick={() => onChange("status", item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="filters-controls">
        <div className="search-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            placeholder="Search title, course, notes..."
            value={filters.search}
            onChange={(e) => onChange("search", e.target.value)}
            aria-label="Search tasks"
          />
        </div>

        <select
          value={filters.category}
          onChange={(e) => onChange("category", e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <select
          value={filters.priority}
          onChange={(e) => onChange("priority", e.target.value)}
          aria-label="Filter by priority"
        >
          <option value="all">All priorities</option>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </select>

        <select
          value={filters.sort}
          onChange={(e) => onChange("sort", e.target.value)}
          aria-label="Sort tasks"
        >
          <option value="dueDate">Sort: Due date</option>
          <option value="priority">Sort: Priority</option>
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn-ghost" onClick={onReset}>
            Clear
          </button>
        )}
      </div>
    </section>
  );
}
