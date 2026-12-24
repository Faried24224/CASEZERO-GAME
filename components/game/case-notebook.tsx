'use client'

import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileSearch,
  MapPin,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react'
import { ALIBI_STATUS_LABELS } from '@/lib/case-data'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

export function CaseNotebook() {
  const {
    activeCase,
    getCharacter,
    getClue,
    notebookOpen,
    explored,
    discovered,
    inspectedClues,
    discoveredCharacters,
    interviewedCharacters,
    presentedEvidence,
    statements,
    alibis,
    dispatch,
  } = useGame()

  if (!notebookOpen) return null

  const flaggedStatements = statements.filter((s) => s.flaggedContradiction)

  // Group presented evidence by character for clean confrontation history
  const confrontationsByChar = new Map<string, string[]>()
  for (const entry of presentedEvidence) {
    const existing = confrontationsByChar.get(entry.characterId) ?? []
    if (!existing.includes(entry.clueId)) {
      confrontationsByChar.set(entry.characterId, [...existing, entry.clueId])
    }
  }

  return (
    <Modal
      title="Case Notebook — Breakthrough & Memory Log"
      onClose={() => dispatch({ type: 'setNotebookOpen', open: false })}
      wide
    >
      <div className="flex max-h-[78dvh] flex-col gap-4 overflow-y-auto pr-1">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Everything recorded here is actively remembered across interrogations. Jump straight to any witness, clue, or contradiction to keep the pressure on.
        </p>

        {/* Progress Snapshot */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <SummaryStat
            icon={<MapPin className="size-3.5 text-primary" aria-hidden="true" />}
            label="Locations"
            value={`${explored.length}/${activeCase.locations.length}`}
          />
          <SummaryStat
            icon={<FileSearch className="size-3.5 text-primary" aria-hidden="true" />}
            label="Inspected Clues"
            value={`${inspectedClues.length}/${activeCase.clues.length}`}
          />
          <SummaryStat
            icon={<MessageSquare className="size-3.5 text-primary" aria-hidden="true" />}
            label="Interviewed"
            value={`${interviewedCharacters.length}/${discoveredCharacters.length}`}
          />
          <SummaryStat
            icon={<AlertTriangle className="size-3.5 text-accent" aria-hidden="true" />}
            label="Contradictions"
            value={`${flaggedStatements.length}`}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Evidence Confrontations */}
          <section className="rounded-sm border border-border bg-background/60 p-3">
            <h3 className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
              <FileSearch className="size-3.5" aria-hidden="true" />
              Evidence Confrontations ({presentedEvidence.length})
            </h3>
            {confrontationsByChar.size === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                No evidence presented yet. Open an interrogation and click the magnifying glass tray to confront suspects with discovered clues.
              </p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {Array.from(confrontationsByChar.entries()).map(([charId, clueIds]) => {
                  const ch = getCharacter(charId)
                  if (!ch) return null
                  return (
                    <li key={charId} className="rounded-sm border border-border/80 bg-card p-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold uppercase text-foreground">{ch.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({ type: 'setNotebookOpen', open: false })
                            dispatch({ type: 'openChat', id: ch.id })
                          }}
                          className="font-display text-[9px] uppercase tracking-wider text-primary hover:underline"
                        >
                          Resume Chat
                        </button>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {clueIds.map((cid) => {
                          const clue = getClue(cid)
                          if (!clue) return null
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => {
                                dispatch({ type: 'setNotebookOpen', open: false })
                                dispatch({ type: 'openClue', id: clue.id })
                              }}
                              className="rounded-sm border border-accent/50 bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent hover:bg-accent/20"
                            >
                              {clue.title}
                            </button>
                          )
                        })}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Flagged Contradictions */}
          <section className="rounded-sm border border-border bg-background/60 p-3">
            <h3 className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-widest text-accent">
              <AlertTriangle className="size-3.5" aria-hidden="true" />
              Flagged Contradictions ({flaggedStatements.length})
            </h3>
            {flaggedStatements.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                No contradictions flagged yet. Log quotes during interviews and flag mismatches inside Character Dossiers.
              </p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {flaggedStatements.map((s) => {
                  const ch = getCharacter(s.characterId)
                  return (
                    <li key={s.id} className="rounded-sm border border-accent/40 bg-accent/5 p-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-[10px] font-bold uppercase text-accent">
                          {ch?.name ?? s.characterId} · {s.timestamp}
                        </span>
                        {ch && (
                          <button
                            type="button"
                            onClick={() => {
                              dispatch({ type: 'setNotebookOpen', open: false })
                              dispatch({ type: 'openDossier', id: ch.id })
                            }}
                            className="font-display text-[9px] uppercase tracking-wider text-primary hover:underline"
                          >
                            Dossier
                          </button>
                        )}
                      </div>
                      <p className="mt-1 font-medium text-foreground">{s.summary}</p>
                      <p className="mt-0.5 italic text-muted-foreground">&ldquo;{s.quote}&rdquo;</p>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Contacted Characters & Alibi Snapshot */}
        <section className="rounded-sm border border-border bg-background/60 p-3">
          <h3 className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
            <BookOpen className="size-3.5" aria-hidden="true" />
            Discovered Contacts &amp; Interview Status ({discoveredCharacters.length}/{activeCase.characters.length})
          </h3>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activeCase.characters.filter((c) => discoveredCharacters.includes(c.id)).map((ch) => {
              const spoken = interviewedCharacters.includes(ch.id)
              const alibi = alibis.find((a) => a.characterId === ch.id)
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'setNotebookOpen', open: false })
                    dispatch({ type: 'openChat', id: ch.id })
                  }}
                  className="flex flex-col gap-1 rounded-sm border border-border bg-card p-2 text-left transition-colors hover:border-primary/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-display text-xs font-bold uppercase text-foreground">
                      {ch.name}
                    </span>
                    {spoken && <CheckCircle2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />}
                  </div>
                  <span className="truncate text-[10px] text-muted-foreground">
                    {spoken ? 'Interviewed' : 'Not yet questioned'} · {ch.role}
                  </span>
                  {alibi && (
                    <span
                      className={cn(
                        'font-display text-[9px] uppercase tracking-wider',
                        alibi.status === 'confirmed'
                          ? 'text-primary'
                          : alibi.status === 'contradicted' || alibi.status === 'fabricated'
                            ? 'text-accent'
                            : 'text-muted-foreground',
                      )}
                    >
                      Alibi: {ALIBI_STATUS_LABELS[alibi.status]}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        {/* Uninspected Evidence Check */}
        <section className="rounded-sm border border-border bg-background/60 p-3">
          <h3 className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            Recovered Evidence Checklist ({discovered.length}/{activeCase.clues.length} found · {inspectedClues.length} inspected)
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {activeCase.clues.filter((c) => discovered.includes(c.id)).map((clue) => {
              const inspected = inspectedClues.includes(clue.id)
              return (
                <button
                  key={clue.id}
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'setNotebookOpen', open: false })
                    dispatch({ type: 'openClue', id: clue.id })
                  }}
                  className={cn(
                    'rounded-sm border px-2 py-1 text-[10px] transition-colors',
                    inspected
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'border-dashed border-accent/60 bg-accent/5 text-accent hover:bg-accent/15',
                  )}
                >
                  {inspected ? '✓ ' : 'Inspect: '}
                  {clue.title}
                </button>
              )
            })}
          </div>
        </section>
      </div>
    </Modal>
  )
}

function SummaryStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="rounded-sm border border-border bg-muted/50 p-2.5">
      <p className="flex items-center gap-1.5 font-display text-[9px] uppercase tracking-widest text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-1 font-display text-base font-bold text-foreground">{value}</p>
    </div>
  )
}
