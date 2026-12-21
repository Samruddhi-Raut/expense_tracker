import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { getMe, login, register } from "../controllers/authController.js";
import { auth } from "../middleware/auth.js";
import { validateLogin, validateRegister } from "../middleware/validators/authValidators.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts, please try again later" },
});

router.post("/register", authLimiter, validateRegister, register);
router.post("/login", authLimiter, validateLogin, login);
router.get("/me", auth, getMe);

export default router;
