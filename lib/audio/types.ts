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

export type VoiceProfile = {
  voiceId: string
  provider: 'unassigned' | 'gemini-tts' | 'web-speech' | 'custom'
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
    provider: 'unassigned',
    label: 'Measured Alto',
    timbre: 'Cool, clipped, aristocratic surgical precision',
    defaultEmotion: 'cold',
    rate: 0.96,
    pitch: -0.05,
    subtitleStyle: 'clinical',
  },
  jax: {
    voiceId: 'casezero-jax',
    provider: 'unassigned',
    label: 'Fast Street Tenor',
    timbre: 'Wry, rapid cadence, nervous chuckle under pressure',
    defaultEmotion: 'nervous',
    rate: 1.08,
    pitch: 0.04,
    subtitleStyle: 'default',
  },
  unit7: {
    voiceId: 'casezero-unit7',
    provider: 'unassigned',
    label: 'Synthetic Baritone',
    timbre: 'Even-cadence household android with faint harmonic resonance',
    defaultEmotion: 'analytical',
    rate: 0.94,
    pitch: -0.08,
    subtitleStyle: 'synthetic',
  },
  vesper: {
    voiceId: 'casezero-vesper',
    provider: 'unassigned',
    label: 'Smoky Contralto',
    timbre: 'Warm, velvet lounge phrasing masking grief',
    defaultEmotion: 'grieving',
    rate: 0.92,
    pitch: -0.06,
    subtitleStyle: 'default',
  },
  rourke: {
    voiceId: 'casezero-rourke',
    provider: 'unassigned',
    label: 'Gravelly Baritone',
    timbre: 'Tired veteran Precinct 9 precinct-radio cadence',
    defaultEmotion: 'weary',
    rate: 0.94,
    pitch: -0.1,
    subtitleStyle: 'radio',
  },
  moss: {
    voiceId: 'casezero-moss',
    provider: 'unassigned',
    label: 'Low Raspy Baritone',
    timbre: 'Unrushed bartender rasp over distant bass',
    defaultEmotion: 'neutral',
    rate: 0.93,
    pitch: -0.07,
    subtitleStyle: 'default',
  },
  claire: {
    voiceId: 'casezero-claire',
    provider: 'unassigned',
    label: 'Steady Mezzo',
    timbre: 'Quiet, careful night-shift nurse tone',
    defaultEmotion: 'guarded',
    rate: 0.98,
    pitch: 0.02,
    subtitleStyle: 'clinical',
  },
  tomas: {
    voiceId: 'casezero-tomas',
    provider: 'unassigned',
    label: 'Earnest Tenor',
    timbre: 'Working-class sincerity, slightly tense when accused',
    defaultEmotion: 'defensive',
    rate: 1.02,
    pitch: 0.0,
    subtitleStyle: 'default',
  },
  priya: {
    voiceId: 'casezero-priya',
    provider: 'unassigned',
    label: 'Crisp Mezzo',
    timbre: 'Direct, fast-thinking network engineer cadence',
    defaultEmotion: 'sharp',
    rate: 1.05,
    pitch: 0.03,
    subtitleStyle: 'clinical',
  },
  marcus: {
    voiceId: 'casezero-marcus',
    provider: 'unassigned',
    label: 'Polished Baritone',
    timbre: 'Boardroom smoothness with subtle defensive pauses',
    defaultEmotion: 'guarded',
    rate: 0.95,
    pitch: -0.06,
    subtitleStyle: 'default',
  },
  wren: {
    voiceId: 'casezero-wren',
    provider: 'unassigned',
    label: 'Filtered Whisper',
    timbre: 'Low, close-mic encrypted broker line',
    defaultEmotion: 'cryptic',
    rate: 0.99,
    pitch: -0.03,
    subtitleStyle: 'whisper',
  },
  chen: {
    voiceId: 'casezero-chen',
    provider: 'unassigned',
    label: 'Calm Soprano-Alto',
    timbre: 'Clinical, exact forensic examiner delivery',
    defaultEmotion: 'analytical',
    rate: 1.0,
    pitch: 0.01,
    subtitleStyle: 'clinical',
  },
}
