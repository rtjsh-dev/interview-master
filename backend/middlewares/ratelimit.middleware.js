const { rateLimit } = require("express-rate-limit")

const base = { standardHeaders: "draft-8", legacyHeaders: false }
const byUser = (req) => String(req.user.id)

/** Sign-in and sign-up attempts, per IP address. */
const authLimit = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { message: "Too many attempts. Please wait a few minutes and try again." }
})

/** Report, question and cover letter generation. */
const generateLimit = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: byUser,
  message: { message: "You've reached the hourly limit for AI generation. Please try again later." }
})

/** Mock interview answers. */
const evaluateLimit = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 60,
  keyGenerator: byUser,
  message: { message: "You've reached the hourly limit for scored answers. Please try again later." }
})

/** Spoken answers written down. */
const transcribeLimit = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 60,
  keyGenerator: byUser,
  message: { message: "You've reached the hourly limit for spoken answers. You can still type them." }
})

/** Questions read out by the server. */
const speechLimit = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 60,
  keyGenerator: byUser,
  message: { message: "You've reached the hourly limit for reading questions out. Please try again later." }
})

const resumePdfLimit = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 5,
  keyGenerator: byUser,
  message: { message: "Resume downloads are temporarily limited. Please try again later." }
})

/** The free preview on the home page, per IP address. */
const previewLimit = rateLimit({
  ...base,
  windowMs: 24 * 60 * 60 * 1000,
  limit: 5,
  message: { message: "That's all the free previews for today. Create an account to carry on." }
})

/** All free previews together, so visitors can't use up the AI quota that people with accounts need. */
const previewDailyLimit = rateLimit({
  ...base,
  windowMs: 24 * 60 * 60 * 1000,
  limit: 200,
  keyGenerator: () => "everyone",
  message: { message: "Free previews are used up for today. Create an account to carry on." }
})

module.exports = { previewLimit, previewDailyLimit, authLimit, generateLimit, evaluateLimit, transcribeLimit, speechLimit, resumePdfLimit }
