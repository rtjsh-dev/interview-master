const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const HttpError = require("../utils/http-error.js")

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY })

// Tried in order. gemini-3.6-flash is last because it returned 503s most often.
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
        console.warn(`${model} failed (${status}), attempt ${attempt + 1}`)
        if (status === 404) break // model retired or unavailable to this key: try the next one
        if (![429, 500, 503].includes(status)) throw error
        await sleep(1000 * 2 ** attempt)
      }
    }
  }

  throw lastError
}

/**
 * Asks Gemini for JSON matching a Zod schema and validates what comes back.
 * Fails rather than returning anything incomplete or made up.
 */
async function generateJson({ prompt, schema, normalize = (raw) => raw, label, maxOutputTokens }) {
  const { $schema, ...responseJsonSchema } = z.toJSONSchema(schema)
  const request = {
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema,
      ...(maxOutputTokens && { maxOutputTokens })
    }
  }

  try {
    for (let attempt = 1; attempt <= MAX_GENERATION_ATTEMPTS; attempt++) {
      const { response, model } = await generateWithFallback(request)
      let raw
      try {
        raw = JSON.parse(response.text)
      } catch {
        console.warn(`${label}: ${model} returned malformed JSON (attempt ${attempt})`)
        continue
      }
      const result = schema.safeParse(normalize(raw))
      if (result.success) return result.data
      const fields = result.error.issues.map((issue) => issue.path.join(".")).join(", ")
      console.warn(`${label}: ${model} response failed validation at ${fields} (attempt ${attempt})`)
    }
  } catch (error) {
    console.error(`${label} failed:`, error.message)
  }

  throw new HttpError(502, "The AI service didn't return a usable result. Please try again in a moment.")
}

module.exports = { generateJson }
