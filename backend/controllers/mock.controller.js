const ai = require("../services/ai.service.js")
const interviewReportModel = require("../models/interviewreport.model.js")
const mockSessionModel = require("../models/mock.model.js")
const HttpError = require("../utils/http-error.js")
const { recordActivity } = require("../utils/activity.js")

function shuffle(items) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** Random questions, with the ones the candidate is least sure of first in line. */
function pickQuestions(report, focus, count) {
  const pool = (type) => shuffle(report[`${type}Questions`].map((item, sourceIndex) => ({
    type,
    sourceIndex,
    confidence: item.confidence,
    question: item.question,
    intention: item.intention,
    guidance: item.answer
  }))).sort((a, b) => a.confidence - b.confidence)

  if (focus !== "mixed") return pool(focus).slice(0, count)

  const behavioral = pool("behavioral").slice(0, Math.floor(count / 2))
  const technical = pool("technical").slice(0, count - behavioral.length)
  return shuffle([...behavioral, ...technical])
}

/** Hides the guidance for questions that haven't been answered yet. */
function toSessionResponse(session) {
  const data = session.toObject()
  data.questions = data.questions.map(({ guidance, intention, ...question }) => (
    question.feedback?.verdict ? { ...question, intention } : { ...question, feedback: null }
  ))
  return data
}

async function findSession(req) {
  const session = await mockSessionModel.findOne({ _id: req.params.sessionId, user: req.user.id })
  if (!session) throw new HttpError(404, "We couldn't find that mock interview.")
  return session
}

/** POST /api/mock */
async function startSession(req, res) {
  const { reportId, focus, count } = req.body
  const report = await interviewReportModel.findOne({ _id: reportId, user: req.user.id })
  if (!report) throw new HttpError(404, "We couldn't find that report.")

  const questions = pickQuestions(report, focus, count)
  if (!questions.length) throw new HttpError(422, "This report has no questions of that type.")

  const session = await mockSessionModel.create({
    user: req.user.id,
    report: report._id,
    title: report.title,
    focus,
    questions
  })
  res.status(201).json({ data: toSessionResponse(session) })
}

/** GET /api/mock */
async function listSessions(req, res) {
  const sessions = await mockSessionModel.find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .select("report title focus status score createdAt finishedAt questions.feedback.score")
    .lean()
  res.json({
    data: sessions.map(({ questions, ...session }) => ({
      ...session,
      questionCount: questions.length,
      answeredCount: questions.filter((item) => item.feedback?.score !== undefined).length
    }))
  })
}

/** GET /api/mock/:sessionId */
async function getSession(req, res) {
  res.json({ data: toSessionResponse(await findSession(req)) })
}

/** POST /api/mock/transcribe: write down a spoken answer. The recording isn't kept. */
async function transcribe(req, res) {
  if (!req.file?.size) throw new HttpError(400, "The recording was empty. Please try again.")
  const text = await ai.transcribeSpeech({ audio: req.file.buffer, mimeType: req.file.mimetype })
  res.json({ data: { text } })
}

/** GET /api/mock/:sessionId/question/:index/speech: the question read out, for browsers without a voice. */
async function readQuestion(req, res) {
  const session = await findSession(req)
  const question = session.questions[Number(req.params.index)]
  if (!question) throw new HttpError(404, "We couldn't find that question.")
  const speech = await ai.generateSpeech(question.question)
  // A question never changes, so hearing it again doesn't have to ask Google again
  res.set("Cache-Control", "private, max-age=86400").type("audio/wav").send(speech)
}

/** POST /api/mock/:sessionId/answer: score one answer. */
async function answerQuestion(req, res) {
  const { index, answer, seconds } = req.body
  const session = await findSession(req)
  const question = session.questions[index]
  if (!question) throw new HttpError(404, "We couldn't find that question.")
  if (session.status === "finished") throw new HttpError(409, "This mock interview is already finished.")

  const report = await interviewReportModel.findOne({ _id: session.report, user: req.user.id })
  if (!report) throw new HttpError(404, "The report for this mock interview was deleted.")

  const feedback = await ai.evaluateAnswer({ title: session.title, question, answer, resume: report.resume })
  Object.assign(question, { answer, seconds, feedback })
  await session.save()

  // A scored answer says how ready they are, so carry it back to the report.
  const source = report[`${question.type}Questions`][question.sourceIndex]
  if (source?.question === question.question) {
    source.confidence = feedback.score >= 8 ? 3 : feedback.score >= 5 ? 2 : 1
    await report.save()
  }
  await recordActivity(req)

  res.json({ data: toSessionResponse(session) })
}

/** POST /api/mock/:sessionId/finish */
async function finishSession(req, res) {
  const session = await findSession(req)
  if (session.status === "active") {
    const scores = session.questions.map((item) => item.feedback?.score).filter((score) => score !== undefined)
    if (!scores.length) throw new HttpError(400, "Answer at least one question before finishing.")
    session.score = Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length * 10)
    session.status = "finished"
    session.finishedAt = new Date()
    await session.save()
  }
  res.json({ data: toSessionResponse(session) })
}

/** DELETE /api/mock/:sessionId */
async function deleteSession(req, res) {
  const session = await findSession(req)
  await session.deleteOne()
  res.json({ message: "Mock interview deleted." })
}

module.exports = { startSession, listSessions, getSession, transcribe, readQuestion, answerQuestion, finishSession, deleteSession }
