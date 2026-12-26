const HttpError = require("../utils/http-error.js")

const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {})
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message || "Please check the form and try again.")
  }
  req.body = result.data
  next()
}

const validateId = (name) => (req, res, next) => {
  if (!/^[a-f\d]{24}$/i.test(req.params[name] || "")) throw new HttpError(400, "That link is not valid.")
  next()
}

module.exports = { validateBody, validateId }
