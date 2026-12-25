const { PDFParse } = require("pdf-parse")
const HttpError = require("../utils/http-error.js")

const MIN_RESUME_LENGTH = 100
const MAX_RESUME_LENGTH = 40_000

/** Reads the text of an uploaded resume, rejecting files with nothing to read in them. */
async function extractResumeText(buffer) {
  const parser = new PDFParse({ data: Uint8Array.from(buffer) })
  let text
  try {
    text = (await parser.getText({ pageJoiner: "" })).text.trim()
  } catch (error) {
    console.warn("Resume PDF could not be read:", error.message)
    throw new HttpError(422, "We couldn't open that PDF. Try exporting it again, or paste your resume as text.")
  } finally {
    await parser.destroy().catch(() => {})
  }
  if (text.length < MIN_RESUME_LENGTH) {
    throw new HttpError(422, "That PDF has no readable text, so it may be a scan. Paste your resume as text instead.")
  }
  return text.slice(0, MAX_RESUME_LENGTH)
}

module.exports = { extractResumeText, MIN_RESUME_LENGTH, MAX_RESUME_LENGTH }
