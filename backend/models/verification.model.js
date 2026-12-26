const mongoose = require("mongoose")
const { randomUUID } = require("node:crypto")

/** An email address waiting for its code. The random id stays with the browser that asked for it. */
const verificationSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  email: { type: String, required: true, index: true },
  // An existing account to confirm, or the details of a new one. Nothing joins the users until the code is right.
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

// Kept for an hour, which is also how far back the limit on codes per address looks.
verificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 })

module.exports = mongoose.model("verification", verificationSchema)
