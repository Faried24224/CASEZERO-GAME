export type TapeAcousticProfile = 'broadcast' | 'tape' | 'relay'

type FxCueKind = 'tune' | 'static-burst' | 'carrier-hum' | 'dropout' | 'squelch' | 'tape-click'

type ProfileParams = {
  highpassHz: number
  lowpassHz: number
  midPeakHz: number
  midPeakGainDb: number
  midPeakQ: number
  drive: number
  masterGain: number
  noiseLevel: number
  noiseFilterHz: number
  noiseQ: number
  humLevel: number
  humHz: number
  wowDepthSec: number
  wowRateHz: number
  slapbackMs: number
  slapbackMix: number
  label: string
}

export const TAPE_ACOUSTIC_PROFILES: Record<TapeAcousticProfile, ProfileParams> = {
  broadcast: {
    highpassHz: 340,
    lowpassHz: 2950,
    midPeakHz: 1550,
    midPeakGainDb: 3.5,
    midPeakQ: 1.1,
    drive: 18,
    masterGain: 0.72,
    noiseLevel: 0.042,
    noiseFilterHz: 2400,
    noiseQ: 0.65,
    humLevel: 0.016,
    humHz: 60,
    wowDepthSec: 0.00018,
    wowRateHz: 0.9,
    slapbackMs: 18,
    slapbackMix: 0.07,
    label: 'FM Broadcast Feed',
  },
  tape: {
    highpassHz: 270,
    lowpassHz: 3350,
    midPeakHz: 1200,
    midPeakGainDb: 2.2,
    midPeakQ: 0.9,
    drive: 14,
    masterGain: 0.68,
    noiseLevel: 0.032,
    noiseFilterHz: 2100,
    noiseQ: 0.55,
    humLevel: 0.009,
    humHz: 60,
    wowDepthSec: 0.00042,
    wowRateHz: 1.45,
    slapbackMs: 28,
    slapbackMix: 0.11,
    label: 'Analog Magnetic Tape',
  },
  relay: {
    highpassHz: 420,
    lowpassHz: 2600,
    midPeakHz: 1800,
    midPeakGainDb: 4.5,
    midPeakQ: 1.4,
    drive: 24,
    masterGain: 0.7,
    noiseLevel: 0.038,
    noiseFilterHz: 1950,
    noiseQ: 0.95,
    humLevel: 0.018,
    humHz: 120,
    wowDepthSec: 0.0001,
    wowRateHz: 0.6,
    slapbackMs: 14,
    slapbackMix: 0.06,
    label: 'Transit Relay Intercom',
  },
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 1024
  const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT)
  const curve = new Float32Array(buffer)
  const k = Math.max(1, amount)
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1
    curve[i] = ((1 + k / 100) * x) / (1 + (k / 100) * Math.abs(x))
  }
  return curve
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 3): AudioBuffer {
  const sampleRate = ctx.sampleRate
  const length = Math.floor(sampleRate * durationSec)
  const buffer = ctx.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)
  // Soft pink-ish noise so static hiss feels warm & analog instead of harsh digital white noise
  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    b0 = 0.997 * b0 + white * 0.029
    b1 = 0.985 * b1 + white * 0.032
    b2 = 0.95 * b2 + white * 0.048
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.45))
  }
  return buffer
}

/**
 * Real-time Web Audio acoustic engine for Case Zero recordings, FM broadcasts,
 * magnetic tapes, and transit relay buffers. Keeps speech intelligible while
 * giving each medium unmistakably authentic lo-fi / distant playback acoustics
 * instead of dry in-person studio audio.
 */
