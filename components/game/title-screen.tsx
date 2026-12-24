'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Zap, ZapOff } from 'lucide-react'
import { ambientNoir } from '@/lib/audio/ambient'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'

type Bird = {
  x: number
  y: number
  speed: number
  size: number
  phase: number
  flapSpeed: number
  alpha: number
}

type Flyer = {
  x: number
  y: number
  speed: number
  len: number
  dir: 1 | -1
  color: string
  glow: string
  trail: number
  alt: number
  lane: 'sky' | 'street'
  patrol?: boolean
}

type Walker = {
  x: number
  y: number
  speed: number
  dir: 1 | -1
  height: number
  stepPhase: number
  hue: 'cyan' | 'amber' | 'magenta' | 'neutral'
  umbrella: boolean
}

type FlickerLight = {
  xPct: number
  yPct: number
  r: number
  color: string
  phase: number
  speed: number
  stutter?: boolean
}

type LightningBolt = {
  points: Array<{ x: number; y: number }>
  branches: Array<Array<{ x: number; y: number }>>
  age: number
  duration: number
  flashX: number
  flashY: number
  intensity: number
}

const FLICKER_LIGHTS: FlickerLight[] = [
  // Precinct 9 cyan vertical facade trim
  { xPct: 0.365, yPct: 0.25, r: 0.055, color: '100, 236, 255', phase: 0.2, speed: 2.3, stutter: true },
  { xPct: 0.365, yPct: 0.48, r: 0.06, color: '100, 236, 255', phase: 1.4, speed: 1.8, stutter: true },
  // Precinct 9 warm office window bank
  { xPct: 0.44, yPct: 0.38, r: 0.065, color: '255, 200, 120', phase: 2.1, speed: 1.1 },
  // Midground street neon signs (cyan & magenta)
  { xPct: 0.59, yPct: 0.62, r: 0.052, color: '255, 92, 184', phase: 0.7, speed: 3.6, stutter: true },
  { xPct: 0.62, yPct: 0.56, r: 0.048, color: '92, 235, 255', phase: 2.6, speed: 2.9, stutter: true },
  { xPct: 0.11, yPct: 0.61, r: 0.058, color: '92, 235, 255', phase: 1.1, speed: 3.2, stutter: true },
  { xPct: 0.16, yPct: 0.51, r: 0.042, color: '255, 96, 190', phase: 3.5, speed: 2.5, stutter: true },
  { xPct: 0.26, yPct: 0.66, r: 0.04, color: '255, 190, 95', phase: 1.8, speed: 4.1, stutter: true },
  // Distant tower aviation beacons
  { xPct: 0.555, yPct: 0.24, r: 0.036, color: '255, 84, 156', phase: 0.4, speed: 2.0 },
  { xPct: 0.855, yPct: 0.27, r: 0.04, color: '255, 92, 130', phase: 2.2, speed: 1.7 },
  { xPct: 0.92, yPct: 0.45, r: 0.032, color: '100, 236, 255', phase: 4.1, speed: 1.5 },
]

function createLightningBolt(): LightningBolt {
  const fromLeft = Math.random() < 0.55
  const startX = fromLeft ? 0.12 + Math.random() * 0.24 : 0.62 + Math.random() * 0.24
  const startY = -0.02
  const endY = 0.28 + Math.random() * 0.14
  const segments = 9
  const points: Array<{ x: number; y: number }> = [{ x: startX, y: startY }]
  let cx = startX
  let cy = startY

  for (let i = 1; i <= segments; i++) {
    cx += (Math.random() - 0.5) * 0.038
    cy = startY + ((endY - startY) * i) / segments
    points.push({ x: cx, y: cy })
  }

  const branches: Array<Array<{ x: number; y: number }>> = []
  const branchCount = 2 + Math.floor(Math.random() * 2)
  for (let b = 0; b < branchCount; b++) {
    const idx = 2 + Math.floor(Math.random() * (points.length - 4))
    const origin = points[idx]
    const dir = Math.random() < 0.5 ? -1 : 1
    const sub: Array<{ x: number; y: number }> = [origin]
    let bx = origin.x
    let by = origin.y
    const subSteps = 3 + Math.floor(Math.random() * 2)
    for (let s = 1; s <= subSteps; s++) {
      bx += dir * (0.012 + Math.random() * 0.024)
      by += 0.022 + Math.random() * 0.028
      sub.push({ x: bx, y: by })
    }
    branches.push(sub)
  }

  return {
    points,
    branches,
    age: 0,
    duration: 0.42 + Math.random() * 0.2,
    flashX: startX,
    flashY: 0.18,
    intensity: 0.72 + Math.random() * 0.28,
  }
}

