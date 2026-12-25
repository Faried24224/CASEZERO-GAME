'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, SkipForward, Zap, ZapOff } from 'lucide-react'
import { ambientNoir, type AmbientSnapshot } from '@/lib/audio/ambient'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'

const IMG_W = 1376
const IMG_H = 768

type SpriteTrack = {
  src: string
  // Path coordinates in exact 1376x768 source-image pixels
  x0: number
  y0: number
  x1: number
  y1: number
  // Base width/height drawn at scale = 1 (in 1376x768 pixel space)
  w: number
  h: number
  // Perspective depth scale along t in [0, 1]
  scale0: number
  scale1: number
  // Cycle duration in seconds & starting phase offset [0, 1)
  duration: number
  offset: number
  // Optional rotation (radians) so sprite tracks slope naturally (e.g. monorail rail)
  angle?: number
  // Subtle wet-asphalt reflection tint behind/ahead of real headlights or taillights
  glowColor?: string
  glowAhead?: boolean
  kind: 'train' | 'car' | 'walker'
  bobAmp?: number
  bobFreq?: number
  // Clip x min so train emerges cleanly from behind the distant midground tower
  clipMinX?: number
  // Optional soft flip if walker reverses
  pingPong?: boolean
  // Slight pause/offset ratio for natural spacing
  alphaMax?: number
}

