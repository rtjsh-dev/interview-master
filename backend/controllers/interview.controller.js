const ai = require("../services/ai.service.js")
const { extractResumeText } = require("../services/resume.service.js")
const { keepFile, dropUnusedFile, sendFile } = require("../services/resumefile.service.js")
const { generatePdfFromHtml } = require("../services/pdf.service.js")
const interviewReportModel = require("../models/interviewreport.model.js")
const mockSessionModel = require("../models/mock.model.js")
const userModel = require("../models/user.model")
const HttpError = require("../utils/http-error.js")
const { localDay, recordActivity } = require("../utils/activity.js")

const MAX_QUESTIONS_PER_TYPE = 30
const DEFAULT_PLAN_DAYS = 7

/** The full report, without the resume text or anything else the page doesn't show. */
function toReportResponse(report) {
  const { resume, resumeName, resumeFile, selfDescription, generatedResumePdf, ...data } = report.toObject()
  return { ...data, uploadedResume: resume?.trim() ? { name: resumeName || "" } : null }
}

function toReportSummary(report) {
  const questions = [...(report.technicalQuestions || []), ...(report.behavioralQuestions || [])]
  const plan = report.preparationPlan || []
  return {
    _id: report._id,
    title: report.title,
    company: report.company || "",
    status: report.status || "saved",
    interviewDate: report.interviewDate || "",
    matchScore: report.matchScore ?? 0,
    createdAt: report.createdAt,
    questionCount: questions.length,
    practicedCount: questions.filter((item) => item.confidence > 0).length,
    // How many questions sit at each confidence level, from 0 (not practiced) to 3 (ready)
    readiness: [0, 1, 2, 3].map((level) => questions.filter((item) => (item.confidence || 0) === level).length),
    readyCount: questions.filter((item) => item.confidence === 3).length,
    taskCount: plan.reduce((sum, day) => sum + (day.tasks?.length || 0), 0),
    doneTaskCount: plan.reduce((sum, day) => sum + (day.doneTasks?.length || 0), 0)
  }
}

const SUMMARY_FIELDS = [
  "title company status interviewDate matchScore createdAt",
  "technicalQuestions.confidence behavioralQuestions.confidence",
  "preparationPlan.tasks preparationPlan.doneTasks"
].join(" ")

function listReportSummaries(userId) {
  return interviewReportModel.find({ user: userId })
    .sort({ createdAt: -1 })
    .select(SUMMARY_FIELDS)
    .lean()
    .then((reports) => reports.map(toReportSummary))
}

async function findReport(req, select = "") {
  const report = await interviewReportModel
    .findOne({ _id: req.params.interviewId, user: req.user.id })
    .select(select)
  if (!report) throw new HttpError(404, "We couldn't find that report.")
  return report
}

/** A plan that ends by the interview: 1 to 14 days, or a week when there is no date. */
function planLength(interviewDate, today) {
  if (!interviewDate) return DEFAULT_PLAN_DAYS
  const days = Math.round((Date.parse(interviewDate) - Date.parse(today)) / 86_400_000)
  return days < 0 ? DEFAULT_PLAN_DAYS : Math.min(14, Math.max(1, days))
}

async function resolveResume(req, user) {
  if (req.file) {
    return { name: req.file.originalname, text: await extractResumeText(req.file.buffer), upload: req.file.buffer }
  }
  if (req.body.resumeText) return { name: "Pasted resume", text: req.body.resumeText }
  if (req.body.useSavedResume && user.savedResume?.text) {
    return { name: user.savedResume.name, text: user.savedResume.text, file: user.savedResume.file }
  }
  throw new HttpError(400, "Please add your resume as a PDF or as text.")
}

/** POST /api/interview */
async function createReport(req, res) {
  const { title, company, interviewDate, jobDescription, selfDescription, remember } = req.body
  const user = await userModel.findById(req.user.id)
  if (!user) throw new HttpError(401, "Please sign in to continue.")

  const resume = await resolveResume(req, user)
  const generated = await ai.generateInterviewReport({
    title,
    company,
    resume: resume.text,
    selfDescription,
    jobDescription,
    planDays: planLength(interviewDate, localDay(req))
  })

  const { name: resumeName, text: resumeText } = resume
  const resumeFile = resume.upload ? await keepFile(user._id, resume.upload) : resume.file
  const report = await interviewReportModel.create({
    ...generated,
    user: user._id,
    title,
    company,
    interviewDate,
    status: interviewDate ? "interviewing" : "saved",
    resume: resumeText,
    resumeName,
    resumeFile,
    selfDescription,
    jobDescription
  })

  if (remember) {
    if (selfDescription) user.about = selfDescription
    const replaced = user.savedResume?.file
    if (!req.body.useSavedResume) user.savedResume = { name: resumeName, text: resumeText, file: resumeFile, savedAt: new Date() }
    await user.save()
    await dropUnusedFile(user._id, replaced)
  }
  await recordActivity(req)

  res.status(201).json({ message: "Your report is ready.", data: toReportResponse(report) })
}

/** GET /api/interview/report */
async function listReports(req, res) {
  res.json({ data: await listReportSummaries(req.user.id) })
}

/** GET /api/interview/report/:interviewId */
async function getReport(req, res) {
  res.json({ data: toReportResponse(await findReport(req)) })
}

/** PATCH /api/interview/report/:interviewId: title, company, status or interview date. */
async function updateReport(req, res) {
  const report = await findReport(req)
  report.set(req.body)
  await report.save()
  res.json({ message: "Saved.", data: toReportResponse(report) })
}

