const express = require("express")
const { z } = require("zod")
const controller = require("../controllers/mock.controller.js")
const { authUser } = require("../middlewares/auth.middleware.js")
const { uploadRecording } = require("../middlewares/file.middleware.js")
const { evaluateLimit, speechLimit, transcribeLimit } = require("../middlewares/ratelimit.middleware.js")
const { validateBody, validateId } = require("../middlewares/validate.middleware.js")

const mockRouter = express.Router()
mockRouter.use(authUser)

mockRouter.get("/", controller.listSessions)
mockRouter.post("/", validateBody(z.object({
  reportId: z.string().regex(/^[a-f\d]{24}$/i, "Please choose a report."),
  focus: z.enum(["mixed", "technical", "behavioral"]).default("mixed"),
  count: z.number().int().min(1).max(10).default(5)
})), controller.startSession)

mockRouter.post("/transcribe", transcribeLimit, uploadRecording, controller.transcribe)

mockRouter.use("/:sessionId", validateId("sessionId"))
mockRouter.get("/:sessionId", controller.getSession)
mockRouter.get("/:sessionId/question/:index/speech", speechLimit, controller.readQuestion)
mockRouter.delete("/:sessionId", controller.deleteSession)
mockRouter.post("/:sessionId/finish", controller.finishSession)
mockRouter.post("/:sessionId/answer", validateBody(z.object({
  index: z.number().int().min(0).max(20),
  answer: z.string("Please write or record an answer.").trim()
    .min(20, "Please give a fuller answer (at least 20 characters).")
    .max(6000, "Answers can be up to 6,000 characters."),
  seconds: z.number().int().min(0).max(7200).default(0)
})), evaluateLimit, controller.answerQuestion)

module.exports = mockRouter
