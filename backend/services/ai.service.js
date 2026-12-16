const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")

const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_GENAI_API_KEY
})

const interviewReportSchema = z.object({
  matchScore: z.number().min(0).max(100)
    .describe("The match score between the candidate and the job description, ranging from 0 to 100."),

  technicalQuestions: z.array(z.object({
    question: z.string().min(1).describe("The technical question that can be asked in the interview"),
    intention: z.string().min(1).describe("The intention of the interviewer behind this technical question"),
    answer: z.string().min(1).describe("How the candidate should answer this technical question, including points to cover and the approach to take")
  })).min(1).describe("Technical questions, each with question, intention, and answer."),

  behavioralQuestions: z.array(z.object({
    question: z.string().min(1).describe("The behavioral question that can be asked in the interview"),
    intention: z.string().min(1).describe("The intention of the interviewer behind this behavioral question"),
    answer: z.string().min(1).describe("How the candidate should answer this behavioral question, including points to cover and the approach to take")
  })).min(1).describe("Behavioral questions, each with question, intention, and answer."),

  skillGaps: z.array(z.object({
    skill: z.string().describe("The skill that the candidate is lacking"),
    severity: z.enum(["low", "medium", "high"]).describe("The severity of the skill gap")
  })).describe("The skills that the candidate is lacking, along with their severity."),

  preparationPlan: z.array(z.object({
    day: z.number().describe("The day of the preparation plan"),
    focus: z.string().describe("The focus of the preparation plan for that day"),
    tasks: z.array(z.string()).describe("The tasks to be completed for that day's focus")
  })).describe("The preparation plan for the candidate, broken down by day, focus, and tasks."),

})

const resumePdfSchema = z.object({
  html: z.string()
})

// Available flash models, ordered by current reliability; gemini-3.6-flash is last due to recent 503s.
// Every entry is verified by models.list(); unavailable models are not used.
const MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-3.6-flash"
]
const RETRIES_PER_MODEL = 2
const MAX_GENERATION_ATTEMPTS = 2

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function generateWithFallback(request) {
  let lastError

  for (const model of MODELS) {
    for (let attempt = 0; attempt < RETRIES_PER_MODEL; attempt++) {
      try {
        const response = await ai.models.generateContent({ model, ...request })
        return { response, model }
      } catch (error) {
        lastError = error
        const status = error.status ?? error.code
        const retryable = status === 503 || status === 429 || status === 500
        if (!retryable) throw error
        console.warn(`${model} failed (${status}), attempt ${attempt + 1}`)
        await sleep(1000 * 2 ** attempt)
      }
    }
  }

  throw lastError
}

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {
  if (!resume || !selfDescription || !jobDescription) {
    throw new Error("resume, selfDescription, and jobDescription are required")
  }

  const prompt = `
Generate an interview report for the candidate below.
Include a match score, technical questions, behavioral questions,
skill gaps, and a day-by-day preparation plan.
Return technicalQuestions and behavioralQuestions as arrays of complete objects.
Every object must contain exactly these three keys: "question", "intention", "answer".
Do not put intention or answer text inside the question field.
Do not use separate intentions or answers arrays.
Do not use placeholder text for intention or answer.
Each intention must explain specifically why that question is being asked.
Each answer must be specific to the question and include relevant concepts, an approach, and an example.
The report must use camelCase keys: matchScore, technicalQuestions, behavioralQuestions,
skillGaps, and preparationPlan.

RESUME:
${resume}

SELF DESCRIPTION:
${selfDescription}

JOB DESCRIPTION:
${jobDescription}
`

  const request = {
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: (() => {
        const { $schema, ...jsonSchema } = z.toJSONSchema(interviewReportSchema)
        return jsonSchema
      })()
    }
  }

  let lastReport
  let lastValidationError

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
    const { response, model } = await generateWithFallback(request)
    const rawReport = JSON.parse(response.text)
    console.log(`RAW GEMINI RESPONSE (${model}):`, JSON.stringify(rawReport, null, 2))

    lastReport = normalizeReport(rawReport)
    const validation = interviewReportSchema.safeParse(lastReport)

    if (!validation.success) {
      lastValidationError = validation.error
      console.warn(`AI response failed validation; generation attempt ${attempt + 1} of ${MAX_GENERATION_ATTEMPTS}`)
      continue
    }

    const allQuestions = [
      ...validation.data.technicalQuestions,
      ...validation.data.behavioralQuestions
    ]
    const hasFallbackText = allQuestions.some((item) =>
      item.intention === "Assess the candidate's understanding and practical knowledge of this topic." ||
      item.intention === "Understand the candidate's behavior, judgment, and workplace approach." ||
      item.answer === "Structure a clear answer with relevant concepts, a practical example, trade-offs, and your own experience."
    )

    if (!hasFallbackText) {
      return validation.data
    }

    console.warn(`AI response had fallback question fields; generation attempt ${attempt + 1} of ${MAX_GENERATION_ATTEMPTS}`)
  }

  // No synthetic or schema-only fallback report is returned. The request must
  // fail rather than silently persisting a made-up interview report.
  throw new Error(`AI generated an invalid interview report: ${lastValidationError?.message || "the model did not return a complete valid report"}`)
}

