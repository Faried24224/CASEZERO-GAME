import type {
  AudioAdapter,
  AudioPlaybackStatus,
  EmotionTag,
  GeminiVoiceName,
  SpeechInputAdapter,
  SpeechInputStatus,
  VoiceGender,
  VoiceProfile,
} from './types'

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

const MAX_AUDIO_CACHE_ENTRIES = 64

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

/**
 * Studio-grade Gemini Neural TTS audio adapter with permanent per-character
 * voice identity, WAV caching, and strict voice locking (no sudden robotic fallback mid-dialogue).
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
  private cache = new Map<string, string>()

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

  /**
   * Fetches and caches a WAV ObjectURL for a locked character voice without forcing
   * robotic browser speech on transient rate limits. Returns `{ objectUrl, allowOfflineFallback }`.
   */
  async fetchCachedAudioUrl(
    spokenText: string,
    spec: TtsSynthesizeSpec,
    signal?: AbortSignal,
  ): Promise<{ objectUrl: string | null; allowOfflineFallback: boolean; busyError?: string }> {
    const clean = stripStageDirections(spokenText).slice(0, 900)
    if (!clean) return { objectUrl: null, allowOfflineFallback: false }

    const cacheKey = `${spec.cacheId}|${spec.voice}|${clean}`
    const cachedUrl = this.cache.get(cacheKey)
    if (cachedUrl) {
      this.cache.delete(cacheKey)
      this.cache.set(cacheKey, cachedUrl)
      return { objectUrl: cachedUrl, allowOfflineFallback: false }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { objectUrl: null, allowOfflineFallback: true }
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal?.aborted) return { objectUrl: null, allowOfflineFallback: false }
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            text: clean,
            voice: spec.voice,
            style: spec.style,
            emotion: spec.emotion ?? 'neutral',
          }),
        })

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

        if ((res.status === 429 || res.status === 503 || res.status === 504) && attempt === 0) {
          await sleep(1600, signal)
          continue
        }

        if (res.status === 429) {
          return {
            objectUrl: null,
            allowOfflineFallback: false,
            busyError: 'Voice channel is momentarily busy. Wait a couple seconds and tap Play again.',
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { objectUrl: null, allowOfflineFallback: false }
        }
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          return { objectUrl: null, allowOfflineFallback: true }
        }
        if (attempt === 0) {
          await sleep(1000, signal).catch(() => {})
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

  private async playAudioUrl(
    objectUrl: string,
    messageId: string | undefined,
    token: number,
  ): Promise<boolean> {
    if (token !== this.playToken || this.status.muted || typeof Audio === 'undefined') {
      return false
    }

    const audio = new Audio(objectUrl)
    audio.volume = 0.96
    // Keep strictly 1.0x so neural timbre stays crisp and human with zero resampling artifacts
    audio.playbackRate = 1.0
    this.activeAudio = audio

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
          this.emit({ progress: Math.min(1, audio.currentTime / audio.duration) })
        }
      }

      audio.onended = () => {
        if (this.activeAudio === audio && token === this.playToken) {
          this.activeAudio = null
          this.emit({ state: 'idle', messageId: null, progress: 1 })
        }
        settle(true)
      }

      audio.onerror = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null
        }
        settle(false)
      }

      this.emit({ state: 'playing', messageId: messageId ?? null, progress: 0, error: undefined })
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
    utterance.volume = 0.95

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

    const spokenText = stripStageDirections(text).slice(0, 900)
    if (!spokenText) return

    this.stopCurrentPlayback()
    const token = this.playToken
    const controller = new AbortController()
    this.abortController = controller
    const hardTimeout = window.setTimeout(() => controller.abort(), 18_000)

    this.emit({ state: 'loading', messageId: messageId ?? null, progress: 0, error: undefined })

    try {
      const { objectUrl, allowOfflineFallback, busyError } = await this.fetchCachedAudioUrl(
        spokenText,
        {
          cacheId: profile.voiceId,
          voice: profile.geminiVoice,
          style: profile.speechStyle,
          emotion: emotion ?? profile.defaultEmotion,
        },
        controller.signal,
      )

      window.clearTimeout(hardTimeout)
      if (this.abortController === controller) {
        this.abortController = null
      }
      if (token !== this.playToken || this.status.muted) return

      if (objectUrl) {
        const played = await this.playAudioUrl(objectUrl, messageId, token)
        if (played || token !== this.playToken || this.status.muted) return
        // Browser autoplay blocked or codec issue
        this.emit({
          state: 'error',
          messageId: messageId ?? null,
          progress: 0,
          error: 'Audio playback was interrupted. Tap Play Voice again.',
        })
        return
      }

      if (allowOfflineFallback) {
        await this.speakWithLockedOfflineVoice(spokenText, profile, messageId, token)
        return
      }

      this.emit({
        state: 'error',
        messageId: messageId ?? null,
        progress: 0,
        error: busyError ?? 'Voice channel is momentarily busy. Tap Play again.',
      })
    } catch {
      window.clearTimeout(hardTimeout)
      if (this.abortController === controller) {
        this.abortController = null
      }
      if (token !== this.playToken || this.status.muted) return
      this.emit({
        state: 'error',
        messageId: messageId ?? null,
        progress: 0,
        error: 'Voice channel interrupted. Tap Play again.',
      })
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

  setMuted(muted: boolean) {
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

/**
 * Tier 1 Web Speech Recognition adapter for spoken player questions.
 */
class WebSpeechInputAdapter implements SpeechInputAdapter {
  private recognition: SpeechRecognitionLike | null = null
  private status: SpeechInputStatus = 'idle'

  get enabled(): boolean {
    return getSpeechRecognitionCtor() !== null
  }

  async startListening(onTranscript: (text: string, isFinal: boolean) => void) {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      this.status = 'unavailable'
      return
    }
    this.recognition?.stop()
    const rec = new Ctor()
    rec.continuous = false
    rec.interimResults = true
    rec.lang = 'en-US'
    this.status = 'listening'

    rec.onresult = (ev) => {
      let full = ''
      let isFinal = false
      for (let i = 0; i < ev.results.length; i++) {
        full += ev.results[i][0].transcript
        if (ev.results[i].isFinal) isFinal = true
      }
      onTranscript(full.trim(), isFinal)
    }

    rec.onerror = () => {
      this.status = 'error'
      this.recognition = null
    }

    rec.onend = () => {
      this.status = 'idle'
      this.recognition = null
    }

    this.recognition = rec
    rec.start()
  }

  async stopListening() {
    this.recognition?.stop()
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
  if (typeof window === 'undefined') return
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
