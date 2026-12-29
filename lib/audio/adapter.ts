import type {
  AudioAdapter,
  AudioPlaybackStatus,
  EmotionTag,
  GeminiVoiceName,
  SpeechInputAdapter,
  SpeechInputCallbacks,
  SpeechInputStatus,
  VoiceGender,
  VoiceProfile,
} from './types'
import { isUiSfxEnabled } from './ui-clicks'

const VOICE_MUTED_KEY = 'casezero:voice-muted:v1'
const VOICE_VOL_KEY = 'casezero:voice-vol:v1'
const AUTO_SPEAK_KEY = 'casezero:auto-speak:v1'
const autoSpeakListeners = new Set<(enabled: boolean) => void>()

export function isVoiceMutedSaved(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(VOICE_MUTED_KEY) === 'on'
  } catch {
    return false
  }
}

export function getSavedVoiceVolume(): number {
  if (typeof window === 'undefined') return 0.95
  try {
    const raw = window.localStorage.getItem(VOICE_VOL_KEY)
    if (raw !== null) {
      const parsed = Number(raw)
      if (Number.isFinite(parsed)) return Math.min(1, Math.max(0, parsed))
    }
  } catch {
    // ignore storage errors
  }
  return 0.95
}

export function isAutoSpeakEnabled(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(AUTO_SPEAK_KEY) === 'on'
  } catch {
    return false
  }
}

export function setAutoSpeakEnabled(enabled: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AUTO_SPEAK_KEY, enabled ? 'on' : 'off')
    } catch {
      // ignore storage errors
    }
  }
  for (const listener of autoSpeakListeners) listener(enabled)
}

export function subscribeAutoSpeak(listener: (enabled: boolean) => void): () => void {
  autoSpeakListeners.add(listener)
  listener(isAutoSpeakEnabled())
  return () => {
    autoSpeakListeners.delete(listener)
  }
}

type SpeechRecognitionResultEventLike = {
  results: ArrayLike<{
    isFinal: boolean
    0: { transcript: string }
  }>
}

type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((ev: SpeechRecognitionResultEventLike) => void) | null
  onerror: ((ev: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type StatusListener = (status: AudioPlaybackStatus) => void

const MAX_AUDIO_CACHE_ENTRIES = 96
const MAX_SPEECH_CHUNK_CHARS = 300
const MAX_TOTAL_SPEECH_CHARS = 1200

const ROBOTIC_VOICE_BLACKLIST = [
  'espeak',
  'zarvox',
  'trinoids',
  'albert',
  'fred',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'deranged',
  'good news',
  'hysterical',
  'junior',
  'kathy',
  'pipe organ',
  'wobble',
  'eddy',
  'flo',
  'grandma',
  'grandpa',
  'jester',
  'organ',
  'reed',
  'rocko',
  'sandy',
  'shelley',
  'superstar',
  'eloquence',
]

const FEMALE_NAME_HINTS = [
  'aria',
  'jenny',
  'sonia',
  'libby',
  'michelle',
  'ava',
  'emma',
  'samantha',
  'serena',
  'karen',
  'tessa',
  'moira',
  'fiona',
  'victoria',
  'kate',
  'allison',
  'susan',
  'zira',
  'hazel',
  'sara',
  'nora',
  'zoe',
  'claire',
  'female',
  'woman',
  'google us english',
]

const MALE_NAME_HINTS = [
  'guy',
  'ryan',
  'steffan',
  'andrew',
  'brian',
  'christopher',
  'eric',
  'roger',
  'daniel',
  'oliver',
  'arthur',
  'george',
  'james',
  'alex',
  'tom',
  'nathan',
  'david',
  'mark',
  'male',
  'man',
]

// Permanent per-character browser voice lock (used only when offline/unconfigured)
const lockedBrowserVoiceUris = new Map<string, string>()

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as Record<string, unknown>
  const ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return typeof ctor === 'function' ? (ctor as new () => SpeechRecognitionLike) : null
}

function stripStageDirections(text: string): string {
  return text.replace(/\*[^*]+\*/g, ' ').replace(/\s+/g, ' ').trim()
}

function cleanTextPreservingParagraphs(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => stripStageDirections(p))
    .filter(Boolean)
    .join('\n\n')
    .slice(0, MAX_TOTAL_SPEECH_CHARS)
}

