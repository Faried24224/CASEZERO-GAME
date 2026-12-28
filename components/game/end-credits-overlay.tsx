'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  FolderOpen,
  Home,
  Lock,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Zap,
  ZapOff,
} from 'lucide-react'
import { ambientNoir, type AmbientSnapshot } from '@/lib/audio/ambient'
import { CASE_REGISTRY, careerRankFromTotal, isCaseUnlocked, type CareerRecord } from '@/lib/cases/registry'
import { cn } from '@/lib/utils'
import { CityBackdrop } from './city-backdrop'
import { useGame } from './game-provider'

export const CREDIT_ROLES: Array<{ role: string; name: string }> = [
  { role: 'Created, Directed & Written By', name: 'Farid Suleiman' },
  { role: 'Story, Lore & Mystery Design', name: 'Farid Suleiman' },
  { role: 'Case Architecture (CZ-0001 – CZ-0020)', name: 'Farid Suleiman' },
  { role: 'Investigation Systems & Murder Board', name: 'Farid Suleiman' },
  { role: 'Alibi Verification & Audio Forensics', name: 'Farid Suleiman' },
  { role: 'Audio Direction & Voice Casting', name: 'Farid Suleiman' },
  { role: 'Visual Direction & World Building', name: 'Farid Suleiman' },
  { role: 'Interface Design & Experience', name: 'Farid Suleiman' },
  { role: 'Programming & Production', name: 'Farid Suleiman' },
]

/**
 * End Credits & "More Cases Coming Soon" overlay rendered over the exact same
 * animated Precinct 9 city backdrop used on the Title Screen.
 */
export function EndCreditsOverlay() {
  const { creditsOpen } = useGame()
  if (!creditsOpen) return null
  return <EndCreditsContent />
}

