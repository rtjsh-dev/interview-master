const { test, before, after, beforeEach, mock } = require("node:test")
const assert = require("node:assert/strict")
const { makePdf } = require("./helpers/pdf.js")

// Needs a database of its own, which it empties. See verification.test.js.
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
const files = uri && require("../models/resumefile.model.js")

const MEGABYTE = 1024 * 1024
const TEXT = "Asha Rai. Backend developer in Dharan. Built payment services in Node.js for three years, and kept them running at night. "
const pdf = makePdf(TEXT)
const other = makePdf(`${TEXT} Second version.`)

let server
let asha
let bina

async function call(user, method, path, body) {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
    method,
    headers: { cookie: `token=${user.token}`, ...(body && !(body instanceof FormData) && { "content-type": "application/json" }) },
    body: body instanceof FormData || !body ? body : JSON.stringify(body)
  })
  const bytes = Buffer.from(await response.arrayBuffer())
  const isJson = response.headers.get("content-type")?.includes("json")
  return { status: response.status, headers: response.headers, body: isJson ? JSON.parse(bytes) : bytes }
}

function addJob(user, { file, name = "resume.pdf", ...fields } = {}) {
  const form = new FormData()
  form.set("title", "Backend developer")
  form.set("jobDescription", "We need someone who can build and run payment services in Node.js with a small team.")
  for (const [key, value] of Object.entries(fields)) form.set(key, value)
  if (file) form.set("resume", new Blob([file], { type: "application/pdf" }), name)
  return call(user, "POST", "/interview", form)
}

before(async () => {
  if (!uri) return
  await mongoose.connect(uri, { dbName: `${new URL(uri).pathname.slice(1)}-resumes` })
  await files.init()
  mock.method(ai, "generateInterviewReport", async () => ({ matchScore: 70, technicalQuestions: [], behavioralQuestions: [], skillGaps: [], preparationPlan: [] }))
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
  await Promise.all([users.deleteMany({}), reports.deleteMany({}), files.deleteMany({})])
  ;[asha, bina] = await Promise.all(["asha", "bina"].map(async (username) => {
    const user = await users.create({ username, email: `${username}@example.com`, emailVerified: true })
    return { id: user._id, email: user.email, token: jwt.sign({ id: user._id, username }, process.env.JWT_SECRET) }
  }))
})

test("an uploaded resume can be opened by its owner and nobody else", { skip }, async () => {
  const made = await addJob(asha, { file: pdf, name: "राजेश résumé.pdf" })
  assert.equal(made.status, 201)
  assert.deepEqual(made.body.data.uploadedResume, { name: "राजेश résumé.pdf" })
  assert.ok(!("resume" in made.body.data) && !("resumeFile" in made.body.data))

  const path = `/interview/report/${made.body.data._id}/resume`
  const read = await call(asha, "GET", path)
  assert.equal(read.body.data.isFile, true)
  assert.match(read.body.data.text, /payment services/)
  const file = await call(asha, "GET", `${path}/file`)
  assert.equal(file.headers.get("content-type"), "application/pdf")
  assert.ok(file.body.equals(pdf), "the file comes back exactly as it was uploaded")

  assert.equal((await call(bina, "GET", path)).status, 404)
  assert.equal((await call(bina, "GET", `${path}/file`)).status, 404)
  assert.equal((await call({ token: "" }, "GET", `${path}/file`)).status, 401)
  assert.equal((await call(asha, "GET", "/interview/resume/saved")).status, 404, "it isn't saved unless asked")
})

test("resumes can be up to 1 MB", { skip }, async () => {
  assert.equal(makePdf(TEXT, MEGABYTE).length, MEGABYTE)
  assert.equal((await addJob(asha, { file: makePdf(TEXT, MEGABYTE) })).status, 201)
  const tooBig = await addJob(asha, { file: makePdf(TEXT, MEGABYTE + 1) })
  assert.equal(tooBig.status, 400)
  assert.match(tooBig.body.message, /1 MB/)
})

test("one upload is stored once, and goes when nothing uses it", { skip }, async () => {
  const first = await addJob(asha, { file: pdf, remember: "true" })
  const again = await addJob(asha, { useSavedResume: "true" })
  await addJob(bina, { file: pdf })
  assert.equal(await files.countDocuments({ user: asha.id }), 1)
  assert.equal(await files.countDocuments({ user: bina.id }), 1)
  assert.ok((await call(asha, "GET", "/interview/resume/saved/file")).body.equals(pdf))
  assert.ok((await call(asha, "GET", `/interview/report/${again.body.data._id}/resume/file`)).body.equals(pdf))

  await call(asha, "PATCH", "/auth/me", { removeSavedResume: true })
  await call(asha, "DELETE", `/interview/report/${first.body.data._id}`)
  assert.equal(await files.countDocuments({ user: asha.id }), 1, "a report still uses it")
  await call(asha, "DELETE", `/interview/report/${again.body.data._id}`)
  assert.equal(await files.countDocuments({ user: asha.id }), 0)
  assert.equal(await files.countDocuments({ user: bina.id }), 1)
})

test("a new saved resume takes the place of the last one", { skip }, async () => {
  const made = await addJob(asha, { file: pdf, remember: "true" })
  await call(asha, "DELETE", `/interview/report/${made.body.data._id}`)
  assert.equal(await files.countDocuments(), 1)
  await addJob(asha, { file: other, remember: "true" })
  assert.equal(await files.countDocuments(), 1)
  assert.ok((await call(asha, "GET", "/interview/resume/saved/file")).body.equals(other))
})

test("pasted and older resumes show their text", { skip }, async () => {
  const pasted = await addJob(asha, { resumeText: TEXT, remember: "true" })
  const path = `/interview/report/${pasted.body.data._id}/resume`
  assert.deepEqual((await call(asha, "GET", path)).body.data, { name: "Pasted resume", text: TEXT.trim(), isFile: false })
  assert.equal((await call(asha, "GET", `${path}/file`)).status, 404)

  const old = await reports.create({ user: asha.id, title: "Old", jobDescription: "Old", resume: TEXT })
  assert.equal((await call(asha, "GET", `/interview/report/${old._id}/resume`)).body.data.isFile, false)
})

test("deleting the account deletes its files", { skip }, async () => {
  await addJob(asha, { file: pdf, remember: "true" })
  await addJob(bina, { file: pdf })
  assert.equal((await call(asha, "DELETE", "/auth/me", { confirmEmail: asha.email })).status, 200)
  assert.equal(await files.countDocuments({ user: asha.id }), 0)
  assert.equal(await files.countDocuments({ user: bina.id }), 1)
})