export class TapeDeckEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private voiceBus: GainNode | null = null
  private noiseSource: AudioBufferSourceNode | null = null
  private noiseGain: GainNode | null = null
  private humOsc: OscillatorNode | null = null
  private humGain: GainNode | null = null
  private activeSource: AudioBufferSourceNode | null = null
  private wowOsc: OscillatorNode | null = null
  private phaseOsc: OscillatorNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private decodedCache = new Map<string, AudioBuffer>()
  private activeProfile: TapeAcousticProfile | null = null
  private running = false

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.noiseBuffer = createNoiseBuffer(this.ctx, 3)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  /**
   * Starts the continuous background bed (radio hiss, carrier hum, analog EQ bus)
   * matching the requested recording medium.
   */
  startSession(profile: TapeAcousticProfile, reversed = false) {
    this.stopSession()
    const ctx = this.ensureContext()
    if (!ctx) return

    const params = TAPE_ACOUSTIC_PROFILES[profile]
    this.activeProfile = profile
    this.running = true

    // Master output bus with gentle limiter/compressor so broadcasts feel "pushed" & even
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, ctx.currentTime)
    master.gain.linearRampToValueAtTime(
      reversed ? params.masterGain * 0.92 : params.masterGain,
      ctx.currentTime + 0.08,
    )

    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -24
    compressor.knee.value = 18
    compressor.ratio.value = profile === 'broadcast' ? 5.5 : 4.2
    compressor.attack.value = 0.006
    compressor.release.value = 0.16

    compressor.connect(master)
    master.connect(ctx.destination)
    this.masterGain = master

    // Voice processing chain: Highpass -> Mid presence -> Lowpass -> Soft saturation -> Wow/Flutter -> Slapback
    const voiceBus = ctx.createGain()
    voiceBus.gain.value = reversed ? 0.86 : 0.94

    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = reversed ? params.highpassHz + 120 : params.highpassHz
    hp.Q.value = 0.8

    const mid = ctx.createBiquadFilter()
    mid.type = 'peaking'
    mid.frequency.value = params.midPeakHz
    mid.Q.value = params.midPeakQ
    mid.gain.value = params.midPeakGainDb

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = reversed ? Math.max(1900, params.lowpassHz - 650) : params.lowpassHz
    lp.Q.value = 0.75

    const shaper = ctx.createWaveShaper()
    shaper.curve = makeDistortionCurve(reversed ? params.drive + 10 : params.drive)
    shaper.oversample = '2x'

    // Subtle analog wow & flutter via modulated tiny delay
    const flutterDelay = ctx.createDelay(0.05)
    flutterDelay.delayTime.value = 0.008
    const wowOsc = ctx.createOscillator()
    const wowGain = ctx.createGain()
    wowOsc.type = 'sine'
    wowOsc.frequency.value = reversed ? params.wowRateHz * 1.4 : params.wowRateHz
    wowGain.gain.value = reversed ? params.wowDepthSec * 1.6 : params.wowDepthSec
    wowOsc.connect(wowGain)
    wowGain.connect(flutterDelay.delayTime)
    wowOsc.start()
    this.wowOsc = wowOsc

    voiceBus.connect(hp)
    hp.connect(mid)
    mid.connect(lp)
    lp.connect(shaper)
    shaper.connect(flutterDelay)

    // Optional phase-sweep notch filter in reversed mode for eerie sub-track isolation
    let postVoiceNode: AudioNode = flutterDelay
    if (reversed) {
      const notch = ctx.createBiquadFilter()
      notch.type = 'notch'
      notch.frequency.value = 980
      notch.Q.value = 2.6
      const phaseOsc = ctx.createOscillator()
      const phaseGain = ctx.createGain()
      phaseOsc.type = 'triangle'
      phaseOsc.frequency.value = 0.35
      phaseGain.gain.value = 420
      phaseOsc.connect(phaseGain)
      phaseGain.connect(notch.frequency)
      phaseOsc.start()
      this.phaseOsc = phaseOsc
      flutterDelay.connect(notch)
      postVoiceNode = notch
    }

    // Dry path
    postVoiceNode.connect(compressor)

    // Tiny speaker/room slapback reflection so it sounds played back from a speaker/recorder
    const slap = ctx.createDelay(0.1)
    slap.delayTime.value = params.slapbackMs / 1000
    const slapGain = ctx.createGain()
    slapGain.gain.value = params.slapbackMix
    postVoiceNode.connect(slap)
    slap.connect(slapGain)
    slapGain.connect(compressor)

    this.voiceBus = voiceBus

    // Continuous filtered analog hiss / static bed
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      noise.loop = true
      const noiseFilter = ctx.createBiquadFilter()
      noiseFilter.type = 'bandpass'
      noiseFilter.frequency.value = reversed ? params.noiseFilterHz - 350 : params.noiseFilterHz
      noiseFilter.Q.value = params.noiseQ
      const nGain = ctx.createGain()
      const targetNoise = reversed ? params.noiseLevel * 1.45 : params.noiseLevel
      nGain.gain.setValueAtTime(0.0001, ctx.currentTime)
      nGain.gain.linearRampToValueAtTime(targetNoise, ctx.currentTime + 0.14)

      noise.connect(noiseFilter)
      noiseFilter.connect(nGain)
      nGain.connect(master)
      noise.start()
      this.noiseSource = noise
      this.noiseGain = nGain
    }

    // Faint mains / carrier hum
    const humOsc = ctx.createOscillator()
    humOsc.type = profile === 'relay' ? 'sawtooth' : 'sine'
    humOsc.frequency.value = reversed ? params.humHz * 1.25 : params.humHz
    const humFilter = ctx.createBiquadFilter()
    humFilter.type = 'lowpass'
    humFilter.frequency.value = 260
    const hGain = ctx.createGain()
    const targetHum = reversed ? params.humLevel * 1.5 : params.humLevel
    hGain.gain.setValueAtTime(0.0001, ctx.currentTime)
    hGain.gain.linearRampToValueAtTime(targetHum, ctx.currentTime + 0.18)

    humOsc.connect(humFilter)
    humFilter.connect(hGain)
    hGain.connect(master)
    humOsc.start()
    this.humOsc = humOsc
    this.humGain = hGain

    // Authentic opening cue for medium
    if (profile === 'broadcast') {
      this.playFxCue('tune', 0.34)
    } else if (profile === 'relay') {
      this.playFxCue('squelch', 0.18)
    } else {
      this.playFxCue('tape-click', 0.14)
    }
  }

  /**
   * Plays a brief authentic FX cue (static burst, tuning sweep, squelch chirp,
   * carrier hum, dropout click) directly inside the active recording bed.
   */
  playFxCue(kind: FxCueKind, durationSec = 0.55): Promise<void> {
    const ctx = this.ctx
    const master = this.masterGain
    if (!ctx || !master || !this.running) return Promise.resolve()

    const now = ctx.currentTime
    if (kind === 'tune' || kind === 'static-burst') {
      if (!this.noiseBuffer) return Promise.resolve()
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(kind === 'tune' ? 900 : 2100, now)
      bp.frequency.exponentialRampToValueAtTime(kind === 'tune' ? 2800 : 1200, now + durationSec)
      bp.Q.value = kind === 'tune' ? 2.4 : 1.1
      const g = ctx.createGain()
      const peak = kind === 'tune' ? 0.08 : 0.11
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(peak, now + 0.04)
      g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)
      src.connect(bp)
      bp.connect(g)
      g.connect(master)
      src.start(now)
      src.stop(now + durationSec + 0.04)

      if (kind === 'tune') {
        const whistle = ctx.createOscillator()
        const wg = ctx.createGain()
        whistle.type = 'sine'
        whistle.frequency.setValueAtTime(1650, now)
        whistle.frequency.exponentialRampToValueAtTime(1020, now + durationSec * 0.8)
        wg.gain.setValueAtTime(0.0001, now)
        wg.gain.linearRampToValueAtTime(0.018, now + 0.05)
        wg.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)
        whistle.connect(wg)
        wg.connect(master)
        whistle.start(now)
        whistle.stop(now + durationSec + 0.02)
      }
    } else if (kind === 'carrier-hum') {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(92, now)
      osc.frequency.linearRampToValueAtTime(84, now + durationSec)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(0.09, now + 0.12)
      g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)
      osc.connect(g)
      g.connect(master)
      osc.start(now)
      osc.stop(now + durationSec + 0.03)
    } else if (kind === 'squelch') {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(1920, now)
      osc.frequency.setValueAtTime(1480, now + 0.05)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(0.04, now + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.16, durationSec))
      osc.connect(g)
      g.connect(master)
      osc.start(now)
      osc.stop(now + Math.min(0.18, durationSec))
    } else {
      // tape-click / dropout
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(kind === 'dropout' ? 140 : 185, now)
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.08)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(0.08, now + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
      osc.connect(g)
      g.connect(master)
      osc.start(now)
      osc.stop(now + 0.1)
    }

    return new Promise((resolve) => {
      window.setTimeout(resolve, Math.max(80, Math.round(durationSec * 1000)))
    })
  }

  /**
   * Decodes and plays a same-origin WAV ObjectURL through the active radio/tape
   * acoustic bus. Returns true if playback completed normally, false if stopped or failed.
   */
  async playProcessedUrl(objectUrl: string, signal?: AbortSignal): Promise<boolean> {
    const ctx = this.ctx
    const voiceBus = this.voiceBus
    if (!ctx || !voiceBus || !this.running || signal?.aborted) return false

    try {
      let decoded = this.decodedCache.get(objectUrl)
      if (!decoded) {
        const res = await fetch(objectUrl, { signal })
        const arr = await res.arrayBuffer()
        if (signal?.aborted || !this.running) return false
        decoded = await ctx.decodeAudioData(arr.slice(0))
        if (this.decodedCache.size >= 40) {
          const oldest = this.decodedCache.keys().next().value
          if (typeof oldest === 'string') this.decodedCache.delete(oldest)
        }
        this.decodedCache.set(objectUrl, decoded)
      }

      if (signal?.aborted || !this.running) return false

      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {})
      }

      this.stopActiveVoice()

      return await new Promise<boolean>((resolve) => {
        let settled = false
        const src = ctx.createBufferSource()
        src.buffer = decoded
        // Tiny analog pitch drift on magnetic tape for realism without altering voice identity
        src.playbackRate.value = this.activeProfile === 'tape' ? 0.992 : 1.0
        src.connect(voiceBus)
        this.activeSource = src

        const settle = (ok: boolean) => {
          if (settled) return
          settled = true
          if (this.activeSource === src) this.activeSource = null
          signal?.removeEventListener('abort', onAbort)
          resolve(ok)
        }

        const onAbort = () => {
          try {
            src.stop()
          } catch {
            // already stopped
          }
          settle(false)
        }

        src.onended = () => settle(true)
        signal?.addEventListener('abort', onAbort, { once: true })
        src.start(0)
      })
    } catch {
      return false
    }
  }

  private stopActiveVoice() {
    if (this.activeSource) {
      this.activeSource.onended = null
      try {
        this.activeSource.stop()
      } catch {
        // ignore if already ended
      }
      this.activeSource = null
    }
  }

  stopSession() {
    this.running = false
    this.activeProfile = null
    this.stopActiveVoice()

    const ctx = this.ctx
    if (this.masterGain && ctx) {
      try {
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime)
        this.masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.025)
      } catch {
        // ignore
      }
    }

    const cleanupNodes = (
      noise: AudioBufferSourceNode | null,
      hum: OscillatorNode | null,
      wow: OscillatorNode | null,
      phase: OscillatorNode | null,
      master: GainNode | null,
    ) => {
      try {
        noise?.stop()
      } catch {}
      try {
        hum?.stop()
      } catch {}
      try {
        wow?.stop()
      } catch {}
      try {
        phase?.stop()
      } catch {}
      try {
        master?.disconnect()
      } catch {}
    }

    const noise = this.noiseSource
    const hum = this.humOsc
    const wow = this.wowOsc
    const phase = this.phaseOsc
    const master = this.masterGain

    this.noiseSource = null
    this.noiseGain = null
    this.humOsc = null
    this.humGain = null
    this.wowOsc = null
    this.phaseOsc = null
    this.voiceBus = null
    this.masterGain = null

    if (noise || hum || wow || phase || master) {
      window.setTimeout(() => cleanupNodes(noise, hum, wow, phase, master), 90)
    }
  }

  dispose() {
    this.stopSession()
    this.decodedCache.clear()
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
    this.noiseBuffer = null
  }
}

export function getTapeProfileLabel(profile: TapeAcousticProfile, reversed = false): string {
  const base = TAPE_ACOUSTIC_PROFILES[profile].label
  return reversed ? `${base} · Reversed` : base
}
