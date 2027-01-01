import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createTask,
  deleteTask,
  fetchMe,
  fetchStats,
  fetchTasks,
  getStoredToken,
  saveToken,
  setUnauthorizedHandler,
  toggleSubtask,
  updateProfile,
  updateTask
} from "./api.js";
import { Header } from "./components/Header.jsx";
import { StatsBar } from "./components/StatsBar.jsx";
import { TaskFilters } from "./components/TaskFilters.jsx";
import { TaskCard } from "./components/TaskCard.jsx";
import { TaskModal } from "./components/TaskModal.jsx";
import { FocusTimer } from "./components/FocusTimer.jsx";
import { CalendarView } from "./components/CalendarView.jsx";
import { AnalyticsView } from "./components/AnalyticsView.jsx";
import { RemindersPanel } from "./components/RemindersPanel.jsx";
import { AuthScreen } from "./components/AuthScreen.jsx";
import { ProfileModal } from "./components/ProfileModal.jsx";
import { BackgroundPicker } from "./components/BackgroundPicker.jsx";

const NOTIF_STORAGE_KEY = "studyflow-last-notif-date";
const BG_STORAGE_KEY = "studyflow-background";
const FONT_SIZE_STORAGE_KEY = "studyflow-font-size";
const DEFAULT_BG = { mode: "solid", customImage: "", blur: 2, dim: 35 };

function loadFontSize() {
  try {
    const saved = localStorage.getItem(FONT_SIZE_STORAGE_KEY);
    return ["sm", "md", "lg", "xl"].includes(saved) ? saved : "md";
  } catch {
    return "md";
  }
}

