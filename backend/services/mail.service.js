const nodemailer = require("nodemailer")
const HttpError = require("../utils/http-error.js")

/** The settings that production can't do without. */
const MAIL_ENV = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"]

let transport

function getTransport() {
  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT) || 587
  const secure = port === 465
  transport ??= nodemailer.createTransport({
    host,
    port,
    secure,
    // Passwords and codes never travel unencrypted, except to a mail server on this computer
    requireTLS: !secure && !["localhost", "127.0.0.1"].includes(host),
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000
  })
  return transport
}

const codeEmail = (code, minutes) => ({
  subject: `${code} is your Interview Master code`,
  text: [
    `Your Interview Master code is ${code}`,
    `Type it on the page where you're signing in. It works for ${minutes} minutes.`,
    "If you didn't ask for this, you can ignore this email. Don't share the code with anyone."
  ].join("\n\n"),
  html: `<!doctype html>
<html lang="en"><body style="margin:0;padding:32px 16px;background:#eff3f8;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px">
      <tr><td style="padding:32px">
        <p style="margin:0 0 24px;font-size:16px;font-weight:bold;color:#2563eb">Interview Master</p>
        <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3">Here’s your code</h1>
        <p style="margin:0 0 24px;font-size:16px;line-height:1.5">Type it on the page where you’re signing in. It works for ${minutes} minutes.</p>
        <p style="margin:0 0 24px;padding:18px;border-radius:10px;background:#e4eefe;font-size:34px;font-weight:bold;letter-spacing:8px;text-align:center">${code}</p>
        <p style="margin:0;font-size:14px;line-height:1.5;color:#475569">If you didn’t ask for this, you can ignore this email. Don’t share the code with anyone.</p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`
})

/**
 * Sends a sign-in code. Without a mail server, which only development allows, it goes to the terminal instead.
 * Returns whether it was emailed.
 */
async function sendCode(email, code, minutes) {
  if (!process.env.SMTP_HOST && process.env.NODE_ENV !== "production") {
    console.log(`No SMTP_HOST in .env, so this code wasn't emailed. Code for ${email}: ${code}`)
    return false
  }
  try {
    await getTransport().sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: email, ...codeEmail(code, minutes) })
    return true
  } catch (error) {
    console.error("A code could not be emailed:", error.message)
    // EENVELOPE means the address was refused. Anything else is a problem with the mail server or its settings.
    throw error.code === "EENVELOPE"
      ? new HttpError(400, "We couldn't send an email to that address. Check it and try again.")
      : new HttpError(503, "We can't send emails right now. Please try again in a few minutes.")
  }
}

module.exports = { MAIL_ENV, codeEmail, sendCode }
