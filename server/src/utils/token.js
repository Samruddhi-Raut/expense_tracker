import jwt from "jsonwebtoken";

export function assertJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error("Missing required environment variable: JWT_SECRET");
  }
  return process.env.JWT_SECRET;
}

export function signToken(userId) {
  const secret = assertJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign({ sub: String(userId) }, secret, { expiresIn });
}

export function verifyToken(token) {
  const secret = assertJwtSecret();
  return jwt.verify(token, secret);
}
