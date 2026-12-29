'use client'

import Image from 'next/image'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import {
  AlertTriangle,
  Database,
  Loader2,
  Lock,
  MessageSquare,
  Pin,
  Play,
  Plus,
  Scale,
  Square,
  Volume2,
} from 'lucide-react'
import {
  ALIBI_STATUS_LABELS,
  CATEGORY_LABELS,
  DIFFICULTY_CONFIG,
  INVESTIGATION_STATUS_LABELS,
  type CharacterCategory,
  type InvestigationStatus,
} from '@/lib/case-data'
import { audioAdapter } from '@/lib/audio/adapter'
import type { AudioPlaybackStatus } from '@/lib/audio/types'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

const CATEGORY_ORDER: ('all' | CharacterCategory)[] = [
  'all',
  'suspect',
  'witness',
  'informant',
  'associate',
  'poi',
  'investigator',
]

const STATUS_OPTIONS: InvestigationStatus[] = [
  'under_scrutiny',
  'active_lead',
  'cooperating',
  'cleared',
  'handler',
]

export function CharacterDossier() {
  const {
    activeCase,
    dossierOpen,
    dossierCharacterId,
    discoveredCharacters,
    statements,
    alibis,
    board,
    difficulty,
    dispatch,
    getCharacter,
    getCharacterStatus,
  } = useGame()
  const showUnlockHints = DIFFICULTY_CONFIG[difficulty].showUnlockHints
  const [filter, setFilter] = useState<'all' | CharacterCategory>('all')
  const [showAddStmt, setShowAddStmt] = useState(false)
  const [stmtSummary, setStmtSummary] = useState('')
  const [stmtQuote, setStmtQuote] = useState('')
  const [stmtTime, setStmtTime] = useState('')
  const ttsSupported = useSyncExternalStore(
    () => () => {},
    () => audioAdapter.enabled,
    () => false,
  )
  const [audioStatus, setAudioStatus] = useState<AudioPlaybackStatus>({
    state: 'idle',
    messageId: null,
    progress: 0,
    muted: false,
  })

  useEffect(() => {
    const unsub = audioAdapter.subscribe(setAudioStatus)
    return () => {
      unsub()
      audioAdapter.stop()
    }
  }, [])

  const discoveredList = useMemo(
    () =>
      activeCase.characters.filter(
        (c) => discoveredCharacters.includes(c.id) && (filter === 'all' || c.category === filter),
      ),
    [activeCase, discoveredCharacters, filter],
  )

  const lockedList = useMemo(
    () =>
      activeCase.characters.filter(
        (c) => !discoveredCharacters.includes(c.id) && (filter === 'all' || c.category === filter),
      ),
    [activeCase, discoveredCharacters, filter],
  )

  const selectedId =
    dossierCharacterId && discoveredCharacters.includes(dossierCharacterId)
      ? dossierCharacterId
      : discoveredList[0]?.id ?? discoveredCharacters[0] ?? null

  const selected = selectedId ? getCharacter(selectedId) : undefined

  if (!dossierOpen) return null

  const charStatements = selected ? statements.filter((s) => s.characterId === selected.id) : []
  const charAlibis = selected ? alibis.filter((a) => a.characterId === selected.id) : []
  const pinned = selected ? board.some((b) => b.id === selected.id) : false
  const voice = selected ? activeCase.voiceProfiles[selected.id] ?? null : null

  const handleAddStatement = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selected || !stmtSummary.trim()) return
    dispatch({
      type: 'addStatement',
      statement: {
        characterId: selected.id,
        summary: stmtSummary.trim(),
        quote: stmtQuote.trim() || stmtSummary.trim(),
        timestamp: stmtTime.trim() || 'Logged',
        source: 'interrogation',
      },
    })
    setStmtSummary('')
    setStmtQuote('')
    setStmtTime('')
    setShowAddStmt(false)
  }

  return (
    <Modal
      title={`Character & Reference Database (${discoveredCharacters.length}/${activeCase.characters.length})`}
      onClose={() => dispatch({ type: 'closeDossier' })}
      wide
    >
      <div className="flex max-h-[76dvh] flex-col gap-4">
        <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
          {CATEGORY_ORDER.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              aria-pressed={filter === cat}
              className={cn(
                'rounded-sm border px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-wider transition-colors',
                filter === cat
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
              )}
            >
              {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden md:grid-cols-[240px_minmax(0,1fr)]">
          <div className="flex max-h-[30dvh] flex-col gap-2 overflow-y-auto pr-1 md:max-h-full">
            {discoveredList.map((ch) => {
              const active = selected?.id === ch.id
              const status = getCharacterStatus(ch.id)
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => dispatch({ type: 'openDossier', id: ch.id })}
                  className={cn(
                    'flex items-center gap-2.5 rounded-sm border p-2 text-left transition-colors',
                    active ? 'border-primary bg-primary/10' : 'border-border bg-background/60 hover:border-primary/40',
                  )}
                >
                  <Image
                    src={ch.image}
                    alt=""
                    width={36}
                    height={36}
                    className="size-9 shrink-0 rounded-sm object-cover object-top"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-xs font-bold uppercase">{ch.name}</span>
                    <span className="block truncate font-display text-[10px] uppercase tracking-wider text-primary">
                      {CATEGORY_LABELS[ch.category]} · {INVESTIGATION_STATUS_LABELS[status]}
                    </span>
                  </span>
                </button>
              )
            })}

            {lockedList.length > 0 && (
              <div className="mt-2 flex flex-col gap-1.5 border-t border-border pt-2">
                <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">
                  Unidentified Leads ({lockedList.length})
                </p>
                {lockedList.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-start gap-2 rounded-sm border border-dashed border-border/80 bg-muted/40 p-2 text-xs text-muted-foreground"
                  >
                    <Lock className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block font-display text-[10px] uppercase tracking-wider">
                        {CATEGORY_LABELS[ch.category]} — Locked
                      </span>
                      <span className="block text-[11px] leading-snug">
                        {showUnlockHints ? ch.unlockHint : 'Classified lead — uncover through investigation.'}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto rounded-sm border border-border bg-background/50 p-4">
            {selected ? (
              <>
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-sm border border-primary/40 sm:w-32">
                    <Image
                      src={selected.image}
                      alt={`Portrait of ${selected.name}`}
                      fill
                      sizes="128px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div>
                      <p className="font-display text-[10px] uppercase tracking-[0.2em] text-primary">
                        {CATEGORY_LABELS[selected.category]} · {selected.role}
                        {typeof selected.age === 'number' ? ` · Age ${selected.age}` : ''}
                      </p>
                      <h3 className="font-display text-xl font-bold uppercase leading-tight">{selected.name}</h3>
                      <p className="text-xs text-muted-foreground">{selected.occupation}</p>
                      {selected.appearance && (
                        <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                          <span className="font-semibold text-foreground/85">Appearance:</span> {selected.appearance}
                        </p>
                      )}
                      {selected.personality && (
                        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                          <span className="font-semibold text-foreground/85">Demeanor:</span> {selected.personality}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        Status:
                        <select
                          value={getCharacterStatus(selected.id)}
                          onChange={(e) =>
                            dispatch({
                              type: 'setCharacterStatus',
                              id: selected.id,
                              status: e.target.value as InvestigationStatus,
                            })
                          }
                          className="rounded-sm border border-input bg-card px-2 py-1 text-xs text-foreground focus:border-primary focus:outline-none"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {INVESTIGATION_STATUS_LABELS[opt]}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          dispatch({ type: 'closeDossier' })
                          dispatch({ type: 'openChat', id: selected.id })
                        }}
                        className="flex items-center gap-1.5 rounded-sm bg-primary px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-primary-foreground hover:opacity-90"
                      >
                        <MessageSquare className="size-3.5" aria-hidden="true" />
                        {selected.isSuspect ? 'Interrogate' : selected.category === 'investigator' ? 'Consult' : 'Interview'}
                      </button>
                      <button
                        type="button"
                        disabled={pinned}
                        onClick={() => dispatch({ type: 'pin', id: selected.id })}
                        className="flex items-center gap-1.5 rounded-sm border border-border px-3 py-1.5 font-display text-[11px] font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                      >
                        <Pin className="size-3.5" aria-hidden="true" />
                        {pinned ? 'On Board' : 'Pin to Board'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          dispatch({ type: 'closeDossier' })
                          dispatch({ type: 'setAlibiBoardOpen', open: true })
                        }}
                        className="flex items-center gap-1.5 rounded-sm border border-primary/50 px-3 py-1.5 font-display text-[11px] font-semibold uppercase tracking-wider text-primary hover:bg-primary/10"
                      >
                        <Scale className="size-3.5" aria-hidden="true" />
                        Alibis ({charAlibis.length})
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InfoBlock title="Background" text={selected.background} />
                  <InfoBlock title={activeCase.relationshipHeading} text={selected.relationshipToVictim} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-sm bg-muted/60 p-3">
                    <p className="font-display text-[10px] uppercase tracking-widest text-primary">Known Associates</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selected.associates.length === 0 ? (
                        <span className="text-xs text-muted-foreground">None logged</span>
                      ) : (
                        selected.associates.map((assocId) => {
                          const assoc = getCharacter(assocId)
                          const known = discoveredCharacters.includes(assocId)
                          if (!assoc) return null
                          return known ? (
                            <button
                              key={assocId}
                              type="button"
                              onClick={() => dispatch({ type: 'openDossier', id: assocId })}
                              className="rounded-sm border border-primary/40 bg-card px-2 py-0.5 text-xs text-primary hover:bg-primary/10"
                            >
                              {assoc.name}
                            </button>
                          ) : (
                            <button
                              key={assocId}
                              type="button"
                              onClick={() =>
                                dispatch({
                                  type: 'discoverCharacter',
                                  id: assocId,
                                  reason: `${selected.name}'s dossier`,
                                })
                              }
                              className="flex items-center gap-1 rounded-sm border border-dashed border-border bg-background/60 px-2 py-0.5 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground"
                            >
                              <Lock className="size-3" aria-hidden="true" />
                              Unlock Lead
                            </button>
                          )
                        })
                      )}
                    </div>
                  </div>

                  <div className="rounded-sm bg-muted/60 p-3">
                    <p className="font-display text-[10px] uppercase tracking-widest text-primary">Relevant Locations</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selected.locations.map((locId) => {
                        const loc = activeCase.locations.find((l) => l.id === locId)
                        return (
                          <span key={locId} className="rounded-sm bg-card px-2 py-0.5 text-xs text-foreground">
                            {loc?.name ?? locId}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-sm bg-muted/60 p-3">
                    <p className="font-display text-[10px] uppercase tracking-widest text-primary">Known Information</p>
                    <ul className="mt-1.5 flex flex-col gap-1 text-xs leading-relaxed text-foreground">
                      {selected.knownInfo.map((line) => (
                        <li key={line}>• {line}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-sm bg-muted/60 p-3">
                    <p className="font-display text-[10px] uppercase tracking-widest text-primary">Possible Motives</p>
                    {selected.possibleMotives.length === 0 ? (
                      <p className="mt-1.5 text-xs text-muted-foreground">No known motive established.</p>
                    ) : (
                      <ul className="mt-1.5 flex flex-col gap-1 text-xs leading-relaxed text-foreground">
                        {selected.possibleMotives.map((m) => (
                          <li key={m}>• {m}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {charAlibis.length > 0 && (
                  <div className="rounded-sm border border-border bg-card p-3">
                    <p className="font-display text-[10px] uppercase tracking-widest text-primary">Alibi Status</p>
                    <div className="mt-2 flex flex-col gap-2">
                      {charAlibis.map((alibi) => (
                        <div key={alibi.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-foreground">
                            {alibi.claimedLocation} · <span className="font-mono text-muted-foreground">{alibi.timeWindow}</span>
                          </span>
                          <span
                            className={cn(
                              'font-display text-[10px] uppercase tracking-widest',
                              alibi.status === 'confirmed'
                                ? 'text-primary'
                                : alibi.status === 'contradicted' || alibi.status === 'fabricated'
                                  ? 'text-accent'
                                  : 'text-muted-foreground',
                            )}
                          >
                            {ALIBI_STATUS_LABELS[alibi.status]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-sm border border-border bg-card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-[10px] uppercase tracking-widest text-primary">
                      Statements &amp; Testimonies ({charStatements.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddStmt((v) => !v)}
                      className="flex items-center gap-1 rounded-sm border border-primary/50 px-2 py-0.5 font-display text-[10px] font-semibold uppercase tracking-wider text-primary hover:bg-primary/10"
                    >
                      <Plus className="size-3" aria-hidden="true" />
                      Log Statement
                    </button>
                  </div>

                  {showAddStmt && (
                    <form onSubmit={handleAddStatement} className="mt-3 flex flex-col gap-2 rounded-sm bg-background p-2.5">
                      <input
                        value={stmtSummary}
                        onChange={(e) => setStmtSummary(e.target.value)}
                        placeholder="Short summary (e.g., Saw Elena near Booth 3)"
                        required
                        className="rounded-sm border border-input bg-card px-2 py-1 text-xs focus:border-primary focus:outline-none"
                      />
                      <input
                        value={stmtQuote}
                        onChange={(e) => setStmtQuote(e.target.value)}
                        placeholder="Exact quote (optional)"
                        className="rounded-sm border border-input bg-card px-2 py-1 text-xs focus:border-primary focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <input
                          value={stmtTime}
                          onChange={(e) => setStmtTime(e.target.value)}
                          placeholder="Time (e.g., 23:45)"
                          className="w-32 rounded-sm border border-input bg-card px-2 py-1 font-mono text-xs focus:border-primary focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-sm bg-primary px-3 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-primary-foreground"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  )}

                  {charStatements.length === 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">No statements logged yet. Interview this character to gather testimony.</p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-2">
                      {charStatements.map((s) => (
                        <li
                          key={s.id}
                          className={cn(
                            'rounded-sm border p-2.5 text-xs',
                            s.flaggedContradiction ? 'border-accent/60 bg-accent/5' : 'border-border bg-background/60',
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium text-foreground">{s.summary}</span>
                            <button
                              type="button"
                              onClick={() => dispatch({ type: 'toggleStatementFlag', id: s.id })}
                              className={cn(
                                'flex shrink-0 items-center gap-1 rounded-sm border px-1.5 py-0.5 font-display text-[9px] uppercase tracking-wider',
                                s.flaggedContradiction
                                  ? 'border-accent text-accent'
                                  : 'border-border text-muted-foreground hover:border-accent/60 hover:text-accent',
                              )}
                            >
                              <AlertTriangle className="size-2.5" aria-hidden="true" />
                              {s.flaggedContradiction ? 'Contradiction' : 'Flag'}
                            </button>
                          </div>
                          <p className="mt-1 italic text-muted-foreground">&ldquo;{s.quote}&rdquo;</p>
                          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-primary">
                            {s.timestamp} · {s.source}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {voice && selected && (() => {
                  const previewId = `dossier-preview-${selected.id}`
                  const isPreviewLoading = audioStatus.state === 'loading' && audioStatus.messageId === previewId
                  const isPreviewPlaying = audioStatus.state === 'playing' && audioStatus.messageId === previewId
                  const previewError =
                    audioStatus.state === 'error' && audioStatus.messageId === previewId ? audioStatus.error : null
                  return (
                    <div className="flex flex-col gap-1.5 rounded-sm border border-dashed border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <Volume2 className="size-3.5 shrink-0 text-primary/70" aria-hidden="true" />
                          <span>
                            Voice Profile: <span className="text-foreground">{voice.label}</span> ({voice.defaultEmotion} · {voice.timbre})
                          </span>
                        </span>
                        {ttsSupported && (
                          <button
                            type="button"
                            disabled={audioStatus.muted}
                            onClick={() => {
                              if (isPreviewPlaying || isPreviewLoading) {
                                audioAdapter.stop()
                              } else {
                                audioAdapter.speak(selected.greeting, voice, voice.defaultEmotion, previewId).catch(() => {})
                              }
                            }}
                            className="flex items-center gap-1 rounded-sm border border-primary/50 bg-background px-2 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary hover:bg-primary/10 disabled:opacity-40"
                          >
                            {isPreviewLoading ? (
                              <>
                                <Loader2 className="size-2.5 animate-spin" aria-hidden="true" />
                                Loading…
                              </>
                            ) : isPreviewPlaying ? (
                              <>
                                <Square className="size-2.5" aria-hidden="true" />
                                Stop Preview
                              </>
                            ) : (
                              <>
                                <Play className="size-2.5" aria-hidden="true" />
                                Preview Voice
                              </>
                            )}
                          </button>
                        )}
                      </div>
                      {previewError && (
                        <p role="alert" className="text-[11px] text-accent">
                          {previewError}
                        </p>
                      )}
                    </div>
                  )
                })()}
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
                <Database className="size-8 opacity-40" aria-hidden="true" />
                <p className="text-sm">Select a discovered character dossier to inspect.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}

function InfoBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-sm bg-muted/60 p-3">
      <p className="font-display text-[10px] uppercase tracking-widest text-primary">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-foreground">{text}</p>
    </div>
  )
}
