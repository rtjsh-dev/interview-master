const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")

async function authUser(req, res, next) {
  const token = req.cookies.token
  if (!token) return res.status(401).json({ message: "Please sign in to continue." })

  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ message: "Your session has expired. Please sign in again." })
  }

  if (await tokenBlacklistModel.exists({ token })) {
    return res.status(401).json({ message: "Your session has ended. Please sign in again." })
  }

  req.user = decoded
  next()
}

module.exports = { authUser }
