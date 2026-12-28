'use client'

import Image from 'next/image'
import { CheckCircle2, FileText, FolderOpen, Lock, MailWarning, MapPin, Search } from 'lucide-react'
import { computeInvestigationStages } from '@/lib/cases'
import type { EvidenceReliability } from '@/lib/cases/types'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { SectionTitle } from './section-title'

function reliabilityClass(r?: EvidenceReliability): string {
  switch (r) {
    case 'Corroborated':
      return 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
    case 'Verified':
      return 'border-primary/50 bg-primary/10 text-primary'
    case 'Partially verified':
      return 'border-sky-400/40 bg-sky-500/10 text-sky-300'
    case 'Disputed':
      return 'border-accent/50 bg-accent/10 text-accent'
    default:
      return 'border-border bg-muted/60 text-muted-foreground'
  }
}

export function CaseFilesSidebar() {
  const {
    activeCase,
    explored,
    explore,
    discovered,
    inspectedClues,
    interviewedCharacters,
    getEffectiveReliability,
    dispatch,
  } = useGame()
  const clues = activeCase.clues.filter((c) => discovered.includes(c.id))
  const { stages, currentStage } = computeInvestigationStages(activeCase, {
    explored,
    discovered,
    inspectedClues,
    interviewedCharacters,
  })
  const completedStages = stages.filter((s) => s.completed).length

  return (
    <aside aria-label="Case files" className="flex flex-col gap-5 overflow-y-auto border-r border-primary/25 bg-sidebar p-4">
      <section className="flex flex-col gap-3">
        <SectionTitle icon={<FolderOpen className="size-4" aria-hidden="true" />}>Case Briefing</SectionTitle>
        <p className="rounded-sm border border-dashed border-primary/30 bg-background/60 p-3 font-display text-sm italic leading-relaxed text-muted-foreground">
          {activeCase.briefing}
        </p>
        {activeCase.anonymousMessage && (
          <div className="rounded-sm border border-accent/40 bg-accent/5 p-2.5">
            <p className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-widest text-accent">
              <MailWarning className="size-3.5" aria-hidden="true" />
              Anonymous Precinct Dispatch
            </p>
            <p className="mt-1 font-mono text-[11px] leading-relaxed text-foreground/90">
              &ldquo;{activeCase.anonymousMessage}&rdquo;
            </p>
          </div>
        )}
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-sm bg-muted p-2">
            <dt className="font-display uppercase tracking-wider text-muted-foreground">{activeCase.victimLabel}</dt>
            <dd className="mt-1 text-foreground">{activeCase.victimValue}</dd>
          </div>
          <div className="rounded-sm bg-muted p-2">
            <dt className="font-display uppercase tracking-wider text-muted-foreground">{activeCase.timeLabel}</dt>
            <dd className="mt-1 text-foreground">{activeCase.timeValue}</dd>
          </div>
        </dl>
      </section>

      {stages.length > 0 && currentStage && (
        <section className="flex flex-col gap-2 rounded-sm border border-border bg-card/80 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
              Stage {currentStage.stage}/{stages.length} · {currentStage.title}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {completedStages}/{stages.length}
            </span>
          </div>
          <p className="text-[11px] leading-snug text-muted-foreground">{currentStage.description}</p>
          <ol className="mt-1 grid grid-cols-2 gap-1">
            {stages.map((st) => (
              <li
                key={st.stage}
                title={st.unlocked ? st.description : st.unlockHint}
                className={cn(
                  'flex items-center gap-1 rounded-sm border px-1.5 py-1 text-[10px]',
                  st.unlocked
                    ? 'border-primary/40 bg-primary/10 text-foreground'
                    : 'border-border/60 bg-background/40 text-muted-foreground',
                )}
              >
                {st.unlocked ? (
                  <CheckCircle2 className="size-2.5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <Lock className="size-2.5 shrink-0 opacity-60" aria-hidden="true" />
                )}
                <span className="truncate">
                  {st.stage}. {st.title}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle icon={<MapPin className="size-4" aria-hidden="true" />}>Locations</SectionTitle>
        <ul className="flex flex-col gap-2">
          {activeCase.locations.map((loc) => {
            const isExplored = explored.includes(loc.id)
            const req = activeCase.locationRequirements?.[loc.id]
            const isLocked = Boolean(req && !req.requiredClues.every((cid) => discovered.includes(cid)))
            return (
              <li key={loc.id} className="overflow-hidden rounded-sm border border-border bg-card">
                {isExplored && loc.image && (
                  <div className="relative aspect-[16/7]">
                    <Image src={loc.image} alt={`${loc.name} interior`} fill sizes="300px" className="object-cover" />
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{loc.name}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {isLocked && req ? req.lockedReason : loc.description}
                    </p>
                  </div>
                  {isExplored ? (
                    <span className="shrink-0 font-display text-[10px] uppercase tracking-widest text-primary">
                      ● Secured
                    </span>
                  ) : isLocked ? (
                    <button
                      type="button"
                      onClick={() => explore(loc.id)}
                      title={req?.lockedReason}
                      className="flex shrink-0 items-center gap-1 rounded-sm border border-border bg-muted/60 px-2 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-accent/60 hover:text-accent"
                    >
                      <Lock className="size-3" aria-hidden="true" />
                      Locked
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => explore(loc.id)}
                      className="flex shrink-0 items-center gap-1 rounded-sm border border-primary/60 px-2 py-1 font-display text-[11px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      <Search className="size-3" aria-hidden="true" />
                      Explore
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle icon={<FileText className="size-4" aria-hidden="true" />}>
          Discovered Clues · {clues.length}
        </SectionTitle>
        <ul className="flex flex-col gap-2">
          {clues.map((clue) => (
            <li key={clue.id}>
              <button
                type="button"
                onClick={() => dispatch({ type: 'openClue', id: clue.id })}
                className="flex w-full items-start gap-3 rounded-sm border border-border bg-card p-2 text-left transition-colors hover:border-primary/60"
              >
                {clue.image ? (
                  <Image
                    src={clue.image}
                    alt=""
                    width={44}
                    height={44}
                    className="size-11 shrink-0 rounded-sm object-cover"
                  />
                ) : (
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-paper text-paper-foreground">
                    <FileText className="size-5" aria-hidden="true" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm font-medium">
                      {clue.code ? `${clue.code} · ` : ''}{clue.title}
                    </span>
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-[10px] uppercase tracking-widest text-primary">
                      {clue.kind}
                    </span>
                    {(() => {
                      const effRel = getEffectiveReliability(clue)
                      if (!effRel) return null
                      return (
                        <span
                          className={cn(
                            'rounded-sm border px-1 py-px font-display text-[8px] uppercase tracking-wider',
                            reliabilityClass(effRel),
                          )}
                        >
                          {effRel}
                        </span>
                      )
                    })()}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{clue.caption}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  )
}
