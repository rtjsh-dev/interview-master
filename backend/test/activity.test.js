const test = require("node:test")
const assert = require("node:assert/strict")
const { currentStreak, localDay, shiftDay } = require("../utils/activity.js")

const request = (day) => ({ get: () => day })

test("shifts days across months and leap years", () => {
  assert.equal(shiftDay("2028-03-01", -1), "2028-02-29")
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01")
})

test("counts a streak that ends today", () => {
  assert.equal(currentStreak(["2026-12-23", "2026-12-24", "2026-12-25"], "2026-12-25"), 3)
})

test("keeps yesterday's streak alive until today is over", () => {
  assert.equal(currentStreak(["2026-12-23", "2026-12-24"], "2026-12-25"), 2)
})

test("ends a streak after a missed day", () => {
  assert.equal(currentStreak(["2026-12-22", "2026-12-23"], "2026-12-25"), 0)
  assert.equal(currentStreak([], "2026-12-25"), 0)
})

test("accepts the browser's day only when it is near the server's", () => {
  const today = new Date().toISOString().slice(0, 10)
  assert.equal(localDay(request(shiftDay(today, 1))), shiftDay(today, 1))
  assert.equal(localDay(request("2001-01-01")), today)
  assert.equal(localDay(request(undefined)), today)
})
