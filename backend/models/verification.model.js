const mongoose = require("mongoose")
const { randomUUID } = require("node:crypto")

// A new user isn't created until the code is correct
const verificationSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  email: { type: String, required: true, index: true },
  // Existing user to verify, or details for a new account
  user: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
  signUp: { username: String, password: String },
  codeHash: { type: String, required: true },
  codeExpiresAt: { type: Date, required: true },
  tries: { type: Number, default: 0 },
  sends: { type: Number, default: 1 },
  lastSentAt: { type: Date, default: Date.now }
}, {
  timestamps: true
})

// Kept for an hour because the hourly code limit counts these
verificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 })

module.exports = mongoose.model("verification", verificationSchema)
