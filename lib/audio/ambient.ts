'use client'

/**
 * $0 Web Audio cyber-noir neon ambient music generator.
 * Cycles seamlessly every ~90 seconds (1.5 minutes) across four distinct
 * multi-layered cyber-noir synthwave movements directly in the browser:
 *  1. Meridian Afterglow (Dm9 — slow warm analog pad + glass bell echo)
 *  2. Helix Midnight Pulse (Fm9 — rolling synthwave bass + muted heartbeat)
 *  3. Velvet Conduit Drift (Cm9 — Vangelis-style brass swells + soaring chimes)
 *  4. Halcyon Neon Nocturne (Am9 — driving octave bass + shimmering neon lead)
 * Zero external audio files, zero API calls, zero rain hiss.
 */

type ChordDef = {
  bass: number
  pad: number[]
  arp: number[]
  lead: number
}

type PulseMode = 'gentle-bass' | 'rolling-synthwave' | 'brass-swell' | 'neon-drive'

type NeonMovement = {
  id: string
  title: string
  subtitle: string
  chordDurationMs: number
  stepIntervalMs: number
  filterFreq: number
  filterLfoHz: number
  filterLfoDepth: number
  delaySec: number
  delayFeedback: number
  padWaveA: OscillatorType
  padWaveB: OscillatorType
  padAttackSec: number
  pulseMode: PulseMode
  chords: ChordDef[]
}

