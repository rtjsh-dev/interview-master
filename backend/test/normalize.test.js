const test = require("node:test")
const assert = require("node:assert/strict")
const { normalizeReport, normalizeQuestions, matchMarks } = require("../services/normalize.js")

const complete = { question: "Why us?", intention: "Motivation.", answer: "Be specific." }

test("keeps complete questions as written, with topic and difficulty", () => {
  const [item] = normalizeQuestions([{ ...complete, topic: " Fit ", difficulty: "Hard" }])
  assert.deepEqual(item, { ...complete, topic: "Fit", difficulty: "hard" })
})

test("does not mistake quoted JSON in an answer for the question's own fields", () => {
  const answer = 'Show a payload such as {"question": "wrong"} and explain it.'
  assert.equal(normalizeQuestions([{ ...complete, answer }])[0].question, complete.question)
})

test("recovers fields serialised inside one string", () => {
  const [item] = normalizeQuestions(['question": "Why us?", "intention": "Motivation.", "answer": "Be specific."'])
  assert.deepEqual([item.question, item.intention, item.answer], Object.values(complete))
})

test("joins a question that was split across two objects", () => {
  const items = normalizeQuestions([{ question: "Why us?" }, { intention: "Motivation.", answer: "Be specific." }])
  assert.equal(items.length, 1)
  assert.equal(items[0].answer, "Be specific.")
})

test("leaves missing answers empty instead of inventing text", () => {
  assert.equal(normalizeQuestions([{ question: "Why us?" }])[0].answer, "")
})

test("reads snake_case reports and clamps the score", () => {
  const report = normalizeReport({
    match_score: "140",
    technical_questions: [complete],
    skill_gaps: ["Lacks Docker", { name: "Go", severity: "LOW" }],
    preparation_plan: ["Day 3: rehearse"]
  })
  assert.equal(report.matchScore, 100)
  assert.equal(report.technicalQuestions.length, 1)
  assert.deepEqual(report.skillGaps.map((gap) => gap.severity), ["high", "low"])
  assert.equal(report.preparationPlan[0].day, 3)
})

test("does not turn a missing score into zero", () => {
  assert.equal(normalizeReport({}).matchScore, undefined)
})

test("keeps only marks that quote the answer, in reading order and without overlaps", () => {
  const answer = "So, basically I moved some things around. We shipped on time."
  const marks = matchMarks(answer, [
    { quote: "“we shipped on time”", kind: "strong", note: "A result." },
    { quote: "moved some things", kind: "vague", note: "Which things?" },
    { quote: "some things around", kind: "vague", note: "Overlaps the one before." },
    { quote: "I led the team", kind: "strong", note: "Never said." },
    { quote: "So, basically", kind: "cut", note: "" }
  ])
  assert.deepEqual(marks.map((mark) => mark.quote), ["moved some things", "We shipped on time"])
  assert.deepEqual(matchMarks(answer, undefined), [])
})
