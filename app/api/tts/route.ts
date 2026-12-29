import {
  GEMINI_TTS_MODELS,
  GeminiConfigError,
  formatGeminiError,
  getGeminiAudioClient,
  shouldTryFallbackModel,
} from '@/lib/gemini'
import type { EmotionTag, GeminiVoiceName } from '@/lib/audio/types'

export const maxDuration = 45

type TtsModelName = (typeof GEMINI_TTS_MODELS)[number]

const PRIMARY_TTS_MODEL: TtsModelName = GEMINI_TTS_MODELS[0]
const INTERACTION_TIMEOUT_MS = 18_000
const FALLBACK_TIMEOUT_MS = 16_000
const MAX_SERVER_CACHE = 120
const MAX_RETRY_BACKOFF_MS = 2_500
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 12_000
const MAX_COOLDOWN_MS = 30 * 60 * 1000 // Cap per-model cooldown at 30 min in-memory
const MIN_GAP_BETWEEN_SYNTH_MS = 180

const VALID_VOICES = new Set<GeminiVoiceName>([
  'Zephyr',
  'Puck',
  'Charon',
  'Kore',
  'Fenrir',
  'Leda',
  'Orus',
  'Aoede',
  'Callirrhoe',
  'Autonoe',
  'Enceladus',
  'Iapetus',
  'Umbriel',
  'Algieba',
  'Despina',
  'Erinome',
  'Algenib',
  'Rasalgethi',
  'Laomedeia',
  'Achernar',
  'Alnilam',
  'Schedar',
  'Gacrux',
  'Pulcherrima',
  'Achird',
  'Zubenelgenubi',
  'Vindemiatrix',
  'Sadachbia',
  'Sadaltager',
  'Sulafat',
])

const EMOTION_DELIVERY_HINTS: Record<EmotionTag, string> = {
  neutral: 'steady natural pacing',
  guarded: 'measured, restrained conversational tone',
  cold: 'calm, detached poise',
  nervous: 'subtle nervous tension under natural breath',
  analytical: 'clear, articulate, calm cadence',
  grieving: 'soft, quiet sorrow beneath composed speech',
  defensive: 'tight, insistent conversational emphasis',
  weary: 'world-weary, unhurried candor',
  sharp: 'crisp, alert, direct delivery',
  cryptic: 'low, close-mic, calm understatement',
  calm: 'grounded, calm, reassuring cadence',
  smug: 'polished, self-assured, subtly condescending poise',
  urgent: 'focused, brisk, determined energy',
}

type SynthesizedAudio = { wav: Buffer; mimeType: string; model: TtsModelName }

// Cache generated WAV clips, coalesce duplicate in-flight requests, and track
// temporary per-model rate-limit cooldowns so we never burn time on exhausted tiers.
const serverAudioCache = new Map<string, SynthesizedAudio>()
const inFlightSynthesis = new Map<string, Promise<SynthesizedAudio>>()
const modelCooldownUntil = new Map<TtsModelName, number>()
const permanentlyUnavailableModels = new Set<TtsModelName>()
let nextSynthSlotAt = 0

function cleanSpokenText(raw: string): string {
  return raw
    .replace(/\*[^*]+\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 900)
}