const ABBREVIATIONS_RE = /\b(?:dr|insp|mr|mrs|ms|prof|st|no|det|sgt|lt|capt|jr|sr|vs|e\.g|i\.e)\.$/i

function splitIntoSentences(paragraph: string): string[] {
  const tokens = paragraph.match(/[^.!?]+(?:[.!?]+["'”’)]*)?|\S+/g)
  if (!tokens) return [paragraph]

  const sentences: string[] = []
  let buffer = ''

  for (const raw of tokens) {
    const part = raw.trim()
    if (!part) continue
    buffer = buffer ? `${buffer} ${part}` : part
    const endsSentence = /[.!?]["'”’)]*$/.test(part)
    const isAbbrev = ABBREVIATIONS_RE.test(part) || /\b[A-Za-z]\.$/.test(part)
    if (endsSentence && !isAbbrev) {
      sentences.push(buffer.trim())
      buffer = ''
    }
  }
  if (buffer.trim()) sentences.push(buffer.trim())
  return sentences.length > 0 ? sentences : [paragraph]
}

function hardSplitLongChunk(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text]
  const out: string[] = []
  let remaining = text.trim()
  while (remaining.length > maxLen) {
    const windowStr = remaining.slice(0, maxLen)
    let cut = Math.max(
      windowStr.lastIndexOf('; '),
      windowStr.lastIndexOf(' — '),
      windowStr.lastIndexOf(': '),
      windowStr.lastIndexOf(', '),
    )
    if (cut < Math.floor(maxLen * 0.45)) {
      cut = windowStr.lastIndexOf(' ')
    }
    if (cut <= 0) cut = maxLen
    out.push(remaining.slice(0, cut + 1).trim())
    remaining = remaining.slice(cut + 1).trim()
  }
  if (remaining) out.push(remaining)
  return out
}

/**
 * Splits longer scripts (like Inspector briefings) into natural paragraph/sentence
 * chunks so audio starts playing in ~2s while the next chunk prefetches sequentially.
 */
export function splitTextIntoSpeechChunks(rawText: string, maxLen = MAX_SPEECH_CHUNK_CHARS): string[] {
  const cleaned = cleanTextPreservingParagraphs(rawText)
  if (!cleaned) return []
  if (cleaned.length <= maxLen) return [stripStageDirections(cleaned)]

  const paragraphs = cleaned.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  const chunks: string[] = []

  for (const para of paragraphs) {
    if (para.length <= maxLen) {
      chunks.push(para)
      continue
    }
    const sentences = splitIntoSentences(para)
    let current = ''
    for (const sentence of sentences) {
      if (sentence.length > maxLen) {
        if (current) {
          chunks.push(current)
          current = ''
        }
        chunks.push(...hardSplitLongChunk(sentence, maxLen))
        continue
      }
      if (!current) {
        current = sentence
      } else if (current.length + 1 + sentence.length <= maxLen) {
        current = `${current} ${sentence}`
      } else {
        chunks.push(current)
        current = sentence
      }
    }
    if (current) chunks.push(current)
  }

  return chunks.length > 0 ? chunks : [stripStageDirections(cleaned)]
}

function parseRetryAfterMs(headerVal: string | null, fallbackMs: number): number {
  if (!headerVal) return fallbackMs
  const secs = Number(headerVal)
  if (Number.isFinite(secs) && secs > 0) {
    return Math.min(8_000, Math.max(1_000, Math.ceil(secs * 1000)))
  }
  return fallbackMs
}

function hasHintWord(haystack: string, hint: string): boolean {
  const escaped = hint.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`\\b${escaped}\\b`, 'i').test(haystack)
}

export function waitForBrowserVoices(timeoutMs = 450): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([])
  }
  const initial = window.speechSynthesis.getVoices()
  if (initial.length > 0) return Promise.resolve(initial)

  return new Promise((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged)
      resolve(window.speechSynthesis.getVoices())
    }
    const onVoicesChanged = () => done()
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged)
    window.setTimeout(done, timeoutMs)
  })
}

