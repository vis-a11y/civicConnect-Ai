import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Grievance from "./models/Grievance.js";
import { ensureDefaultTenantsAndDepartments } from "./utils/bootstrapDefaults.js";

const REQUIRED_ENV = ["MONGO_URI", "JWT_SECRET"];
const missingEnv = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missingEnv.length > 0) {
  console.error(`Missing required environment variable(s): ${missingEnv.join(", ")}`);
  process.exit(1);
}

const PORT = Number(process.env.PORT || 5000);

await connectDB();

// --- DATA MIGRATION FOR MULTI-TENANCY ---
try {
  const defaultMuni = await ensureDefaultTenantsAndDepartments();

  const updatedUsers = await User.updateMany(
    { role: { $ne: "admin" }, municipality: null },
    { $set: { municipality: defaultMuni._id } }
  );
  if (updatedUsers.modifiedCount > 0) {
    console.log(`Migrated ${updatedUsers.modifiedCount} users to default municipality.`);
  }

  const updatedGriev = await Grievance.updateMany(
    { municipality: { $exists: false } },
    { $set: { municipality: defaultMuni._id } }
  );
  if (updatedGriev.modifiedCount > 0) {
    console.log(`Migrated ${updatedGriev.modifiedCount} grievances to default municipality.`);
  }
} catch (error) {
  console.error("Migration error:", error);
}
// ----------------------------------------

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`CivicConnect API running on port ${PORT} (${process.env.NODE_ENV || "development"})`);
});

const shutdown = async (signal) => {
  console.log(`${signal} received. Closing CivicConnect API gracefully...`);
  server.close(async () => {
    try {
      await mongoose.connection.close();
      console.log("MongoDB connection closed.");
      process.exit(0);
    } catch (err) {
      console.error("Error closing MongoDB connection:", err);
      process.exit(1);
    }
  });

  // Force exit if connections hang beyond 10s
  setTimeout(() => {
    console.error("Forced shutdown after timeout.");
    process.exit(1);
  }, 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