async function generateResumePdf(resume, jobDescription, selfDescription) {
  if (!resume?.trim() || !jobDescription?.trim() || !selfDescription?.trim()) {
    throw new Error("Resume, job description, and self-description are required to build an ATS resume.")
  }

  const prompt = `
Create a professional, ATS-friendly resume as an HTML fragment tailored to the target job.
Return only JSON matching {"html":"..."}; the html value must contain semantic HTML, not Markdown.
Use a clean one-column layout with clear section headings, concise bullets, consistent spacing,
and professional typography. Aim for 1–2 A4 pages when the supplied content allows.
Avoid tables, graphics, icons, images, scripts, stylesheets, and external resources.
Do not add facts, qualifications, skills, employment, education, dates, metrics, or achievements
that are not present in the original resume or self-description. Never turn a preference or goal
into a claimed qualification. Rephrase and prioritize factual information only; do not use generic
AI-generated claims. If information is missing, omit it rather than inventing it.

ORIGINAL RESUME:
${resume}

SELF-DESCRIPTION:
${selfDescription}

TARGET JOB DESCRIPTION:
${jobDescription}
`

  const { response, model } = await generateWithFallback({
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      maxOutputTokens: 8192,
      responseJsonSchema: (() => {
        const { $schema, ...jsonSchema } = z.toJSONSchema(resumePdfSchema)
        return jsonSchema
      })()
    }
  })

  try {
    const parsedResponse = resumePdfSchema.safeParse(JSON.parse(response.text))
    if (!parsedResponse.success || !parsedResponse.data.html.trim()) {
      throw new Error("Gemini returned an empty or invalid resume document.")
    }
    console.info(`ATS resume HTML generated using ${model}.`)
    return parsedResponse.data.html
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("Gemini returned malformed resume data.")
    }
    throw error
  }
}

