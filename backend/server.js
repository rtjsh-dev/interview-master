require("dotenv").config()
const app = require("./src/app.js")
const connectToDB = require("./src/config/database.js")

const REQUIRED_ENV = ["MONGO_URI", "JWT_SECRET", "GOOGLE_GENAI_API_KEY"]
const missing = REQUIRED_ENV.filter((name) => !process.env[name])
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`)
  process.exit(1)
}

const PORT = process.env.PORT || 3000

connectToDB()

// Express calls this for a failed start too, such as a port another project is using.
app.listen(PORT, (error) => {
  if (error) {
    console.error(error.code === "EADDRINUSE"
      ? `Port ${PORT} is already used by another program. Stop it, or set PORT here and VITE_API_URL in frontend/.env.local.`
      : `The server could not start: ${error.message}`)
    process.exit(1)
  }
  console.log(`Server is running at port ${PORT}`)
})
