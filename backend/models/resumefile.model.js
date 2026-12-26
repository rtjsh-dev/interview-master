const mongoose = require("mongoose")

/** An uploaded resume, as it was uploaded. Reports and the saved resume point here, so one upload is stored once. */
const resumeFileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
  hash: { type: String, required: true },
  data: { type: Buffer, required: true }
}, {
  timestamps: true
})

resumeFileSchema.index({ user: 1, hash: 1 }, { unique: true })

module.exports = mongoose.model("resumeFile", resumeFileSchema)