function createInitialEntities() {
  const birds: Bird[] = Array.from({ length: 15 }).map((_, i) => ({
    x: (i * 0.08 + Math.random() * 0.04) % 1.15 - 0.08,
    y: 0.07 + (i % 5) * 0.045 + Math.random() * 0.035,
    speed: 0.02 + Math.random() * 0.02,
    size: 6.5 + Math.random() * 6,
    phase: Math.random() * Math.PI * 2,
    flapSpeed: 4.5 + Math.random() * 2.8,
    alpha: 0.65 + Math.random() * 0.3,
  }))

  const flyers: Flyer[] = [
    // Upper skyline flying spinners
    ...Array.from({ length: 9 }).map((_, i) => {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1
      const magenta = i % 3 === 0
      const isPatrol = i === 2
      return {
        x: (i * 0.13 + Math.random() * 0.06) % 1,
        y: 0.17 + i * 0.04 + Math.random() * 0.018,
        speed: (0.075 + Math.random() * 0.08) * dir,
        len: 18 + Math.random() * 14,
        dir,
        color: isPatrol
          ? 'rgba(130, 244, 255, 1)'
          : magenta
            ? 'rgba(255, 118, 206, 1)'
            : dir === 1
              ? 'rgba(140, 245, 255, 1)'
              : 'rgba(255, 214, 130, 1)',
        glow: isPatrol
          ? 'rgba(100, 232, 255, 0.72)'
          : magenta
            ? 'rgba(255, 86, 186, 0.68)'
            : dir === 1
              ? 'rgba(95, 235, 255, 0.68)'
              : 'rgba(255, 190, 95, 0.62)',
        trail: 64 + Math.random() * 58,
        alt: 0.75 + Math.random() * 0.3,
        lane: 'sky' as const,
        patrol: isPatrol,
      }
    }),
    // Lower street hover-cars moving along wet avenue lanes
    ...Array.from({ length: 8 }).map((_, i) => {
      const laneIdx = i % 4
      const dir: 1 | -1 = laneIdx % 2 === 0 ? 1 : -1
      const isPatrol = i === 1
      const laneYs = [0.765, 0.805, 0.855, 0.895]
      return {
        x: (i * 0.14 + Math.random() * 0.05) % 1,
        y: laneYs[laneIdx],
        speed: (0.095 + Math.random() * 0.085) * dir,
        len: 28 + Math.random() * 18,
        dir,
        color: isPatrol
          ? 'rgba(120, 240, 255, 1)'
          : dir === 1
            ? 'rgba(165, 248, 255, 1)'
            : 'rgba(255, 112, 178, 1)',
        glow: isPatrol
          ? 'rgba(90, 224, 255, 0.82)'
          : dir === 1
            ? 'rgba(95, 235, 255, 0.66)'
            : 'rgba(255, 86, 160, 0.68)',
        trail: 82 + Math.random() * 52,
        alt: 1.0,
        lane: 'street' as const,
        patrol: isPatrol,
      }
    }),
  ]

  // Walkers along the precinct sidewalk and foreground crosswalks
  const hues: Walker['hue'][] = ['cyan', 'amber', 'magenta', 'neutral']
  const walkers: Walker[] = Array.from({ length: 20 }).map((_, i) => {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1
    const lane = i % 3
    return {
      x: (i * 0.055 + Math.random() * 0.03) % 1,
      y: lane === 0 ? 0.75 + Math.random() * 0.012 : lane === 1 ? 0.845 + Math.random() * 0.016 : 0.925 + Math.random() * 0.02,
      speed: (0.015 + Math.random() * 0.018) * dir,
      dir,
      height: lane === 0 ? 12 : lane === 1 ? 16 : 21,
      stepPhase: Math.random() * Math.PI * 2,
      hue: hues[i % hues.length],
      umbrella: i % 4 === 1,
    }
  })

  return { birds, flyers, walkers }
}

