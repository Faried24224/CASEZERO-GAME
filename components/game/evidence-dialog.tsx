'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Play, Square, Users, Volume2 } from 'lucide-react'
import { characterById, clueById, LOCATIONS } from '@/lib/case-data'
import { playAudioCue } from '@/lib/audio/adapter'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

export function EvidenceDialog() {
  const { openClue, dispatch } = useGame()
  const clue = openClue ? clueById(openClue) : undefined
  if (!clue) return null
  const location = LOCATIONS.find((l) => l.id === clue.location)

  return (
    <Modal key={clue.id} title={clue.title} onClose={() => dispatch({ type: 'openClue', id: null })} wide>
      <div className="flex flex-col gap-5 md:flex-row">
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

          {clue.id === 'audio-log' ? (
            <AudioLogPlayer lines={clue.body} />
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
                const ch = characterById(charId)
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

function AudioLogPlayer({ lines }: { lines: string[] }) {
  const [playing, setPlaying] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number>(-1)
  const timerRef = useRef<number | null>(null)

  const stopPlayback = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setPlaying(false)
    setActiveIndex(-1)
  }

  useEffect(() => stopPlayback, [])

  const startPlayback = () => {
    stopPlayback()
    setPlaying(true)
    playAudioCue('static')

    const speakLine = (idx: number) => {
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
        const isFemale = line.includes('FEMALE VOICE')
        const isSystem = line.includes('SYSTEM:')
        utt.rate = isSystem ? 0.9 : 0.96
        utt.pitch = isFemale ? 1.15 : isSystem ? 0.72 : 0.88
        utt.volume = 0.9
        utt.onend = () => {
          timerRef.current = window.setTimeout(() => speakLine(idx + 1), 350)
        }
        utt.onerror = () => {
          timerRef.current = window.setTimeout(() => speakLine(idx + 1), 1600)
        }
        window.speechSynthesis.speak(utt)
      } else {
        timerRef.current = window.setTimeout(() => speakLine(idx + 1), 2200)
      }
    }

    speakLine(0)
  }

  return (
    <div className="flex flex-col gap-3 rounded-sm border border-primary/50 bg-background p-4">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-2.5">
        <div className="flex items-center gap-2">
          <Volume2 className={cn('size-4', playing ? 'text-accent animate-pulse' : 'text-primary')} aria-hidden="true" />
          <span className="font-display text-[11px] font-semibold uppercase tracking-widest text-primary">
            Recovered Audio Tape · 23:31 – 23:46
          </span>
        </div>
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
              Play Audio Log
            </>
          )}
        </button>
      </div>

      {/* Subtle animated waveform bars */}
      <div className="flex h-6 items-end gap-1" aria-hidden="true">
        {Array.from({ length: 28 }).map((_, i) => (
          <span
            key={i}
            className={cn(
              'flex-1 rounded-sm transition-all duration-200',
              playing ? (i % 3 === 0 ? 'bg-accent' : 'bg-primary') : 'bg-muted',
            )}
            style={{
              height: playing ? `${25 + ((i * 19 + (activeIndex + 1) * 23) % 75)}%` : `${15 + ((i * 13) % 30)}%`,
            }}
          />
        ))}
      </div>

      <ul className="flex flex-col gap-2 font-mono text-[12px] leading-relaxed">
        {lines.map((line, i) => {
          const active = i === activeIndex
          return (
            <li
              key={line}
              className={cn(
                'rounded-sm px-2 py-1 transition-colors',
                active
                  ? 'border border-accent/60 bg-accent/15 text-foreground'
                  : 'text-muted-foreground',
              )}
            >
              {line}
            </li>
          )
        })}
      </ul>
      <p className="text-[10px] text-muted-foreground">
        Uses browser Web Speech synthesis ($0 cost) with live transcript highlighting.
      </p>
    </div>
  )
}
