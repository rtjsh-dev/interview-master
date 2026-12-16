require("dotenv").config()
const app = require("./src/app.js")
const connectToDB = require("./src/config/database.js")
// const generateInterviewReport = require("./services/ai.service.js")
const { resume, selfDescription, jobDescription } = require("./services/temp.js")

connectToDB()

// generateInterviewReport({ resume, selfDescription, jobDescription })
//   .then(() => console.log("Interview report generated"))
//   .catch(error => console.error("Failed to generate interview report:", error.message))

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
  console.log(`Server is running at port ${PORT}`)
})