const activityModel = require("../models/activity.model.js")
const mockSessionModel = require("../models/mock.model.js")
const interviewReportModel = require("../models/interviewreport.model.js")
const { listReportSummaries } = require("./interview.controller.js")
const { localDay, shiftDay, currentStreak } = require("../utils/activity.js")

const ACTIVITY_DAYS = 84

// Soonest upcoming interview, otherwise the newest open job, preferring one with questions
function pickFocus(reports, today) {
  const open = reports.filter((report) => !["offer", "closed"].includes(report.status))
  const upcoming = open
    .filter((report) => report.interviewDate >= today)
    .sort((a, b) => `${a.interviewDate} ${a.interviewTime}`.localeCompare(`${b.interviewDate} ${b.interviewTime}`))
  return upcoming[0] || open.find((report) => report.questionCount) || open[0] || null
}

async function nextSteps(report) {
  const { preparationPlan = [], technicalQuestions = [], behavioralQuestions = [] } =
    await interviewReportModel.findById(report._id)
      .select("preparationPlan technicalQuestions.question technicalQuestions.confidence behavioralQuestions.question behavioralQuestions.confidence")
      .lean()

  const tasks = preparationPlan.flatMap((day, planIndex) => (day.tasks || [])
    .map((task, taskIndex) => ({ task, planIndex, taskIndex, day: day.day, focus: day.focus }))
    .filter(({ taskIndex }) => !day.doneTasks?.includes(taskIndex)))

  const questions = [
    ...technicalQuestions.map((item, index) => ({ ...item, type: "technical", index })),
    ...behavioralQuestions.map((item, index) => ({ ...item, type: "behavioral", index }))
  ]
    .map((item) => ({ ...item, confidence: item.confidence || 0 }))
    .filter((item) => item.confidence < 3)
    // Shaky first, then not tried, then almost ready
    .sort((a, b) => [1, 0, 2][a.confidence] - [1, 0, 2][b.confidence])

  return { tasks: tasks.slice(0, 3), questions: questions.slice(0, 3) }
}

async function getDashboard(req, res) {
  const today = localDay(req)
  const [reports, activity, mocks] = await Promise.all([
    listReportSummaries(req.user.id),
    activityModel.find({ user: req.user.id }).select("day count -_id").sort({ day: 1 }).lean(),
    mockSessionModel.find({ user: req.user.id, status: "finished" })
      .select("title score finishedAt").sort({ finishedAt: 1 }).lean()
  ])

  const focus = pickFocus(reports, today)
  const firstDay = shiftDay(today, 1 - ACTIVITY_DAYS)

  res.json({
    data: {
      today,
      reports,
      focus: focus && { report: focus, ...await nextSteps(focus) },
      streak: currentStreak(activity.map((item) => item.day), today),
      activity: activity.filter((item) => item.day >= firstDay),
      mocks: mocks.slice(-12)
    }
  })
}

module.exports = { getDashboard }