export function pickNaturalBrowserVoice(
  voices: SpeechSynthesisVoice[],
  gender: VoiceGender,
  characterLockKey?: string,
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null

  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
  const basePool = english.length > 0 ? english : voices

  const nonRobotic = basePool.filter((v) => {
    const lower = v.name.toLowerCase()
    return !ROBOTIC_VOICE_BLACKLIST.some((bad) => lower.includes(bad))
  })
  const pool = nonRobotic.length > 0 ? nonRobotic : basePool

  if (characterLockKey) {
    const lockedUri = lockedBrowserVoiceUris.get(characterLockKey)
    if (lockedUri) {
      const existing = pool.find((v) => v.voiceURI === lockedUri)
      if (existing) return existing
    }
  }

  const claimedUris = new Set<string>(
    Array.from(lockedBrowserVoiceUris.entries())
      .filter(([k]) => k !== characterLockKey)
      .map(([, uri]) => uri),
  )

  const scoreVoice = (voice: SpeechSynthesisVoice): number => {
    const lower = voice.name.toLowerCase()
    let score = 0

    if (lower.includes('natural') || lower.includes('neural')) score += 60
    if (lower.includes('online')) score += 20
    if (lower.includes('enhanced') || lower.includes('premium')) score += 35
    if (lower.includes('google')) score += 25
    if (
      lower.includes('microsoft') &&
      (lower.includes('aria') ||
        lower.includes('jenny') ||
        lower.includes('guy') ||
        lower.includes('ryan') ||
        lower.includes('sonia'))
    ) {
      score += 30
    }
    if (voice.lang.toLowerCase() === 'en-us') score += 8
    else if (voice.lang.toLowerCase().startsWith('en-gb')) score += 6

    const matchesFemale = FEMALE_NAME_HINTS.some((h) => hasHintWord(lower, h))
    const matchesMale = MALE_NAME_HINTS.some((h) => hasHintWord(lower, h)) && !hasHintWord(lower, 'female')

    if (gender === 'female') {
      if (matchesFemale) score += 100
      else if (matchesMale) score -= 80
    } else {
      if (matchesMale) score += 100
      else if (matchesFemale) score -= 80
    }

    // Prefer an unclaimed voice of matching gender so each character stays unique
    if (characterLockKey && !claimedUris.has(voice.voiceURI)) {
      score += 18
    }

    return score
  }

  const sorted = [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))
  const chosen = sorted[0]
  if (characterLockKey && chosen) {
    lockedBrowserVoiceUris.set(characterLockKey, chosen.voiceURI)
  }
  return chosen
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      window.clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export type TtsSynthesizeSpec = {
  cacheId: string
  voice: GeminiVoiceName
  style: string
  emotion?: EmotionTag
}

type FetchAudioResult = {
  objectUrl: string | null
  allowOfflineFallback: boolean
  busyError?: string
}

/**
 * Studio-grade Gemini Neural TTS audio adapter with permanent per-character
 * voice identity, WAV caching, in-flight deduplication, Retry-After backoff,
 * and progressive chunked playback for long briefings/replies.
 */
class CaseZeroAudioAdapter implements AudioAdapter {
  readonly providerName = 'gemini-tts'
  private listeners = new Set<StatusListener>()
  private status: AudioPlaybackStatus = {
    state: 'idle',
    messageId: null,
    progress: 0,
    muted: false,
  }
  private activeAudio: HTMLAudioElement | null = null
  private activeUtterance: SpeechSynthesisUtterance | null = null
  private abortController: AbortController | null = null
  private playToken = 0
  private voiceVolume = getSavedVoiceVolume()
  private cache = new Map<string, string>()
  private inFlightFetches = new Map<string, Promise<FetchAudioResult>>()

