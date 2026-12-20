import mongoose from "mongoose";

/**
 * GET /api/health
 * Returns API status and current MongoDB connection state.
 */
export function getHealth(req, res) {
  const db = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  res.json({ status: "ok", db });
}
