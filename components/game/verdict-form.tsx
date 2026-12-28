'use client'

import { useState } from 'react'
import { Gavel } from 'lucide-react'
import { DIFFICULTY_CONFIG } from '@/lib/case-data'
import { useGame } from './game-provider'
import { resetChats } from './chat-store'
import { SectionTitle } from './section-title'
import { VerdictResult, type VerdictResponse } from './verdict-result'

const selectClass =
  'w-full rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none disabled:opacity-50'

export function VerdictForm() {
  const { caseId, caseKey } = useGame()
  return <VerdictFormInner key={`${caseKey}:${caseId}`} />
}

function VerdictFormInner() {
  const {
    activeCase,
    caseKey,
    difficulty,
    warrantAttempts,
    discovered,
    inspectedClues,
    interviewedCharacters,
    explored,
    alibis,
    dispatch,
  } = useGame()
  const [result, setResult] = useState<VerdictResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const maxAttempts = DIFFICULTY_CONFIG[difficulty].maxAttempts
  const attemptsLeft = maxAttempts === null ? null : Math.max(0, maxAttempts - warrantAttempts)
  const outOfAttempts = maxAttempts !== null && warrantAttempts >= maxAttempts && !result?.solved
  const labels = activeCase.verdictLabels

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (outOfAttempts) return
    const data = new FormData(e.currentTarget)
    const extraPayload: Record<string, unknown> = {}
    for (const field of activeCase.extraVerdictFields ?? []) {
      extraPayload[field.name] = data.get(field.name)
    }

    const alibisAccurate = activeCase.keyAlibiChecks.filter((check) => {
      const alibi = alibis.find((a) => a.characterId === check.characterId)
      return Boolean(alibi && check.expected.includes(alibi.status))
    }).length

    setPending(true)
    setError(null)
    try {
      const res = await fetch('/api/verdict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: caseKey,
          accused: data.get('accused'),
          motive: data.get('motive'),
          method: data.get('method'),
          ...extraPayload,
          discoveredCount: discovered.length,
          inspectedCount: inspectedClues.length,
          alibisAccurate,
          stageReached: explored.length + interviewedCharacters.length,
        }),
      })
      if (res.ok) {
        const body = (await res.json()) as VerdictResponse
        dispatch({ type: 'incrementWarrantAttempt' })
        setResult(body)
      } else {
        const body = (await res.json().catch(() => null)) as { error?: string } | null
        setError(body?.error ?? 'Unable to file warrant right now. Please try again.')
      }
    } catch {
      setError('Network error while filing warrant. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section id="verdict-form-section" className="mt-auto flex flex-col gap-3 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle icon={<Gavel className="size-4" aria-hidden="true" />}>Final Verdict</SectionTitle>
        {attemptsLeft !== null && (
          <span
            className={`font-display text-[10px] uppercase tracking-wider ${
              attemptsLeft <= 1 ? 'text-accent' : 'text-muted-foreground'
            }`}
          >
            {attemptsLeft} {attemptsLeft === 1 ? 'shot' : 'shots'} left
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        {(activeCase.extraVerdictFields ?? []).map((field) => (
          <label key={field.name} className="flex flex-col gap-1 text-xs text-muted-foreground">
            {field.label}
            <select name={field.name} required defaultValue="" disabled={outOfAttempts} className={selectClass}>
              <option value="" disabled>
                {field.placeholder}
              </option>
              {field.options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {labels.accused}
          <select name="accused" required defaultValue="" disabled={outOfAttempts} className={selectClass}>
            <option value="" disabled>
              {labels.accusedPlaceholder}
            </option>
            {activeCase.characters
              .filter((c) => c.isSuspect)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {labels.motive}
          <select name="motive" required defaultValue="" disabled={outOfAttempts} className={selectClass}>
            <option value="" disabled>
              {labels.motivePlaceholder}
            </option>
            {activeCase.motives.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {labels.method}
          <select name="method" required defaultValue="" disabled={outOfAttempts} className={selectClass}>
            <option value="" disabled>
              {labels.methodPlaceholder}
            </option>
            {activeCase.methods.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        {error && (
          <p role="alert" className="text-xs text-accent">
            {error}
          </p>
        )}
        {outOfAttempts ? (
          <button
            type="button"
            onClick={() => {
              resetChats(caseKey)
              dispatch({ type: 'newCase' })
            }}
            className="cyber-cut-bar mt-2 border border-accent bg-accent/15 py-3 font-display text-xs font-bold uppercase tracking-[0.2em] text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            DA Pulled Case — Restart
          </button>
        ) : (
          <button
            type="submit"
            disabled={pending}
            className="cyber-cut-bar cyber-btn-start-glow mt-2 bg-gradient-to-r from-[oklch(0.76_0.13_208)] via-[oklch(0.84_0.13_200)] to-[oklch(0.74_0.14_212)] py-3 font-display text-sm font-bold uppercase tracking-[0.25em] text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
          >
            {pending ? 'Filing…' : 'Issue Warrant'}
          </button>
        )}
      </form>
      {result && (
        <VerdictResult
          result={result}
          attempts={warrantAttempts}
          outOfAttempts={outOfAttempts}
          onClose={() => setResult(null)}
        />
      )}
    </section>
  )
}
