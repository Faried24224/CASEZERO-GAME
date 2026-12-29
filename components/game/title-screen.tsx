'use client'

import Image from 'next/image'
import { useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, Info, Lock, LogOut, Play, Settings, Sparkles } from 'lucide-react'
import { PwaInstallButton } from '@/components/pwa/pwa-support'
import { CASE_REGISTRY, careerRankFromTotal, isCaseUnlocked } from '@/lib/cases/registry'
import { CityBackdrop } from './city-backdrop'
import { CREDIT_ROLES } from './end-credits-overlay'
import { useGame } from './game-provider'
import { Modal } from './modal'
import { SettingsModal } from './settings-modal'

/**
 * Full-viewport animated cyber-noir landing screen built over the shared
 * Precinct 9 animated city backdrop.
 */
export function TitleScreen() {
  const { showTitle, creditsOpen, accepted, career, dispatch } = useGame()
  const [aboutOpen, setAboutOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false)
  const [exited, setExited] = useState(false)

  if (!showTitle || creditsOpen) return null

  const handleExit = () => {
    setExitConfirmOpen(false)
    try {
      const nativeBridge = (window as Window & { CaseZeroNative?: { exitApp?: () => void } }).CaseZeroNative
      if (nativeBridge && typeof nativeBridge.exitApp === 'function') {
        nativeBridge.exitApp()
        return
      }
    } catch {
      // fall through to web close
    }
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {})
      }
      window.close()
    } catch {
      // browsers may block script close on normal tabs
    }
    setExited(true)
  }

  const overallRank = careerRankFromTotal(career.totalSolved, career.bestScore)
  const allSolved = career.totalSolved >= CASE_REGISTRY.length

  return (
    <div
      role="region"
      aria-label="Case Zero Welcome Screen"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-x-hidden overflow-y-auto bg-background"
    >
      <CityBackdrop active={showTitle && !creditsOpen} />

      {/* Top minimal chrome */}
      <header className="relative z-10 flex shrink-0 items-center justify-between gap-4 px-5 py-4 sm:px-10 sm:py-5 [@media(max-height:540px)]:px-4 [@media(max-height:540px)]:py-1.5">
        <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
          <span className="relative size-8 shrink-0 overflow-hidden rounded-sm border border-primary/60 bg-black shadow-[0_0_16px_oklch(0.78_0.14_205_/_28%)] [@media(max-height:540px)]:size-6">
            <Image
              src="/assets/aistudio/mm_87e4f97e.jpeg"
              alt="Case Zero icon"
              fill
              sizes="32px"
              className="object-cover"
              priority
            />
          </span>
          <span className="font-display text-sm font-bold tracking-[0.22em] text-foreground [@media(max-height:540px)]:text-xs">
            Precinct 9
          </span>
        </div>

        <div className="flex items-center gap-2">
          <PwaInstallButton />
        </div>
      </header>

      {/* Top-right title lockup with vertical action stack nudged down near the bottom and slightly left */}
      <main className="relative z-10 flex min-h-0 flex-1 items-stretch justify-end px-5 pb-3 pt-4 sm:px-10 sm:pb-4 sm:pt-6 lg:pr-14 lg:pt-8 [@media(max-height:540px)]:px-5 [@media(max-height:540px)]:pb-2 [@media(max-height:540px)]:pt-0.5">
        <div className="flex flex-col items-end gap-4 text-right [@media(max-height:540px)]:gap-1.5">
          <div className="flex flex-row-reverse items-center gap-3.5 [@media(max-height:540px)]:gap-2.5">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-sm border border-primary/50 bg-black shadow-[0_0_24px_oklch(0.78_0.14_205_/_26%)] sm:size-16 [@media(max-height:540px)]:size-11">
              <Image
                src="/assets/aistudio/mm_87e4f97e.jpeg"
                alt="Case Zero emblem"
                fill
                sizes="64px"
                className="object-cover"
                priority
              />
              {/* Occasional eyelid blink strictly over the eye region (leaves CZ intact below) */}
              <span
                aria-hidden="true"
                className="emblem-lid-top pointer-events-none absolute inset-x-[6%] top-[18%] h-[26%] bg-black"
              />
              <span
                aria-hidden="true"
                className="emblem-lid-bottom pointer-events-none absolute inset-x-[6%] top-[43%] h-[26%] bg-black"
              />
              <span
                aria-hidden="true"
                className="emblem-blink-seam pointer-events-none absolute inset-x-[15%] top-[43%] h-[1.5px] bg-primary shadow-[0_0_6px_var(--primary)]"
              />
            </div>
            <div className="flex flex-col gap-1 [@media(max-height:540px)]:gap-0">
              <p className="font-display text-[11px] font-medium uppercase tracking-[0.24em] text-primary drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] [@media(max-height:540px)]:text-[9px]">
                Cyber-Noir Anthology · 2087
              </p>
              <h1 className="font-display text-4xl font-bold leading-[1.02] tracking-tight text-foreground drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-6xl [@media(max-height:540px)]:text-3xl">
                Case Zero
              </h1>
            </div>
          </div>

          <nav
            aria-label="Title screen actions"
            className="mb-1 mr-4 mt-auto flex w-44 flex-col gap-2 sm:mb-2 sm:mr-10 lg:mr-14 [@media(max-height:540px)]:mb-0 [@media(max-height:540px)]:mr-2 [@media(max-height:540px)]:w-40 [@media(max-height:540px)]:gap-1.5"
          >
            {accepted && (
              <button
                type="button"
                onClick={() => dispatch({ type: 'resumeFromTitle' })}
                className="group cyber-btn-start-glow relative w-full cursor-pointer transition-[filter,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="cyber-cut-bar block bg-gradient-to-br from-primary via-primary/70 to-[oklch(0.62_0.15_215)] p-[1.5px]">
                  <span className="cyber-cut-bar relative flex h-9 items-center justify-center gap-1.5 overflow-hidden bg-[oklch(0.18_0.035_235_/_90%)] px-3.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-primary backdrop-blur-sm transition-colors group-hover:bg-[oklch(0.24_0.055_225_/_92%)] [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:text-[10px]">
                    <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-[2px] h-px bg-primary/45" />
                    <span aria-hidden="true" className="cyber-sheen cyber-sheen-active" />
                    <Play className="relative size-3.5 shrink-0 [@media(max-height:540px)]:size-3" aria-hidden="true" />
                    <span className="relative">Resume</span>
                  </span>
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => dispatch({ type: 'startFromTitle' })}
              className="group cyber-btn-start-glow relative w-full cursor-pointer transition-[filter,transform] duration-150 hover:brightness-110 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="cyber-cut-bar block bg-gradient-to-br from-[oklch(0.96_0.07_200)] via-primary to-[oklch(0.58_0.15_215)] p-[1.5px]">
                <span className="cyber-cut-bar relative flex h-9 items-center justify-center gap-1.5 overflow-hidden bg-gradient-to-r from-[oklch(0.76_0.13_208)] via-[oklch(0.84_0.13_200)] to-[oklch(0.74_0.14_212)] px-4 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary-foreground [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:text-[10px]">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-[2px] h-px bg-[oklch(0.98_0.03_200_/_55%)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-[2px] right-3 h-px w-6 bg-[oklch(0.16_0.02_245_/_35%)]" />
                  <span aria-hidden="true" className="cyber-sheen cyber-sheen-active" />
                  <span className="relative">Start</span>
                  <ArrowRight
                    className="relative size-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 [@media(max-height:540px)]:size-3"
                    aria-hidden="true"
                  />
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="group relative w-full cursor-pointer transition-[filter,transform] duration-150 hover:drop-shadow-[0_0_12px_oklch(0.8_0.13_205_/_28%)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="cyber-cut-bar-alt block bg-gradient-to-br from-primary/55 via-border to-primary/25 p-[1.5px] transition-colors group-hover:from-primary/85 group-hover:to-primary/50">
                <span className="cyber-cut-bar-alt relative flex h-9 items-center justify-center gap-1.5 overflow-hidden bg-[oklch(0.16_0.02_245_/_82%)] px-3.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground backdrop-blur-sm transition-colors group-hover:bg-[oklch(0.21_0.035_235_/_88%)] group-hover:text-primary [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:text-[10px]">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-[2px] h-px bg-primary/25" />
                  <span aria-hidden="true" className="cyber-sheen cyber-sheen-active" />
                  <Settings className="relative size-3.5 shrink-0 text-primary [@media(max-height:540px)]:size-3" aria-hidden="true" />
                  <span className="relative">Settings</span>
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: 'setHelpOpen', open: true })}
              className="group cyber-btn-help-glow relative w-full cursor-pointer transition-[filter,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="cyber-cut-bar block bg-gradient-to-br from-accent/80 via-accent/45 to-primary/35 p-[1.5px] transition-colors group-hover:from-accent group-hover:to-accent/70">
                <span className="cyber-cut-bar relative flex h-9 items-center justify-center gap-1.5 overflow-hidden bg-[oklch(0.16_0.02_245_/_82%)] px-3.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground backdrop-blur-sm transition-colors group-hover:bg-[oklch(0.21_0.035_325_/_86%)] group-hover:text-accent [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:text-[10px]">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-[2px] h-px bg-accent/30" />
                  <span aria-hidden="true" className="cyber-sheen-subtle" />
                  <BookOpen className="relative size-3.5 shrink-0 text-accent [@media(max-height:540px)]:size-3" aria-hidden="true" />
                  <span className="relative">Help</span>
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="group relative w-full cursor-pointer transition-[filter,transform] duration-150 hover:drop-shadow-[0_0_12px_oklch(0.8_0.13_205_/_32%)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="cyber-cut-bar-alt block bg-gradient-to-br from-primary/70 via-primary/35 to-[oklch(0.55_0.12_225_/_55%)] p-[1.5px] transition-colors group-hover:from-primary group-hover:to-primary/65">
                <span className="cyber-cut-bar-alt relative flex h-9 items-center justify-center gap-1.5 overflow-hidden bg-[oklch(0.16_0.02_245_/_82%)] px-3.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground backdrop-blur-sm transition-colors group-hover:bg-[oklch(0.21_0.038_230_/_88%)] group-hover:text-primary [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:text-[10px]">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-[2px] h-px bg-primary/35" />
                  <span aria-hidden="true" className="cyber-sheen cyber-sheen-active" />
                  <Info className="relative size-3.5 shrink-0 text-primary [@media(max-height:540px)]:size-3" aria-hidden="true" />
                  <span className="relative">About</span>
                </span>
              </span>
            </button>
          </nav>
        </div>

        {/* Bottom-left Exit bar — 3/4 scale (half + quarter) of the right-hand bars */}
        <div className="mb-1 mr-auto mt-auto self-end sm:mb-2 [@media(max-height:540px)]:mb-0 order-first">
          <button
            type="button"
            onClick={() => setExitConfirmOpen(true)}
            aria-label="Exit Case Zero"
            className="group cyber-btn-help-glow relative w-[132px] cursor-pointer transition-[filter,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [@media(max-height:540px)]:w-[120px]"
          >
            <span className="cyber-cut-bar-alt block bg-gradient-to-br from-accent/75 via-accent/40 to-primary/30 p-[1.5px] transition-colors group-hover:from-accent group-hover:to-accent/65">
              <span className="cyber-cut-bar-alt relative flex h-[27px] items-center justify-center gap-1 overflow-hidden bg-[oklch(0.16_0.02_245_/_82%)] px-2.5 font-display text-[9px] font-semibold uppercase tracking-[0.16em] text-foreground backdrop-blur-sm transition-colors group-hover:bg-[oklch(0.21_0.035_325_/_88%)] group-hover:text-accent [@media(max-height:540px)]:h-[21px] [@media(max-height:540px)]:text-[8px]">
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-[2px] h-px bg-accent/30" />
                <span aria-hidden="true" className="cyber-sheen-subtle" />
                <LogOut className="relative size-2.5 shrink-0 text-accent" aria-hidden="true" />
                <span className="relative">Exit</span>
              </span>
            </span>
          </button>
        </div>
      </main>

      {aboutOpen && (
        <Modal title="About Case Zero" onClose={() => setAboutOpen(false)}>
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3.5 border-b border-border pb-3.5">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-sm border border-primary/50 bg-black">
                <Image
                  src="/assets/aistudio/mm_87e4f97e.jpeg"
                  alt="Case Zero emblem"
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <div>
                <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">
                  Cyber-Noir Detective Anthology · 2087
                </p>
                <h3 className="font-display text-lg font-bold uppercase tracking-wide text-foreground">
                  Case Zero — Precinct 9
                </h3>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-foreground/90">
              Step into Precinct 9 and take on unsolved crimes across a neon-soaked city. Gather evidence, connect clues on the board, test alibis, and interrogate suspects who remember every discovery you make.
            </p>

            <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
              <div className="rounded-sm border border-border bg-background/60 p-3">
                <p className="font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
                  Twenty Active Investigations
                </p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  Solve Cases 001–020 across interconnected dossiers, locked locations, and evolving plots.
                </p>
              </div>
              <div className="rounded-sm border border-border bg-background/60 p-3">
                <p className="font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
                  Dynamic Interrogations
                </p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  Confront suspects directly with evidence, log contradictions, and track every testimony.
                </p>
              </div>
              <div className="rounded-sm border border-border bg-background/60 p-3">
                <p className="font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
                  Three Difficulty Levels
                </p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  Choose Rookie, Detective, or Hardboiled to match your preferred pace and challenge.
                </p>
              </div>
              <div className="rounded-sm border border-border bg-background/60 p-3">
                <p className="font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
                  Daily Inspector Hint
                </p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  One free spoiler-free hint from Inspector Hale Rourke resets every day.
                </p>
              </div>
            </div>

            {/* End Credits section embedded directly under About */}
            <section className="flex flex-col gap-4 border-t border-border pt-5">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">
                  <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{allSolved ? 'Volume I Complete' : 'End Credits · Precinct 9 Archive'}</span>
                </div>
                <h4 className="font-display text-lg font-bold uppercase tracking-wide text-foreground">
                  More Cases Coming Soon
                </h4>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {allSolved
                    ? 'Every active case file in Precinct 9 has been closed. Thank you for uncovering the truth behind the Hollow Circle — new investigations are already on the horizon.'
                    : 'Finish any remaining files anytime while we prepare the next chapter of Precinct 9.'}
                </p>
              </div>

              {/* Career ledger stats */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-sm border border-border/80 bg-background/60 p-2.5">
                  <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">Solved</p>
                  <p className="mt-0.5 font-display text-base font-bold text-primary">
                    {career.totalSolved}/{CASE_REGISTRY.length}
                  </p>
                </div>
                <div className="rounded-sm border border-border/80 bg-background/60 p-2.5">
                  <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">Best</p>
                  <p className="mt-0.5 font-display text-base font-bold text-foreground">
                    {career.bestScore > 0 ? `${career.bestScore}` : '—'}
                  </p>
                </div>
                <div className="rounded-sm border border-border/80 bg-background/60 p-2.5">
                  <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">Rank</p>
                  <p className="mt-0.5 truncate font-display text-[11px] font-bold text-foreground" title={overallRank}>
                    {overallRank}
                  </p>
                </div>
              </div>

              {/* Volume I case archive recap */}
              <ul className="flex flex-col gap-1.5">
                {CASE_REGISTRY.map((entry) => {
                  const solvedRec = career.solvedCases[entry.id]
                  const unlocked = isCaseUnlocked(entry.id, career)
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

              {/* Single-creator credits list */}
              <div className="flex flex-col items-center gap-3 rounded-sm border border-border/70 bg-background/45 px-4 py-5 text-center">
                <p className="font-display text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">
                  Credits
                </p>
                <div className="flex w-full flex-col gap-3">
                  {CREDIT_ROLES.map((item) => (
                    <div key={item.role} className="flex flex-col items-center gap-0.5">
                      <span className="font-display text-[10px] uppercase tracking-[0.2em] text-primary/90">
                        {item.role}
                      </span>
                      <span className="font-display text-sm font-bold tracking-[0.08em] text-foreground">
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="my-1 h-px w-16 bg-border" aria-hidden="true" />
                <p className="max-w-xs text-[11px] leading-relaxed text-muted-foreground">
                  Thank you for playing, Detective. Precinct 9 keeps its lights on for the next case.
                </p>
                <p className="font-display text-[10px] uppercase tracking-[0.2em] text-foreground/80">
                  A Game Created Entirely by Farid Suleiman
                </p>
              </div>

              {/* Creator Contact Icons (links only — no visible handles) */}
              <div className="flex flex-col items-center gap-3 border-t border-border/60 pt-4">
                <p className="font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">
                  Contact
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href="https://www.facebook.com/search/top?q=Farid%20Suleiman"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    title="Facebook"
                    className="cyber-cut-sm flex size-11 items-center justify-center border border-primary/40 bg-background/70 text-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary"
                  >
                    <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
                      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.5v3h2.7V21h3.3z" />
                    </svg>
                  </a>

                  <a
                    href="https://instagram.com/ascendxplus"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                    className="cyber-cut-sm flex size-11 items-center justify-center border border-primary/40 bg-background/70 text-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary"
                  >
                    <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
                    </svg>
                  </a>

                  <a
                    href="https://t.me/AscendXplus"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Telegram"
                    title="Telegram"
                    className="cyber-cut-sm flex size-11 items-center justify-center border border-primary/40 bg-background/70 text-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary"
                  >
                    <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
                      <path d="M21.4 4.4 2.9 11.6c-.8.3-.8 1.5 0 1.8l4.7 1.5 1.8 5.4c.2.7 1.1.9 1.6.4l2.7-2.7 4.7 3.4c.7.5 1.7.1 1.9-.7l2.9-14.6c.2-1-.7-2-1.8-1.7zM9.2 14.3l8.6-5.5c.2-.1.4.2.2.3l-7.1 6.4-.3 3.2-1.4-4.4z" />
                    </svg>
                  </a>

                  <a
                    href="mailto:faried24224@gmail.com"
                    aria-label="Gmail"
                    title="Gmail"
                    className="cyber-cut-sm flex size-11 items-center justify-center border border-primary/40 bg-background/70 text-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary"
                  >
                    <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="M3 7l9 6 9-6" />
                    </svg>
                  </a>
                </div>
              </div>

              {/* Privacy & Data Notice (helpful for players and Play Store transparency) */}
              <div className="cyber-cut-sm flex flex-col gap-1.5 border border-primary/25 bg-background/55 px-3.5 py-3 text-left">
                <p className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
                  Privacy &amp; Data Notice
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Your detective profile (name and age), case progress, orientation, and audio preferences are stored locally on your device. If you enable optional Google Cloud Saves, progress syncs privately to your signed-in account. Interrogations and voice playback only transmit your typed/spoken question when an active internet connection is present.
                </p>
              </div>
            </section>

            <div className="cyber-bar-edge-top flex justify-end pt-3">
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                className="cyber-cut-bar bg-primary px-5 py-2 font-display text-xs font-bold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}

      {exitConfirmOpen && (
        <Modal title="Exit Case Zero" onClose={() => setExitConfirmOpen(false)}>
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-relaxed text-foreground/90">
              Your progress is saved on this device{accepted ? ' automatically' : ''}. Leave Precinct 9 for now?
            </p>
            <div className="cyber-bar-edge-top flex items-center justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setExitConfirmOpen(false)}
                className="cyber-cut-sm border border-border bg-background/60 px-4 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-primary/60 hover:text-primary"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="cyber-cut-bar flex items-center gap-1.5 bg-accent px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-accent-foreground transition-opacity hover:opacity-90"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                Exit
              </button>
            </div>
          </div>
        </Modal>
      )}

      {exited && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Session Closed"
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-4 bg-[#050911]/95 px-6 text-center backdrop-blur-md"
        >
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.32em] text-accent">
            Precinct 9 · Offline
          </p>
          <h2 className="font-display text-2xl font-bold uppercase tracking-[0.18em] text-foreground sm:text-3xl">
            Session Closed
          </h2>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
            It is safe to close this browser tab or app window. Your investigation progress has been saved.
          </p>
          <button
            type="button"
            onClick={() => setExited(false)}
            className="cyber-cut-bar mt-2 border border-primary/60 bg-primary/15 px-5 py-2 font-display text-xs font-semibold uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            Return to Title
          </button>
        </div>
      )}
    </div>
  )
}
