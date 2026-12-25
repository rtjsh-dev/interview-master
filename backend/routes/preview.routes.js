const express = require("express")
const { z } = require("zod")
const { previewQuestions } = require("../controllers/preview.controller.js")
const { previewLimit, previewDailyLimit } = require("../middlewares/ratelimit.middleware.js")
const { validateBody } = require("../middlewares/validate.middleware.js")

const previewRouter = express.Router()

previewRouter.post("/", validateBody(z.object({
  jobDescription: z.string("Please paste the job post.").trim()
    .min(50, "Please paste the full job post (at least 50 characters).")
    .max(20_000, "Job posts can be up to 20,000 characters.")
})), previewLimit, previewDailyLimit, previewQuestions)

module.exports = previewRouter
