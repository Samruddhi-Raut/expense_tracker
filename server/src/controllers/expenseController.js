import mongoose from "mongoose";
import Expense from "../models/Expense.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const ALLOWED_FIELDS = ["title", "amount", "category", "date", "note"];

const SORT_MAP = {
  date_desc: { date: -1, createdAt: -1 },
  date_asc: { date: 1, createdAt: 1 },
  amount_desc: { amount: -1, date: -1 },
  amount_asc: { amount: 1, date: -1 },
};

function pickAllowedFields(body) {
  const result = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      result[field] = body[field];
    }
  }
  return result;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createNotFoundError() {
  const err = new Error("Expense not found");
  err.statusCode = 404;
  return err;
}

export const createExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.create({
    ...pickAllowedFields(req.body),
    user: req.user.id,
  });
  res.status(201).json(expense);
});

export const listExpenses = asyncHandler(async (req, res) => {
  const { category, from, to, search } = req.query;
  const page = Number(req.query.page) || 1;
  const limit = Math.min(Number(req.query.limit) || 10, 50);
  const sort = SORT_MAP[req.query.sort] || SORT_MAP.date_desc;

  const filter = { user: req.user.id };

  if (category) {
    filter.category = category;
  }

  if (from || to) {
    filter.date = {};
    if (from) {
      filter.date.$gte = new Date(from);
    }
    if (to) {
      const toDate = new Date(to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
        toDate.setUTCHours(23, 59, 59, 999);
      }
      filter.date.$lte = toDate;
    }
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: regex }, { note: regex }];
  }

  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    Expense.find(filter).sort(sort).skip(skip).limit(limit),
    Expense.countDocuments(filter),
  ]);

  res.status(200).json({
    data,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

export const getExpenseSummary = asyncHandler(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const [year, mon] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, mon - 1, 1));
  const end = new Date(Date.UTC(year, mon, 1));

  const byCategory = await Expense.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(req.user.id),
        date: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: "$category",
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        category: "$_id",
        total: { $round: ["$total", 2] },
        count: 1,
      },
    },
    { $sort: { total: -1 } },
  ]);

  const total = Math.round(byCategory.reduce((sum, item) => sum + item.total, 0) * 100) / 100;
  const count = byCategory.reduce((sum, item) => sum + item.count, 0);

  res.status(200).json({
    month,
    total,
    count,
    byCategory,
  });
});

export const getExpenseById = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, user: req.user.id });
  if (!expense) {
    throw createNotFoundError();
  }
  res.status(200).json(expense);
});

export const updateExpense = asyncHandler(async (req, res) => {
  const updates = pickAllowedFields(req.body);
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    updates,
    {
      new: true,
      runValidators: true,
    }
  );
  if (!expense) {
    throw createNotFoundError();
  }
  res.status(200).json(expense);
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id,
  });
  if (!expense) {
    throw createNotFoundError();
  }
  res.status(200).json({ message: "Expense deleted", id: expense._id });
});
