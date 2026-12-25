const ai = require("../services/ai.service.js")
const HttpError = require("../utils/http-error.js")

/** POST /api/preview. Open to anyone, and nothing is saved. */
async function previewQuestions(req, res) {
  const preview = await ai.generatePreview(req.body.jobDescription)
  if (!preview.questions.length) {
    throw new HttpError(422, "We couldn't find any questions in that. Paste the whole job post, including the requirements.")
  }
  res.json({ data: preview })
}

module.exports = { previewQuestions }
