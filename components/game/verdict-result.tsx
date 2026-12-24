'use client'

import { Award, CheckCircle2, Clock } from 'lucide-react'
import { CHARACTERS, CLUES, DIFFICULTY_CONFIG } from '@/lib/case-data'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

export type VerdictResponse = {
  solved: boolean
  checks: { accused: boolean; motive: boolean; method: boolean }
  reveal: string | null
}

const TRUTH_TIMELINE = [
  { time: '22:08–22:41', text: 'Jax Miller enters Penthouse 404 with Tomas Reyes’s cloned MAINT-0447 badge (hired by Wren).' },
  { time: '22:19–22:37', text: 'Jax copies Soul Splicer source files onto a read-only data spike while Kade is away.' },
  { time: '22:45', text: 'Dr. Elena Vance clocks out of Rookery Clinic (confirmed by Nurse Claire Sato).' },
  { time: '23:00–00:15', text: 'Vesper Lyra performs continuously on stage at The Glitch Bar (confirmed by Moss).' },
  { time: '23:19–23:52', text: 'Elena scans her VIP pass into Booth 3, connecting to the private Aether tower relay node.' },
  { time: '23:31–23:33', text: 'Elena calls Kade remotely from Booth 3; they argue about the amended patent.' },
  { time: '23:46', text: 'Elena triggers her unrevoked legacy medical override, causing fatal overload and wiping Unit-7’s buffer.' },
  { time: '23:58', text: 'Unit-7 finds Dr. Kade unresponsive and raises the alarm.' },
]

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
  const { discovered, inspectedClues, discoveredCharacters, alibis, playerProfile, difficulty } = useGame()
  const diffConfig = DIFFICULTY_CONFIG[difficulty]
  const correct = Object.values(result.checks).filter(Boolean).length

  const elenaAlibi = alibis.find((a) => a.characterId === 'elena')
  const vesperAlibi = alibis.find((a) => a.characterId === 'vesper')
  const tomasAlibi = alibis.find((a) => a.characterId === 'tomas')
  const jaxAlibi = alibis.find((a) => a.characterId === 'jax')

  const accurateAlibis = [
    elenaAlibi && (elenaAlibi.status === 'contradicted' || elenaAlibi.status === 'fabricated'),
    vesperAlibi && vesperAlibi.status === 'confirmed',
    tomasAlibi && tomasAlibi.status === 'confirmed',
    jaxAlibi && (jaxAlibi.status === 'contradicted' || jaxAlibi.status === 'fabricated'),
  ].filter(Boolean).length

  const score = Math.min(
    100,
    Math.round(
      (discovered.length / CLUES.length) * 20 +
        (inspectedClues.length / CLUES.length) * 15 +
        (discoveredCharacters.length / CHARACTERS.length) * 25 +
        (accurateAlibis / 4) * 25 +
        Math.max(0, 15 - (attempts - 1) * 5) +
        diffConfig.scoreBonus,
    ),
  )

  const title = result.solved
    ? 'Case Closed — Detective Review'
    : outOfAttempts
      ? 'Case Pulled by the DA'
      : 'Warrant Rejected'

  return (
    <Modal title={title} onClose={onClose} wide={result.solved}>
      <p className="font-display text-xs uppercase tracking-[0.25em] text-primary">
        {result.solved
          ? `Solved in ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'} · ${diffConfig.label} Mode`
          : `${correct} of 3 findings hold up · ${diffConfig.label} Mode`}
      </p>
      {playerProfile && (
        <p className="mt-1 text-xs text-muted-foreground">
          Assigned Detective: <span className="text-foreground">{playerProfile.name}</span> (Age {playerProfile.age})
        </p>
      )}

      {result.solved ? (
        <div className="mt-4 flex flex-col gap-4">
          <p className="text-pretty text-sm leading-relaxed">{result.reveal}</p>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <StatCard label="Rank" value={computeRank(score)} accent />
            <StatCard label="Case Score" value={`${score}/100`} />
            <StatCard label="Dossiers" value={`${discoveredCharacters.length}/${CHARACTERS.length}`} />
            <StatCard label="Evidence" value={`${inspectedClues.length}/${CLUES.length}`} />
          </div>

          <div className="rounded-sm border border-border bg-background/60 p-3">
            <p className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-widest text-primary">
              <Award className="size-3.5" aria-hidden="true" />
              Alibi Verification Accuracy ({accurateAlibis}/4 key claims verified)
            </p>
            <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
              <AlibiCheck label="Elena Vance (Clinic)" ok={Boolean(elenaAlibi && (elenaAlibi.status === 'contradicted' || elenaAlibi.status === 'fabricated'))} status={elenaAlibi?.status ?? 'unverified'} />
              <AlibiCheck label="Vesper Lyra (Stage)" ok={Boolean(vesperAlibi && vesperAlibi.status === 'confirmed')} status={vesperAlibi?.status ?? 'unverified'} />
              <AlibiCheck label="Tomas Reyes (Sub-Level 3)" ok={Boolean(tomasAlibi && tomasAlibi.status === 'confirmed')} status={tomasAlibi?.status ?? 'unverified'} />
              <AlibiCheck label="Jax Miller (Off-site)" ok={Boolean(jaxAlibi && (jaxAlibi.status === 'contradicted' || jaxAlibi.status === 'fabricated'))} status={jaxAlibi?.status ?? 'unverified'} />
            </div>
          </div>

          <div className="rounded-sm border border-border bg-background/60 p-3">
            <p className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-widest text-primary">
              <Clock className="size-3.5" aria-hidden="true" />
              Verified Truth Timeline (2087-11-14)
            </p>
            <ol className="mt-2 flex flex-col gap-1.5 text-xs">
              {TRUTH_TIMELINE.map((step) => (
                <li key={step.time} className="flex gap-2">
                  <span className="w-24 shrink-0 font-mono text-primary">{step.time}</span>
                  <span className="text-muted-foreground">{step.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            {outOfAttempts
              ? `You ran out of warrant attempts on ${diffConfig.label} difficulty. The board pushed to rule Kade's death an accident. Restart the case to try a fresh investigation.`
              : "The DA tore your theory apart. Something in it doesn't match the evidence. Go back to the board, press the people who are lying, verify their alibis, and try again."}
          </p>
          <ul className="mt-4 flex flex-col gap-2 text-sm">
            {(['accused', 'motive', 'method'] as const).map((k) => (
              <li key={k} className="flex items-center justify-between rounded-sm bg-muted px-3 py-2">
                <span className="font-display uppercase tracking-widest">{k}</span>
                <span className={result.checks[k] ? 'text-primary' : 'text-accent'}>
                  {result.checks[k] ? 'Holds up' : "Doesn't stick"}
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
