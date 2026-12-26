const { createHash } = require("node:crypto")
const resumeFileModel = require("../models/resumefile.model.js")
const interviewReportModel = require("../models/interviewreport.model.js")
const userModel = require("../models/user.model.js")
const HttpError = require("../utils/http-error.js")

/** Keeps an uploaded PDF and returns its id. The same file again gets the id it already has. */
async function keepFile(user, data) {
  const hash = createHash("sha256").update(data).digest("hex")
  const { _id } = await resumeFileModel.findOneAndUpdate(
    { user, hash },
    { $setOnInsert: { data } },
    { upsert: true, returnDocument: "after", projection: "_id" }
  )
  return _id
}

/** Deletes a file once no report and no saved resume needs it. */
async function dropUnusedFile(user, file) {
  if (!file) return
  const [report, saved] = await Promise.all([
    interviewReportModel.exists({ user, resumeFile: file }),
    userModel.exists({ _id: user, "savedResume.file": file })
  ])
  if (!report && !saved) await resumeFileModel.deleteOne({ _id: file, user })
}

async function sendFile(res, user, file) {
  const found = file && await resumeFileModel.findOne({ _id: file, user })
  if (!found) throw new HttpError(404, "We only have the text of that resume, not the file.")
  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": "inline",
    "Cache-Control": "private, no-store"
  })
  res.send(Buffer.from(found.data))
}

module.exports = { keepFile, dropUnusedFile, sendFile }
