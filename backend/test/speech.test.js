const { test, before, after, beforeEach, mock } = require("node:test")
const assert = require("node:assert/strict")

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
const HttpError = require("../utils/http-error.js")
const users = uri && require("../models/user.model.js")
const sessions = uri && require("../models/mock.model.js")

const QUESTION = "Tell me about yourself."
const sound = Buffer.from("RIFF sound")

let server
let asha
let bina
let session
let speak

const makeUser = async (username) => {
  const user = await users.create({ username, email: `${username}@example.com`, password: "unused" })
  return { id: user.id, token: jwt.sign({ id: user.id, username }, process.env.JWT_SECRET) }
}

const listen = (user, index) => fetch(
  `http://127.0.0.1:${server.address().port}/api/mock/${session.id}/question/${index}/speech`,
  { headers: { cookie: `token=${user.token}` } }
)

before(async () => {
  if (!uri) return
  // The test files run at the same time, so each has its own database
  const address = new URL(uri)
  address.pathname += "_speech"
  await mongoose.connect(address.href)
  server = require("../src/app.js").listen(0)
})

beforeEach(async () => {
  if (!uri) return
  await mongoose.connection.dropDatabase()
  asha = await makeUser("asha")
  bina = await makeUser("bina")
  session = await sessions.create({
    user: asha.id,
    report: new mongoose.Types.ObjectId(),
    title: "Backend developer",
    questions: [{ type: "behavioral", question: QUESTION }]
  })
  mock.restoreAll()
  speak = mock.method(ai, "generateSpeech", async () => sound)
})

after(async () => {
  if (!uri) return
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
  server.close()
})

test("a question is read out, and the browser may keep the recording", { skip }, async () => {
  const response = await listen(asha, 0)
  assert.equal(response.status, 200)
  assert.match(response.headers.get("content-type"), /^audio\/wav/)
  assert.match(response.headers.get("cache-control"), /private/)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), sound)
  assert.deepEqual(speak.mock.calls[0].arguments, [QUESTION])
})

test("nobody else can listen, and a question that isn't there isn't read", { skip }, async () => {
  assert.equal((await listen(bina, 0)).status, 404)
  for (const index of ["1", "-1", "length", "0.5"]) assert.equal((await listen(asha, index)).status, 404)
  assert.equal(speak.mock.callCount(), 0)
})

test("a failed reading says so and isn't kept", { skip }, async () => {
  speak.mock.mockImplementation(async () => { throw new HttpError(502, "Try again.") })
  const response = await listen(asha, 0)
  assert.equal(response.status, 502)
  assert.equal(response.headers.get("cache-control"), null)
  assert.equal((await response.json()).message, "Try again.")
})
