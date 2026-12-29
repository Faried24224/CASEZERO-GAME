'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  Cloud,
  Loader2,
  LogOut,
  Maximize2,
  MessageSquareText,
  Mic,
  Minimize2,
  Music,
  RefreshCw,
  RotateCw,
  SkipBack,
  SkipForward,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useFirebase } from '@/components/firebase/firebase-provider'
import {
  audioAdapter,
  getSavedVoiceVolume,
  setAutoSpeakEnabled,
  subscribeAutoSpeak,
} from '@/lib/audio/adapter'
import { ambientNoir, type AmbientSnapshot } from '@/lib/audio/ambient'
import { isUiSfxEnabled, playUiClick, setUiSfxEnabled } from '@/lib/audio/ui-clicks'
import {
  applyOrientationPref,
  isFullscreenActive,
  isFullscreenSupported,
  loadOrientationPref,
  toggleFullscreen,
  type OrientationPref,
} from '@/lib/orientation'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

function SettingToggleRow({
  icon,
  title,
  description,
  checked,
  disabled,
  onToggle,
}: {
  icon: React.ReactNode
  title: string
  description: string
  checked: boolean
  disabled?: boolean
  onToggle: () => void
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 rounded-sm border border-border bg-background/60 px-3.5 py-3 transition-colors',
        disabled && 'opacity-50',
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn('mt-0.5 shrink-0', checked && !disabled ? 'text-primary' : 'text-muted-foreground')}>
          {icon}
        </span>
        <div className="min-w-0">
          <p className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
            {title}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{description}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={onToggle}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed',
          checked
            ? 'border-primary bg-primary/85'
            : 'border-border bg-muted',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block size-4 rounded-full bg-background shadow-sm transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-[3px]',
          )}
        />
      </button>
    </div>
  )
}

