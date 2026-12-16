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
  avatar: String
})

const userModel = mongoose.model("user", userSchema)

module.exports = userModel;