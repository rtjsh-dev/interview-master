const mongoose = require("mongoose")

const APPLICATION_STATUSES = ["saved", "applied", "interviewing", "offer", "closed"]

// The AI writes the question fields. The user adds confidence, bookmarked and note.
const questionSchema = new mongoose.Schema({
  question: { type: String, required: [true, "Question is required."] },
  intention: { type: String, required: [true, "Intention is required."] },
  answer: { type: String, required: [true, "Answer is required."] },
  topic: String,
  difficulty: { type: String, enum: ["easy", "medium", "hard"] },
  // 0 not practiced, 1 shaky, 2 getting there, 3 ready
  confidence: { type: Number, min: 0, max: 3, default: 0 },
  bookmarked: { type: Boolean, default: false },
  note: { type: String, default: "" }
}, {
  _id: false
})

const skillGapSchema = new mongoose.Schema({
  skill: { type: String, required: [true, "Skill is required."] },
  severity: {
    type: String,
    enum: ["low", "medium", "high"],
    required: [true, "Severity is required."]
  },
  reason: String,
  action: String
}, {
  _id: false
})

const preparationPlanSchema = new mongoose.Schema({
  day: { type: Number, required: [true, "Day is required."] },
  focus: { type: String, required: [true, "Focus is required."] },
  tasks: [{ type: String, required: [true, "Task is required."] }],
  // Indexes into tasks
  doneTasks: { type: [Number], default: [] }
}, {
  _id: false
})

const interviewReportSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
    index: true
  },
  title: { type: String, required: [true, "Job title is required."] },
  company: { type: String, default: "" },
  status: { type: String, enum: APPLICATION_STATUSES, default: "saved" },
  // YYYY-MM-DD and HH:MM strings, so time zones can't shift them
  interviewDate: { type: String, default: "" },
  interviewTime: { type: String, default: "" },
  appliedDate: { type: String, default: "" },
  jobUrl: { type: String, default: "" },

  // Empty on jobs that are only being tracked, until questions are created for them
  jobDescription: { type: String, default: "" },
  // Resume text, plus the PDF if one was uploaded
  resume: String,
  resumeName: String,
  resumeFile: { type: mongoose.Schema.Types.ObjectId, ref: "resumeFile" },
  selfDescription: String,

  matchScore: { type: Number, min: 0, max: 100 },
  summary: String,
  strengths: [String],
  technicalQuestions: [questionSchema],
  behavioralQuestions: [questionSchema],
  skillGaps: [skillGapSchema],
  preparationPlan: [preparationPlanSchema],

  coverLetter: {
    body: String,
    tone: String,
    updatedAt: Date
  },
  generatedResumePdf: { type: Buffer, select: false }
}, {
  timestamps: true
})

// A time means nothing without a date
interviewReportSchema.pre("save", function () {
  if (!this.interviewDate) this.interviewTime = ""
})

const interviewReportModel = mongoose.model("InterviewReport", interviewReportSchema)

module.exports = interviewReportModel
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES
