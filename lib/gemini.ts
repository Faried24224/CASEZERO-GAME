import { GoogleGenAI } from '@google/genai'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
export const GEMINI_TTS_MODEL = 'gemini-3.8-flash-lite-tts'
export const GEMINI_TTS_MODELS = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
] as const
export const FREE_INTERROGATION_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-helium',
] as const

export class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GeminiConfigError'
  }
}

function getConfiguredApiKey(): string {
  const raw = process.env.GEMINI_API_KEY ?? ''
  return raw.trim().replace(/^(['"])(.*)\1$/, '$2').trim()
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = getConfiguredApiKey()
  if (!apiKey) {
    throw new GeminiConfigError(
      'Interrogation backend is not configured: GEMINI_API_KEY is missing on the server.',
    )
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  })
}

let cachedAudioClient: GoogleGenAI | null = null

export function getGeminiAudioClient(): GoogleGenAI {
  if (cachedAudioClient) return cachedAudioClient
  const apiKey = getConfiguredApiKey()
  if (!apiKey) {
    throw new GeminiConfigError(
      'Voice generation backend is not configured: GEMINI_API_KEY is missing on the server.',
    )
  }
  cachedAudioClient = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  })
  return cachedAudioClient
}

export function sanitizeSecretText(text: string): string {
  const apiKey = getConfiguredApiKey()
  let sanitized = text
  if (apiKey && apiKey.length >= 8) {
    sanitized = sanitized.split(apiKey).join('[REDACTED]')
  }
  return sanitized
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]')
    .replace(/sk-[0-9A-Za-z_-]{16,}/g, '[REDACTED]')
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined
  const record = err as Record<string, unknown>
  if (typeof record.status === 'number') return record.status
  if (typeof record.statusCode === 'number') return record.statusCode
  return undefined
}

export function isRetryableGeminiError(err: unknown): boolean {
  if (err instanceof GeminiConfigError) return false
  const status = getErrorStatus(err)
  if (status === 400 || status === 401 || status === 403 || status === 404 || status === 429) {
    return false
  }
  if (status && status >= 500) return true
  const msg = err instanceof Error ? err.message.toLowerCase() : ''
  return (
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed') ||
    msg.includes('temporarily unavailable')
  )
}

export function shouldTryFallbackModel(err: unknown): boolean {
  if (err instanceof GeminiConfigError) return false
  const status = getErrorStatus(err)
  if (status === 400 || status === 401 || status === 403) return false
  if (status === 429 || status === 404 || (status !== undefined && status >= 500)) return true
  const msg = err instanceof Error ? err.message.toLowerCase() : ''
  return (
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('high demand') ||
    msg.includes('unavailable') ||
    msg.includes('not_found') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  )
}

function extractUpstreamErrorMessage(err: unknown): string {
  if (!err || typeof err !== 'object') return String(err ?? '')
  const record = err as Record<string, unknown>

  const checkObj = (obj: unknown): string | null => {
    if (!obj || typeof obj !== 'object') return null
    const rec = obj as Record<string, unknown>
    if (typeof rec.error === 'string' && rec.error.trim()) return rec.error
    if (rec.error && typeof rec.error === 'object') {
      const inner = rec.error as Record<string, unknown>
      if (typeof inner.message === 'string' && inner.message.trim()) {
        return typeof inner.status === 'string' ? `${inner.status}: ${inner.message}` : inner.message
      }
      if (typeof inner.code === 'string' && inner.code.trim()) {
        return inner.code
      }
    }
    if (typeof rec.message === 'string' && rec.message.trim()) {
      return typeof rec.status === 'string' ? `${rec.status}: ${rec.message}` : rec.message
    }
    return null
  }

  if (typeof record.body === 'string' && record.body.trim()) {
    try {
      const parsed = JSON.parse(record.body) as unknown
      const target = Array.isArray(parsed) ? parsed[0] : parsed
      const msg = checkObj(target)
      if (msg) return msg
    } catch {
      return record.body
    }
  }

  const fromDataDollar = checkObj(record.data$)
  if (fromDataDollar) return fromDataDollar

  const fromError = checkObj(record.error)
  if (fromError) return fromError

  const fromData = checkObj(record.data)
  if (fromData) return fromData

  if (err instanceof Error && err.message.trim()) {
    // Strip empty serialized httpMeta boilerplate from SDK errors
    return err.message.replace(/\s*:\s*\{"httpMeta":.*\}$/, '').trim()
  }

  return String(err)
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof GeminiConfigError) {
    return { status: 503, message: err.message }
  }

  const rawStatus = getErrorStatus(err)
  const rawMessage = extractUpstreamErrorMessage(err)
  const fallbackMessage = err instanceof Error ? err.message : String(err ?? '')
  const safeMessage = sanitizeSecretText(rawMessage || fallbackMessage)
  const rawBody =
    err && typeof err === 'object' && typeof (err as Record<string, unknown>).body === 'string'
      ? sanitizeSecretText((err as Record<string, unknown>).body as string)
      : ''
  const lower = `${safeMessage} ${sanitizeSecretText(fallbackMessage)} ${rawBody}`.toLowerCase()

  if (
    rawStatus === 401 ||
    rawStatus === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    lower.includes('unauthorized')
  ) {
    return {
      status: 502,
      message:
        'Gemini API rejected the server GEMINI_API_KEY (invalid or unauthorized). Verify the key in your environment settings.',
    }
  }

  if (
    rawStatus === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return {
      status: 429,
      message: 'Gemini API quota or rate limit exceeded. Wait a moment and try again.',
    }
  }

  if (rawStatus === 404 || lower.includes('not_found') || lower.includes('is not found')) {
    return {
      status: 502,
      message: `Gemini model "${GEMINI_MODEL}" was not found or is unavailable for this API key.`,
    }
  }

  if (rawStatus === 400 || lower.includes('invalid_argument')) {
    const detail = safeMessage.replace(/\s+/g, ' ').trim().slice(0, 200)
    return {
      status: 400,
      message: detail
        ? `Gemini API rejected the request: ${detail}`
        : 'Gemini API rejected the interrogation request as invalid. Please try rephrasing your question.',
    }
  }

  if (
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('abort') ||
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused')
  ) {
    return {
      status: 504,
      message: 'Connection to the Gemini API failed or timed out. Check server network access and try again.',
    }
  }

  if (
    rawStatus === 503 ||
    lower.includes('high demand') ||
    lower.includes('service unavailable') ||
    lower.includes('temporarily unavailable')
  ) {
    return {
      status: 503,
      message: 'The free interrogation model is experiencing temporary high demand. Please retry in a moment.',
    }
  }

  return {
    status: 502,
    message: 'Interrogation backend error: Gemini API failed to respond. Please try again.',
  }
}