const MOVEMENTS: NeonMovement[] = [
  {
    id: 'meridian-afterglow',
    title: 'Meridian Afterglow',
    subtitle: 'Dm9 · Warm Analog Pad',
    chordDurationMs: 7200,
    stepIntervalMs: 450,
    filterFreq: 740,
    filterLfoHz: 0.08,
    filterLfoDepth: 220,
    delaySec: 0.45,
    delayFeedback: 0.44,
    padWaveA: 'triangle',
    padWaveB: 'sawtooth',
    padAttackSec: 1.8,
    pulseMode: 'gentle-bass',
    chords: [
      {
        bass: 73.42, // D2
        pad: [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
        arp: [293.66, 349.23, 440.0, 523.25, 659.25, 440.0],
        lead: 659.25,
      },
      {
        bass: 58.27, // Bb1
        pad: [116.54, 174.61, 220.0, 293.66], // Bbmaj7
        arp: [233.08, 349.23, 440.0, 587.33, 440.0, 349.23],
        lead: 587.33,
      },
      {
        bass: 98.0, // G2
        pad: [196.0, 233.08, 293.66, 349.23, 440.0], // Gm9
        arp: [392.0, 466.16, 587.33, 698.46, 587.33, 466.16],
        lead: 698.46,
      },
      {
        bass: 55.0, // A1
        pad: [110.0, 164.81, 196.0, 293.66], // A7sus4
        arp: [220.0, 329.63, 392.0, 587.33, 493.88, 329.63],
        lead: 523.25,
      },
    ],
  },
  {
    id: 'helix-midnight-pulse',
    title: 'Helix Midnight Pulse',
    subtitle: 'Fm9 · Rolling Neon Bassline',
    chordDurationMs: 6000,
    stepIntervalMs: 360,
    filterFreq: 980,
    filterLfoHz: 0.14,
    filterLfoDepth: 280,
    delaySec: 0.36,
    delayFeedback: 0.48,
    padWaveA: 'sawtooth',
    padWaveB: 'triangle',
    padAttackSec: 1.4,
    pulseMode: 'rolling-synthwave',
    chords: [
      {
        bass: 87.31, // F2
        pad: [174.61, 207.65, 261.63, 311.13, 392.0], // Fm9
        arp: [349.23, 415.3, 523.25, 622.25, 783.99, 523.25],
        lead: 783.99,
      },
      {
        bass: 69.3, // Db2
        pad: [138.59, 207.65, 261.63, 349.23], // Dbmaj7
        arp: [277.18, 415.3, 523.25, 698.46, 523.25, 415.3],
        lead: 698.46,
      },
      {
        bass: 58.27, // Bb1
        pad: [116.54, 174.61, 207.65, 261.63, 349.23], // Bbm9
        arp: [233.08, 349.23, 415.3, 523.25, 622.25, 415.3],
        lead: 622.25,
      },
      {
        bass: 65.41, // C2
        pad: [130.81, 196.0, 233.08, 349.23], // C7sus4
        arp: [261.63, 392.0, 466.16, 698.46, 587.33, 392.0],
        lead: 523.25,
      },
    ],
  },
  {
    id: 'velvet-conduit-drift',
    title: 'Velvet Conduit Drift',
    subtitle: 'Cm9 · Cyber-Noir Brass Swells',
    chordDurationMs: 7800,
    stepIntervalMs: 560,
    filterFreq: 1120,
    filterLfoHz: 0.06,
    filterLfoDepth: 320,
    delaySec: 0.54,
    delayFeedback: 0.52,
    padWaveA: 'sawtooth',
    padWaveB: 'sawtooth',
    padAttackSec: 2.5,
    pulseMode: 'brass-swell',
    chords: [
      {
        bass: 65.41, // C2
        pad: [130.81, 155.56, 196.0, 233.08, 293.66], // Cm9
        arp: [261.63, 311.13, 392.0, 466.16, 587.33, 392.0],
        lead: 587.33,
      },
      {
        bass: 51.91, // Ab1
        pad: [103.83, 155.56, 196.0, 261.63], // Abmaj7
        arp: [207.65, 311.13, 392.0, 523.25, 392.0, 311.13],
        lead: 523.25,
      },
      {
        bass: 87.31, // F2
        pad: [174.61, 207.65, 261.63, 311.13, 349.23], // Fm11
        arp: [349.23, 415.3, 523.25, 622.25, 698.46, 523.25],
        lead: 698.46,
      },
      {
        bass: 49.0, // G1
        pad: [98.0, 146.83, 174.61, 246.94], // G7sus/add
        arp: [196.0, 293.66, 392.0, 493.88, 587.33, 392.0],
        lead: 493.88,
      },
    ],
  },
  {
    id: 'halcyon-neon-nocturne',
    title: 'Halcyon Neon Nocturne',
    subtitle: 'Am9 · Luminous Arcade Drive',
    chordDurationMs: 5600,
    stepIntervalMs: 320,
    filterFreq: 1260,
    filterLfoHz: 0.16,
    filterLfoDepth: 260,
    delaySec: 0.32,
    delayFeedback: 0.46,
    padWaveA: 'triangle',
    padWaveB: 'sawtooth',
    padAttackSec: 1.2,
    pulseMode: 'neon-drive',
    chords: [
      {
        bass: 55.0, // A1
        pad: [110.0, 130.81, 164.81, 196.0, 246.94], // Am9
        arp: [220.0, 261.63, 329.63, 392.0, 493.88, 659.25],
        lead: 659.25,
      },
      {
        bass: 87.31, // F2
        pad: [174.61, 220.0, 261.63, 329.63], // Fmaj7
        arp: [349.23, 440.0, 523.25, 659.25, 523.25, 440.0],
        lead: 587.33,
      },
      {
        bass: 73.42, // D2
        pad: [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
        arp: [293.66, 349.23, 440.0, 523.25, 659.25, 440.0],
        lead: 523.25,
      },
      {
        bass: 82.41, // E2
        pad: [164.81, 220.0, 246.94, 293.66], // E7sus4
        arp: [329.63, 440.0, 493.88, 587.33, 659.25, 493.88],
        lead: 493.88,
      },
    ],
  },
]

// Change soundtrack chapter automatically every 90 seconds (~1.5 minutes)
const MOVEMENT_DURATION_MS = 90_000
const AMBIENT_PREF_KEY = 'casezero:ambient:v1'

export type AmbientSnapshot = {
  playing: boolean
  trackIndex: number
  trackTitle: string
  trackSubtitle: string
}

type AmbientListener = (playing: boolean) => void
type AmbientStateListener = (state: AmbientSnapshot) => void

class AmbientNeonMusicEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private padBus: GainNode | null = null
  private delayInput: GainNode | null = null
  private filter: BiquadFilterNode | null = null
  private lfo: OscillatorNode | null = null
  private lfoAmt: GainNode | null = null
  private delayNode: DelayNode | null = null
  private delayFeedback: GainNode | null = null
  private hatNoiseBuffer: AudioBuffer | null = null

  private chordTimer: number | null = null
  private stepTimer: number | null = null
  private movementTimer: number | null = null

  private movementIndex = 0
  private chordIndex = 0
  private stepCount = 0
  private active = false

  private listeners = new Set<AmbientListener>()
  private stateListeners = new Set<AmbientStateListener>()

  get isPlaying(): boolean {
    return this.active
  }

  get snapshot(): AmbientSnapshot {
    const mv = MOVEMENTS[this.movementIndex] ?? MOVEMENTS[0]
    return {
      playing: this.active,
      trackIndex: this.movementIndex,
      trackTitle: mv.title,
      trackSubtitle: mv.subtitle,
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

  restoreSaved(): boolean {
    if (typeof window === 'undefined') return false
    try {
      if (window.localStorage.getItem(AMBIENT_PREF_KEY) !== 'on') return false
      return this.start(false)
    } catch {
      return false
    }
  }

  private clearPatternTimers() {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer)
      this.chordTimer = null
    }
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

      // Pre-compute tiny 25ms high-frequency buffer for subtle synthwave pulse tick
      const hatSamples = Math.max(1, Math.floor(ctx.sampleRate * 0.025))
      const hatBuffer = ctx.createBuffer(1, hatSamples, ctx.sampleRate)
      const ch = hatBuffer.getChannelData(0)
      for (let i = 0; i < hatSamples; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / hatSamples)
      }

      // Master output with smooth ramp-in
      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, ctx.currentTime)
      master.gain.exponentialRampToValueAtTime(0.19, ctx.currentTime + 1.4)
      master.connect(ctx.destination)

      // Evolving warm lowpass filter for synth pads & bass
      const padFilter = ctx.createBiquadFilter()
      padFilter.type = 'lowpass'
      padFilter.frequency.setValueAtTime(initialMv.filterFreq, ctx.currentTime)
      padFilter.Q.setValueAtTime(1.5, ctx.currentTime)

      const padBus = ctx.createGain()
      padBus.gain.setValueAtTime(0.56, ctx.currentTime)
      padBus.connect(padFilter)
      padFilter.connect(master)

      // Slow breathing filter LFO
      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.setValueAtTime(initialMv.filterLfoHz, ctx.currentTime)
      const lfoAmt = ctx.createGain()
      lfoAmt.gain.setValueAtTime(initialMv.filterLfoDepth, ctx.currentTime)
      lfo.connect(lfoAmt)
      lfoAmt.connect(padFilter.frequency)
      lfo.start()

      // Ambient feedback delay bus for shimmering arps, chimes & leads
      const delayInput = ctx.createGain()
      delayInput.gain.setValueAtTime(0.85, ctx.currentTime)

      const delayNode = ctx.createDelay(1.2)
      delayNode.delayTime.setValueAtTime(initialMv.delaySec, ctx.currentTime)

      const delayFilter = ctx.createBiquadFilter()
      delayFilter.type = 'lowpass'
      delayFilter.frequency.setValueAtTime(2100, ctx.currentTime)

      const feedback = ctx.createGain()
      feedback.gain.setValueAtTime(initialMv.delayFeedback, ctx.currentTime)

      const wetGain = ctx.createGain()
      wetGain.gain.setValueAtTime(0.46, ctx.currentTime)

      delayInput.connect(master)
      delayInput.connect(delayNode)
      delayNode.connect(delayFilter)
      delayFilter.connect(feedback)
      feedback.connect(delayNode)
      delayFilter.connect(wetGain)
      wetGain.connect(master)

      this.ctx = ctx
      this.masterGain = master
      this.padBus = padBus
      this.delayInput = delayInput
      this.filter = padFilter
      this.lfo = lfo
      this.lfoAmt = lfoAmt
      this.delayNode = delayNode
      this.delayFeedback = feedback
      this.hatNoiseBuffer = hatBuffer

      this.chordIndex = 0
      this.stepCount = 0
      this.active = true
      if (fromGesture) this.savePreference(true)
      this.emit()

      this.startCurrentMovementTimers()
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

  private switchToMovement(nextIdx: number) {
    const ctx = this.ctx
    if (!ctx || !this.active) return

    this.movementIndex = nextIdx
    this.chordIndex = 0
    this.stepCount = 0

    const mv = MOVEMENTS[this.movementIndex]
    const now = ctx.currentTime

    // Smoothly morph filter, LFO depth/speed, and echo delay time into next track
    if (this.filter) {
      this.filter.frequency.cancelScheduledValues(now)
      this.filter.frequency.setValueAtTime(Math.max(260, this.filter.frequency.value), now)
      this.filter.frequency.linearRampToValueAtTime(mv.filterFreq * 1.35, now + 0.9)
      this.filter.frequency.linearRampToValueAtTime(mv.filterFreq, now + 2.6)
    }
    if (this.lfo) {
      this.lfo.frequency.setTargetAtTime(mv.filterLfoHz, now, 0.8)
    }
    if (this.lfoAmt) {
      this.lfoAmt.gain.setTargetAtTime(mv.filterLfoDepth, now, 0.8)
    }
    if (this.delayNode) {
      this.delayNode.delayTime.setTargetAtTime(mv.delaySec, now, 0.6)
    }
    if (this.delayFeedback) {
      this.delayFeedback.gain.setTargetAtTime(mv.delayFeedback, now, 0.6)
    }

    this.triggerTransitionChime(mv.chords[0].lead)
    this.startCurrentMovementTimers()
    this.emit()
  }

  private startCurrentMovementTimers() {
    this.clearPatternTimers()
    const mv = MOVEMENTS[this.movementIndex]

    this.triggerChord()
    this.triggerStep()

    this.chordTimer = window.setInterval(() => {
      if (!this.active) return
      const activeMv = MOVEMENTS[this.movementIndex]
      this.chordIndex = (this.chordIndex + 1) % activeMv.chords.length
      this.triggerChord()
    }, mv.chordDurationMs)

    this.stepTimer = window.setInterval(() => {
      if (!this.active) return
      this.triggerStep()
    }, mv.stepIntervalMs)
  }

  private triggerTransitionChime(freq: number) {
    const ctx = this.ctx
    const delayInput = this.delayInput
    if (!ctx || !delayInput) return

    const now = ctx.currentTime
    for (const [offset, mult] of [
      [0, 0.5],
      [0.24, 1],
      [0.52, 1.5],
    ] as const) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq * mult, now + offset)

      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, now + offset)
      env.gain.linearRampToValueAtTime(0.055, now + offset + 0.08)
      env.gain.exponentialRampToValueAtTime(0.0001, now + offset + 2.1)

      osc.connect(env)
      env.connect(delayInput)
      osc.start(now + offset)
      osc.stop(now + offset + 2.2)
    }
  }

  private triggerChord() {
    const ctx = this.ctx
    const padBus = this.padBus
    if (!ctx || !padBus) return

    const mv = MOVEMENTS[this.movementIndex]
    const chord = mv.chords[this.chordIndex]
    const now = ctx.currentTime
    const dur = mv.chordDurationMs / 1000

    // Deep sub-bass foundation
    const bassOsc = ctx.createOscillator()
    bassOsc.type = mv.pulseMode === 'brass-swell' ? 'triangle' : 'sine'
    bassOsc.frequency.setValueAtTime(chord.bass, now)

    const bassGain = ctx.createGain()
    bassGain.gain.setValueAtTime(0.0001, now)
    bassGain.gain.linearRampToValueAtTime(0.3, now + Math.min(1.6, mv.padAttackSec))
    bassGain.gain.setValueAtTime(0.25, now + Math.max(0.5, dur - 1.2))
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 1.3)
    bassOsc.connect(bassGain)
    bassGain.connect(padBus)
    bassOsc.start(now)
    bassOsc.stop(now + dur + 1.4)

    // Subtle fifth harmonic atmospheric city hum underneath
    const droneOsc = ctx.createOscillator()
    droneOsc.type = 'sine'
    droneOsc.frequency.setValueAtTime(chord.bass * 3, now)
    const droneGain = ctx.createGain()
    droneGain.gain.setValueAtTime(0.0001, now)
    droneGain.gain.linearRampToValueAtTime(0.036, now + 2.0)
    droneGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 1.2)
    droneOsc.connect(droneGain)
    droneGain.connect(padBus)
    droneOsc.start(now)
    droneOsc.stop(now + dur + 1.3)

    // Detuned dual-oscillator analog synth pad voices
    for (const freq of chord.pad) {
      for (const detune of [-8, 8]) {
        const osc = ctx.createOscillator()
        osc.type = detune < 0 ? mv.padWaveA : mv.padWaveB
        osc.frequency.setValueAtTime(freq, now)
        osc.detune.setValueAtTime(detune, now)

        const voiceGain = ctx.createGain()
        const peak = osc.type === 'sawtooth' ? 0.024 : 0.062
        voiceGain.gain.setValueAtTime(0.0001, now)
        voiceGain.gain.linearRampToValueAtTime(peak, now + mv.padAttackSec)
        voiceGain.gain.setValueAtTime(peak * 0.85, now + Math.max(0.5, dur - 1.4))
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 1.4)

        osc.connect(voiceGain)
        voiceGain.connect(padBus)
        osc.start(now)
        osc.stop(now + dur + 1.5)
      }
    }

    // Soaring cyber-noir brass/neon lead tone on every second chord for Brass Swell & Neon Drive
    if (
      (mv.pulseMode === 'brass-swell' || mv.pulseMode === 'neon-drive') &&
      this.chordIndex % 2 === 0 &&
      this.delayInput
    ) {
      const leadOsc = ctx.createOscillator()
      leadOsc.type = mv.pulseMode === 'brass-swell' ? 'sawtooth' : 'triangle'
      leadOsc.frequency.setValueAtTime(chord.lead * 0.985, now + 0.6)
      leadOsc.frequency.exponentialRampToValueAtTime(chord.lead, now + 1.15)

      const leadFilter = ctx.createBiquadFilter()
      leadFilter.type = 'lowpass'
      leadFilter.frequency.setValueAtTime(1450, now + 0.6)

      const leadGain = ctx.createGain()
      leadGain.gain.setValueAtTime(0.0001, now + 0.6)
      leadGain.gain.linearRampToValueAtTime(0.042, now + 1.4)
      leadGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.6)

      leadOsc.connect(leadFilter)
      leadFilter.connect(leadGain)
      leadGain.connect(this.delayInput)
      leadOsc.start(now + 0.6)
      leadOsc.stop(now + dur + 0.7)
    }
  }

  private triggerStep() {
    const ctx = this.ctx
    const delayInput = this.delayInput
    if (!ctx || !delayInput) return

    const mv = MOVEMENTS[this.movementIndex]
    const chord = mv.chords[this.chordIndex]
    const step = this.stepCount
    this.stepCount += 1

    const now = ctx.currentTime

    // 1. Rhythmic rolling synthwave bass pulse & soft analog heartbeat on driving movements
    if (mv.pulseMode === 'rolling-synthwave' || mv.pulseMode === 'neon-drive') {
      const bassBus = this.padBus ?? delayInput
      const octaveMult = mv.pulseMode === 'neon-drive' && step % 2 === 1 ? 2 : 1
      const pulseOsc = ctx.createOscillator()
      pulseOsc.type = 'sawtooth'
      pulseOsc.frequency.setValueAtTime(chord.bass * octaveMult, now)

      const pulseFilter = ctx.createBiquadFilter()
      pulseFilter.type = 'lowpass'
      pulseFilter.frequency.setValueAtTime(mv.pulseMode === 'neon-drive' ? 420 : 340, now)
      pulseFilter.frequency.exponentialRampToValueAtTime(135, now + 0.24)

      const pulseEnv = ctx.createGain()
      pulseEnv.gain.setValueAtTime(0.0001, now)
      pulseEnv.gain.linearRampToValueAtTime(0.11, now + 0.015)
      pulseEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.26)

      pulseOsc.connect(pulseFilter)
      pulseFilter.connect(pulseEnv)
      pulseEnv.connect(bassBus)
      pulseOsc.start(now)
      pulseOsc.stop(now + 0.28)

      // Soft warm analog kick thump every 4 steps
      if (step % 4 === 0 && this.masterGain) {
        const kick = ctx.createOscillator()
        kick.type = 'sine'
        kick.frequency.setValueAtTime(92, now)
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.14)

        const kickEnv = ctx.createGain()
        kickEnv.gain.setValueAtTime(0.0001, now)
        kickEnv.gain.linearRampToValueAtTime(0.14, now + 0.008)
        kickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)

        kick.connect(kickEnv)
        kickEnv.connect(this.masterGain)
        kick.start(now)
        kick.stop(now + 0.24)
      }

      // Micro rhythmic tick on off-beats
      if (step % 4 === 2 && this.hatNoiseBuffer && this.masterGain) {
        const hatSrc = ctx.createBufferSource()
        hatSrc.buffer = this.hatNoiseBuffer
        const hp = ctx.createBiquadFilter()
        hp.type = 'highpass'
        hp.frequency.setValueAtTime(7600, now)
        const hatEnv = ctx.createGain()
        hatEnv.gain.setValueAtTime(0.016, now)
        hatEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.025)
        hatSrc.connect(hp)
        hp.connect(hatEnv)
        hatEnv.connect(this.masterGain)
        hatSrc.start(now)
      }
    }

    // 2. Melodic neon arpeggio / bell chime (sparse steps leave cinematic breathing room)
    const shouldPlayArp =
      mv.pulseMode === 'gentle-bass'
        ? step % 2 === 0 && step % 14 !== 0
        : mv.pulseMode === 'brass-swell'
          ? step % 2 === 0 || step % 5 === 0
          : step % 2 === 0 && step % 10 !== 0

    if (!shouldPlayArp) return

    const freq = chord.arp[step % chord.arp.length]
    const osc = ctx.createOscillator()
    osc.type = mv.pulseMode === 'rolling-synthwave' ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(freq, now)

    const shimmer = ctx.createOscillator()
    shimmer.type = 'sine'
    shimmer.frequency.setValueAtTime(freq * 2, now)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(mv.pulseMode === 'brass-swell' ? 0.062 : 0.072, now + 0.035)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.3)

    const shimmerGain = ctx.createGain()
    shimmerGain.gain.setValueAtTime(mv.pulseMode === 'neon-drive' ? 0.34 : 0.25, now)

    osc.connect(env)
    shimmer.connect(shimmerGain)
    shimmerGain.connect(env)
    env.connect(delayInput)

    osc.start(now)
    shimmer.start(now)
    osc.stop(now + 1.4)
    shimmer.stop(now + 1.4)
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
    this.filter = null
    this.lfo = null
    this.lfoAmt = null
    this.delayNode = null
    this.delayFeedback = null
    this.hatNoiseBuffer = null
    this.active = false
    this.emit()

    try {
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now)
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.65)
      window.setTimeout(() => {
        ctx.close().catch(() => {})
      }, 750)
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
