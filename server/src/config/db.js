import mongoose from "mongoose";

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Logs connection status and allows the server to start even if the DB
 * is temporarily unreachable so /api/status can report "disconnected".
 */
export async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.warn("MONGO_URI is not set; starting without database connection.");
    return;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`MongoDB connection error: ${err.message}`);
  }
}
