const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth.routes");
const jobRoutes = require("./routes/job.routes");
const adminRoutes = require("./routes/admin.routes");
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Test route
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

// Auth routes
app.use("/auth", authRoutes);

// Job routes
app.use("/jobs", jobRoutes);

module.exports = app;



// Auth routes
app.use("/auth", authRoutes);

// Job routes
app.use("/jobs", jobRoutes);

// Admin routes
app.use("/admin", adminRoutes);
