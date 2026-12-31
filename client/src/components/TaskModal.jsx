import { useEffect, useState } from "react";
import { CATEGORIES, PRIORITIES } from "./TaskFilters.jsx";

function toDateInputValue(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function TaskModal({ open, initialTask, onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [category, setCategory] = useState("Assignment");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title || "");
      setCourse(initialTask.course || "");
      setCategory(initialTask.category || "Assignment");
      setPriority(initialTask.priority || "medium");
      setDueDate(toDateInputValue(initialTask.dueDate));
      setDescription(initialTask.description || "");
    } else {
      setTitle("");
      setCourse("");
      setCategory("Assignment");
      setPriority("medium");
      setDueDate("");
      setDescription("");
    }
    setError("");
    setSaving(false);
  }, [open, initialTask]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Please enter a task title.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave({
        title: trimmedTitle,
        course: course.trim(),
        category,
        priority,
        dueDate: dueDate ? new Date(`${dueDate}T23:59:00`).toISOString() : null,
        description: description.trim()
      });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save task.");
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-head">
          <h2 id="task-modal-title">
            {initialTask ? "Edit Task" : "Add Study Task"}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          {error && <div className="alert alert-error" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="task-title">Title *</label>
            <input
              id="task-title"
              type="text"
              placeholder="e.g., Complete CO2060 ER diagram review"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              autoFocus
              required
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="task-course">Course / Tag</label>
              <input
                id="task-course"
                type="text"
                placeholder="e.g., CO2060"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                maxLength={40}
              />
            </div>

            <div className="field">
              <label htmlFor="task-due">Due Date</label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="task-category">Category</label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="task-desc">Notes</label>
            <textarea
              id="task-desc"
              rows={3}
              placeholder="Optional details, links, or checklist reminders..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : initialTask ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
