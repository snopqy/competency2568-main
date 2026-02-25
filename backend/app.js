const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const dotenv = require("dotenv");
const multer = require("multer");

// Swagger
const swaggerUi = require("swagger-ui-express");
const fs = require("fs");

dotenv.config();

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(morgan("dev"));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/public", express.static(path.join(__dirname, "public")));

// Health endpoint
app.get("/health", (req, res) => {
  res.json({
    service: "evaluation-api",
    status: "ok",
    time: new Date().toISOString(),
    hostname: require("os").hostname(),
    uptime: process.uptime()
  });
});
// Alias
app.get("/system/health", (req, res) => {
  res.json({
    service: "evaluation-api",
    status: "ok",
    time: new Date().toISOString(),
    hostname: require("os").hostname(),
    uptime: process.uptime()
  });
});

// OpenAPI spec
app.get("/openapi.json", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(__dirname, "openapi.json"));
});

// Swagger UI
app.use(
  "/docs",
  swaggerUi.serve,
  swaggerUi.setup(null, {
    swaggerOptions: { url: "/openapi.json" },
  })
);

// ─── Route imports ───
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/users.routes");
const uploadRoutes = require("./routes/upload.routes");
const attachmentsApi = require("./routes/attachments");
const topicsRoutes = require("./routes/topics.routes");
const indicatorsRoutes = require("./routes/indicators.routes");
const periodsRoutes = require("./routes/periods.routes");
const assignmentsRoutes = require("./routes/assignments.routes");
const resultsRoutes = require("./routes/results.routes");
const reportsRoutes = require("./routes/reports.routes");
const tasksRoutes = require("./routes/tasks.routes");

// ─── Mount routes ───
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api", attachmentsApi);
app.use("/api/topics", topicsRoutes);
app.use("/api/indicators-crud", indicatorsRoutes);
app.use("/api/periods", periodsRoutes);
app.use("/api/assignments", assignmentsRoutes);
app.use("/api/results", resultsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/", tasksRoutes);  // task1-task5 mounted at root (e.g. /task1/evaluation-results)

// 404
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: "ไม่พบหน้านี้" });
});

// ─── Multer error handler (413 / 415) ───
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: 'Payload Too Large', error: err.message });
    }
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err.message === 'Unsupported file type') {
    return res.status(415).json({ success: false, message: 'Unsupported Media Type', error: err.message });
  }
  next(err);
});

// General error handler
const error = require("./middlewares/error");
app.use(error);

module.exports = app;
