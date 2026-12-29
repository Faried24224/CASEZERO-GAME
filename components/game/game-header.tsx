'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { BookOpen, Cloud, HelpCircle, Layers, Lightbulb, Loader2, LogOut, Settings, SkipForward, Zap, ZapOff } from 'lucide-react'
import { DIFFICULTY_CONFIG } from '@/lib/case-data'
import { ambientNoir, type AmbientSnapshot } from '@/lib/audio/ambient'
import { cn } from '@/lib/utils'
import { useFirebase } from '@/components/firebase/firebase-provider'
import { useGame } from './game-provider'
import { resetChats } from './chat-store'
import { SettingsModal } from './settings-modal'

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
    syncNow,
  } = useGame()
  const { user, signingIn, cloudSyncing, lastSyncedAt, syncError, signIn, signOut } = useFirebase()
  const diffConfig = DIFFICULTY_CONFIG[difficulty]
  const [ambientState, setAmbientState] = useState<AmbientSnapshot>(() => ambientNoir.snapshot)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const ambientOn = ambientState.playing

  useEffect(() => {
    const unsub = ambientNoir.subscribeState(setAmbientState)
    ambientNoir.restoreSaved()
    return () => {
      unsub()
      ambientNoir.stop(false)
    }
  }, [])

  const toggleAmbient = () => {
    ambientNoir.toggle()
  }

  const flaggedCount = statements.filter((s) => s.flaggedContradiction).length
  const noteBadge = presentedEvidence.length + flaggedCount

  return (
    <header className="cyber-bar-edge flex flex-wrap items-center justify-between gap-3 bg-sidebar px-4 py-3">
      <div className="flex items-center gap-6">
        <button
          type="button"
          onClick={() => dispatch({ type: 'openTitle' })}
          title="Return to title screen"
          className="flex items-center gap-2 rounded-sm transition-opacity hover:opacity-85"
        >
          <span className="cyber-cut-sm relative size-8 shrink-0 overflow-hidden border border-primary/60 bg-black shadow-[0_0_12px_oklch(0.8_0.13_205_/_25%)]">
            <Image
              src="/assets/aistudio/mm_87e4f97e.jpeg"
              alt=""
              fill
              sizes="32px"
              className="object-cover"
              priority
            />
          </span>
          <span className="font-display text-lg font-bold uppercase tracking-wider">Case Zero</span>
        </button>
        <div className="hidden flex-col border-l border-primary/35 pl-6 md:flex">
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
              'cyber-cut-sm hidden border px-2.5 py-0.5 font-display text-[10px] uppercase tracking-wider sm:inline',
              difficulty === 'hardboiled'
                ? 'border-accent/60 bg-accent/10 text-accent'
                : 'border-primary/40 bg-primary/10 text-primary',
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
          title="Browse and switch Precinct 9 case files"
          className="cyber-cut-sm flex items-center gap-1 border border-border bg-background/50 px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <Layers className="size-3.5" aria-hidden="true" />
          Cases
        </button>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={toggleAmbient}
            aria-pressed={ambientOn}
            title={
              ambientOn
                ? `Playing: ${ambientState.trackTitle} (${ambientState.trackSubtitle}) — auto-switches every 2 min. Click to mute.`
                : 'Play soothing background music (8 distinct ambient, piano & lofi tracks)'
            }
            aria-label={ambientOn ? 'Mute soothing background music' : 'Play soothing background music'}
            className={cn(
              'cyber-cut-sm-alt flex items-center gap-1 border px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider transition-colors',
              ambientOn
                ? 'border-primary bg-primary/15 text-primary shadow-[0_0_12px_oklch(0.8_0.13_205_/_25%)]'
                : 'border-border bg-background/50 text-muted-foreground hover:border-primary/60 hover:text-foreground',
            )}
          >
            {ambientOn ? <Zap className="size-3.5" aria-hidden="true" /> : <ZapOff className="size-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">Music</span>
          </button>
          {ambientOn && (
            <button
              type="button"
              onClick={() => ambientNoir.nextTrack()}
              title={`Now playing: ${ambientState.trackTitle}. Skip to next soothing track`}
              aria-label="Next track"
              className="cyber-cut-sm border border-primary/40 bg-background/50 p-1.5 text-primary transition-colors hover:bg-primary/15"
            >
              <SkipForward className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => dispatch({ type: 'setHintModalOpen', open: true })}
          title={
            dailyHint.used
              ? 'Daily free hint claimed — click to review (resets tomorrow)'
              : 'Consult Lead Inspector for 1 free daily hint'
          }
          className={cn(
            'cyber-cut-sm flex items-center gap-1 border px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider transition-colors',
            dailyHint.used
              ? 'border-border bg-background/50 text-muted-foreground hover:border-primary/50 hover:text-foreground'
              : 'border-primary/70 bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground',
          )}
        >
          <Lightbulb className="size-3.5" aria-hidden="true" />
          <span>{dailyHint.used ? 'Hint' : 'Hint (1)'}</span>
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Settings — orientation, fullscreen, music & voices"
          aria-label="Open Settings"
          className="cyber-cut-sm-alt flex items-center gap-1 border border-border bg-background/50 px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <Settings className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Settings</span>
        </button>

        <button
          type="button"
          onClick={() => dispatch({ type: 'setHelpOpen', open: true })}
          title="Open player guide & field manual"
          aria-label="Open Help guide"
          className="cyber-cut-sm flex items-center gap-1 border border-border bg-background/50 px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <HelpCircle className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Help</span>
        </button>

        <button
          type="button"
          onClick={() => dispatch({ type: 'setNotebookOpen', open: true })}
          className="cyber-cut-sm-alt flex items-center gap-1.5 border border-primary/55 bg-primary/10 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/20"
        >
          <BookOpen className="size-3.5" aria-hidden="true" />
          Notebook{noteBadge > 0 ? ` (${noteBadge})` : ''}
        </button>

        <button
          type="button"
          onClick={() => dispatch({ type: 'openDossier' })}
          className="cyber-cut-sm border border-border bg-background/50 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          Database
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'setAlibiBoardOpen', open: true })}
          className="cyber-cut-sm-alt border border-accent/60 bg-accent/10 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          Alibis
        </button>
        <button
          type="button"
          onClick={() => {
            resetChats(caseKey)
            dispatch({ type: 'newCase' })
          }}
          className="cyber-cut-sm border border-primary/70 bg-background/50 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          Restart Case
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'resetView' })}
          className="cyber-cut-sm-alt border border-border bg-background/50 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          Reset View
        </button>

        {user ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void syncNow()}
              disabled={cloudSyncing}
              title={
                syncError
                  ? syncError
                  : `Signed in as ${user.email ?? 'Detective'}${lastSyncedAt ? ` · Synced ${lastSyncedAt}` : ''}. Click to sync now.`
              }
              className={cn(
                'cyber-cut-sm flex items-center gap-1 border px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-60',
                syncError
                  ? 'border-accent/60 bg-accent/10 text-accent'
                  : 'border-emerald-400/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20',
              )}
            >
              {cloudSyncing ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Cloud className="size-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{cloudSyncing ? 'Syncing' : 'Synced'}</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              title={`Sign out (${user.email ?? 'Cloud Sync'})`}
              aria-label="Sign out of cloud saves"
              className="cyber-cut-sm-alt border border-border bg-background/50 p-1.5 text-muted-foreground transition-colors hover:border-accent/60 hover:text-accent"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void signIn()}
            disabled={signingIn}
            title={syncError ?? 'Sign in with Google for optional cross-device Cloud Saves'}
            className="cyber-cut-sm flex items-center gap-1 border border-border bg-background/50 px-2.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary disabled:opacity-60"
          >
            {signingIn ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Cloud className="size-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{signingIn ? 'Connecting' : 'Cloud Save'}</span>
          </button>
        )}
      </div>
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </header>
  )
}
