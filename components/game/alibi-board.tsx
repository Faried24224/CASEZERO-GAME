'use client'

import Image from 'next/image'
import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Clock, Plus, Scale, ShieldAlert } from 'lucide-react'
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

function parseClockToMinutes(raw: string, startMin: number): number | null {
  const m = raw.match(/(\d{1,2}):(\d{2})/)
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2])
  // Handle overnight wrap (e.g. 00:15 after 22:00) cleanly for Case 001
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
    <Modal title="Alibi & Reference Verification" onClose={() => dispatch({ type: 'setAlibiBoardOpen', open: false })} wide>
      <div className="flex max-h-[80dvh] flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex flex-wrap gap-2">
            {ALIBI_STATUSES.map((st) => (
              <span
                key={st}
                className={cn(
                  'rounded-sm border px-2 py-0.5 font-display text-[10px] uppercase tracking-wider',
                  st === 'confirmed'
                    ? 'border-primary/50 text-primary'
                    : st === 'contradicted' || st === 'fabricated'
                      ? 'border-accent/60 text-accent'
                      : 'border-border text-muted-foreground',
                )}
              >
                {ALIBI_STATUS_LABELS[st]}: {counts[st]}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="flex items-center gap-1 rounded-sm border border-primary/60 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary hover:bg-primary/10"
          >
            <Plus className="size-3" aria-hidden="true" />
            Record Alibi
          </button>
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Unverified alibis are <strong>not</strong> assumed false. Compare claimed windows against discovered evidence pins and named references below before marking a claim <strong>Contradicted</strong> or establishing deliberate deception as <strong>Fabricated</strong>.
        </p>

        {/* Interactive Timeline Lane Chart */}
        <div className="rounded-sm border border-border bg-background/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-widest text-primary">
              <Clock className="size-3.5" aria-hidden="true" />
              Interactive Timeline Reconstruction · {activeCase.date}
            </p>
            <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="inline-block size-2 rounded-sm bg-primary/60" /> Evidence / Confirmed
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block size-2 rounded-sm bg-accent/80" /> Overlap / Conflict
              </span>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <div className="min-w-[540px]">
              <div className="mb-1.5 grid grid-cols-[132px_minmax(0,1fr)] items-center gap-2 text-[10px] font-mono text-muted-foreground">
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

              <div className="mb-2 grid grid-cols-[132px_minmax(0,1fr)] items-center gap-2">
                <span className="truncate font-display text-[10px] uppercase tracking-wider text-primary">
                  Verified Logs
                </span>
                <div className="relative h-7 rounded-sm bg-muted/40">
                  {visiblePins.map((pin) => {
                    const startPct = ((pin.startMin - tlStartMin) / tlTotalMin) * 100
                    const widthPct = Math.max(2.5, ((pin.endMin - pin.startMin) / tlTotalMin) * 100)
                    return (
                      <button
                        key={pin.id}
                        type="button"
                        onClick={() => dispatch({ type: 'openClue', id: pin.clueId })}
                        title={`${pin.time} — ${pin.label} (click to inspect clue)`}
                        className={cn(
                          'absolute top-1 h-5 rounded-sm border text-[9px] transition-opacity hover:opacity-100',
                          pin.accent
                            ? 'border-accent bg-accent/70 text-accent-foreground opacity-90'
                            : 'border-primary bg-primary/60 text-primary-foreground opacity-85',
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
                    <div key={alibi.id} className="grid grid-cols-[132px_minmax(0,1fr)] items-center gap-2">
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
                      <div className="relative h-6 rounded-sm bg-muted/30">
                        <div
                          title={`${ch.name}: ${alibi.claimedLocation} (${alibi.timeWindow}) — ${ALIBI_STATUS_LABELS[alibi.status]}${
                            hasOverlap ? ` · Overlaps with ${overlappingEvidence.map((o) => o.label).join(', ')}` : ''
                          }`}
                          className={cn(
                            'absolute top-0.5 flex h-5 items-center overflow-hidden rounded-sm border px-1.5 text-[9px] font-mono whitespace-nowrap',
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
        </div>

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
              placeholder="Claimed location"
              required
              className="rounded-sm border border-input bg-card px-2 py-1.5 text-xs focus:border-primary focus:outline-none"
            />
            <input
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              placeholder="Time window (e.g. 01:45–02:30)"
              required
              className="rounded-sm border border-input bg-card px-2 py-1.5 font-mono text-xs focus:border-primary focus:outline-none"
            />
            <input
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Summary of claimed alibi"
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
  const character = getCharacter(alibi.characterId)
  if (!character) return null

  const discoveredContradictions = alibi.contradictingClueIds.filter((id) => discovered.includes(id))
  const discoveredSupports = alibi.supportingClueIds.filter((id) => discovered.includes(id))
  const activeTensionClues = discoveredContradictions.filter((cid) => {
    const inspected = inspectedClues.includes(cid)
    const linked = links.some(
      (l) => (l.from === cid && l.to === alibi.characterId) || (l.to === cid && l.from === alibi.characterId),
    )
    return inspected || linked
  })
  const showTensionHighlight = showTimelineWarnings && alibi.status === 'unverified' && activeTensionClues.length > 0
  const StatusIcon =
    alibi.status === 'confirmed'
      ? CheckCircle2
      : alibi.status === 'contradicted' || alibi.status === 'fabricated'
        ? ShieldAlert
        : alibi.status === 'partially_confirmed'
          ? Scale
          : AlertTriangle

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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Image
            src={character.image}
            alt=""
            width={44}
            height={44}
            className="size-11 shrink-0 rounded-sm border border-border object-cover"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onInspectCharacter(character.id)}
                className="font-display text-sm font-bold uppercase hover:text-primary"
              >
                {character.name}
              </button>
              <span className="font-mono text-[11px] text-primary">{alibi.timeWindow}</span>
              <span className="text-[11px] text-muted-foreground">{alibi.date}</span>
            </div>
            <p className="text-xs font-medium text-foreground">{alibi.claimedLocation}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{alibi.statementSummary}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-1.5 sm:items-end">
          <div className="flex items-center gap-1.5">
            <StatusIcon
              className={cn(
                'size-3.5',
                alibi.status === 'confirmed'
                  ? 'text-primary'
                  : alibi.status === 'contradicted' || alibi.status === 'fabricated'
                    ? 'text-accent'
                    : 'text-muted-foreground',
              )}
              aria-hidden="true"
            />
            <select
              value={alibi.status}
              onChange={(e) => onUpdate({ status: e.target.value as AlibiStatus })}
              aria-label={`Alibi status for ${character.name}`}
              className="rounded-sm border border-input bg-background px-2 py-1 text-xs text-foreground focus:border-primary focus:outline-none"
            >
              {ALIBI_STATUSES.map((st) => (
                <option key={st} value={st} disabled={st === 'fabricated' && !alibi.deceptionEstablished}>
                  {ALIBI_STATUS_LABELS[st]}
                  {st === 'fabricated' && !alibi.deceptionEstablished ? ' (requires deception)' : ''}
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              checked={alibi.deceptionEstablished}
              onChange={(e) => {
                const checked = e.target.checked
                onUpdate({
                  deceptionEstablished: checked,
                  status: !checked && alibi.status === 'fabricated' ? 'contradicted' : alibi.status,
                })
              }}
              className="accent-accent"
            />
            Deliberate deception established
          </label>
        </div>
      </div>

      {showTensionHighlight && (
        <div className="mt-2.5 flex items-center gap-2 rounded-sm border border-accent/60 bg-accent/10 px-2.5 py-1.5 text-[11px] text-accent">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            <strong>Tension Detected:</strong> {activeTensionClues.length} inspected/linked{' '}
            {activeTensionClues.length === 1 ? 'record conflicts' : 'records conflict'} with this claimed alibi (
            {activeTensionClues
              .map((cid) => getClue(cid)?.title ?? cid)
              .join(', ')}
            ). Verify evidence below.
          </span>
        </div>
      )}

      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-border pt-3 md:grid-cols-2">
        <div>
          <p className="font-display text-[10px] uppercase tracking-widest text-primary">
            Named &amp; Corroborating References
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {Array.from(new Set([...alibi.claimedPeople, ...alibi.corroboratingCharacterIds])).length === 0 ? (
              <span className="text-xs text-muted-foreground">No witnesses named yet</span>
            ) : (
              Array.from(new Set([...alibi.claimedPeople, ...alibi.corroboratingCharacterIds])).map((refId) => {
                const ref = getCharacter(refId)
                const unlocked = discoveredCharacters.includes(refId)
                if (!ref) return null
                return unlocked ? (
                  <button
                    key={refId}
                    type="button"
                    onClick={() => onInterview(refId)}
                    className="rounded-sm border border-primary/50 bg-background px-2 py-0.5 text-[11px] text-primary hover:bg-primary/10"
                  >
                    Interview {ref.name}
                  </button>
                ) : (
                  <span key={refId} className="rounded-sm border border-dashed border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                    Undiscovered reference ({ref.role})
                  </span>
                )
              })
            )}
          </div>
        </div>

        <div>
          <p className="font-display text-[10px] uppercase tracking-widest text-primary">
            Evidence Cross-Check
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {discovered.map((clueId) => {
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
                  title="Click to cycle: Neutral → Supporting → Contradicting"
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
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Click evidence chips to mark Supporting (✓) or Contradicting (✕).
          </p>
        </div>
      </div>

      {relatedStatements.length > 0 && (
        <div className="mt-2 rounded-sm bg-muted/40 px-2.5 py-2 text-[11px]">
          <span className="font-display text-[9px] uppercase tracking-widest text-primary">Logged Testimonies: </span>
          {relatedStatements.map((s, idx) => (
            <span key={s.id} className={cn(s.flaggedContradiction ? 'text-accent' : 'text-muted-foreground')}>
              {idx > 0 ? ' · ' : ''}
              {s.summary} ({s.timestamp})
            </span>
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-col gap-1">
        <textarea
          value={alibi.notes}
          onChange={(e) => onUpdate({ notes: e.target.value })}
          rows={2}
          placeholder="Detective verification notes (e.g., timestamps, mismatches, reference statements)..."
          className="w-full rounded-sm border border-input bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
        <span className="text-[10px] text-muted-foreground">
          {clues.filter((c) => discoveredContradictions.includes(c.id)).length} contradicting ·{' '}
          {clues.filter((c) => discoveredSupports.includes(c.id)).length} supporting · {alibi.updatedAt}
        </span>
      </div>
    </article>
  )
}
