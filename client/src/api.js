const API_BASE = "/api";
const TOKEN_KEY = "studyflow-token";

let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function saveToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {}
}

async function request(path, options = {}, { skipAuthRedirect = false } = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    if (res.status === 401 && !skipAuthRedirect && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    if (!isJson && res.status >= 500) {
      throw new Error(
        "Cannot reach the backend server (port 5000). Start it with: npm run dev:server"
      );
    }
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

// Auth
export function registerUser(payload) {
  return request(
    "/auth/register",
    {
      method: "POST",
      body: JSON.stringify(payload)
    },
    { skipAuthRedirect: true }
  );
}

export function loginUser(payload) {
  return request(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify(payload)
    },
    { skipAuthRedirect: true }
  );
}

export function fetchMe() {
  return request("/auth/me", {}, { skipAuthRedirect: true });
}

export function updateProfile(payload) {
  return request("/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

// Tasks
export function fetchTasks(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value && value !== "all") {
      query.set(key, value);
    }
  });
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request(`/tasks${suffix}`);
}

export function fetchStats() {
  return request("/tasks/stats");
}

export function createTask(payload) {
  return request("/tasks", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateTask(id, payload) {
  return request(`/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

export function deleteTask(id) {
  return request(`/tasks/${id}`, {
    method: "DELETE"
  });
}

export function toggleSubtask(taskId, subtaskId, completed) {
  return request(`/tasks/${taskId}/subtasks/${subtaskId}`, {
    method: "PATCH",
    body: JSON.stringify({ completed })
  });
}