  get enabled(): boolean {
    return typeof window !== 'undefined' && (typeof Audio !== 'undefined' || 'speechSynthesis' in window)
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener)
    listener(this.status)
    return () => this.listeners.delete(listener)
  }

  private emit(next: Partial<AudioPlaybackStatus>) {
    this.status = { ...this.status, ...next }
    for (const listener of this.listeners) listener(this.status)
  }

  private stopCurrentPlayback() {
    this.playToken += 1
    if (this.abortController) {
      this.abortController.abort()
      this.abortController = null
    }
    if (this.activeAudio) {
      this.activeAudio.onended = null
      this.activeAudio.onerror = null
      this.activeAudio.ontimeupdate = null
      this.activeAudio.pause()
      this.activeAudio.src = ''
      this.activeAudio = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    this.activeUtterance = null
  }

  private cacheClip(key: string, objectUrl: string) {
    if (this.cache.has(key)) {
      const prev = this.cache.get(key)
      if (prev && prev !== objectUrl) URL.revokeObjectURL(prev)
      this.cache.delete(key)
    } else if (this.cache.size >= MAX_AUDIO_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value
      if (typeof oldestKey === 'string') {
        const oldestUrl = this.cache.get(oldestKey)
        if (oldestUrl) URL.revokeObjectURL(oldestUrl)
        this.cache.delete(oldestKey)
      }
    }
    this.cache.set(key, objectUrl)
  }

  private async raceWithAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
    if (!signal) return promise
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    return new Promise<T>((resolve, reject) => {
      const onAbort = () => reject(new DOMException('Aborted', 'AbortError'))
      signal.addEventListener('abort', onAbort, { once: true })
      promise.then(
        (val) => {
          signal.removeEventListener('abort', onAbort)
          resolve(val)
        },
        (err) => {
          signal.removeEventListener('abort', onAbort)
          reject(err)
        },
      )
    })
  }

  private async performTtsFetch(clean: string, spec: TtsSynthesizeSpec, cacheKey: string): Promise<FetchAudioResult> {
    const maxAttempts = 3
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const reqController = new AbortController()
      const timer = window.setTimeout(() => reqController.abort(), 30_000)
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: reqController.signal,
          body: JSON.stringify({
            text: clean,
            voice: spec.voice,
            style: spec.style,
            emotion: spec.emotion ?? 'neutral',
          }),
        })

        window.clearTimeout(timer)

        if (res.ok) {
          const blob = await res.blob()
          if (blob.size > 44) {
            const objectUrl = URL.createObjectURL(blob)
            this.cacheClip(cacheKey, objectUrl)
            return { objectUrl, allowOfflineFallback: false }
          }
        }

        if (res.status === 503 && res.headers.get('X-TTS-Unconfigured') === '1') {
          return { objectUrl: null, allowOfflineFallback: true }
        }

        const isRetryable = res.status === 429 || res.status === 503 || res.status === 504
        if (isRetryable && attempt < maxAttempts - 1) {
          const baseBackoff = attempt === 0 ? 1_600 : 3_200
          const waitMs = parseRetryAfterMs(res.headers.get('Retry-After'), baseBackoff) + Math.floor(Math.random() * 250)
          await sleep(waitMs)
          continue
        }

        if (res.status === 429) {
          return {
            objectUrl: null,
            allowOfflineFallback: false,
            busyError: 'Voice channel is momentarily busy. Wait a few seconds and tap Play again.',
          }
        }
      } catch (err) {
        window.clearTimeout(timer)
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          return { objectUrl: null, allowOfflineFallback: true }
        }
        if (attempt < maxAttempts - 1 && !(err instanceof TypeError && err.message.includes('Failed to fetch'))) {
          await sleep(1_200 * (attempt + 1))
          continue
        }
        if (attempt < maxAttempts - 1) {
          await sleep(1_200)
          continue
        }
      }
    }

    return {
      objectUrl: null,
      allowOfflineFallback: false,
      busyError: 'Unable to reach studio voice channel. Tap Play again in a moment.',
    }
  }

  /**
   * Fetches and caches a WAV ObjectURL for a locked character voice without forcing
   * robotic browser speech on transient rate limits. Deduplicates in-flight calls so
   * tapping Stop/Play or overlapping callers reuse the same server synthesis.
   */
  async fetchCachedAudioUrl(
    spokenText: string,
    spec: TtsSynthesizeSpec,
    signal?: AbortSignal,
  ): Promise<FetchAudioResult> {
    const clean = stripStageDirections(spokenText).slice(0, 900)
    if (!clean) return { objectUrl: null, allowOfflineFallback: false }

    const cacheKey = `${spec.cacheId}|${spec.voice}|${spec.emotion ?? 'neutral'}|${clean}`
    const cachedUrl = this.cache.get(cacheKey)
    if (cachedUrl) {
      this.cache.delete(cacheKey)
      this.cache.set(cacheKey, cachedUrl)
      return { objectUrl: cachedUrl, allowOfflineFallback: false }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { objectUrl: null, allowOfflineFallback: true }
    }

    let flight = this.inFlightFetches.get(cacheKey)
    if (!flight) {
      flight = this.performTtsFetch(clean, spec, cacheKey).finally(() => {
        if (this.inFlightFetches.get(cacheKey) === flight) {
          this.inFlightFetches.delete(cacheKey)
        }
      })
      this.inFlightFetches.set(cacheKey, flight)
    }

    try {
      return await this.raceWithAbort(flight, signal)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { objectUrl: null, allowOfflineFallback: false }
      }
      return {
        objectUrl: null,
        allowOfflineFallback: false,
        busyError: 'Voice channel interrupted. Tap Play again.',
      }
    }
  }

  private async playAudioUrl(
    objectUrl: string,
    messageId: string | undefined,
    token: number,
    chunkIndex = 0,
    totalChunks = 1,
  ): Promise<boolean> {
    if (token !== this.playToken || this.status.muted || typeof Audio === 'undefined') {
      return false
    }

    const audio = new Audio(objectUrl)
    audio.volume = this.voiceVolume
    // Keep strictly 1.0x so neural timbre stays crisp and human with zero resampling artifacts
    audio.playbackRate = 1.0
    this.activeAudio = audio
    const baseProgress = chunkIndex / totalChunks
    const chunkSpan = 1 / totalChunks

    return new Promise<boolean>((resolve) => {
      let settled = false
      const settle = (ok: boolean) => {
        if (settled) return
        settled = true
        resolve(ok)
      }

      audio.ontimeupdate = () => {
        if (
          this.activeAudio === audio &&
          token === this.playToken &&
          audio.duration > 0 &&
          Number.isFinite(audio.duration)
        ) {
          const local = Math.min(1, audio.currentTime / audio.duration)
          this.emit({ progress: Math.min(1, baseProgress + local * chunkSpan) })
        }
      }

      audio.onended = () => {
        if (this.activeAudio === audio && token === this.playToken) {
          this.activeAudio = null
          if (chunkIndex >= totalChunks - 1) {
            this.emit({ state: 'idle', messageId: null, progress: 1 })
          } else {
            this.emit({ progress: (chunkIndex + 1) / totalChunks })
          }
        }
        settle(true)
      }

      audio.onerror = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null
        }
        settle(false)
      }

      this.emit({ state: 'playing', messageId: messageId ?? null, progress: baseProgress, error: undefined })
      audio.play().catch(() => {
        if (this.activeAudio === audio) {
          this.activeAudio = null
        }
        settle(false)
      })
    })
  }

  private async speakWithLockedOfflineVoice(
    spokenText: string,
    profile: VoiceProfile,
    messageId: string | undefined,
    token: number,
  ) {
    if (token !== this.playToken || this.status.muted) return
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emit({ state: 'error', messageId: messageId ?? null, error: 'Voice playback is unavailable.' })
      return
    }

    const voices = await waitForBrowserVoices()
    if (token !== this.playToken || this.status.muted) return

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(spokenText)
    const chosen = pickNaturalBrowserVoice(voices, profile.gender, profile.voiceId)
    if (chosen) utterance.voice = chosen
    utterance.rate = 0.98
    utterance.pitch = 1.0
    utterance.volume = this.voiceVolume

    this.activeUtterance = utterance
    this.emit({ state: 'playing', messageId: messageId ?? null, progress: 0, error: undefined })

    utterance.onboundary = (ev) => {
      if (
        this.activeUtterance === utterance &&
        token === this.playToken &&
        spokenText.length > 0 &&
        typeof ev.charIndex === 'number'
      ) {
        this.emit({ progress: Math.min(1, ev.charIndex / spokenText.length) })
      }
    }

    utterance.onend = () => {
      if (this.activeUtterance === utterance && token === this.playToken) {
        this.activeUtterance = null
        this.emit({ state: 'idle', messageId: null, progress: 1 })
      }
    }

    utterance.onerror = () => {
      if (this.activeUtterance === utterance && token === this.playToken) {
        this.activeUtterance = null
        this.emit({ state: 'idle', messageId: null, progress: 0 })
      }
    }

    window.speechSynthesis.speak(utterance)
  }

  async speak(text: string, profile: VoiceProfile, emotion?: EmotionTag, messageId?: string) {
    if (!this.enabled) {
      this.emit({ state: 'error', messageId: messageId ?? null, error: 'Voice playback is unavailable in this browser.' })
      return
    }
    if (this.status.muted) return

    const chunks = splitTextIntoSpeechChunks(text)
    if (chunks.length === 0) return

    const spec: TtsSynthesizeSpec = {
      cacheId: profile.voiceId,
      voice: profile.geminiVoice,
      style: profile.speechStyle,
      emotion: emotion ?? profile.defaultEmotion,
    }

    this.stopCurrentPlayback()
    const token = this.playToken
    const controller = new AbortController()
    this.abortController = controller

    this.emit({ state: 'loading', messageId: messageId ?? null, progress: 0, error: undefined })

    try {
      let currentPromise: Promise<FetchAudioResult> | null = this.fetchCachedAudioUrl(
        chunks[0],
        spec,
        controller.signal,
      )

      for (let i = 0; i < chunks.length; i++) {
        if (token !== this.playToken || this.status.muted) return

        // Show loading indicator if waiting on a chunk that hasn't finished prefetching yet
        if (i > 0) {
          this.emit({ state: 'loading', messageId: messageId ?? null, error: undefined })
        }

        const result = await (currentPromise ?? this.fetchCachedAudioUrl(chunks[i], spec, controller.signal))
        currentPromise = null

        if (token !== this.playToken || this.status.muted) return

        if (result.objectUrl) {
          // Sequential single lookahead: prefetch ONLY the next chunk while current audio plays
          if (i + 1 < chunks.length) {
            currentPromise = this.fetchCachedAudioUrl(chunks[i + 1], spec, controller.signal)
          }

          const played = await this.playAudioUrl(result.objectUrl, messageId, token, i, chunks.length)
          if (token !== this.playToken || this.status.muted) return
          if (!played) {
            this.emit({
              state: 'error',
              messageId: messageId ?? null,
              progress: 0,
              error: 'Audio playback was blocked or interrupted. Tap Play again.',
            })
            return
          }
          continue
        }

        if (result.allowOfflineFallback) {
          await this.speakWithLockedOfflineVoice(chunks.slice(i).join(' '), profile, messageId, token)
          return
        }

        this.emit({
          state: 'error',
          messageId: messageId ?? null,
          progress: 0,
          error: result.busyError ?? 'Voice channel is momentarily busy. Tap Play again.',
        })
        return
      }
    } catch {
      if (token !== this.playToken || this.status.muted) return
      this.emit({
        state: 'error',
        messageId: messageId ?? null,
        progress: 0,
        error: 'Voice channel interrupted. Tap Play again.',
      })
    } finally {
      if (this.abortController === controller) {
        this.abortController = null
      }
    }
  }

  pause() {
    if (!this.enabled || this.status.state !== 'playing') return
    if (this.activeAudio) {
      this.activeAudio.pause()
      this.emit({ state: 'paused' })
      return
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.pause()
      this.emit({ state: 'paused' })
    }
  }

  resume() {
    if (!this.enabled || this.status.state !== 'paused') return
    if (this.activeAudio) {
      this.activeAudio.play().catch(() => {})
      this.emit({ state: 'playing' })
      return
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.resume()
      this.emit({ state: 'playing' })
    }
  }

  stop() {
    this.stopCurrentPlayback()
    this.emit({ state: 'idle', messageId: null, progress: 0, error: undefined })
  }

  hydrateVoicePrefs() {
    this.voiceVolume = getSavedVoiceVolume()
    const savedMuted = isVoiceMutedSaved()
    if (savedMuted !== this.status.muted) {
      if (savedMuted) this.stopCurrentPlayback()
      this.emit({
        muted: savedMuted,
        state: savedMuted ? 'idle' : this.status.state,
        messageId: savedMuted ? null : this.status.messageId,
        progress: savedMuted ? 0 : this.status.progress,
        error: undefined,
      })
    }
  }

  getVoiceVolume(): number {
    return this.voiceVolume
  }

  setVoiceVolume(vol: number) {
    const clamped = Math.min(1, Math.max(0, vol))
    this.voiceVolume = clamped
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(VOICE_VOL_KEY, String(clamped))
      } catch {
        // ignore storage errors
      }
    }
    if (this.activeAudio) {
      this.activeAudio.volume = clamped
    }
  }

  setMuted(muted: boolean) {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(VOICE_MUTED_KEY, muted ? 'on' : 'off')
      } catch {
        // ignore storage errors
      }
    }
    if (muted) {
      this.stopCurrentPlayback()
    }
    this.emit({
      muted,
      state: muted ? 'idle' : this.status.state,
      messageId: muted ? null : this.status.messageId,
      progress: muted ? 0 : this.status.progress,
      error: undefined,
    })
  }

  getStatus(): AudioPlaybackStatus {
    return this.status
  }
}