function normalizeReport(raw) {
  if (!raw || typeof raw !== "object") return raw

  const cleanString = (value) => typeof value === "string" ? value.trim() : ""

  const normalizeQuestions = (questions, intentions = [], answers = [], type = "technical") => {
    const entries = Array.isArray(questions) ? questions : []
    const normalized = []

    const extractFragments = (text) => {
      const fragments = {}
      if (typeof text !== "string") return fragments

      // Handles payloads accidentally serialized inside a single string, for example:
      // question": "...", "intention": "...", "answer": "..."
      const pattern = /(?:^|[,{])\s*"?([a-zA-Z_]+)"?\s*:\s*"((?:[^"\\]|\\.)*)"/g
      let match

      while ((match = pattern.exec(text)) !== null) {
        const key = match[1].toLowerCase()
        const value = cleanString(match[2].replace(/\\(["\\])/g, "$1"))

        if (key === "intent") fragments.intention = value
        else if (["suggestedanswer", "suggested_answer", "idealanswer", "guidance"].includes(key)) fragments.answer = value
        else if (key === "question" || key === "intention" || key === "answer") fragments[key] = value
      }

      return fragments
    }

    const parseBrokenQuestion = (text) => {
      let candidate = text.trim().replace(/[,\s]+$/, "")
      if (!candidate.startsWith("{")) candidate = `{"${candidate.replace(/^"/, "")}`
      if (!candidate.endsWith("}")) {
        candidate = candidate.endsWith('"') ? `${candidate}}` : `${candidate}\"}`
      }

      try {
        const parsed = JSON.parse(candidate)
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null
      } catch {
        return null
      }
    }

    entries.forEach((item) => {
      if (typeof item === "string") {
        const parsedItem = parseBrokenQuestion(item)
        const fragments = parsedItem
          ? {
            question: cleanString(parsedItem.question),
            intention: cleanString(parsedItem.intention ?? parsedItem.intent),
            answer: cleanString(parsedItem.answer ?? parsedItem.suggestedAnswer ?? parsedItem.guidance)
          }
          : extractFragments(item)
        if (fragments.question || fragments.intention || fragments.answer) {
          normalized.push({
            question: fragments.question || "",
            intention: fragments.intention || "",
            answer: fragments.answer || ""
          })
        } else {
          normalized.push({ question: cleanString(item), intention: "", answer: "" })
        }
        return
      }

      if (typeof item !== "object" || item === null) return

      const directQuestion = cleanString(item.question ?? item.text ?? item.prompt)
      const directIntention = cleanString(item.intention ?? item.intent ?? item.purpose ?? item.rationale)
      const directAnswer = cleanString(item.answer ?? item.suggestedAnswer ?? item.suggested_answer ?? item.idealAnswer ?? item.guidance)

      const fragments = {}
      Object.values(item).forEach((value) => {
        if (typeof value === "string") Object.assign(fragments, extractFragments(value))
      })

      const questionText = fragments.question || (
        directQuestion && !/^(?:["']?question["']?\s*:)/i.test(directQuestion)
          ? directQuestion
          : ""
      )
      const intention = fragments.intention || directIntention
      const answer = fragments.answer || directAnswer

      // Merge fields accidentally emitted as separate objects.
      if (questionText) {
        normalized.push({ question: questionText, intention: intention || "", answer: answer || "" })
      } else if (intention || answer) {
        if (normalized.length === 0) {
          normalized.push({ question: "", intention, answer })
        } else {
          const target = normalized[normalized.length - 1]
          if (intention) target.intention = intention
          if (answer) target.answer = answer
        }
      }
    })

    // Support responses that still use separate intention/answer arrays.
    normalized.forEach((item, index) => {
      if (!item.intention) item.intention = cleanString(intentions[index])
      if (!item.answer) item.answer = cleanString(answers[index])
    })

    return normalized
      .filter((item) => item.question)
      .map((item) => ({
        question: item.question,
        intention: item.intention || "",
        answer: item.answer || ""
      }))
  }

  const skillGaps = (Array.isArray(raw.skillGaps) ? raw.skillGaps : raw.skill_gaps ?? [])
    .map((gap) => {
      if (typeof gap === "object" && gap !== null) {
        const severity = gap.severity === "low" || gap.severity === "high" ? gap.severity : "medium"
        return { skill: cleanString(gap.skill ?? gap.name), severity }
      }

      const text = cleanString(gap)
      const lowerText = text.toLowerCase()
      const severity = lowerText.includes("lacks") || lowerText.includes("missing") ? "high" : "medium"
      return { skill: text, severity }
    })
    .filter((gap) => gap.skill)

  const preparationPlan = (Array.isArray(raw.preparationPlan) ? raw.preparationPlan : raw.preparation_plan ?? [])
    .map((item, index) => {
      if (typeof item === "object" && item !== null) {
        const dayValue = item.day ?? item.dayNumber ?? item.day_number ?? index + 1
        const day = Number(dayValue)
        const focus = cleanString(item.focus ?? item.topic ?? item.title)
        const tasks = Array.isArray(item.tasks)
          ? item.tasks.map(cleanString).filter(Boolean)
          : typeof item.tasks === "string"
            ? [cleanString(item.tasks)].filter(Boolean)
            : []

        return {
          day: Number.isFinite(day) ? day : index + 1,
          focus,
          tasks
        }
      }

      const text = cleanString(item)
      const dayMatch = text.match(/day\s+(\d+)/i)
      return {
        day: dayMatch ? Number(dayMatch[1]) : index + 1,
        focus: text,
        tasks: text ? [text] : []
      }
    })
    .filter((item) => item.focus)

  const rawMatchScore = raw.matchScore ?? raw.match_score
  const numericMatchScore = typeof rawMatchScore === "number" ? rawMatchScore : parseFloat(rawMatchScore)

  return {
    matchScore: Number.isFinite(numericMatchScore)
      ? Math.min(100, Math.max(0, numericMatchScore))
      : 0,
    technicalQuestions: normalizeQuestions(
      raw.technicalQuestions ?? raw.technical_questions,
      raw.technicalIntention ?? raw.technicalIntentions ?? raw.technical_intentions,
      raw.technicalAnswer ?? raw.technicalAnswers ?? raw.technical_answers,
      "technical"
    ),
    behavioralQuestions: normalizeQuestions(
      raw.behavioralQuestions ?? raw.behavioral_questions,
      raw.behavioralIntention ?? raw.behavioralIntentions ?? raw.behavioral_intentions,
      raw.behavioralAnswer ?? raw.behavioralAnswers ?? raw.behavioral_answers,
      "behavioral"
    ),
    skillGaps,
    preparationPlan
  }
}

module.exports = generateInterviewReport
module.exports.generateResumePdf = generateResumePdf