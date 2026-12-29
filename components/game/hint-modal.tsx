'use client'

import Image from 'next/image'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Lightbulb, Loader2, MessageSquare, Play, Square } from 'lucide-react'
import { audioAdapter } from '@/lib/audio/adapter'
import type { AudioPlaybackStatus } from '@/lib/audio/types'
import { useGame } from './game-provider'
import { Modal } from './modal'

/**
 * Daily free hint consultation modal with Lead Inspector Hale Rourke.
 * Grants 1 context-aware, spoiler-free hint per calendar day ($0 cost) that
 * resets automatically at midnight.
 */
export function HintModal() {
  const {
    activeCase,
    hintModalOpen,
    dailyHint,
    getCharacter,
    requestDailyHint,
    dispatch,
  } = useGame()
  const [hintResult, setHintResult] = useState<{ text: string; alreadyUsed: boolean } | null>(null)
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

  if (!hintModalOpen) return null

  const rourke = getCharacter('rourke')
  const rourkeVoice = activeCase.voiceProfiles.rourke
  const displayedText = hintResult?.text ?? (dailyHint.used ? dailyHint.hintText : null)
  const hintCaseLabel = dailyHint.caseKey ? dailyHint.caseKey.toUpperCase() : null
  const isDifferentCase = Boolean(dailyHint.caseKey && dailyHint.caseKey !== activeCase.id)
  const isSpeaking = audioStatus.state === 'playing' && audioStatus.messageId === 'daily-hint'
  const isLoading = audioStatus.state === 'loading' && audioStatus.messageId === 'daily-hint'

  const handleRequestHint = () => {
    const res = requestDailyHint()
    setHintResult(res)
  }

  const toggleVoice = () => {
    if (!displayedText || !rourkeVoice) return
    if (isSpeaking || isLoading) {
      audioAdapter.stop()
      return
    }
    audioAdapter.speak(displayedText, rourkeVoice, rourkeVoice.defaultEmotion, 'daily-hint').catch(() => {})
  }

  return (
    <Modal
      title="Consult Lead Inspector — Free Daily Hint"
      onClose={() => {
        audioAdapter.stop()
        setHintResult(null)
        dispatch({ type: 'setHintModalOpen', open: false })
      }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          {rourke && (
            <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-sm border border-primary/50">
              <Image src={rourke.image} alt={rourke.name} fill sizes="64px" className="object-cover object-top" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold uppercase text-foreground">
              {rourke?.name ?? 'Insp. Hale Rourke'}
            </p>
            <p className="font-display text-[10px] uppercase tracking-widest text-primary">
              {dailyHint.used
                ? 'Daily Hint Used — Resets Tomorrow'
                : '1 Free Hint Available Today'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Every day you get one free spoiler-free lead straight from the Inspector based on your current case progress.
            </p>
          </div>
        </div>

        {displayedText ? (
          <div className="flex flex-col gap-2 rounded-sm border border-primary/50 bg-primary/10 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-primary">
                <Lightbulb className="size-3.5" aria-hidden="true" />
                Today&apos;s Hint ({dailyHint.date})
                {isDifferentCase && hintCaseLabel ? ` · ${hintCaseLabel}` : ''}
              </span>
              {ttsSupported && rourkeVoice && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  className="flex items-center gap-1 rounded-sm border border-primary/50 px-2 py-0.5 font-display text-[9px] uppercase tracking-wider text-primary hover:bg-primary/20"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="size-2.5 animate-spin" aria-hidden="true" /> Loading…
                    </>
                  ) : isSpeaking ? (
                    <>
                      <Square className="size-2.5" aria-hidden="true" /> Stop
                    </>
                  ) : (
                    <>
                      <Play className="size-2.5" aria-hidden="true" /> Listen
                    </>
                  )}
                </button>
              )}
            </div>
            <p className="text-sm leading-relaxed text-foreground">{displayedText}</p>
            {audioStatus.state === 'error' && audioStatus.messageId === 'daily-hint' && audioStatus.error && (
              <p role="alert" className="text-xs text-accent">
                {audioStatus.error}
              </p>
            )}
            <p className="text-[11px] text-muted-foreground">
              {isDifferentCase && hintCaseLabel
                ? `Claimed earlier today while working ${hintCaseLabel}. Your next free daily hint resets at midnight.`
                : hintResult?.alreadyUsed
                  ? 'You already claimed today’s free hint. Your next free hint resets at midnight.'
                  : 'Free daily hint claimed — resets automatically tomorrow.'}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleRequestHint}
            className="flex items-center justify-center gap-2 rounded-sm bg-primary py-3 font-display text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Lightbulb className="size-4" aria-hidden="true" />
            Ask {rourke?.name.split(' ').pop() ?? 'Rourke'} for Today&apos;s Free Hint
          </button>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => {
              audioAdapter.stop()
              dispatch({ type: 'setHintModalOpen', open: false })
              dispatch({ type: 'openChat', id: 'rourke' })
            }}
            className="flex items-center gap-1.5 rounded-sm border border-primary/60 px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider text-primary hover:bg-primary/10"
          >
            <MessageSquare className="size-3.5" aria-hidden="true" />
            Consult Rourke in Chat
          </button>
          <button
            type="button"
            onClick={() => {
              audioAdapter.stop()
              dispatch({ type: 'setHintModalOpen', open: false })
            }}
            className="rounded-sm border border-border px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}
