'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Headphones, SkipForward } from 'lucide-react'
import { cn } from '@/lib/utils'

type SplashSlide = 0 | 1 | 2

const SLIDE_DURATIONS_MS: Record<SplashSlide, number> = {
  0: 2300,
  1: 2200,
  2: 2600,
}

/**
 * Full-screen 3-stage launch splash played once on cold app start before
 * revealing the Case Zero Title Screen:
 *   1. Studio / Engine crest
 *   2. Gradle build emblem
 *   3. Headphones audio advisory
 */
export function LaunchSplash() {
  const [dismissed, setDismissed] = useState(false)
  const [fadingOut, setFadingOut] = useState(false)
  const [slide, setSlide] = useState<SplashSlide>(0)
  const [slideVisible, setSlideVisible] = useState(true)
  const transitionTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current)
      }
    }
  }, [])

  const finishSplash = useCallback(() => {
    if (fadingOut || dismissed) return
    setFadingOut(true)
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current)
    }
    transitionTimerRef.current = window.setTimeout(() => {
      setDismissed(true)
    }, 320)
  }, [dismissed, fadingOut])

  const advanceSlide = useCallback(() => {
    if (fadingOut || dismissed) return
    if (slide < 2) {
      setSlideVisible(false)
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current)
      }
      transitionTimerRef.current = window.setTimeout(() => {
        setSlide((prev) => (prev < 2 ? ((prev + 1) as SplashSlide) : prev))
        setSlideVisible(true)
      }, 220)
    } else {
      finishSplash()
    }
  }, [dismissed, fadingOut, finishSplash, slide])

  useEffect(() => {
    if (dismissed || fadingOut) return
    const timer = window.setTimeout(() => {
      advanceSlide()
    }, SLIDE_DURATIONS_MS[slide])
    return () => window.clearTimeout(timer)
  }, [advanceSlide, dismissed, fadingOut, slide])

  useEffect(() => {
    if (dismissed) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishSplash()
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault()
        advanceSlide()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [advanceSlide, dismissed, finishSplash])

  if (dismissed) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Case Zero Launch Credits"
      onClick={advanceSlide}
      className={cn(
        'fixed inset-0 z-[70] flex cursor-pointer select-none flex-col items-center justify-between overflow-hidden bg-[#050911] px-6 py-6 text-foreground transition-opacity duration-300 [@media(max-height:540px)]:py-3',
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
    >
      {/* Subtle atmospheric cyber-noir backdrop */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 transition-opacity duration-500',
          slide === 1
            ? 'bg-[radial-gradient(circle_at_center,oklch(0.72_0.16_165_/_14%)_0%,oklch(0.16_0.02_245_/_0%)_62%)]'
            : 'bg-[radial-gradient(circle_at_center,oklch(0.78_0.14_205_/_15%)_0%,oklch(0.16_0.02_245_/_0%)_62%)]',
        )}
      />
      <div aria-hidden="true" className="board-grid pointer-events-none absolute inset-0 opacity-45" />
      <div aria-hidden="true" className="scanlines pointer-events-none absolute inset-0 opacity-35" />

      {/* Top micro bar */}
      <div className="relative z-10 flex w-full max-w-4xl items-center justify-between text-[10px] font-display uppercase tracking-[0.26em] text-muted-foreground/70">
        <span>Precinct 9 · 2087</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            finishSplash()
          }}
          className="flex items-center gap-1 rounded-sm border border-border/70 bg-background/40 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-foreground/80 transition-colors hover:border-primary/70 hover:text-primary"
        >
          <span>Skip</span>
          <SkipForward className="size-3" aria-hidden="true" />
        </button>
      </div>

      {/* Centered Hero Logo Stage */}
      <div
        className={cn(
          'relative z-10 flex max-w-xl flex-col items-center justify-center text-center transition-all duration-300',
          slideVisible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-1.5 scale-[0.97] opacity-0',
        )}
      >
        {slide === 0 && <StudioLogoSlide />}
        {slide === 1 && <GradleLogoSlide />}
        {slide === 2 && <HeadphonesSlide />}
      </div>

      {/* Bottom 3-step progress indicator */}
      <div className="relative z-10 flex flex-col items-center gap-2">
        <div className="flex items-center gap-2" aria-label={`Intro screen ${slide + 1} of 3`}>
          {([0, 1, 2] as const).map((idx) => (
            <span
              key={idx}
              className={cn(
                'h-1 rounded-full transition-all duration-300',
                slide === idx
                  ? idx === 1
                    ? 'w-8 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]'
                    : 'w-8 bg-primary shadow-[0_0_10px_var(--primary)]'
                  : 'w-2 bg-border',
              )}
            />
          ))}
        </div>
        <span className="font-display text-[9px] uppercase tracking-[0.24em] text-muted-foreground/60">
          Tap anywhere to continue
        </span>
      </div>
    </div>
  )
}

