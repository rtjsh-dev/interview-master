const { test, before, after, beforeEach, mock } = require("node:test")
const assert = require("node:assert/strict")

// Needs a test database, see verification.test.js
const uri = process.env.TEST_MONGO_URI
const skip = uri ? false : "TEST_MONGO_URI is not set"

if (uri && !/test/i.test(new URL(uri).pathname)) throw new Error("TEST_MONGO_URI must name a database with \"test\" in it, because these tests empty it.")

if (uri) {
  process.env.JWT_SECRET = "test-secret"
  process.env.GOOGLE_GENAI_API_KEY ||= "unused"
}

const mongoose = uri && require("mongoose")
const jwt = uri && require("jsonwebtoken")
const ai = uri && require("../services/ai.service.js")
const users = uri && require("../models/user.model.js")
const reports = uri && require("../models/interviewreport.model.js")

const POST = "We need someone who can build and run payment services in Node.js with a small team."
const RESUME = "Asha Rai. Backend developer in Dharan. Built payment services in Node.js for three years, and kept them running at night. "
const question = { question: "How do you handle a payment sent twice?", intention: "Care with money", answer: "Idempotency keys" }

let server
let asha
let bina

async function call(user, method, path, body) {
  const isForm = body instanceof FormData
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
    method,
    headers: { cookie: `token=${user.token}`, "x-local-day": today, ...(body && !isForm && { "content-type": "application/json" }) },
    body: isForm || !body ? body : JSON.stringify(body)
  })
  return { status: response.status, body: await response.json() }
}

const today = new Date().toISOString().slice(0, 10)
const track = (user, fields = {}) => call(user, "POST", "/interview/report", { title: "Backend developer", ...fields })

function createQuestions(user, reportId) {
  const form = new FormData()
  for (const [key, value] of Object.entries({ reportId, title: "Backend developer", jobDescription: POST, resumeText: RESUME, interviewDate: "2099-01-02" })) form.set(key, value)
  return call(user, "POST", "/interview", form)
}

before(async () => {
  if (!uri) return
  await mongoose.connect(uri, { dbName: `${new URL(uri).pathname.slice(1)}-tracking` })
  mock.method(ai, "generateInterviewReport", async () => ({ matchScore: 70, technicalQuestions: [question], behavioralQuestions: [question], skillGaps: [], preparationPlan: [] }))
  server = require("../src/app.js").listen(0)
})
after(async () => {
  if (!uri) return
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
  server.close()
})
beforeEach(async () => {
  if (!uri) return
  await Promise.all([users.deleteMany({}), reports.deleteMany({})])
  ;[asha, bina] = await Promise.all(["asha", "bina"].map(async (username) => {
    const user = await users.create({ username, email: `${username}@example.com`, emailVerified: true })
    return { id: user._id, token: jwt.sign({ id: user._id, username }, process.env.JWT_SECRET) }
  }))
})

test("a job can be tracked without a job post or resume", { skip }, async () => {
  const fields = { company: "Tillbrook", jobUrl: "https://example.com/jobs/1", appliedDate: "2099-01-01", status: "interviewing", interviewDate: "2099-01-05", interviewTime: "14:30" }
  const made = await track(asha, fields)
  assert.equal(made.status, 201)
  assert.partialDeepStrictEqual(made.body.data, { ...fields, questionCount: 0, matchScore: null })
  assert.equal((await track(asha)).body.data.status, "applied")

  assert.equal((await call(asha, "GET", "/interview/report")).body.data.length, 2)
  assert.equal((await call(bina, "GET", "/interview/report")).body.data.length, 0)
  assert.equal((await call(bina, "GET", `/interview/report/${made.body.data._id}`)).status, 404)
  assert.equal((await call({ token: "" }, "POST", "/interview/report", { title: "x" })).status, 401)
})

test("bad links and times are refused, and a time needs a date", { skip }, async () => {
  for (const fields of [{ jobUrl: "javascript:alert(1)" }, { interviewTime: "25:00" }, { appliedDate: "soon" }, { title: " " }]) {
    assert.equal((await track(asha, fields)).status, 400, JSON.stringify(fields))
  }
  assert.equal((await track(asha, { interviewTime: "10:00" })).body.data.interviewTime, "")

  const { _id } = (await track(asha, { interviewDate: "2099-01-05", interviewTime: "10:00" })).body.data
  const cleared = await call(asha, "PATCH", `/interview/report/${_id}`, { interviewDate: "" })
  assert.equal(cleared.body.data.interviewTime, "")
})

test("moving a job to Applied records the day, once", { skip }, async () => {
  const { _id, appliedDate } = (await track(asha, { status: "saved" })).body.data
  assert.equal(appliedDate, "")
  const path = `/interview/report/${_id}`
  assert.equal((await call(asha, "PATCH", path, { status: "applied" })).body.data.appliedDate, today)
  await call(asha, "PATCH", path, { appliedDate: "2020-05-05", status: "saved" })
  assert.equal((await call(asha, "PATCH", path, { status: "applied" })).body.data.appliedDate, "2020-05-05")
})

test("questions can be created later, on the same job", { skip }, async () => {
  const { _id } = (await track(asha, { jobUrl: "https://example.com/jobs/1", appliedDate: "2099-01-01", interviewTime: "09:15", interviewDate: "2099-01-02" })).body.data
  assert.equal((await call(asha, "POST", `/interview/report/${_id}/questions`, { type: "technical" })).status, 422)
  assert.equal((await createQuestions(bina, _id)).status, 404)

  const made = await createQuestions(asha, _id)
  assert.equal(made.status, 201)
  assert.partialDeepStrictEqual(made.body.data, { _id, status: "applied", jobUrl: "https://example.com/jobs/1", appliedDate: "2099-01-01", interviewTime: "09:15", matchScore: 70 })
  assert.equal(made.body.data.technicalQuestions.length, 1)
  assert.equal(await reports.countDocuments(), 1)
  assert.equal((await createQuestions(asha, _id)).status, 409)
})

test("Today prefers a job with questions when no interview is coming", { skip }, async () => {
  const older = (await track(asha)).body.data._id
  await createQuestions(asha, older)
  await call(asha, "PATCH", `/interview/report/${older}`, { interviewDate: "" })
  await track(asha, { title: "Newer" })
  const focus = async () => (await call(asha, "GET", "/dashboard")).body.data.focus.report.title
  assert.equal(await focus(), "Backend developer")
  await track(asha, { title: "Soon", status: "interviewing", interviewDate: "2099-03-01" })
  assert.equal(await focus(), "Soon")
})
