'use client'

import Image from 'next/image'
import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  MessageSquare,
  Plus,
  Scale,
  ShieldAlert,
} from 'lucide-react'
import { ALIBI_STATUS_LABELS, DIFFICULTY_CONFIG, type AlibiStatus } from '@/lib/case-data'
import type { GenericAlibi, GenericCharacter, GenericClue } from '@/lib/cases/types'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

const ALIBI_STATUSES: AlibiStatus[] = [
  'unverified',
  'partially_confirmed',
  'confirmed',
  'contradicted',
  'fabricated',
]

const STATUS_HINTS: Record<AlibiStatus, string> = {
  unverified: 'Still needs checking',
  partially_confirmed: 'Some details hold up, others do not',
  confirmed: 'Backed up by clues or witnesses',
  contradicted: 'Clashes with hard evidence',
  fabricated: 'Caught lying on purpose',
}

function parseClockToMinutes(raw: string, startMin: number): number | null {
  const m = raw.match(/(\d{1,2}):(\d{2})/)
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2])
  // Handle overnight wrap (e.g. 00:15 after 22:00)
  if (startMin >= 18 * 60 && h < 12) h += 24
  return h * 60 + min
}

function parseWindow(
  windowStr: string,
  startMin: number,
  totalMin: number,
): { startPct: number; widthPct: number; startMin: number; endMin: number } | null {
  const parts = windowStr.split(/[–-]/).map((p) => parseClockToMinutes(p.trim(), startMin))
  if (parts.length < 2 || parts[0] === null || parts[1] === null) return null
  const clampedStart = Math.max(startMin, Math.min(startMin + totalMin, parts[0]))
  const clampedEnd = Math.max(clampedStart + 3, Math.min(startMin + totalMin, parts[1]))
  return {
    startPct: ((clampedStart - startMin) / totalMin) * 100,
    widthPct: Math.max(4, ((clampedEnd - clampedStart) / totalMin) * 100),
    startMin: parts[0],
    endMin: parts[1],
  }
}