function loadBackground() {
  try {
    const raw = localStorage.getItem(BG_STORAGE_KEY);
    if (!raw) return DEFAULT_BG;
    return { ...DEFAULT_BG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BG;
  }
}

const DEFAULT_FILTERS = {
  search: "",
  category: "all",
  status: "all",
  priority: "all",
  sort: "dueDate"
};

const EMPTY_STATS = {
  total: 0,
  completed: 0,
  pending: 0,
  overdue: 0,
  dueToday: 0,
  dueThisWeek: 0,
  subtasks: { total: 0, completed: 0 },
  byCategory: [],
  byCourse: [],
  byPriority: [],
  completedLast7Days: []
};

export default function App() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"
  );
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getStoredToken()));
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultDueDate, setDefaultDueDate] = useState("");
  const [viewMode, setViewMode] = useState("list"); // "list" | "week" | "month"
  const [timerOpen, setTimerOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);
  const [bgSettings, setBgSettings] = useState(loadBackground);
  const [fontSize, setFontSize] = useState(loadFontSize);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [notificationPermission, setNotificationPermission] = useState(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );
  const [timerStatus, setTimerStatus] = useState({
    clock: "25:00",
    running: false,
    modeLabel: "Focus",
    isModified: false
  });

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? "" : prev));
    }, 4000);
  }, []);

  const loadData = useCallback(async (activeFilters) => {
    setError("");
    try {
      const [taskList, summary] = await Promise.all([
        fetchTasks(activeFilters),
        fetchStats()
      ]);
      setTasks(taskList);
      setStats(summary);
    } catch (err) {
      setError(
        err.message ||
          "Could not reach the API. Make sure the Express server and MongoDB are running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogout = useCallback(() => {
    saveToken("");
    setUser(null);
    setTasks([]);
    setStats(EMPTY_STATS);
    setFilters(DEFAULT_FILTERS);
    setTimerOpen(false);
    setRemindersOpen(false);
    setProfileOpen(false);
    setModalOpen(false);
    setError("");
  }, []);

  const handleSaveProfile = async (payload) => {
    const res = await updateProfile(payload);
    setUser(res.user);
    showToast("Profile updated!");
  };

  useEffect(() => {
    setUnauthorizedHandler(handleLogout);
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  useEffect(() => {
    if (!getStoredToken()) {
      setAuthChecking(false);
      return;
    }
    fetchMe()
      .then((res) => setUser(res.user))
      .catch(() => {
        saveToken("");
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const handleAuthenticated = (token, nextUser) => {
    saveToken(token);
    setUser(nextUser);
    setLoading(true);
    setError("");
  };

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => {
      loadData(filters);
    }, filters.search ? 200 : 0);
    return () => window.clearTimeout(timer);
  }, [user, filters, loadData]);

  const handleBackgroundChange = (nextBg) => {
    setBgSettings(nextBg);
    try {
      localStorage.setItem(BG_STORAGE_KEY, JSON.stringify(nextBg));
    } catch {
      setError("Background image is too large for browser storage. Try a smaller image.");
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-bg", bgSettings.mode);
  }, [bgSettings.mode]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font-size", fontSize);
  }, [fontSize]);

  const handleFontSizeChange = (nextSize) => {
    setFontSize(nextSize);
    try {
      localStorage.setItem(FONT_SIZE_STORAGE_KEY, nextSize);
    } catch {}
  };

  const handleToggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try {
      localStorage.setItem("studyflow-theme", next);
    } catch {}
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const openCreateModal = (dueDate = "") => {
    setEditingTask(null);
    setDefaultDueDate(typeof dueDate === "string" ? dueDate : "");
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setDefaultDueDate("");
    setModalOpen(true);
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask._id, payload);
    } else {
      await createTask(payload);
    }
    await loadData(filters);
  };

  const urgentTasks = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return tasks
      .filter((t) => !t.completed && t.dueDate && new Date(t.dueDate) <= todayEnd)
      .map((t) => ({
        ...t,
        isOverdue: new Date(t.dueDate) < todayStart
      }))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [tasks]);

  // Send at most one summary browser notification per day when permitted
  useEffect(() => {
    if (loading || notificationPermission !== "granted" || urgentTasks.length === 0) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const todayKey = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(NOTIF_STORAGE_KEY) === todayKey) return;
      const overdueCount = urgentTasks.filter((t) => t.isOverdue).length;
      const dueTodayCount = urgentTasks.length - overdueCount;
      const parts = [];
      if (overdueCount > 0) parts.push(`${overdueCount} overdue`);
      if (dueTodayCount > 0) parts.push(`${dueTodayCount} due today`);
      new Notification("StudyFlow Reminder", {
        body: `You have ${parts.join(" and ")}.`
      });
      localStorage.setItem(NOTIF_STORAGE_KEY, todayKey);
    } catch {}
  }, [loading, notificationPermission, urgentTasks]);

  const handleRequestNotificationPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === "granted") {
        showToast("Browser reminders enabled!");
      }
    } catch {}
  };

  const handleToggleComplete = async (task) => {
    try {
      const updated = await updateTask(task._id, { completed: !task.completed });
      if (updated?.nextTask) {
        const nextDate = new Date(updated.nextTask.dueDate).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric"
        });
        showToast(
          `Next ${updated.nextTask.recurrence} occurrence scheduled for ${nextDate}.`
        );
      }
      await loadData(filters);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleSubtask = async (taskId, subtaskId, completed) => {
    try {
      const updated = await toggleSubtask(taskId, subtaskId, completed);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      fetchStats().then(setStats).catch(() => {});
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await deleteTask(task._id);
      await loadData(filters);
    } catch (err) {
      setError(err.message);
    }
  };

  const backgroundLayer =
    bgSettings.mode === "custom" && bgSettings.customImage ? (
      <div className="custom-bg-layer" aria-hidden="true">
        <div
          className="custom-bg-image"
          style={{
            backgroundImage: `url(${bgSettings.customImage})`,
            filter: bgSettings.blur > 0 ? `blur(${bgSettings.blur}px)` : "none",
            transform: bgSettings.blur > 0 ? "scale(1.06)" : "none"
          }}
        />
        <div
          className="custom-bg-tint"
          style={{ opacity: bgSettings.dim / 100 }}
        />
      </div>
    ) : null;

  if (authChecking) {
    return (
      <>
        {backgroundLayer}
        <div className="auth-shell">
          <div className="empty-state">Checking your session...</div>
        </div>
      </>
    );
  }

  if (!user) {
    return (
      <>
        {backgroundLayer}
        <AuthScreen
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onAuthenticated={handleAuthenticated}
        />
      </>
    );
  }

  return (
    <>
      {backgroundLayer}
      <div className="app-shell">
      <Header
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNewTask={openCreateModal}
        timerOpen={timerOpen}
        timerStatus={timerStatus}
        onToggleTimer={() => {
          setRemindersOpen(false);
          setBgPickerOpen(false);
          setTimerOpen((prev) => !prev);
        }}
        remindersOpen={remindersOpen}
        reminderCount={urgentTasks.length}
        onToggleReminders={() => {
          setTimerOpen(false);
          setBgPickerOpen(false);
          setRemindersOpen((prev) => !prev);
        }}
        bgPickerOpen={bgPickerOpen}
        onToggleBgPicker={() => {
          setTimerOpen(false);
          setRemindersOpen(false);
          setBgPickerOpen((prev) => !prev);
        }}
        user={user}
        onOpenProfile={() => {
          setTimerOpen(false);
          setRemindersOpen(false);
          setBgPickerOpen(false);
          setProfileOpen(true);
        }}
      />

      <FocusTimer
        open={timerOpen}
        onClose={() => setTimerOpen(false)}
        tasks={tasks}
        onStatusChange={setTimerStatus}
      />

      <RemindersPanel
        open={remindersOpen}
        onClose={() => setRemindersOpen(false)}
        urgentTasks={urgentTasks}
        notificationPermission={notificationPermission}
        onRequestPermission={handleRequestNotificationPermission}
        onEditTask={openEditModal}
      />

      <BackgroundPicker
        open={bgPickerOpen}
        onClose={() => setBgPickerOpen(false)}
        value={bgSettings}
        onChange={handleBackgroundChange}
        fontSize={fontSize}
        onFontSizeChange={handleFontSizeChange}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <main className="container main-content">
        <div className="page-intro">
          <h2>Stay ahead of every <em>deadline</em>.</h2>
          <p>
            {user.bio
              ? `Welcome back, ${user.name.split(" ")[0]} · ${user.bio}`
              : `Welcome back, ${user.name.split(" ")[0]} — organize assignments, labs, exams, and readings with MongoDB persistence.`}
          </p>
        </div>

        <StatsBar stats={stats} />

        <TaskFilters
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        <div className="view-switcher-row">
          <div className="status-pills" role="group" aria-label="View layout">
            {[
              { id: "list", label: "List" },
              { id: "week", label: "Week" },
              { id: "month", label: "Month" },
              { id: "analytics", label: "Analytics" }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`pill-btn ${viewMode === item.id ? "active" : ""}`}
                onClick={() => setViewMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="view-count mono">
            {viewMode === "analytics"
              ? `${stats.total} total`
              : `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`}
          </span>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button type="button" className="btn-ghost" onClick={() => loadData(filters)}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="empty-state">Loading tasks...</div>
        ) : viewMode === "analytics" ? (
          <AnalyticsView stats={stats} onAddTask={openCreateModal} />
        ) : viewMode !== "list" ? (
          <CalendarView
            mode={viewMode}
            tasks={tasks}
            onEditTask={openEditModal}
            onToggleComplete={handleToggleComplete}
            onAddTaskForDate={openCreateModal}
          />
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <h3>No matching tasks yet</h3>
            <p>
              {stats.total === 0
                ? "Add your first assignment, exam, or lab to get started."
                : "Try adjusting your search or filter selections."}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => openCreateModal()}>
              Add a Task
            </button>
          </div>
        ) : (
          <section className="tasks-grid" aria-label="Task list">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                onToggleComplete={handleToggleComplete}
                onToggleSubtask={handleToggleSubtask}
                onEdit={openEditModal}
                onDelete={handleDeleteTask}
              />
            ))}
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="container">
          StudyFlow · Built with MongoDB, Express, React &amp; Node.js
        </div>
      </footer>

      <TaskModal
        open={modalOpen}
        initialTask={editingTask}
        defaultDueDate={defaultDueDate}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
      />

      <ProfileModal
        open={profileOpen}
        user={user}
        onClose={() => setProfileOpen(false)}
        onSave={handleSaveProfile}
        onLogout={handleLogout}
      />
      </div>
    </>
  );
}
