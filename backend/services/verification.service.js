const { createHmac, randomInt, timingSafeEqual } = require("node:crypto")
const verificationModel = require("../models/verification.model.js")
const mail = require("./mail.service.js")
const HttpError = require("../utils/http-error.js")

const CODE_MINUTES = 10
const MAX_TRIES = 5
const RESEND_SECONDS = 60
// Per address, so nobody can use the form to fill someone else's inbox
const MAX_SENDS_PER_HOUR = 5

const makeCode = () => String(randomInt(1_000_000)).padStart(6, "0")

// Six digits are quick to guess from a plain hash, so the server's secret goes in as well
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

/** Emails a code. `details` holds the `user` to confirm, or the `signUp` to carry out. */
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
    // An email that never left shouldn't count towards the limit
    await pending.deleteOne()
    throw error
  }
  return toResponse(pending, emailed)
}

/** Emails a new code, which replaces the last one. */
async function resend(id) {
  const pending = await verificationModel.findById(id)
  if (!pending) throw new HttpError(410, "This has expired. Go back and enter your details again.")
  await checkSendLimit(pending.email)

  const code = makeCode()
  // Checked and changed in one step, so two quick clicks send one email
  const updated = await verificationModel.findOneAndUpdate(
    { _id: id, lastSentAt: { $lte: new Date(Date.now() - RESEND_SECONDS * 1000) } },
    { $set: { codeHash: hashCode(id, code), codeExpiresAt: codeExpiry(), tries: 0, lastSentAt: new Date() }, $inc: { sends: 1 } }
  )
  if (!updated) throw new HttpError(429, "Please wait a minute before asking for another code.")
  return toResponse(pending, await mail.sendCode(pending.email, code, CODE_MINUTES))
}

/** Uses up the code and returns what was waiting for it. */
async function redeem(id, code) {
  // The try is counted before the code is compared, so many guesses at once still count one by one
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