export function AlibiBoard() {
  const {
    activeCase,
    alibiBoardOpen,
    alibis,
    discovered,
    inspectedClues,
    links,
    discoveredCharacters,
    statements,
    difficulty,
    getCharacter,
    getClue,
    dispatch,
  } = useGame()
  const showTimelineWarnings = DIFFICULTY_CONFIG[difficulty].showTimelineWarnings
  const [showAdd, setShowAdd] = useState(false)
  const [showTimeline, setShowTimeline] = useState(true)
  const [newChar, setNewChar] = useState<string>(activeCase.characters[0]?.id ?? '')
  const [newLoc, setNewLoc] = useState('')
  const [newTime, setNewTime] = useState('')
  const [newSummary, setNewSummary] = useState('')

  const counts = useMemo(() => {
    const c: Record<AlibiStatus, number> = {
      unverified: 0,
      partially_confirmed: 0,
      confirmed: 0,
      contradicted: 0,
      fabricated: 0,
    }
    for (const a of alibis) c[a.status]++
    return c
  }, [alibis])

  if (!alibiBoardOpen) return null

  const { startMin: tlStartMin, totalMin: tlTotalMin, ticks, evidencePins } = activeCase.timeline
  const visiblePins = evidencePins.filter((p) => discovered.includes(p.clueId))
  const checkedCount = alibis.length - counts.unverified

  const toggleArrayId = (arr: string[], id: string): string[] =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]

  const effectiveNewChar =
    discoveredCharacters.includes(newChar) && getCharacter(newChar)
      ? newChar
      : discoveredCharacters[0] ?? activeCase.characters[0]?.id ?? ''

  const submitNewAlibi = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLoc.trim() || !newTime.trim() || !newSummary.trim()) return
    const charId = effectiveNewChar
    if (!charId) return
    dispatch({
      type: 'addAlibi',
      alibi: {
        characterId: charId,
        claimedLocation: newLoc.trim(),
        date: activeCase.date,
        timeWindow: newTime.trim(),
        claimedPeople: [],
        supportingClueIds: [],
        statementSummary: newSummary.trim(),
        status: 'unverified',
        notes: '',
        deceptionEstablished: false,
        contradictingClueIds: [],
        corroboratingCharacterIds: [],
      },
    })
    setNewLoc('')
    setNewTime('')
    setNewSummary('')
    setShowAdd(false)
  }

  return (
    <Modal title="Alibi Checker" onClose={() => dispatch({ type: 'setAlibiBoardOpen', open: false })} wide>
      <div className="flex max-h-[80dvh] flex-col gap-3.5">
        {/* Top summary + actions */}
        <div className="cyber-bar-edge flex flex-wrap items-center justify-between gap-2 rounded-t-sm px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="cyber-cut-sm border border-primary/40 bg-primary/10 px-2.5 py-0.5 font-display font-semibold uppercase tracking-wider text-primary">
              Checked {checkedCount}/{alibis.length}
            </span>
            {counts.confirmed > 0 && (
              <span className="cyber-cut-sm border border-primary/35 px-2 py-0.5 text-primary">
                True: {counts.confirmed}
              </span>
            )}
            {counts.contradicted + counts.fabricated > 0 && (
              <span className="cyber-cut-sm border border-accent/45 px-2 py-0.5 text-accent">
                False / Lie: {counts.contradicted + counts.fabricated}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTimeline((v) => !v)}
              className="cyber-cut-sm flex items-center gap-1 border border-border bg-background/60 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-foreground hover:border-primary/60 hover:text-primary"
            >
              <Clock className="size-3" aria-hidden="true" />
              {showTimeline ? 'Hide Timeline' : 'Show Timeline'}
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="cyber-cut-sm-alt flex items-center gap-1 border border-primary/60 bg-primary/10 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary hover:bg-primary/20"
            >
              <Plus className="size-3" aria-hidden="true" />
              Add Alibi
            </button>
          </div>
        </div>

        {/* Plain-English 3-step guide */}
        <div className="grid grid-cols-1 gap-2 rounded-sm border border-primary/25 bg-primary/5 p-2.5 text-[11px] sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display text-[10px] font-bold text-primary">
              1
            </span>
            <p className="leading-snug text-foreground/90">
              <strong>Read the story</strong> — where and when they say they were.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display text-[10px] font-bold text-primary">
              2
            </span>
            <p className="leading-snug text-foreground/90">
              <strong>Test it</strong> — ask witnesses or tag clues as <em>Supports</em> / <em>Clashes</em>.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display text-[10px] font-bold text-primary">
              3
            </span>
            <p className="leading-snug text-foreground/90">
              <strong>Pick a verdict</strong> — tap True, Partly True, False, or Proven Lie.
            </p>
          </div>
        </div>

        {/* Collapsible Timeline Comparison */}
        {showTimeline && (
          <div className="rounded-sm border border-border bg-background/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-widest text-primary">
                <Clock className="size-3.5" aria-hidden="true" />
                Timeline Comparison · {activeCase.date}
              </p>
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="inline-block size-2 rounded-sm bg-primary/65" /> Hard Evidence / True
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block size-2 rounded-sm bg-accent/80" /> Time Clash
                </span>
              </div>
            </div>

            <div className="mt-2.5 overflow-x-auto">
              <div className="min-w-[540px]">
                <div className="mb-1.5 grid grid-cols-[120px_minmax(0,1fr)] items-center gap-2 text-[10px] font-mono text-muted-foreground">
                  <span />
                  <div className="relative h-4 border-b border-border">
                    {ticks.map((tick) => {
                      const tMin = parseClockToMinutes(tick, tlStartMin) ?? tlStartMin
                      const pct = ((tMin - tlStartMin) / tlTotalMin) * 100
                      return (
                        <span key={tick} className="absolute -translate-x-1/2" style={{ left: `${pct}%` }}>
                          {tick}
                        </span>
                      )
                    })}
                  </div>
                </div>

                <div className="mb-2 grid grid-cols-[120px_minmax(0,1fr)] items-center gap-2">
                  <span className="truncate font-display text-[10px] uppercase tracking-wider text-primary">
                    Hard Evidence
                  </span>
                  <div className="cyber-progress-track relative h-7">
                    {visiblePins.map((pin) => {
                      const startPct = ((pin.startMin - tlStartMin) / tlTotalMin) * 100
                      const widthPct = Math.max(2.5, ((pin.endMin - pin.startMin) / tlTotalMin) * 100)
                      return (
                        <button
                          key={pin.id}
                          type="button"
                          onClick={() => dispatch({ type: 'openClue', id: pin.clueId })}
                          title={`${pin.time} — ${pin.label} (click to open clue)`}
                          className={cn(
                            'cyber-cut-sm absolute top-1 h-5 border text-[9px] transition-opacity hover:opacity-100',
                            pin.accent
                              ? 'border-accent bg-accent/75 text-accent-foreground opacity-90'
                              : 'border-primary bg-primary/65 text-primary-foreground opacity-85',
                          )}
                          style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                        />
                      )
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  {alibis.map((alibi) => {
                    const ch = getCharacter(alibi.characterId)
                    const parsed = parseWindow(alibi.timeWindow, tlStartMin, tlTotalMin)
                    if (!ch || !parsed) return null
                    const overlappingEvidence = visiblePins.filter(
                      (p) =>
                        alibi.contradictingClueIds.includes(p.clueId) &&
                        parsed.startMin < p.endMin &&
                        parsed.endMin > p.startMin,
                    )
                    const hasOverlap = showTimelineWarnings && overlappingEvidence.length > 0

                    return (
                      <div key={alibi.id} className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({ type: 'setAlibiBoardOpen', open: false })
                            dispatch({ type: 'openDossier', id: ch.id })
                          }}
                          className="truncate text-left font-display text-[10px] font-semibold uppercase text-foreground hover:text-primary"
                        >
                          {ch.name.split(' ')[0]}
                          {hasOverlap ? ' ⚠' : ''}
                        </button>
                        <div className="cyber-progress-track relative h-6">
                          <div
                            title={`${ch.name}: ${alibi.claimedLocation} (${alibi.timeWindow}) — ${ALIBI_STATUS_LABELS[alibi.status]}${
                              hasOverlap ? ` · Clashes with ${overlappingEvidence.map((o) => o.label).join(', ')}` : ''
                            }`}
                            className={cn(
                              'cyber-cut-sm absolute top-0.5 flex h-5 items-center overflow-hidden border px-1.5 text-[9px] font-mono whitespace-nowrap',
                              alibi.status === 'confirmed'
                                ? 'border-primary bg-primary/25 text-primary'
                                : alibi.status === 'contradicted' || alibi.status === 'fabricated' || hasOverlap
                                  ? 'border-accent bg-accent/25 text-accent'
                                  : 'border-border bg-secondary/70 text-foreground',
                            )}
                            style={{ left: `${parsed.startPct}%`, width: `${parsed.widthPct}%` }}
                          >
                            {alibi.timeWindow}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {visiblePins.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {visiblePins.map((pin) => (
                  <button
                    key={`legend-${pin.id}`}
                    type="button"
                    onClick={() => dispatch({ type: 'openClue', id: pin.clueId })}
                    className="rounded-sm bg-muted/60 px-1.5 py-0.5 text-[10px] hover:bg-muted"
                  >
                    <span className={pin.accent ? 'font-mono text-accent' : 'font-mono text-primary'}>{pin.time}</span>{' '}
                    <span className="text-muted-foreground">{pin.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Add custom alibi form */}
        {showAdd && (
          <form onSubmit={submitNewAlibi} className="grid grid-cols-1 gap-2 rounded-sm border border-primary/40 bg-background p-3 sm:grid-cols-3">
            <select
              value={effectiveNewChar}
              onChange={(e) => setNewChar(e.target.value)}
              className="rounded-sm border border-input bg-card px-2 py-1.5 text-xs focus:border-primary focus:outline-none"
            >
              {activeCase.characters.filter((c) => discoveredCharacters.includes(c.id)).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              value={newLoc}
              onChange={(e) => setNewLoc(e.target.value)}
              placeholder="Where did they claim to be?"
              required
              className="rounded-sm border border-input bg-card px-2 py-1.5 text-xs focus:border-primary focus:outline-none"
            />
            <input
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              placeholder="Time (e.g. 22:00–23:30)"
              required
              className="rounded-sm border border-input bg-card px-2 py-1.5 font-mono text-xs focus:border-primary focus:outline-none"
            />
            <input
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Short summary of their story"
              required
              className="rounded-sm border border-input bg-card px-2 py-1.5 text-xs focus:border-primary focus:outline-none sm:col-span-2"
            />
            <button
              type="submit"
              className="rounded-sm bg-primary px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-primary-foreground"
            >
              Save Alibi
            </button>
          </form>
        )}

        {/* Suspect Alibi Cards */}
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
          {alibis.map((alibi) => (
            <AlibiCard
              key={alibi.id}
              alibi={alibi}
              clues={activeCase.clues}
              discovered={discovered}
              inspectedClues={inspectedClues}
              links={links}
              showTimelineWarnings={showTimelineWarnings}
              discoveredCharacters={discoveredCharacters}
              getCharacter={getCharacter}
              getClue={getClue}
              relatedStatements={statements.filter((s) => s.characterId === alibi.characterId)}
              onUpdate={(patch) => dispatch({ type: 'updateAlibi', id: alibi.id, patch })}
              onInspectCharacter={(id) => {
                dispatch({ type: 'setAlibiBoardOpen', open: false })
                dispatch({ type: 'openDossier', id })
              }}
              onInterview={(id) => {
                dispatch({ type: 'setAlibiBoardOpen', open: false })
                dispatch({ type: 'openChat', id })
              }}
              onToggleArray={toggleArrayId}
            />
          ))}
        </div>
      </div>
    </Modal>
  )
}

function AlibiCard({
  alibi,
  clues,
  discovered,
  inspectedClues,
  links,
  showTimelineWarnings,
  discoveredCharacters,
  getCharacter,
  getClue,
  relatedStatements,
  onUpdate,
  onInspectCharacter,
  onInterview,
  onToggleArray,
}: {
  alibi: GenericAlibi
  clues: GenericClue[]
  discovered: string[]
  inspectedClues: string[]
  links: { from: string; to: string }[]
  showTimelineWarnings: boolean
  discoveredCharacters: string[]
  getCharacter: (id: string) => GenericCharacter | undefined
  getClue: (id: string) => GenericClue | undefined
  relatedStatements: { id: string; summary: string; timestamp: string; flaggedContradiction?: boolean }[]
  onUpdate: (patch: Partial<Omit<GenericAlibi, 'id' | 'characterId'>>) => void
  onInspectCharacter: (id: string) => void
  onInterview: (id: string) => void
  onToggleArray: (arr: string[], id: string) => string[]
}) {
  const [showAllClues, setShowAllClues] = useState(false)
  const [showDetails, setShowDetails] = useState(false)

  const character = getCharacter(alibi.characterId)
  if (!character) return null

  const discoveredContradictions = alibi.contradictingClueIds.filter((id) => discovered.includes(id))
  const discoveredSupports = alibi.supportingClueIds.filter((id) => discovered.includes(id))
  const taggedIds = new Set([...discoveredContradictions, ...discoveredSupports])
  const untaggedClues = discovered.filter((id) => !taggedIds.has(id))

  const activeTensionClues = discoveredContradictions.filter((cid) => {
    const inspected = inspectedClues.includes(cid)
    const linked = links.some(
      (l) => (l.from === cid && l.to === alibi.characterId) || (l.to === cid && l.from === alibi.characterId),
    )
    return inspected || linked
  })
  const showTensionHighlight = showTimelineWarnings && alibi.status === 'unverified' && activeTensionClues.length > 0
  const refIds = Array.from(new Set([...alibi.claimedPeople, ...alibi.corroboratingCharacterIds]))

  const StatusIcon =
    alibi.status === 'confirmed'
      ? CheckCircle2
      : alibi.status === 'contradicted' || alibi.status === 'fabricated'
        ? ShieldAlert
        : alibi.status === 'partially_confirmed'
          ? Scale
          : AlertTriangle

  const clueIdsToShow =
    showAllClues || discovered.length <= 6 ? discovered : Array.from(taggedIds)

  const setStatus = (nextStatus: AlibiStatus) => {
    onUpdate({
      status: nextStatus,
      deceptionEstablished: nextStatus === 'fabricated',
    })
  }

  return (
    <article
      className={cn(
        'rounded-sm border bg-card p-3.5',
        alibi.status === 'confirmed'
          ? 'border-primary/50'
          : alibi.status === 'contradicted' || alibi.status === 'fabricated' || showTensionHighlight
            ? 'border-accent/60'
            : 'border-border',
      )}
    >
      {/* Step 1: Who & what they claim */}
      <div className="flex items-start gap-3">
        <Image
          src={character.image}
          alt=""
          width={44}
          height={44}
          className="size-11 shrink-0 rounded-sm border border-border object-cover object-top"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onInspectCharacter(character.id)}
                className="font-display text-sm font-bold uppercase hover:text-primary"
              >
                {character.name}
              </button>
              <span className="rounded-sm bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                {alibi.timeWindow}
              </span>
            </div>
            <span
              className={cn(
                'flex items-center gap-1 rounded-sm border px-2 py-0.5 font-display text-[10px] font-semibold uppercase tracking-wider',
                alibi.status === 'confirmed'
                  ? 'border-primary/50 bg-primary/10 text-primary'
                  : alibi.status === 'contradicted' || alibi.status === 'fabricated'
                    ? 'border-accent/60 bg-accent/10 text-accent'
                    : 'border-border text-muted-foreground',
              )}
            >
              <StatusIcon className="size-3" aria-hidden="true" />
              {ALIBI_STATUS_LABELS[alibi.status]}
            </span>
          </div>
          <p className="mt-0.5 text-xs font-medium text-foreground">{alibi.claimedLocation}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{alibi.statementSummary}</p>
        </div>
      </div>

      {/* Simple clash warning */}
      {showTensionHighlight && (
        <div className="mt-2.5 flex items-center gap-2 rounded-sm border border-accent/60 bg-accent/10 px-2.5 py-1.5 text-[11px] text-accent">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            <strong>Heads up:</strong> Your evidence clashes with this story —{' '}
            {activeTensionClues.map((cid) => getClue(cid)?.title ?? cid).join(', ')}.
          </span>
        </div>
      )}

      {/* Step 2: Witnesses + Evidence Check */}
      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-border pt-3 md:grid-cols-2">
        <div>
          <p className="font-display text-[10px] font-semibold uppercase tracking-wider text-primary">
            Witnesses They Mentioned
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {refIds.length === 0 ? (
              <span className="text-[11px] text-muted-foreground">No witnesses named yet</span>
            ) : (
              refIds.map((refId) => {
                const ref = getCharacter(refId)
                const unlocked = discoveredCharacters.includes(refId)
                if (!ref) return null
                return unlocked ? (
                  <button
                    key={refId}
                    type="button"
                    onClick={() => onInterview(refId)}
                    className="flex items-center gap-1 rounded-sm border border-primary/50 bg-background px-2 py-0.5 text-[11px] text-primary hover:bg-primary/10"
                  >
                    <MessageSquare className="size-3" aria-hidden="true" />
                    Ask {ref.name.split(' ')[0]}
                  </button>
                ) : (
                  <span
                    key={refId}
                    className="rounded-sm border border-dashed border-border px-2 py-0.5 text-[11px] text-muted-foreground"
                  >
                    Locked witness ({ref.role})
                  </span>
                )
              })
            )}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <p className="font-display text-[10px] font-semibold uppercase tracking-wider text-primary">
              Clue Check
            </p>
            <span className="text-[10px] text-muted-foreground">
              Tap: <span className="text-primary">✓ Supports</span> · <span className="text-accent">✕ Clashes</span>
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {clueIdsToShow.length === 0 && (
              <span className="text-[11px] text-muted-foreground">No clues tagged yet.</span>
            )}
            {clueIdsToShow.map((clueId) => {
              const clue = getClue(clueId)
              if (!clue) return null
              const isSupport = discoveredSupports.includes(clueId)
              const isContra = discoveredContradictions.includes(clueId)
              return (
                <button
                  key={clueId}
                  type="button"
                  onClick={() => {
                    if (!isSupport && !isContra) {
                      onUpdate({ supportingClueIds: onToggleArray(alibi.supportingClueIds, clueId) })
                    } else if (isSupport) {
                      onUpdate({
                        supportingClueIds: alibi.supportingClueIds.filter((x) => x !== clueId),
                        contradictingClueIds: onToggleArray(alibi.contradictingClueIds, clueId),
                      })
                    } else {
                      onUpdate({ contradictingClueIds: alibi.contradictingClueIds.filter((x) => x !== clueId) })
                    }
                  }}
                  title="Tap to cycle: Untagged → ✓ Supports → ✕ Clashes"
                  className={cn(
                    'rounded-sm border px-2 py-0.5 text-[10px] transition-colors',
                    isContra
                      ? 'border-accent bg-accent/15 text-accent'
                      : isSupport
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border text-muted-foreground hover:border-foreground/40',
                  )}
                >
                  {isContra ? '✕ ' : isSupport ? '✓ ' : ''}
                  {clue.title}
                </button>
              )
            })}
            {discovered.length > 6 && untaggedClues.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAllClues((v) => !v)}
                className="rounded-sm border border-dashed border-primary/40 px-2 py-0.5 text-[10px] text-primary hover:bg-primary/10"
              >
                {showAllClues ? 'Show tagged only' : `+ Tag more clues (${untaggedClues.length})`}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Step 3: One-tap Verdict selector */}
      <div className="mt-3 border-t border-border pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-[10px] font-semibold uppercase tracking-wider text-primary">
            Your Verdict on This Story
          </p>
          <span className="text-[10px] text-muted-foreground">{STATUS_HINTS[alibi.status]}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {ALIBI_STATUSES.map((st) => {
            const active = alibi.status === st
            const isBad = st === 'contradicted' || st === 'fabricated'
            const isGood = st === 'confirmed'
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatus(st)}
                aria-pressed={active}
                title={STATUS_HINTS[st]}
                className={cn(
                  'rounded-sm border px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-wider transition-colors',
                  active
                    ? isBad
                      ? 'border-accent bg-accent text-accent-foreground'
                      : isGood
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-primary/70 bg-primary/20 text-primary'
                    : 'border-border bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground',
                )}
              >
                {ALIBI_STATUS_LABELS[st]}
              </button>
            )
          })}
        </div>
      </div>

      {/* Optional collapsible Notes & Quotes */}
      <div className="mt-2.5 border-t border-border/60 pt-2">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="flex w-full items-center justify-between text-[10px] text-muted-foreground hover:text-foreground"
        >
          <span>
            Notes &amp; quotes ({clues.filter((c) => discoveredContradictions.includes(c.id)).length} clashes ·{' '}
            {clues.filter((c) => discoveredSupports.includes(c.id)).length} supports
            {relatedStatements.length > 0 ? ` · ${relatedStatements.length} quotes` : ''})
          </span>
          {showDetails ? (
            <ChevronUp className="size-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="size-3.5" aria-hidden="true" />
          )}
        </button>

        {showDetails && (
          <div className="mt-2 flex flex-col gap-2">
            {relatedStatements.length > 0 && (
              <div className="rounded-sm bg-muted/40 px-2.5 py-2 text-[11px]">
                <span className="font-display text-[9px] uppercase tracking-widest text-primary">
                  Saved Quotes:{' '}
                </span>
                {relatedStatements.map((s, idx) => (
                  <span key={s.id} className={cn(s.flaggedContradiction ? 'text-accent' : 'text-muted-foreground')}>
                    {idx > 0 ? ' · ' : ''}
                    {s.summary} ({s.timestamp})
                  </span>
                ))}
              </div>
            )}
            <textarea
              value={alibi.notes}
              onChange={(e) => onUpdate({ notes: e.target.value })}
              rows={2}
              placeholder="Write a quick reminder for yourself..."
              className="w-full rounded-sm border border-input bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>
        )}
      </div>
    </article>
  )
}
