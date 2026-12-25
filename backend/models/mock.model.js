const mongoose = require("mongoose")

const mockQuestionSchema = new mongoose.Schema({
  type: { type: String, enum: ["technical", "behavioral"], required: true },
  // Position in the report's question list, used to update confidence after scoring
  sourceIndex: Number,
  question: { type: String, required: true },
  intention: String,
  guidance: String,
  answer: { type: String, default: "" },
  seconds: { type: Number, default: 0 },
  feedback: {
    score: { type: Number, min: 0, max: 10 },
    verdict: String,
    strengths: [String],
    improvements: [String],
    // Phrases from the answer, word for word, with a note on each
    marks: [{ _id: false, quote: String, kind: { type: String, enum: ["strong", "vague", "cut"] }, note: String }],
    betterAnswer: String
  }
}, {
  _id: false
})

const mockSessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
  report: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewReport", required: true },
  title: { type: String, required: true },
  focus: { type: String, enum: ["mixed", "technical", "behavioral"], default: "mixed" },
  questions: [mockQuestionSchema],
  status: { type: String, enum: ["active", "finished"], default: "active" },
  // Average of the scored answers, 0 to 100
  score: Number,
  finishedAt: Date
}, {
  timestamps: true
})

module.exports = mongoose.model("MockSession", mockSessionSchema)
