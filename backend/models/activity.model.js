const mongoose = require("mongoose")

/** One row per user per calendar day, counting the practice they did. */
const activitySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
  day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  count: { type: Number, default: 0 }
})

activitySchema.index({ user: 1, day: 1 }, { unique: true })

module.exports = mongoose.model("Activity", activitySchema)
