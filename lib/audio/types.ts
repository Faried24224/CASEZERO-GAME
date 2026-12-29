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
  | 'calm'
  | 'smug'
  | 'urgent'

export type GeminiVoiceName =
  | 'Zephyr'
  | 'Puck'
  | 'Charon'
  | 'Kore'
  | 'Fenrir'
  | 'Leda'
  | 'Orus'
  | 'Aoede'
  | 'Callirrhoe'
  | 'Autonoe'
  | 'Enceladus'
  | 'Iapetus'
  | 'Umbriel'
  | 'Algieba'
  | 'Despina'
  | 'Erinome'
  | 'Algenib'
  | 'Rasalgethi'
  | 'Laomedeia'
  | 'Achernar'
  | 'Alnilam'
  | 'Schedar'
  | 'Gacrux'
  | 'Pulcherrima'
  | 'Achird'
  | 'Zubenelgenubi'
  | 'Vindemiatrix'
  | 'Sadachbia'
  | 'Sadaltager'
  | 'Sulafat'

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

export type SpeechInputCallbacks = {
  onError?: (message: string) => void
  onEnd?: () => void
}

export interface SpeechInputAdapter {
  readonly enabled: boolean
  startListening(
    onTranscript: (text: string, isFinal: boolean) => void,
    callbacks?: SpeechInputCallbacks,
  ): Promise<void>
  stopListening(): Promise<void>
  getStatus(): SpeechInputStatus
}

export const VOICE_PROFILES: Record<CharacterId, VoiceProfile> = {
  elena: {
    voiceId: 'casezero-elena',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Gacrux',
    speechStyle:
      'Natural, poised adult woman speaking with calm confidence, measured breath, and understated corporate authority; grounded human voice acting.',
    label: 'Measured Alto',
    timbre: 'Cool, poised, understated authority',
    defaultEmotion: 'cold',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'clinical',
  },
  jax: {
    voiceId: 'casezero-jax',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Puck',
    speechStyle:
      'Natural streetwise young man speaking candidly with quick conversational energy, wry humor, and subtle nervous tension; authentic human voice.',
    label: 'Fast Street Tenor',
    timbre: 'Wry, rapid streetwise cadence',
    defaultEmotion: 'nervous',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'default',
  },
  unit7: {
    voiceId: 'casezero-unit7',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Achird',
    speechStyle:
      'Warm, gentle, courteous adult male butler speaking clearly with natural human warmth, polite poise, and soft conversational phrasing.',
    label: 'Articulate Butler Tenor',
    timbre: 'Warm, courteous domestic attendant voice',
    defaultEmotion: 'analytical',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'synthetic',
  },
  vesper: {
    voiceId: 'casezero-vesper',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Sulafat',
    speechStyle:
      'Warm, soulful adult woman lounge singer with expressive natural phrasing, unhurried breath, and quiet emotional depth; authentic human voice.',
    label: 'Warm Contralto',
    timbre: 'Warm, unhurried lounge phrasing masking grief',
    defaultEmotion: 'grieving',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'default',
  },
  rourke: {
    voiceId: 'casezero-rourke',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Algenib',
    speechStyle:
      'Seasoned, world-weary older male detective speaking naturally with low, grounded candor, dry warmth, and steady breath; authentic human voice.',
    label: 'Seasoned Baritone',
    timbre: 'Grounded veteran Precinct 9 detective voice',
    defaultEmotion: 'weary',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'radio',
  },
  moss: {
    voiceId: 'casezero-moss',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Umbriel',
    speechStyle:
      'Relaxed, observant adult male bartender speaking calmly with easy-going warmth, unhurried pacing, and natural bar-room candor.',
    label: 'Low Quiet Baritone',
    timbre: 'Unrushed bartender warmth and candor',
    defaultEmotion: 'neutral',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'default',
  },
  claire: {
    voiceId: 'casezero-claire',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Vindemiatrix',
    speechStyle:
      'Gentle, compassionate adult female night-shift nurse speaking softly, thoughtfully, and truthfully with natural human breath.',
    label: 'Gentle Mezzo',
    timbre: 'Soft, careful night-shift nurse sincerity',
    defaultEmotion: 'guarded',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'clinical',
  },
  tomas: {
    voiceId: 'casezero-tomas',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Schedar',
    speechStyle:
      'Earnest, plain-spoken adult man speaking honestly and naturally with grounded blue-collar warmth and slight caution.',
    label: 'Earnest Tenor',
    timbre: 'Plain-spoken working-class sincerity',
    defaultEmotion: 'defensive',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'default',
  },
  priya: {
    voiceId: 'casezero-priya',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Zephyr',
    speechStyle:
      'Bright, articulate young woman engineer speaking crisply, directly, and conversationally with sharp focus and natural realism.',
    label: 'Crisp Mezzo',
    timbre: 'Direct, intelligent network engineer cadence',
    defaultEmotion: 'sharp',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'clinical',
  },
  marcus: {
    voiceId: 'casezero-marcus',
    provider: 'gemini-tts',
    gender: 'male',
    geminiVoice: 'Charon',
    speechStyle:
      'Deep, composed adult corporate executive speaking smoothly and deliberately with boardroom poise and subtle tension.',
    label: 'Polished Baritone',
    timbre: 'Smooth executive composure under scrutiny',
    defaultEmotion: 'guarded',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'default',
  },
  wren: {
    voiceId: 'casezero-wren',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Achernar',
    speechStyle:
      'Soft-spoken, calm adult woman informant speaking quietly and clearly at close-mic intimacy with natural human poise.',
    label: 'Soft Close-Mic Alto',
    timbre: 'Quiet, close-mic encrypted broker voice',
    defaultEmotion: 'cryptic',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'whisper',
  },
  chen: {
    voiceId: 'casezero-chen',
    provider: 'gemini-tts',
    gender: 'female',
    geminiVoice: 'Erinome',
    speechStyle:
      'Clear, articulate adult female medical examiner speaking calmly, objectively, and warmly in a natural clinical conversation.',
    label: 'Clear Clinical Alto',
    timbre: 'Clear, calm, objective forensic examiner',
    defaultEmotion: 'analytical',
    rate: 1.0,
    pitch: 0,
    subtitleStyle: 'clinical',
  },
}
