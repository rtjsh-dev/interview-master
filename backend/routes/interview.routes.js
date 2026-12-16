const express = require("express")
const authMiddleware = require("../middlewares/auth.middleware.js")
const interviewController = require("../controllers/interview.controller.js")
const upload = require("../middlewares/file.middleware.js")
const { rateLimit } = require("express-rate-limit")
const interviewRouter = express.Router()

const resumePdfRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user.id),
  message: { message: "Resume downloads are temporarily limited. Please try again later." }
})

/**
 * @route POST /api/interview/
 * @description generate a new interview report on the basis of user self description, resume pdf and job description
 * @access private
 */

interviewRouter.post("/", authMiddleware.authUser, upload.single("resume"), interviewController.generateInterviewReportController)

interviewRouter.post(
  "/resume/pdf/:interviewReportId",
  authMiddleware.authUser,
  resumePdfRateLimit,
  interviewController.generateResumePdfController
)

/**
 * @route GET /api/interview/report/:interviewId
 * @description get interview report by interviewId
 * @access private
 */

interviewRouter.get("/report/:interviewId", authMiddleware.authUser, interviewController.getInterviewReportByIdController)

interviewRouter.get("/report", authMiddleware.authUser, interviewController.getAllInterviewReportsController)

/**
 * @route GET /api/interview
 * @description get all interview reports of a logged in user
 * @access private
 */
interviewRouter.get("/", authMiddleware.authUser, interviewController.getAllInterviewReportsController)

module.exports = interviewRouter