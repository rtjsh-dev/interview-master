const { createHmac, randomInt, timingSafeEqual } = require("node:crypto")
const verificationModel = require("../models/verification.model.js")
const mail = require("./mail.service.js")
const HttpError = require("../utils/http-error.js")

const CODE_MINUTES = 10
const MAX_TRIES = 5
const RESEND_SECONDS = 60
// Per email address, so nobody can spam someone's inbox
const MAX_SENDS_PER_HOUR = 5

const makeCode = () => String(randomInt(1_000_000)).padStart(6, "0")

// A 6-digit code is easy to guess from a plain hash, so mix in the server secret
const hashCode = (id, code) => createHmac("sha256", process.env.JWT_SECRET).update(`${id}:${code}`).digest("hex")
const isSame = (a, b) => timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"))

const codeExpiry = () => new Date(Date.now() + CODE_MINUTES * 60 * 1000)

async function checkSendLimit(email) {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000)
  const [recent] = await verificationModel.aggregate([
    { $match: { email, createdAt: { $gt: hourAgo } } },
    { $group: { _id: null, sends: { $sum: "$sends" } } }
  ])
  if (recent?.sends >= MAX_SENDS_PER_HOUR) {
    throw new HttpError(429, "We've sent several codes to that address already. Use the latest one, or try again in an hour.")
  }
}

const toResponse = ({ _id, email }, emailed) => ({ id: _id, email, emailed, resendIn: RESEND_SECONDS, minutes: CODE_MINUTES })

// details has either user (existing account) or signUp (new account)
async function start(email, details) {
  await checkSendLimit(email)
  const code = makeCode()
  const pending = new verificationModel({ email, ...details, codeExpiresAt: codeExpiry() })
  pending.codeHash = hashCode(pending._id, code)
  await pending.save()
  let emailed
  try {
    emailed = await mail.sendCode(email, code, CODE_MINUTES)
  } catch (error) {
    // Don't count emails that failed to send
    await pending.deleteOne()
    throw error
  }
  return toResponse(pending, emailed)
}

async function resend(id) {
  const pending = await verificationModel.findById(id)
  if (!pending) throw new HttpError(410, "This has expired. Go back and enter your details again.")
  await checkSendLimit(pending.email)

  const code = makeCode()
  // Check and update in one query so a double click sends one email
  const updated = await verificationModel.findOneAndUpdate(
    { _id: id, lastSentAt: { $lte: new Date(Date.now() - RESEND_SECONDS * 1000) } },
    { $set: { codeHash: hashCode(id, code), codeExpiresAt: codeExpiry(), tries: 0, lastSentAt: new Date() }, $inc: { sends: 1 } }
  )
  if (!updated) throw new HttpError(429, "Please wait a minute before asking for another code.")
  return toResponse(pending, await mail.sendCode(pending.email, code, CODE_MINUTES))
}

async function redeem(id, code) {
  // Count the attempt before checking, so parallel guesses are counted too
  const pending = await verificationModel.findOneAndUpdate(
    { _id: id, tries: { $lt: MAX_TRIES }, codeExpiresAt: { $gt: new Date() } },
    { $inc: { tries: 1 } },
    { returnDocument: "after" }
  )
  if (!pending) throw new HttpError(410, "That code no longer works. Ask for a new one.")

  if (!isSame(pending.codeHash, hashCode(id, code))) {
    const left = MAX_TRIES - pending.tries
    if (!left) throw new HttpError(410, "That isn't the right code, and it was the last try. Ask for a new one.")
    throw new HttpError(400, `That isn't the right code. You have ${left} ${left === 1 ? "try" : "tries"} left.`)
  }

  const { deletedCount } = await verificationModel.deleteOne({ _id: id, codeHash: pending.codeHash })
  if (!deletedCount) throw new HttpError(410, "That code has already been used.")
  return pending
}

module.exports = { start, resend, redeem }
