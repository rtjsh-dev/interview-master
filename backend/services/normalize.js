// Gemini sometimes returns snake_case keys, fields merged into one string or split questions.
// This fixes the shape but never adds missing text.

const cleanString = (value) => typeof value === "string" ? value.trim() : ""
const cleanList = (value) => Array.isArray(value) ? value.map(cleanString).filter(Boolean) : []

const LABELLED_QUESTION = /^["']?question["']?\s*:/i
const ANSWER_KEYS = ["answer", "suggestedanswer", "suggested_answer", "idealanswer", "guidance"]

function extractFragments(text) {
  const fragments = {}
  if (typeof text !== "string") return fragments

  // Matches strings like: question": "...", "intention": "...", "answer": "..."
  const pattern = /(?:^|[,{])\s*"?([a-zA-Z_]+)"?\s*:\s*"((?:[^"\\]|\\.)*)"/g
  for (const [, rawKey, rawValue] of text.matchAll(pattern)) {
    const key = rawKey.toLowerCase()
    const value = cleanString(rawValue.replace(/\\(["\\])/g, "$1"))
    if (key === "question") fragments.question = value
    else if (key === "intention" || key === "intent") fragments.intention = value
    else if (ANSWER_KEYS.includes(key)) fragments.answer = value
  }
  return fragments
}

function normalizeQuestions(questions, intentions = [], answers = []) {
  const normalized = []

  for (const item of Array.isArray(questions) ? questions : []) {
    if (typeof item === "string") {
      const fragments = extractFragments(item)
      const found = fragments.question || fragments.intention || fragments.answer
      normalized.push({
        question: found ? fragments.question || "" : cleanString(item),
        intention: fragments.intention || "",
        answer: fragments.answer || ""
      })
      continue
    }
    if (typeof item !== "object" || item === null) continue

    let question = cleanString(item.question ?? item.text ?? item.prompt)
    let intention = cleanString(item.intention ?? item.intent ?? item.purpose ?? item.rationale)
    let answer = cleanString(item.answer ?? item.suggestedAnswer ?? item.suggested_answer ?? item.idealAnswer ?? item.guidance)

    if (!question || !intention || !answer || LABELLED_QUESTION.test(question)) {
      const fragments = Object.assign({}, ...Object.values(item).map(extractFragments))
      if (LABELLED_QUESTION.test(question)) question = ""
      question = fragments.question || question
      intention = fragments.intention || intention
      answer = fragments.answer || answer
    }

    // No question here, so it belongs to the previous one
    const previous = normalized.at(-1)
    if (!question && previous) {
      previous.intention ||= intention
      previous.answer ||= answer
      continue
    }

    const difficulty = cleanString(item.difficulty).toLowerCase()
    normalized.push({
      question,
      intention,
      answer,
      topic: cleanString(item.topic) || undefined,
      difficulty: ["easy", "medium", "hard"].includes(difficulty) ? difficulty : undefined
    })
  }

  normalized.forEach((item, index) => {
    item.intention ||= cleanString(intentions[index])
    item.answer ||= cleanString(answers[index])
  })

  return normalized.filter((item) => item.question)
}

function normalizeSkillGap(gap) {
  if (typeof gap === "object" && gap !== null) {
    const severity = cleanString(gap.severity).toLowerCase()
    return {
      skill: cleanString(gap.skill ?? gap.name),
      severity: ["low", "medium", "high"].includes(severity) ? severity : "medium",
      reason: cleanString(gap.reason) || undefined,
      action: cleanString(gap.action) || undefined
    }
  }
  const skill = cleanString(gap)
  return { skill, severity: /lacks|missing/i.test(skill) ? "high" : "medium" }
}

function normalizePlanDay(item, index) {
  if (typeof item === "object" && item !== null) {
    const day = Number(item.day ?? item.dayNumber ?? item.day_number)
    return {
      day: Number.isFinite(day) ? day : index + 1,
      focus: cleanString(item.focus ?? item.topic ?? item.title),
      tasks: typeof item.tasks === "string" ? cleanList([item.tasks]) : cleanList(item.tasks)
    }
  }
  const text = cleanString(item)
  const day = Number(text.match(/day\s+(\d+)/i)?.[1])
  return { day: day || index + 1, focus: text, tasks: text ? [text] : [] }
}

function normalizeReport(raw) {
  if (!raw || typeof raw !== "object") return raw
  const list = (camel, snake) => [raw[camel], raw[snake]].find(Array.isArray) ?? []
  const score = Number.parseFloat(raw.matchScore ?? raw.match_score)

  return {
    matchScore: Number.isFinite(score) ? Math.min(100, Math.max(0, Math.round(score))) : undefined,
    summary: cleanString(raw.summary),
    strengths: cleanList(raw.strengths),
    technicalQuestions: normalizeQuestions(
      list("technicalQuestions", "technical_questions"),
      list("technicalIntentions", "technical_intentions"),
      list("technicalAnswers", "technical_answers")
    ),
    behavioralQuestions: normalizeQuestions(
      list("behavioralQuestions", "behavioral_questions"),
      list("behavioralIntentions", "behavioral_intentions"),
      list("behavioralAnswers", "behavioral_answers")
    ),
    skillGaps: list("skillGaps", "skill_gaps").map(normalizeSkillGap).filter((gap) => gap.skill),
    preparationPlan: list("preparationPlan", "preparation_plan").map(normalizePlanDay).filter((day) => day.focus)
  }
}

// Keeps marks whose quote is really in the answer, in order and without overlaps
function matchMarks(answer, marks) {
  const text = answer.toLowerCase()
  let end = 0
  return (Array.isArray(marks) ? marks : [])
    .map(({ quote, kind, note }) => {
      const cleaned = cleanString(quote).replace(/^["“”']+|["“”']+$/g, "")
      return { start: cleaned ? text.indexOf(cleaned.toLowerCase()) : -1, length: cleaned.length, kind, note: cleanString(note) }
    })
    .filter((mark) => mark.start >= 0 && mark.note)
    .sort((a, b) => a.start - b.start)
    .filter((mark) => {
      if (mark.start < end) return false
      end = mark.start + mark.length
      return true
    })
    .map(({ start, length, kind, note }) => ({ quote: answer.slice(start, start + length), kind, note }))
}

module.exports = { normalizeReport, normalizeQuestions, matchMarks }
