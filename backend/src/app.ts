import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import { env } from "./config/env";
import { apiRateLimiter } from "./middleware/rateLimit.middleware";
import { errorHandler } from "./middleware/error.middleware";

import authRoutes from "./routes/auth.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import settingsRoutes from "./routes/settings.routes";
import academicYearRoutes from "./routes/academicYear.routes";
import sectionRoutes from "./routes/section.routes";
import classRoutes from "./routes/class.routes";
import subjectRoutes from "./routes/subject.routes";
import feeRoutes from "./routes/fee.routes";
import studentRoutes from "./routes/student.routes";
import teacherRoutes from "./routes/teacher.routes";
import customOptionRoutes from "./routes/customOption.routes";
import uploadRoutes from "./routes/upload.routes";

const app = express();

// Trust proxy when behind Next.js BFF rewrite or reverse proxy
app.set("trust proxy", 1);

// Core Security & Performance Middleware
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin.split(",").map((o) => o.trim()),
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));
app.use("/api", apiRateLimiter);

// Health Check
app.get("/health", (_req, res) => {
  res.json({
    success: true,
    service: "scl-backend",
    timestamp: new Date().toISOString(),
  });
});

// API v1 Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/settings", settingsRoutes);
app.use("/api/v1/academic-years", academicYearRoutes);
app.use("/api/v1/sections", sectionRoutes);
app.use("/api/v1/classes", classRoutes);
app.use("/api/v1/subjects", subjectRoutes);
app.use("/api/v1/fees", feeRoutes);
app.use("/api/v1/students", studentRoutes);
app.use("/api/v1/teachers", teacherRoutes);
app.use("/api/v1/custom-options", customOptionRoutes);
app.use("/api/v1/uploads", uploadRoutes);

// 404 Handler
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "API endpoint not found" });
});

// Global Error Handler
app.use(errorHandler);

export default app;
