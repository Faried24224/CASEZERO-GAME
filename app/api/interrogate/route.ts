import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  type UIMessage,
} from 'ai'
import { CHARACTERS, CLUES, type CharacterId } from '@/lib/case-data'
import { buildSystemPrompt } from '@/lib/case-secrets'
import {
  GEMINI_MODEL,
  formatGeminiError,
  getGeminiClient,
  isRetryableGeminiError,
} from '@/lib/gemini'

export const maxDuration = 30

const MAX_MESSAGES = 40
const MAX_TEXT_LENGTH = 800
const characterIds = new Set<string>(CHARACTERS.map((c) => c.id))
const clueTitles = new Map<string, string>(CLUES.map((c) => [c.id, c.title]))

type InteractionStep =
  | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
  | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }

function extractMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is { type: 'text'; text: string } => p?.type === 'text' && typeof p.text === 'string')
    .map((p) => p.text.slice(0, MAX_TEXT_LENGTH))
    .join('')
    .trim()
}

function buildConversationPayload(messages: UIMessage[]): {
  openingGreeting: string | null
  input: InteractionStep[]
} {
  let openingGreeting: string | null = null
  const input: InteractionStep[] = []

  for (const m of messages) {
    const text = extractMessageText(m)
    if (!text) continue

    // Seeded greetings start with an assistant message; pass them via system_instruction
    // so the replay strictly begins with a user turn.
    if (input.length === 0 && m.role === 'assistant') {
      openingGreeting = openingGreeting ? `${openingGreeting}\n${text}` : text
      continue
    }

    const stepType = m.role === 'user' ? 'user_input' : 'model_output'
    const previous = input[input.length - 1]
    if (previous && previous.type === stepType) {
      previous.content[0].text += `\n\n${text}`
    } else {
      input.push({ type: stepType, content: [{ type: 'text', text }] })
    }
  }

  return { openingGreeting, input }
}

async function openGeminiStream(
  systemInstruction: string,
  input: InteractionStep[],
) {
  const ai = getGeminiClient()
  const maxAttempts = 2

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: systemInstruction,
        input,
        generation_config: { thinking_level: 'low' },
        stream: true,
        store: false,
      })
    } catch (err) {
      if (attempt < maxAttempts && isRetryableGeminiError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt))
        continue
      }
      throw err
    }
  }

  throw new Error('Failed to open Gemini interrogation stream.')
}

const validDifficulties = new Set(['rookie', 'detective', 'hardboiled'])
const validAlibiStatuses = new Set(['unverified', 'partially_confirmed', 'confirmed', 'contradicted', 'fabricated'])
const characterNames = new Map<string, string>(CHARACTERS.map((c) => [c.id, c.name]))

function sanitizePlainText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/["`<>]/g, '')
    .trim()
    .slice(0, maxLen)
}

