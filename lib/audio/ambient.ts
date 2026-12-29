'use client'

/**
 * $0 Web Audio soothing cyber-noir ambient music engine.
 * Synthesizes 8 genuinely distinct, calming soundscapes — each with its own
 * instrument palette, harmonic world, tempo, ambient texture, and groove:
 *   1. Precinct 9 Rain        (felt piano + soft night rain · Dm9 suspense)
 *   2. Velvet Interrogation   (midnight Rhodes + brushed jazz · Fm9 noir)
 *   3. Glass Morgue Drift     (cold ambient glass pad + night wind · C#m11)
 *   4. Alleyway Tape Loop     (dusty lofi keys + vinyl · Gm7 night watch)
 *   5. Cipher Box             (dark wooden kalimba + soft shaker · Em9)
 *   6. Evidence Vault Strings (chamber cello + solo flute · Cm9 thriller)
 *   7. Neon Watchtower        (twilight harp + midnight sub pulse · Am add9)
 *   8. Cold Case Chimes       (somber midnight bells + neon fog · F#m11)
 *
 * Includes a procedural warm hall ConvolverNode reverb and gentle bus compression.
 */

type ChordDef = {
  bass: number
  pad: number[]
  arp: number[]
  melodyPool: number[]
}

type InstrumentPalette =
  | 'felt-piano'
  | 'rhodes'
  | 'glass-harbor'
  | 'lofi-tape'
  | 'kalimba'
  | 'chamber-strings'
  | 'harp-drone'
  | 'dawn-bells'

type AtmosphereKind = 'rain' | 'breeze' | 'vinyl' | 'none'

type PercussionStyle = 'none' | 'brushed-jazz' | 'soft-lofi' | 'shaker-only' | 'soft-pulse'

type SoothingMovement = {
  id: string
  title: string
  subtitle: string
  palette: InstrumentPalette
  atmosphere: AtmosphereKind
  atmosphereGain: number
  percussion: PercussionStyle
  bpm: number
  stepsPerChord: number
  padFilterHz: number
  padGain: number
  reverbWet: number
  delaySec: number
  delayFeedback: number
  delayWet: number
  swingRatio: number
  /** 16-step sparse bass triggers (0 = rest, 1 = root, 1.5 = fifth, 2 = octave) */
  bassPattern: number[]
  /** 16-step chord/arp triggers: -1 = rest, 0..N = index into chord.arp */
  arpPattern: number[]
  /** 32-step melody phrase: -1 = rest, 0..N = index into chord.melodyPool */
  melodyPattern: number[]
  /** Optional 16-step soft chord voicings (1 = strum gentle chord) */
  keyHits: number[]
  chords: ChordDef[]
}

