'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Award, CheckCircle2, Lock, Shield, ShieldAlert, Sparkles } from 'lucide-react'
import { DIFFICULTY_CONFIG, DIFFICULTY_ORDER, type Difficulty } from '@/lib/case-data'
import { CASE_LIST, getCaseBundle } from '@/lib/cases'
import { CASE_REGISTRY, careerRankFromTotal, isCaseUnlocked } from '@/lib/cases/registry'
import type { CaseKey } from '@/lib/cases/types'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

const DIFFICULTY_ICONS: Record<Difficulty, React.ComponentType<{ className?: string }>> = {
  rookie: Sparkles,
  detective: Shield,
  hardboiled: ShieldAlert,
}

export function IntroOverlay() {
  const { accepted, showTitle, caseKey, playerProfile, career, dispatch } = useGame()
  const [selectedCaseDraft, setSelectedCase] = useState<CaseKey | null>(null)
  const [nameDraft, setName] = useState<string | null>(null)
  const [ageDraft, setAge] = useState<string | null>(null)
  const [difficultyDraft, setDifficulty] = useState<Difficulty | null>(null)
  const [error, setError] = useState<string | null>(null)

  const selectedCase = selectedCaseDraft ?? caseKey
  const name = nameDraft ?? playerProfile?.name ?? ''
  const age = ageDraft ?? (playerProfile?.age ? String(playerProfile.age) : '')
  const difficulty = difficultyDraft ?? playerProfile?.difficulty ?? 'detective'

  if (showTitle || accepted) return null

  const previewCase = getCaseBundle(selectedCase)
  const activeConfig = DIFFICULTY_CONFIG[difficulty]
  const careerRank = careerRankFromTotal(career.totalSolved, career.bestScore)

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

    if (!isCaseUnlocked(selectedCase, career)) {
      setError('Complete Case 04 (The Daughter’s Confession) to unlock Case 05.')
      return
    }

    setError(null)
    dispatch({
      type: 'accept',
      caseKey: selectedCase,
      profile: {
        name: trimmedName.slice(0, 32),
        age: Math.round(parsedAge),
        difficulty,
      },
    })
  }

  return (
    <Modal title="Incoming Case Files — Precinct 9 Intake" wide>
      <div className="flex max-h-[82dvh] flex-col gap-5 overflow-y-auto md:flex-row">
        <div className="flex flex-col gap-3 md:w-72 md:shrink-0">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-border">
            <Image
              src={previewCase.coverImage}
              alt={`${previewCase.title} cover scene`}
              fill
              sizes="288px"
              className="object-cover"
              priority
            />
          </div>
          <p className="font-display text-[11px] uppercase tracking-[0.25em] text-primary">
            {previewCase.number} · {previewCase.date}
          </p>
          <h3 className="font-display text-xl font-bold uppercase leading-tight text-balance">
            {previewCase.title}
          </h3>
          <p className="text-xs italic text-primary/90">&ldquo;{previewCase.tagline}&rdquo;</p>
          <p className="text-xs leading-relaxed text-muted-foreground">{previewCase.briefing}</p>

          {/* Interactive Case Anthology Selector */}
          <div className="mt-1 flex flex-col gap-1.5 border-t border-border pt-3">
            <p className="flex items-center justify-between font-display text-[10px] uppercase tracking-widest text-muted-foreground">
              <span>Select Case File</span>
              {career.totalSolved > 0 && (
                <span className="flex items-center gap-1 text-primary">
                  <Award className="size-3" aria-hidden="true" />
                  {careerRank}
                </span>
              )}
            </p>
            {CASE_LIST.map((entry) => {
              const solved = career.solvedCases[entry.id]
              const unlocked = isCaseUnlocked(entry.id, career)
              const regEntry = CASE_REGISTRY.find((r) => r.id === entry.id)
              const isSelected = selectedCase === entry.id
              return (
                <button
                  key={entry.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (!unlocked) return
                    setError(null)
                    setSelectedCase(entry.id)
                  }}
                  aria-pressed={isSelected}
                  title={
                    !unlocked && regEntry?.requiresSolved
                      ? `Complete ${regEntry.requiresSolved.toUpperCase()} to unlock this investigation.`
                      : undefined
                  }
                  className={cn(
                    'flex w-full items-start justify-between gap-2 rounded-sm border px-2.5 py-2 text-left text-xs transition-colors',
                    !unlocked
                      ? 'cursor-not-allowed border-border/50 bg-muted/15 text-muted-foreground/60 opacity-75'
                      : isSelected
                        ? 'border-primary bg-primary/15 text-foreground'
                        : 'border-border bg-muted/30 text-muted-foreground hover:border-primary/50 hover:text-foreground',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="relative h-11 w-14 shrink-0 overflow-hidden rounded-sm border border-border/80">
                      <Image
                        src={entry.coverImage}
                        alt={`${entry.title} preview`}
                        fill
                        sizes="56px"
                        className={cn('object-cover', !unlocked && 'grayscale opacity-50')}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-wider">
                        {solved ? (
                          <CheckCircle2 className="size-3 shrink-0 text-primary" aria-hidden="true" />
                        ) : !unlocked ? (
                          <Lock className="size-3 shrink-0 text-accent/80" aria-hidden="true" />
                        ) : null}
                        <span className={isSelected && unlocked ? 'text-primary' : undefined}>{entry.number}</span>
                      </p>
                      <p className="truncate text-[11px] font-semibold text-foreground">{entry.title}</p>
                      <p className="line-clamp-1 text-[10px] text-muted-foreground">
                        {!unlocked
                          ? `Locked · Solve ${regEntry?.requiresSolved?.toUpperCase() ?? 'prior case'} first`
                          : entry.tagline}
                      </p>
                    </div>
                  </div>
                  {solved ? (
                    <span className="shrink-0 font-mono text-[10px] text-primary">
                      {solved.score}/100
                    </span>
                  ) : !unlocked ? (
                    <span className="shrink-0 font-display text-[9px] uppercase tracking-wider text-accent/80">
                      Locked
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex min-w-0 flex-1 flex-col gap-4 border-t border-border pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <div>
            <p className="font-display text-[11px] uppercase tracking-[0.2em] text-primary">
              Register Your Badge
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Suspects react to your identity and remember everything you uncover across each investigation.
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
                {activeConfig.label} Rules · {previewCase.number}
              </p>
              <ul className="mt-1.5 grid grid-cols-1 gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                {activeConfig.perks.map((perk, idx) => (
                  <li key={perk} className="flex items-start gap-1.5">
                    <span className={difficulty === 'hardboiled' ? 'text-accent' : 'text-primary'}>·</span>
                    <span>
                      {difficulty === 'rookie' && idx === 0 ? previewCase.rookieExtraLocationLabel : perk}
                    </span>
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
              {({
                'cz-0020': 'Season Finale: IA internal betrayal, cloned badge audit, and thermite vault breach.',
                'cz-0019': 'Analog darkroom asphyxiation, jammed light-trap door, and 1998 glass proof negative.',
                'cz-0018': '9,000m cabin depressurization, spoofed 0m pitot firmware, and blueprint escrow leak.',
                'cz-0017': 'Zero-metal ceramic zip weapon smuggled through exempted courthouse book carts.',
                'cz-0016': '70m subsea bulkhead flood, PLC Cabin #2 override, and pneumatic core fraud.',
                'cz-0015': 'Live esports booth electrocution, 160-BPM ground-fault shunt, and $12M match-fixing.',
                'cz-0014': 'Unscheduled Overhead Crane #2 magnet drop and brittle armor-steel contract fraud.',
                'cz-0013': '12-minute ICU blackout, federal witness optic extraction, and potassium IV swap.',
                'cz-0012': 'Bio-Dome orchid auction coat-check inhaler swap and synthetic peptide genome theft.',
                'cz-0011': '180 km/h mag-lev underbody drone extraction, Dispatch Desk #1 override, and CO2 purge.',
                'cz-0010': 'Live hostage rescue, acoustic chime cipher, and off-tempo mechanical puzzle.',
                'cz-0009': 'Theater arson cover-up, pre-fire trauma forensics, and wireless DMX cue audit.',
                'cz-0008': 'Storm-locked offshore poisoning puzzle, lipid capsule forensics, and reef fraud.',
                'cz-0007': 'Sealed cryo-vault heist, slow-cure UV varnish physics, and remote purge trace.',
                'cz-0006': 'Psychological thriller, authoritative forensic timeline, and 6-point responsibility review.',
                'cz-0005': '9-stage conspiracy map, layered knowledge boundaries, and network responsibility analysis.',
                'cz-0004': 'False confession review, 9-stage progression, and unlocks Case 05 upon solving.',
                'cz-0003': '8-stage progression, evidence reliability grading, and secret transit cover-up.',
                'cz-0002': 'Audio forensics, reversed tapes, and signal reconstruction unlocked.',
              } as Record<string, string>)[selectedCase] ??
                'Explore, confront suspects, connect strings, issue the warrant.'}
            </span>
            <button
              type="submit"
              className="rounded-sm bg-primary px-6 py-2.5 font-display text-sm font-bold uppercase tracking-[0.22em] text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open {previewCase.number}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  )
}
