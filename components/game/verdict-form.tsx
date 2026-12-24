'use client'

import { useState } from 'react'
import { Gavel } from 'lucide-react'
import { CHARACTERS, DIFFICULTY_CONFIG, METHODS, MOTIVES } from '@/lib/case-data'
import { useGame } from './game-provider'
import { resetChats } from './chat-store'
import { SectionTitle } from './section-title'
import { VerdictResult, type VerdictResponse } from './verdict-result'

const selectClass =
  'w-full rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none disabled:opacity-50'

export function VerdictForm() {
  const { caseId } = useGame()
  return <VerdictFormInner key={caseId} />
}

function VerdictFormInner() {
  const { difficulty, warrantAttempts, dispatch } = useGame()
  const [result, setResult] = useState<VerdictResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const maxAttempts = DIFFICULTY_CONFIG[difficulty].maxAttempts
  const attemptsLeft = maxAttempts === null ? null : Math.max(0, maxAttempts - warrantAttempts)
  const outOfAttempts = maxAttempts !== null && warrantAttempts >= maxAttempts && !result?.solved

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (outOfAttempts) return
    const data = new FormData(e.currentTarget)
    setPending(true)
    setError(null)
    try {
      const res = await fetch('/api/verdict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accused: data.get('accused'),
          motive: data.get('motive'),
          method: data.get('method'),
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
    <section className="mt-auto flex flex-col gap-3 border-t border-border pt-4">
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
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Accused
          <select name="accused" required defaultValue="" disabled={outOfAttempts} className={selectClass}>
            <option value="" disabled>
              Select accused…
            </option>
            {CHARACTERS.filter((c) => c.isSuspect).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Motive
          <select name="motive" required defaultValue="" disabled={outOfAttempts} className={selectClass}>
            <option value="" disabled>
              Select motive…
            </option>
            {MOTIVES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Method
          <select name="method" required defaultValue="" disabled={outOfAttempts} className={selectClass}>
            <option value="" disabled>
              Select method…
            </option>
            {METHODS.map((m) => (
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
              resetChats()
              dispatch({ type: 'newCase' })
            }}
            className="mt-2 rounded-sm border border-accent bg-accent/15 py-3 font-display text-xs font-bold uppercase tracking-[0.2em] text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            DA Pulled Case — Restart
          </button>
        ) : (
          <button
            type="submit"
            disabled={pending}
            className="mt-2 rounded-sm bg-primary py-3 font-display text-sm font-bold uppercase tracking-[0.25em] text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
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