/**
 * Full-viewport animated cyber-noir landing screen showcasing the neon city
 * and Precinct 9 headquarters at night, with Start and Help entry actions.
 */
export function TitleScreen() {
  const { showTitle, accepted, dispatch } = useGame()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [ambientOn, setAmbientOn] = useState(false)

  useEffect(() => {
    if (!showTitle) return
    setAmbientOn(ambientNoir.isPlaying)
  }, [showTitle])

  useEffect(() => {
    if (!showTitle) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const { birds, flyers, walkers } = createInitialEntities()
    let maglevX = 1.05
    let lightning: LightningBolt | null = null
    let nextLightningIn = 1.1
    let rafId = 0
    let lastTime = performance.now()
    let width = window.innerWidth || 1280
    let height = window.innerHeight || 720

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

    const drawPolyline = (pts: Array<{ x: number; y: number }>) => {
      if (pts.length < 2) return
      ctx.beginPath()
      ctx.moveTo(pts[0].x * width, pts[0].y * height)
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x * width, pts[i].y * height)
      }
      ctx.stroke()
    }

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      const t = now / 1000
      const speedScale = reducedMotion ? 0.45 : 1

      ctx.clearRect(0, 0, width, height)

      // 0. Distant flickering lightning across the upper midnight horizon
      nextLightningIn -= dt
      if (!lightning && nextLightningIn <= 0) {
        lightning = createLightningBolt()
        nextLightningIn = 3.2 + Math.random() * 3.0
      }

      if (lightning) {
        lightning.age += dt
        if (lightning.age >= lightning.duration) {
          lightning = null
        } else {
          const p = lightning.age / lightning.duration
          // Crisp double-flicker discharge curve
          const strikeEnvelope =
            p < 0.14
              ? 1 - p * 2.2
              : p < 0.24
                ? 0.25
                : p < 0.38
                  ? 0.92 - (p - 0.24) * 3.2
                  : Math.max(0, (1 - p) * 0.42)
          const alpha = Math.max(0, Math.min(1, strikeEnvelope * lightning.intensity * (reducedMotion ? 0.5 : 1)))

          // Distant sheet-lightning sky glow
          const gx = lightning.flashX * width
          const gy = lightning.flashY * height
          const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(width, height) * 0.45)
          grad.addColorStop(0, `rgba(185, 232, 255, ${(alpha * 0.36).toFixed(3)})`)
          grad.addColorStop(0.45, `rgba(120, 196, 255, ${(alpha * 0.16).toFixed(3)})`)
          grad.addColorStop(1, 'rgba(90, 160, 255, 0)')
          ctx.fillStyle = grad
          ctx.fillRect(0, 0, width, height * 0.62)

          // Outer glow bolt
          ctx.save()
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.strokeStyle = `rgba(145, 224, 255, ${(alpha * 0.65).toFixed(3)})`
          ctx.lineWidth = 4.2
          drawPolyline(lightning.points)
          ctx.lineWidth = 2.2
          for (const br of lightning.branches) drawPolyline(br)

          // Crisp hot white-cyan core
          ctx.strokeStyle = `rgba(235, 250, 255, ${alpha.toFixed(3)})`
          ctx.lineWidth = 1.6
          drawPolyline(lightning.points)
          ctx.lineWidth = 0.9
          for (const br of lightning.branches) drawPolyline(br)
          ctx.restore()
        }
      }

      // 1. Flickering neon lights, precinct facade glow, and aviation beacons
      for (const light of FLICKER_LIGHTS) {
        const wave =
          0.46 +
          0.34 * Math.sin(t * light.speed + light.phase) +
          0.2 * Math.sin(t * light.speed * 4.3 + light.phase * 2.1)
        const stutterDip =
          light.stutter && Math.sin(t * 17.3 + light.phase * 5.7) > 0.92 ? 0.22 : 1
        const alpha = Math.max(0.06, Math.min(0.68, wave * 0.56 * stutterDip))
        const cx = light.xPct * width
        const cy = light.yPct * height
        const rad = light.r * Math.min(width, height) * 1.55

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
        grad.addColorStop(0, `rgba(${light.color}, ${alpha.toFixed(3)})`)
        grad.addColorStop(0.45, `rgba(${light.color}, ${(alpha * 0.34).toFixed(3)})`)
        grad.addColorStop(1, `rgba(${light.color}, 0)`)
        ctx.fillStyle = grad
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)

        // Brighter center core spark for signage
        ctx.fillStyle = `rgba(${light.color}, ${(alpha * 0.95).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(cx, cy, light.stutter ? 2.4 : 3.1, 0, Math.PI * 2)
        ctx.fill()
      }

      // 2. Elevated maglev train streaming visibly along the right viaduct
      maglevX -= dt * 0.14 * speedScale
      if (maglevX < 0.62) maglevX = 1.24
      const railY = 0.555 * height + (1 - maglevX) * 0.14 * height
      const trainGrad = ctx.createLinearGradient(
        (maglevX - 0.11) * width,
        railY - 5,
        (maglevX + 0.11) * width,
        railY + 5,
      )
      trainGrad.addColorStop(0, 'rgba(110, 236, 255, 0)')
      trainGrad.addColorStop(0.35, 'rgba(130, 244, 255, 0.95)')
      trainGrad.addColorStop(0.7, 'rgba(255, 118, 198, 0.72)')
      trainGrad.addColorStop(1, 'rgba(255, 118, 198, 0)')
      ctx.strokeStyle = trainGrad
      ctx.lineWidth = 4.2
      ctx.beginPath()
      ctx.moveTo((maglevX - 0.11) * width, railY - 5)
      ctx.lineTo((maglevX + 0.11) * width, railY + 5)
      ctx.stroke()

      // Maglev window dashes
      ctx.fillStyle = 'rgba(235, 252, 255, 0.92)'
      for (let c = -2; c <= 2; c++) {
        const wx = (maglevX + c * 0.018) * width
        const wy = railY + c * 0.85
        ctx.fillRect(wx - 4, wy - 1.5, 8, 3)
      }

      // 3. Flying night birds with crisp rhythmic wing flap silhouettes
      for (const b of birds) {
        b.x += b.speed * dt * speedScale
        b.phase += b.flapSpeed * dt * speedScale
        if (b.x > 1.08) {
          b.x = -0.06
          b.y = 0.06 + Math.random() * 0.24
        }
        const bx = b.x * width
        const by = (b.y + Math.sin(t * 1.1 + b.phase * 0.35) * 0.009) * height
        const flap = Math.sin(b.phase) * b.size * 0.72

        ctx.save()
        ctx.lineCap = 'round'
        ctx.strokeStyle = `rgba(10, 18, 30, ${b.alpha.toFixed(2)})`
        ctx.lineWidth = Math.max(1.8, b.size * 0.24)
        ctx.beginPath()
        ctx.moveTo(bx - b.size, by + flap)
        ctx.quadraticCurveTo(bx - b.size * 0.42, by - b.size * 0.48, bx, by)
        ctx.quadraticCurveTo(bx + b.size * 0.42, by - b.size * 0.48, bx + b.size, by + flap)
        ctx.stroke()

        // Cyan rim highlight so birds pop cleanly against the stormy night sky
        ctx.strokeStyle = `rgba(145, 232, 255, ${(b.alpha * 0.55).toFixed(2)})`
        ctx.lineWidth = 1.1
        ctx.stroke()
        ctx.restore()
      }

      // 4. Futuristic flying spinners & street hover-cars with light trails & cones
      for (const f of flyers) {
        f.x += f.speed * dt * speedScale
        if (f.dir === 1 && f.x > 1.14) f.x = -0.14
        if (f.dir === -1 && f.x < -0.14) f.x = 1.14

        const fx = f.x * width
        const fy = f.y * height + (f.lane === 'sky' ? Math.sin(t * 1.6 + f.alt * 10) * 1.5 : 0)
        const trailX = fx - f.dir * f.trail

        // Wet-asphalt reflection glow beneath street cars
        if (f.lane === 'street') {
          const refGrad = ctx.createRadialGradient(fx, fy + 6, 0, fx, fy + 6, f.len * 1.15)
          refGrad.addColorStop(0, f.glow.replace(/0\.\d+\)$/, '0.32)'))
          refGrad.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = refGrad
          ctx.beginPath()
          ctx.ellipse(fx - f.dir * 8, fy + 6, f.len * 1.25, 5.5, 0, 0, Math.PI * 2)
          ctx.fill()
        }

        // Forward headlight cone
        const coneLen = f.lane === 'street' ? 54 : 26
        const coneGrad = ctx.createLinearGradient(fx, fy, fx + f.dir * coneLen, fy)
        coneGrad.addColorStop(0, f.glow.replace(/0\.\d+\)$/, '0.45)'))
        coneGrad.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = coneGrad
        ctx.beginPath()
        ctx.moveTo(fx, fy - 1.5)
        ctx.lineTo(fx + f.dir * coneLen, fy - (f.lane === 'street' ? 11 : 5))
        ctx.lineTo(fx + f.dir * coneLen, fy + (f.lane === 'street' ? 11 : 5))
        ctx.lineTo(fx, fy + 1.5)
        ctx.closePath()
        ctx.fill()

        // Exhaust / light trail
        const grad = ctx.createLinearGradient(trailX, fy, fx, fy)
        grad.addColorStop(0, 'rgba(0,0,0,0)')
        grad.addColorStop(1, f.glow)
        ctx.strokeStyle = grad
        ctx.lineWidth = f.lane === 'street' ? 5.2 : 3.2
        ctx.beginPath()
        ctx.moveTo(trailX, fy)
        ctx.lineTo(fx, fy)
        ctx.stroke()

        // Sleek dark chassis silhouette + glowing canopy stripe
        const bodyH = f.lane === 'street' ? 7 : 4.6
        const bodyX = fx - (f.dir === 1 ? f.len : 0)
        ctx.fillStyle = 'rgba(8, 14, 24, 0.94)'
        ctx.fillRect(bodyX, fy - bodyH / 2, f.len, bodyH)

        ctx.fillStyle = f.color
        ctx.fillRect(bodyX + f.len * 0.28, fy - bodyH / 2, f.len * 0.44, 1.5)

        // Bright headlight & tail beacon
        ctx.fillStyle = f.color
        ctx.beginPath()
        ctx.arc(fx, fy, f.lane === 'street' ? 3.2 : 2.3, 0, Math.PI * 2)
        ctx.fill()

        const tailX = fx - f.dir * f.len
        ctx.fillStyle = f.patrol && Math.sin(t * 14) > 0 ? 'rgba(255, 72, 110, 1)' : 'rgba(255, 92, 148, 0.92)'
        ctx.beginPath()
        ctx.arc(tailX, fy, f.lane === 'street' ? 2.6 : 1.7, 0, Math.PI * 2)
        ctx.fill()

        // Flashing patrol roof siren bar
        if (f.patrol) {
          const redSide = Math.sin(t * 11) > 0
          const sirenColor = redSide ? 'rgba(255, 70, 120, 0.95)' : 'rgba(90, 232, 255, 0.95)'
          const sRad = f.lane === 'street' ? 18 : 12
          const sx = bodyX + f.len * 0.5
          const sy = fy - bodyH / 2 - 2
          const sGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, sRad)
          sGrad.addColorStop(0, sirenColor)
          sGrad.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = sGrad
          ctx.beginPath()
          ctx.arc(sx, sy, sRad, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // 5. Moving pedestrians on the precinct plaza & foreground avenue sidewalks
      for (const w of walkers) {
        w.x += w.speed * dt * speedScale
        w.stepPhase += Math.abs(w.speed) * 440 * dt * speedScale
        if (w.dir === 1 && w.x > 1.05) w.x = -0.05
        if (w.dir === -1 && w.x < -0.05) w.x = 1.05

        const wx = w.x * width
        const wy = w.y * height
        const bob = Math.abs(Math.sin(w.stepPhase)) * 1.4
        const stride = Math.sin(w.stepPhase) * (w.height * 0.24)

        const rimColor =
          w.hue === 'cyan'
            ? 'rgba(120, 236, 255, 0.85)'
            : w.hue === 'amber'
              ? 'rgba(255, 206, 125, 0.82)'
              : w.hue === 'magenta'
                ? 'rgba(255, 118, 200, 0.78)'
                : 'rgba(195, 218, 240, 0.65)'

        // Glowing wet-pavement reflection underneath each walker
        ctx.fillStyle = rimColor.replace(/0\.\d+\)$/, '0.32)')
        ctx.beginPath()
        ctx.ellipse(wx, wy + 2.5, w.height * 0.42, 2.2, 0, 0, Math.PI * 2)
        ctx.fill()

        // Silhouette legs
        ctx.strokeStyle = 'rgba(6, 10, 18, 0.95)'
        ctx.lineWidth = Math.max(1.8, w.height * 0.14)
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(wx, wy - w.height * 0.36 - bob)
        ctx.lineTo(wx + stride, wy)
        ctx.moveTo(wx, wy - w.height * 0.36 - bob)
        ctx.lineTo(wx - stride, wy)
        ctx.stroke()

        // Coat torso with neon rim highlight
        ctx.fillStyle = 'rgba(6, 10, 18, 0.95)'
        ctx.beginPath()
        ctx.moveTo(wx - w.height * 0.2, wy - w.height * 0.32 - bob)
        ctx.lineTo(wx - w.height * 0.14, wy - w.height * 0.84 - bob)
        ctx.lineTo(wx + w.height * 0.14, wy - w.height * 0.84 - bob)
        ctx.lineTo(wx + w.height * 0.2, wy - w.height * 0.32 - bob)
        ctx.closePath()
        ctx.fill()

        ctx.strokeStyle = rimColor
        ctx.lineWidth = 1.25
        ctx.beginPath()
        ctx.moveTo(wx + w.dir * w.height * 0.14, wy - w.height * 0.84 - bob)
        ctx.lineTo(wx + w.dir * w.height * 0.2, wy - w.height * 0.32 - bob)
        ctx.stroke()

        // Head
        ctx.fillStyle = 'rgba(8, 12, 22, 0.96)'
        ctx.beginPath()
        ctx.arc(wx, wy - w.height * 0.98 - bob, w.height * 0.16, 0, Math.PI * 2)
        ctx.fill()

        // Optional cyber-noir umbrella dome with neon edge glow
        if (w.umbrella) {
          ctx.fillStyle = 'rgba(10, 18, 30, 0.9)'
          ctx.strokeStyle = rimColor
          ctx.lineWidth = 1.1
          ctx.beginPath()
          ctx.arc(wx, wy - w.height * 1.06 - bob, w.height * 0.42, Math.PI, 0, false)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }
      }

      rafId = window.requestAnimationFrame(drawFrame)
    }

    rafId = window.requestAnimationFrame(drawFrame)

    return () => {
      window.removeEventListener('resize', resize)
      ro?.disconnect()
      window.cancelAnimationFrame(rafId)
    }
  }, [showTitle])

  if (!showTitle) return null

  const toggleMusic = () => {
    setAmbientOn(ambientNoir.toggle())
  }

  return (
    <div
      role="region"
      aria-label="Case Zero Welcome Screen"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-background"
    >
      {/* Layer 1: Ultra-detailed Neon City & Precinct 9 Backdrop with subtle Ken Burns drift */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/case/neon-precinct-city.jpg"
          alt="Neon city skyline at night with Precinct 9 headquarters glowing in cyan and amber"
          referrerPolicy="no-referrer"
          className="city-ken-burns size-full object-cover object-center"
        />

        {/* Layer 2: Soft atmospheric volumetric fog wisps */}
        <div
          aria-hidden="true"
          className="city-mist absolute inset-x-[-10%] bottom-[12%] h-[36%] bg-[radial-gradient(ellipse_at_center,oklch(0.65_0.11_215_/_28%),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="city-flicker absolute left-[35.5%] top-[18%] h-[42%] w-[2.5%] bg-[radial-gradient(ellipse_at_center,oklch(0.85_0.14_205_/_28%),transparent_72%)]"
        />
        <div
          aria-hidden="true"
          className="city-beacon absolute left-[54.8%] top-[22.8%] size-3 rounded-full bg-accent/80 blur-[3px]"
        />
        <div
          aria-hidden="true"
          className="city-beacon absolute left-[84.8%] top-[25.8%] size-3 rounded-full bg-accent/80 blur-[3px]"
          style={{ animationDelay: '1.6s' }}
        />

        {/* Layer 3: Real-time HTML5 Canvas (birds, futuristic cars, walkers, flickering signs, maglev) */}
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />

        {/* Layer 4: Measured dark contrast scrim protecting title legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-background/85 via-background/35 to-background/10"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-background/45"
        />
      </div>

      {/* Top minimal chrome */}
      <header className="relative z-10 flex items-center justify-between gap-6 px-6 py-5 sm:px-10">
        <span className="font-display text-sm font-bold tracking-[0.22em] text-foreground whitespace-nowrap shrink-0">
          Precinct 9
        </span>
        <button
          type="button"
          onClick={toggleMusic}
          aria-pressed={ambientOn}
          className={cn(
            'flex items-center gap-2 whitespace-nowrap rounded-sm border px-3 py-1.5 font-display text-xs font-medium tracking-wider transition-colors',
            ambientOn
              ? 'border-primary bg-primary/20 text-primary'
              : 'border-border/80 bg-background/60 text-foreground/90 backdrop-blur-sm hover:border-primary/60 hover:text-primary',
          )}
        >
          {ambientOn ? <Zap className="size-3.5" aria-hidden="true" /> : <ZapOff className="size-3.5" aria-hidden="true" />}
          <span>{ambientOn ? 'Neon Music On' : 'Play Neon Music'}</span>
        </button>
      </header>

      {/* Main focal title & actions positioned in the upper-right negative space */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-8 sm:px-12 lg:justify-end lg:pr-20">
        <div className="flex w-full max-w-md flex-col items-start gap-5 rounded-sm border border-primary/25 bg-background/55 p-7 backdrop-blur-md sm:p-9">
          <div className="flex flex-col gap-2">
            <p className="font-display text-xs font-medium tracking-[0.24em] text-primary">
              Cyber-Noir Detective Anthology · 2087
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-foreground text-balance sm:text-5xl">
              Case Zero
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-foreground/85 sm:text-base">
              Step into Precinct 9 and take on unsolved crimes across a neon-soaked city. Gather evidence, connect clues on the board, test alibis, and interrogate suspects who remember every discovery you make.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={() => dispatch({ type: 'startFromTitle' })}
              className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-sm bg-primary px-6 py-3 font-display text-sm font-bold tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Start
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'setHelpOpen', open: true })}
              className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-primary/60 bg-background/70 px-6 py-3 font-display text-sm font-semibold tracking-[0.14em] text-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <BookOpen className="size-4" aria-hidden="true" />
              Help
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
        <span>Two active investigations · Case 001 &amp; Case 002</span>
        <span className="hidden sm:inline">Daily free Inspector hint included</span>
      </footer>
    </div>
  )
}
