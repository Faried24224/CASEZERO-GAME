'use client'

/**
 * $0 Web Audio cyber-noir neon ambient music generator.
 * Plays a slow, evolving synthwave-inspired atmosphere directly in the browser:
 *  - Warm minor-9 analog pad cycling through a 4-chord neon progression
 *  - Deep breathing sub-bass foundation
 *  - Shimmering electric arpeggio bell notes echoed through a damped stereo-feel delay
 *  - Soft high glass-tube pulse underneath
 * Zero external audio files, zero API calls, zero rain hiss.
 */

// Frequencies (Hz) for a moody cyber-noir progression: Dm9 -> Bbmaj7 -> Gm9 -> A7sus4
const CHORDS: Array<{ bass: number; pad: number[]; arp: number[] }> = [
  {
    bass: 73.42, // D2
    pad: [146.83, 174.61, 220.0, 261.63, 329.63], // D3 F3 A3 C4 E4
    arp: [293.66, 349.23, 440.0, 523.25, 659.25, 440.0],
  },
  {
    bass: 58.27, // Bb1
    pad: [116.54, 174.61, 220.0, 293.66], // Bb2 F3 A3 D4
    arp: [233.08, 349.23, 440.0, 587.33, 440.0, 349.23],
  },
  {
    bass: 98.0, // G2
    pad: [196.0, 233.08, 293.66, 349.23, 440.0], // G3 Bb3 D4 F4 A4
    arp: [392.0, 466.16, 587.33, 698.46, 587.33, 466.16],
  },
  {
    bass: 55.0, // A1
    pad: [110.0, 164.81, 196.0, 293.66], // A2 E3 G3 D4
    arp: [220.0, 329.63, 392.0, 587.33, 493.88, 329.63],
  },
]

const CHORD_DURATION_MS = 7200
const ARP_INTERVAL_MS = 900
const AMBIENT_PREF_KEY = 'casezero:ambient:v1'

type AmbientListener = (playing: boolean) => void

class AmbientNeonMusicEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private padBus: GainNode | null = null
  private delayInput: GainNode | null = null
  private filter: BiquadFilterNode | null = null
  private chordTimer: number | null = null
  private arpTimer: number | null = null
  private chordIndex = 0
  private arpIndex = 0
  private active = false
  private listeners = new Set<AmbientListener>()

  get isPlaying(): boolean {
    return this.active
  }

  subscribe(listener: AmbientListener): () => void {
    this.listeners.add(listener)
    listener(this.active)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit() {
    for (const listener of this.listeners) {
      listener(this.active)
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

      // Master output with gentle limiter-like headroom
      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, ctx.currentTime)
      master.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 1.4)
      master.connect(ctx.destination)

      // Lush warm lowpass filter slowly breathed by an LFO
      const padFilter = ctx.createBiquadFilter()
      padFilter.type = 'lowpass'
      padFilter.frequency.setValueAtTime(680, ctx.currentTime)
      padFilter.Q.setValueAtTime(1.4, ctx.currentTime)

      const padBus = ctx.createGain()
      padBus.gain.setValueAtTime(0.55, ctx.currentTime)
      padBus.connect(padFilter)
      padFilter.connect(master)

      // Slow breathing filter sweep across chords
      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.setValueAtTime(0.09, ctx.currentTime)
      const lfoAmt = ctx.createGain()
      lfoAmt.gain.setValueAtTime(220, ctx.currentTime)
      lfo.connect(lfoAmt)
      lfoAmt.connect(padFilter.frequency)
      lfo.start()

      // Ambient feedback delay bus for the shimmering neon arpeggio
      const delayInput = ctx.createGain()
      delayInput.gain.setValueAtTime(0.85, ctx.currentTime)

      const delayNode = ctx.createDelay(1.2)
      delayNode.delayTime.setValueAtTime(0.45, ctx.currentTime)

      const delayFilter = ctx.createBiquadFilter()
      delayFilter.type = 'lowpass'
      delayFilter.frequency.setValueAtTime(1900, ctx.currentTime)

      const feedback = ctx.createGain()
      feedback.gain.setValueAtTime(0.42, ctx.currentTime)

      const wetGain = ctx.createGain()
      wetGain.gain.setValueAtTime(0.45, ctx.currentTime)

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
      this.chordIndex = 0
      this.arpIndex = 0
      this.active = true
      if (fromGesture) this.savePreference(true)
      this.emit()

      // Launch initial chord + arpeggio immediately
      this.triggerChord()
      this.triggerArpNote()

      this.chordTimer = window.setInterval(() => {
        if (!this.active) return
        this.chordIndex = (this.chordIndex + 1) % CHORDS.length
        this.triggerChord()
      }, CHORD_DURATION_MS)

      this.arpTimer = window.setInterval(() => {
        if (!this.active) return
        this.triggerArpNote()
      }, ARP_INTERVAL_MS)

      return true
    } catch {
      this.active = false
      this.emit()
      return false
    }
  }

  private triggerChord() {
    const ctx = this.ctx
    const padBus = this.padBus
    if (!ctx || !padBus) return

    const chord = CHORDS[this.chordIndex]
    const now = ctx.currentTime
    const dur = CHORD_DURATION_MS / 1000

    // Deep warm analog sub-bass tone
    const bassOsc = ctx.createOscillator()
    bassOsc.type = 'sine'
    bassOsc.frequency.setValueAtTime(chord.bass, now)
    const bassGain = ctx.createGain()
    bassGain.gain.setValueAtTime(0.0001, now)
    bassGain.gain.linearRampToValueAtTime(0.32, now + 1.4)
    bassGain.gain.setValueAtTime(0.28, now + dur - 1.2)
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 1.2)
    bassOsc.connect(bassGain)
    bassGain.connect(padBus)
    bassOsc.start(now)
    bassOsc.stop(now + dur + 1.3)

    // Slightly detuned dual-oscillator analog synth pad voices for lush chorus width
    for (const freq of chord.pad) {
      for (const detune of [-7, 7]) {
        const osc = ctx.createOscillator()
        osc.type = detune < 0 ? 'triangle' : 'sawtooth'
        osc.frequency.setValueAtTime(freq, now)
        osc.detune.setValueAtTime(detune, now)

        const voiceGain = ctx.createGain()
        const peak = detune < 0 ? 0.068 : 0.022
        voiceGain.gain.setValueAtTime(0.0001, now)
        voiceGain.gain.linearRampToValueAtTime(peak, now + 1.8)
        voiceGain.gain.setValueAtTime(peak * 0.85, now + dur - 1.5)
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 1.4)

        osc.connect(voiceGain)
        voiceGain.connect(padBus)
        osc.start(now)
        osc.stop(now + dur + 1.5)
      }
    }
  }

  private triggerArpNote() {
    const ctx = this.ctx
    const delayInput = this.delayInput
    if (!ctx || !delayInput) return

    const chord = CHORDS[this.chordIndex]
    const freq = chord.arp[this.arpIndex % chord.arp.length]
    this.arpIndex = (this.arpIndex + 1) % chord.arp.length

    // Skip occasional step slightly for organic, cinematic breathing room
    if (this.arpIndex % 7 === 0) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, now)

    // Soft glass harmonic overtone
    const shimmer = ctx.createOscillator()
    shimmer.type = 'sine'
    shimmer.frequency.setValueAtTime(freq * 2, now)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.075, now + 0.04)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.35)

    const shimmerGain = ctx.createGain()
    shimmerGain.gain.setValueAtTime(0.28, now)

    osc.connect(env)
    shimmer.connect(shimmerGain)
    shimmerGain.connect(env)
    env.connect(delayInput)

    osc.start(now)
    shimmer.start(now)
    osc.stop(now + 1.45)
    shimmer.stop(now + 1.45)
  }

  stop(persist = true) {
    if (persist) this.savePreference(false)
    if (!this.active || !this.ctx || !this.masterGain) {
      this.active = false
      this.emit()
      return
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer)
      this.chordTimer = null
    }
    if (this.arpTimer !== null) {
      window.clearInterval(this.arpTimer)
      this.arpTimer = null
    }

    const ctx = this.ctx
    const master = this.masterGain

    this.ctx = null
    this.masterGain = null
    this.padBus = null
    this.delayInput = null
    this.filter = null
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
