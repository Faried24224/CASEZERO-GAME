'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  Maximize2,
  MessageSquareText,
  Mic,
  Minimize2,
  Music,
  RotateCw,
  SkipBack,
  SkipForward,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react'
import {
  audioAdapter,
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

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const [ambientState, setAmbientState] = useState<AmbientSnapshot>(() => ambientNoir.snapshot)
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => isUiSfxEnabled())
  const [voiceMuted, setVoiceMuted] = useState<boolean>(() => audioAdapter.getStatus().muted)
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
          Adjust music, sound effects, and character voice playback. Your choices save automatically on this device.
        </p>

        {/* Background Music */}
        <div className="flex flex-col gap-2">
          <SettingToggleRow
            icon={<Music className="size-4" aria-hidden="true" />}
            title="Neon Synth Music"
            description="8 original cyber-noir synthwave tracks (auto-switches every 90s)."
            checked={musicOn}
            onToggle={() => ambientNoir.toggle()}
          />
          {musicOn && (
            <div className="flex flex-col gap-2 rounded-sm border border-primary/30 bg-primary/5 px-3 py-2.5">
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
                    className="flex items-center gap-1 rounded-sm border border-primary/50 bg-background/70 px-2 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
                  >
                    <SkipBack className="size-3" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => ambientNoir.nextTrack()}
                    aria-label="Next Neon track"
                    className="flex items-center gap-1 rounded-sm border border-primary/50 bg-background/70 px-2 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
                  >
                    Next
                    <SkipForward className="size-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                {ambientState.tracks.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => ambientNoir.selectTrack(tr.index)}
                    className={cn(
                      'truncate rounded-sm border px-2 py-1 text-left font-display text-[9px] uppercase tracking-wider transition-colors',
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
        <SettingToggleRow
          icon={<Mic className="size-4" aria-hidden="true" />}
          title="Character Voices"
          description="Allow spoken dialogue for suspects, witnesses, and Inspector Rourke."
          checked={voicesOn}
          onToggle={() => audioAdapter.setMuted(voicesOn)}
        />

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
              className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-sm border border-primary/40 bg-background/70 px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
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

        <div className="mt-1 flex justify-end border-t border-border pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm bg-primary px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  )
}
