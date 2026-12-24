import type {
  AudioAdapter,
  AudioPlaybackStatus,
  EmotionTag,
  SpeechInputAdapter,
  SpeechInputStatus,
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

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as Record<string, unknown>
  const ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return typeof ctor === 'function' ? (ctor as new () => SpeechRecognitionLike) : null
}

function stripStageDirections(text: string): string {
  return text.replace(/\*[^*]+\*/g, ' ').replace(/\s+/g, ' ').trim()
}

function pickVoiceForProfile(voices: SpeechSynthesisVoice[], profile: VoiceProfile): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
  const pool = english.length > 0 ? english : voices

  const femaleHints = ['samantha', 'karen', 'victoria', 'moira', 'tessa', 'fiona', 'zira', 'aria', 'ava', 'emma', 'allison', 'susan', 'female']
  const maleHints = ['daniel', 'alex', 'fred', 'david', 'mark', 'guy', 'james', 'george', 'oliver', 'tom', 'male']
  const synthHints = ['zarvox', 'trinoids', 'albert', 'fred', 'rishi', 'eddy']

  const isFemale = ['elena', 'vesper', 'claire', 'priya', 'chen', 'wren'].some((id) => profile.voiceId.endsWith(id))
  const isSynth = profile.voiceId.endsWith('unit7')

  const matchBy = (hints: string[]) =>
    pool.find((v) => hints.some((h) => v.name.toLowerCase().includes(h)))

  if (isSynth) {
    return matchBy(synthHints) ?? matchBy(maleHints) ?? pool[0]
  }
  if (isFemale) {
    return matchBy(femaleHints) ?? pool[pool.length > 1 ? 1 : 0]
  }
  return matchBy(maleHints) ?? pool[0]
}

function emotionPitchOffset(emotion?: EmotionTag): number {
  switch (emotion) {
    case 'nervous':
    case 'sharp':
      return 0.08
    case 'cold':
    case 'grieving':
    case 'weary':
      return -0.08
    case 'defensive':
      return 0.05
    case 'cryptic':
      return -0.05
    default:
      return 0
  }
}

function emotionRateOffset(emotion?: EmotionTag): number {
  switch (emotion) {
    case 'nervous':
    case 'defensive':
      return 0.06
    case 'cold':
    case 'grieving':
    case 'weary':
    case 'analytical':
      return -0.05
    default:
      return 0
  }
}

/**
 * $0 Tier 1 Web Speech API audio adapter.
 * Uses browser speechSynthesis for distinct per-character voices with zero API cost,
 * while remaining swappable with Gemini TTS later via the AudioAdapter interface.
 */
class WebSpeechAudioAdapter implements AudioAdapter {
  readonly providerName = 'web-speech'
  private listeners = new Set<StatusListener>()
  private status: AudioPlaybackStatus = {
    state: 'idle',
    messageId: null,
    progress: 0,
    muted: false,
  }
  private activeUtterance: SpeechSynthesisUtterance | null = null

  get enabled(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window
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

  async speak(text: string, profile: VoiceProfile, emotion?: EmotionTag, messageId?: string) {
    if (!this.enabled) {
      this.emit({ state: 'error', messageId: messageId ?? null, error: 'Browser speech playback is unavailable.' })
      return
    }
    if (this.status.muted) return

    const spokenText = stripStageDirections(text)
    if (!spokenText) return

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(spokenText)
    const voices = window.speechSynthesis.getVoices()
    const chosen = pickVoiceForProfile(voices, profile)
    if (chosen) utterance.voice = chosen

    const rate = Math.max(0.7, Math.min(1.35, profile.rate + emotionRateOffset(emotion ?? profile.defaultEmotion)))
    const pitch = Math.max(0.5, Math.min(1.5, 1 + profile.pitch * 2 + emotionPitchOffset(emotion ?? profile.defaultEmotion)))
    utterance.rate = rate
    utterance.pitch = pitch
    utterance.volume = 0.95

    this.activeUtterance = utterance
    this.emit({ state: 'playing', messageId: messageId ?? null, progress: 0, error: undefined })

    utterance.onboundary = (ev) => {
      if (spokenText.length > 0 && typeof ev.charIndex === 'number') {
        const pct = Math.min(1, ev.charIndex / spokenText.length)
        this.emit({ progress: pct })
      }
    }

    utterance.onend = () => {
      if (this.activeUtterance === utterance) {
        this.activeUtterance = null
        this.emit({ state: 'idle', messageId: null, progress: 1 })
      }
    }

    utterance.onerror = () => {
      if (this.activeUtterance === utterance) {
        this.activeUtterance = null
        this.emit({ state: 'idle', messageId: null, progress: 0 })
      }
    }

    window.speechSynthesis.speak(utterance)
  }

  pause() {
    if (!this.enabled || this.status.state !== 'playing') return
    window.speechSynthesis.pause()
    this.emit({ state: 'paused' })
  }

  resume() {
    if (!this.enabled || this.status.state !== 'paused') return
    window.speechSynthesis.resume()
    this.emit({ state: 'playing' })
  }

  stop() {
    if (this.enabled) window.speechSynthesis.cancel()
    this.activeUtterance = null
    this.emit({ state: 'idle', messageId: null, progress: 0, error: undefined })
  }

  setMuted(muted: boolean) {
    if (muted && this.enabled) {
      window.speechSynthesis.cancel()
      this.activeUtterance = null
    }
    this.emit({ muted, state: muted ? 'idle' : this.status.state, messageId: muted ? null : this.status.messageId })
  }

  getStatus(): AudioPlaybackStatus {
    return this.status
  }
}

/**
 * $0 Tier 1 Web Speech Recognition adapter for spoken player questions.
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

export const audioAdapter = new WebSpeechAudioAdapter()
export const speechInputAdapter = new WebSpeechInputAdapter()

export function playAudioCue(kind: 'evidence' | 'pin' | 'alert' | 'static') {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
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