export async function POST(req: Request) {
  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const {
    messages,
    characterId,
    discovered,
    player,
    memory,
  } = (payload ?? {}) as {
    messages?: unknown
    characterId?: unknown
    discovered?: unknown
    player?: unknown
    memory?: unknown
  }

  if (typeof characterId !== 'string' || !characterIds.has(characterId)) {
    return Response.json({ error: 'Unknown suspect or character.' }, { status: 400 })
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: 'Interrogation messages are required.' }, { status: 400 })
  }

  const sanitized: UIMessage[] = messages
    .slice(-MAX_MESSAGES)
    .filter(
      (m): m is UIMessage =>
        !!m &&
        typeof m === 'object' &&
        (m.role === 'user' || m.role === 'assistant') &&
        Array.isArray(m.parts),
    )
    .map((m) => ({
      id: String(m.id),
      role: m.role,
      parts: m.parts
        .filter((p): p is { type: 'text'; text: string } => p?.type === 'text' && typeof p.text === 'string')
        .map((p) => ({ type: 'text' as const, text: p.text.slice(0, MAX_TEXT_LENGTH) })),
    }))
    .filter((m) => m.parts.length > 0)

  if (sanitized.length === 0) {
    return Response.json({ error: 'No valid interrogation messages provided.' }, { status: 400 })
  }

  const { openingGreeting, input } = buildConversationPayload(sanitized)
  if (input.length === 0) {
    return Response.json({ error: 'Enter a question for the suspect before sending.' }, { status: 400 })
  }

  const rawPlayer = player && typeof player === 'object' ? (player as Record<string, unknown>) : {}
  const playerName = sanitizePlainText(rawPlayer.name, 32) || undefined
  const rawAge = typeof rawPlayer.age === 'number' && Number.isFinite(rawPlayer.age) ? Math.round(rawPlayer.age) : undefined
  const playerAge = rawAge && rawAge >= 13 && rawAge <= 120 ? rawAge : undefined
  const difficulty =
    typeof rawPlayer.difficulty === 'string' && validDifficulties.has(rawPlayer.difficulty)
      ? (rawPlayer.difficulty as 'rookie' | 'detective' | 'hardboiled')
      : 'detective'

  const rawMemory = memory && typeof memory === 'object' ? (memory as Record<string, unknown>) : {}
  const toClueTitles = (arr: unknown) =>
    Array.isArray(arr)
      ? Array.from(
          new Set(
            arr
              .filter((id): id is string => typeof id === 'string' && clueTitles.has(id))
              .map((id) => clueTitles.get(id) as string),
          ),
        )
      : []
  const toCharNames = (arr: unknown) =>
    Array.isArray(arr)
      ? Array.from(
          new Set(
            arr
              .filter((id): id is string => typeof id === 'string' && characterNames.has(id))
              .map((id) => characterNames.get(id) as string),
          ),
        )
      : []

  const discoveredClueTitles = toClueTitles(rawMemory.discovered ?? discovered)
  const inspectedClueTitles = toClueTitles(rawMemory.inspected)
  const interviewedCharacterNames = toCharNames(rawMemory.interviewedCharacters)
  const unlockedCharacterNames = toCharNames(rawMemory.discoveredCharacters)

  const presentedToYouTitles: string[] = []
  const presentedElsewhereSet = new Set<string>()
  if (Array.isArray(rawMemory.presentedEvidence)) {
    for (const entry of rawMemory.presentedEvidence.slice(0, 60)) {
      if (!entry || typeof entry !== 'object') continue
      const rec = entry as Record<string, unknown>
      if (typeof rec.characterId !== 'string' || typeof rec.clueId !== 'string') continue
      if (!characterNames.has(rec.characterId) || !clueTitles.has(rec.clueId)) continue
      const title = clueTitles.get(rec.clueId) as string
      if (rec.characterId === characterId) {
        if (!presentedToYouTitles.includes(title)) presentedToYouTitles.push(title)
      } else {
        presentedElsewhereSet.add(`${title} shown to ${characterNames.get(rec.characterId) as string}`)
      }
    }
  }

  const alibiSummaries: string[] = []
  if (Array.isArray(rawMemory.alibis)) {
    for (const entry of rawMemory.alibis.slice(0, 20)) {
      if (!entry || typeof entry !== 'object') continue
      const rec = entry as Record<string, unknown>
      if (typeof rec.characterId !== 'string' || !characterNames.has(rec.characterId)) continue
      if (typeof rec.status !== 'string' || !validAlibiStatuses.has(rec.status)) continue
      if (rec.status === 'unverified') continue
      alibiSummaries.push(`${characterNames.get(rec.characterId) as string}: ${rec.status.replace('_', ' ')}`)
    }
  }

  const flaggedStatements: string[] = []
  if (Array.isArray(rawMemory.flaggedStatements)) {
    for (const entry of rawMemory.flaggedStatements.slice(0, 10)) {
      const cleaned = sanitizePlainText(entry, 120)
      if (cleaned) flaggedStatements.push(cleaned)
    }
  }

  const basePrompt = buildSystemPrompt(characterId as CharacterId, {
    playerName,
    playerAge,
    difficulty,
    discoveredClueTitles,
    inspectedClueTitles,
    presentedToYouTitles,
    presentedElsewhere: Array.from(presentedElsewhereSet),
    interviewedCharacterNames,
    unlockedCharacterNames,
    alibiSummaries,
    flaggedStatements,
  })
  const systemInstruction = openingGreeting
    ? `${basePrompt}\nYou already opened this interrogation with: "${openingGreeting}"`
    : basePrompt

  let geminiStream: Awaited<ReturnType<typeof openGeminiStream>>
  try {
    geminiStream = await openGeminiStream(systemInstruction, input)
  } catch (err) {
    const { status, message } = formatGeminiError(err)
    console.error('[interrogate] Gemini setup failed:', status, message)
    return Response.json({ error: message }, { status })
  }

  const stream = createUIMessageStream({
    onError: (err) => {
      const { message } = formatGeminiError(err)
      return message
    },
    execute: async ({ writer }) => {
      const textId = `gemini-${Date.now()}`
      let started = false
      try {
        for await (const event of geminiStream) {
          if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
            if (!started) {
              writer.write({ type: 'text-start', id: textId })
              started = true
            }
            writer.write({ type: 'text-delta', id: textId, delta: event.delta.text })
          }
        }
        if (started) {
          writer.write({ type: 'text-end', id: textId })
        } else {
          writer.write({
            type: 'error',
            errorText: 'The suspect returned an empty response. Please try asking again.',
          })
        }
      } catch (err) {
        if (started) {
          writer.write({ type: 'text-end', id: textId })
        }
        const { status, message } = formatGeminiError(err)
        console.error('[interrogate] Gemini stream failed:', status, message)
        writer.write({ type: 'error', errorText: message })
      }
    },
  })

  return createUIMessageStreamResponse({ stream })
}
