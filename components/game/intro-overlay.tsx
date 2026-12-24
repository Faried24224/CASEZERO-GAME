'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { Shield, ShieldAlert, Sparkles } from 'lucide-react'
import {
  CASE_FILE,
  DIFFICULTY_CONFIG,
  DIFFICULTY_ORDER,
  type Difficulty,
} from '@/lib/case-data'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

const DIFFICULTY_ICONS: Record<Difficulty, React.ComponentType<{ className?: string }>> = {
  rookie: Sparkles,
  detective: Shield,
  hardboiled: ShieldAlert,
}

export function IntroOverlay() {
  const { accepted, playerProfile, dispatch } = useGame()
  const [name, setName] = useState(playerProfile?.name ?? '')
  const [age, setAge] = useState(playerProfile?.age ? String(playerProfile.age) : '')
  const [difficulty, setDifficulty] = useState<Difficulty>(playerProfile?.difficulty ?? 'detective')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!playerProfile) return
    setName((prev) => prev || playerProfile.name)
    setAge((prev) => prev || String(playerProfile.age))
    setDifficulty(playerProfile.difficulty)
  }, [playerProfile])

  if (accepted) return null

  const activeConfig = DIFFICULTY_CONFIG[difficulty]

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    const parsedAge = Number(age)

    if (trimmedName.length < 2) {
      setError('Enter your detective name (at least 2 characters).')
      return
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 13 || parsedAge > 120) {
      setError('Enter a valid age between 13 and 120.')
      return
    }

    setError(null)
    dispatch({
      type: 'accept',
      profile: {
        name: trimmedName.slice(0, 32),
        age: Math.round(parsedAge),
        difficulty,
      },
    })
  }

  return (
    <Modal title="Incoming Case File — Detective Intake" wide>
      <div className="flex max-h-[82dvh] flex-col gap-5 overflow-y-auto md:flex-row">
        <div className="flex flex-col gap-3 md:w-64 md:shrink-0">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-border">
            <Image
              src="/case/crime-scene.png"
              alt="The crime scene in Penthouse 404"
              fill
              sizes="256px"
              className="object-cover"
              priority
            />
          </div>
          <p className="font-display text-[11px] uppercase tracking-[0.25em] text-primary">
            {CASE_FILE.number} · Priority: Black
          </p>
          <h3 className="font-display text-xl font-bold uppercase leading-tight text-balance">
            {CASE_FILE.title}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">{CASE_FILE.briefing}</p>
        </div>

        <form onSubmit={onSubmit} className="flex min-w-0 flex-1 flex-col gap-4 border-t border-border pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <div>
            <p className="font-display text-[11px] uppercase tracking-[0.2em] text-primary">
              Register Your Badge
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Suspects react to your identity and remember everything you uncover across the case.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_110px]">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">
                Detective Name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={32}
                required
                placeholder="e.g. K. Mercer"
                autoComplete="name"
                autoFocus
                className="rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">
                Age
              </span>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                min={13}
                max={120}
                required
                placeholder="32"
                className="rounded-sm border border-input bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-display text-[10px] uppercase tracking-widest text-muted-foreground">
              Difficulty Level
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DIFFICULTY_ORDER.map((id) => {
                const cfg = DIFFICULTY_CONFIG[id]
                const Icon = DIFFICULTY_ICONS[id]
                const selected = difficulty === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDifficulty(id)}
                    aria-pressed={selected}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-sm border p-3 text-left transition-colors',
                      selected
                        ? id === 'hardboiled'
                          ? 'border-accent bg-accent/15 text-foreground'
                          : 'border-primary bg-primary/15 text-foreground'
                        : 'border-border bg-background/60 text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                    )}
                  >
                    <span className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider">
                      <Icon
                        className={cn(
                          'size-3.5',
                          selected
                            ? id === 'hardboiled'
                              ? 'text-accent'
                              : 'text-primary'
                            : 'text-muted-foreground',
                        )}
                        aria-hidden="true"
                      />
                      {cfg.label}
                    </span>
                    <span className="text-[11px] leading-snug text-muted-foreground">{cfg.tagline}</span>
                  </button>
                )
              })}
            </div>

            <div
              className={cn(
                'mt-1 rounded-sm border bg-muted/40 p-3',
                difficulty === 'hardboiled' ? 'border-accent/40' : 'border-primary/30',
              )}
            >
              <p
                className={cn(
                  'font-display text-[10px] uppercase tracking-widest',
                  difficulty === 'hardboiled' ? 'text-accent' : 'text-primary',
                )}
              >
                {activeConfig.label} Rules
              </p>
              <ul className="mt-1.5 grid grid-cols-1 gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                {activeConfig.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-1.5">
                    <span className={difficulty === 'hardboiled' ? 'text-accent' : 'text-primary'}>·</span>
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="text-xs text-accent">
              {error}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-muted-foreground">
              Explore, confront suspects, connect strings, issue the warrant.
            </span>
            <button
              type="submit"
              className="rounded-sm bg-primary px-6 py-2.5 font-display text-sm font-bold uppercase tracking-[0.22em] text-primary-foreground transition-opacity hover:opacity-90"
            >
              Accept Case
            </button>
          </div>
        </form>
      </div>
    </Modal>
  )
}
