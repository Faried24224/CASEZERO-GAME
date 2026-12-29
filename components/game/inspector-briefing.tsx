'use client'

import Image from 'next/image'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { ArrowRight, Loader2, Play, Shield, Square, Users } from 'lucide-react'
import { audioAdapter } from '@/lib/audio/adapter'
import type { AudioPlaybackStatus } from '@/lib/audio/types'
import { getInspectorBriefingIntro } from '@/lib/cases/hint-engine'
import { useGame } from './game-provider'
import { Modal } from './modal'

/**
 * Pre-case briefing delivered directly by Lead Inspector Hale Rourke before
 * the player enters the murder board — summarizing what happened and the
 * suspects brought in for questioning.
 */
export function InspectorBriefing() {
  const { activeCase, briefingOpen, showTitle, accepted, playerProfile, getCharacter, dispatch } = useGame()
  const ttsSupported = useSyncExternalStore(
    () => () => {},
    () => audioAdapter.enabled,
    () => false,
  )
  const [audioStatus, setAudioStatus] = useState<AudioPlaybackStatus>({
    state: 'idle',
    messageId: null,
    progress: 0,
    muted: false,
  })

  useEffect(() => {
    const unsub = audioAdapter.subscribe(setAudioStatus)
    return () => {
      unsub()
      audioAdapter.stop()
    }
  }, [])

  if (showTitle || !accepted || !briefingOpen) return null

  const rourke = getCharacter('rourke')
  const rourkeVoice = activeCase.voiceProfiles.rourke
  const intro = getInspectorBriefingIntro(activeCase.id)
  const suspects = activeCase.characters.filter((c) => c.isSuspect)
  const briefingMsgId = `briefing-${activeCase.id}`
  const isSpeaking = audioStatus.state === 'playing' && audioStatus.messageId === briefingMsgId
  const isLoading = audioStatus.state === 'loading' && audioStatus.messageId === briefingMsgId
  const audioError =
    audioStatus.state === 'error' && audioStatus.messageId === briefingMsgId ? audioStatus.error : null

  const toggleVoice = () => {
    if (!rourkeVoice) return
    if (isSpeaking || isLoading) {
      audioAdapter.stop()
      return
    }
    const script = intro.briefingLines.join('\n\n')
    audioAdapter.speak(script, rourkeVoice, rourkeVoice.defaultEmotion, briefingMsgId).catch(() => {})
  }

  return (
    <Modal title={`${intro.headline} — ${activeCase.number}`} wide>
      <div className="flex max-h-[82dvh] flex-col gap-5 overflow-y-auto pr-1">
        {/* Inspector Header & Spoken Briefing */}
        <div className="flex flex-col gap-4 rounded-sm border border-primary/40 bg-background/70 p-4 sm:flex-row">
          {rourke && (
            <div className="relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-sm border border-primary/50 sm:w-32">
              <Image src={rourke.image} alt={rourke.name} fill sizes="128px" className="object-cover object-top" priority />
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.22em] text-primary">
                  <Shield className="size-3.5" aria-hidden="true" />
                  Lead Inspector Briefing · {activeCase.date}
                </p>
                <h3 className="font-display text-lg font-bold uppercase text-foreground">
                  {rourke?.name ?? 'Insp. Hale Rourke'} — {activeCase.title}
                </h3>
              </div>
              {ttsSupported && rourkeVoice && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  className="flex items-center gap-1.5 rounded-sm border border-primary/60 bg-primary/10 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                      Loading Voice…
                    </>
                  ) : isSpeaking ? (
                    <>
                      <Square className="size-3" aria-hidden="true" />
                      Stop Voice
                    </>
                  ) : (
                    <>
                      <Play className="size-3" aria-hidden="true" />
                      Hear Briefing
                    </>
                  )}
                </button>
              )}
            </div>

            {isSpeaking && (
              <div className="cyber-progress-track h-1.5 w-full">
                <div
                  className="cyber-progress-fill transition-all duration-150"
                  style={{ width: `${Math.max(4, Math.round(audioStatus.progress * 100))}%` }}
                />
              </div>
            )}

            {audioError && (
              <p role="alert" className="rounded-sm border border-accent/40 bg-accent/10 px-2.5 py-1.5 text-xs text-accent">
                {audioError}
              </p>
            )}

            <div className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
              {intro.briefingLines.map((line, i) => (
                <p key={i} className={i === 0 ? 'text-foreground' : undefined}>
                  {i === 0 && playerProfile ? line.replace('Detective', playerProfile.name) : line}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* Suspects Arrested / Detained */}
        <section className="flex flex-col gap-2.5">
          <p className="flex items-center gap-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            <Users className="size-3.5" aria-hidden="true" />
            {intro.suspectLeadNote} ({suspects.length})
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {suspects.map((s) => (
              <div
                key={s.id}
                className="flex items-start gap-3 rounded-sm border border-border bg-card p-3"
              >
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-sm border border-accent/40">
                  <Image src={s.image} alt={s.name} fill sizes="48px" className="object-cover object-top" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold uppercase text-foreground">{s.name}</p>
                  <p className="font-display text-[10px] uppercase tracking-wider text-primary">{s.role}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-snug text-muted-foreground">{s.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Actions */}
        <div className="cyber-bar-edge-top flex flex-wrap items-center justify-between gap-3 pt-3">
          <button
            type="button"
            onClick={() => {
              audioAdapter.stop()
              dispatch({ type: 'openCaseSelector' })
            }}
            className="cyber-cut-sm border border-border bg-background/60 px-4 py-2 font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-foreground/50 hover:text-foreground"
          >
            Back to Case Select
          </button>
          <button
            type="button"
            onClick={() => {
              audioAdapter.stop()
              dispatch({ type: 'setBriefingOpen', open: false })
            }}
            className="cyber-cut-bar cyber-btn-start-glow flex items-center gap-2 bg-gradient-to-r from-[oklch(0.76_0.13_208)] via-[oklch(0.84_0.13_200)] to-[oklch(0.74_0.14_212)] px-6 py-2.5 font-display text-sm font-bold uppercase tracking-[0.22em] text-primary-foreground transition-all hover:brightness-110"
          >
            Begin Investigation
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Modal>
  )
}
