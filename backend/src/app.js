const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const helmet = require("helmet")
const { notFound, errorHandler } = require("../middlewares/error.middleware.js")

const app = express()

const isProduction = process.env.NODE_ENV === "production"
const siteOrigins = [
  process.env.FRONTEND_URL || "https://interviewmaster.trajesh.com.np",
  "http://localhost:5173",
].map((origin) => origin.replace(/\/$/, ""))

// Vite moves to the next free port when 5173 is taken, so any local port works in development.
const isAllowedOrigin = (origin) => (
  siteOrigins.includes(origin) || (!isProduction && /^http:\/\/localhost:\d+$/.test(origin))
)

// Hosts such as Render put one proxy in front of the app. Rate limits need the real client IP.
if (isProduction) app.set("trust proxy", 1)

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }))
app.use(cors({ origin: (origin, done) => done(null, !origin || isAllowedOrigin(origin)), credentials: true }))

// The session cookie is SameSite=None in production, so refuse writes from other sites.
app.use((req, res, next) => {
  const origin = req.get("origin")
  const isWrite = !["GET", "HEAD", "OPTIONS"].includes(req.method)
  if (isWrite && origin && !isAllowedOrigin(origin)) {
    return res.status(403).json({ message: "This origin is not allowed." })
  }
  next()
})

app.use(express.json({ limit: "200kb" }))
app.use(cookieParser())

app.get("/api/health", (req, res) => res.json({ status: "ok" }))
app.use("/api/auth", require("../routes/auth.routes.js"))
app.use("/api/interview", require("../routes/interview.routes.js"))
app.use("/api/mock", require("../routes/mock.routes.js"))
app.use("/api/dashboard", require("../routes/dashboard.routes.js"))
app.use("/api/preview", require("../routes/preview.routes.js"))

app.use(notFound)
app.use(errorHandler)

module.exports = app
