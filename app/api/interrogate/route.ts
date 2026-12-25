import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  type UIMessage,
} from 'ai'
import { getCaseBundle, isValidCaseKey } from '@/lib/cases'
import { buildCaseSystemPrompt } from '@/lib/cases/server'
import {
  FREE_INTERROGATION_MODELS,
  formatGeminiError,
  getGeminiClient,
  shouldTryFallbackModel,
} from '@/lib/gemini'

export const maxDuration = 60

const MAX_MESSAGES = 40
const MAX_TEXT_LENGTH = 800
const OPEN_TIMEOUT_MS = 12_000
const STREAM_CHUNK_TIMEOUT_MS = 15_000
const validDifficulties = new Set(['rookie', 'detective', 'hardboiled'])
const validAlibiStatuses = new Set(['unverified', 'partially_confirmed', 'confirmed', 'contradicted', 'fabricated'])

type InteractionStep =
  | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
  | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }

function sanitizePlainText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/["`<>]/g, '')
    .trim()
    .slice(0, maxLen)
}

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

class InterrogationTimeoutError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InterrogationTimeoutError'
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new InterrogationTimeoutError(`${label} timed out after ${ms}ms`))
    }, ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}

async function openGeminiStream(
  systemInstruction: string,
  input: InteractionStep[],
) {
  const ai = getGeminiClient()
  let lastError: unknown = null

  for (let i = 0; i < FREE_INTERROGATION_MODELS.length; i++) {
    const model = FREE_INTERROGATION_MODELS[i]
    const timeoutMs = i === 0 ? OPEN_TIMEOUT_MS : 10_000
    try {
      return await withTimeout(
        ai.interactions.create(
          {
            model,
            system_instruction: systemInstruction,
            input,
            generation_config: { thinking_level: 'low' },
            stream: true,
            store: false,
          },
          {
            timeout_ms: timeoutMs,
            retries: { strategy: 'none' },
          },
        ),
        timeoutMs,
        `Gemini interrogation request (${model})`,
      )
    } catch (err) {
      lastError = err
      const hasNext = i + 1 < FREE_INTERROGATION_MODELS.length
      if (hasNext && (err instanceof InterrogationTimeoutError || shouldTryFallbackModel(err))) {
        continue
      }
      throw err
    }
  }

  throw lastError ?? new Error('Failed to open Gemini interrogation stream.')
}

export async function POST(req: Request) {
  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const {
    caseId: rawCaseId,
    messages,
    characterId,
    discovered,
    player,
    memory,
  } = (payload ?? {}) as {
    caseId?: unknown
    messages?: unknown
    characterId?: unknown
    discovered?: unknown
    player?: unknown
    memory?: unknown
  }

  const caseKey = isValidCaseKey(rawCaseId) ? rawCaseId : 'cz-0001'
  const bundle = getCaseBundle(caseKey)
  const characterNames = new Map<string, string>(bundle.characters.map((c) => [c.id, c.name]))
  const clueTitles = new Map<string, string>(bundle.clues.map((c) => [c.id, c.title]))

  if (typeof characterId !== 'string' || !characterNames.has(characterId)) {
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
  const corroboratedClueTitles = toClueTitles(rawMemory.corroborated)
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

  const basePrompt = buildCaseSystemPrompt(caseKey, characterId, {
    playerName,
    playerAge,
    difficulty,
    discoveredClueTitles,
    inspectedClueTitles,
    corroboratedClueTitles,
    presentedToYouTitles,
    presentedElsewhere: Array.from(presentedElsewhereSet),
    interviewedCharacterNames,
    unlockedCharacterNames,
    alibiSummaries,
    flaggedStatements,
  })
  const composureRule =
    'If the detective insults, swears at, or provokes you, stay composed and firmly in character without escalating profanity — push back calmly as your character would and redirect them to the facts, logs, or evidence.'
  const systemInstruction = openingGreeting
    ? `${basePrompt}\n${composureRule}\nYou already opened this interrogation with: "${openingGreeting}"`
    : `${basePrompt}\n${composureRule}`

  let geminiStream: Awaited<ReturnType<typeof openGeminiStream>>
  try {
    geminiStream = await openGeminiStream(systemInstruction, input)
  } catch (err) {
    if (err instanceof InterrogationTimeoutError) {
      console.error('[interrogate] Gemini setup timed out:', err.message)
      return Response.json(
        { error: 'The interrogation channel timed out before the suspect responded. Please try sending your question again.' },
        { status: 504 },
      )
    }
    const { status, message } = formatGeminiError(err)
    console.error('[interrogate] Gemini setup failed:', status, message)
    return Response.json({ error: message }, { status })
  }

  const stream = createUIMessageStream({
    onError: (err) => {
      if (err instanceof InterrogationTimeoutError) {
        return 'The interrogation channel timed out before the suspect finished responding. Please try sending your question again.'
      }
      const { message } = formatGeminiError(err)
      return message
    },
    execute: async ({ writer }) => {
      const textId = `gemini-${Date.now()}`
      let started = false
      const iterator = geminiStream[Symbol.asyncIterator]()
      try {
        while (true) {
          const step = await withTimeout(
            iterator.next(),
            STREAM_CHUNK_TIMEOUT_MS,
            'Gemini stream response',
          )
          if (step.done) break
          const event = step.value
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
        if (typeof iterator.return === 'function') {
          iterator.return().catch(() => {})
        }
        if (started) {
          writer.write({ type: 'text-end', id: textId })
        }
        if (err instanceof InterrogationTimeoutError) {
          console.error('[interrogate] Gemini stream timed out:', err.message)
          writer.write({
            type: 'error',
            errorText: 'The interrogation channel timed out before the suspect finished responding. Please try sending your question again.',
          })
          return
        }
        const { status, message } = formatGeminiError(err)
        console.error('[interrogate] Gemini stream failed:', status, message)
        writer.write({ type: 'error', errorText: message })
      }
    },
  })

  return createUIMessageStreamResponse({ stream })
}