/** DELETE /api/interview/report/:interviewId */
async function deleteReport(req, res) {
  const report = await findReport(req, "resumeFile")
  await mockSessionModel.deleteMany({ report: report._id, user: req.user.id })
  await report.deleteOne()
  await dropUnusedFile(req.user.id, report.resumeFile)
  res.json({ message: "Report deleted." })
}

/** PATCH /api/interview/report/:interviewId/question: confidence, bookmark or note. */
async function updateQuestion(req, res) {
  const { type, index, ...changes } = req.body
  const path = `${type}Questions.${index}`
  const update = Object.fromEntries(Object.entries(changes).map(([key, value]) => [`${path}.${key}`, value]))

  const result = await interviewReportModel.updateOne(
    { _id: req.params.interviewId, user: req.user.id, [path]: { $exists: true } },
    { $set: update }
  )
  if (!result.matchedCount) throw new HttpError(404, "We couldn't find that question.")
  if (changes.confidence) await recordActivity(req)

  res.json({ message: "Saved." })
}

/** PATCH /api/interview/report/:interviewId/task: tick or untick a plan task. */
async function updateTask(req, res) {
  const { planIndex, taskIndex, done } = req.body
  const path = `preparationPlan.${planIndex}`

  const result = await interviewReportModel.updateOne(
    { _id: req.params.interviewId, user: req.user.id, [`${path}.tasks.${taskIndex}`]: { $exists: true } },
    { [done ? "$addToSet" : "$pull"]: { [`${path}.doneTasks`]: taskIndex } }
  )
  if (!result.matchedCount) throw new HttpError(404, "We couldn't find that task.")
  if (done) await recordActivity(req)

  res.json({ message: "Saved." })
}

/** POST /api/interview/report/:interviewId/questions: add more questions of one type. */
async function addQuestions(req, res) {
  const { type, topic } = req.body
  const field = `${type}Questions`
  const report = await findReport(req)

  const room = MAX_QUESTIONS_PER_TYPE - report[field].length
  if (room <= 0) throw new HttpError(400, `This report already has ${MAX_QUESTIONS_PER_TYPE} ${type} questions.`)

  const questions = await ai.generateMoreQuestions({ report, type, topic, count: Math.min(4, room) })
  report[field].push(...questions)
  await report.save()

  res.status(201).json({ message: `Added ${questions.length} questions.`, data: toReportResponse(report) })
}

/** POST /api/interview/report/:interviewId/cover-letter */
async function createCoverLetter(req, res) {
  const report = await findReport(req)
  if (!report.resume?.trim()) throw new HttpError(422, "This report has no resume to write from.")

  const { tone } = req.body
  report.coverLetter = { body: await ai.generateCoverLetter({ report, tone }), tone, updatedAt: new Date() }
  await report.save()
  res.status(201).json({ message: "Your cover letter is ready.", data: report.coverLetter })
}

/** PUT /api/interview/report/:interviewId/cover-letter: save the candidate's edits. */
async function saveCoverLetter(req, res) {
  const report = await findReport(req)
  report.set({ "coverLetter.body": req.body.body, "coverLetter.updatedAt": new Date() })
  await report.save()
  res.json({ message: "Saved.", data: report.coverLetter })
}

/** What someone gave us, for them to read again. `isFile` says whether the PDF is there too. */
const toResumeResponse = ({ name, text, file }) => ({ data: { name: name || "", text, isFile: Boolean(file) } })

/** The resume a report was written from. */
async function findReportResume(req) {
  const report = await findReport(req, "resume resumeName resumeFile")
  if (!report.resume?.trim()) throw new HttpError(404, "This report has no resume.")
  return { name: report.resumeName, text: report.resume, file: report.resumeFile }
}

async function findSavedResume(req) {
  const user = await userModel.findById(req.user.id).select("savedResume")
  if (!user?.savedResume?.text) throw new HttpError(404, "You have no saved resume.")
  return user.savedResume
}

/** GET /api/interview/report/:interviewId/resume, and /file for the PDF */
const getReportResume = async (req, res) => { res.json(toResumeResponse(await findReportResume(req))) }
const getReportResumeFile = async (req, res) => sendFile(res, req.user.id, (await findReportResume(req)).file)

/** GET /api/interview/resume/saved, and /file for the PDF */
const getSavedResume = async (req, res) => { res.json(toResumeResponse(await findSavedResume(req))) }
const getSavedResumeFile = async (req, res) => sendFile(res, req.user.id, (await findSavedResume(req)).file)

/** POST /api/interview/resume/pdf/:interviewId: cached after the first build. */
async function downloadResumePdf(req, res) {
  const report = await findReport(req, "resume jobDescription selfDescription +generatedResumePdf")
  if (!report.resume?.trim()) throw new HttpError(422, "This report has no resume to write from.")

  let pdf = report.generatedResumePdf ? Buffer.from(report.generatedResumePdf) : null
  if (!pdf?.length) {
    pdf = await generatePdfFromHtml(await ai.generateResumeHtml(report))
    report.generatedResumePdf = pdf
    await report.save()
  }

  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": 'attachment; filename="resume.pdf"',
    "Content-Length": pdf.length
  })
  res.send(pdf)
}

module.exports = {
  listReportSummaries,
  createReport,
  listReports,
  getReport,
  updateReport,
  deleteReport,
  updateQuestion,
  updateTask,
  addQuestions,
  createCoverLetter,
  saveCoverLetter,
  getReportResume,
  getReportResumeFile,
  getSavedResume,
  getSavedResumeFile,
  downloadResumePdf
}
