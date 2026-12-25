const puppeteer = require("puppeteer")
const sanitizeHtml = require("sanitize-html")
const HttpError = require("../utils/http-error.js")

const ALLOWED_RESUME_TAGS = [
  "h1", "h2", "h3", "h4", "p", "div", "section", "span",
  "ul", "ol", "li", "strong", "b", "em", "i", "br", "hr"
]

function sanitizeResumeHtml(htmlContent) {
  if (typeof htmlContent !== "string" || !htmlContent.trim()) {
    throw new Error("Resume content is empty.")
  }
  if (htmlContent.length > 100_000) {
    throw new Error("Generated resume content exceeds the permitted size.")
  }

  const safeHtml = sanitizeHtml(htmlContent, {
    allowedTags: ALLOWED_RESUME_TAGS,
    allowedAttributes: {},
    disallowedTagsMode: "discard",
    // Do not allow arbitrary links, embedded media, scripts, stylesheets or remote resources.
    allowedSchemes: [],
    allowProtocolRelative: false
  })
  if (safeHtml.length > 100_000) {
    throw new Error("Sanitized resume content exceeds the permitted size.")
  }
  return safeHtml
}

async function generatePdfFromHtml(htmlContent) {
  const safeHtml = sanitizeResumeHtml(htmlContent)
  if (!safeHtml.trim()) throw new Error("Resume content could not be safely rendered.")

  let browser
  try {
    const launchOptions = { headless: true }
    // Set PUPPETEER_NO_SANDBOX=true on Linux hosts that require Chromium sandbox flags.
    if (process.platform === "linux" && (
      process.getuid?.() === 0 || process.env.PUPPETEER_NO_SANDBOX === "true"
    )) {
      launchOptions.args = ["--no-sandbox", "--disable-setuid-sandbox"]
    }

    browser = await puppeteer.launch(launchOptions)
    const page = await browser.newPage()
    await page.setContent(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ATS Resume</title>
  <style>
    * { box-sizing: border-box; }
    body { color: #202124; font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; line-height: 1.4; margin: 0; }
    h1 { font-size: 22pt; line-height: 1.15; margin: 0 0 8pt; }
    h2 { border-bottom: 1px solid #9aa0a6; font-size: 12pt; margin: 16pt 0 6pt; padding-bottom: 3pt; text-transform: uppercase; }
    h3, h4 { font-size: 10.5pt; margin: 8pt 0 3pt; }
    p { margin: 3pt 0 6pt; }
    ul, ol { margin: 3pt 0 8pt; padding-left: 18pt; }
    li { margin: 0 0 3pt; }
    hr { border: 0; border-top: 1px solid #d5d7da; margin: 8pt 0; }
  </style>
</head>
<body>${safeHtml}</body>
</html>`, { waitUntil: "load" })

    const pdfBytes = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "16mm", right: "17mm", bottom: "16mm", left: "17mm" }
    })
    return Buffer.from(pdfBytes)
  } catch (error) {
    console.error("Resume PDF rendering failed:", error.message)
    throw new HttpError(502, "We couldn't build the resume PDF. Please try again later.")
  } finally {
    if (browser) await browser.close().catch((error) => {
      console.error("Failed to close Puppeteer browser:", error.message)
    })
  }
}

module.exports = { generatePdfFromHtml, sanitizeResumeHtml }
