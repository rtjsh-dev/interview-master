const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")

const app = express()

app.use(express.json())
app.use(cookieParser())
const allowedOrigins = [
  process.env.FRONTEND_URL || "https://unodostresjob.vercel.app",
  "http://localhost:5173",
]

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}))

// require all the routes here
const authRouter = require("../routes/auth.routes.js")
const interviewRouter = require("../routes/interview.routes.js")

// using all the routes here
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

// app.get('/',(req,res)=>{
//   res.send("This is the response.")
// })


module.exports = app