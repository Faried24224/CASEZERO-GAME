'use client'

/**
 * $0 Web Audio cyber-noir synthwave music engine.
 * Synthesizes 8 full multi-layered synthwave tracks with real chord progressions,
 * rhythmic octave/driving basslines, arpeggios, expressive lead melodies,
 * gated-reverb 80s drums, and warm analog chorus pads + echo.
 */

type ChordDef = {
  bass: number
  pad: number[]
  arp: number[]
  /** Scale notes (relative frequencies) usable by the track's melody hook */
  melodyPool: number[]
}

type DrumStyle = 'outrun' | 'noir-pulse' | 'dreamwave' | 'cinema'

type NeonMovement = {
  id: string
  title: string
  subtitle: string
  bpm: number
  stepsPerChord: number
  filterFreq: number
  filterLfoHz: number
  filterLfoDepth: number
  delaySec: number
  delayFeedback: number
  padWaveA: OscillatorType
  padWaveB: OscillatorType
  leadWave: OscillatorType
  drumStyle: DrumStyle
  /** 16-step bass multipliers relative to chord.bass (0 = rest, 1 = root, 1.5 = fifth, 2 = octave) */
  bassPattern: number[]
  /** 32-step melody phrase: -1 = rest, 0..N = index into chord.melodyPool */
  melodyPattern: number[]
  /** 16-step arp triggers: -1 = rest, 0..N = index into chord.arp */
  arpPattern: number[]
  chords: ChordDef[]
}

