# StudyFlow — MERN Task & Study Planner

A clean full-stack Task & Study Planner built with the **MERN stack** (MongoDB, Express.js, React + Vite, Node.js).

## Project Structure

```
mern-study-planner/
├── package.json        # Root convenience scripts
├── server/             # Express + Mongoose REST API (port 5000)
│   ├── .env            # Local MongoDB URI (gitignored)
│   ├── .env.example    # Template with MongoDB Atlas example
│   └── src/
│       ├── index.js
│       ├── config/db.js
│       ├── models/Task.js
│       ├── routes/tasks.js
│       └── middleware/errorHandler.js
└── client/             # React + Vite frontend (port 5173)
    ├── vite.config.js  # Proxies /api -> http://localhost:5000
    └── src/
        ├── App.jsx
        ├── api.js
        ├── index.css
        └── components/
```

## Features

- Create, edit, complete, and delete study tasks
- Fields: title, course/tag, category (`Assignment`, `Exam`, `Lab`, `Project`, `Reading`, `Personal`), priority (`low`, `medium`, `high`), due date, and notes
- Filter by status (`All`, `Pending`, `Overdue`, `Completed`), category, priority, and live search
- Sort by due date, priority, newest, or oldest
- Live dashboard summary stats and completion progress bar
- Light/dark theme toggle persisted in `localStorage`

## Getting Started

1. **Install dependencies** (already installed if scaffolded for you):
   ```bash
   npm run install:all
   ```

2. **Start MongoDB**:
   - **Local MongoDB**: Ensure your MongoDB service is running on `mongodb://127.0.0.1:27017`
   - **Or MongoDB Atlas**: Replace `MONGODB_URI` in `server/.env` with your Atlas connection string (see `server/.env.example`)

3. **Run the backend** (Terminal 1):
   ```bash
   npm run dev:server
   ```

4. **Run the frontend** (Terminal 2):
   ```bash
   npm run dev:client
   ```

5. Open `http://localhost:5173`.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/tasks/meta` | Available categories and priorities |
| `GET` | `/api/tasks/stats` | Dashboard counts (total, pending, overdue, due this week, completed) |
| `GET` | `/api/tasks` | List tasks (`status`, `category`, `priority`, `search`, `sort`) |
| `GET` | `/api/tasks/:id` | Get a single task |
| `POST` | `/api/tasks` | Create a new task |
| `PATCH` | `/api/tasks/:id` | Update a task or toggle completion |
| `DELETE` | `/api/tasks/:id` | Delete a task |
