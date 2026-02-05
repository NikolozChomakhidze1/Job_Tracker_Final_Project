const express = require("express");
const router = express.Router();
const User = require("../models/User");
const JobApplication = require("../models/JobApplication");
const { verifyToken, allowRoles } = require("../middleware/role.middleware");

// 🔹 Only Admin can access these routes
router.use(verifyToken, allowRoles("ADMIN"));

// GET all users
router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password"); // exclude password
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET all job applications (all users)
router.get("/jobs", async (req, res) => {
  try {
    const jobs = await JobApplication.find().populate("owner", "name email role");
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE any job (Admin can override status/notes)
router.put("/jobs/:id", async (req, res) => {
  try {
    const job = await JobApplication.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });

    Object.assign(job, req.body);
    await job.save();
    res.json(job);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE any job
router.delete("/jobs/:id", async (req, res) => {
  try {
    const job = await JobApplication.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });

    await job.deleteOne();
    res.json({ message: "Job deleted by admin" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE user role (Admin only)
router.put("/users/:id/role", async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.role = role;
    await user.save();
    res.json({ message: "User role updated", user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
