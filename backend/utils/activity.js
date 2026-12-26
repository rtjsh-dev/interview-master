const activityModel = require("../models/activity.model.js")

const DAY_MS = 24 * 60 * 60 * 1000
const toDay = (date) => date.toISOString().slice(0, 10)

// The browser sends its date because we don't know the user's time zone.
// Ignored if it's more than a day off.
function localDay(req) {
  const day = req.get("x-local-day")
  const now = Date.now()
  const nearby = [now - DAY_MS, now, now + DAY_MS].map((time) => toDay(new Date(time)))
  return nearby.includes(day) ? day : nearby[1]
}

// Never fails the request it's part of
async function recordActivity(req) {
  try {
    await activityModel.updateOne(
      { user: req.user.id, day: localDay(req) },
      { $inc: { count: 1 } },
      { upsert: true }
    )
  } catch (error) {
    console.error("Could not record activity:", error.message)
  }
}

function shiftDay(day, offset) {
  return toDay(new Date(Date.parse(`${day}T00:00:00Z`) + offset * DAY_MS))
}

// Days in a row, ending today or yesterday
function currentStreak(days, today) {
  const active = new Set(days)
  let cursor = active.has(today) ? today : shiftDay(today, -1)
  let streak = 0
  while (active.has(cursor)) {
    streak += 1
    cursor = shiftDay(cursor, -1)
  }
  return streak
}

module.exports = { localDay, recordActivity, shiftDay, currentStreak }