const MOVEMENTS: SoothingMovement[] = [
  {
    id: 'precinct-9-rain',
    title: 'Precinct 9 Rain',
    subtitle: '56 BPM · Dm9 · Felt Piano & Night Rain',
    palette: 'felt-piano',
    atmosphere: 'rain',
    atmosphereGain: 0.052,
    percussion: 'none',
    bpm: 56,
    stepsPerChord: 16,
    padFilterHz: 680,
    padGain: 0.24,
    reverbWet: 0.66,
    delaySec: 0.535,
    delayFeedback: 0.34,
    delayWet: 0.24,
    swingRatio: 0,
    bassPattern: [1, 0, 0, 0, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, 0, 0, 0],
    keyHits: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    arpPattern: [0, -1, -1, 2, -1, -1, 3, -1, 1, -1, -1, 4, -1, -1, 2, -1],
    melodyPattern: [
      2, -1, -1, -1, 1, -1, -1, -1, 3, -1, -1, 2, 0, -1, -1, -1,
      4, -1, -1, -1, 3, -1, -1, -1, 1, -1, -1, 2, 0, -1, -1, -1,
    ],
    chords: [
      {
        bass: 73.42, // D2
        pad: [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
        arp: [293.66, 349.23, 440.0, 523.25, 659.25],
        melodyPool: [440.0, 466.16, 523.25, 587.33, 659.25, 698.46],
      },
      {
        bass: 58.27, // Bb1
        pad: [116.54, 174.61, 207.65, 293.66], // Bbmaj7#11 noir tint
        arp: [233.08, 349.23, 440.0, 554.37, 659.25],
        melodyPool: [440.0, 466.16, 523.25, 587.33, 659.25, 698.46],
      },
      {
        bass: 98.0, // G2
        pad: [196.0, 233.08, 293.66, 349.23], // Gm7
        arp: [293.66, 349.23, 440.0, 466.16, 587.33],
        melodyPool: [392.0, 440.0, 466.16, 523.25, 587.33, 659.25],
      },
      {
        bass: 55.0, // A1
        pad: [110.0, 164.81, 196.0, 233.08, 277.18], // A7b9 (classic detective tension)
        arp: [220.0, 277.18, 329.63, 392.0, 466.16],
        melodyPool: [392.0, 440.0, 466.16, 523.25, 554.37, 659.25],
      },
    ],
  },
  {
    id: 'velvet-interrogation',
    title: 'Velvet Interrogation',
    subtitle: '64 BPM · Fm9 · Midnight Rhodes & Brushes',
    palette: 'rhodes',
    atmosphere: 'vinyl',
    atmosphereGain: 0.026,
    percussion: 'brushed-jazz',
    bpm: 64,
    stepsPerChord: 16,
    padFilterHz: 760,
    padGain: 0.18,
    reverbWet: 0.5,
    delaySec: 0.351,
    delayFeedback: 0.3,
    delayWet: 0.2,
    swingRatio: 0.15,
    bassPattern: [1, 0, 0, 0, 0, 0, 1.5, 0, 1, 0, 0, 0, 0, 0, 1.2, 0],
    keyHits: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    arpPattern: [-1, -1, 1, -1, -1, -1, -1, 2, -1, -1, 3, -1, -1, -1, 0, -1],
    melodyPattern: [
      3, -1, -1, 1, -1, -1, 2, -1, -1, 0, -1, -1, 1, -1, -1, -1,
      4, -1, -1, 3, -1, -1, 2, -1, -1, 1, -1, 2, 0, -1, -1, -1,
    ],
    chords: [
      {
        bass: 87.31, // F2
        pad: [174.61, 207.65, 261.63, 311.13, 392.0], // Fm9
        arp: [311.13, 392.0, 415.3, 523.25, 622.25],
        melodyPool: [392.0, 415.3, 466.16, 523.25, 622.25, 698.46],
      },
      {
        bass: 69.3, // Db2
        pad: [138.59, 207.65, 261.63, 311.13, 349.23], // Dbmaj9
        arp: [277.18, 349.23, 415.3, 523.25, 622.25],
        melodyPool: [349.23, 415.3, 466.16, 523.25, 554.37, 622.25],
      },
      {
        bass: 58.27, // Bb1
        pad: [116.54, 174.61, 207.65, 261.63, 277.18], // Bbm9
        arp: [277.18, 349.23, 415.3, 466.16, 523.25],
        melodyPool: [349.23, 415.3, 466.16, 523.25, 554.37, 698.46],
      },
      {
        bass: 65.41, // C2
        pad: [130.81, 196.0, 233.08, 277.18, 329.63], // C7b9 smoky cadence
        arp: [261.63, 329.63, 392.0, 466.16, 554.37],
        melodyPool: [392.0, 415.3, 466.16, 523.25, 554.37, 622.25],
      },
    ],
  },
  {
    id: 'glass-morgue-drift',
    title: 'Glass Morgue Drift',
    subtitle: '50 BPM · C#m11 · Cold Ambient Glass Pad',
    palette: 'glass-harbor',
    atmosphere: 'breeze',
    atmosphereGain: 0.044,
    percussion: 'none',
    bpm: 50,
    stepsPerChord: 16,
    padFilterHz: 860,
    padGain: 0.36,
    reverbWet: 0.82,
    delaySec: 0.72,
    delayFeedback: 0.46,
    delayWet: 0.36,
    swingRatio: 0,
    bassPattern: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    keyHits: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    arpPattern: [-1, -1, -1, -1, 1, -1, -1, -1, -1, -1, 3, -1, -1, -1, -1, -1],
    melodyPattern: [
      -1, -1, 2, -1, -1, -1, -1, -1, 1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, 3, -1, -1, -1, -1, -1, 0, -1, -1, -1, 2, -1, -1, -1,
    ],
    chords: [
      {
        bass: 69.3, // C#2
        pad: [138.59, 164.81, 207.65, 246.94, 311.13], // C#m9
        arp: [277.18, 329.63, 415.3, 493.88, 622.25],
        melodyPool: [493.88, 554.37, 622.25, 659.25, 739.99, 830.61],
      },
      {
        bass: 55.0, // A1
        pad: [110.0, 164.81, 207.65, 246.94, 329.63], // Amaj9/C# icy shadow
        arp: [261.63, 329.63, 415.3, 493.88, 659.25],
        melodyPool: [493.88, 554.37, 622.25, 659.25, 739.99, 830.61],
      },
      {
        bass: 61.74, // B1
        pad: [123.47, 185.0, 220.0, 277.18, 329.63], // Bsus4/m11 ambiguity
        arp: [246.94, 329.63, 369.99, 440.0, 554.37],
        melodyPool: [440.0, 493.88, 554.37, 622.25, 659.25, 739.99],
      },
      {
        bass: 51.91, // G#1
        pad: [103.83, 155.56, 185.0, 220.0, 246.94], // G#m(b9) thriller haze
        arp: [207.65, 246.94, 311.13, 369.99, 440.0],
        melodyPool: [415.3, 440.0, 493.88, 554.37, 622.25, 739.99],
      },
    ],
  },
  {
    id: 'alleyway-tape-loop',
    title: 'Alleyway Tape Loop',
    subtitle: '72 BPM · Gm7 · Dusty Lofi Keys & Vinyl',
    palette: 'lofi-tape',
    atmosphere: 'vinyl',
    atmosphereGain: 0.04,
    percussion: 'soft-lofi',
    bpm: 72,
    stepsPerChord: 16,
    padFilterHz: 620,
    padGain: 0.25,
    reverbWet: 0.4,
    delaySec: 0.312,
    delayFeedback: 0.32,
    delayWet: 0.2,
    swingRatio: 0.16,
    bassPattern: [1, 0, 0, 0, 0, 0, 1, 0, 1.5, 0, 0, 0, 0, 1, 0, 0],
    keyHits: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0],
    arpPattern: [-1, 0, -1, 2, -1, -1, 1, -1, -1, 3, -1, 2, -1, -1, 4, -1],
    melodyPattern: [
      1, -1, -1, 0, 2, -1, -1, -1, 3, -1, 2, -1, 0, -1, -1, -1,
      2, -1, -1, 3, 1, -1, -1, 2, 0, -1, -1, 1, -1, -1, -1, -1,
    ],
    chords: [
      {
        bass: 49.0, // G1
        pad: [98.0, 146.83, 174.61, 233.08], // Gm7
        arp: [233.08, 293.66, 349.23, 392.0, 466.16],
        melodyPool: [349.23, 392.0, 440.0, 466.16, 523.25, 587.33],
      },
      {
        bass: 77.78, // Eb2
        pad: [155.56, 196.0, 233.08, 293.66], // Ebmaj7
        arp: [233.08, 293.66, 311.13, 392.0, 466.16],
        melodyPool: [311.13, 349.23, 392.0, 466.16, 523.25, 587.33],
      },
      {
        bass: 65.41, // C2
        pad: [130.81, 155.56, 196.0, 233.08], // Cm7
        arp: [233.08, 261.63, 311.13, 392.0, 466.16],
        melodyPool: [311.13, 349.23, 392.0, 466.16, 523.25, 587.33],
      },
      {
        bass: 73.42, // D2
        pad: [146.83, 174.61, 220.0, 246.94], // Dm(add6)/susnoir
        arp: [220.0, 261.63, 293.66, 349.23, 440.0],
        melodyPool: [349.23, 392.0, 440.0, 466.16, 523.25, 587.33],
      },
    ],
  },
  {
    id: 'cipher-box',
    title: 'Cipher Box',
    subtitle: '62 BPM · Em9 · Dark Kalimba & Soft Pulse',
    palette: 'kalimba',
    atmosphere: 'breeze',
    atmosphereGain: 0.028,
    percussion: 'shaker-only',
    bpm: 62,
    stepsPerChord: 16,
    padFilterHz: 740,
    padGain: 0.22,
    reverbWet: 0.6,
    delaySec: 0.362,
    delayFeedback: 0.38,
    delayWet: 0.28,
    swingRatio: 0.06,
    bassPattern: [1, 0, 0, 0, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, 0, 0, 0],
    keyHits: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    arpPattern: [0, -1, 2, 1, 3, -1, 2, 4, 1, -1, 3, 2, 0, -1, 4, 2],
    melodyPattern: [
      3, -1, -1, 2, -1, 0, -1, -1, 1, -1, -1, 4, -1, 2, -1, -1,
      2, -1, -1, 3, -1, 1, -1, -1, 4, -1, -1, 2, -1, 0, -1, -1,
    ],
    chords: [
      {
        bass: 82.41, // E2
        pad: [164.81, 196.0, 246.94, 293.66, 369.99], // Em9
        arp: [329.63, 369.99, 392.0, 493.88, 587.33],
        melodyPool: [392.0, 440.0, 493.88, 587.33, 659.25, 739.99],
      },
      {
        bass: 65.41, // C2
        pad: [130.81, 164.81, 196.0, 246.94, 293.66], // Cmaj9
        arp: [261.63, 293.66, 329.63, 392.0, 493.88],
        melodyPool: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25],
      },
      {
        bass: 55.0, // A1
        pad: [110.0, 130.81, 164.81, 196.0, 246.94], // Am9
        arp: [220.0, 261.63, 329.63, 392.0, 493.88],
        melodyPool: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25],
      },
      {
        bass: 61.74, // B1
        pad: [123.47, 146.83, 185.0, 220.0, 261.63], // Bm7b9 mystery turn
        arp: [246.94, 261.63, 293.66, 369.99, 440.0],
        melodyPool: [369.99, 392.0, 440.0, 493.88, 523.25, 659.25],
      },
    ],
  },
  {
    id: 'evidence-vault-strings',
    title: 'Evidence Vault Strings',
    subtitle: '48 BPM · Cm9 · Chamber Cello & Solo Flute',
    palette: 'chamber-strings',
    atmosphere: 'none',
    atmosphereGain: 0,
    percussion: 'none',
    bpm: 48,
    stepsPerChord: 16,
    padFilterHz: 720,
    padGain: 0.44,
    reverbWet: 0.76,
    delaySec: 0.625,
    delayFeedback: 0.34,
    delayWet: 0.24,
    swingRatio: 0,
    bassPattern: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    keyHits: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    arpPattern: [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1],
    melodyPattern: [
      2, -1, -1, -1, 1, -1, -1, -1, 3, -1, -1, -1, 0, -1, -1, -1,
      4, -1, -1, -1, 2, -1, -1, -1, 1, -1, -1, -1, 0, -1, -1, -1,
    ],
    chords: [
      {
        bass: 65.41, // C2
        pad: [130.81, 155.56, 196.0, 233.08, 293.66], // Cm9
        arp: [261.63, 311.13, 392.0, 466.16],
        melodyPool: [392.0, 466.16, 523.25, 587.33, 622.25, 698.46],
      },
      {
        bass: 51.91, // Ab1
        pad: [103.83, 155.56, 196.0, 233.08, 261.63], // Abmaj9
        arp: [207.65, 311.13, 392.0, 466.16],
        melodyPool: [392.0, 466.16, 523.25, 587.33, 622.25, 783.99],
      },
      {
        bass: 87.31, // F2
        pad: [174.61, 207.65, 261.63, 311.13], // Fm7
        arp: [261.63, 311.13, 349.23, 415.3],
        melodyPool: [349.23, 415.3, 466.16, 523.25, 622.25, 698.46],
      },
      {
        bass: 49.0, // G1
        pad: [98.0, 146.83, 174.61, 207.65, 246.94], // G7b9 thriller cadence
        arp: [196.0, 246.94, 293.66, 349.23],
        melodyPool: [349.23, 392.0, 415.3, 493.88, 523.25, 622.25],
      },
    ],
  },
  {
    id: 'neon-watchtower',
    title: 'Neon Watchtower',
    subtitle: '68 BPM · Am(add9) · Twilight Harp & Sub Pulse',
    palette: 'harp-drone',
    atmosphere: 'rain',
    atmosphereGain: 0.028,
    percussion: 'soft-pulse',
    bpm: 68,
    stepsPerChord: 16,
    padFilterHz: 780,
    padGain: 0.3,
    reverbWet: 0.72,
    delaySec: 0.441,
    delayFeedback: 0.42,
    delayWet: 0.32,
    swingRatio: 0,
    bassPattern: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    keyHits: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    arpPattern: [0, 1, 2, 3, 4, 2, 3, 1, 0, 2, 4, 3, 2, 1, 0, -1],
    melodyPattern: [
      3, -1, -1, -1, -1, -1, 2, -1, 1, -1, -1, -1, -1, -1, -1, -1,
      4, -1, -1, -1, -1, -1, 3, -1, 2, -1, -1, 0, -1, -1, -1, -1,
    ],
    chords: [
      {
        bass: 55.0, // A1
        pad: [110.0, 164.81, 196.0, 246.94, 261.63], // Am9
        arp: [261.63, 329.63, 392.0, 440.0, 493.88],
        melodyPool: [392.0, 440.0, 493.88, 523.25, 659.25, 783.99],
      },
      {
        bass: 87.31, // F2
        pad: [174.61, 220.0, 261.63, 329.63], // Fmaj7
        arp: [261.63, 329.63, 349.23, 440.0, 523.25],
        melodyPool: [349.23, 440.0, 493.88, 523.25, 659.25, 698.46],
      },
      {
        bass: 73.42, // D2
        pad: [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
        arp: [261.63, 293.66, 349.23, 440.0, 523.25],
        melodyPool: [349.23, 440.0, 493.88, 523.25, 587.33, 659.25],
      },
      {
        bass: 82.41, // E2
        pad: [164.81, 196.0, 246.94, 261.63, 329.63], // Em(b6) neon noir
        arp: [246.94, 261.63, 329.63, 392.0, 493.88],
        melodyPool: [392.0, 440.0, 493.88, 523.25, 622.25, 659.25],
      },
    ],
  },
  {
    id: 'cold-case-chimes',
    title: 'Cold Case Chimes',
    subtitle: '58 BPM · F#m11 · Midnight Bells & Neon Fog',
    palette: 'dawn-bells',
    atmosphere: 'breeze',
    atmosphereGain: 0.026,
    percussion: 'none',
    bpm: 58,
    stepsPerChord: 16,
    padFilterHz: 840,
    padGain: 0.28,
    reverbWet: 0.72,
    delaySec: 0.517,
    delayFeedback: 0.38,
    delayWet: 0.32,
    swingRatio: 0,
    bassPattern: [1, 0, 0, 0, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, 0, 0, 0],
    keyHits: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    arpPattern: [0, -1, 1, -1, 2, -1, 3, -1, 4, -1, 2, -1, 3, -1, 1, -1],
    melodyPattern: [
      3, -1, -1, 2, 1, -1, -1, -1, 4, -1, -1, 2, 0, -1, -1, -1,
      2, -1, -1, 1, 3, -1, -1, -1, 1, -1, -1, 0, -1, -1, -1, -1,
    ],
    chords: [
      {
        bass: 92.5, // F#2
        pad: [185.0, 220.0, 277.18, 329.63, 415.3], // F#m9
        arp: [277.18, 329.63, 369.99, 440.0, 554.37],
        melodyPool: [440.0, 493.88, 554.37, 659.25, 739.99, 830.61],
      },
      {
        bass: 73.42, // D2
        pad: [146.83, 220.0, 277.18, 329.63, 369.99], // Dmaj9 somber
        arp: [277.18, 329.63, 369.99, 440.0, 554.37],
        melodyPool: [440.0, 493.88, 554.37, 587.33, 659.25, 739.99],
      },
      {
        bass: 61.74, // B1
        pad: [123.47, 146.83, 185.0, 220.0, 277.18], // Bm9
        arp: [246.94, 293.66, 369.99, 440.0, 554.37],
        melodyPool: [440.0, 493.88, 554.37, 587.33, 659.25, 739.99],
      },
      {
        bass: 69.3, // C#2
        pad: [138.59, 164.81, 207.65, 246.94, 293.66], // C#m7b9 noir fade
        arp: [207.65, 246.94, 277.18, 329.63, 415.3],
        melodyPool: [415.3, 440.0, 493.88, 554.37, 622.25, 659.25],
      },
    ],
  },
]

