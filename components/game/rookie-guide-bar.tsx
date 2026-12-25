'use client'

import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, ChevronDown, ChevronUp, Circle, Compass, X } from 'lucide-react'
import { computeRookieGuide, type RookieTaskAction } from '@/lib/cases/rookie-guide'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'

/**
 * Compact step-by-step task bar shown exclusively on Rookie difficulty.
 * Guides players through the investigation loop without revealing culprits,
 * motives, or hidden solutions.
 */
export function RookieGuideBar() {
  const {
    activeCase,
    caseKey,
    difficulty,
    explored,
    explore,
    discovered,
    inspectedClues,
    interviewedCharacters,
    presentedEvidence,
    discoveredCharacters,
    alibis,
    links,
    career,
    dispatch,
  } = useGame()
  const [expanded, setExpanded] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!expanded) return
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [expanded])

  if (difficulty !== 'rookie') return null

  const guide = computeRookieGuide({
    bundle: activeCase,
    caseKey,
    explored,
    discovered,
    inspectedClues,
    interviewedCharacters,
    presentedEvidenceCount: presentedEvidence.length,
    discoveredCharacters,
    alibis,
    linkCount: links.length,
    solved: Boolean(career.solvedCases[caseKey]),
  })

  const runAction = (action: RookieTaskAction) => {
    setExpanded(false)
    switch (action.kind) {
      case 'openClue':
        if (action.targetId) dispatch({ type: 'openClue', id: action.targetId })
        break
      case 'explore':
        if (action.targetId) explore(action.targetId)
        break
      case 'openChat':
        if (action.targetId) dispatch({ type: 'openChat', id: action.targetId })
        break
      case 'openAlibis':
        dispatch({ type: 'setAlibiBoardOpen', open: true })
        break
      case 'openDossier':
        dispatch({ type: 'openDossier', id: action.targetId ?? null })
        break
      case 'autoLink':
        dispatch({ type: 'autoLink' })
        break
      case 'openNotebook':
        dispatch({ type: 'setNotebookOpen', open: true })
        break
      case 'focusVerdict': {
        const el = document.getElementById('verdict-form-section')
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
          const firstField = el.querySelector<HTMLElement>('select, button')
          window.setTimeout(() => firstField?.focus({ preventScroll: true }), 260)
        }
        break
      }
    }
  }

  const active = guide.currentTask

  return (
    <div ref={containerRef} className="relative z-20 border-b border-primary/25 bg-card/90 backdrop-blur-sm">
      {/* Slim active-step strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Compass className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {guide.allComplete ? (
            <p className="truncate text-xs font-medium text-foreground">
              <span className="font-display text-[11px] uppercase tracking-wider text-primary">Rookie Guide</span>
              <span className="mx-1.5 text-muted-foreground">·</span>
              All {guide.totalCount} steps complete — case closed.
            </p>
          ) : active ? (
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="shrink-0 font-display text-[11px] font-semibold uppercase tracking-wider text-primary">
                Step {active.step}/{guide.totalCount}
              </span>
              <span className="truncate text-xs font-semibold text-foreground">{active.title}</span>
              <span className="hidden truncate text-xs text-muted-foreground xl:inline">
                — {active.instruction}
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!guide.allComplete && active?.action && (
            <button
              type="button"
              onClick={() => runAction(active.action!)}
              className="rounded-sm bg-primary px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90"
            >
              {active.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="flex items-center gap-1 rounded-sm border border-border px-2 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            <span>
              Tasks {guide.completedCount}/{guide.totalCount}
            </span>
            {expanded ? (
              <ChevronUp className="size-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable full checklist overlay (does not shift board layout) */}
      {expanded && (
        <div
          role="region"
          aria-label="Rookie step-by-step investigation checklist"
          className="absolute inset-x-0 top-full max-h-[65dvh] overflow-y-auto border-b border-primary/40 bg-card p-4 shadow-2xl shadow-background/90"
        >
          <div className="mx-auto flex max-w-2xl flex-col gap-3">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <div>
                <h3 className="font-display text-xs font-bold uppercase tracking-[0.18em] text-primary">
                  Rookie Field Checklist · {activeCase.number}
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Follow these steps to investigate the case — no culprits or answers are spoiled here.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close checklist"
                className="rounded-sm border border-border p-1 text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${Math.round((guide.completedCount / guide.totalCount) * 100)}%` }}
              />
            </div>

            <ol className="flex flex-col divide-y divide-border/70">
              {guide.tasks.map((task) => {
                const isCurrent = active?.id === task.id
                return (
                  <li
                    key={task.id}
                    className={cn(
                      'flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between',
                      isCurrent && 'bg-primary/[0.05] -mx-2 rounded-sm px-2',
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      {task.completed ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      ) : (
                        <Circle
                          className={cn(
                            'mt-0.5 size-4 shrink-0',
                            isCurrent ? 'text-primary' : 'text-muted-foreground/60',
                          )}
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-baseline gap-2 text-xs">
                          <span
                            className={cn(
                              'font-display font-semibold uppercase tracking-wide',
                              task.completed
                                ? 'text-muted-foreground line-through'
                                : isCurrent
                                  ? 'text-foreground'
                                  : 'text-foreground/85',
                            )}
                          >
                            {task.step}. {task.title}
                          </span>
                          {task.progressLabel && (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {task.progressLabel}
                            </span>
                          )}
                          {isCurrent && !task.completed && (
                            <span className="font-display text-[10px] uppercase tracking-wider text-primary">
                              Next
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {task.instruction}
                        </p>
                      </div>
                    </div>

                    {!task.completed && task.action && (
                      <button
                        type="button"
                        onClick={() => runAction(task.action!)}
                        className={cn(
                          'shrink-0 self-start rounded-sm px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider transition-colors sm:self-center',
                          isCurrent
                            ? 'bg-primary text-primary-foreground hover:opacity-90'
                            : 'border border-border text-foreground hover:border-primary/60 hover:text-primary',
                        )}
                      >
                        {task.action.label}
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  )
}
