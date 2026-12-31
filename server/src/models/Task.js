import mongoose from "mongoose";

export const CATEGORIES = ["Assignment", "Exam", "Lab", "Project", "Reading", "Personal"];
export const PRIORITIES = ["low", "medium", "high"];

const taskSchema = new mongoose.Schema(
  {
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
    }
  },
  {
    timestamps: true
  }
);

taskSchema.index({ completed: 1, dueDate: 1 });
taskSchema.index({ category: 1 });

export const Task = mongoose.model("Task", taskSchema);
