import { Router } from "express";
import { auth } from "../middleware/auth.js";
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpenseSummary,
  listExpenses,
  updateExpense,
} from "../controllers/expenseController.js";
import {
  validateCreateExpense,
  validateExpenseId,
  validateExpenseSummary,
  validateListExpenses,
  validateUpdateExpense,
} from "../middleware/validators/expenseValidators.js";

const router = Router();

router.use(auth);

router.post("/", validateCreateExpense, createExpense);
router.get("/", validateListExpenses, listExpenses);
router.get("/summary", validateExpenseSummary, getExpenseSummary);
router.get("/:id", validateExpenseId, getExpenseById);
router.put("/:id", validateUpdateExpense, updateExpense);
router.delete("/:id", validateExpenseId, deleteExpense);

export default router;