function StudioLogoSlide() {
  return (
    <div className="flex flex-col items-center gap-4 [@media(max-height:540px)]:gap-2">
      {/* Huge stylized Vercel v0 geometric mark */}
      <div className="relative flex size-36 items-center justify-center sm:size-48 [@media(max-height:540px)]:size-28">
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded-full bg-primary/15 blur-2xl"
        />
        <svg
          viewBox="0 0 200 200"
          className="relative size-full drop-shadow-[0_0_26px_rgba(70,216,255,0.38)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="v0Frame" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#7ee8ff" />
              <stop offset="100%" stopColor="#35c3f0" />
            </linearGradient>
            <linearGradient id="v0Glyph" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#b8f3ff" />
            </linearGradient>
          </defs>
          {/* Sleek chamfered cyber-noir frame */}
          <polygon
            points="44,16 156,16 184,44 184,156 156,184 44,184 16,156 16,44"
            fill="#070b12"
            stroke="url(#v0Frame)"
            strokeWidth="3.2"
          />
          <polygon
            points="49,26 151,26 174,49 174,151 151,174 49,174 26,151 26,49"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.16"
            strokeWidth="1.2"
          />
          {/* Small top Vercel triangle emblem */}
          <polygon points="100,40 112,60 88,60" fill="#ffffff" fillOpacity="0.92" />
          {/* Stylized v0 geometric monogram */}
          {/* Angular 'v' */}
          <polygon
            points="44,82 62,82 77,120 92,82 110,82 85,142 69,142"
            fill="url(#v0Glyph)"
          />
          {/* Stylized diagonal-slashed '0' */}
          <path
            fillRule="evenodd"
            d="M116,80 L148,80 C156,80 162,86 162,94 L162,128 C162,136 156,142 148,142 L116,142 C108,142 102,136 102,128 L102,94 C102,86 108,80 116,80 Z M118,96 L118,126 L146,126 L146,96 Z"
            fill="url(#v0Glyph)"
          />
          {/* Signature diagonal cut across the '0' */}
          <line
            x1="154"
            y1="76"
            x2="110"
            y2="146"
            stroke="#070b12"
            strokeWidth="7"
          />
          <line
            x1="154"
            y1="76"
            x2="110"
            y2="146"
            stroke="#5ce1ff"
            strokeWidth="2.6"
          />
        </svg>
      </div>

      <div className="flex flex-col items-center gap-1.5 [@media(max-height:540px)]:gap-0.5">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.34em] text-primary [@media(max-height:540px)]:text-[9px]">
          Vercel
        </p>
        <h2 className="font-display text-3xl font-bold tracking-[0.18em] text-foreground drop-shadow-[0_0_24px_rgba(70,216,255,0.28)] sm:text-5xl [@media(max-height:540px)]:text-2xl">
          v0
        </h2>
        <p className="font-display text-[10px] uppercase tracking-[0.28em] text-muted-foreground [@media(max-height:540px)]:text-[9px]">
          Built with Vercel v0
        </p>
      </div>
    </div>
  )
}

