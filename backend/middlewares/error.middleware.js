const multer = require("multer")

function notFound(req, res) {
  res.status(404).json({ message: "Not found." })
}

// Express needs all 4 arguments to treat this as an error handler
function errorHandler(error, req, res, _next) {
  if (error instanceof multer.MulterError) {
    const tooLarge = error.field === "audio"
      ? "That recording is too long. Please answer in shorter parts."
      : "That file is larger than 1 MB. Please upload a smaller PDF."
    const message = error.code === "LIMIT_FILE_SIZE" ? tooLarge : "The upload could not be read. Please try again."
    return res.status(400).json({ message })
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: "That username or email is already in use." })
  }

  const status = error.expose && error.status ? error.status : 500
  if (status >= 500) console.error(`${req.method} ${req.path} failed:`, error.message)
  res.status(status).json({
    message: error.expose ? error.message : "Something went wrong on our side. Please try again."
  })
}

module.exports = { notFound, errorHandler }
