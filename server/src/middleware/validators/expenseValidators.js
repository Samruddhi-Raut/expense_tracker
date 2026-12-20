import { body, param, query, validationResult } from "express-validator";
import { EXPENSE_CATEGORIES } from "../../models/Expense.js";

const SORT_OPTIONS = ["date_desc", "date_asc", "amount_desc", "amount_asc"];

/**
 * Shared validation middleware.
 * Responds with 400 { message: "Validation failed", errors: [{ field, message }] }
 * when any validation rule fails.
 */
export function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    message: "Validation failed",
    errors: result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    })),
  });
}

const titleRule = (optional) => {
  const chain = body("title");
  return (optional ? chain.optional() : chain.exists({ values: "falsy" }).withMessage("Title is required"))
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Title must be between 2 and 100 characters");
};

const amountRule = (optional) => {
  const chain = body("amount");
  return (optional ? chain.optional() : chain.exists({ values: "null" }).withMessage("Amount is required"))
    .isFloat({ gt: 0, max: 10000000 })
    .withMessage("Amount must be greater than 0 and at most 10000000")
    .toFloat();
};

const categoryRule = (optional) => {
  const chain = body("category");
  return (optional ? chain.optional() : chain.notEmpty().withMessage("Category is required"))
    .isIn(EXPENSE_CATEGORIES)
    .withMessage(`Category must be one of: ${EXPENSE_CATEGORIES.join(", ")}`);
};

const dateRule = () =>
  body("date")
    .optional()
    .isISO8601()
    .withMessage("Date must be a valid ISO 8601 date")
    .custom((value) => new Date(value).getTime() <= Date.now())
    .withMessage("Date cannot be in the future")
    .toDate();

const noteRule = () =>
  body("note")
    .optional()
    .isString()
    .withMessage("Note must be a string")
    .trim()
    .isLength({ max: 300 })
    .withMessage("Note cannot exceed 300 characters");

export const validateExpenseId = [
  param("id").isMongoId().withMessage("Invalid expense id"),
  handleValidationErrors,
];

export const validateCreateExpense = [
  titleRule(false),
  amountRule(false),
  categoryRule(false),
  dateRule(),
  noteRule(),
  handleValidationErrors,
];

export const validateUpdateExpense = [
  param("id").isMongoId().withMessage("Invalid expense id"),
  titleRule(true),
  amountRule(true),
  categoryRule(true),
  dateRule(),
  noteRule(),
  handleValidationErrors,
];

export const validateListExpenses = [
  query("category")
    .optional()
    .isIn(EXPENSE_CATEGORIES)
    .withMessage(`Category must be one of: ${EXPENSE_CATEGORIES.join(", ")}`),
  query("from")
    .optional()
    .isISO8601()
    .withMessage("from must be a valid ISO 8601 date"),
  query("to")
    .optional()
    .isISO8601()
    .withMessage("to must be a valid ISO 8601 date"),
  query("search")
    .optional()
    .isString()
    .withMessage("search must be a string")
    .trim()
    .isLength({ max: 100 })
    .withMessage("search cannot exceed 100 characters"),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be an integer >= 1")
    .toInt(),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("limit must be an integer between 1 and 50")
    .toInt(),
  query("sort")
    .optional()
    .isIn(SORT_OPTIONS)
    .withMessage(`sort must be one of: ${SORT_OPTIONS.join(", ")}`),
  handleValidationErrors,
];

export const validateExpenseSummary = [
  query("month")
    .optional()
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage("month must be in YYYY-MM format"),
  handleValidationErrors,
];
