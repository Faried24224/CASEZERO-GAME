'use client'

/**
 * $0 Web Audio ambient soundscape generator.
 * Synthesizes soft cyber-noir filtered rain noise and a subtle low neon hum
 * directly in the browser with zero external audio files or API calls.
 */
class AmbientNoirEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private noiseSource: AudioBufferSourceNode | null = null
  private humOsc: OscillatorNode | null = null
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
      master.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 1.2)
      master.connect(ctx.destination)

      // Soft pink-ish rain bed via looped white noise through a lowpass + highpass filter
      const bufferSize = ctx.sampleRate * 3
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      let b0 = 0
      let b1 = 0
      let b2 = 0
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1
        b0 = 0.997 * b0 + white * 0.029
        b1 = 0.985 * b1 + white * 0.032
        b2 = 0.95 * b2 + white * 0.048
        data[i] = (b0 + b1 + b2 + white * 0.012) * 0.65
      }

      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      noise.loop = true

      const rainFilter = ctx.createBiquadFilter()
      rainFilter.type = 'bandpass'
      rainFilter.frequency.setValueAtTime(900, ctx.currentTime)
      rainFilter.Q.setValueAtTime(0.55, ctx.currentTime)

      const rainGain = ctx.createGain()
      rainGain.gain.setValueAtTime(0.45, ctx.currentTime)

      noise.connect(rainFilter)
      rainFilter.connect(rainGain)
      rainGain.connect(master)
      noise.start()

      // Subtle distant neon hum (gentle warm sine)
      const hum = ctx.createOscillator()
      hum.type = 'sine'
      hum.frequency.setValueAtTime(60, ctx.currentTime)

      const humGain = ctx.createGain()
      humGain.gain.setValueAtTime(0.035, ctx.currentTime)

      hum.connect(humGain)
      humGain.connect(master)
      hum.start()

      this.ctx = ctx
      this.masterGain = master
      this.noiseSource = noise
      this.humOsc = hum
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
    const noise = this.noiseSource
    const hum = this.humOsc

    this.ctx = null
    this.masterGain = null
    this.noiseSource = null
    this.humOsc = null
    this.active = false

    try {
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now)
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
      window.setTimeout(() => {
        try {
          noise?.stop()
          hum?.stop()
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

export const ambientNoir = new AmbientNoirEngine()