const MOVEMENTS: NeonMovement[] = [
  {
    id: 'meridian-afterglow',
    title: 'Meridian Afterglow',
    subtitle: '92 BPM · Dm · Warm Analog Synthwave',
    bpm: 92,
    stepsPerChord: 16,
    filterFreq: 1100,
    filterLfoHz: 0.12,
    filterLfoDepth: 280,
    delaySec: 0.326, // dotted-8th echo feel at 92 BPM
    delayFeedback: 0.42,
    padWaveA: 'triangle',
    padWaveB: 'sawtooth',
    leadWave: 'sawtooth',
    drumStyle: 'noir-pulse',
    bassPattern: [1, 0, 1, 2, 1, 0, 2, 0, 1, 0, 1, 2, 1, 1.5, 2, 0],
    melodyPattern: [
      2, -1, 3, -1, 4, -1, -1, 3, 2, -1, 1, -1, 0, -1, -1, -1,
      2, -1, 4, -1, 5, -1, -1, 4, 3, -1, 2, -1, 1, -1, -1, -1,
    ],
    arpPattern: [0, 1, 2, 3, 2, 1, 0, 2, 0, 1, 3, 4, 3, 2, 1, 2],
    chords: [
      {
        bass: 73.42, // D2
        pad: [146.83, 220.0, 261.63, 329.63], // Dm9
        arp: [293.66, 349.23, 440.0, 523.25, 659.25],
        melodyPool: [440.0, 523.25, 587.33, 659.25, 698.46, 880.0],
      },
      {
        bass: 58.27, // Bb1
        pad: [116.54, 174.61, 220.0, 293.66], // Bbmaj7
        arp: [233.08, 349.23, 440.0, 587.33, 698.46],
        melodyPool: [440.0, 466.16, 587.33, 659.25, 698.46, 783.99],
      },
      {
        bass: 98.0, // G2
        pad: [196.0, 233.08, 293.66, 349.23], // Gm7
        arp: [293.66, 349.23, 466.16, 587.33, 698.46],
        melodyPool: [392.0, 466.16, 587.33, 659.25, 698.46, 783.99],
      },
      {
        bass: 55.0, // A1
        pad: [110.0, 164.81, 196.0, 261.63], // A7sus4
        arp: [220.0, 329.63, 392.0, 523.25, 659.25],
        melodyPool: [440.0, 493.88, 523.25, 659.25, 783.99, 880.0],
      },
    ],
  },
  {
    id: 'helix-midnight-pulse',
    title: 'Helix Midnight Pulse',
    subtitle: '108 BPM · Fm · Driving Outrun Bassline',
    bpm: 108,
    stepsPerChord: 16,
    filterFreq: 1380,
    filterLfoHz: 0.18,
    filterLfoDepth: 340,
    delaySec: 0.278,
    delayFeedback: 0.44,
    padWaveA: 'sawtooth',
    padWaveB: 'triangle',
    leadWave: 'sawtooth',
    drumStyle: 'outrun',
    bassPattern: [1, 1, 2, 1, 1, 2, 1, 2, 1, 1, 2, 1, 1.5, 2, 1, 2],
    melodyPattern: [
      4, -1, 3, 2, -1, 2, 3, -1, 4, -1, 5, -1, 3, -1, -1, -1,
      4, -1, 3, 2, -1, 1, 2, -1, 3, -1, 2, -1, 0, -1, -1, -1,
    ],
    arpPattern: [0, 2, 3, 4, 3, 2, 1, 3, 0, 2, 4, 3, 2, 4, 3, 1],
    chords: [
      {
        bass: 87.31, // F2
        pad: [174.61, 207.65, 261.63, 311.13], // Fm7
        arp: [349.23, 415.3, 523.25, 622.25, 783.99],
        melodyPool: [415.3, 523.25, 622.25, 698.46, 783.99, 932.33],
      },
      {
        bass: 69.3, // Db2
        pad: [138.59, 207.65, 261.63, 349.23], // Dbmaj7
        arp: [277.18, 415.3, 523.25, 698.46, 830.61],
        melodyPool: [415.3, 523.25, 554.37, 698.46, 783.99, 830.61],
      },
      {
        bass: 77.78, // Eb2
        pad: [155.56, 233.08, 293.66, 392.0], // Eb6/9
        arp: [311.13, 392.0, 466.16, 587.33, 783.99],
        melodyPool: [466.16, 523.25, 622.25, 698.46, 783.99, 932.33],
      },
      {
        bass: 65.41, // C2
        pad: [130.81, 196.0, 233.08, 311.13], // Cm7
        arp: [261.63, 392.0, 466.16, 622.25, 783.99],
        melodyPool: [392.0, 466.16, 523.25, 622.25, 698.46, 783.99],
      },
    ],
  },
  {
    id: 'velvet-conduit-drift',
    title: 'Velvet Conduit Drift',
    subtitle: '84 BPM · Cm · Wide Cyber-Noir Brass',
    bpm: 84,
    stepsPerChord: 16,
    filterFreq: 1250,
    filterLfoHz: 0.08,
    filterLfoDepth: 360,
    delaySec: 0.535,
    delayFeedback: 0.48,
    padWaveA: 'sawtooth',
    padWaveB: 'sawtooth',
    leadWave: 'triangle',
    drumStyle: 'cinema',
    bassPattern: [1, 0, 0, 1, 2, 0, 1, 0, 1, 0, 0, 1.5, 2, 0, 1, 0],
    melodyPattern: [
      0, -1, -1, 2, 3, -1, 4, -1, -1, -1, 3, -1, 2, -1, -1, -1,
      1, -1, -1, 2, 4, -1, 5, -1, -1, 4, 3, -1, 2, -1, -1, -1,
    ],
    arpPattern: [0, -1, 1, -1, 2, 3, 4, -1, 2, -1, 3, -1, 4, 2, 1, -1],
    chords: [
      {
        bass: 65.41, // C2
        pad: [130.81, 155.56, 196.0, 293.66], // Cm9
        arp: [261.63, 311.13, 392.0, 466.16, 587.33],
        melodyPool: [392.0, 466.16, 523.25, 587.33, 622.25, 783.99],
      },
      {
        bass: 51.91, // Ab1
        pad: [103.83, 155.56, 196.0, 261.63], // Abmaj7
        arp: [207.65, 311.13, 392.0, 523.25, 622.25],
        melodyPool: [392.0, 466.16, 523.25, 622.25, 698.46, 783.99],
      },
      {
        bass: 87.31, // F2
        pad: [174.61, 207.65, 261.63, 349.23], // Fm
        arp: [261.63, 349.23, 415.3, 523.25, 698.46],
        melodyPool: [349.23, 415.3, 523.25, 587.33, 622.25, 783.99],
      },
      {
        bass: 49.0, // G1
        pad: [98.0, 146.83, 196.0, 246.94], // Gsus/add9
        arp: [196.0, 293.66, 392.0, 493.88, 587.33],
        melodyPool: [392.0, 493.88, 523.25, 587.33, 698.46, 783.99],
      },
    ],
  },
  {
    id: 'halcyon-neon-nocturne',
    title: 'Halcyon Neon Nocturne',
    subtitle: '116 BPM · Am · Arcade Synthwave Drive',
    bpm: 116,
    stepsPerChord: 16,
    filterFreq: 1520,
    filterLfoHz: 0.22,
    filterLfoDepth: 320,
    delaySec: 0.259,
    delayFeedback: 0.4,
    padWaveA: 'triangle',
    padWaveB: 'sawtooth',
    leadWave: 'square',
    drumStyle: 'outrun',
    bassPattern: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1.5, 2, 1, 2],
    melodyPattern: [
      3, -1, 4, -1, 5, -1, 4, -1, 3, -1, 2, -1, 1, -1, 2, -1,
      3, -1, 5, -1, 4, -1, 2, -1, 3, -1, 1, -1, 0, -1, -1, -1,
    ],
    arpPattern: [0, 1, 2, 4, 2, 1, 3, 4, 0, 1, 2, 4, 3, 2, 1, 3],
    chords: [
      {
        bass: 55.0, // A1
        pad: [110.0, 164.81, 196.0, 261.63], // Am7
        arp: [220.0, 261.63, 329.63, 392.0, 523.25],
        melodyPool: [440.0, 493.88, 523.25, 659.25, 783.99, 880.0],
      },
      {
        bass: 87.31, // F2
        pad: [174.61, 220.0, 261.63, 329.63], // Fmaj7
        arp: [261.63, 349.23, 440.0, 523.25, 659.25],
        melodyPool: [440.0, 523.25, 587.33, 659.25, 698.46, 880.0],
      },
      {
        bass: 65.41, // C2
        pad: [130.81, 196.0, 246.94, 329.63], // Cmaj7
        arp: [261.63, 329.63, 392.0, 493.88, 659.25],
        melodyPool: [392.0, 493.88, 523.25, 659.25, 783.99, 880.0],
      },
      {
        bass: 98.0, // G2
        pad: [196.0, 246.94, 293.66, 392.0], // G6
        arp: [246.94, 293.66, 392.0, 493.88, 659.25],
        melodyPool: [392.0, 493.88, 587.33, 659.25, 783.99, 880.0],
      },
    ],
  },
  {
    id: 'rain-on-sector-4',
    title: 'Rain on Sector 4',
    subtitle: '98 BPM · Em · Dreamwave Poly-Synth',
    bpm: 98,
    stepsPerChord: 16,
    filterFreq: 1220,
    filterLfoHz: 0.14,
    filterLfoDepth: 300,
    delaySec: 0.306,
    delayFeedback: 0.46,
    padWaveA: 'triangle',
    padWaveB: 'sawtooth',
    leadWave: 'triangle',
    drumStyle: 'dreamwave',
    bassPattern: [1, 0, 1, 2, 1, 0, 1, 1.5, 1, 0, 1, 2, 1, 0, 2, 0],
    melodyPattern: [
      4, -1, 3, -1, 2, 3, 4, -1, 5, -1, 4, -1, 2, -1, -1, -1,
      3, -1, 2, -1, 1, 2, 3, -1, 4, -1, 2, -1, 1, -1, -1, -1,
    ],
    arpPattern: [0, 2, 3, 4, 2, 3, 4, 1, 0, 2, 4, 3, 2, 1, 3, 2],
    chords: [
      {
        bass: 82.41, // E2
        pad: [164.81, 196.0, 246.94, 293.66], // Em7
        arp: [329.63, 392.0, 493.88, 587.33, 739.99],
        melodyPool: [392.0, 493.88, 587.33, 659.25, 739.99, 783.99],
      },
      {
        bass: 65.41, // C2
        pad: [130.81, 196.0, 246.94, 329.63], // Cmaj7
        arp: [261.63, 329.63, 392.0, 493.88, 659.25],
        melodyPool: [392.0, 493.88, 523.25, 659.25, 739.99, 783.99],
      },
      {
        bass: 98.0, // G2
        pad: [196.0, 246.94, 293.66, 369.99], // Gmaj7
        arp: [293.66, 392.0, 493.88, 587.33, 739.99],
        melodyPool: [392.0, 493.88, 587.33, 659.25, 739.99, 880.0],
      },
      {
        bass: 73.42, // D2
        pad: [146.83, 220.0, 293.66, 369.99], // Dmaj
        arp: [293.66, 369.99, 440.0, 587.33, 739.99],
        melodyPool: [440.0, 493.88, 587.33, 659.25, 739.99, 880.0],
      },
    ],
  },
  {
    id: 'chrome-horizon',
    title: 'Chrome Horizon',
    subtitle: '112 BPM · Gm · Nightcall Retro Synth',
    bpm: 112,
    stepsPerChord: 16,
    filterFreq: 1300,
    filterLfoHz: 0.16,
    filterLfoDepth: 340,
    delaySec: 0.268,
    delayFeedback: 0.43,
    padWaveA: 'sawtooth',
    padWaveB: 'sawtooth',
    leadWave: 'sawtooth',
    drumStyle: 'outrun',
    bassPattern: [1, 1, 2, 1, 1, 2, 1, 1.5, 1, 1, 2, 1, 2, 1, 1.5, 2],
    melodyPattern: [
      1, -1, 3, -1, 4, -1, 3, 2, 1, -1, 0, -1, 2, -1, -1, -1,
      1, -1, 4, -1, 5, -1, 4, 3, 2, -1, 3, -1, 1, -1, -1, -1,
    ],
    arpPattern: [0, 1, 3, 2, 4, 3, 1, 2, 0, 2, 3, 4, 2, 3, 1, 0],
    chords: [
      {
        bass: 49.0, // G1
        pad: [98.0, 146.83, 174.61, 233.08], // Gm7
        arp: [196.0, 233.08, 293.66, 392.0, 466.16],
        melodyPool: [392.0, 466.16, 523.25, 587.33, 698.46, 783.99],
      },
      {
        bass: 77.78, // Eb2
        pad: [155.56, 196.0, 233.08, 293.66], // Ebmaj7
        arp: [233.08, 311.13, 392.0, 466.16, 587.33],
        melodyPool: [392.0, 466.16, 523.25, 587.33, 698.46, 783.99],
      },
      {
        bass: 65.41, // C2
        pad: [130.81, 155.56, 196.0, 233.08], // Cm7
        arp: [261.63, 311.13, 392.0, 466.16, 622.25],
        melodyPool: [392.0, 466.16, 523.25, 622.25, 698.46, 783.99],
      },
      {
        bass: 73.42, // D2
        pad: [146.83, 220.0, 261.63, 349.23], // D7sus4
        arp: [220.0, 293.66, 392.0, 440.0, 587.33],
        melodyPool: [440.0, 466.16, 523.25, 587.33, 698.46, 783.99],
      },
    ],
  },
  {
    id: 'echelon-tower-909',
    title: 'Echelon Tower 909',
    subtitle: '88 BPM · F#m · Noir Keys & Analog Lead',
    bpm: 88,
    stepsPerChord: 16,
    filterFreq: 1050,
    filterLfoHz: 0.1,
    filterLfoDepth: 240,
    delaySec: 0.341,
    delayFeedback: 0.45,
    padWaveA: 'triangle',
    padWaveB: 'triangle',
    leadWave: 'triangle',
    drumStyle: 'noir-pulse',
    bassPattern: [1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1.5, 0, 2, 0, 1, 0],
    melodyPattern: [
      3, -1, 2, 1, -1, -1, 2, 3, 4, -1, 3, -1, 2, -1, -1, -1,
      1, -1, 2, 3, -1, 4, -1, 5, 4, -1, 2, -1, 0, -1, -1, -1,
    ],
    arpPattern: [0, 1, 2, 4, -1, 3, 2, 1, 0, 1, 3, 4, -1, 2, 1, 0],
    chords: [
      {
        bass: 92.5, // F#2
        pad: [185.0, 220.0, 277.18, 329.63], // F#m7
        arp: [277.18, 369.99, 440.0, 554.37, 659.25],
        melodyPool: [369.99, 440.0, 493.88, 554.37, 659.25, 739.99],
      },
      {
        bass: 73.42, // D2
        pad: [146.83, 220.0, 277.18, 369.99], // Dmaj7
        arp: [293.66, 369.99, 440.0, 554.37, 739.99],
        melodyPool: [369.99, 440.0, 554.37, 587.33, 659.25, 739.99],
      },
      {
        bass: 55.0, // A1
        pad: [110.0, 164.81, 220.0, 277.18], // Amaj
        arp: [220.0, 277.18, 329.63, 440.0, 659.25],
        melodyPool: [440.0, 493.88, 554.37, 659.25, 739.99, 880.0],
      },
      {
        bass: 82.41, // E2
        pad: [164.81, 246.94, 329.63, 415.3], // E6/add9
        arp: [246.94, 329.63, 415.3, 493.88, 659.25],
        melodyPool: [415.3, 493.88, 554.37, 659.25, 739.99, 830.61],
      },
    ],
  },
  {
    id: 'precinct-9-sunrise',
    title: 'Precinct 9 Sunrise',
    subtitle: '104 BPM · Bm · Melodic Synthwave Finale',
    bpm: 104,
    stepsPerChord: 16,
    filterFreq: 1460,
    filterLfoHz: 0.15,
    filterLfoDepth: 340,
    delaySec: 0.288,
    delayFeedback: 0.42,
    padWaveA: 'triangle',
    padWaveB: 'sawtooth',
    leadWave: 'sawtooth',
    drumStyle: 'dreamwave',
    bassPattern: [1, 1, 2, 1, 1, 2, 1, 2, 1, 1, 2, 1, 1.5, 2, 1, 2],
    melodyPattern: [
      2, -1, 3, 4, -1, 5, -1, 4, 3, -1, 2, -1, 1, -1, 2, -1,
      4, -1, 5, -1, 3, -1, 4, -1, 2, -1, 1, -1, 0, -1, -1, -1,
    ],
    arpPattern: [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 3, 4, 3, 2, 4, 3],
    chords: [
      {
        bass: 61.74, // B1
        pad: [123.47, 185.0, 220.0, 293.66], // Bm7
        arp: [246.94, 293.66, 369.99, 440.0, 587.33],
        melodyPool: [440.0, 493.88, 587.33, 659.25, 739.99, 880.0],
      },
      {
        bass: 98.0, // G2
        pad: [196.0, 246.94, 293.66, 369.99], // Gmaj7
        arp: [293.66, 369.99, 493.88, 587.33, 739.99],
        melodyPool: [440.0, 493.88, 587.33, 659.25, 739.99, 783.99],
      },
      {
        bass: 73.42, // D2
        pad: [146.83, 220.0, 277.18, 369.99], // Dmaj7
        arp: [293.66, 369.99, 440.0, 554.37, 739.99],
        melodyPool: [440.0, 554.37, 587.33, 659.25, 739.99, 880.0],
      },
      {
        bass: 55.0, // A1
        pad: [110.0, 164.81, 220.0, 277.18], // Amaj
        arp: [220.0, 277.18, 329.63, 440.0, 659.25],
        melodyPool: [440.0, 493.88, 554.37, 659.25, 739.99, 880.0],
      },
    ],
  },
]

