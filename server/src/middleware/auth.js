import User from "../models/User.js";
import { asyncHandler } from "./asyncHandler.js";
import { verifyToken } from "../utils/token.js";

function unauthorized(message) {
  const err = new Error(message);
  err.statusCode = 401;
  return err;
}

export const auth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw unauthorized("Authentication token is missing");
  }

  const token = header.slice(7).trim();
  if (!token) {
    throw unauthorized("Authentication token is missing");
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw unauthorized("Authentication token has expired");
    }
    throw unauthorized("Invalid authentication token");
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw unauthorized("User no longer exists");
  }

  req.user = user;
  next();
});
