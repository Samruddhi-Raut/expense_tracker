import mongoose from "mongoose";

/**
 * GET /api/status
 * Returns API status and current MongoDB connection state.
 */
export function getStatus(req, res) {
  const db = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  res.json({ status: "ok", db });
}
