import mongoose from "mongoose";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Rent",
  "Bills",
  "Shopping",
  "Health",
  "Entertainment",
  "Other",
];

function roundToTwoDecimals(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return value;
  }
  return Math.round(value * 100) / 100;
}

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      set: roundToTwoDecimals,
      validate: {
        validator: (v) => typeof v === "number" && Number.isFinite(v) && v > 0,
        message: "Amount must be greater than 0",
      },
      max: [10000000, "Amount cannot exceed 10000000"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: EXPENSE_CATEGORIES,
        message: `Category must be one of: ${EXPENSE_CATEGORIES.join(", ")}`,
      },
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: () => new Date(),
      validate: {
        validator: (v) => v instanceof Date && !Number.isNaN(v.getTime()) && v.getTime() <= Date.now(),
        message: "Date cannot be in the future",
      },
    },
    note: {
      type: String,
      trim: true,
      maxlength: [300, "Note cannot exceed 300 characters"],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ user: 1, date: -1 });

const Expense = mongoose.model("Expense", expenseSchema);

export default Expense;
