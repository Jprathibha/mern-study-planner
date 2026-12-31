import { Router } from "express";
import mongoose from "mongoose";
import { Task, CATEGORIES, PRIORITIES } from "../models/Task.js";

const router = Router();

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

// GET /api/tasks/meta — enum options for the frontend
router.get("/meta", (_req, res) => {
  res.json({ categories: CATEGORIES, priorities: PRIORITIES });
});

// GET /api/tasks/stats — dashboard summary counts
router.get("/stats", async (_req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const weekLater = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [total, completed, overdue, dueToday, dueThisWeek, byCategory] = await Promise.all([
      Task.countDocuments(),
      Task.countDocuments({ completed: true }),
      Task.countDocuments({ completed: false, dueDate: { $lt: startOfToday } }),
      Task.countDocuments({ completed: false, dueDate: { $gte: startOfToday, $lte: endOfToday } }),
      Task.countDocuments({ completed: false, dueDate: { $gte: startOfToday, $lte: weekLater } }),
      Task.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    res.json({
      total,
      completed,
      pending: total - completed,
      overdue,
      dueToday,
      dueThisWeek,
      byCategory: byCategory.map((entry) => ({ category: entry._id, count: entry.count }))
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/tasks — list with filtering, search, and sorting
router.get("/", async (req, res, next) => {
  try {
    const { category, status, priority, search, sort = "dueDate" } = req.query;
    const filter = {};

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
    const task = await Task.findById(req.params.id).lean();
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
    const { title, description, course, category, priority, dueDate } = req.body;
    const task = await Task.create({
      title,
      description,
      course,
      category,
      priority,
      dueDate: parseDueDate(dueDate) ?? null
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

    const updates = {};
    const fields = ["title", "description", "course", "category", "priority", "completed"];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }
    if (req.body.dueDate !== undefined) {
      updates.dueDate = parseDueDate(req.body.dueDate);
    }

    const task = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    }).lean();

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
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
    const deleted = await Task.findByIdAndDelete(req.params.id).lean();
    if (!deleted) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.json({ message: "Task deleted", id: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