// Rotate soundtrack automatically every 90 seconds
const MOVEMENT_DURATION_MS = 90_000
const AMBIENT_PREF_KEY = 'casezero:ambient:v1'
const MUSIC_VOL_KEY = 'casezero:music-vol:v1'

function loadSavedMusicVolume(): number {
  if (typeof window === 'undefined') return 0.78
  try {
    const raw = window.localStorage.getItem(MUSIC_VOL_KEY)
    if (raw !== null) {
      const parsed = Number(raw)
      if (Number.isFinite(parsed)) return Math.min(1, Math.max(0, parsed))
    }
  } catch {
    // ignore storage errors
  }
  return 0.78
}

export type AmbientTrackInfo = {
  index: number
  id: string
  title: string
  subtitle: string
}

export type AmbientSnapshot = {
  playing: boolean
  volume: number
  trackIndex: number
  totalTracks: number
  trackTitle: string
  trackSubtitle: string
  tracks: AmbientTrackInfo[]
}

const TRACK_LIST: AmbientTrackInfo[] = MOVEMENTS.map((mv, index) => ({
  index,
  id: mv.id,
  title: mv.title,
  subtitle: mv.subtitle,
}))

type AmbientListener = (playing: boolean) => void
type AmbientStateListener = (state: AmbientSnapshot) => void

class AmbientNeonMusicEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private padBus: GainNode | null = null
  private delayInput: GainNode | null = null
  private drumBus: GainNode | null = null
  private filter: BiquadFilterNode | null = null
  private lfo: OscillatorNode | null = null
  private lfoAmt: GainNode | null = null
  private delayNode: DelayNode | null = null
  private delayFeedback: GainNode | null = null
  private hatNoiseBuffer: AudioBuffer | null = null
  private snareNoiseBuffer: AudioBuffer | null = null

  private stepTimer: number | null = null
  private movementTimer: number | null = null

  private movementIndex = 0
  private chordIndex = 0
  private stepInChord = 0
  private globalStep = 0
  private active = false
  private volume = loadSavedMusicVolume()
  private ducked = false

  private listeners = new Set<AmbientListener>()
  private stateListeners = new Set<AmbientStateListener>()

  get isPlaying(): boolean {
    return this.active
  }

  get currentVolume(): number {
    return this.volume
  }

  private get effectiveMasterGain(): number {
    const base = 0.36 * this.volume
    return Math.max(0.0001, this.ducked ? base * 0.24 : base)
  }

  get snapshot(): AmbientSnapshot {
    const mv = MOVEMENTS[this.movementIndex] ?? MOVEMENTS[0]
    return {
      playing: this.active,
      volume: this.volume,
      trackIndex: this.movementIndex,
      totalTracks: MOVEMENTS.length,
      trackTitle: mv.title,
      trackSubtitle: mv.subtitle,
      tracks: TRACK_LIST,
    }
  }

  subscribe(listener: AmbientListener): () => void {
    this.listeners.add(listener)
    listener(this.active)
    return () => {
      this.listeners.delete(listener)
    }
  }

  subscribeState(listener: AmbientStateListener): () => void {
    this.stateListeners.add(listener)
    listener(this.snapshot)
    return () => {
      this.stateListeners.delete(listener)
    }
  }

  private emit() {
    for (const listener of this.listeners) {
      listener(this.active)
    }
    const snap = this.snapshot
    for (const listener of this.stateListeners) {
      listener(snap)
    }
  }

  private savePreference(enabled: boolean) {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(AMBIENT_PREF_KEY, enabled ? 'on' : 'off')
    } catch {
      // ignore storage errors
    }
  }

  setVolume(vol: number) {
    const clamped = Math.min(1, Math.max(0, vol))
    this.volume = clamped
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUSIC_VOL_KEY, String(clamped))
      } catch {
        // ignore storage errors
      }
    }
    this.rampMasterGain(0.14)
    this.emit()
  }

  setDucked(ducked: boolean) {
    if (this.ducked === ducked) return
    this.ducked = ducked
    this.rampMasterGain(ducked ? 0.22 : 0.65)
  }

  private rampMasterGain(durationSec: number) {
    if (!this.ctx || !this.masterGain || !this.active) return
    try {
      const now = this.ctx.currentTime
      const param = this.masterGain.gain
      param.cancelScheduledValues(now)
      param.setValueAtTime(Math.max(0.0001, param.value), now)
      param.linearRampToValueAtTime(this.effectiveMasterGain, now + durationSec)
    } catch {
      // ignore AudioContext scheduling race
    }
  }

  restoreSaved(): boolean {
    this.volume = loadSavedMusicVolume()
    if (typeof window === 'undefined') return false
    try {
      if (window.localStorage.getItem(AMBIENT_PREF_KEY) !== 'on') return false
      return this.start(false)
    } catch {
      return false
    }
  }

  private clearPatternTimers() {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer)
      this.stepTimer = null
    }
  }

  private clearAllTimers() {
    this.clearPatternTimers()
    if (this.movementTimer !== null) {
      window.clearInterval(this.movementTimer)
      this.movementTimer = null
    }
  }

  start(fromGesture = true): boolean {
    if (this.active) return true
    if (typeof window === 'undefined') return false
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return false

      const ctx = new AudioCtx()
      if (!fromGesture && ctx.state === 'suspended') {
        ctx.close().catch(() => {})
        this.active = false
        this.emit()
        return false
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {})
      }

      const initialMv = MOVEMENTS[this.movementIndex] ?? MOVEMENTS[0]

      // Percussion noise buffers (hi-hat 35ms, gated snare 160ms)
      const hatSamples = Math.max(1, Math.floor(ctx.sampleRate * 0.035))
      const hatBuffer = ctx.createBuffer(1, hatSamples, ctx.sampleRate)
      const hatData = hatBuffer.getChannelData(0)
      for (let i = 0; i < hatSamples; i++) {
        hatData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / hatSamples, 1.8)
      }

      const snareSamples = Math.max(1, Math.floor(ctx.sampleRate * 0.16))
      const snareBuffer = ctx.createBuffer(1, snareSamples, ctx.sampleRate)
      const snareData = snareBuffer.getChannelData(0)
      for (let i = 0; i < snareSamples; i++) {
        const env = i < snareSamples * 0.35 ? 1 : 1 - (i - snareSamples * 0.35) / (snareSamples * 0.65)
        snareData[i] = (Math.random() * 2 - 1) * Math.max(0, env)
      }

      // Gentle bus compressor glues pads, bass, lead, and drums cleanly
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.setValueAtTime(-16, ctx.currentTime)
      comp.knee.setValueAtTime(14, ctx.currentTime)
      comp.ratio.setValueAtTime(3.2, ctx.currentTime)
      comp.attack.setValueAtTime(0.01, ctx.currentTime)
      comp.release.setValueAtTime(0.22, ctx.currentTime)

      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, ctx.currentTime)
      master.gain.exponentialRampToValueAtTime(this.effectiveMasterGain, ctx.currentTime + 1.1)
      comp.connect(master)
      master.connect(ctx.destination)

      // Lush warm lowpass filter for synth pads & bass
      const padFilter = ctx.createBiquadFilter()
      padFilter.type = 'lowpass'
      padFilter.frequency.setValueAtTime(initialMv.filterFreq, ctx.currentTime)
      padFilter.Q.setValueAtTime(1.4, ctx.currentTime)

      const padBus = ctx.createGain()
      padBus.gain.setValueAtTime(0.62, ctx.currentTime)
      padBus.connect(padFilter)
      padFilter.connect(comp)

      // Filter breathing LFO
      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.setValueAtTime(initialMv.filterLfoHz, ctx.currentTime)
      const lfoAmt = ctx.createGain()
      lfoAmt.gain.setValueAtTime(initialMv.filterLfoDepth, ctx.currentTime)
      lfo.connect(lfoAmt)
      lfoAmt.connect(padFilter.frequency)
      lfo.start()

      // Musical feedback delay bus for arps & expressive synth leads
      const delayInput = ctx.createGain()
      delayInput.gain.setValueAtTime(0.88, ctx.currentTime)

      const delayNode = ctx.createDelay(1.2)
      delayNode.delayTime.setValueAtTime(initialMv.delaySec, ctx.currentTime)

      const delayFilter = ctx.createBiquadFilter()
      delayFilter.type = 'lowpass'
      delayFilter.frequency.setValueAtTime(2400, ctx.currentTime)

      const feedback = ctx.createGain()
      feedback.gain.setValueAtTime(initialMv.delayFeedback, ctx.currentTime)

      const wetGain = ctx.createGain()
      wetGain.gain.setValueAtTime(0.42, ctx.currentTime)

      delayInput.connect(comp)
      delayInput.connect(delayNode)
      delayNode.connect(delayFilter)
      delayFilter.connect(feedback)
      feedback.connect(delayNode)
      delayFilter.connect(wetGain)
      wetGain.connect(comp)

      // Drum bus
      const drumBus = ctx.createGain()
      drumBus.gain.setValueAtTime(0.68, ctx.currentTime)
      drumBus.connect(comp)

      this.ctx = ctx
      this.masterGain = master
      this.padBus = padBus
      this.delayInput = delayInput
      this.drumBus = drumBus
      this.filter = padFilter
      this.lfo = lfo
      this.lfoAmt = lfoAmt
      this.delayNode = delayNode
      this.delayFeedback = feedback
      this.hatNoiseBuffer = hatBuffer
      this.snareNoiseBuffer = snareBuffer

      this.chordIndex = 0
      this.stepInChord = 0
      this.globalStep = 0
      this.active = true
      if (fromGesture) this.savePreference(true)
      this.emit()

      this.startCurrentMovementLoop()
      this.scheduleAutoRotation()

      return true
    } catch {
      this.active = false
      this.emit()
      return false
    }
  }

  private scheduleAutoRotation() {
    if (this.movementTimer !== null) {
      window.clearInterval(this.movementTimer)
    }
    this.movementTimer = window.setInterval(() => {
      if (!this.active) return
      this.switchToMovement((this.movementIndex + 1) % MOVEMENTS.length)
    }, MOVEMENT_DURATION_MS)
  }

  nextTrack(): boolean {
    if (!this.active) {
      this.movementIndex = (this.movementIndex + 1) % MOVEMENTS.length
      return this.start(true)
    }
    this.switchToMovement((this.movementIndex + 1) % MOVEMENTS.length)
    this.scheduleAutoRotation()
    return true
  }

  prevTrack(): boolean {
    const prevIdx = (this.movementIndex - 1 + MOVEMENTS.length) % MOVEMENTS.length
    if (!this.active) {
      this.movementIndex = prevIdx
      return this.start(true)
    }
    this.switchToMovement(prevIdx)
    this.scheduleAutoRotation()
    return true
  }

  selectTrack(index: number): boolean {
    const target = ((index % MOVEMENTS.length) + MOVEMENTS.length) % MOVEMENTS.length
    if (!this.active) {
      this.movementIndex = target
      return this.start(true)
    }
    if (target === this.movementIndex) return true
    this.switchToMovement(target)
    this.scheduleAutoRotation()
    return true
  }

  private switchToMovement(nextIdx: number) {
    const ctx = this.ctx
    if (!ctx || !this.active) return

    this.movementIndex = nextIdx
    this.chordIndex = 0
    this.stepInChord = 0
    this.globalStep = 0

    const mv = MOVEMENTS[this.movementIndex]
    const now = ctx.currentTime

    if (this.filter) {
      this.filter.frequency.cancelScheduledValues(now)
      this.filter.frequency.setValueAtTime(Math.max(320, this.filter.frequency.value), now)
      this.filter.frequency.linearRampToValueAtTime(mv.filterFreq * 1.25, now + 0.6)
      this.filter.frequency.linearRampToValueAtTime(mv.filterFreq, now + 1.8)
    }
    if (this.lfo) {
      this.lfo.frequency.setTargetAtTime(mv.filterLfoHz, now, 0.5)
    }
    if (this.lfoAmt) {
      this.lfoAmt.gain.setTargetAtTime(mv.filterLfoDepth, now, 0.5)
    }
    if (this.delayNode) {
      this.delayNode.delayTime.setTargetAtTime(mv.delaySec, now, 0.4)
    }
    if (this.delayFeedback) {
      this.delayFeedback.gain.setTargetAtTime(mv.delayFeedback, now, 0.4)
    }

    this.startCurrentMovementLoop()
    this.emit()
  }

  private getStepMs(mv: NeonMovement): number {
    // 16th/8th musical pulse grid: 4 steps per beat -> 60_000 / (bpm * 4)
    return Math.round(60_000 / (mv.bpm * 4))
  }

  private startCurrentMovementLoop() {
    this.clearPatternTimers()
    const mv = MOVEMENTS[this.movementIndex]
    const stepMs = this.getStepMs(mv)

    this.tickMusicalStep()
    this.stepTimer = window.setInterval(() => {
      if (!this.active) return
      this.tickMusicalStep()
    }, stepMs)
  }

  private tickMusicalStep() {
    const ctx = this.ctx
    if (!ctx || !this.active) return

    const mv = MOVEMENTS[this.movementIndex]
    const chord = mv.chords[this.chordIndex]
    const stepMs = this.getStepMs(mv)
    const stepSec = stepMs / 1000
    const chordDurSec = mv.stepsPerChord * stepSec

    if (this.stepInChord === 0) {
      this.triggerPadChord(mv, chord, chordDurSec)
    }

    const s16 = this.stepInChord % 16
    const s32 = this.globalStep % 32

    // 1. Bassline Groove
    const bassMult = mv.bassPattern[s16] ?? 0
    if (bassMult > 0) {
      this.triggerBassNote(chord.bass * bassMult, stepSec * 0.9, mv.drumStyle)
    }

    // 2. Retro Drums
    this.triggerDrums(s16, mv.drumStyle)

    // 3. Arpeggiator
    const arpIdx = mv.arpPattern[s16] ?? -1
    if (arpIdx >= 0) {
      const freq = chord.arp[arpIdx % chord.arp.length]
      this.triggerArpNote(freq, stepSec * 1.4)
    }

    // 4. Expressive Synth Lead Melody
    const melIdx = mv.melodyPattern[s32] ?? -1
    if (melIdx >= 0) {
      // Count how many trailing -1 rests follow so note breathes naturally
      let holdSteps = 1
      while (holdSteps < 4 && mv.melodyPattern[(s32 + holdSteps) % 32] === -1) {
        holdSteps += 1
      }
      const melFreq = chord.melodyPool[melIdx % chord.melodyPool.length]
      this.triggerLeadNote(melFreq, Math.min(1.6, holdSteps * stepSec * 0.92), mv.leadWave)
    }

    this.stepInChord += 1
    this.globalStep += 1
    if (this.stepInChord >= mv.stepsPerChord) {
      this.stepInChord = 0
      this.chordIndex = (this.chordIndex + 1) % mv.chords.length
    }
  }

  private triggerPadChord(mv: NeonMovement, chord: ChordDef, durSec: number) {
    const ctx = this.ctx
    const padBus = this.padBus
    if (!ctx || !padBus) return
    const now = ctx.currentTime

    for (const freq of chord.pad) {
      for (const detune of [-9, 9]) {
        const osc = ctx.createOscillator()
        osc.type = detune < 0 ? mv.padWaveA : mv.padWaveB
        osc.frequency.setValueAtTime(freq, now)
        osc.detune.setValueAtTime(detune, now)

        const gain = ctx.createGain()
        const peak = osc.type === 'sawtooth' ? 0.032 : 0.058
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.85, durSec * 0.25))
        gain.gain.setValueAtTime(peak * 0.85, now + Math.max(0.4, durSec * 0.72))
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec + 0.6)

        osc.connect(gain)
        gain.connect(padBus)
        osc.start(now)
        osc.stop(now + durSec + 0.68)
      }
    }
  }

  private triggerBassNote(freq: number, durSec: number, drumStyle: DrumStyle) {
    const ctx = this.ctx
    const bus = this.padBus ?? this.masterGain
    if (!ctx || !bus) return
    const now = ctx.currentTime

    const sub = ctx.createOscillator()
    sub.type = 'triangle'
    sub.frequency.setValueAtTime(freq, now)

    const saw = ctx.createOscillator()
    saw.type = 'sawtooth'
    saw.frequency.setValueAtTime(freq, now)

    const bassFilter = ctx.createBiquadFilter()
    bassFilter.type = 'lowpass'
    bassFilter.Q.setValueAtTime(2.6, now)
    const startCut = drumStyle === 'outrun' ? 680 : 480
    bassFilter.frequency.setValueAtTime(startCut, now)
    bassFilter.frequency.exponentialRampToValueAtTime(140, now + Math.max(0.08, durSec))

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.18, now + 0.012)
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.1, durSec + 0.05))

    const subGain = ctx.createGain()
    subGain.gain.setValueAtTime(0.65, now)
    const sawGain = ctx.createGain()
    sawGain.gain.setValueAtTime(0.35, now)

    sub.connect(subGain)
    saw.connect(sawGain)
    subGain.connect(bassFilter)
    sawGain.connect(bassFilter)
    bassFilter.connect(env)
    env.connect(bus)

    sub.start(now)
    saw.start(now)
    sub.stop(now + durSec + 0.08)
    saw.stop(now + durSec + 0.08)
  }

  private triggerArpNote(freq: number, durSec: number) {
    const ctx = this.ctx
    const delayInput = this.delayInput
    if (!ctx || !delayInput) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, now)

    const over = ctx.createOscillator()
    over.type = 'sine'
    over.frequency.setValueAtTime(freq * 2, now)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.055, now + 0.012)
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.18, durSec))

    const overGain = ctx.createGain()
    overGain.gain.setValueAtTime(0.22, now)

    osc.connect(env)
    over.connect(overGain)
    overGain.connect(env)
    env.connect(delayInput)

    osc.start(now)
    over.start(now)
    osc.stop(now + Math.max(0.2, durSec + 0.04))
    over.stop(now + Math.max(0.2, durSec + 0.04))
  }

  private triggerLeadNote(freq: number, durSec: number, wave: OscillatorType) {
    const ctx = this.ctx
    const delayInput = this.delayInput
    if (!ctx || !delayInput) return
    const now = ctx.currentTime

    const oscA = ctx.createOscillator()
    oscA.type = wave
    oscA.frequency.setValueAtTime(freq * 0.992, now)
    oscA.frequency.exponentialRampToValueAtTime(freq, now + 0.035)

    const oscB = ctx.createOscillator()
    oscB.type = 'triangle'
    oscB.frequency.setValueAtTime(freq, now)
    oscB.detune.setValueAtTime(7, now)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2200, now)
    filter.frequency.exponentialRampToValueAtTime(1150, now + durSec)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.068, now + 0.03)
    env.gain.setValueAtTime(0.055, now + Math.max(0.06, durSec * 0.7))
    env.gain.exponentialRampToValueAtTime(0.0001, now + durSec + 0.25)

    oscA.connect(filter)
    oscB.connect(filter)
    filter.connect(env)
    env.connect(delayInput)

    oscA.start(now)
    oscB.start(now)
    oscA.stop(now + durSec + 0.28)
    oscB.stop(now + durSec + 0.28)
  }

  private triggerDrums(s16: number, style: DrumStyle) {
    const ctx = this.ctx
    const drumBus = this.drumBus
    if (!ctx || !drumBus) return
    const now = ctx.currentTime

    // Analog Kick
    const playKick =
      style === 'outrun'
        ? s16 % 4 === 0
        : style === 'dreamwave'
          ? s16 === 0 || s16 === 6 || s16 === 8 || s16 === 10
          : style === 'noir-pulse'
            ? s16 === 0 || s16 === 8 || s16 === 10
            : s16 === 0 || s16 === 8

    if (playKick) {
      const kick = ctx.createOscillator()
      kick.type = 'sine'
      kick.frequency.setValueAtTime(118, now)
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.13)

      const kickEnv = ctx.createGain()
      kickEnv.gain.setValueAtTime(0.0001, now)
      kickEnv.gain.linearRampToValueAtTime(style === 'cinema' ? 0.18 : 0.26, now + 0.006)
      kickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)

      kick.connect(kickEnv)
      kickEnv.connect(drumBus)
      kick.start(now)
      kick.stop(now + 0.26)
    }

    // 80s Gated-Reverb Snare on beats 2 & 4 (steps 4 & 12) or half-time step 8
    const playSnare =
      style === 'cinema' ? s16 === 12 : s16 === 4 || s16 === 12

    if (playSnare && this.snareNoiseBuffer) {
      // Snare body thump
      const body = ctx.createOscillator()
      body.type = 'triangle'
      body.frequency.setValueAtTime(195, now)
      body.frequency.exponentialRampToValueAtTime(105, now + 0.08)
      const bodyEnv = ctx.createGain()
      bodyEnv.gain.setValueAtTime(style === 'cinema' ? 0.06 : 0.11, now)
      bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.11)
      body.connect(bodyEnv)
      bodyEnv.connect(drumBus)
      body.start(now)
      body.stop(now + 0.12)

      // Gated noise snap
      const noise = ctx.createBufferSource()
      noise.buffer = this.snareNoiseBuffer
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(2400, now)
      bp.Q.setValueAtTime(0.8, now)
      const noiseEnv = ctx.createGain()
      noiseEnv.gain.setValueAtTime(style === 'cinema' ? 0.05 : 0.11, now)
      noiseEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
      noise.connect(bp)
      bp.connect(noiseEnv)
      noiseEnv.connect(drumBus)
      noise.start(now)
    }

    // Crisp musical hi-hat pulse
    const playHat =
      style === 'outrun'
        ? s16 % 2 === 0
        : style === 'dreamwave'
          ? s16 % 2 === 1
          : s16 % 4 === 2

    if (playHat && this.hatNoiseBuffer) {
      const hat = ctx.createBufferSource()
      hat.buffer = this.hatNoiseBuffer
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.setValueAtTime(7800, now)
      const hatEnv = ctx.createGain()
      const amp = style === 'outrun' && s16 % 4 === 2 ? 0.036 : 0.02
      hatEnv.gain.setValueAtTime(amp, now)
      hatEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.035)
      hat.connect(hp)
      hp.connect(hatEnv)
      hatEnv.connect(drumBus)
      hat.start(now)
    }
  }

  stop(persist = true) {
    if (persist) this.savePreference(false)
    this.clearAllTimers()

    if (!this.active || !this.ctx || !this.masterGain) {
      this.active = false
      this.emit()
      return
    }

    const ctx = this.ctx
    const master = this.masterGain

    this.ctx = null
    this.masterGain = null
    this.padBus = null
    this.delayInput = null
    this.drumBus = null
    this.filter = null
    this.lfo = null
    this.lfoAmt = null
    this.delayNode = null
    this.delayFeedback = null
    this.hatNoiseBuffer = null
    this.snareNoiseBuffer = null
    this.active = false
    this.emit()

    try {
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now)
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.55)
      window.setTimeout(() => {
        ctx.close().catch(() => {})
      }, 650)
    } catch {
      // ignore
    }
  }

  toggle(): boolean {
    if (this.active) {
      this.stop(true)
      return false
    }
    return this.start(true)
  }
}

export const ambientNoir = new AmbientNeonMusicEngine()
