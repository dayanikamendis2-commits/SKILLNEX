import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { prisma } from "./db";
import authRoutes from "./routes/auth";
import userRoutes from "./routes/users";
import dashboardRoutes from "./routes/dashboard";
import jobRoutes from "./routes/jobs";
import workspaceRoutes from "./routes/workspace";
import permissionRoutes from "./routes/permissions";
import portfolioRoutes from "./routes/portfolio";

export { prisma };
const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map(x => x.trim());
app.use(cors({ origin: (origin, callback) => {
  if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
  return callback(new Error("Origin is not allowed by CORS."));
}, credentials: false }));
app.use(express.json({ limit: "24mb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 80 }), authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/workspace", workspaceRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/portfolio", portfolioRoutes);
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "SKILLNEX API" }));

if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error("JWT_SECRET must be configured with at least 32 characters in production.");
}
const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`SKILLNEX API running on http://localhost:${port}`));
