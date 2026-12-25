'use client'

import { useEffect, useRef } from 'react'
import { ArrowRight, Award, CheckCircle2, Clock } from 'lucide-react'
import { DIFFICULTY_CONFIG } from '@/lib/case-data'
import { CASE_LIST } from '@/lib/cases'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

export type VerdictResponse = {
  solved: boolean
  endingTier?: string
  unlocksCase?: string | null
  checks: Record<string, boolean>
  reveal: string | null
  feedbackSummary?: string
}

function computeRank(score: number): string {
  if (score >= 90) return 'Lead Inspector'
  if (score >= 70) return 'Senior Detective'
  if (score >= 50) return 'Field Detective'
  return 'Precinct Rookie'
}

export function VerdictResult({
  result,
  attempts,
  outOfAttempts,
  onClose,
}: {
  result: VerdictResponse
  attempts: number
  outOfAttempts?: boolean
  onClose: () => void
}) {
  const {
    activeCase,
    discovered,
    inspectedClues,
    discoveredCharacters,
    alibis,
    playerProfile,
    difficulty,
    switchCase,
    dispatch,
  } = useGame()
  const currentIdx = CASE_LIST.findIndex((c) => c.id === activeCase.id)
  const nextCase = currentIdx >= 0 && currentIdx + 1 < CASE_LIST.length ? CASE_LIST[currentIdx + 1] : null
  const diffConfig = DIFFICULTY_CONFIG[difficulty]
  const checkEntries = Object.entries(result.checks)
  const correct = checkEntries.filter(([, ok]) => Boolean(ok)).length
  const recordedRef = useRef(false)

  const alibiEvaluations = activeCase.keyAlibiChecks.map((check) => {
    const alibi = alibis.find((a) => a.characterId === check.characterId)
    const ok = Boolean(alibi && check.expected.includes(alibi.status))
    return {
      key: check.characterId,
      label: check.label,
      ok,
      status: alibi?.status ?? 'unverified',
    }
  })

  const totalKeyAlibis = Math.max(1, alibiEvaluations.length)
  const accurateAlibis = alibiEvaluations.filter((item) => item.ok).length

  const totalClues = Math.max(1, activeCase.clues.length)
  const totalCharacters = Math.max(1, activeCase.characters.length)

  const score = Math.min(
    100,
    Math.round(
      (discovered.length / totalClues) * 20 +
        (inspectedClues.length / totalClues) * 15 +
        (discoveredCharacters.length / totalCharacters) * 25 +
        (accurateAlibis / totalKeyAlibis) * 25 +
        Math.max(0, 15 - (attempts - 1) * 5) +
        diffConfig.scoreBonus,
    ),
  )

  const rank = computeRank(score)

  useEffect(() => {
    if (!result.solved || recordedRef.current) return
    recordedRef.current = true
    dispatch({
      type: 'recordSolvedCase',
      record: {
        caseId: activeCase.id,
        caseNumber: activeCase.number,
        title: activeCase.title,
        score,
        rank,
        difficulty,
        attempts,
        solvedAt: new Date().toISOString().slice(0, 10),
      },
    })
  }, [result.solved, dispatch, activeCase.id, activeCase.number, activeCase.title, score, rank, difficulty, attempts])

  const title = result.endingTier
    ? `${result.endingTier}`
    : result.solved
      ? 'Case Closed — Detective Review'
      : outOfAttempts
        ? 'Case Pulled by the DA'
        : 'Warrant Rejected'

  const nextCaseNote = nextCase
    ? result.unlocksCase === nextCase.id
      ? `${nextCase.number}: ${nextCase.title} is now UNLOCKED. Click Next Case below to follow the encrypted archive.`
      : `Click Next Case below to begin Insp. Rourke’s briefing for ${nextCase.number}: ${nextCase.title}.`
    : 'All five Precinct 9 active case files are complete. More cases are coming soon — view the end credits below.'

  const verdictLabelFor = (k: string): string => {
    if (k === 'accused' || k === 'motive' || k === 'method') {
      return activeCase.verdictLabels[k]
    }
    return activeCase.extraVerdictFields?.find((f) => f.name === k)?.label ?? k
  }

  return (
    <Modal title={title} onClose={onClose} wide={result.solved}>
      <p className="font-display text-xs uppercase tracking-[0.25em] text-primary">
        {result.solved
          ? `Solved in ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'} · ${diffConfig.label} Mode`
          : `${correct} of ${checkEntries.length} findings hold up · ${diffConfig.label} Mode`}
      </p>
      {playerProfile && (
        <p className="mt-1 text-xs text-muted-foreground">
          Assigned Detective: <span className="text-foreground">{playerProfile.name}</span> (Age {playerProfile.age})
        </p>
      )}

      {result.solved ? (
        <div className="mt-4 flex flex-col gap-4">
          {result.feedbackSummary && (
            <p className="rounded-sm border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-foreground">
              {result.feedbackSummary}
            </p>
          )}
          <p className="text-pretty text-sm leading-relaxed">{result.reveal}</p>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <StatCard label="Rank" value={rank} accent />
            <StatCard label="Case Score" value={`${score}/100`} />
            <StatCard label="Dossiers" value={`${discoveredCharacters.length}/${activeCase.characters.length}`} />
            <StatCard label="Evidence" value={`${inspectedClues.length}/${activeCase.clues.length}`} />
          </div>

          <div className="rounded-sm border border-border bg-background/60 p-3">
            <p className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-widest text-primary">
              <Award className="size-3.5" aria-hidden="true" />
              Alibi Verification Accuracy ({accurateAlibis}/{alibiEvaluations.length} key claims verified)
            </p>
            <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
              {alibiEvaluations.map((item) => (
                <AlibiCheck key={item.key} label={item.label} ok={item.ok} status={item.status} />
              ))}
            </div>
          </div>

          <div className="rounded-sm border border-border bg-background/60 p-3">
            <p className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-widest text-primary">
              <Clock className="size-3.5" aria-hidden="true" />
              Verified Truth Timeline ({activeCase.date})
            </p>
            <ol className="mt-2 flex flex-col gap-1.5 text-xs">
              {activeCase.truthTimeline.map((step) => (
                <li key={step.time} className="flex gap-2">
                  <span className="w-24 shrink-0 font-mono text-primary">{step.time}</span>
                  <span className="text-muted-foreground">{step.text}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-sm border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-foreground">
            <span className="font-display text-[10px] font-bold uppercase tracking-widest text-primary">
              Career Record Updated ·{' '}
            </span>
            Saved to your Precinct 9 dossier ({activeCase.number} · {rank}, {score}/100). {nextCaseNote}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm border border-border px-4 py-2 font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-foreground/50 hover:text-foreground"
            >
              Stay on Board
            </button>
            {nextCase ? (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  switchCase(nextCase.id, false, true)
                }}
                className="flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 font-display text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground transition-opacity hover:opacity-90"
              >
                {result.unlocksCase === nextCase.id
                  ? `Open Unlocked ${nextCase.number}`
                  : `Next Case: ${nextCase.number}`}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  dispatch({ type: 'setCreditsOpen', open: true })
                }}
                className="flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 font-display text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground transition-opacity hover:opacity-90"
              >
                End Credits &amp; What&apos;s Next
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            {outOfAttempts
              ? `You ran out of warrant attempts on ${diffConfig.label} difficulty. The board closed ${activeCase.number} before you could build a case. Restart to try a fresh investigation.`
              : result.feedbackSummary ??
                "The DA tore your theory apart. Something in it doesn't match the evidence. Go back to the board, press the people who are lying, verify their alibis, and try again."}
          </p>
          <ul className="mt-4 flex flex-col gap-2 text-sm">
            {checkEntries.map(([k, ok]) => (
              <li key={k} className="flex items-center justify-between gap-2 rounded-sm bg-muted px-3 py-2">
                <span className="font-display text-xs uppercase tracking-widest">{verdictLabelFor(k)}</span>
                <span className={ok ? 'text-primary' : 'text-accent'}>
                  {ok ? 'Holds up' : "Doesn't stick"}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  )
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-sm bg-muted p-2.5">
      <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={cn('mt-1 font-display text-sm font-bold uppercase', accent ? 'text-primary' : 'text-foreground')}>
        {value}
      </p>
    </div>
  )
}

function AlibiCheck({ label, ok, status }: { label: string; ok: boolean; status: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-sm bg-muted/60 px-2.5 py-1.5">
      <span className="flex items-center gap-1.5 truncate text-foreground">
        <CheckCircle2 className={cn('size-3 shrink-0', ok ? 'text-primary' : 'text-muted-foreground/40')} aria-hidden="true" />
        {label}
      </span>
      <span className={cn('shrink-0 font-display text-[9px] uppercase tracking-wider', ok ? 'text-primary' : 'text-muted-foreground')}>
        {status.replace('_', ' ')}
      </span>
    </div>
  )
}
