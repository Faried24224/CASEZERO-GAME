import type { CharacterId } from '@/lib/case-data'

export type EmotionTag =
  | 'neutral'
  | 'guarded'
  | 'cold'
  | 'nervous'
  | 'analytical'
  | 'grieving'
  | 'defensive'
  | 'weary'
  | 'sharp'
  | 'cryptic'

export type GeminiVoiceName =
  | 'Kore'
  | 'Zephyr'
  | 'Aoede'
  | 'Leda'
  | 'Puck'
  | 'Charon'
  | 'Fenrir'
  | 'Orus'

export type VoiceGender = 'female' | 'male'

export type VoiceProfile = {
  voiceId: string
  provider: 'unassigned' | 'gemini-tts' | 'web-speech' | 'custom'
  gender: VoiceGender
  geminiVoice: GeminiVoiceName
  speechStyle: string
  label: string
  timbre: string
  defaultEmotion: EmotionTag
  rate: number
  pitch: number
  subtitleStyle: 'default' | 'clinical' | 'synthetic' | 'whisper' | 'radio'
}

export type SubtitleSegment = {
  id: string
  speakerId: CharacterId | 'player'
  text: string
  emotion: EmotionTag
  startMs?: number
  endMs?: number
}

export type AudioPlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

export type AudioPlaybackStatus = {
  state: AudioPlaybackState
  messageId: string | null
  progress: number
  muted: boolean
  error?: string
}

export type SpeechInputStatus = 'idle' | 'listening' | 'processing' | 'unavailable' | 'error'

export interface AudioAdapter {
  readonly enabled: boolean
  readonly providerName: string
  speak(text: string, profile: VoiceProfile, emotion?: EmotionTag, messageId?: string): Promise<void>
  pause(): void
  resume(): void
  stop(): void
  setMuted(muted: boolean): void
  getStatus(): AudioPlaybackStatus
}

export interface SpeechInputAdapter {
  readonly enabled: boolean
  startListening(onTranscript: (text: string, isFinal: boolean) => void): Promise<void>
  stopListening(): Promise<void>
  getStatus(): SpeechInputStatus
}

export const VOICE_PROFILES: Record<CharacterId, VoiceProfile> = {
  elena: {
    voiceId: 'casezero-elena',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Kore',
    speechStyle: 'Poised, restrained adult woman, surgical precision, calm authority with cold edge',
    label: 'Measured Alto',
    timbre: 'Cool, clipped, aristocratic surgical precision',
    defaultEmotion: 'cold',
    rate: 0.96,
    pitch: -0.02,
    subtitleStyle: 'clinical',
  },
  jax: {
    voiceId: 'casezero-jax',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Puck',
    speechStyle: 'Streetwise young man talking quickly, wry sarcasm, nervous energy under pressure',
    label: 'Fast Street Tenor',
    timbre: 'Wry, rapid cadence, nervous edge under pressure',
    defaultEmotion: 'nervous',
    rate: 1.04,
    pitch: 0.02,
    subtitleStyle: 'default',
  },
  unit7: {
    voiceId: 'casezero-unit7',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Orus',
    speechStyle: 'Polite, gentle, articulate adult male butler tone, warm clarity and composed poise',
    label: 'Articulate Butler Tenor',
    timbre: 'Courteous, composed domestic attendant cadence',
    defaultEmotion: 'analytical',
    rate: 0.96,
    pitch: -0.01,
    subtitleStyle: 'synthetic',
  },
  vesper: {
    voiceId: 'casezero-vesper',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Aoede',
    speechStyle: 'Warm, velvety female lounge singer alto, sultry unhurried phrasing with quiet sorrow',
    label: 'Smoky Contralto',
    timbre: 'Warm, velvet lounge phrasing masking grief',
    defaultEmotion: 'grieving',
    rate: 0.93,
    pitch: -0.03,
    subtitleStyle: 'default',
  },
  rourke: {
    voiceId: 'casezero-rourke',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Fenrir',
    speechStyle: 'Weary, gravelly older male homicide inspector, grounded, gruff, and candid',
    label: 'Gravelly Baritone',
    timbre: 'Tired veteran Precinct 9 detective cadence',
    defaultEmotion: 'weary',
    rate: 0.94,
    pitch: -0.04,
    subtitleStyle: 'radio',
  },
  moss: {
    voiceId: 'casezero-moss',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Charon',
    speechStyle: 'Low, unhurried adult male night bartender, quiet, observant, relaxed rasp',
    label: 'Low Quiet Baritone',
    timbre: 'Unrushed bartender warmth over distant bass',
    defaultEmotion: 'neutral',
    rate: 0.94,
    pitch: -0.03,
    subtitleStyle: 'default',
  },
  claire: {
    voiceId: 'casezero-claire',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Leda',
    speechStyle: 'Gentle, attentive young female night nurse, warm yet cautious and truthful',
    label: 'Steady Mezzo',
    timbre: 'Quiet, careful night-shift nurse tone',
    defaultEmotion: 'guarded',
    rate: 0.98,
    pitch: 0.0,
    subtitleStyle: 'clinical',
  },
  tomas: {
    voiceId: 'casezero-tomas',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Orus',
    speechStyle: 'Earnest blue-collar adult man, honest, grounded, slightly tense when questioned',
    label: 'Earnest Tenor',
    timbre: 'Working-class sincerity, slightly tense when accused',
    defaultEmotion: 'defensive',
    rate: 1.0,
    pitch: 0.0,
    subtitleStyle: 'default',
  },
  priya: {
    voiceId: 'casezero-priya',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Zephyr',
    speechStyle: 'Crisp, intelligent young woman engineer, direct, brisk, and matter-of-fact',
    label: 'Crisp Mezzo',
    timbre: 'Direct, fast-thinking network engineer cadence',
    defaultEmotion: 'sharp',
    rate: 1.03,
    pitch: 0.01,
    subtitleStyle: 'clinical',
  },
  marcus: {
    voiceId: 'casezero-marcus',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Charon',
    speechStyle: 'Smooth, deep corporate executive baritone, polished diplomacy with subtle defensiveness',
    label: 'Polished Baritone',
    timbre: 'Boardroom smoothness with subtle defensive pauses',
    defaultEmotion: 'guarded',
    rate: 0.96,
    pitch: -0.03,
    subtitleStyle: 'default',
  },
  wren: {
    voiceId: 'casezero-wren',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Aoede',
    speechStyle: 'Low, hushed, smoky female informant speaking calmly and cryptically over an encrypted line',
    label: 'Velvet Hushed Alto',
    timbre: 'Low, close-mic encrypted broker line',
    defaultEmotion: 'cryptic',
    rate: 0.98,
    pitch: -0.02,
    subtitleStyle: 'whisper',
  },
  chen: {
    voiceId: 'casezero-chen',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Kore',
    speechStyle: 'Clear, calm female medical examiner, articulate, objective, and observant',
    label: 'Calm Soprano-Alto',
    timbre: 'Clinical, exact forensic examiner delivery',
    defaultEmotion: 'analytical',
    rate: 0.99,
    pitch: 0.0,
    subtitleStyle: 'clinical',
  },
}
