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

// Leaves out the resume text and other fields the page doesn't need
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
    interviewTime: report.interviewTime || "",
    appliedDate: report.appliedDate || "",
    jobUrl: report.jobUrl || "",
    // null until questions are created
    matchScore: report.matchScore ?? null,
    createdAt: report.createdAt,
    questionCount: questions.length,
    practicedCount: questions.filter((item) => item.confidence > 0).length,
    // Number of questions at each confidence level, 0 (not practiced) to 3 (ready)
    readiness: [0, 1, 2, 3].map((level) => questions.filter((item) => (item.confidence || 0) === level).length),
    readyCount: questions.filter((item) => item.confidence === 3).length,
    taskCount: plan.reduce((sum, day) => sum + (day.tasks?.length || 0), 0),
    doneTaskCount: plan.reduce((sum, day) => sum + (day.doneTasks?.length || 0), 0)
  }
}

const SUMMARY_FIELDS = [
  "title company status interviewDate interviewTime appliedDate jobUrl matchScore createdAt",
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

// 1 to 14 days, or a week if there's no interview date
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

async function trackJob(req, res) {
  const report = await interviewReportModel.create({ ...req.body, user: req.user.id })
  res.status(201).json({ message: "Job added.", data: toReportSummary(report) })
}

// The tracked job that questions are being created for
async function findTracked(req) {
  const report = await interviewReportModel.findOne({ _id: req.body.reportId, user: req.user.id })
  if (!report) throw new HttpError(404, "We couldn't find that job.")
  if (report.technicalQuestions.length || report.behavioralQuestions.length) {
    throw new HttpError(409, "This job already has questions.")
  }
  return report
}

async function createReport(req, res) {
  const { title, company, interviewDate, jobDescription, selfDescription, remember } = req.body
  const user = await userModel.findById(req.user.id)
  if (!user) throw new HttpError(401, "Please sign in to continue.")

  // Checked first, so no time is spent writing questions that can't be saved
  const tracked = req.body.reportId ? await findTracked(req) : null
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
  // A tracked job keeps its stage, link and dates
  const report = tracked || new interviewReportModel({
    user: user._id,
    status: interviewDate ? "interviewing" : "saved"
  })
  report.set({
    ...generated,
    title,
    company,
    interviewDate,
    resume: resumeText,
    resumeName,
    resumeFile,
    selfDescription,
    jobDescription
  })
  await report.save()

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

async function listReports(req, res) {
  res.json({ data: await listReportSummaries(req.user.id) })
}

async function getReport(req, res) {
  res.json({ data: toReportResponse(await findReport(req)) })
}

async function updateReport(req, res) {
  const report = await findReport(req)
  const justApplied = req.body.status === "applied" && report.status !== "applied"
  report.set(req.body)
  if (justApplied && !report.appliedDate) report.appliedDate = localDay(req)
  await report.save()
  res.json({ message: "Saved.", data: toReportResponse(report) })
}

async function deleteReport(req, res) {
  const report = await findReport(req, "resumeFile")
  await mockSessionModel.deleteMany({ report: report._id, user: req.user.id })
  await report.deleteOne()
  await dropUnusedFile(req.user.id, report.resumeFile)
  res.json({ message: "Report deleted." })
}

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

async function addQuestions(req, res) {
  const { type, topic } = req.body
  const field = `${type}Questions`
  const report = await findReport(req)
  if (!report.jobDescription?.trim()) throw new HttpError(422, "Create the questions for this job first.")

  const room = MAX_QUESTIONS_PER_TYPE - report[field].length
  if (room <= 0) throw new HttpError(400, `This report already has ${MAX_QUESTIONS_PER_TYPE} ${type} questions.`)

  const questions = await ai.generateMoreQuestions({ report, type, topic, count: Math.min(4, room) })
  report[field].push(...questions)
  await report.save()

  res.status(201).json({ message: `Added ${questions.length} questions.`, data: toReportResponse(report) })
}

async function createCoverLetter(req, res) {
  const report = await findReport(req)
  if (!report.resume?.trim()) throw new HttpError(422, "This report has no resume to write from.")

  const { tone } = req.body
  report.coverLetter = { body: await ai.generateCoverLetter({ report, tone }), tone, updatedAt: new Date() }
  await report.save()
  res.status(201).json({ message: "Your cover letter is ready.", data: report.coverLetter })
}

async function saveCoverLetter(req, res) {
  const report = await findReport(req)
  report.set({ "coverLetter.body": req.body.body, "coverLetter.updatedAt": new Date() })
  await report.save()
  res.json({ message: "Saved.", data: report.coverLetter })
}

// isFile is true when we have the PDF and not just the text
const toResumeResponse = ({ name, text, file }) => ({ data: { name: name || "", text, isFile: Boolean(file) } })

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

const getReportResume = async (req, res) => { res.json(toResumeResponse(await findReportResume(req))) }
const getReportResumeFile = async (req, res) => sendFile(res, req.user.id, (await findReportResume(req)).file)

const getSavedResume = async (req, res) => { res.json(toResumeResponse(await findSavedResume(req))) }
const getSavedResumeFile = async (req, res) => sendFile(res, req.user.id, (await findSavedResume(req)).file)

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
  trackJob,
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
