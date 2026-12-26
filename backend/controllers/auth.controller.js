const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const { OAuth2Client } = require("google-auth-library")
const userModel = require("../models/user.model")
const tokenBlacklistModel = require("../models/blacklist.model")
const interviewReportModel = require("../models/interviewreport.model.js")
const mockSessionModel = require("../models/mock.model.js")
const activityModel = require("../models/activity.model.js")
const resumeFileModel = require("../models/resumefile.model.js")
const { dropUnusedFile } = require("../services/resumefile.service.js")
const verification = require("../services/verification.service.js")
const HttpError = require("../utils/http-error.js")

const googleClient = new OAuth2Client()
const SESSION_MS = 7 * 24 * 60 * 60 * 1000

function getAuthCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production"
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  }
}

function startSession(res, user) {
  const token = jwt.sign(
    { id: user._id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  )
  res.cookie("token", token, { ...getAuthCookieOptions(), maxAge: SESSION_MS })
}

function toUserResponse(user) {
  return {
    id: user._id,
    username: user.username,
    name: user.name || "",
    email: user.email,
    avatar: user.avatar || "",
    about: user.about || "",
    savedResume: user.savedResume?.text
      ? { name: user.savedResume.name, savedAt: user.savedResume.savedAt }
      : null,
    hasPassword: Boolean(user.password)
  }
}

/** Older accounts may hold an email with capitals, so match both spellings. */
const emailMatch = (email) => ({ $in: [...new Set([email, email.toLowerCase()])] })

async function findCurrentUser(req) {
  const user = await userModel.findById(req.user.id)
  if (!user) throw new HttpError(401, "Please sign in to continue.")
  return user
}

/** POST /api/auth/google: sign in or register with a Google Identity credential. */
async function googleLogin(req, res) {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID
  if (!clientId) throw new HttpError(500, "Google sign-in is not configured on the server.")

  let profile
  try {
    // Verifies signature, expiry and that the token was issued for this client ID
    const ticket = await googleClient.verifyIdToken({ idToken: req.body.credential, audience: clientId })
    profile = ticket.getPayload()
  } catch (error) {
    console.error("Google sign-in failed:", error.message)
    throw new HttpError(401, "Google sign-in failed. Please try again.")
  }
  if (!profile?.sub || !profile.email || !profile.email_verified) {
    throw new HttpError(401, "Google account email is not verified.")
  }

  let user = await userModel.findOne({ $or: [{ googleId: profile.sub }, { email: profile.email }] })
  if (!user) {
    user = await userModel.create({
      googleId: profile.sub,
      username: `${profile.email.split("@")[0]}_${profile.sub.slice(-6)}`,
      email: profile.email,
      name: profile.name,
      avatar: profile.picture,
      emailVerified: true
    })
  } else if (!user.googleId) {
    user.googleId = profile.sub // link to an existing email account
    // Nobody has shown that this address was theirs, so whoever chose the password may not be its owner.
    // The owner is here now, and can set a new one in Settings.
    if (!user.emailVerified) user.password = undefined
    user.emailVerified = true
    user.name ||= profile.name
    user.avatar ||= profile.picture
    await user.save()
  }

  startSession(res, user)
  res.json({ user: toUserResponse(user) })
}

/** POST /api/auth/register: emails a code. The account is made once the code comes back. */
async function register(req, res) {
  const { username, email, password } = req.body

  if (await userModel.exists({ $or: [{ username }, { email: emailMatch(email) }] })) {
    throw new HttpError(409, "An account with that email or username already exists.")
  }

  const signUp = { username, password: await bcrypt.hash(password, 10) }
  res.status(202).json({ verification: await verification.start(email.toLowerCase(), { signUp }) })
}

/** POST /api/auth/verify: finishes a sign-up or login with the code that was emailed. */
async function verify(req, res) {
  const { email, user: userId, signUp } = await verification.redeem(req.body.id, req.body.code)

  let user
  if (userId) {
    user = await userModel.findByIdAndUpdate(userId, { emailVerified: true }, { returnDocument: "after" })
    if (!user) throw new HttpError(410, "That account no longer exists.")
  } else {
    // Someone may have taken the username or address since the code was sent
    if (await userModel.exists({ $or: [{ username: signUp.username }, { email: emailMatch(email) }] })) {
      throw new HttpError(409, "An account with that email or username already exists.")
    }
    user = await userModel.create({ username: signUp.username, email, password: signUp.password, emailVerified: true })
  }

  startSession(res, user)
  res.json({ message: "Signed in.", user: toUserResponse(user) })
}

/** POST /api/auth/verify/resend */
async function resendCode(req, res) {
  res.json({ verification: await verification.resend(req.body.id) })
}

/** POST /api/auth/login: emails a code first if the address has never been confirmed. */
async function login(req, res) {
  const { email, password } = req.body
  const user = await userModel.findOne({ email: emailMatch(email) })

  if (user && !user.password) {
    throw new HttpError(400, "This account uses Google sign-in. Please continue with Google.")
  }
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(400, "Invalid email or password.")
  }

  // Google has already confirmed the address of a linked account
  if (!user.emailVerified && !user.googleId) {
    return res.status(202).json({ verification: await verification.start(user.email, { user: user._id }) })
  }

  startSession(res, user)
  res.json({ message: "Signed in.", user: toUserResponse(user) })
}

