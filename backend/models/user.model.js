const mongoose = require("mongoose")

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    unique: true,
    sparse: true
  },
  email: {
    type: String,
    unique: [true, "Account already exist with this email address."],
    required: true
  },
  // Set after an email code or a Google login. Older accounts don't have it and verify at their next login.
  emailVerified: { type: Boolean, default: false },
  password: {
    type: String,
    required: false
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  name: String,
  avatar: String,
  // Used to prefill new reports
  about: { type: String, default: "" },
  savedResume: {
    name: String,
    text: String,
    file: { type: mongoose.Schema.Types.ObjectId, ref: "resumeFile" },
    savedAt: Date
  }
})

const userModel = mongoose.model("user", userSchema)

module.exports = userModel;
