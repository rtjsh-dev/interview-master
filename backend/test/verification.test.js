const { test, before, after, beforeEach, mock } = require("node:test")
const assert = require("node:assert/strict")

// Needs a database of its own, which it empties. For example:
// TEST_MONGO_URI=mongodb://127.0.0.1:27017/interview-master-test npm test
const uri = process.env.TEST_MONGO_URI
const skip = uri ? false : "TEST_MONGO_URI is not set"

if (uri && !/test/i.test(new URL(uri).pathname)) throw new Error("TEST_MONGO_URI must name a database with \"test\" in it, because these tests empty it.")

if (uri) {
  process.env.JWT_SECRET = "test-secret"
  process.env.GOOGLE_CLIENT_ID = "test-client"
  process.env.GOOGLE_GENAI_API_KEY ||= "unused"
}

const mongoose = uri && require("mongoose")
const bcrypt = uri && require("bcryptjs")
const mail = uri && require("../services/mail.service.js")
const verification = uri && require("../services/verification.service.js")
const users = uri && require("../models/user.model.js")
const pendings = uri && require("../models/verification.model.js")

let server
let sent
const lastCode = () => sent.at(-1).code
const wrong = (code) => String((Number(code) + 1) % 1_000_000).padStart(6, "0")
const waitedAMinute = (id) => pendings.updateOne({ _id: id }, { lastSentAt: new Date(Date.now() - 61_000) })

async function post(path, body) {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth${path}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
  })
  return { status: response.status, body: await response.json(), session: /token=ey/.test(response.headers.get("set-cookie") || "") }
}
const status = (expected) => (error) => error.status === expected

before(async () => {
  if (!uri) return
  // Each test file gets its own database, because they run side by side
  await mongoose.connect(uri, { dbName: `${new URL(uri).pathname.slice(1)}-codes` })
  await Promise.all([users.init(), pendings.init()])
  mock.method(mail, "sendCode", async (email, code) => { sent.push({ email, code }) })
  server = require("../src/app.js").listen(0)
})
after(async () => {
  if (!uri) return
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
  server.close()
})
beforeEach(async () => {
  sent = []
  if (uri) await Promise.all([users.deleteMany({}), pendings.deleteMany({})])
})

test("signing up makes no account until the code comes back", { skip }, async () => {
  const asked = await post("/register", { username: "asha", email: "Asha@Example.com", password: "long enough" })
  assert.equal(asked.status, 202)
  assert.equal(asked.session, false)
  assert.equal(sent[0].email, "asha@example.com")
  assert.ok(!JSON.stringify(asked.body).includes(lastCode()), "the code must not be in the response")
  assert.equal(await users.countDocuments(), 0)

  const { id } = asked.body.verification
  const bad = await post("/verify", { id, code: wrong(lastCode()) })
  assert.equal(bad.status, 400)
  assert.equal(bad.session, false)

  const good = await post("/verify", { id, code: lastCode() })
  assert.equal(good.status, 200)
  assert.equal(good.session, true)
  assert.equal(good.body.user.email, "asha@example.com")

  assert.equal((await post("/verify", { id, code: lastCode() })).status, 410, "a code works once")
  const login = await post("/login", { email: "asha@example.com", password: "long enough" })
  assert.equal(login.status, 200)
  assert.equal(login.session, true)
  assert.equal(sent.length, 1, "a confirmed address isn't asked again")
})

test("an account from before codes is asked for one, once", { skip }, async () => {
  await users.collection.insertOne({ username: "old", email: "Old@Example.com", password: await bcrypt.hash("long enough", 4) })
  assert.equal((await post("/login", { email: "Old@Example.com", password: "wrong" })).status, 400)
  assert.equal(sent.length, 0, "a wrong password sends nothing")

  const asked = await post("/login", { email: "Old@Example.com", password: "long enough" })
  assert.equal(asked.status, 202)
  assert.equal(asked.session, false)
  assert.equal((await post("/verify", { id: asked.body.verification.id, code: lastCode() })).session, true)
  assert.equal((await post("/login", { email: "Old@Example.com", password: "long enough" })).session, true)
  assert.equal(sent.length, 1)
})

test("five wrong codes end the code, even all at once", { skip }, async () => {
  const { id } = await verification.start("a@example.com", { signUp: { username: "a" } })
  const code = lastCode()
  const results = await Promise.allSettled(Array.from({ length: 20 }, () => verification.redeem(id, wrong(code))))
  assert.equal(results.filter(({ reason }) => reason.status === 400).length, 4)
  await assert.rejects(verification.redeem(id, code), status(410))
})

test("a right code sent twice at once is used once", { skip }, async () => {
  const { id } = await verification.start("a@example.com", { signUp: { username: "a" } })
  const results = await Promise.allSettled([1, 2, 3].map(() => verification.redeem(id, lastCode())))
  assert.equal(results.filter(({ status: outcome }) => outcome === "fulfilled").length, 1)
})

test("codes run out after ten minutes", { skip }, async () => {
  const { id } = await verification.start("a@example.com", { signUp: { username: "a" } })
  await pendings.updateOne({ _id: id }, { codeExpiresAt: new Date(Date.now() - 1) })
  await assert.rejects(verification.redeem(id, lastCode()), status(410))
})

test("a new code replaces the old one, and only after a minute", { skip }, async () => {
  const { id } = await verification.start("a@example.com", { signUp: { username: "a" } })
  const first = lastCode()
  await assert.rejects(verification.resend(id), status(429))
  await waitedAMinute(id)
  await verification.resend(id)
  if (first !== lastCode()) await assert.rejects(verification.redeem(id, first), status(400))
  assert.equal((await verification.redeem(id, lastCode())).email, "a@example.com")
})

test("an address gets at most five codes an hour", { skip }, async () => {
  const { id } = await verification.start("a@example.com", { signUp: { username: "a" } })
  await waitedAMinute(id)
  await verification.resend(id)
  for (let count = 0; count < 3; count++) await verification.start("a@example.com", { signUp: { username: "a" } })
  await assert.rejects(verification.start("a@example.com", { signUp: { username: "a" } }), status(429))
  await verification.start("b@example.com", { signUp: { username: "b" } })
  assert.equal(sent.length, 6)
})

test("an email that couldn't be sent leaves nothing behind", { skip }, async (t) => {
  t.mock.method(mail, "sendCode", async () => { throw new Error("no mail server") })
  await assert.rejects(verification.start("a@example.com", { signUp: { username: "a" } }))
  assert.equal(await pendings.countDocuments(), 0)
})

test("the owner signing in with Google removes a password nobody confirmed", { skip }, async (t) => {
  const { OAuth2Client } = require("google-auth-library")
  t.mock.method(OAuth2Client.prototype, "verifyIdToken", async ({ idToken }) => ({
    getPayload: () => ({ sub: `id-${idToken}`, email: idToken, email_verified: true })
  }))
  const password = await bcrypt.hash("long enough", 4)
  await users.create([
    { username: "guess", email: "victim@example.com", password },
    { username: "sure", email: "sure@example.com", password, emailVerified: true }
  ])

  assert.equal((await post("/google", { credential: "victim@example.com" })).body.user.hasPassword, false)
  assert.equal((await post("/login", { email: "victim@example.com", password: "long enough" })).status, 400)
  assert.equal((await post("/google", { credential: "sure@example.com" })).body.user.hasPassword, true)
  assert.equal((await post("/login", { email: "sure@example.com", password: "long enough" })).session, true)
  assert.equal(sent.length, 0)
})
