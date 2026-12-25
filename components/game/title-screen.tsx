'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, SkipForward, Zap, ZapOff } from 'lucide-react'
import { ambientNoir, type AmbientSnapshot } from '@/lib/audio/ambient'
import { cn } from '@/lib/utils'
import { CityBackdrop } from './city-backdrop'
import { useGame } from './game-provider'

/**
 * Full-viewport animated cyber-noir landing screen built over the shared
 * Precinct 9 animated city backdrop.
 */
export function TitleScreen() {
  const { showTitle, creditsOpen, accepted, dispatch } = useGame()
  const [ambientState, setAmbientState] = useState<AmbientSnapshot>(() => ambientNoir.snapshot)
  const ambientOn = ambientState.playing

  useEffect(() => {
    return ambientNoir.subscribeState(setAmbientState)
  }, [])

  if (!showTitle || creditsOpen) return null

  return (
    <div
      role="region"
      aria-label="Case Zero Welcome Screen"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-background"
    >
      <CityBackdrop active={showTitle && !creditsOpen} />

      {/* Top minimal chrome */}
      <header className="relative z-10 flex items-center justify-between gap-6 px-6 py-5 sm:px-10">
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
        <div className="flex items-center gap-1.5">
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
      <footer className="relative z-10 flex items-center justify-between gap-4 px-6 py-4 text-xs text-foreground/75 sm:px-10">
        <span>Five active investigations · Cases 001–005</span>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline">Daily free Inspector hint included</span>
          <button
            type="button"
            onClick={() => dispatch({ type: 'setCreditsOpen', open: true })}
            className="rounded-sm border border-primary/40 bg-background/60 px-3 py-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-primary backdrop-blur-sm transition-colors hover:border-primary hover:bg-primary/15"
          >
            End Credits
          </button>
        </div>
      </footer>
    </div>
  )
}