// Every sprite below is extracted directly from the original Precinct 9 photograph
// and travels strictly along its exact perspective road lane, rail, or sidewalk.
const SPRITE_TRACKS: SpriteTrack[] = [
  // === Elevated Monorail Train (exact right-side concrete viaduct) ===
  {
    src: '/case/sprites/monorail.png',
    x0: 1032,
    y0: 365,
    x1: 1470,
    y1: 446,
    w: 224,
    h: 70,
    scale0: 0.62,
    scale1: 1.08,
    duration: 14,
    offset: 0.41,
    angle: 0,
    glowColor: 'rgba(130, 236, 255, 0.34)',
    glowAhead: true,
    kind: 'train',
    clipMinX: 1068,
    alphaMax: 1,
  },

  // === Right Main Avenue — Incoming lane (toward bottom crosswalk) ===
  {
    src: '/case/sprites/car-right-van.png',
    x0: 968,
    y0: 448,
    x1: 696,
    y1: 752,
    w: 58,
    h: 52,
    scale0: 0.34,
    scale1: 1.18,
    duration: 12.5,
    offset: 0.66,
    glowColor: 'rgba(165, 240, 255, 0.32)',
    glowAhead: true,
    kind: 'car',
    alphaMax: 1,
  },
  {
    src: '/case/sprites/car-right-mid-a.png',
    x0: 962,
    y0: 448,
    x1: 688,
    y1: 752,
    w: 44,
    h: 44,
    scale0: 0.36,
    scale1: 1.1,
    duration: 13.5,
    offset: 0.34,
    glowColor: 'rgba(150, 235, 255, 0.28)',
    glowAhead: true,
    kind: 'car',
    alphaMax: 0.98,
  },
  {
    src: '/case/sprites/car-right-mid-b.png',
    x0: 970,
    y0: 448,
    x1: 702,
    y1: 752,
    w: 42,
    h: 42,
    scale0: 0.34,
    scale1: 1.05,
    duration: 14.5,
    offset: 0.08,
    glowColor: 'rgba(180, 240, 255, 0.26)',
    glowAhead: true,
    kind: 'car',
    alphaMax: 0.96,
  },
  {
    src: '/case/sprites/car-right-white.png',
    x0: 954,
    y0: 446,
    x1: 668,
    y1: 748,
    w: 48,
    h: 42,
    scale0: 0.32,
    scale1: 1.06,
    duration: 16,
    offset: 0.85,
    glowColor: 'rgba(255, 224, 150, 0.28)',
    glowAhead: true,
    kind: 'car',
    alphaMax: 0.98,
  },

  // === Right Main Avenue — Outgoing lane (away from camera into mist) ===
  {
    src: '/case/sprites/car-right-sedan.png',
    x0: 846,
    y0: 760,
    x1: 992,
    y1: 448,
    w: 52,
    h: 52,
    scale0: 1.08,
    scale1: 0.34,
    duration: 13.5,
    offset: 0.16,
    glowColor: 'rgba(255, 86, 150, 0.34)',
    glowAhead: false,
    kind: 'car',
    alphaMax: 1,
  },
  {
    src: '/case/sprites/car-right-sedan.png',
    x0: 846,
    y0: 760,
    x1: 992,
    y1: 448,
    w: 50,
    h: 50,
    scale0: 1.05,
    scale1: 0.32,
    duration: 13.5,
    offset: 0.66,
    glowColor: 'rgba(255, 92, 160, 0.3)',
    glowAhead: false,
    kind: 'car',
    alphaMax: 0.96,
  },

  // === Left Avenue — Outgoing lane (white hatchback & dark sedan heading up-left) ===
  {
    src: '/case/sprites/car-left-white.png',
    x0: 504,
    y0: 734,
    x1: 168,
    y1: 534,
    w: 58,
    h: 40,
    scale0: 1.12,
    scale1: 0.38,
    duration: 13,
    offset: 0.25,
    glowColor: 'rgba(255, 96, 150, 0.32)',
    glowAhead: false,
    kind: 'car',
    alphaMax: 1,
  },
  {
    src: '/case/sprites/car-left-mid.png',
    x0: 492,
    y0: 728,
    x1: 158,
    y1: 530,
    w: 48,
    h: 38,
    scale0: 1.04,
    scale1: 0.36,
    duration: 15,
    offset: 0.72,
    glowColor: 'rgba(255, 92, 145, 0.28)',
    glowAhead: false,
    kind: 'car',
    alphaMax: 0.96,
  },
  {
    src: '/case/sprites/car-left-dark.png',
    x0: 374,
    y0: 766,
    x1: 148,
    y1: 552,
    w: 56,
    h: 48,
    scale0: 1.14,
    scale1: 0.4,
    duration: 14,
    offset: 0.42,
    glowColor: 'rgba(130, 224, 255, 0.24)',
    glowAhead: true,
    kind: 'car',
    alphaMax: 1,
  },

  // === Far-Right Street — Single quiet vehicle moving downward ===
  {
    src: '/case/sprites/car-far-right.png',
    x0: 1036,
    y0: 598,
    x1: 1054,
    y1: 774,
    w: 40,
    h: 30,
    scale0: 0.62,
    scale1: 1.12,
    duration: 15,
    offset: 0.48,
    glowColor: 'rgba(130, 225, 255, 0.2)',
    glowAhead: true,
    kind: 'car',
    alphaMax: 0.95,
  },

  // === Real Pedestrians walking strictly along the wet Precinct 9 sidewalks ===
  {
    src: '/case/sprites/walker-1.png',
    x0: 492,
    y0: 652,
    x1: 590,
    y1: 682,
    w: 16,
    h: 32,
    scale0: 0.78,
    scale1: 0.92,
    duration: 24,
    offset: 0.15,
    kind: 'walker',
    bobAmp: 1.1,
    bobFreq: 2.2,
    pingPong: true,
    alphaMax: 0.95,
  },
  {
    src: '/case/sprites/walker-2.png',
    x0: 618,
    y0: 676,
    x1: 726,
    y1: 618,
    w: 16,
    h: 30,
    scale0: 0.94,
    scale1: 0.72,
    duration: 26,
    offset: 0.42,
    kind: 'walker',
    bobAmp: 1.0,
    bobFreq: 2.0,
    pingPong: true,
    alphaMax: 0.95,
  },
  {
    src: '/case/sprites/walker-3.png',
    x0: 916,
    y0: 718,
    x1: 998,
    y1: 576,
    w: 14,
    h: 28,
    scale0: 0.95,
    scale1: 0.65,
    duration: 28,
    offset: 0.22,
    kind: 'walker',
    bobAmp: 0.9,
    bobFreq: 2.1,
    pingPong: true,
    alphaMax: 0.92,
  },
  {
    src: '/case/sprites/walker-4.png',
    x0: 992,
    y0: 586,
    x1: 922,
    y1: 712,
    w: 16,
    h: 30,
    scale0: 0.68,
    scale1: 0.96,
    duration: 25,
    offset: 0.68,
    kind: 'walker',
    bobAmp: 1.0,
    bobFreq: 2.3,
    pingPong: true,
    alphaMax: 0.92,
  },
  {
    src: '/case/sprites/walker-5.png',
    x0: 120,
    y0: 598,
    x1: 222,
    y1: 666,
    w: 14,
    h: 26,
    scale0: 0.72,
    scale1: 0.95,
    duration: 23,
    offset: 0.35,
    kind: 'walker',
    bobAmp: 0.9,
    bobFreq: 2.1,
    pingPong: true,
    alphaMax: 0.92,
  },
]

