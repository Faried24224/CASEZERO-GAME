export type UiClickVariant = 'button' | 'section'

const STORAGE_KEY = 'casezero:ui-sfx:v1'
const MIN_GAP_MS = 35

let sharedCtx: AudioContext | null = null
let noiseBuffer: AudioBuffer | null = null
let lastPlayedAt = 0

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    if (!sharedCtx || sharedCtx.state === 'closed') {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      sharedCtx = new Ctor()
      noiseBuffer = null
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {})
    }
    return sharedCtx
  } catch {
    return null
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.03))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    // Fast exponential decay shapes a clean micro-switch transient without hiss
    const env = Math.pow(1 - i / length, 3.2)
    data[i] = (Math.random() * 2 - 1) * env
  }
  noiseBuffer = buffer
  return buffer
}

export function isUiSfxEnabled(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true
  }
}

export function setUiSfxEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off')
  } catch {
    // ignore storage errors
  }
}

/**
 * Plays a short, subtle tactile Web Audio click for buttons and selectable UI sections.
 * Uses a single shared AudioContext so rapid navigation never hits browser limits.
 */
export function playUiClick(variant: UiClickVariant = 'button'): void {
  if (typeof window === 'undefined' || !isUiSfxEnabled()) return
  const nowMs = performance.now()
  if (nowMs - lastPlayedAt < MIN_GAP_MS) return
  lastPlayedAt = nowMs

  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const t = ctx.currentTime

    // 1. Short filtered micro-switch transient
    const noise = ctx.createBufferSource()
    noise.buffer = getNoiseBuffer(ctx)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(variant === 'button' ? 2400 : 1250, t)
    filter.Q.setValueAtTime(variant === 'button' ? 2.2 : 1.6, t)

    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(variant === 'button' ? 0.085 : 0.06, t)
    noiseGain.gain.exponentialRampToValueAtTime(0.0008, t + (variant === 'button' ? 0.022 : 0.028))

    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noise.start(t)
    noise.stop(t + 0.03)

    // 2. Subtle pitched detent tone for crisp console feel
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = variant === 'button' ? 'sine' : 'triangle'
    if (variant === 'button') {
      osc.frequency.setValueAtTime(1280, t)
      osc.frequency.exponentialRampToValueAtTime(560, t + 0.028)
      oscGain.gain.setValueAtTime(0.042, t)
      oscGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.032)
    } else {
      osc.frequency.setValueAtTime(640, t)
      osc.frequency.exponentialRampToValueAtTime(300, t + 0.038)
      oscGain.gain.setValueAtTime(0.048, t)
      oscGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.042)
    }

    osc.connect(oscGain)
    oscGain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.046)
  } catch {
    // Ignore autoplay or audio device restrictions
  }
}
