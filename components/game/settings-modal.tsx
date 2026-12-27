'use client'

import { useEffect, useState } from 'react'
import { MessageSquareText, Mic, Music, SkipForward, Volume2, VolumeX } from 'lucide-react'
import {
  audioAdapter,
  setAutoSpeakEnabled,
  subscribeAutoSpeak,
} from '@/lib/audio/adapter'
import { ambientNoir, type AmbientSnapshot } from '@/lib/audio/ambient'
import { isUiSfxEnabled, playUiClick, setUiSfxEnabled } from '@/lib/audio/ui-clicks'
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
            title="Music"
            description="Evolving cyber-noir ambient synth soundtrack (auto-switches every 90s)."
            checked={musicOn}
            onToggle={() => ambientNoir.toggle()}
          />
          {musicOn && (
            <div className="flex items-center justify-between gap-3 rounded-sm border border-primary/30 bg-primary/5 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
                  Now Playing
                </p>
                <p className="truncate text-xs text-foreground">
                  {ambientState.trackTitle}{' '}
                  <span className="text-muted-foreground">· {ambientState.trackSubtitle}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => ambientNoir.nextTrack()}
                className="flex shrink-0 items-center gap-1 rounded-sm border border-primary/50 bg-background/70 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
              >
                <SkipForward className="size-3" aria-hidden="true" />
                Next
              </button>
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
