const multer = require("multer")
const HttpError = require("../utils/http-error.js")

const uploadOne = ({ field, maxMegabytes, accepts, refusal }) => multer({
  storage: multer.memoryStorage(),
  // Browsers send file names as UTF-8, and not every name is in English
  defParamCharset: "utf8",
  limits: {
    fileSize: maxMegabytes * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, done) => {
    const accepted = accepts(file)
    done(accepted ? null : new HttpError(400, refusal), accepted)
  }
}).single(field)

const uploadResume = uploadOne({
  field: "resume",
  maxMegabytes: 1,
  accepts: (file) => file.mimetype === "application/pdf" || /\.pdf$/i.test(file.originalname),
  refusal: "Please upload your resume as a PDF."
})

// What browsers record: WebM in Chrome, Edge and Brave, Ogg or WebM in Firefox, MP4 in Safari
const uploadRecording = uploadOne({
  field: "audio",
  maxMegabytes: 10,
  accepts: (file) => ["audio/webm", "audio/ogg", "audio/mp4"].includes(file.mimetype),
  refusal: "This browser's recording format isn't supported. You can type your answer instead."
})

module.exports = { uploadResume, uploadRecording }