type FlickerLight = {
  x: number // 1376px space
  y: number // 768px space
  r: number
  color: string
  phase: number
  speed: number
  stutter?: boolean
}

// Anchored directly onto real neon strips, warm office banks, signs, and tower beacons in the photo
const FLICKER_LIGHTS: FlickerLight[] = [
  // Precinct 9 cyan vertical neon edge strips
  { x: 500, y: 210, r: 58, color: '100, 236, 255', phase: 0.2, speed: 2.1, stutter: true },
  { x: 500, y: 380, r: 62, color: '100, 236, 255', phase: 1.6, speed: 1.8, stutter: true },
  // Precinct 9 warm lit office windows
  { x: 604, y: 294, r: 78, color: '255, 198, 120', phase: 2.1, speed: 1.0 },
  // Street neon signs (cyan & magenta)
  { x: 816, y: 468, r: 44, color: '255, 92, 184', phase: 0.7, speed: 3.4, stutter: true },
  { x: 858, y: 432, r: 36, color: '92, 235, 255', phase: 2.6, speed: 2.8, stutter: true },
  { x: 118, y: 518, r: 46, color: '92, 235, 255', phase: 1.1, speed: 3.1, stutter: true },
  { x: 224, y: 416, r: 34, color: '255, 96, 190', phase: 3.5, speed: 2.4, stutter: true },
  // Distant tower aviation beacons
  { x: 760, y: 182, r: 28, color: '255, 84, 156', phase: 0.4, speed: 1.9 },
  { x: 1180, y: 204, r: 32, color: '255, 92, 130', phase: 2.2, speed: 1.6 },
  { x: 1320, y: 100, r: 26, color: '255, 86, 120', phase: 1.1, speed: 1.7 },
]

type LightningBolt = {
  points: Array<{ x: number; y: number }>
  branches: Array<Array<{ x: number; y: number }>>
  age: number
  duration: number
  flashX: number
  flashY: number
  intensity: number
}