function GradleLogoSlide() {
  return (
    <div className="flex flex-col items-center gap-4 [@media(max-height:540px)]:gap-2">
      {/* Huge stylized Gradle geometric elephant emblem */}
      <div className="relative flex size-36 items-center justify-center sm:size-48 [@media(max-height:540px)]:size-28">
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded-full bg-emerald-400/15 blur-2xl"
        />
        <svg
          viewBox="0 0 200 200"
          className="relative size-full drop-shadow-[0_0_26px_rgba(34,211,170,0.42)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gradleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34f5c5" />
              <stop offset="100%" stopColor="#1ca8d9" />
            </linearGradient>
          </defs>
          {/* Outer hex badge */}
          <polygon
            points="100,12 178,56 178,144 100,188 22,144 22,56"
            fill="#07131a"
            stroke="url(#gradleGrad)"
            strokeWidth="3.2"
          />
          <polygon
            points="100,24 167,62 167,138 100,176 33,138 33,62"
            fill="none"
            stroke="#34f5c5"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          {/* Stylized Gradle Elephant Silhouette */}
          <path
            d="M46 122 C44 92 64 68 96 64 C118 61 138 71 146 88 C151 98 152 110 148 119 C145 126 151 131 158 128 C163 126 165 120 162 114 C169 117 172 127 166 136 C158 145 144 144 137 134 C134 129 133 122 133 116 L128 116 L128 144 L112 144 L112 120 L88 120 L88 144 L72 144 L72 118 C64 118 58 113 55 106 L53 122 Z"
            fill="url(#gradleGrad)"
            fillOpacity="0.16"
            stroke="url(#gradleGrad)"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          {/* Ear accent & eye */}
          <path
            d="M96 74 C111 74 121 85 119 101 C111 103 102 100 97 93"
            fill="none"
            stroke="#34f5c5"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="132" cy="89" r="3.2" fill="#e6fff9" />
        </svg>
      </div>

      <div className="flex flex-col items-center gap-1.5 [@media(max-height:540px)]:gap-0.5">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.34em] text-emerald-400 [@media(max-height:540px)]:text-[9px]">
          Build &amp; Packaging
        </p>
        <h2 className="font-display text-3xl font-bold uppercase tracking-[0.22em] text-foreground drop-shadow-[0_0_24px_rgba(52,211,153,0.3)] sm:text-5xl [@media(max-height:540px)]:text-2xl">
          Gradle
        </h2>
        <p className="font-display text-[10px] uppercase tracking-[0.28em] text-muted-foreground [@media(max-height:540px)]:text-[9px]">
          Android Build System · Packaged APK
        </p>
      </div>
    </div>
  )
}

function HeadphonesSlide() {
  return (
    <div className="flex flex-col items-center gap-4 [@media(max-height:540px)]:gap-2">
      {/* Stylized Headphones emblem with pulse rings */}
      <div className="relative flex size-36 items-center justify-center sm:size-44 [@media(max-height:540px)]:size-24">
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-ping rounded-full border border-primary/25 [animation-duration:2.2s]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-3 rounded-full border border-primary/45 bg-primary/10 shadow-[0_0_32px_oklch(0.78_0.14_205_/_28%)]"
        />
        <Headphones
          className="relative size-16 text-primary drop-shadow-[0_0_18px_rgba(70,216,255,0.6)] sm:size-20 [@media(max-height:540px)]:size-11"
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-col items-center gap-2 [@media(max-height:540px)]:gap-1">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.34em] text-accent [@media(max-height:540px)]:text-[9px]">
          Audio Advisory
        </p>
        <h2 className="font-display text-2xl font-bold uppercase tracking-[0.14em] text-foreground sm:text-4xl [@media(max-height:540px)]:text-xl">
          Headphones Recommended
        </h2>
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm [@media(max-height:540px)]:text-[11px]">
          For the best experience, wear headphones for the synth score, spoken interrogations, and audio forensics tapes.
        </p>
      </div>
    </div>
  )
}
