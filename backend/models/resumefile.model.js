const mongoose = require("mongoose")

// Shared by reports and the saved resume, so the same upload is stored once
const resumeFileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
  hash: { type: String, required: true },
  data: { type: Buffer, required: true }
}, {
  timestamps: true
})

resumeFileSchema.index({ user: 1, hash: 1 }, { unique: true })

module.exports = mongoose.model("resumeFile", resumeFileSchema)
