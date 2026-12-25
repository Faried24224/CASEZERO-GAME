'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Play, Radio, RotateCcw, Square, Users, Volume2, Waves } from 'lucide-react'
import { audioAdapter, pickNaturalBrowserVoice, playAudioCue } from '@/lib/audio/adapter'
import type { AudioForensicsMeta } from '@/lib/cases/types'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

export function EvidenceDialog() {
  const { openClue, activeCase, getClue, getCharacter, dispatch } = useGame()
  const clue = openClue ? getClue(openClue) : undefined
  if (!clue) return null
  const location = activeCase.locations.find((l) => l.id === clue.location)

  return (
    <Modal key={`${activeCase.id}-${clue.id}`} title={clue.title} onClose={() => dispatch({ type: 'openClue', id: null })} wide>
      <div className="flex max-h-[80dvh] flex-col gap-5 overflow-y-auto md:flex-row">
        {clue.image && (
          <div className="relative aspect-square w-full shrink-0 bg-paper p-2 md:w-64">
            <div className="relative size-full">
              <Image src={clue.image} alt={clue.caption} fill sizes="256px" className="object-cover" />
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="font-display text-[11px] uppercase tracking-[0.25em] text-primary">
            {clue.kind} · Recovered at {location?.name}
          </p>
          <p className="text-sm italic text-muted-foreground">{clue.caption}</p>

          {clue.audioForensics ? (
            <AudioForensicsLab forensics={clue.audioForensics} />
          ) : (
            <div className="rounded-sm bg-paper p-4 text-paper-foreground">
              <ul className="flex flex-col gap-2 font-mono text-[13px] leading-relaxed">
                {clue.body.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {clue.referencedCharacters && clue.referencedCharacters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="flex items-center gap-1 font-display text-[10px] uppercase tracking-widest text-muted-foreground">
                <Users className="size-3" aria-hidden="true" />
                Referenced Dossiers:
              </span>
              {clue.referencedCharacters.map((charId) => {
                const ch = getCharacter(charId)
                if (!ch) return null
                return (
                  <button
                    key={charId}
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'openClue', id: null })
                      dispatch({ type: 'openDossier', id: charId })
                    }}
                    className="rounded-sm border border-primary/50 bg-background px-2 py-0.5 text-xs text-primary hover:bg-primary/10"
                  >
                    {ch.name}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

function AudioForensicsLab({ forensics }: { forensics: AudioForensicsMeta }) {
  const [mode, setMode] = useState<'normal' | 'reversed'>('normal')
  const [playing, setPlaying] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number>(-1)
  const [decodedFragments, setDecodedFragments] = useState<string[]>([])
  const timerRef = useRef<number | null>(null)
  const mountedRef = useRef(true)
  const sessionRef = useRef(0)

  const hasReversed = Boolean(forensics.reversedTranscript && forensics.reversedTranscript.length > 0)
  const lines = mode === 'reversed' && forensics.reversedTranscript
    ? forensics.reversedTranscript
    : forensics.normalTranscript

  const stopPlayback = () => {
    sessionRef.current += 1
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    if (mountedRef.current) {
      setPlaying(false)
      setActiveIndex(-1)
    }
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopPlayback()
    }
  }, [])

  const switchMode = (next: 'normal' | 'reversed') => {
    stopPlayback()
    setMode(next)
    playAudioCue(next === 'reversed' ? 'alert' : 'pin')
  }

  const startPlayback = () => {
    audioAdapter.stop()
    stopPlayback()
    const sessionId = sessionRef.current
    setPlaying(true)
    playAudioCue(mode === 'reversed' ? 'alert' : 'static')

    const speakLine = (idx: number) => {
      if (!mountedRef.current || sessionId !== sessionRef.current) return
      if (idx >= lines.length) {
        setPlaying(false)
        setActiveIndex(-1)
        return
      }
      setActiveIndex(idx)
      const line = lines[idx]
      const clean = line.replace(/\[[^\]]+\]/g, ' ').replace(/\s+/g, ' ').trim()

      if (typeof window !== 'undefined' && 'speechSynthesis' in window && clean) {
        const utt = new SpeechSynthesisUtterance(clean)
        const upper = line.toUpperCase()
        const isFemale =
          upper.includes('FEMALE VOICE') ||
          /\b(MARA|SERA|MINA|TESS|ELENA|VESPER|CLAIRE|PRIYA)\b/.test(upper)
        const isSystem = upper.includes('SYSTEM:') || upper.includes('CARRIER')
        const voices = window.speechSynthesis.getVoices()
        const chosen = pickNaturalBrowserVoice(voices, isFemale ? 'female' : 'male')
        if (chosen) utt.voice = chosen
        utt.rate = mode === 'reversed' ? 0.92 : isSystem ? 0.96 : 0.98
        utt.pitch = mode === 'reversed' ? 0.94 : isFemale ? 1.03 : isSystem ? 0.96 : 0.95
        utt.volume = 0.92
        utt.onend = () => {
          if (!mountedRef.current || sessionId !== sessionRef.current) return
          timerRef.current = window.setTimeout(() => speakLine(idx + 1), 350)
        }
        utt.onerror = () => {
          if (!mountedRef.current || sessionId !== sessionRef.current) return
          timerRef.current = window.setTimeout(() => speakLine(idx + 1), 1600)
        }
        window.speechSynthesis.speak(utt)
      } else {
        timerRef.current = window.setTimeout(() => speakLine(idx + 1), 2200)
      }
    }

    speakLine(0)
  }

  const toggleFragment = (id: string) => {
    playAudioCue('pin')
    setDecodedFragments((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  return (
    <div className="flex flex-col gap-3 rounded-sm border border-primary/50 bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2">
          <Volume2 className={cn('size-4', playing ? 'text-accent animate-pulse' : 'text-primary')} aria-hidden="true" />
          <div className="min-w-0">
            <span className="block font-display text-[11px] font-semibold uppercase tracking-widest text-primary">
              {forensics.tapeLabel}
            </span>
            <span className="block font-mono text-[10px] text-muted-foreground">{forensics.durationLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasReversed && (
            <button
              type="button"
              onClick={() => switchMode(mode === 'normal' ? 'reversed' : 'normal')}
              className={cn(
                'flex items-center gap-1 rounded-sm border px-2 py-1 font-display text-[10px] font-bold uppercase tracking-wider transition-colors',
                mode === 'reversed'
                  ? 'border-accent bg-accent/20 text-accent'
                  : 'border-border text-muted-foreground hover:border-accent hover:text-accent',
              )}
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              {mode === 'reversed' ? 'Reversed Track' : 'Play Backwards'}
            </button>
          )}
          <button
            type="button"
            onClick={playing ? stopPlayback : startPlayback}
            className={cn(
              'flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider transition-colors',
              playing
                ? 'border-accent bg-accent text-accent-foreground'
                : 'border-primary bg-primary text-primary-foreground hover:opacity-90',
            )}
          >
            {playing ? (
              <>
                <Square className="size-3" aria-hidden="true" />
                Stop Tape
              </>
            ) : (
              <>
                <Play className="size-3" aria-hidden="true" />
                {mode === 'reversed' ? 'Decode Reverse' : 'Play Audio Log'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Waveform display */}
      <div className="flex h-7 items-end gap-1" aria-hidden="true">
        {Array.from({ length: 30 }).map((_, i) => {
          const idx = mode === 'reversed' ? 29 - i : i
          return (
            <span
              key={i}
              className={cn(
                'flex-1 rounded-sm transition-all duration-200',
                playing
                  ? mode === 'reversed' || i % 3 === 0
                    ? 'bg-accent'
                    : 'bg-primary'
                  : mode === 'reversed'
                    ? 'bg-accent/40'
                    : 'bg-muted',
              )}
              style={{
                height: playing ? `${22 + ((idx * 19 + (activeIndex + 1) * 23) % 78)}%` : `${15 + ((idx * 13) % 38)}%`,
              }}
            />
          )
        })}
      </div>

      {/* Mode banner when reversed */}
      {mode === 'reversed' && (
        <div className="flex items-center gap-2 rounded-sm border border-accent/60 bg-accent/10 px-2.5 py-1.5 text-[11px] text-accent">
          <Waves className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Phase-inverted sub-track isolated — reversed carrier hum stripped.</span>
        </div>
      )}

      {/* Transcript lines */}
      <ul className="flex flex-col gap-1.5 font-mono text-[12px] leading-relaxed">
        {lines.map((line, i) => {
          const active = i === activeIndex
          return (
            <li
              key={`${mode}-${i}`}
              className={cn(
                'rounded-sm px-2 py-1 transition-colors',
                active
                  ? 'border border-accent/60 bg-accent/15 text-foreground'
                  : mode === 'reversed'
                    ? 'border border-accent/25 bg-accent/5 text-foreground/90'
                    : 'text-muted-foreground',
              )}
            >
              {line}
            </li>
          )
        })}
      </ul>

      {/* Interactive Signal Fragment Reassembly */}
      {forensics.fragments && forensics.fragments.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <p className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-widest text-primary">
            <Radio className="size-3.5" aria-hidden="true" />
            Signal Fragment Reconstruction ({decodedFragments.length}/{forensics.fragments.length} aligned)
          </p>
          <div className="flex flex-col gap-1.5">
            {forensics.fragments.map((frag) => {
              const decoded = decodedFragments.includes(frag.id)
              return (
                <button
                  key={frag.id}
                  type="button"
                  onClick={() => toggleFragment(frag.id)}
                  className={cn(
                    'flex flex-col gap-0.5 rounded-sm border p-2 text-left transition-colors',
                    decoded
                      ? 'border-primary/60 bg-primary/10 text-foreground'
                      : 'border-dashed border-accent/60 bg-accent/5 text-muted-foreground hover:bg-accent/10',
                  )}
                >
                  <span className="flex items-center justify-between font-display text-[9px] uppercase tracking-wider">
                    <span className={decoded ? 'text-primary' : 'text-accent'}>{frag.label}</span>
                    <span>{decoded ? 'Realigned' : 'Click to align carrier'}</span>
                  </span>
                  <span className="font-mono text-[11px]">
                    {decoded ? frag.reconstructed : frag.scrambled}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Ambiguous Authenticity Readings */}
      <div className="grid grid-cols-1 gap-1.5 border-t border-border pt-2.5 sm:grid-cols-3">
        {forensics.authenticitySignals.map((sig) => (
          <div
            key={sig.label}
            className={cn(
              'rounded-sm border px-2 py-1.5',
              sig.tone === 'warn' ? 'border-accent/40 bg-accent/5' : 'border-border bg-muted/40',
            )}
          >
            <p className="font-display text-[9px] uppercase tracking-wider text-muted-foreground">{sig.label}</p>
            <p className={cn('mt-0.5 text-[11px] font-medium', sig.tone === 'warn' ? 'text-accent' : 'text-foreground')}>
              {sig.reading}
            </p>
          </div>
        ))}
      </div>

      <p className="flex items-start gap-1.5 text-[10px] text-muted-foreground">
        <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
        <span>{forensics.disclaimer}</span>
      </p>
    </div>
  )
}