function wrapL16PcmAsWav(pcm: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8
  const blockAlign = (channels * bitsPerSample) / 8
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + pcm.byteLength, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(byteRate, 28)
  header.writeUInt16LE(blockAlign, 32)
  header.writeUInt16LE(bitsPerSample, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(pcm.byteLength, 40)
  return Buffer.concat([header, pcm])
}

function parseSampleRate(mimeType?: string): number {
  const match = mimeType?.match(/rate=(\d+)/i)
  const parsed = match ? Number(match[1]) : 24000
  return Number.isFinite(parsed) && parsed >= 8000 ? parsed : 24000
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined
  const rec = err as Record<string, unknown>
  if (typeof rec.status === 'number') return rec.status
  if (typeof rec.statusCode === 'number') return rec.statusCode
  return undefined
}

function getRawErrorText(err: unknown): string {
  if (!err || typeof err !== 'object') return String(err ?? '')
  const rec = err as Record<string, unknown>
  const parts: string[] = []
  if (err instanceof Error && err.message) parts.push(err.message)
  if (typeof rec.body === 'string') parts.push(rec.body)
  return parts.join(' ')
}

function isDailyQuotaError(err: unknown): boolean {
  const lower = getRawErrorText(err).toLowerCase()
  return (
    lower.includes('per day') ||
    lower.includes('daily') ||
    lower.includes('requests per day') ||
    /retry in \d+h/i.test(lower)
  )
}

function parseRetryDelayMs(err: unknown): number {
  const text = getRawErrorText(err)
  // Match e.g. "Please retry in 22h23m22s" or "retry in 12.4s"
  const hms = text.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i)
  if (hms && (hms[1] || hms[2] || hms[3])) {
    const hours = hms[1] ? Number(hms[1]) : 0
    const mins = hms[2] ? Number(hms[2]) : 0
    const secs = hms[3] ? Number(hms[3]) : 0
    const totalMs = Math.ceil((hours * 3600 + mins * 60 + secs) * 1000)
    if (Number.isFinite(totalMs) && totalMs > 0) {
      return Math.min(MAX_COOLDOWN_MS, totalMs)
    }
  }
  return DEFAULT_RATE_LIMIT_COOLDOWN_MS
}

function isRateLimitError(err: unknown): boolean {
  const status = getErrorStatus(err)
  if (status === 429) return true
  const lower = getRawErrorText(err).toLowerCase()
  return lower.includes('resource_exhausted') || lower.includes('rate limit') || lower.includes('quota')
}

function isModelNotFoundError(err: unknown): boolean {
  const status = getErrorStatus(err)
  if (status === 404) return true
  const lower = getRawErrorText(err).toLowerCase()
  return lower.includes('not_found') || lower.includes('is not found')
}

function isTransientServerError(err: unknown): boolean {
  const status = getErrorStatus(err)
  if (status !== undefined && status >= 500) return true
  const lower = getRawErrorText(err).toLowerCase()
  return (
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed')
  )
}

function recordModelFailure(model: TtsModelName, err: unknown) {
  if (isModelNotFoundError(err)) {
    permanentlyUnavailableModels.add(model)
    return
  }
  if (isRateLimitError(err)) {
    const cooldownMs = isDailyQuotaError(err) ? Math.max(parseRetryDelayMs(err), 15 * 60 * 1000) : parseRetryDelayMs(err)
    modelCooldownUntil.set(model, Date.now() + cooldownMs)
    return
  }
  if (isTransientServerError(err) && model !== PRIMARY_TTS_MODEL) {
    modelCooldownUntil.set(model, Date.now() + 8_000)
  }
}

function isModelAvailable(model: TtsModelName): boolean {
  if (permanentlyUnavailableModels.has(model)) return false
  const until = modelCooldownUntil.get(model)
  if (typeof until === 'number' && Date.now() < until) return false
  return true
}

function cacheWav(key: string, entry: SynthesizedAudio) {
  if (serverAudioCache.has(key)) {
    serverAudioCache.delete(key)
  } else if (serverAudioCache.size >= MAX_SERVER_CACHE) {
    const oldest = serverAudioCache.keys().next().value
    if (typeof oldest === 'string') serverAudioCache.delete(oldest)
  }
  serverAudioCache.set(key, entry)
}

