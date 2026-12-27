const express = require("express")
const { z } = require("zod")
const controller = require("../controllers/interview.controller.js")
const { authUser } = require("../middlewares/auth.middleware.js")
const { uploadResume } = require("../middlewares/file.middleware.js")
const { generateLimit, resumePdfLimit } = require("../middlewares/ratelimit.middleware.js")
const { validateBody, validateId } = require("../middlewares/validate.middleware.js")
const { APPLICATION_STATUSES } = require("../models/interviewreport.model.js")
const { MIN_RESUME_LENGTH, MAX_RESUME_LENGTH } = require("../services/resume.service.js")
const { COVER_LETTER_TONES } = require("../services/ai.service.js")

const interviewRouter = express.Router()
interviewRouter.use(authUser)

const title = z.string("Please enter the job title.").trim()
  .min(1, "Please enter the job title.")
  .max(120, "Job titles can be up to 120 characters.")
const company = z.string().trim().max(120, "Company names can be up to 120 characters.")
const interviewDate = z.union([z.literal(""), z.iso.date()], "Please choose a valid interview date.")
const appliedDate = z.union([z.literal(""), z.iso.date()], "Please choose a valid date for when you applied.")
const interviewTime = z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, "Please enter a valid interview time.")
// Only web links, because the page makes it clickable
const jobUrl = z.string().trim().max(2000, "That link is too long.")
  .regex(/^(https?:\/\/\S+)?$/i, "Job links must start with http:// or https://.")
const status = z.enum(APPLICATION_STATUSES, "Unknown status.")
const questionType = z.enum(["technical", "behavioral"], "Unknown question type.")
const index = z.number().int().min(0).max(100)
// Multipart fields are always strings
const flag = z.string().optional().transform((value) => value === "true")

interviewRouter.post("/", uploadResume, validateBody(z.object({
  // Set when creating questions for a job that's already tracked
  reportId: z.string().regex(/^([a-f\d]{24})?$/i, "That job link is not valid.").default(""),
  title,
  company: company.default(""),
  interviewDate: interviewDate.default(""),
  jobDescription: z.string("Please paste the job description.").trim()
    .min(50, "Please paste the full job description (at least 50 characters).")
    .max(20_000, "Job descriptions can be up to 20,000 characters."),
  selfDescription: z.string().trim().max(5000, "Please keep your description under 5,000 characters.").default(""),
  resumeText: z.union([
    z.literal(""),
    z.string().trim()
      .min(MIN_RESUME_LENGTH, `Please paste your full resume (at least ${MIN_RESUME_LENGTH} characters).`)
      .max(MAX_RESUME_LENGTH, "That resume is too long. Please trim it to 40,000 characters.")
  ]).default(""),
  useSavedResume: flag,
  remember: flag
})), generateLimit, controller.createReport)

interviewRouter.get("/report", controller.listReports)

// Tracks an application without writing questions for it
interviewRouter.post("/report", validateBody(z.object({
  title,
  company: company.default(""),
  status: status.default("applied"),
  jobUrl: jobUrl.default(""),
  appliedDate: appliedDate.default(""),
  interviewDate: interviewDate.default(""),
  interviewTime: interviewTime.default("")
})), controller.trackJob)

const report = express.Router({ mergeParams: true })
interviewRouter.use("/report/:interviewId", validateId("interviewId"), report)

report.get("/", controller.getReport)
report.delete("/", controller.deleteReport)
report.patch("/", validateBody(z.object({
  title: title.optional(),
  company: company.optional(),
  interviewDate: interviewDate.optional(),
  interviewTime: interviewTime.optional(),
  appliedDate: appliedDate.optional(),
  jobUrl: jobUrl.optional(),
  status: status.optional()
})), controller.updateReport)

report.get("/resume", controller.getReportResume)
report.get("/resume/file", controller.getReportResumeFile)

report.patch("/question", validateBody(z.object({
  type: questionType,
  index,
  confidence: z.number().int().min(0).max(3).optional(),
  bookmarked: z.boolean().optional(),
  note: z.string().trim().max(3000, "Notes can be up to 3,000 characters.").optional()
}).refine(
  ({ confidence, bookmarked, note }) => [confidence, bookmarked, note].some((value) => value !== undefined),
  "Nothing to save."
)), controller.updateQuestion)

report.patch("/task", validateBody(z.object({
  planIndex: index, taskIndex: index, done: z.boolean()
})), controller.updateTask)

report.post("/questions", validateBody(z.object({
  type: questionType,
  topic: z.string().trim().max(100, "Topics can be up to 100 characters.").default("")
})), generateLimit, controller.addQuestions)

report.post("/cover-letter", validateBody(z.object({
  tone: z.enum(COVER_LETTER_TONES, "Unknown tone.").default("warm")
})), generateLimit, controller.createCoverLetter)

report.put("/cover-letter", validateBody(z.object({
  body: z.string().trim().min(1, "The letter is empty.").max(8000, "Letters can be up to 8,000 characters.")
})), controller.saveCoverLetter)

interviewRouter.get("/resume/saved", controller.getSavedResume)
interviewRouter.get("/resume/saved/file", controller.getSavedResumeFile)

interviewRouter.post("/resume/pdf/:interviewId", validateId("interviewId"), resumePdfLimit, controller.downloadResumePdf)

module.exports = interviewRouter
