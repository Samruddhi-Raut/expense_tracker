import { body } from "express-validator";
import { handleValidationErrors } from "./expenseValidators.js";

export const validateRegister = [
  body("name")
    .exists({ values: "falsy" })
    .withMessage("Name is required")
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters"),
  body("email")
    .exists({ values: "falsy" })
    .withMessage("Email is required")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail({ gmail_remove_dots: false }),
  body("password")
    .exists({ values: "falsy" })
    .withMessage("Password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters"),
  handleValidationErrors,
];

export const validateLogin = [
  body("email")
    .exists({ values: "falsy" })
    .withMessage("Email is required")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail({ gmail_remove_dots: false }),
  body("password")
    .exists({ values: "falsy" })
    .withMessage("Password is required"),
  handleValidationErrors,
];
