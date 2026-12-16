const pdfParse = require("pdf-parse")
const generateInterviewReport = require("../services/ai.service.js")
const { generatePdfFromHtml } = require("../services/pdf.service.js")
const interviewReportModel = require("../models/interviewreport.model.js")

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id || "")

function toReportResponse(report) {
  const reportData = typeof report.toObject === "function" ? report.toObject() : report
  const { resume, selfDescription, jobDescription, ...responseData } = reportData
  return responseData
}

/**
 * @description Controller to generate interview report based on user self description, resume and job description
 */
async function generateInterviewReportController(req, res) {
  const { title, selfDescription, jobDescription } = req.body
  if (!title?.trim() || !selfDescription?.trim() || !jobDescription?.trim() || !req.file) {
    return res.status(400).json({
      message: "Job title, job description, self-description, and resume are required."
    })
  }

  const resumeContent = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText()
  const interviewReportByAi = await generateInterviewReport({
    resume: resumeContent.text,
    selfDescription,
    jobDescription
  })

  const interviewReport = await interviewReportModel.create({
    user: req.user.id,
    title: title.trim(),
    resume: resumeContent.text,
    selfDescription,
    jobDescription,
    ...interviewReportByAi
  })
  res.status(201).json({
    message: "Interview Report generated successfully.",
    data: toReportResponse(interviewReport)
  })
}

/**
 * @description Controller to generate interview report interviewId
 */
async function getInterviewReportByIdController(req, res) {
  const { interviewId } = req.params

  if (!isValidObjectId(interviewId)) {
    return res.status(400).json({ message: "Invalid interview report ID." })
  }

  const interviewReport = await interviewReportModel.findOne({
    _id: interviewId,
    user: req.user.id
  })

  if (!interviewReport) {
    return res.status(404).json({
      message: "Interview Report not found."
    })
  }

  res.status(200).json({
    message: "Interview Report fetched successfully.",
    data: toReportResponse(interviewReport)
  })
}

/**
 * @description Controller to get all interview reports of a logged in user
 */
async function getAllInterviewReportsController(req, res) {
  const interviewReports = await interviewReportModel.find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .select("title matchScore createdAt")
  res.status(200).json({
    message: "Interview Reports fetched successfully.",
    data: interviewReports.map(toReportResponse)
  })
}

async function generateResumePdfController(req, res) {
  const { interviewReportId } = req.params
  if (!isValidObjectId(interviewReportId)) {
    return res.status(400).json({ message: "Invalid interview report ID." })
  }

  let generationStarted = false
  try {
    const report = await interviewReportModel.findOne({
      _id: interviewReportId,
      user: req.user.id
    }).select("resume jobDescription selfDescription +generatedResumePdf")

    if (!report) {
      return res.status(404).json({ message: "Interview report not found." })
    }
    if (!report.resume?.trim() || !report.jobDescription?.trim() || !report.selfDescription?.trim()) {
      return res.status(422).json({ message: "This report does not contain all source information needed to build a resume." })
    }

    let pdfBuffer = report.generatedResumePdf
      ? Buffer.from(report.generatedResumePdf)
      : null

    if (!pdfBuffer?.length) {
      generationStarted = true
      const resumeHtml = await generateInterviewReport.generateResumePdf(
        report.resume,
        report.jobDescription,
        report.selfDescription
      )
      pdfBuffer = await generatePdfFromHtml(resumeHtml)
      report.generatedResumePdf = pdfBuffer
      await report.save()
    }

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="resume.pdf"',
      "Content-Length": pdfBuffer.length
    })
    return res.status(200).send(pdfBuffer)
  } catch (error) {
    console.error("ATS resume generation failed:", error.message)
    return res.status(generationStarted ? 502 : 500).json({
      message: generationStarted
        ? "Unable to generate the ATS resume right now. Please try again."
        : "Unable to retrieve the interview report. Please try again."
    })
  }
}

module.exports = {
  generateInterviewReportController,
  getInterviewReportByIdController,
  getAllInterviewReportsController,
  generateResumePdfController
}