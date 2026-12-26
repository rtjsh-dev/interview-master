const express = require("express")
const { z } = require("zod")
const authController = require("../controllers/auth.controller")
const { authUser } = require("../middlewares/auth.middleware.js")
const { authLimit } = require("../middlewares/ratelimit.middleware.js")
const { validateBody } = require("../middlewares/validate.middleware.js")

const authRouter = express.Router()

const email = z.string("Please enter your email.").trim().pipe(z.email("Please enter a valid email address."))
const username = z.string("Please choose a username.").trim()
  .min(3, "Usernames need at least 3 characters.")
  .max(40, "Usernames can be up to 40 characters.")
const newPassword = z.string("Please enter a password.")
  .min(8, "Passwords need at least 8 characters.")
  .max(72, "Passwords can be up to 72 characters.")

authRouter.post("/google", authLimit, validateBody(z.object({
  credential: z.string("Missing Google credential.").min(1, "Missing Google credential.")
})), authController.googleLogin)

authRouter.post("/register", authLimit, validateBody(z.object({
  username, email, password: newPassword
})), authController.register)

authRouter.post("/login", authLimit, validateBody(z.object({
  email, password: z.string("Please enter your password.").min(1, "Please enter your password.")
})), authController.login)

const verificationId = z.uuid("Go back and enter your details again.")

authRouter.post("/verify", authLimit, validateBody(z.object({
  id: verificationId,
  code: z.string("Please enter the code.").trim().regex(/^\d{6}$/, "The code has 6 digits.")
})), authController.verify)

authRouter.post("/verify/resend", authLimit, validateBody(z.object({ id: verificationId })), authController.resendCode)

authRouter.post("/logout", authController.logout)

authRouter.get("/get-me", authUser, authController.getMe)

authRouter.patch("/me", authUser, validateBody(z.object({
  username: username.optional(),
  name: z.string().trim().max(80, "Names can be up to 80 characters.").optional(),
  about: z.string().trim().max(5000, "Please keep this under 5,000 characters.").optional(),
  removeSavedResume: z.boolean().optional()
})), authController.updateMe)

authRouter.put("/password", authUser, authLimit, validateBody(z.object({
  currentPassword: z.string().default(""), newPassword
})), authController.changePassword)

authRouter.delete("/me", authUser, validateBody(z.object({
  confirmEmail: z.string("Type your email to confirm.").trim().min(1, "Type your email to confirm.")
})), authController.deleteMe)

module.exports = authRouter
