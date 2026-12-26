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
  // Set once a code sent to the address has been typed in, or Google has vouched for it.
  // Accounts from before codes existed don't have it, and are asked for one at their next login.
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
  // Reused to prefill new reports, so people don't upload the same resume each time.
  about: { type: String, default: "" },
  savedResume: {
    name: String,
    text: String,
    // The PDF itself, when one was uploaded
    file: { type: mongoose.Schema.Types.ObjectId, ref: "resumeFile" },
    savedAt: Date
  }
})

const userModel = mongoose.model("user", userSchema)

module.exports = userModel;