function VolumeSliderBar({
  label,
  valuePct,
  disabled,
  onChangePct,
}: {
  label: string
  valuePct: number
  disabled?: boolean
  onChangePct: (nextPct: number) => void
}) {
  return (
    <div className={cn('flex items-center gap-3 px-1 pt-0.5', disabled && 'opacity-45')}>
      <span className="w-24 shrink-0 font-display text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="relative flex flex-1 items-center">
        <div className="cyber-progress-track h-2.5 w-full">
          <div className="cyber-progress-fill" style={{ width: `${valuePct}%` }} />
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={valuePct}
          disabled={disabled}
          aria-label={label}
          onChange={(e) => onChangePct(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </div>
      <span className="w-9 shrink-0 text-right font-mono text-[10px] tabular-nums text-primary">
        {valuePct}%
      </span>
    </div>
  )
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { syncNow } = useGame()
  const { user, signingIn, cloudSyncing, lastSyncedAt, syncError, signIn, signOut } = useFirebase()
  const [ambientState, setAmbientState] = useState<AmbientSnapshot>(() => ambientNoir.snapshot)
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => isUiSfxEnabled())
  const [voiceMuted, setVoiceMuted] = useState<boolean>(() => audioAdapter.getStatus().muted)
  const [voiceVolPct, setVoiceVolPct] = useState<number>(() => Math.round(getSavedVoiceVolume() * 100))
  const [autoSpeak, setAutoSpeak] = useState<boolean>(false)
  const [orientationPref, setOrientationPref] = useState<OrientationPref>(() => loadOrientationPref())
  const fullscreenSupported = useSyncExternalStore(
    () => () => {},
    () => isFullscreenSupported(),
    () => false,
  )
  const fullscreenOn = useSyncExternalStore(
    (onStoreChange) => {
      document.addEventListener('fullscreenchange', onStoreChange)
      return () => document.removeEventListener('fullscreenchange', onStoreChange)
    },
    () => isFullscreenActive(),
    () => false,
  )

  useEffect(() => {
    audioAdapter.hydrateVoicePrefs()
    const unsubAmbient = ambientNoir.subscribeState(setAmbientState)
    const unsubAudio = audioAdapter.subscribe((status) => setVoiceMuted(status.muted))
    const unsubAutoSpeak = subscribeAutoSpeak(setAutoSpeak)
    return () => {
      unsubAmbient()
      unsubAudio()
      unsubAutoSpeak()
    }
  }, [])

  const selectOrientation = async (next: OrientationPref) => {
    setOrientationPref(next)
    if (sfxEnabled) playUiClick('section')
    await applyOrientationPref(next)
  }

  const musicOn = ambientState.playing
  const voicesOn = !voiceMuted

  return (
    <Modal title="Settings" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Adjust music, sound effects, voice playback, and cross-device cloud saves.
        </p>

        {/* Cloud Save & Cross-Device Sync */}
        <div className="flex flex-col gap-2.5 rounded-sm border border-primary/35 bg-primary/5 px-3.5 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <Cloud className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
                  Cloud Save &amp; Sync
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  {user
                    ? `Signed in as ${user.email ?? 'your account'}.${lastSyncedAt ? ` Last synced at ${lastSyncedAt}.` : ' Progress syncs automatically across devices.'}`
                    : 'Sign in with Google to back up progress across all 20 cases and continue on other devices.'}
                </p>
              </div>
            </div>
          </div>

          {syncError && (
            <p className="text-[11px] leading-relaxed text-accent">{syncError}</p>
          )}

          {user ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void syncNow()}
                disabled={cloudSyncing}
                className="cyber-cut-sm inline-flex items-center gap-1.5 border border-primary/60 bg-background/80 px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15 disabled:opacity-60"
              >
                {cloudSyncing ? (
                  <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="size-3" aria-hidden="true" />
                )}
                <span>{cloudSyncing ? 'Syncing…' : 'Sync Now'}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="cyber-cut-sm inline-flex items-center gap-1.5 border border-border bg-background/70 px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <LogOut className="size-3" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              disabled={signingIn}
              className="cyber-cut-sm inline-flex w-fit items-center gap-1.5 bg-primary px-3.5 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {signingIn ? (
                <Loader2 className="size-3 animate-spin" aria-hidden="true" />
              ) : (
                <Cloud className="size-3" aria-hidden="true" />
              )}
              <span>{signingIn ? 'Signing In…' : 'Sign In to Sync Progress'}</span>
            </button>
          )}
        </div>

        {/* Background Music */}
        <div className="flex flex-col gap-2">
          <SettingToggleRow
            icon={<Music className="size-4" aria-hidden="true" />}
            title="Noir Background Music"
            description="8 distinct soothing crime-thriller tracks — rain piano, midnight Rhodes, strings, kalimba, lofi & bells."
            checked={musicOn}
            onToggle={() => ambientNoir.toggle()}
          />
          {musicOn && (
            <div className="cyber-cut-sm flex flex-col gap-2.5 border border-primary/35 bg-primary/5 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
                    Now Playing · Track {ambientState.trackIndex + 1}/{ambientState.totalTracks}
                  </p>
                  <p className="truncate text-xs text-foreground">
                    {ambientState.trackTitle}{' '}
                    <span className="text-muted-foreground">· {ambientState.trackSubtitle}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => ambientNoir.prevTrack()}
                    aria-label="Previous Neon track"
                    className="cyber-cut-sm flex items-center gap-1 border border-primary/50 bg-background/70 px-2 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
                  >
                    <SkipBack className="size-3" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => ambientNoir.nextTrack()}
                    aria-label="Next Neon track"
                    className="cyber-cut-sm-alt flex items-center gap-1 border border-primary/50 bg-background/70 px-2 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
                  >
                    Next
                    <SkipForward className="size-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <VolumeSliderBar
                label="Music Volume"
                valuePct={Math.round(ambientState.volume * 100)}
                onChangePct={(pct) => ambientNoir.setVolume(pct / 100)}
              />

              <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                {ambientState.tracks.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => ambientNoir.selectTrack(tr.index)}
                    className={cn(
                      'cyber-cut-sm truncate border px-2 py-1 text-left font-display text-[9px] uppercase tracking-wider transition-colors',
                      ambientState.trackIndex === tr.index
                        ? 'border-primary bg-primary/20 text-primary'
                        : 'border-border/80 bg-background/50 text-muted-foreground hover:border-primary/40 hover:text-foreground',
                    )}
                    title={`${tr.title} — ${tr.subtitle}`}
                  >
                    {tr.index + 1}. {tr.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sound Effects */}
        <SettingToggleRow
          icon={sfxEnabled ? <Volume2 className="size-4" aria-hidden="true" /> : <VolumeX className="size-4" aria-hidden="true" />}
          title="Sound Effects"
          description="Button clicks, evidence scans, pins, and case alert tones."
          checked={sfxEnabled}
          onToggle={() => {
            const next = !sfxEnabled
            setUiSfxEnabled(next)
            setSfxEnabled(next)
            if (next) playUiClick('section')
          }}
        />

        {/* Character Voices */}
        <div className="flex flex-col gap-2">
          <SettingToggleRow
            icon={<Mic className="size-4" aria-hidden="true" />}
            title="Character Voices"
            description="Allow spoken dialogue for suspects, witnesses, and Inspector Rourke."
            checked={voicesOn}
            onToggle={() => audioAdapter.setMuted(voicesOn)}
          />
          {voicesOn && (
            <div className="cyber-cut-sm border border-border/80 bg-background/45 px-3 py-2">
              <VolumeSliderBar
                label="Voice Volume"
                valuePct={voiceVolPct}
                onChangePct={(pct) => {
                  setVoiceVolPct(pct)
                  audioAdapter.setVoiceVolume(pct / 100)
                }}
              />
            </div>
          )}
        </div>

        {/* Auto-play Dialogue */}
        <SettingToggleRow
          icon={<MessageSquareText className="size-4" aria-hidden="true" />}
          title="Auto-Play Voices"
          description="Automatically read new interrogation replies aloud when voices are on."
          checked={autoSpeak && voicesOn}
          disabled={!voicesOn}
          onToggle={() => setAutoSpeakEnabled(!autoSpeak)}
        />

        {/* Screen Orientation & Display */}
        <div className="flex flex-col gap-2 rounded-sm border border-border bg-background/60 px-3.5 py-3">
          <div className="flex items-start gap-3">
            <RotateCw className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
                Screen Orientation
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                Switch between Auto, Landscape, or Portrait view anytime.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Screen orientation mode">
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'landscape', label: 'Landscape' },
                { id: 'portrait', label: 'Portrait' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={orientationPref === opt.id}
                onClick={() => void selectOrientation(opt.id)}
                className={cn(
                  'flex items-center justify-center gap-1 rounded-sm border px-2 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider transition-colors',
                  orientationPref === opt.id
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground',
                )}
              >
                <Smartphone
                  className={cn(
                    'size-3 shrink-0',
                    opt.id === 'landscape' && 'rotate-90',
                  )}
                  aria-hidden="true"
                />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {fullscreenSupported && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="cyber-cut-sm mt-1 flex w-full items-center justify-center gap-1.5 border border-primary/40 bg-background/70 px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
            >
              {fullscreenOn ? (
                <>
                  <Minimize2 className="size-3.5" aria-hidden="true" />
                  Exit Full Screen
                </>
              ) : (
                <>
                  <Maximize2 className="size-3.5" aria-hidden="true" />
                  Enter Full Screen
                </>
              )}
            </button>
          )}
        </div>

        <div className="cyber-bar-edge-top mt-1 flex justify-end pt-3">
          <button
            type="button"
            onClick={onClose}
            className="cyber-cut-bar bg-primary px-5 py-2 font-display text-xs font-bold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  )
}
