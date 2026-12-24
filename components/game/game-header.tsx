'use client'

import { useEffect, useState } from 'react'
import { BookOpen, Fingerprint, HelpCircle, Layers, Lightbulb, Zap, ZapOff } from 'lucide-react'
import { DIFFICULTY_CONFIG } from '@/lib/case-data'
import { ambientNoir } from '@/lib/audio/ambient'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { resetChats } from './chat-store'

const AMBIENT_PREF_KEY = 'casezero:ambient:v1'

export function GameHeader() {
  const {
    activeCase,
    caseKey,
    dispatch,
    discovered,
    discoveredCharacters,
    playerProfile,
    difficulty,
    presentedEvidence,
    statements,
    dailyHint,
  } = useGame()
  const diffConfig = DIFFICULTY_CONFIG[difficulty]
  const [ambientOn, setAmbientOn] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(AMBIENT_PREF_KEY)
      if (saved === 'on' && ambientNoir.start()) {
        setAmbientOn(true)
      }
    } catch {
      // ignore
    }
    return () => {
      ambientNoir.stop()
    }
  }, [])

  const toggleAmbient = () => {
    const playing = ambientNoir.toggle()
    setAmbientOn(playing)
    try {
      window.localStorage.setItem(AMBIENT_PREF_KEY, playing ? 'on' : 'off')
    } catch {
      // ignore
    }
  }

  const flaggedCount = statements.filter((s) => s.flaggedContradiction).length
  const noteBadge = presentedEvidence.length + flaggedCount

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-sidebar px-4 py-3">
      <div className="flex items-center gap-6">
        <button
          type="button"
          onClick={() => dispatch({ type: 'openTitle' })}
          title="Return to title screen"
          className="flex items-center gap-2 rounded-sm transition-opacity hover:opacity-85"
        >
          <span className="flex size-8 items-center justify-center rounded-sm border border-primary/60 text-primary">
            <Fingerprint className="size-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold uppercase tracking-wider">Case Zero</span>
        </button>
        <div className="hidden flex-col border-l border-border pl-6 md:flex">
          <span className="font-display text-[11px] uppercase tracking-[0.2em] text-primary">
            Active Investigation · {activeCase.number}
          </span>
          <span className="text-sm text-muted-foreground">{activeCase.title}</span>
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
        <span className="hidden font-display text-xs uppercase tracking-widest text-muted-foreground xl:inline">
          Evidence {discovered.length}/{activeCase.clues.length} · Dossiers {discoveredCharacters.length}/{activeCase.characters.length}
        </span>

        <button
          type="button"
          onClick={() => dispatch({ type: 'openCaseSelector' })}
          title="Switch between Case 001 and Case 002"
          className="flex items-center gap-1 rounded-sm border border-border px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <Layers className="size-3.5" aria-hidden="true" />
          Cases
        </button>

        <button
          type="button"
          onClick={toggleAmbient}
          aria-pressed={ambientOn}
          title={ambientOn ? 'Mute ambient neon synth music' : 'Play ambient neon synth music (Web Audio, $0)'}
          aria-label={ambientOn ? 'Mute ambient neon music' : 'Play ambient neon music'}
          className={cn(
            'flex items-center gap-1 rounded-sm border px-2 py-1.5 font-display text-xs font-semibold uppercase tracking-wider transition-colors',
            ambientOn
              ? 'border-primary bg-primary/15 text-primary'
              : 'border-border text-muted-foreground hover:border-primary/60 hover:text-foreground',
          )}
        >
          {ambientOn ? <Zap className="size-3.5" aria-hidden="true" /> : <ZapOff className="size-3.5" aria-hidden="true" />}
          <span className="hidden sm:inline">Neon</span>
        </button>

        <button
          type="button"
          onClick={() => dispatch({ type: 'setHintModalOpen', open: true })}
          title={
            dailyHint.used
              ? 'Daily free hint claimed — click to review (resets tomorrow)'
              : 'Consult Lead Inspector for 1 free daily hint'
          }
          className={cn(
            'flex items-center gap-1 rounded-sm border px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider transition-colors',
            dailyHint.used
              ? 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'
              : 'border-primary/70 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground',
          )}
        >
          <Lightbulb className="size-3.5" aria-hidden="true" />
          <span>{dailyHint.used ? 'Hint' : 'Hint (1)'}</span>
        </button>

        <button
          type="button"
          onClick={() => dispatch({ type: 'setHelpOpen', open: true })}
          title="Open player guide & field manual"
          aria-label="Open Help guide"
          className="flex items-center gap-1 rounded-sm border border-border px-2 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <HelpCircle className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Help</span>
        </button>

        <button
          type="button"
          onClick={() => dispatch({ type: 'setNotebookOpen', open: true })}
          className="flex items-center gap-1.5 rounded-sm border border-primary/50 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/10"
        >
          <BookOpen className="size-3.5" aria-hidden="true" />
          Notebook{noteBadge > 0 ? ` (${noteBadge})` : ''}
        </button>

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
            resetChats(caseKey)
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