async function paceUpstreamCall() {
  const now = Date.now()
  const waitMs = nextSynthSlotAt - now
  nextSynthSlotAt = Math.max(now, nextSynthSlotAt) + MIN_GAP_BETWEEN_SYNTH_MS
  if (waitMs > 0) {
    await sleep(Math.min(waitMs, 800))
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms.`))
    }, timeoutMs)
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

async function synthesizeWithModel(
  model: TtsModelName,
  voice: GeminiVoiceName,
  spokenText: string,
  combinedStyle: string,
): Promise<SynthesizedAudio> {
  const audioAi = getGeminiAudioClient()
  await paceUpstreamCall()

  if (model === 'gemini-3.8-flash-lite-tts' || model === 'gemini-3.8-flash-tts') {
    const interaction = await audioAi.interactions.create(
      {
        model,
        input: [
          {
            type: 'text',
            text: spokenText,
            annotations: [
              {
                type: 'speech_metadata',
                style: combinedStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice,
            },
          ],
        },
        store: false,
      },
      {
        timeout_ms: INTERACTION_TIMEOUT_MS,
        retries: { strategy: 'none' },
      },
    )

    const outputAudio = interaction.output_audio
    if (!outputAudio?.data) {
      throw new Error(`Voice synthesis (${model}) completed without audio bytes.`)
    }
    const wav = Buffer.from(outputAudio.data, 'base64')
    if (wav.byteLength <= 44) {
      throw new Error(`Voice synthesis (${model}) returned an empty audio clip.`)
    }
    return { wav, mimeType: outputAudio.mime_type || 'audio/wav', model }
  }

  // Fallback neural TTS tier (3.1-flash-tts-preview / 2.5-flash-preview-tts) via generateContent
  const res = await withTimeout(
    audioAi.models.generateContent({
      model,
      contents: spokenText,
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voice,
            },
          },
        },
      },
    }),
    FALLBACK_TIMEOUT_MS,
    `Voice synthesis (${model})`,
  )

  const part = res.candidates?.[0]?.content?.parts?.[0]?.inlineData
  if (!part?.data) {
    throw new Error(`Voice synthesis (${model}) completed without audio bytes.`)
  }
  const rawBytes = Buffer.from(part.data, 'base64')
  const isAlreadyWav = rawBytes.byteLength > 44 && rawBytes.subarray(0, 4).toString('ascii') === 'RIFF'
  const wav = isAlreadyWav ? rawBytes : wrapL16PcmAsWav(rawBytes, parseSampleRate(part.mimeType))
  if (wav.byteLength <= 44) {
    throw new Error(`Voice synthesis (${model}) returned an empty audio clip.`)
  }
  return { wav, mimeType: 'audio/wav', model }
}

async function runSynthesisWithResilience(
  voice: GeminiVoiceName,
  spokenText: string,
  combinedStyle: string,
): Promise<SynthesizedAudio> {
  // Always prefer the high-throughput primary model (gemini-3.8-flash-lite-tts) so
  // character timbre stays consistent and we never exhaust scarce 10/day fallback tiers.
  const availableModels = GEMINI_TTS_MODELS.filter((m) => isModelAvailable(m))
  const modelOrder: TtsModelName[] =
    availableModels.length > 0
      ? availableModels
      : GEMINI_TTS_MODELS.filter((m) => !permanentlyUnavailableModels.has(m))

  if (modelOrder.length === 0) {
    throw new Error('No TTS models are currently available.')
  }

  let lastError: unknown = null

  for (let i = 0; i < modelOrder.length; i++) {
    const model = modelOrder[i]
    const maxAttempts = model === PRIMARY_TTS_MODEL ? 2 : 1

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const result = await synthesizeWithModel(model, voice, spokenText, combinedStyle)
        // Successful call clears any transient cooldown for this model
        modelCooldownUntil.delete(model)
        return result
      } catch (err) {
        lastError = err
        if (err instanceof GeminiConfigError) throw err

        const canRetryPrimary =
          model === PRIMARY_TTS_MODEL &&
          attempt === 0 &&
          !isModelNotFoundError(err) &&
          !isDailyQuotaError(err) &&
          (isRateLimitError(err) || isTransientServerError(err))

        if (canRetryPrimary) {
          const delayMs = isRateLimitError(err)
            ? Math.min(MAX_RETRY_BACKOFF_MS, Math.max(700, parseRetryDelayMs(err)))
            : 650
          await sleep(delayMs)
          continue
        }

        recordModelFailure(model, err)
        break
      }
    }

    const hasNext = i + 1 < modelOrder.length
    if (!hasNext || !shouldTryFallbackModel(lastError)) {
      break
    }
  }

  throw lastError ?? new Error('Voice synthesis failed across all configured models.')
}

function makeAudioResponse(entry: SynthesizedAudio, voice: GeminiVoiceName, cacheStatus: 'hit' | 'miss' | 'dedup') {
  return new Response(new Uint8Array(entry.wav), {
    status: 200,
    headers: {
      'Content-Type': entry.mimeType,
      'Cache-Control': 'no-store',
      'X-TTS-Cache': cacheStatus,
      'X-TTS-Model': entry.model,
      'X-TTS-Voice': voice,
    },
  })
}

export async function POST(req: Request) {
  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const { text, voice: rawVoice, style: rawStyle, emotion: rawEmotion } = (payload ?? {}) as {
    text?: unknown
    voice?: unknown
    style?: unknown
    emotion?: unknown
  }

  if (typeof text !== 'string') {
    return Response.json({ error: 'Speech text is required.' }, { status: 400 })
  }

  const spokenText = cleanSpokenText(text)
  if (!spokenText) {
    return Response.json({ error: 'Speech text is empty after removing stage directions.' }, { status: 400 })
  }

  const voice: GeminiVoiceName =
    typeof rawVoice === 'string' && VALID_VOICES.has(rawVoice as GeminiVoiceName)
      ? (rawVoice as GeminiVoiceName)
      : 'Gacrux'

  const baseStyle =
    typeof rawStyle === 'string' && rawStyle.trim()
      ? rawStyle.trim().slice(0, 220)
      : 'Natural, realistic adult human voice acting, conversational cyber-noir realism'

  const emotion =
    typeof rawEmotion === 'string' && rawEmotion in EMOTION_DELIVERY_HINTS
      ? (rawEmotion as EmotionTag)
      : 'neutral'

  const combinedStyle = `${baseStyle}; ${EMOTION_DELIVERY_HINTS[emotion]}`
  const cacheKey = `${voice}|${combinedStyle}|${spokenText}`

  const cached = serverAudioCache.get(cacheKey)
  if (cached) {
    serverAudioCache.delete(cacheKey)
    serverAudioCache.set(cacheKey, cached)
    return makeAudioResponse(cached, voice, 'hit')
  }

  const existingFlight = inFlightSynthesis.get(cacheKey)
  if (existingFlight) {
    try {
      const entry = await existingFlight
      return makeAudioResponse(entry, voice, 'dedup')
    } catch (err) {
      if (err instanceof GeminiConfigError) {
        return Response.json(
          { error: err.message },
          { status: 503, headers: { 'X-TTS-Unconfigured': '1' } },
        )
      }
      const { status, message } = formatGeminiError(err)
      return Response.json(
        { error: message, retryable: status === 429 || status === 503 || status === 504 },
        { status, headers: status === 429 || status === 503 ? { 'Retry-After': '3' } : undefined },
      )
    }
  }

  const flight = runSynthesisWithResilience(voice, spokenText, combinedStyle).then((entry) => {
    cacheWav(cacheKey, entry)
    return entry
  })
  inFlightSynthesis.set(cacheKey, flight)

  try {
    const entry = await flight
    return makeAudioResponse(entry, voice, 'miss')
  } catch (err) {
    if (err instanceof GeminiConfigError) {
      return Response.json(
        { error: err.message },
        { status: 503, headers: { 'X-TTS-Unconfigured': '1' } },
      )
    }
    const { status, message } = formatGeminiError(err)
    console.error('[tts] Gemini TTS failed:', status, message)
    const retryable = status === 429 || status === 503 || status === 504
    const retryAfterSec =
      status === 429 && !isDailyQuotaError(err)
        ? String(Math.min(10, Math.max(2, Math.ceil(parseRetryDelayMs(err) / 1000))))
        : '3'
    return Response.json(
      { error: message, retryable },
      {
        status,
        headers: retryable ? { 'Retry-After': retryAfterSec } : undefined,
      },
    )
  } finally {
    if (inFlightSynthesis.get(cacheKey) === flight) {
      inFlightSynthesis.delete(cacheKey)
    }
  }
}
