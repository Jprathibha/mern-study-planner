import { Router } from "express";
import mongoose from "mongoose";
import { Task, CATEGORIES, PRIORITIES, RECURRENCES } from "../models/Task.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// All task endpoints require an authenticated user
router.use(requireAuth);

const ALLOWED_SORTS = {
  dueDate: { dueDate: 1, createdAt: -1 },
  priority: { priorityOrder: -1, dueDate: 1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 }
};

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseDueDate(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const err = new Error("Invalid dueDate format");
    err.status = 400;
    throw err;
  }
  return parsed;
}

function sanitizeSubtasks(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    const err = new Error("Subtasks must be an array");
    err.status = 400;
    throw err;
  }
  return value
    .map((item) => {
      const title = typeof item?.title === "string" ? item.title.trim() : "";
      if (!title) return null;
      const clean = { title, completed: Boolean(item.completed) };
      if (item._id && isValidId(item._id)) {
        clean._id = item._id;
      }
      return clean;
    })
    .filter(Boolean);
}

function computeNextDueDate(currentDueDate, recurrence) {
  const base = currentDueDate ? new Date(currentDueDate) : new Date();
  const next = new Date(base);
  if (recurrence === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (recurrence === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (recurrence === "monthly") {
    next.setMonth(next.getMonth() + 1);
  }
  return next;
}

// GET /api/tasks/meta — enum options for the frontend
router.get("/meta", (_req, res) => {
  res.json({ categories: CATEGORIES, priorities: PRIORITIES, recurrences: RECURRENCES });
});

// GET /api/tasks/stats — dashboard summary counts & analytics
router.get("/stats", async (req, res, next) => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);
    const userMatch = { user: userObjectId };
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const weekLater = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000);

    const [
      total,
      completed,
      overdue,
      dueToday,
      dueThisWeek,
      byCategory,
      byCourse,
      byPriority,
      subtaskTotals,
      recentCompleted
    ] = await Promise.all([
      Task.countDocuments(userMatch),
      Task.countDocuments({ ...userMatch, completed: true }),
      Task.countDocuments({ ...userMatch, completed: false, dueDate: { $lt: startOfToday } }),
      Task.countDocuments({
        ...userMatch,
        completed: false,
        dueDate: { $gte: startOfToday, $lte: endOfToday }
      }),
      Task.countDocuments({
        ...userMatch,
        completed: false,
        dueDate: { $gte: startOfToday, $lte: weekLater }
      }),
      Task.aggregate([
        { $match: userMatch },
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            completed: { $sum: { $cond: ["$completed", 1, 0] } }
          }
        },
        { $sort: { count: -1 } }
      ]),
      Task.aggregate([
        { $match: userMatch },
        {
          $project: {
            courseLabel: {
              $cond: [
                { $eq: [{ $trim: { input: { $ifNull: ["$course", ""] } } }, ""] },
                "General",
                { $trim: { input: "$course" } }
              ]
            },
            completed: 1,
            isOverdue: {
              $and: [
                { $eq: ["$completed", false] },
                { $ne: ["$dueDate", null] },
                { $lt: ["$dueDate", startOfToday] }
              ]
            }
          }
        },
        {
          $group: {
            _id: "$courseLabel",
            total: { $sum: 1 },
            completed: { $sum: { $cond: ["$completed", 1, 0] } },
            overdue: { $sum: { $cond: ["$isOverdue", 1, 0] } }
          }
        },
        { $sort: { total: -1, _id: 1 } }
      ]),
      Task.aggregate([
        { $match: userMatch },
        {
          $group: {
            _id: "$priority",
            count: { $sum: 1 },
            completed: { $sum: { $cond: ["$completed", 1, 0] } }
          }
        }
      ]),
      Task.aggregate([
        { $match: userMatch },
        { $unwind: { path: "$subtasks", preserveNullAndEmptyArrays: false } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            completed: { $sum: { $cond: ["$subtasks.completed", 1, 0] } }
          }
        }
      ]),
      Task.find({ ...userMatch, completed: true, updatedAt: { $gte: sevenDaysAgo } })
        .select("updatedAt")
        .lean()
    ]);

    const dayBuckets = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(startOfToday);
      d.setDate(startOfToday.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
      dayBuckets.push({
        date: key,
        label: d.toLocaleDateString(undefined, { weekday: "short" }),
        count: 0
      });
    }
    const bucketMap = new Map(dayBuckets.map((b) => [b.date, b]));
    recentCompleted.forEach((item) => {
      const d = new Date(item.updatedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
      if (bucketMap.has(key)) bucketMap.get(key).count += 1;
    });

    const priorityMap = new Map(byPriority.map((p) => [p._id, p]));
    const formattedPriority = ["high", "medium", "low"].map((p) => ({
      priority: p,
      count: priorityMap.get(p)?.count || 0,
      completed: priorityMap.get(p)?.completed || 0
    }));

    res.json({
      total,
      completed,
      pending: total - completed,
      overdue,
      dueToday,
      dueThisWeek,
      subtasks: subtaskTotals[0]
        ? { total: subtaskTotals[0].total, completed: subtaskTotals[0].completed }
        : { total: 0, completed: 0 },
      byCategory: byCategory.map((entry) => ({
        category: entry._id,
        count: entry.count,
        completed: entry.completed
      })),
      byCourse: byCourse.map((entry) => ({
        course: entry._id,
        total: entry.total,
        completed: entry.completed,
        pending: entry.total - entry.completed,
        overdue: entry.overdue
      })),
      byPriority: formattedPriority,
      completedLast7Days: dayBuckets
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/tasks — list with filtering, search, and sorting
router.get("/", async (req, res, next) => {
  try {
    const { category, status, priority, search, sort = "dueDate" } = req.query;
    const filter = { user: new mongoose.Types.ObjectId(req.user.id) };

    if (category && category !== "all") {
      filter.category = category;
    }
    if (priority && priority !== "all") {
      filter.priority = priority;
    }
    if (status === "completed") {
      filter.completed = true;
    } else if (status === "pending") {
      filter.completed = false;
    } else if (status === "overdue") {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      filter.completed = false;
      filter.dueDate = { $lt: startOfToday };
    }

    if (search && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ title: pattern }, { description: pattern }, { course: pattern }];
    }

    let tasks;
    if (sort === "priority") {
      tasks = await Task.aggregate([
        { $match: filter },
        {
          $addFields: {
            priorityOrder: {
              $switch: {
                branches: [
                  { case: { $eq: ["$priority", "high"] }, then: 3 },
                  { case: { $eq: ["$priority", "medium"] }, then: 2 },
                  { case: { $eq: ["$priority", "low"] }, then: 1 }
                ],
                default: 0
              }
            },
            hasDueDate: { $cond: [{ $ifNull: ["$dueDate", false] }, 0, 1] }
          }
        },
        { $sort: { completed: 1, priorityOrder: -1, hasDueDate: 1, dueDate: 1, createdAt: -1 } },
        { $project: { priorityOrder: 0, hasDueDate: 0 } }
      ]);
    } else if (sort === "dueDate") {
      tasks = await Task.aggregate([
        { $match: filter },
        { $addFields: { hasDueDate: { $cond: [{ $ifNull: ["$dueDate", false] }, 0, 1] } } },
        { $sort: { completed: 1, hasDueDate: 1, dueDate: 1, createdAt: -1 } },
        { $project: { hasDueDate: 0 } }
      ]);
    } else {
      const sortSpec = ALLOWED_SORTS[sort] || ALLOWED_SORTS.newest;
      tasks = await Task.find(filter).sort({ completed: 1, ...sortSpec }).lean();
    }

    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

// GET /api/tasks/:id
router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id }).lean();
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks
router.post("/", async (req, res, next) => {
  try {
    const { title, description, course, category, priority, dueDate, recurrence, subtasks } =
      req.body;
    const task = await Task.create({
      user: req.user.id,
      title,
      description,
      course,
      category,
      priority,
      recurrence,
      dueDate: parseDueDate(dueDate) ?? null,
      subtasks: sanitizeSubtasks(subtasks) ?? []
    });
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/tasks/:id
router.patch("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const existing = await Task.findOne({ _id: req.params.id, user: req.user.id }).lean();
    if (!existing) {
      return res.status(404).json({ message: "Task not found" });
    }

    const updates = {};
    const fields = [
      "title",
      "description",
      "course",
      "category",
      "priority",
      "completed",
      "recurrence"
    ];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }
    if (req.body.dueDate !== undefined) {
      updates.dueDate = parseDueDate(req.body.dueDate);
    }
    if (req.body.subtasks !== undefined) {
      updates.subtasks = sanitizeSubtasks(req.body.subtasks);
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      updates,
      {
        new: true,
        runValidators: true
      }
    ).lean();

    // Auto-create next occurrence when a recurring task transitions from pending -> completed
    let nextTask = null;
    const becameCompleted = !existing.completed && task.completed === true;
    if (becameCompleted && task.recurrence && task.recurrence !== "none") {
      nextTask = await Task.create({
        user: task.user,
        title: task.title,
        description: task.description,
        course: task.course,
        category: task.category,
        priority: task.priority,
        recurrence: task.recurrence,
        dueDate: computeNextDueDate(task.dueDate, task.recurrence),
        completed: false,
        subtasks: (task.subtasks || []).map((s) => ({ title: s.title, completed: false }))
      });
    }

    if (nextTask) {
      return res.json({
        ...task,
        nextTask: {
          _id: nextTask._id,
          dueDate: nextTask.dueDate,
          recurrence: nextTask.recurrence
        }
      });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/tasks/:id/subtasks/:subtaskId — toggle or update a single subtask
router.patch("/:id/subtasks/:subtaskId", async (req, res, next) => {
  try {
    const { id, subtaskId } = req.params;
    if (!isValidId(id) || !isValidId(subtaskId)) {
      return res.status(400).json({ message: "Invalid task or subtask ID" });
    }

    const setUpdates = {};
    if (req.body.completed !== undefined) {
      setUpdates["subtasks.$.completed"] = Boolean(req.body.completed);
    }
    if (typeof req.body.title === "string" && req.body.title.trim()) {
      setUpdates["subtasks.$.title"] = req.body.title.trim();
    }

    if (Object.keys(setUpdates).length === 0) {
      return res.status(400).json({ message: "No valid subtask fields to update" });
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, user: req.user.id, "subtasks._id": subtaskId },
      { $set: setUpdates },
      { new: true, runValidators: true }
    ).lean();

    if (!task) {
      return res.status(404).json({ message: "Task or subtask not found" });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/tasks/:id
router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }
    const deleted = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    }).lean();
    if (!deleted) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.json({ message: "Task deleted", id: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
