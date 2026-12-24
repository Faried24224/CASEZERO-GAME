'use client'

import { useState } from 'react'
import { Gavel } from 'lucide-react'
import { CHARACTERS, METHODS, MOTIVES } from '@/lib/case-data'
import { useGame } from './game-provider'
import { SectionTitle } from './section-title'
import { VerdictResult, type VerdictResponse } from './verdict-result'

const selectClass =
  'w-full rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none'

export function VerdictForm() {
  const { caseId } = useGame()
  return <VerdictFormInner key={caseId} />
}

function VerdictFormInner() {
  const [result, setResult] = useState<VerdictResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [attempts, setAttempts] = useState(0)

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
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
        setResult(await res.json())
        setAttempts((a) => a + 1)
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
      <SectionTitle icon={<Gavel className="size-4" aria-hidden="true" />}>Final Verdict</SectionTitle>
      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Accused
          <select name="accused" required defaultValue="" className={selectClass}>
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
          <select name="motive" required defaultValue="" className={selectClass}>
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
          <select name="method" required defaultValue="" className={selectClass}>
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
        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded-sm bg-primary py-3 font-display text-sm font-bold uppercase tracking-[0.25em] text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? 'Filing…' : 'Issue Warrant'}
        </button>
      </form>
      {result && <VerdictResult result={result} attempts={attempts} onClose={() => setResult(null)} />}
    </section>
  )
}
