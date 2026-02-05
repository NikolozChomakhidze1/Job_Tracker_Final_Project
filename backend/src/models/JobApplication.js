
const mongoose = require("mongoose");

const jobApplicationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  company: { type: String, required: true, trim: true },
  location: { type: String, trim: true },
  status: {
    type: String,
    enum: ["DRAFT", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"],
    default: "DRAFT"
  },
  history: [
  {
    field: { type: String, required: true }, 
    from: { type: String, default: "" },
    to: { type: String, default: "" },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  }
],

  notes: { type: String, trim: true },
  interviewAt: { type: Date },
  appliedAt: { type: Date },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // who added it
  createdAt: { type: Date, default: Date.now }
  
});



module.exports = mongoose.model("JobApplication", jobApplicationSchema);