// Rotate soundtrack automatically every 2 minutes so calm tracks breathe fully
const MOVEMENT_DURATION_MS = 120_000
const AMBIENT_PREF_KEY = 'casezero:ambient:v1'
const MUSIC_VOL_KEY = 'casezero:music-vol:v1'

function loadSavedMusicVolume(): number {
  if (typeof window === 'undefined') return 0.72
  try {
    const raw = window.localStorage.getItem(MUSIC_VOL_KEY)
    if (raw !== null) {
      const parsed = Number(raw)
      if (Number.isFinite(parsed)) return Math.min(1, Math.max(0, parsed))
    }
  } catch {
    // ignore storage errors
  }
  return 0.72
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

/** Generate a silky, warm stereo impulse response for lush hall reverb. */
function createWarmReverbImpulse(ctx: AudioContext, seconds = 2.8, decay = 2.4): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    let last = 0
    for (let i = 0; i < length; i++) {
      const t = i / length
      const env = Math.pow(1 - t, decay)
      // Gentle smoothing acts as warm absorption so reverb tail never hisses
      const white = Math.random() * 2 - 1
      last = last * 0.62 + white * 0.38
      data[i] = last * env
    }
  }
  return impulse
}

/** Generate a soft pink-ish noise buffer for rain / ocean breeze textures. */
function createSoftNoiseBuffer(ctx: AudioContext, seconds = 5): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.96900 * b2 + white * 0.1538520
    b3 = 0.86650 * b3 + white * 0.3104856
    b4 = 0.55000 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.0168980
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045
    b6 = white * 0.115926
  }
  return buffer
}

