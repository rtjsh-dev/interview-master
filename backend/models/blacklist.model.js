const mongoose = require("mongoose")

const blacklistTokenSchema = new mongoose.Schema({
  token: {
    type: String,
    required: [true, "Token is required to be added in blacklist"],
    index: true
  }
}, {
  timestamps: true
})

// Session tokens live for 7 days, so an entry has no use after that.
blacklistTokenSchema.index({ createdAt: 1 }, { expireAfterSeconds: 8 * 24 * 60 * 60 })

const tokenBlacklistModel = mongoose.model("blacklistToken", blacklistTokenSchema)

module.exports = tokenBlacklistModel