/** POST /api/auth/logout: clears the cookie and blocks the token from being reused. */
async function logout(req, res) {
  const { token } = req.cookies
  if (token) await tokenBlacklistModel.create({ token })
  res.clearCookie("token", getAuthCookieOptions())
  res.json({ message: "Signed out." })
}

/** GET /api/auth/get-me */
async function getMe(req, res) {
  res.json({ user: toUserResponse(await findCurrentUser(req)) })
}

/** PATCH /api/auth/me */
async function updateMe(req, res) {
  const user = await findCurrentUser(req)
  const { removeSavedResume, ...fields } = req.body

  if (fields.username && fields.username !== user.username && await userModel.exists({ username: fields.username })) {
    throw new HttpError(409, "That username is taken.")
  }
  user.set(fields)
  const removed = removeSavedResume && user.savedResume?.file
  if (removeSavedResume) user.savedResume = undefined
  await user.save()
  if (removed) await dropUnusedFile(user._id, removed)

  res.json({ message: "Saved.", user: toUserResponse(user) })
}

/** PUT /api/auth/password: change a password, or set the first one on a Google account. */
async function changePassword(req, res) {
  const user = await findCurrentUser(req)
  const { currentPassword, newPassword } = req.body

  if (user.password && !(await bcrypt.compare(currentPassword, user.password))) {
    throw new HttpError(400, "Your current password is not correct.")
  }
  user.password = await bcrypt.hash(newPassword, 10)
  await user.save()

  res.json({ message: "Password updated.", user: toUserResponse(user) })
}

/** DELETE /api/auth/me: removes the account and everything it owns. */
async function deleteMe(req, res) {
  const user = await findCurrentUser(req)
  if (req.body.confirmEmail.toLowerCase() !== user.email.toLowerCase()) {
    throw new HttpError(400, "That doesn't match your account email.")
  }

  await Promise.all([
    interviewReportModel.deleteMany({ user: user._id }),
    mockSessionModel.deleteMany({ user: user._id }),
    activityModel.deleteMany({ user: user._id }),
    resumeFileModel.deleteMany({ user: user._id })
  ])
  await user.deleteOne()
  await tokenBlacklistModel.create({ token: req.cookies.token })

  res.clearCookie("token", getAuthCookieOptions())
  res.json({ message: "Your account and all its data have been deleted." })
}

module.exports = { googleLogin, register, login, verify, resendCode, logout, getMe, updateMe, changePassword, deleteMe }