/** Generate subtle cozy vinyl crackle texture. */
function createVinylNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let smooth = 0
  for (let i = 0; i < length; i++) {
    const base = (Math.random() * 2 - 1) * 0.015
    smooth = smooth * 0.85 + base * 0.15
    // Occasional gentle dust pop
    const pop = Math.random() < 0.00028 ? (Math.random() * 2 - 1) * 0.24 : 0
    data[i] = smooth + pop
  }
  return buffer
}

class AmbientNeonMusicEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private padBus: GainNode | null = null
  private padFilter: BiquadFilterNode | null = null
  private dryBus: GainNode | null = null
  private reverbSend: GainNode | null = null
  private reverbWet: GainNode | null = null
  private delayInput: GainNode | null = null
  private delayNode: DelayNode | null = null
  private delayFeedback: GainNode | null = null
  private delayWet: GainNode | null = null
  private drumBus: GainNode | null = null

  private atmRainGain: GainNode | null = null
  private atmBreezeGain: GainNode | null = null
  private atmVinylGain: GainNode | null = null
  private brushNoiseBuffer: AudioBuffer | null = null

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
    const base = 0.48 * this.volume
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
    this.rampMasterGain(0.18)
    this.emit()
  }

  setDucked(ducked: boolean) {
    if (this.ducked === ducked) return
    this.ducked = ducked
    this.rampMasterGain(ducked ? 0.28 : 0.85)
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
      window.clearTimeout(this.stepTimer)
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

  private startAtmosphereLayer(
    ctx: AudioContext,
    buffer: AudioBuffer,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    destination: AudioNode,
    lfoHz?: number,
    lfoDepth?: number,
  ): GainNode {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = filterType
    filter.frequency.setValueAtTime(freq, ctx.currentTime)
    filter.Q.setValueAtTime(q, ctx.currentTime)

    if (lfoHz && lfoDepth) {
      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.setValueAtTime(lfoHz, ctx.currentTime)
      const amt = ctx.createGain()
      amt.gain.setValueAtTime(lfoDepth, ctx.currentTime)
      lfo.connect(amt)
      amt.connect(filter.frequency)
      lfo.start()
    }

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(destination)
    src.start()
    return gain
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

      const mv = MOVEMENTS[this.movementIndex] ?? MOVEMENTS[0]
      const now = ctx.currentTime

      // Soft warm compressor so peaks never feel harsh
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.setValueAtTime(-20, now)
      comp.knee.setValueAtTime(24, now)
      comp.ratio.setValueAtTime(2.6, now)
      comp.attack.setValueAtTime(0.025, now)
      comp.release.setValueAtTime(0.32, now)

      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, now)
      master.gain.exponentialRampToValueAtTime(this.effectiveMasterGain, now + 1.4)
      comp.connect(master)
      master.connect(ctx.destination)

      // Dry bus
      const dryBus = ctx.createGain()
      dryBus.gain.setValueAtTime(0.88, now)
      dryBus.connect(comp)

      // Warm procedural hall reverb bus
      const reverbSend = ctx.createGain()
      reverbSend.gain.setValueAtTime(1.0, now)
      const convolver = ctx.createConvolver()
      convolver.buffer = createWarmReverbImpulse(ctx, 3.0, 2.5)
      const reverbWet = ctx.createGain()
      reverbWet.gain.setValueAtTime(mv.reverbWet, now)
      const reverbFilter = ctx.createBiquadFilter()
      reverbFilter.type = 'lowpass'
      reverbFilter.frequency.setValueAtTime(2100, now)

      reverbSend.connect(convolver)
      convolver.connect(reverbFilter)
      reverbFilter.connect(reverbWet)
      reverbWet.connect(comp)

      // Silky pad filter bus
      const padFilter = ctx.createBiquadFilter()
      padFilter.type = 'lowpass'
      padFilter.frequency.setValueAtTime(mv.padFilterHz, now)
      padFilter.Q.setValueAtTime(0.65, now)
      const padBus = ctx.createGain()
      padBus.gain.setValueAtTime(0.75, now)
      padBus.connect(padFilter)
      padFilter.connect(dryBus)
      padFilter.connect(reverbSend)

      // Gentle echo delay bus for plucks, piano, kalimba, harp, bells
      const delayInput = ctx.createGain()
      delayInput.gain.setValueAtTime(0.85, now)
      const delayNode = ctx.createDelay(1.4)
      delayNode.delayTime.setValueAtTime(mv.delaySec, now)
      const delayFilter = ctx.createBiquadFilter()
      delayFilter.type = 'lowpass'
      delayFilter.frequency.setValueAtTime(1750, now)
      const delayFeedback = ctx.createGain()
      delayFeedback.gain.setValueAtTime(mv.delayFeedback, now)
      const delayWet = ctx.createGain()
      delayWet.gain.setValueAtTime(mv.delayWet, now)

      delayInput.connect(dryBus)
      delayInput.connect(reverbSend)
      delayInput.connect(delayNode)
      delayNode.connect(delayFilter)
      delayFilter.connect(delayFeedback)
      delayFeedback.connect(delayNode)
      delayFilter.connect(delayWet)
      delayWet.connect(comp)

      // Whisper-soft percussion bus
      const drumBus = ctx.createGain()
      drumBus.gain.setValueAtTime(0.62, now)
      drumBus.connect(dryBus)
      drumBus.connect(reverbSend)

      // Soft brushed/shaker noise buffer
      const brushLen = Math.max(1, Math.floor(ctx.sampleRate * 0.085))
      const brushBuf = ctx.createBuffer(1, brushLen, ctx.sampleRate)
      const brushData = brushBuf.getChannelData(0)
      for (let i = 0; i < brushLen; i++) {
        const t = i / brushLen
        brushData[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.65
      }

      // Atmospheric background beds (faded per track)
      const softNoise = createSoftNoiseBuffer(ctx, 5)
      const vinylNoise = createVinylNoiseBuffer(ctx, 4)

      const atmRainGain = this.startAtmosphereLayer(
        ctx, softNoise, 'bandpass', 1150, 0.45, comp, 0.08, 220,
      )
      const atmBreezeGain = this.startAtmosphereLayer(
        ctx, softNoise, 'lowpass', 520, 0.7, comp, 0.055, 240,
      )
      const atmVinylGain = this.startAtmosphereLayer(
        ctx, vinylNoise, 'highpass', 900, 0.5, comp,
      )

      this.ctx = ctx
      this.masterGain = master
      this.padBus = padBus
      this.padFilter = padFilter
      this.dryBus = dryBus
      this.reverbSend = reverbSend
      this.reverbWet = reverbWet
      this.delayInput = delayInput
      this.delayNode = delayNode
      this.delayFeedback = delayFeedback
      this.delayWet = delayWet
      this.drumBus = drumBus
      this.atmRainGain = atmRainGain
      this.atmBreezeGain = atmBreezeGain
      this.atmVinylGain = atmVinylGain
      this.brushNoiseBuffer = brushBuf

      this.chordIndex = 0
      this.stepInChord = 0
      this.globalStep = 0
      this.active = true

      this.applyAtmosphereAndFx(mv, 1.4)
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

  private applyAtmosphereAndFx(mv: SoothingMovement, fadeSec: number) {
    const ctx = this.ctx
    if (!ctx) return
    const now = ctx.currentTime

    if (this.padFilter) {
      this.padFilter.frequency.setTargetAtTime(mv.padFilterHz, now, fadeSec * 0.45)
    }
    if (this.reverbWet) {
      this.reverbWet.gain.setTargetAtTime(mv.reverbWet, now, fadeSec * 0.45)
    }
    if (this.delayNode) {
      this.delayNode.delayTime.setTargetAtTime(mv.delaySec, now, 0.35)
    }
    if (this.delayFeedback) {
      this.delayFeedback.gain.setTargetAtTime(mv.delayFeedback, now, 0.35)
    }
    if (this.delayWet) {
      this.delayWet.gain.setTargetAtTime(mv.delayWet, now, 0.35)
    }

    const targets: Array<[GainNode | null, AtmosphereKind]> = [
      [this.atmRainGain, 'rain'],
      [this.atmBreezeGain, 'breeze'],
      [this.atmVinylGain, 'vinyl'],
    ]
    for (const [node, kind] of targets) {
      if (!node) continue
      const targetGain = mv.atmosphere === kind ? Math.max(0.0001, mv.atmosphereGain) : 0.0001
      node.gain.cancelScheduledValues(now)
      node.gain.setValueAtTime(Math.max(0.0001, node.gain.value), now)
      node.gain.linearRampToValueAtTime(targetGain, now + fadeSec)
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
    if (!this.ctx || !this.active) return
    this.movementIndex = nextIdx
    this.chordIndex = 0
    this.stepInChord = 0
    this.globalStep = 0

    const mv = MOVEMENTS[this.movementIndex]
    this.applyAtmosphereAndFx(mv, 1.8)
    this.startCurrentMovementLoop()
    this.emit()
  }

  private getBaseStepMs(mv: SoothingMovement): number {
    return 60_000 / (mv.bpm * 4)
  }

  private startCurrentMovementLoop() {
    this.clearPatternTimers()
    const scheduleNext = () => {
      if (!this.active) return
      const mv = MOVEMENTS[this.movementIndex]
      const baseMs = this.getBaseStepMs(mv)
      const isEven = this.stepInChord % 2 === 0
      const swingMs = mv.swingRatio > 0 ? baseMs * mv.swingRatio * (isEven ? 1 : -1) : 0
      const delayMs = Math.max(40, Math.round(baseMs + swingMs))

      this.tickMusicalStep()
      this.stepTimer = window.setTimeout(scheduleNext, delayMs)
    }
    scheduleNext()
  }

  private tickMusicalStep() {
    const ctx = this.ctx
    if (!ctx || !this.active) return

    const mv = MOVEMENTS[this.movementIndex]
    const chord = mv.chords[this.chordIndex]
    const stepSec = this.getBaseStepMs(mv) / 1000
    const chordDurSec = mv.stepsPerChord * stepSec

    const s16 = this.stepInChord % 16
    const s32 = this.globalStep % 32

    // 1. Lush pad / string bed (one gentle swell per chord)
    if (this.stepInChord === 0) {
      this.triggerPadChord(mv, chord, chordDurSec)
    }

    // 2. Soft chord hits (for Felt Piano, Rhodes, Lofi Tape, Dawn Bells)
    if ((mv.keyHits[s16] ?? 0) > 0) {
      this.triggerChordVoicing(mv, chord, stepSec * 4.5)
    }

    // 3. Warm rounded bass note
    const bassMult = mv.bassPattern[s16] ?? 0
    if (bassMult > 0) {
      this.triggerWarmBass(chord.bass * bassMult, stepSec * 3.4, mv.palette)
    }

    // 4. Gentle percussion (skipped completely on ambient/piano/string tracks)
    if (mv.percussion !== 'none') {
      this.triggerSoftPercussion(s16, mv.percussion)
    }

    // 5. Palette-specific arpeggio / broken-chord voice
    const arpIdx = mv.arpPattern[s16] ?? -1
    if (arpIdx >= 0) {
      const freq = chord.arp[arpIdx % chord.arp.length]
      this.triggerArpVoice(mv.palette, freq, stepSec * 2.8)
    }

    // 6. Palette-specific expressive soothing melody
    const melIdx = mv.melodyPattern[s32] ?? -1
    if (melIdx >= 0) {
      let holdSteps = 1
      while (holdSteps < 6 && mv.melodyPattern[(s32 + holdSteps) % 32] === -1) {
        holdSteps += 1
      }
      const melFreq = chord.melodyPool[melIdx % chord.melodyPool.length]
      this.triggerMelodyVoice(mv.palette, melFreq, Math.min(3.8, holdSteps * stepSec * 0.96))
    }

    this.stepInChord += 1
    this.globalStep += 1
    if (this.stepInChord >= mv.stepsPerChord) {
      this.stepInChord = 0
      this.chordIndex = (this.chordIndex + 1) % mv.chords.length
    }
  }

  private triggerPadChord(mv: SoothingMovement, chord: ChordDef, durSec: number) {
    const ctx = this.ctx
    const padBus = this.padBus
    if (!ctx || !padBus) return
    const now = ctx.currentTime

    const isStrings = mv.palette === 'chamber-strings'
    const isGlass = mv.palette === 'glass-harbor'
    const attack = isStrings ? Math.min(2.4, durSec * 0.34) : Math.min(1.6, durSec * 0.28)
    const release = isStrings || isGlass ? 2.6 : 1.5
    const peakPerVoice = (mv.padGain / Math.max(3, chord.pad.length)) * 0.55

    chord.pad.forEach((freq, i) => {
      const detunes = isStrings || isGlass ? [-5, 5] : [-4, 4]
      for (const detune of detunes) {
        const osc = ctx.createOscillator()
        osc.type = isStrings ? (detune < 0 ? 'triangle' : 'sawtooth') : isGlass ? 'sine' : 'triangle'
        osc.frequency.setValueAtTime(freq, now)
        osc.detune.setValueAtTime(detune, now)

        // Subtle shimmer overtone for Glass Harbor
        let shimmer: OscillatorNode | null = null
        let shimmerGain: GainNode | null = null
        if (isGlass && i >= 2 && detune > 0) {
          shimmer = ctx.createOscillator()
          shimmer.type = 'sine'
          shimmer.frequency.setValueAtTime(freq * 2, now)
          shimmerGain = ctx.createGain()
          shimmerGain.gain.setValueAtTime(0.18, now)
          shimmer.connect(shimmerGain)
        }

        const gain = ctx.createGain()
        const scale = osc.type === 'sawtooth' ? 0.32 : 1.0
        const peak = peakPerVoice * scale
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(peak, now + attack)
        gain.gain.setValueAtTime(peak * 0.86, now + Math.max(attack + 0.1, durSec * 0.78))
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec + release)

        osc.connect(gain)
        if (shimmerGain) shimmerGain.connect(gain)
        gain.connect(padBus)

        osc.start(now)
        osc.stop(now + durSec + release + 0.1)
        if (shimmer) {
          shimmer.start(now)
          shimmer.stop(now + durSec + release + 0.1)
        }
      }
    })
  }

  private triggerChordVoicing(mv: SoothingMovement, chord: ChordDef, durSec: number) {
    const ctx = this.ctx
    const target = this.delayInput
    if (!ctx || !target) return
    const now = ctx.currentTime

    chord.pad.slice(0, 4).forEach((freq, idx) => {
      const startAt = now + idx * (mv.palette === 'felt-piano' ? 0.032 : 0.018)
      const voiceFreq = mv.palette === 'rhodes' || mv.palette === 'lofi-tape' ? freq * 2 : freq * 2

      if (mv.palette === 'felt-piano') {
        this.playFeltPianoNote(voiceFreq, durSec * 1.15, 0.055, startAt)
      } else if (mv.palette === 'rhodes') {
        this.playRhodesNote(voiceFreq, durSec * 1.05, 0.045, startAt)
      } else if (mv.palette === 'lofi-tape') {
        this.playLofiKeyNote(voiceFreq, durSec * 0.9, 0.042, startAt)
      } else if (mv.palette === 'dawn-bells') {
        this.playBellNote(voiceFreq * 1.0, durSec * 1.4, 0.032, startAt)
      }
    })
  }

  private triggerWarmBass(freq: number, durSec: number, palette: InstrumentPalette) {
    const ctx = this.ctx
    const bus = this.padBus
    if (!ctx || !bus) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)

    const body = ctx.createOscillator()
    body.type = 'triangle'
    body.frequency.setValueAtTime(freq, now)
    const bodyGain = ctx.createGain()
    bodyGain.gain.setValueAtTime(palette === 'chamber-strings' ? 0.25 : 0.14, now)

    const env = ctx.createGain()
    const attack = palette === 'chamber-strings' || palette === 'glass-harbor' ? 0.45 : 0.06
    const peak = palette === 'lofi-tape' ? 0.18 : 0.16
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peak, now + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.5, durSec))

    osc.connect(env)
    body.connect(bodyGain)
    bodyGain.connect(env)
    env.connect(bus)

    osc.start(now)
    body.start(now)
    osc.stop(now + Math.max(0.55, durSec + 0.08))
    body.stop(now + Math.max(0.55, durSec + 0.08))
  }

  private playFeltPianoNote(freq: number, durSec: number, amp: number, startAt: number) {
    const ctx = this.ctx
    const out = this.delayInput
    if (!ctx || !out) return

    const oscA = ctx.createOscillator()
    oscA.type = 'triangle'
    oscA.frequency.setValueAtTime(freq, startAt)

    const oscB = ctx.createOscillator()
    oscB.type = 'sine'
    oscB.frequency.setValueAtTime(freq * 2, startAt)

    const damper = ctx.createBiquadFilter()
    damper.type = 'lowpass'
    damper.frequency.setValueAtTime(Math.min(1800, freq * 3.4), startAt)
    damper.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.1), startAt + durSec)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(amp * (0.88 + Math.random() * 0.2), startAt + 0.016)
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.45, durSec))

    const overGain = ctx.createGain()
    overGain.gain.setValueAtTime(0.18, startAt)

    oscA.connect(damper)
    oscB.connect(overGain)
    overGain.connect(damper)
    damper.connect(env)
    env.connect(out)

    oscA.start(startAt)
    oscB.start(startAt)
    oscA.stop(startAt + durSec + 0.08)
    oscB.stop(startAt + durSec + 0.08)
  }

  private playRhodesNote(freq: number, durSec: number, amp: number, startAt: number) {
    const ctx = this.ctx
    const out = this.delayInput
    if (!ctx || !out) return

    // Classic warm electric piano tine
    const fund = ctx.createOscillator()
    fund.type = 'sine'
    fund.frequency.setValueAtTime(freq, startAt)

    const tine = ctx.createOscillator()
    tine.type = 'sine'
    tine.frequency.setValueAtTime(freq * 4, startAt)
    const tineEnv = ctx.createGain()
    tineEnv.gain.setValueAtTime(0.14, startAt)
    tineEnv.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.26)

    // Gentle tremolo modulation
    const trem = ctx.createOscillator()
    trem.type = 'sine'
    trem.frequency.setValueAtTime(3.6, startAt)
    const tremDepth = ctx.createGain()
    tremDepth.gain.setValueAtTime(amp * 0.22, startAt)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(amp, startAt + 0.012)
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.5, durSec))

    trem.connect(tremDepth)
    tremDepth.connect(env.gain)

    fund.connect(env)
    tine.connect(tineEnv)
    tineEnv.connect(env)
    env.connect(out)

    fund.start(startAt)
    tine.start(startAt)
    trem.start(startAt)
    const stopAt = startAt + Math.max(0.55, durSec + 0.08)
    fund.stop(stopAt)
    tine.stop(stopAt)
    trem.stop(stopAt)
  }

  private playLofiKeyNote(freq: number, durSec: number, amp: number, startAt: number) {
    const ctx = this.ctx
    const out = this.delayInput
    if (!ctx || !out) return

    // Cozy tape pitch drift
    const drift = (Math.random() - 0.5) * 6
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, startAt)
    osc.detune.setValueAtTime(drift, startAt)

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(840, startAt)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(amp, startAt + 0.024)
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.35, durSec))

    osc.connect(lp)
    lp.connect(env)
    env.connect(out)
    osc.start(startAt)
    osc.stop(startAt + Math.max(0.4, durSec + 0.08))
  }

  private playKalimbaNote(freq: number, durSec: number, amp: number, startAt: number) {
    const ctx = this.ctx
    const out = this.delayInput
    if (!ctx || !out) return

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, startAt)

    // Woody kalimba overtone click
    const wood = ctx.createOscillator()
    wood.type = 'sine'
    wood.frequency.setValueAtTime(freq * 3, startAt)
    const woodEnv = ctx.createGain()
    woodEnv.gain.setValueAtTime(amp * 0.28, startAt)
    woodEnv.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.075)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(amp, startAt + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.45, durSec))

    osc.connect(env)
    wood.connect(woodEnv)
    woodEnv.connect(env)
    env.connect(out)

    osc.start(startAt)
    wood.start(startAt)
    const stopAt = startAt + Math.max(0.5, durSec + 0.06)
    osc.stop(stopAt)
    wood.stop(stopAt)
  }

  private playHarpPluck(freq: number, durSec: number, amp: number, startAt: number) {
    const ctx = this.ctx
    const out = this.delayInput
    if (!ctx || !out) return

    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, startAt)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(Math.min(2600, freq * 4), startAt)
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.25), startAt + durSec)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(amp, startAt + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.65, durSec))

    osc.connect(filter)
    filter.connect(env)
    env.connect(out)

    osc.start(startAt)
    osc.stop(startAt + Math.max(0.7, durSec + 0.1))
  }

  private playBellNote(freq: number, durSec: number, amp: number, startAt: number) {
    const ctx = this.ctx
    const out = this.delayInput
    if (!ctx || !out) return

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, startAt)

    const harmonic = ctx.createOscillator()
    harmonic.type = 'sine'
    harmonic.frequency.setValueAtTime(freq * 2.003, startAt)
    const hGain = ctx.createGain()
    hGain.gain.setValueAtTime(0.24, startAt)
    hGain.gain.exponentialRampToValueAtTime(0.0001, startAt + durSec * 0.7)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(amp, startAt + 0.01)
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.9, durSec))

    osc.connect(env)
    harmonic.connect(hGain)
    hGain.connect(env)
    env.connect(out)

    osc.start(startAt)
    harmonic.start(startAt)
    const stopAt = startAt + Math.max(1.0, durSec + 0.12)
    osc.stop(stopAt)
    harmonic.stop(stopAt)
  }

  private playFluteNote(freq: number, durSec: number, amp: number, startAt: number) {
    const ctx = this.ctx
    const out = this.delayInput
    if (!ctx || !out) return

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq * 0.996, startAt)
    osc.frequency.exponentialRampToValueAtTime(freq, startAt + 0.08)

    // Delicate vibrato on held notes
    const vib = ctx.createOscillator()
    vib.type = 'sine'
    vib.frequency.setValueAtTime(4.8, startAt)
    const vibGain = ctx.createGain()
    vibGain.gain.setValueAtTime(0.0001, startAt)
    vibGain.gain.linearRampToValueAtTime(freq * 0.006, startAt + Math.min(0.6, durSec * 0.4))
    vib.connect(vibGain)
    vibGain.connect(osc.frequency)

    const env = ctx.createGain()
    const attack = Math.min(0.32, durSec * 0.25)
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(amp, startAt + attack)
    env.gain.setValueAtTime(amp * 0.85, startAt + Math.max(attack + 0.05, durSec * 0.72))
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + durSec + 0.45)

    osc.connect(env)
    env.connect(out)

    osc.start(startAt)
    vib.start(startAt)
    const stopAt = startAt + durSec + 0.5
    osc.stop(stopAt)
    vib.stop(stopAt)
  }

  private triggerArpVoice(palette: InstrumentPalette, freq: number, durSec: number) {
    const now = this.ctx?.currentTime
    if (now === undefined) return
    switch (palette) {
      case 'felt-piano':
        this.playFeltPianoNote(freq, durSec * 1.15, 0.048, now)
        break
      case 'rhodes':
        this.playRhodesNote(freq, durSec * 0.95, 0.036, now)
        break
      case 'glass-harbor':
        this.playBellNote(freq * 1.5, durSec * 1.6, 0.028, now)
        break
      case 'lofi-tape':
        this.playLofiKeyNote(freq, durSec * 0.8, 0.036, now)
        break
      case 'kalimba':
        this.playKalimbaNote(freq, durSec * 1.1, 0.068, now)
        break
      case 'harp-drone':
        this.playHarpPluck(freq, durSec * 1.4, 0.052, now)
        break
      case 'dawn-bells':
        this.playBellNote(freq * 2, durSec * 1.45, 0.032, now)
        break
      case 'chamber-strings':
        break
    }
  }

  private triggerMelodyVoice(palette: InstrumentPalette, freq: number, durSec: number) {
    const now = this.ctx?.currentTime
    if (now === undefined) return
    switch (palette) {
      case 'felt-piano':
        this.playFeltPianoNote(freq, durSec * 1.35, 0.082, now)
        break
      case 'rhodes':
        this.playRhodesNote(freq, durSec * 1.2, 0.064, now)
        break
      case 'glass-harbor':
        this.playBellNote(freq, durSec * 1.5, 0.046, now)
        break
      case 'lofi-tape':
        this.playLofiKeyNote(freq, durSec * 1.1, 0.064, now)
        break
      case 'kalimba':
        this.playKalimbaNote(freq, durSec * 1.2, 0.08, now)
        break
      case 'chamber-strings':
        this.playFluteNote(freq, durSec, 0.068, now)
        break
      case 'harp-drone':
        this.playHarpPluck(freq, durSec * 1.4, 0.072, now)
        break
      case 'dawn-bells':
        this.playBellNote(freq, durSec * 1.4, 0.055, now)
        break
    }
  }

  private triggerSoftPercussion(s16: number, style: PercussionStyle) {
    const ctx = this.ctx
    const drumBus = this.drumBus
    if (!ctx || !drumBus) return
    const now = ctx.currentTime

    // Pillowy low heartbeat kick (never punchy or harsh)
    const playKick =
      style === 'soft-lofi'
        ? s16 === 0 || s16 === 6 || s16 === 10
        : style === 'soft-pulse'
          ? s16 === 0 || s16 === 8
          : false

    if (playKick) {
      const kick = ctx.createOscillator()
      kick.type = 'sine'
      kick.frequency.setValueAtTime(style === 'soft-pulse' ? 78 : 96, now)
      kick.frequency.exponentialRampToValueAtTime(38, now + 0.16)

      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(style === 'soft-pulse' ? 0.12 : 0.16, now + 0.015)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)

      kick.connect(env)
      env.connect(drumBus)
      kick.start(now)
      kick.stop(now + 0.3)
    }

    // Muted warm rim/snare tap for lofi only
    if (style === 'soft-lofi' && (s16 === 4 || s16 === 12) && this.brushNoiseBuffer) {
      const tap = ctx.createBufferSource()
      tap.buffer = this.brushNoiseBuffer
      const lp = ctx.createBiquadFilter()
      lp.type = 'bandpass'
      lp.frequency.setValueAtTime(1150, now)
      lp.Q.setValueAtTime(1.1, now)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0.09, now)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
      tap.connect(lp)
      lp.connect(env)
      env.connect(drumBus)
      tap.start(now)
    }

    // Whisper-soft brush / shaker breath
    const playBrush =
      style === 'brushed-jazz'
        ? s16 === 4 || s16 === 10 || s16 === 12
        : style === 'shaker-only'
          ? s16 % 4 === 2
          : style === 'soft-lofi'
            ? s16 % 2 === 0
            : false

    if (playBrush && this.brushNoiseBuffer) {
      const brush = ctx.createBufferSource()
      brush.buffer = this.brushNoiseBuffer
      const hp = ctx.createBiquadFilter()
      hp.type = 'bandpass'
      hp.frequency.setValueAtTime(style === 'shaker-only' ? 4200 : 3200, now)
      hp.Q.setValueAtTime(0.9, now)
      const env = ctx.createGain()
      env.gain.setValueAtTime(style === 'soft-lofi' ? 0.025 : 0.036, now)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.085)
      brush.connect(hp)
      hp.connect(env)
      env.connect(drumBus)
      brush.start(now)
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
    this.padFilter = null
    this.dryBus = null
    this.reverbSend = null
    this.reverbWet = null
    this.delayInput = null
    this.delayNode = null
    this.delayFeedback = null
    this.delayWet = null
    this.drumBus = null
    this.atmRainGain = null
    this.atmBreezeGain = null
    this.atmVinylGain = null
    this.brushNoiseBuffer = null
    this.active = false
    this.emit()

    try {
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now)
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.7)
      window.setTimeout(() => {
        ctx.close().catch(() => {})
      }, 780)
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