function mapSpeechError(code?: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access is blocked. Tap the lock icon next to the web address to allow Microphone, or type your question.'
    case 'audio-capture':
      return 'No working microphone was found on this device.'
    case 'no-speech':
      return 'No speech detected. Tap the mic and speak clearly.'
    case 'network':
      return 'Speech recognition network error. Check your connection and try again.'
    case 'aborted':
      return ''
    default:
      return 'Voice input could not start. Please try again or type your question.'
  }
}

/**
 * Tier 1 Web Speech Recognition adapter for spoken player questions.
 * Calls rec.start() synchronously inside the tap gesture so mobile Chrome/Safari
 * keep the user activation token, and only probes getUserMedia once as a fallback
 * if recognition emits a permission error.
 */
class WebSpeechInputAdapter implements SpeechInputAdapter {
  private recognition: SpeechRecognitionLike | null = null
  private status: SpeechInputStatus = 'idle'
  private permissionRetryDone = false

  get enabled(): boolean {
    return getSpeechRecognitionCtor() !== null
  }

  private launchRecognition(
    Ctor: new () => SpeechRecognitionLike,
    onTranscript: (text: string, isFinal: boolean) => void,
    callbacks?: SpeechInputCallbacks,
    isRetry = false,
  ) {
    try {
      this.recognition?.stop()
    } catch {
      // Ignore stop errors on stale instances
    }

    const rec = new Ctor()
    rec.continuous = false
    rec.interimResults = true
    rec.lang = 'en-US'
    this.status = 'listening'

    let endedByRetry = false

    rec.onresult = (ev) => {
      let full = ''
      let isFinal = false
      for (let i = 0; i < ev.results.length; i++) {
        full += ev.results[i][0].transcript
        if (ev.results[i].isFinal) isFinal = true
      }
      onTranscript(full.trim(), isFinal)
    }

    rec.onerror = (ev) => {
      const code = ev?.error
      const isPermError = code === 'not-allowed' || code === 'service-not-allowed'
      if (
        isPermError &&
        !isRetry &&
        !this.permissionRetryDone &&
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices?.getUserMedia
      ) {
        this.permissionRetryDone = true
        endedByRetry = true
        this.recognition = null
        navigator.mediaDevices
          .getUserMedia({ audio: true })
          .then((stream) => {
            stream.getTracks().forEach((track) => track.stop())
            this.launchRecognition(Ctor, onTranscript, callbacks, true)
          })
          .catch((err) => {
            this.status = 'error'
            const name = err instanceof Error ? err.name : ''
            const message =
              name === 'NotFoundError' || name === 'DevicesNotFoundError'
                ? 'No microphone was detected on this device.'
                : name === 'NotReadableError' || name === 'TrackStartError'
                  ? 'Microphone is busy or in use by another app.'
                  : 'Microphone access is blocked. Tap the lock/settings icon in your browser address bar, set Microphone to Allow, then reload.'
            callbacks?.onError?.(message)
            callbacks?.onEnd?.()
          })
        return
      }

      this.status = 'error'
      this.recognition = null
      const msg = mapSpeechError(code)
      if (msg) callbacks?.onError?.(msg)
      callbacks?.onEnd?.()
    }

    rec.onend = () => {
      if (endedByRetry) return
      this.status = 'idle'
      this.recognition = null
      callbacks?.onEnd?.()
    }

    this.recognition = rec
    try {
      rec.start()
    } catch {
      this.status = 'error'
      this.recognition = null
      callbacks?.onError?.('Unable to start microphone listening. Try again or type your question.')
      callbacks?.onEnd?.()
    }
  }

