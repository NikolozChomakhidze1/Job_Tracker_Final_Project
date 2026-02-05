const express = require("express");
const router = express.Router();
const JobApplication = require("../models/JobApplication");
const { verifyToken, allowRoles } = require("../middleware/role.middleware");

// CREATE a job application (Job Seeker)
router.post("/", verifyToken, allowRoles("JOB_SEEKER"), async (req, res) => {
  try {
    const job = new JobApplication({ ...req.body, owner: req.user.id });
    await job.save();
    res.status(201).json(job);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET all jobs (Admin sees all, Job Seeker sees own)
router.get("/", verifyToken, async (req, res) => {
  try {
    let jobs;

    if (req.user.role === "ADMIN") {
      jobs = await JobApplication.find()
        .populate("owner", "name email role")
        .populate("history.by", "name email role");
    } else {
      jobs = await JobApplication.find({ owner: req.user.id });
    }

    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET a single job
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const job = await JobApplication.findById(req.params.id)
      .populate("owner", "name email role")
      .populate("history.by", "name email role");

    if (!job) return res.status(404).json({ message: "Job not found" });

    if (req.user.role !== "ADMIN" && job.owner._id.toString() !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json(job);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE a job (Job Seeker only for own jobs) + HISTORY TRACKING
router.put("/:id", verifyToken, allowRoles("JOB_SEEKER"), async (req, res) => {
  try {
    const job = await JobApplication.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });

    if (job.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Ensure history exists
    if (!job.history) job.history = [];

    const pushHistory = (field, fromVal, toVal) => {
      job.history.push({
        field,
        from: fromVal ?? "",
        to: toVal ?? "",
        at: new Date(),
        by: req.user.id,
      });
    };

    // Track STATUS change
    if (
      typeof req.body.status !== "undefined" &&
      req.body.status !== job.status
    ) {
      pushHistory("status", job.status, req.body.status);

      // auto set appliedAt once when first moved to APPLIED
      if (req.body.status === "APPLIED" && !job.appliedAt) {
        job.appliedAt = new Date();
      }
    }

    // Track NOTES change
    if (
      typeof req.body.notes !== "undefined" &&
      req.body.notes !== job.notes
    ) {
      pushHistory("notes", job.notes || "", req.body.notes || "");
    }

    // Track INTERVIEW change
    if (typeof req.body.interviewAt !== "undefined") {
      const current = job.interviewAt
        ? new Date(job.interviewAt).toISOString()
        : "";
      const incoming = req.body.interviewAt
        ? new Date(req.body.interviewAt).toISOString()
        : "";
      if (current !== incoming) {
        pushHistory("interviewAt", current, incoming);
      }
    }

    // Apply updates (whitelist allowed fields only)
    const allowed = ["title", "company", "location", "status", "notes", "interviewAt"];
    for (const key of allowed) {
      if (typeof req.body[key] !== "undefined") {
        job[key] = req.body[key];
      }
    }

    await job.save();
    res.json(job);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE a job (Job Seeker only for own jobs)
router.delete("/:id", verifyToken, allowRoles("JOB_SEEKER"), async (req, res) => {
  try {
    const job = await JobApplication.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });

    if (job.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    await job.deleteOne();
    res.json({ message: "Job deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
