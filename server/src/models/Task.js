import mongoose from "mongoose";

export const CATEGORIES = ["Assignment", "Exam", "Lab", "Project", "Reading", "Personal"];
export const PRIORITIES = ["low", "medium", "high"];
export const RECURRENCES = ["none", "daily", "weekly", "monthly"];

const subtaskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Subtask title is required"],
    trim: true,
    maxlength: [140, "Subtask cannot exceed 140 characters"]
  },
  completed: {
    type: Boolean,
    default: false
  }
});

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      maxlength: [140, "Title cannot exceed 140 characters"]
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1000, "Description cannot exceed 1000 characters"]
    },
    course: {
      type: String,
      trim: true,
      default: "",
      maxlength: [40, "Course code cannot exceed 40 characters"]
    },
    category: {
      type: String,
      enum: {
        values: CATEGORIES,
        message: "Category must be one of: " + CATEGORIES.join(", ")
      },
      default: "Assignment"
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: "Priority must be low, medium, or high"
      },
      default: "medium"
    },
    dueDate: {
      type: Date,
      default: null
    },
    completed: {
      type: Boolean,
      default: false
    },
    recurrence: {
      type: String,
      enum: {
        values: RECURRENCES,
        message: "Recurrence must be none, daily, weekly, or monthly"
      },
      default: "none"
    },
    subtasks: {
      type: [subtaskSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 50,
        message: "A task cannot have more than 50 subtasks"
      }
    }
  },
  {
    timestamps: true
  }
);

taskSchema.index({ user: 1, completed: 1, dueDate: 1 });
taskSchema.index({ user: 1, category: 1 });

export const Task = mongoose.model("Task", taskSchema);
