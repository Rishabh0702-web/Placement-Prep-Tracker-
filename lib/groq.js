import Groq from 'groq-sdk'

const groqClient = new Groq({
  apiKey: process.env.GROQ_API_KEY,
})

export async function callGroq(systemPrompt, userMessage, model = 'llama-3.3-70b-versatile') {
  const response = await groqClient.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
    temperature: 0.7,
    max_tokens: 4096,
  })

  return response.choices[0]?.message?.content || ''
}

export function parseGroqJSON(rawText) {
  // Strip markdown code fences if present
  let cleaned = rawText.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  cleaned = cleaned.trim()

  // Find the first [ or { character to locate JSON start
  const jsonStart = cleaned.search(/[\[{]/)
  if (jsonStart > 0) {
    cleaned = cleaned.slice(jsonStart)
  }

  // Find the last ] or } character to locate JSON end
  const lastBracket = Math.max(cleaned.lastIndexOf(']'), cleaned.lastIndexOf('}'))
  if (lastBracket !== -1) {
    cleaned = cleaned.slice(0, lastBracket + 1)
  }

  return JSON.parse(cleaned)
}

export default groqClient