function EndCreditsContent() {
  const { creditsOpen, showTitle, career, dispatch } = useGame()
  const [ambientState, setAmbientState] = useState<AmbientSnapshot>(() => ambientNoir.snapshot)
  const [paused, setPaused] = useState(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
  )
  const [previewComplete, setPreviewComplete] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('credits') === 'complete',
  )
  const [finished, setFinished] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const userHoverRef = useRef(false)
  const ambientOn = ambientState.playing

  useEffect(() => {
    return ambientNoir.subscribeState(setAmbientState)
  }, [])

  // Start at top each time the overlay opens
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = 0
  }, [])

  // Escape closes back to whatever view was underneath (Title Screen or board)
  useEffect(() => {
    if (!creditsOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dispatch({ type: 'setCreditsOpen', open: false })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [creditsOpen, dispatch])

  // Smooth cinema-style auto-scroll
  useEffect(() => {
    if (!creditsOpen || paused || finished) return
    const el = scrollRef.current
    if (!el) return

    let rafId = 0
    let lastTime = performance.now()
    let carry = 0
    const speedPxPerSec = 38

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now

      if (!userHoverRef.current) {
        const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
        if (maxScroll > 2) {
          carry += dt * speedPxPerSec
          if (carry >= 1) {
            const step = Math.floor(carry)
            carry -= step
            el.scrollTop = Math.min(maxScroll, el.scrollTop + step)
            if (el.scrollTop >= maxScroll - 1) {
              setFinished(true)
              return
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [creditsOpen, paused, finished])

  if (!creditsOpen) return null

  const displayCareer: CareerRecord = previewComplete
    ? {
        totalSolved: CASE_REGISTRY.length,
        bestScore: 96,
        solvedCases: Object.fromEntries(
          CASE_REGISTRY.map((entry, idx) => [
            entry.id,
            {
              caseId: entry.id,
              caseNumber: entry.number,
              title: entry.title,
              score: [94, 92, 95, 93, 96, 95, 94, 95, 96, 98, 95, 94, 96, 93, 95, 94, 96, 95, 97, 99][idx] ?? 95,
              rank: 'Lead Inspector',
              difficulty: 'detective' as const,
              attempts: 1,
              solvedAt: entry.date,
            },
          ]),
        ) as CareerRecord['solvedCases'],
      }
    : career

  const overallRank = careerRankFromTotal(displayCareer.totalSolved, displayCareer.bestScore)
  const allSolved = displayCareer.totalSolved >= CASE_REGISTRY.length

  const handleReplay = () => {
    const el = scrollRef.current
    if (el) el.scrollTop = 0
    setFinished(false)
    setPaused(false)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Case Zero End Credits and Upcoming Cases"
      className="fixed inset-0 z-[60] flex flex-col justify-between overflow-hidden bg-background"
    >
      <CityBackdrop active={creditsOpen} />

      {/* Top minimal chrome matching TitleScreen */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-6 py-4 sm:px-10">
        <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => ambientNoir.toggle()}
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
            <span className="hidden sm:inline">
              {ambientOn ? `Neon · ${ambientState.trackTitle}` : 'Play Neon Music'}
            </span>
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
          <button
            type="button"
            onClick={() => dispatch({ type: 'setCreditsOpen', open: false })}
            className="rounded-sm border border-border/80 bg-background/60 px-3 py-1.5 font-display text-xs uppercase tracking-wider text-foreground/85 backdrop-blur-sm transition-colors hover:border-primary/60 hover:text-primary"
          >
            {showTitle ? 'Back' : 'Close'}
          </button>
        </div>
      </header>

      {/* Main split showcase */}
      <main className="relative z-10 mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-1 gap-5 overflow-y-auto px-6 py-3 sm:px-10 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-stretch lg:overflow-hidden lg:py-4">
        {/* Left: More Cases Coming Soon & Career Ledger */}
        <section className="flex flex-col justify-between gap-4 rounded-sm border border-primary/30 bg-background/60 p-6 backdrop-blur-md">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
              <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{allSolved ? 'Volume I Complete' : 'Precinct 9 Archive'}</span>
            </div>
            <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              More Cases Coming Soon
            </h2>
            <p className="text-sm leading-relaxed text-foreground/80">
              {allSolved
                ? 'Every active case file in Precinct 9 has been closed. Thank you for mastering all twenty investigations across Meridian City.'
                : 'You’ve reached the end of the current twenty-case archive. Finish any remaining files anytime while we prepare the next chapter of Precinct 9.'}
            </p>

            {/* Compact career ledger stats */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="rounded-sm border border-border/80 bg-background/60 p-2.5">
                <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">Solved</p>
                <p className="mt-0.5 font-display text-base font-bold text-primary">
                  {displayCareer.totalSolved}/{CASE_REGISTRY.length}
                </p>
              </div>
              <div className="rounded-sm border border-border/80 bg-background/60 p-2.5">
                <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">Best</p>
                <p className="mt-0.5 font-display text-base font-bold text-foreground">
                  {displayCareer.bestScore > 0 ? `${displayCareer.bestScore}` : '—'}
                </p>
              </div>
              <div className="rounded-sm border border-border/80 bg-background/60 p-2.5">
                <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">Rank</p>
                <p className="mt-0.5 truncate font-display text-[11px] font-bold text-foreground" title={overallRank}>
                  {overallRank}
                </p>
              </div>
            </div>

            {/* Five-case archive recap */}
            <ul className="mt-1 flex flex-col gap-1.5">
              {CASE_REGISTRY.map((entry) => {
                const solvedRec = displayCareer.solvedCases[entry.id]
                const unlocked = isCaseUnlocked(entry.id, displayCareer)
                return (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 rounded-sm border border-border/60 bg-background/50 px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {solvedRec ? (
                        <CheckCircle2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      ) : unlocked ? (
                        <span className="size-2 shrink-0 rounded-full bg-primary/40" aria-hidden="true" />
                      ) : (
                        <Lock className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <span className="truncate text-foreground/90">
                        <span className="font-mono text-[10px] text-primary">{entry.number}</span> · {entry.title}
                      </span>
                    </div>
                    <span className="shrink-0 font-display text-[10px] uppercase tracking-wider text-muted-foreground">
                      {solvedRec ? `${solvedRec.score}/100` : unlocked ? 'Open' : 'Locked'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'setCreditsOpen', open: false })
                dispatch({ type: 'openCaseSelector' })
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-sm bg-primary px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90"
            >
              <FolderOpen className="size-3.5" aria-hidden="true" />
              Case Files
            </button>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'setCreditsOpen', open: false })
                dispatch({ type: 'openTitle' })
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-sm border border-primary/45 bg-background/70 px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Home className="size-3.5" aria-hidden="true" />
              Title Screen
            </button>
          </div>
        </section>

        {/* Right: Cinema-style scrolling End Credits */}
        <section className="relative flex min-h-[380px] flex-col overflow-hidden rounded-sm border border-primary/25 bg-background/55 backdrop-blur-md lg:min-h-0">
          {/* Top / bottom gradient masks for cinematic roll */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-background/90 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-12 z-10 h-16 bg-gradient-to-t from-background/90 to-transparent"
          />

          <div
            ref={scrollRef}
            onMouseEnter={() => {
              userHoverRef.current = true
            }}
            onMouseLeave={() => {
              userHoverRef.current = false
            }}
            onTouchStart={() => {
              userHoverRef.current = true
            }}
            onTouchEnd={() => {
              userHoverRef.current = false
            }}
            className="flex-1 overflow-y-auto px-6 py-16 text-center sm:px-12"
          >
            <div className="mx-auto flex max-w-lg flex-col items-center gap-10 pb-20 pt-6">
              {/* Opening title card */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative size-16 overflow-hidden rounded-sm border border-primary/60 bg-black shadow-[0_0_28px_oklch(0.78_0.14_205_/_30%)]">
                  <Image
                    src="/assets/aistudio/mm_87e4f97e.jpeg"
                    alt="Case Zero emblem"
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <p className="font-display text-[11px] uppercase tracking-[0.32em] text-primary">
                  Cyber-Noir Detective Anthology · 2087
                </p>
                <h1 className="font-display text-4xl font-bold tracking-[0.14em] text-foreground sm:text-5xl">
                  Case Zero
                </h1>
                <p className="mt-1 font-display text-xs uppercase tracking-[0.26em] text-muted-foreground">
                  End Credits
                </p>
              </div>

              <div className="h-px w-24 bg-primary/40" aria-hidden="true" />

              {/* Single-creator credit roll */}
              <div className="flex w-full flex-col gap-7">
                {CREDIT_ROLES.map((item) => (
                  <div key={item.role} className="flex flex-col items-center gap-1">
                    <span className="font-display text-[11px] uppercase tracking-[0.24em] text-primary/90">
                      {item.role}
                    </span>
                    <span className="font-display text-2xl font-bold tracking-[0.1em] text-foreground sm:text-3xl">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>

              <div className="h-px w-24 bg-primary/40" aria-hidden="true" />

              {/* Cases featured */}
              <div className="flex flex-col items-center gap-3">
                <p className="font-display text-[11px] uppercase tracking-[0.28em] text-primary">
                  Cases Featured in Volume I
                </p>
                <ul className="flex flex-col gap-2 text-sm text-foreground/85">
                  {CASE_REGISTRY.map((entry) => (
                    <li key={entry.id}>
                      <span className="font-mono text-xs text-primary">{entry.number}</span>
                      <span className="mx-2 text-muted-foreground">—</span>
                      <span className="font-display tracking-wide">{entry.title}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="h-px w-24 bg-accent/50" aria-hidden="true" />

              {/* Closing card */}
              <div className="flex flex-col items-center gap-2.5 pb-6">
                <p className="font-display text-xs uppercase tracking-[0.3em] text-accent">
                  Transmission Standby
                </p>
                <h3 className="font-display text-2xl font-bold tracking-[0.12em] text-foreground sm:text-3xl">
                  More Cases Coming Soon
                </h3>
                <p className="max-w-sm text-sm leading-relaxed text-foreground/80">
                  Thank you for playing, Detective. Precinct 9 keeps its lights on for the next case.
                </p>
                <p className="pt-3 font-display text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
                  A Game Created Entirely by Farid Suleiman
                </p>
              </div>
            </div>
          </div>

          {/* Credits playback bar */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-background/80 px-4 py-2.5 backdrop-blur-sm">
            <span className="font-display text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              {finished ? 'Credits Complete' : paused ? 'Scroll Paused' : 'Hover to pause · Auto-scrolling'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewComplete((prev) => !prev)}
                aria-pressed={previewComplete}
                className={cn(
                  'rounded-sm border px-2.5 py-1 font-display text-[10px] uppercase tracking-wider transition-colors',
                  previewComplete
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-border text-muted-foreground hover:border-primary hover:text-primary',
                )}
              >
                {previewComplete ? 'Showing 20/20' : 'Preview 20/20'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (finished) {
                    handleReplay()
                  } else {
                    setPaused((p) => !p)
                  }
                }}
                className="flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1 font-display text-[10px] uppercase tracking-wider text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {paused || finished ? (
                  <>
                    <Play className="size-3" aria-hidden="true" />
                    {finished ? 'Replay' : 'Resume'}
                  </>
                ) : (
                  <>
                    <Pause className="size-3" aria-hidden="true" />
                    Pause
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleReplay}
                className="flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1 font-display text-[10px] uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                Top
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet bottom attribution */}
      <footer className="relative z-10 flex items-center justify-between gap-4 px-6 py-3.5 text-xs text-foreground/75 sm:px-10">
        <span>Precinct 9 · Cases 001–020</span>
        <span>A game by Farid Suleiman</span>
      </footer>
    </div>
  )
}
