const activityModel = require("../models/activity.model.js")

const DAY_MS = 24 * 60 * 60 * 1000
const toDay = (date) => date.toISOString().slice(0, 10)

/**
 * The user's own calendar day. The browser sends it because the server cannot know the
 * time zone; anything more than a day from the server's date is ignored.
 */
function localDay(req) {
  const day = req.get("x-local-day")
  const now = Date.now()
  const nearby = [now - DAY_MS, now, now + DAY_MS].map((time) => toDay(new Date(time)))
  return nearby.includes(day) ? day : nearby[1]
}

/** Records one unit of practice for today. Never fails the request it belongs to. */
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

/** Consecutive active days ending today, or yesterday if today has no practice yet. */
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