function createLightningBolt(): LightningBolt {
  // Position distant bolts in the open stormy sky above the city skyline
  const onRight = Math.random() < 0.6
  const startX = onRight ? 880 + Math.random() * 240 : 120 + Math.random() * 140
  const startY = -10
  const endY = 215 + Math.random() * 85
  const segments = 8
  const points: Array<{ x: number; y: number }> = [{ x: startX, y: startY }]
  let cx = startX
  let cy = startY

  for (let i = 1; i <= segments; i++) {
    cx += (Math.random() - 0.5) * 42
    cy = startY + ((endY - startY) * i) / segments
    points.push({ x: cx, y: cy })
  }

  const branches: Array<Array<{ x: number; y: number }>> = []
  const branchCount = 2
  for (let b = 0; b < branchCount; b++) {
    const idx = 2 + Math.floor(Math.random() * (points.length - 4))
    const origin = points[idx]
    const dir = Math.random() < 0.5 ? -1 : 1
    const sub: Array<{ x: number; y: number }> = [origin]
    let bx = origin.x
    let by = origin.y
    for (let s = 1; s <= 3; s++) {
      bx += dir * (14 + Math.random() * 22)
      by += 18 + Math.random() * 22
      sub.push({ x: bx, y: by })
    }
    branches.push(sub)
  }

  return {
    points,
    branches,
    age: 0,
    duration: 0.44 + Math.random() * 0.2,
    flashX: startX,
    flashY: 135,
    intensity: 0.68 + Math.random() * 0.28,
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    img.decoding = 'async'
    img.referrerPolicy = 'no-referrer'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * Full-viewport animated cyber-noir landing screen.
 * Renders the pixel-aligned clean Precinct 9 plate and animates the REAL
 * monorail, vehicles, and pedestrians extracted from the original artwork
 * along their exact perspective track, road lanes, and sidewalks.
 */
export function TitleScreen() {
  const { showTitle, accepted, dispatch } = useGame()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [ambientState, setAmbientState] = useState<AmbientSnapshot>(() => ambientNoir.snapshot)
  const ambientOn = ambientState.playing

  useEffect(() => {
    return ambientNoir.subscribeState(setAmbientState)
  }, [])

  useEffect(() => {
    if (!showTitle) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let disposed = false
    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
    let width = window.innerWidth || 1280
    let height = window.innerHeight || 720
    let lightning: LightningBolt | null = null
    let nextLightningIn = 1.4

    let cleanPlate: HTMLImageElement | null = null
    const spriteImages = new Map<string, HTMLImageElement>()

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, rect.width || window.innerWidth || 1280)
      height = Math.max(1, rect.height || window.innerHeight || 720)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(canvas)

    const uniqueSrcs = Array.from(new Set(SPRITE_TRACKS.map((s) => s.src)))
    loadImage('/case/neon-precinct-clean.jpg')
      .then((img) => {
        if (!disposed) cleanPlate = img
      })
      .catch(() => {})

    Promise.all(
      uniqueSrcs.map((src) =>
        loadImage(src)
          .then((img) => {
            if (!disposed) spriteImages.set(src, img)
          })
          .catch(() => {}),
      ),
    ).catch(() => {})

    const drawPolyline = (
      pts: Array<{ x: number; y: number }>,
      ox: number,
      oy: number,
      sc: number,
    ) => {
      if (pts.length < 2) return
      ctx.beginPath()
      ctx.moveTo(ox + pts[0].x * sc, oy + pts[0].y * sc)
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(ox + pts[i].x * sc, oy + pts[i].y * sc)
      }
      ctx.stroke()
    }

    const drawFrame = (now: number) => {
      if (disposed) return
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      const speedScale = reducedMotion ? 0.5 : 1
      elapsed += dt * speedScale

      ctx.clearRect(0, 0, width, height)

      // Exact object-cover mapping so every image pixel stays locked to its road/rail/light
      const scale = Math.max(width / IMG_W, height / IMG_H)
      const drawW = IMG_W * scale
      const drawH = IMG_H * scale
      const ox = (width - drawW) / 2
      const oy = (height - drawH) / 2

      // 1. Clean empty Precinct 9 street plate
      if (cleanPlate) {
        ctx.drawImage(cleanPlate, ox, oy, drawW, drawH)
      }

      // 2. Subtle distant forked lightning high in the stormy sky behind the skyline
      nextLightningIn -= dt
      if (!lightning && nextLightningIn <= 0) {
        lightning = createLightningBolt()
        nextLightningIn = 3.8 + Math.random() * 3.4
      }

      if (lightning) {
        lightning.age += dt
        if (lightning.age >= lightning.duration) {
          lightning = null
        } else {
          const p = lightning.age / lightning.duration
          const envelope =
            p < 0.14
              ? 1 - p * 2.2
              : p < 0.24
                ? 0.24
                : p < 0.38
                  ? 0.9 - (p - 0.24) * 3.1
                  : Math.max(0, (1 - p) * 0.4)
          const alpha = Math.max(
            0,
            Math.min(1, envelope * lightning.intensity * (reducedMotion ? 0.45 : 1)),
          )

          // Soft ambient cloud illumination across upper sky
          const gx = ox + lightning.flashX * scale
          const gy = oy + lightning.flashY * scale
          const rad = 520 * scale
          const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad)
          g.addColorStop(0, `rgba(185, 232, 255, ${(alpha * 0.32).toFixed(3)})`)
          g.addColorStop(0.5, `rgba(115, 192, 255, ${(alpha * 0.13).toFixed(3)})`)
          g.addColorStop(1, 'rgba(90, 160, 255, 0)')
          ctx.fillStyle = g
          ctx.fillRect(ox, oy, drawW, 380 * scale)

          ctx.save()
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.strokeStyle = `rgba(145, 224, 255, ${(alpha * 0.55).toFixed(3)})`
          ctx.lineWidth = 3.6 * scale
          drawPolyline(lightning.points, ox, oy, scale)
          ctx.lineWidth = 1.9 * scale
          for (const br of lightning.branches) drawPolyline(br, ox, oy, scale)

          ctx.strokeStyle = `rgba(238, 252, 255, ${alpha.toFixed(3)})`
          ctx.lineWidth = 1.4 * scale
          drawPolyline(lightning.points, ox, oy, scale)
          ctx.lineWidth = 0.8 * scale
          for (const br of lightning.branches) drawPolyline(br, ox, oy, scale)
          ctx.restore()
        }
      }

      // 3. Locked subtle flicker on the REAL neon lights, signs, windows, and beacons in the photo
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (const light of FLICKER_LIGHTS) {
        const wave =
          0.42 +
          0.36 * Math.sin(elapsed * light.speed + light.phase) +
          0.22 * Math.sin(elapsed * light.speed * 4.1 + light.phase * 2.1)
        const stutter =
          light.stutter && Math.sin(elapsed * 16.5 + light.phase * 5.2) > 0.91 ? 0.2 : 1
        const alpha = Math.max(0.04, Math.min(0.46, wave * 0.38 * stutter))
        const cx = ox + light.x * scale
        const cy = oy + light.y * scale
        const rad = light.r * scale

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
        grad.addColorStop(0, `rgba(${light.color}, ${alpha.toFixed(3)})`)
        grad.addColorStop(0.5, `rgba(${light.color}, ${(alpha * 0.28).toFixed(3)})`)
        grad.addColorStop(1, `rgba(${light.color}, 0)`)
        ctx.fillStyle = grad
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
      }
      ctx.restore()

      // 4. Real extracted vehicles, monorail train, and pedestrians gliding along exact paths
      // Sort walkers & cars back-to-front by Y depth for natural overlap
      const frameItems = SPRITE_TRACKS.map((track) => {
        const raw = (elapsed / track.duration + track.offset) % 1
        const t = track.pingPong ? (raw < 0.5 ? raw * 2 : (1 - raw) * 2) : raw
        const x = track.x0 + (track.x1 - track.x0) * t
        const y = track.y0 + (track.y1 - track.y0) * t
        return { track, raw, t, x, y }
      }).sort((a, b) => a.y - b.y)

      for (const { track, raw, t, x, y } of frameItems) {
        const img = spriteImages.get(track.src)
        if (!img) continue

        // Smooth edge fade in/out so sprites enter and exit fog/offscreen naturally
        const edgeFade = track.pingPong
          ? 1
          : Math.min(1, t / 0.09, (1 - t) / 0.09)
        const alpha = Math.max(0, Math.min(1, edgeFade * (track.alphaMax ?? 1)))
        if (alpha <= 0.01) continue

        const depthScale = track.scale0 + (track.scale1 - track.scale0) * t
        const w = track.w * depthScale * scale
        const h = track.h * depthScale * scale
        const bob =
          track.kind === 'walker' && track.bobAmp
            ? Math.abs(Math.sin(elapsed * (track.bobFreq ?? 2) * Math.PI)) * track.bobAmp * scale
            : 0
        const px = ox + x * scale
        const py = oy + y * scale - bob

        // Subtle wet-asphalt reflection streak matching the original photo
        if (track.glowColor && (track.kind === 'car' || track.kind === 'train')) {
          const dx = track.x1 - track.x0
          const dy = track.y1 - track.y0
          const len = Math.hypot(dx, dy) || 1
          const ux = dx / len
          const uy = dy / len
          const dir = track.glowAhead ? 1 : -1
          const streakLen = (track.kind === 'train' ? 75 : 42) * depthScale * scale
          const gx = px + ux * dir * streakLen * 0.65
          const gy = py + uy * dir * streakLen * 0.65 + (track.kind === 'car' ? 5 * depthScale * scale : 4 * scale)

          ctx.save()
          ctx.globalAlpha = alpha
          const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, streakLen * 0.72)
          grad.addColorStop(0, track.glowColor)
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.ellipse(gx, gy, streakLen * 0.65, (track.kind === 'train' ? 14 : 11) * depthScale * scale, Math.atan2(uy, ux), 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }

        ctx.save()
        if (typeof track.clipMinX === 'number') {
          ctx.beginPath()
          ctx.rect(ox + track.clipMinX * scale, 0, width, height)
          ctx.clip()
        }
        ctx.globalAlpha = alpha
        ctx.translate(px, py)
        if (track.angle) {
          ctx.rotate(track.angle)
        }
        if (track.pingPong && raw >= 0.5) {
          ctx.scale(-1, 1)
        }
        // For walkers, anchor near feet (y = 0.85h); for vehicles/train, anchor centered
        const anchorY = track.kind === 'walker' ? -h * 0.82 : -h / 2
        ctx.drawImage(img, -w / 2, anchorY, w, h)
        ctx.restore()
      }

      rafId = window.requestAnimationFrame(drawFrame)
    }

    rafId = window.requestAnimationFrame(drawFrame)

    return () => {
      disposed = true
      window.removeEventListener('resize', resize)
      ro?.disconnect()
      window.cancelAnimationFrame(rafId)
    }
  }, [showTitle])

  if (!showTitle) return null

  const toggleMusic = () => {
    ambientNoir.toggle()
  }

  return (
    <div
      role="region"
      aria-label="Case Zero Welcome Screen"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-background"
    >
      {/* Layer 1: Clean Precinct 9 plate fallback + synchronized live canvas animating real sprites */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="city-ken-burns absolute inset-0">
          <Image
            src="/case/neon-precinct-clean.jpg"
            alt="Neon city skyline at night with Precinct 9 headquarters glowing in cyan and amber"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
        </div>

        {/* Soft atmospheric drifting fog */}
        <div
          aria-hidden="true"
          className="city-mist absolute inset-x-[-10%] bottom-[14%] h-[32%] bg-[radial-gradient(ellipse_at_center,oklch(0.65_0.11_215_/_18%),transparent_70%)]"
        />

        {/* Measured dark contrast scrim protecting title legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-background/80 via-background/30 to-background/10"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-background/40"
        />
      </div>

      {/* Top minimal chrome */}
      <header className="relative z-10 flex items-center justify-between gap-6 px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <span className="relative size-8 shrink-0 overflow-hidden rounded-sm border border-primary/60 bg-black shadow-[0_0_16px_oklch(0.78_0.14_205_/_28%)]">
            <Image
              src="/assets/aistudio/mm_87e4f97e.jpeg"
              alt="Case Zero icon"
              fill
              sizes="32px"
              className="object-cover"
              priority
            />
          </span>
          <span className="font-display text-sm font-bold tracking-[0.22em] text-foreground">
            Precinct 9
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={ambientOn}
            title={
              ambientOn
                ? `${ambientState.trackTitle} (${ambientState.trackSubtitle}) — auto-switches every 90s`
                : 'Play evolving cyber-noir neon synth music (changes every 90s)'
            }
            className={cn(
              'flex items-center gap-2 whitespace-nowrap rounded-sm border px-3 py-1.5 font-display text-xs font-medium tracking-wider transition-colors',
              ambientOn
                ? 'border-primary bg-primary/20 text-primary'
                : 'border-border/80 bg-background/60 text-foreground/90 backdrop-blur-sm hover:border-primary/60 hover:text-primary',
            )}
          >
            {ambientOn ? <Zap className="size-3.5" aria-hidden="true" /> : <ZapOff className="size-3.5" aria-hidden="true" />}
            <span>{ambientOn ? `Neon · ${ambientState.trackTitle}` : 'Play Neon Music'}</span>
          </button>
          {ambientOn && (
            <button
              type="button"
              onClick={() => ambientNoir.nextTrack()}
              title="Switch to next neon track"
              aria-label="Next neon track"
              className="rounded-sm border border-primary/50 bg-background/60 p-1.5 text-primary backdrop-blur-sm transition-colors hover:bg-primary/20"
            >
              <SkipForward className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Main focal title & actions positioned in the upper-right negative space */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-8 sm:px-12 lg:justify-end lg:pr-20">
        <div className="flex w-full max-w-md flex-col items-start gap-5 rounded-sm border border-primary/25 bg-background/55 p-7 backdrop-blur-md sm:p-9">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3.5">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-sm border border-primary/50 bg-black shadow-[0_0_24px_oklch(0.78_0.14_205_/_24%)] sm:size-16">
                <Image
                  src="/assets/aistudio/mm_87e4f97e.jpeg"
                  alt="Case Zero emblem"
                  fill
                  sizes="64px"
                  className="object-cover"
                  priority
                />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-display text-[11px] font-medium tracking-[0.24em] text-primary">
                  Cyber-Noir Detective Anthology · 2087
                </p>
                <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-foreground text-balance sm:text-5xl">
                  Case Zero
                </h1>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-foreground/85 sm:text-base">
              Step into Precinct 9 and take on unsolved crimes across a neon-soaked city. Gather evidence, connect clues on the board, test alibis, and interrogate suspects who remember every discovery you make.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3.5 pt-2 sm:flex-row sm:items-stretch">
            {/* Primary: Chamfered cyan neon Start button */}
            <button
              type="button"
              onClick={() => dispatch({ type: 'startFromTitle' })}
              className="group cyber-btn-start-glow relative flex-1 cursor-pointer transition-[filter,transform] duration-200 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:flex-[1.35]"
            >
              <span className="cyber-cut-start block bg-gradient-to-br from-[oklch(0.95_0.08_200)] via-primary to-[oklch(0.62_0.15_215)] p-[1.5px]">
                <span className="cyber-cut-start relative flex min-h-[50px] items-center justify-center gap-2.5 overflow-hidden bg-gradient-to-r from-[oklch(0.76_0.13_208)] via-[oklch(0.84_0.13_200)] to-[oklch(0.74_0.14_212)] px-6 py-3 font-display text-sm font-bold uppercase tracking-[0.2em] text-primary-foreground">
                  {/* Fine inner highlight & micro notch lines */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-[3px] h-px bg-[oklch(0.98_0.03_200_/_55%)]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-[3px] right-4 h-px w-8 bg-[oklch(0.16_0.02_245_/_35%)]"
                  />
                  <span aria-hidden="true" className="cyber-sheen cyber-sheen-active" />
                  <span className="relative whitespace-nowrap">Start</span>
                  <ArrowRight
                    className="relative size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </span>
            </button>

            {/* Secondary: Mirrored chamfered noir Help button */}
            <button
              type="button"
              onClick={() => dispatch({ type: 'setHelpOpen', open: true })}
              className="group cyber-btn-help-glow relative flex-1 cursor-pointer transition-[filter,transform] duration-200 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <span className="cyber-cut-help block bg-gradient-to-br from-primary/80 via-[oklch(0.65_0.14_290_/_65%)] to-accent/85 p-[1.5px] transition-colors duration-200 group-hover:from-primary group-hover:to-accent">
                <span className="cyber-cut-help relative flex min-h-[50px] items-center justify-center gap-2.5 overflow-hidden bg-gradient-to-br from-[oklch(0.17_0.03_245_/_94%)] via-[oklch(0.19_0.035_258_/_92%)] to-[oklch(0.22_0.045_325_/_90%)] px-6 py-3 font-display text-sm font-semibold uppercase tracking-[0.18em] text-foreground transition-colors duration-200 group-hover:from-[oklch(0.2_0.04_225_/_92%)] group-hover:to-[oklch(0.26_0.07_340_/_90%)]">
                  {/* Subtle scanline texture & bottom bevel accent */}
                  <span
                    aria-hidden="true"
                    className="scanlines pointer-events-none absolute inset-0 opacity-30"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-[3px] h-px bg-primary/35 transition-colors duration-200 group-hover:bg-primary/70"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-[3px] left-4 h-px w-8 bg-accent/55 transition-colors duration-200 group-hover:bg-accent"
                  />
                  <span aria-hidden="true" className="cyber-sheen-subtle" />
                  <BookOpen
                    className="relative size-4 shrink-0 text-primary transition-colors duration-200 group-hover:text-accent"
                    aria-hidden="true"
                  />
                  <span className="relative whitespace-nowrap transition-colors duration-200 group-hover:text-[oklch(0.97_0.01_230)]">
                    Help
                  </span>
                </span>
              </span>
            </button>
          </div>

          {accepted && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'resumeFromTitle' })}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Resume active investigation
            </button>
          )}
        </div>
      </main>

      {/* Quiet bottom attribution */}
      <footer className="relative z-10 flex items-center justify-between px-6 py-4 text-xs text-foreground/70 sm:px-10">
        <span>Three active investigations · Case 001, Case 002 &amp; Case 003</span>
        <span className="hidden sm:inline">Daily free Inspector hint included</span>
      </footer>
    </div>
  )
}
