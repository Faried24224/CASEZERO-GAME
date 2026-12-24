'use client'

import { Fingerprint } from 'lucide-react'
import { CASE_FILE, CHARACTERS, CLUES, DIFFICULTY_CONFIG } from '@/lib/case-data'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { resetChats } from './chat-store'

export function GameHeader() {
  const { dispatch, discovered, discoveredCharacters, playerProfile, difficulty } = useGame()
  const diffConfig = DIFFICULTY_CONFIG[difficulty]

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-sidebar px-4 py-3">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-sm border border-primary/60 text-primary">
            <Fingerprint className="size-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold uppercase tracking-wider">Case Zero</span>
        </div>
        <div className="hidden flex-col border-l border-border pl-6 md:flex">
          <span className="font-display text-[11px] uppercase tracking-[0.2em] text-primary">
            Active Investigation · {CASE_FILE.number}
          </span>
          <span className="text-sm text-muted-foreground">{CASE_FILE.title}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {playerProfile && (
          <span
            className={cn(
              'hidden rounded-sm border px-2 py-0.5 font-display text-[10px] uppercase tracking-wider sm:inline',
              difficulty === 'hardboiled'
                ? 'border-accent/60 text-accent'
                : 'border-primary/40 text-primary',
            )}
            title={`Detective ${playerProfile.name}, Age ${playerProfile.age} · ${diffConfig.label}`}
          >
            {playerProfile.name} · {diffConfig.label}
          </span>
        )}
        <span className="hidden font-display text-xs uppercase tracking-widest text-muted-foreground sm:inline">
          Evidence {discovered.length}/{CLUES.length}
        </span>
        <span className="hidden font-display text-xs uppercase tracking-widest text-muted-foreground md:inline">
          · Dossiers {discoveredCharacters.length}/{CHARACTERS.length}
        </span>
        <button
          type="button"
          onClick={() => dispatch({ type: 'openDossier' })}
          className="rounded-sm border border-border px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-primary/60"
        >
          Database
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'setAlibiBoardOpen', open: true })}
          className="rounded-sm border border-accent/60 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          Alibis
        </button>
        <button
          type="button"
          onClick={() => {
            resetChats()
            dispatch({ type: 'newCase' })
          }}
          className="rounded-sm border border-primary/70 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          Restart Case
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'resetView' })}
          className="rounded-sm border border-border px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-primary/60"
        >
          Reset View
        </button>
      </div>
    </header>
  )
}
