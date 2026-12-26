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
// Google's speech models are only in the beta version of its API
const speechAi = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY, httpOptions: { apiVersion: "v1beta" } })
// The cheaper one first
const SPEECH_MODELS = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"]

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

/** Reads a text out loud, word for word. Returns a WAV file. */
async function generateSpeech(text) {
  for (const model of SPEECH_MODELS) {
    try {
      const { output_audio: audio } = await speechAi.interactions.create({
        model,
        // Words in angle brackets would be acted out, such as <laugh>
        input: text.replace(/[<>]/g, " "),
        response_format: { type: "audio" },
        generation_config: { speech_config: [{ voice: "Kore" }] },
        store: false
      }, { timeout: 30_000, maxRetries: 0 })
      if (audio?.data) return Buffer.from(audio.data, "base64")
      console.warn(`${model} returned no sound`)
    } catch (error) {
      console.warn(`${model} failed (${error.status ?? error.message})`)
    }
  }
  throw new HttpError(502, "We couldn't read this one out right now. Please try again in a moment.")
}

module.exports = { generateJson, generateSpeech }
