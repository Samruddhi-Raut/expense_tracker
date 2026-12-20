import User from "../models/User.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { signToken } from "../utils/token.js";

function formatAuthUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const user = await User.create({ name, email, password });
  const token = signToken(user.id);

  res.status(201).json({
    user: formatAuthUser(user),
    token,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    const err = new Error("Invalid email or password");
    err.statusCode = 401;
    throw err;
  }

  const token = signToken(user.id);

  res.status(200).json({
    user: formatAuthUser(user),
    token,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    user: formatAuthUser(req.user),
  });
});
