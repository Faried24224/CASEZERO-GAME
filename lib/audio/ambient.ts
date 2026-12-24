'use client'

/**
 * $0 Web Audio ambient neon soundscape generator.
 * Synthesizes a warm cyber-noir neon transformer hum, subtle electric ballast
 * harmonics, and gentle tube-buzz modulation directly in the browser with zero
 * rain noise, external audio files, or API calls.
 */
class AmbientNeonEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private nodes: AudioNode[] = []
  private oscillators: OscillatorNode[] = []
  private active = false

  get isPlaying(): boolean {
    return this.active
  }

  start(): boolean {
    if (this.active) return true
    if (typeof window === 'undefined') return false
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return false

      const ctx = new AudioCtx()
      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, ctx.currentTime)
      master.gain.exponentialRampToValueAtTime(0.095, ctx.currentTime + 1.1)
      master.connect(ctx.destination)

      // Gentle master lowpass so the neon buzz stays warm and atmospheric, never harsh
      const toneFilter = ctx.createBiquadFilter()
      toneFilter.type = 'lowpass'
      toneFilter.frequency.setValueAtTime(420, ctx.currentTime)
      toneFilter.Q.setValueAtTime(1.1, ctx.currentTime)
      toneFilter.connect(master)

      // Slow breathing LFO that softly modulates filter warmth (subtle glowing-tube pulse)
      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.setValueAtTime(0.16, ctx.currentTime)

      const lfoFilterGain = ctx.createGain()
      lfoFilterGain.gain.setValueAtTime(90, ctx.currentTime)
      lfo.connect(lfoFilterGain)
      lfoFilterGain.connect(toneFilter.frequency)

      // Core 60 Hz neon transformer fundamental
      const baseOsc = ctx.createOscillator()
      baseOsc.type = 'sine'
      baseOsc.frequency.setValueAtTime(60, ctx.currentTime)
      const baseGain = ctx.createGain()
      baseGain.gain.setValueAtTime(0.42, ctx.currentTime)
      baseOsc.connect(baseGain)
      baseGain.connect(toneFilter)

      // Slightly detuned 120 Hz + 120.7 Hz electric ballast pair for authentic stereo-like shimmer
      const harmA = ctx.createOscillator()
      harmA.type = 'triangle'
      harmA.frequency.setValueAtTime(120, ctx.currentTime)
      const harmAGain = ctx.createGain()
      harmAGain.gain.setValueAtTime(0.18, ctx.currentTime)
      harmA.connect(harmAGain)
      harmAGain.connect(toneFilter)

      const harmB = ctx.createOscillator()
      harmB.type = 'sawtooth'
      harmB.frequency.setValueAtTime(120.65, ctx.currentTime)
      const harmBGain = ctx.createGain()
      harmBGain.gain.setValueAtTime(0.065, ctx.currentTime)
      harmB.connect(harmBGain)
      harmBGain.connect(toneFilter)

      // Faint high glass-tube electric resonance (bandpassed 240 Hz harmonic, gentle flicker)
      const buzzOsc = ctx.createOscillator()
      buzzOsc.type = 'sawtooth'
      buzzOsc.frequency.setValueAtTime(240, ctx.currentTime)

      const buzzFilter = ctx.createBiquadFilter()
      buzzFilter.type = 'bandpass'
      buzzFilter.frequency.setValueAtTime(240, ctx.currentTime)
      buzzFilter.Q.setValueAtTime(4.5, ctx.currentTime)

      const buzzGain = ctx.createGain()
      buzzGain.gain.setValueAtTime(0.04, ctx.currentTime)

      // Subtle second LFO for delicate tube flicker intensity
      const flickerLfo = ctx.createOscillator()
      flickerLfo.type = 'sine'
      flickerLfo.frequency.setValueAtTime(2.4, ctx.currentTime)
      const flickerGain = ctx.createGain()
      flickerGain.gain.setValueAtTime(0.015, ctx.currentTime)
      flickerLfo.connect(flickerGain)
      flickerGain.connect(buzzGain.gain)

      buzzOsc.connect(buzzFilter)
      buzzFilter.connect(buzzGain)
      buzzGain.connect(master)

      const oscs = [lfo, flickerLfo, baseOsc, harmA, harmB, buzzOsc]
      for (const osc of oscs) osc.start()

      this.ctx = ctx
      this.masterGain = master
      this.oscillators = oscs
      this.nodes = [toneFilter, lfoFilterGain, baseGain, harmAGain, harmBGain, buzzFilter, buzzGain, flickerGain]
      this.active = true
      return true
    } catch {
      this.active = false
      return false
    }
  }

  stop() {
    if (!this.active || !this.ctx || !this.masterGain) {
      this.active = false
      return
    }
    const ctx = this.ctx
    const master = this.masterGain
    const oscs = this.oscillators

    this.ctx = null
    this.masterGain = null
    this.oscillators = []
    this.nodes = []
    this.active = false

    try {
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now)
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
      window.setTimeout(() => {
        try {
          for (const osc of oscs) osc.stop()
          ctx.close().catch(() => {})
        } catch {
          // ignore
        }
      }, 600)
    } catch {
      // ignore
    }
  }

  toggle(): boolean {
    if (this.active) {
      this.stop()
      return false
    }
    return this.start()
  }
}

export const ambientNoir = new AmbientNeonEngine()