  async startListening(
    onTranscript: (text: string, isFinal: boolean) => void,
    callbacks?: SpeechInputCallbacks,
  ) {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      this.status = 'unavailable'
      callbacks?.onError?.('Speech recognition is unavailable in this browser.')
      callbacks?.onEnd?.()
      return
    }
    this.permissionRetryDone = false
    // Invoke synchronously before any await to preserve mobile gesture activation
    this.launchRecognition(Ctor, onTranscript, callbacks, false)
  }

  async stopListening() {
    try {
      this.recognition?.stop()
    } catch {
      // Ignore stop errors
    }
    this.recognition = null
    this.status = 'idle'
  }

  getStatus(): SpeechInputStatus {
    return this.status
  }
}

export const audioAdapter = new CaseZeroAudioAdapter()
export const speechInputAdapter = new WebSpeechInputAdapter()

export function playAudioCue(kind: 'evidence' | 'pin' | 'alert' | 'static') {
  if (typeof window === 'undefined' || !isUiSfxEnabled()) return
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    const now = ctx.currentTime
    if (kind === 'evidence') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(520, now)
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.14)
      gain.gain.setValueAtTime(0.06, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
      osc.start(now)
      osc.stop(now + 0.17)
    } else if (kind === 'pin') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(760, now)
      gain.gain.setValueAtTime(0.04, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
      osc.start(now)
      osc.stop(now + 0.07)
    } else if (kind === 'alert') {
      osc.type = 'square'
      osc.frequency.setValueAtTime(340, now)
      osc.frequency.setValueAtTime(440, now + 0.07)
      gain.gain.setValueAtTime(0.025, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
      osc.start(now)
      osc.stop(now + 0.19)
    } else {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(110, now)
      gain.gain.setValueAtTime(0.015, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
      osc.start(now)
      osc.stop(now + 0.13)
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {})
    }, 300)
  } catch {
    // Ignore autoplay/browser audio restrictions
  }
}
