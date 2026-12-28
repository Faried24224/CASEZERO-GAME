'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Lock, Play, Radio, RotateCcw, ShieldCheck, Square, Users, Volume2, Waves } from 'lucide-react'
import {
  audioAdapter,
  pickNaturalBrowserVoice,
  playAudioCue,
  waitForBrowserVoices,
  type TtsSynthesizeSpec,
} from '@/lib/audio/adapter'
import { TapeDeckEngine, getTapeProfileLabel, type TapeAcousticProfile } from '@/lib/audio/tape-fx'
import type { AudioForensicsMeta } from '@/lib/cases/types'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

export function EvidenceDialog() {
  const {
    openClue,
    activeCase,
    discovered,
    corroboratedClues,
    getClue,
    getCharacter,
    getEffectiveReliability,
    dispatch,
  } = useGame()
  const clue = openClue ? getClue(openClue) : undefined
  if (!clue) return null
  const location = activeCase.locations.find((l) => l.id === clue.location)
  const effectiveReliability = getEffectiveReliability(clue)
  const crossCheck = clue.forensicCrossCheck
  const hasRequiredCrossClue = crossCheck ? discovered.includes(crossCheck.requiresClueId) : false
  const crossCheckResolved = crossCheck
    ? corroboratedClues.includes(crossCheck.targetCorroborateClueId ?? clue.id)
    : false

  return (
    <Modal
      key={`${activeCase.id}-${clue.id}`}
      title={clue.code ? `${clue.code}: ${clue.title}` : clue.title}
      onClose={() => dispatch({ type: 'openClue', id: null })}
      wide
    >
      <div className="flex max-h-[80dvh] flex-col gap-5 overflow-y-auto md:flex-row">
        {clue.image && (
          <div className="relative aspect-square w-full shrink-0 bg-paper p-2 md:w-64">
            <div className="relative size-full">
              <Image src={clue.image} alt={clue.caption} fill sizes="256px" className="object-cover" />
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-[11px] uppercase tracking-[0.25em] text-primary">
              {clue.kind} · Recovered at {location?.name}
            </p>
            {effectiveReliability && (
              <span
                className={cn(
                  'rounded-sm border px-2 py-0.5 font-display text-[9px] font-semibold uppercase tracking-widest',
                  effectiveReliability === 'Corroborated'
                    ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                    : effectiveReliability === 'Verified'
                      ? 'border-primary/50 bg-primary/10 text-primary'
                      : effectiveReliability === 'Partially verified'
                        ? 'border-sky-400/40 bg-sky-500/10 text-sky-300'
                        : effectiveReliability === 'Disputed'
                          ? 'border-accent/50 bg-accent/10 text-accent'
                          : 'border-border bg-muted text-muted-foreground',
                )}
              >
                Reliability: {effectiveReliability}
              </span>
            )}
          </div>
          <p className="text-sm italic text-muted-foreground">{clue.caption}</p>
          {(clue.source || clue.relevance) && (
            <div className="grid grid-cols-1 gap-1.5 rounded-sm border border-border bg-muted/40 px-3 py-2 text-xs sm:grid-cols-2">
              {clue.source && (
                <div>
                  <span className="font-display text-[9px] uppercase tracking-widest text-primary">Source: </span>
                  <span className="text-foreground">{clue.source}</span>
                </div>
              )}
              {clue.relevance && (
                <div>
                  <span className="font-display text-[9px] uppercase tracking-widest text-primary">Significance: </span>
                  <span className="text-muted-foreground">{clue.relevance}</span>
                </div>
              )}
            </div>
          )}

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

          {crossCheck && (
            <div
              className={cn(
                'rounded-sm border p-3 text-xs',
                crossCheckResolved
                  ? 'border-emerald-400/50 bg-emerald-500/10'
                  : hasRequiredCrossClue
                    ? 'border-primary/50 bg-primary/10'
                    : 'border-border bg-muted/40',
              )}
            >
              {crossCheckResolved ? (
                <div className="flex items-start gap-2 text-emerald-200">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  <p className="leading-relaxed">{crossCheck.resolvedText}</p>
                </div>
              ) : hasRequiredCrossClue ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-foreground">
                    <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    Matching HR tombstone detected in file — run forensic archive lookup.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playAudioCue('evidence')
                      dispatch({
                        type: 'corroborateClue',
                        id: crossCheck.targetCorroborateClueId ?? clue.id,
                        reason: crossCheck.resolvedText,
                      })
                      if (crossCheck.unlockCharacterId) {
                        dispatch({
                          type: 'discoverCharacter',
                          id: crossCheck.unlockCharacterId,
                          reason: 'MTA-ARC-14 Asset Cross-Check',
                        })
                      }
                    }}
                    className="rounded-sm border border-primary bg-primary px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-primary-foreground hover:opacity-90"
                  >
                    {crossCheck.actionLabel}
                  </button>
                </div>
              ) : (
                <div className="flex items-start gap-2 text-muted-foreground">
                  <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <p className="leading-relaxed">{crossCheck.lockedText}</p>
                </div>
              )}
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
  const [playbackError, setPlaybackError] = useState<string | null>(null)
  const timerRef = useRef<number | null>(null)
  const mountedRef = useRef(true)
  const sessionRef = useRef(0)

  const deckRef = useRef<TapeDeckEngine | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const acousticProfile: TapeAcousticProfile = forensics.acousticProfile ?? 'tape'
  const hasReversed = Boolean(forensics.reversedTranscript && forensics.reversedTranscript.length > 0)
  const lines = mode === 'reversed' && forensics.reversedTranscript
    ? forensics.reversedTranscript
    : forensics.normalTranscript

  const stopPlayback = () => {
    sessionRef.current += 1
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    deckRef.current?.stopSession()
    if (audioRef.current) {
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.pause()
      audioRef.current.src = ''
      audioRef.current = null
    }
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
      deckRef.current?.dispose()
      deckRef.current = null
    }
  }, [])

  const switchMode = (next: 'normal' | 'reversed') => {
    stopPlayback()
    setMode(next)
    playAudioCue(next === 'reversed' ? 'alert' : 'pin')
  }

  const parseTapeLine = (
    rawLine: string,
  ): { spokenText: string; spec: TtsSynthesizeSpec; gender: 'female' | 'male' } => {
    const upper = rawLine.toUpperCase()
    let spec: TtsSynthesizeSpec = {
      cacheId: 'tape-elias',
      voice: 'Rasalgethi',
      style: 'Warm, grounded adult male late-night radio host speaking earnestly.',
    }
    let gender: 'female' | 'male' = 'male'

    if (upper.includes('FEMALE VOICE') || upper.includes('ELENA')) {
      gender = 'female'
      spec = {
        cacheId: 'casezero-elena',
        voice: 'Gacrux',
        style: 'Natural, poised adult woman speaking with calm confidence and understated authority.',
      }
    } else if (upper.includes('MARA VOSS')) {
      gender = 'female'
      spec = {
        cacheId: 'casezero-mara-voss',
        voice: 'Autonoe',
        style: 'Careful, tense adult female transit operator trying hard to stay composed and avoid losing her pension.',
      }
    } else if (upper.includes('DAMILOLA')) {
      gender = 'female'
      spec = {
        cacheId: 'casezero-damilola',
        voice: 'Callirrhoe',
        style: 'Warm, grounded Nigerian woman speaking with practical realism, quiet strength, and guarded tension.',
      }
    } else if (upper.includes('ORIN')) {
      spec = {
        cacheId: 'casezero-orin',
        voice: 'Sadaltager',
        style: 'Measured, authoritative middle-aged security director, clipped corporate precision and quiet menace.',
      }
    } else if (upper.includes('TOLUWANI')) {
      spec = {
        cacheId: 'casezero-tolu',
        voice: 'Zubenelgenubi',
        style: 'Calm, articulate Nigerian systems analyst, dry wit and exact technical clarity.',
      }
    } else if (upper.includes('ADRIAN')) {
      spec = {
        cacheId: 'casezero-adrian',
        voice: 'Orus',
        style: 'Sharp, inquisitive adult investigative journalist, crisp cadence and skeptical edge.',
      }
    } else if (upper.includes('KADE')) {
      spec = {
        cacheId: 'tape-kade',
        voice: 'Algieba',
        style: 'Smooth, confident adult male executive speaking candidly.',
      }
    } else if (upper.includes('NOAH')) {
      spec = {
        cacheId: 'casezero-noah',
        voice: 'Sadachbia',
        style: 'Sharp, articulate young adult male engineer speaking under quiet tension.',
      }
    } else if (upper.includes('AMARA')) {
      gender = 'female'
      spec = {
        cacheId: 'casezero-amara-grief',
        voice: 'Kore',
        style:
          'Devastated 23-year-old woman crying softly whose father just died; trembling, choked-up voice breaking with sobs, heavy shaky breaths, slow halting pace, overwhelming grief and remorse.',
      }
    } else if (upper.includes('NINA')) {
      gender = 'female'
      spec = {
        cacheId: 'casezero-nina',
        voice: 'Aoede',
        style: 'Young urgent former compliance clerk speaking rapidly with hushed vigilance and honest resolve.',
      }
    } else if (upper.includes('SYSTEM:')) {
      spec = {
        cacheId: 'tape-system',
        voice: 'Zubenelgenubi',
        style: 'Calm, clear adult voice reading an automated building alert.',
      }
    }

    // Remove timestamps/bracket tags and speaker prefixes so voice acts only the spoken words
    const strippedBrackets = rawLine.replace(/\[[^\]]+\]/g, ' ').trim()
    const withoutPrefix = strippedBrackets
      .replace(/^(RAW ARCHIVE|VOCODER TEST|NOAH|ELIAS\(\?\)|ELIAS|KADE|MARA VOSS|ORIN|DAMILOLA|TOLUWANI|ADRIAN|AMARA|NINA|FEMALE VOICE|SYSTEM|CARRIER)\s*(\([^)]*\))?\s*:\s*/i, '')
      .replace(/^Note:\s*/i, '')
      .replace(/^["“]|["”]$/g, '')
      .replace(/\s+/g, ' ')
      .trim()

    return { spokenText: withoutPrefix, spec, gender }
  }

  const startPlayback = () => {
    audioAdapter.stop()
    stopPlayback()
    const sessionId = sessionRef.current
    setPlaybackError(null)
    setPlaying(true)

    if (!deckRef.current) {
      deckRef.current = new TapeDeckEngine()
    }
    const deck = deckRef.current
    deck.startSession(acousticProfile, mode === 'reversed')

    const playNonSpokenCue = async (rawLine: string) => {
      const upper = rawLine.toUpperCase()
      if (upper.includes('CARRIER HUM')) {
        await deck.playFxCue('carrier-hum', 1.15)
      } else if (upper.includes('CORRUPTED CARRIER') || upper.includes('STATIC')) {
        await deck.playFxCue('static-burst', 0.9)
      } else if (upper.includes('DROP-OUT') || upper.includes('SIGNAL CUT') || upper.includes('HARD-MUTE')) {
        await deck.playFxCue('dropout', 0.7)
      } else if (upper.includes('CARRIER LOCK')) {
        await deck.playFxCue('tune', 0.8)
      } else {
        await new Promise<void>((r) => {
          timerRef.current = window.setTimeout(r, 950)
        })
      }
    }

    const speakLine = async (idx: number) => {
      if (!mountedRef.current || sessionId !== sessionRef.current) return
      if (idx >= lines.length) {
        deck.stopSession()
        setPlaying(false)
        setActiveIndex(-1)
        return
      }
      setActiveIndex(idx)
      const line = lines[idx]

      // Note lines pause quietly inside the live tape/radio hiss bed
      if (line.trim().startsWith('Note:')) {
        timerRef.current = window.setTimeout(() => speakLine(idx + 1), 1000)
        return
      }

      const { spokenText, spec, gender } = parseTapeLine(line)
      if (!spokenText) {
        await playNonSpokenCue(line)
        if (!mountedRef.current || sessionId !== sessionRef.current) return
        timerRef.current = window.setTimeout(() => speakLine(idx + 1), 220)
        return
      }

      // Brief relay squelch chirp between speakers on transit intercoms
      if (acousticProfile === 'relay' && idx > 0) {
        await deck.playFxCue('squelch', 0.14)
        if (!mountedRef.current || sessionId !== sessionRef.current) return
      }

      const controller = new AbortController()
      abortRef.current = controller
      const { objectUrl, allowOfflineFallback, busyError } = await audioAdapter.fetchCachedAudioUrl(
        spokenText,
        spec,
        controller.signal,
      )
      if (abortRef.current === controller) abortRef.current = null
      if (!mountedRef.current || sessionId !== sessionRef.current) return

      if (objectUrl) {
        const playedController = new AbortController()
        abortRef.current = playedController
        const ok = await deck.playProcessedUrl(objectUrl, playedController.signal)
        if (abortRef.current === playedController) abortRef.current = null
        if (!mountedRef.current || sessionId !== sessionRef.current) return

        if (ok) {
          timerRef.current = window.setTimeout(() => speakLine(idx + 1), acousticProfile === 'broadcast' ? 380 : 280)
          return
        }

        // Safe quieter HTMLAudio fallback if Web Audio decode ever fails on a clip
        if (typeof Audio !== 'undefined') {
          const audio = new Audio(objectUrl)
          audio.volume = 0.62
          audio.playbackRate = acousticProfile === 'tape' ? 0.992 : 1.0
          audioRef.current = audio
          audio.onended = () => {
            if (audioRef.current === audio) audioRef.current = null
            if (!mountedRef.current || sessionId !== sessionRef.current) return
            timerRef.current = window.setTimeout(() => speakLine(idx + 1), 320)
          }
          audio.onerror = () => {
            if (audioRef.current === audio) audioRef.current = null
            if (!mountedRef.current || sessionId !== sessionRef.current) return
            timerRef.current = window.setTimeout(() => speakLine(idx + 1), 850)
          }
          audio.play().catch(() => {
            if (audioRef.current === audio) audioRef.current = null
            if (!mountedRef.current || sessionId !== sessionRef.current) return
            timerRef.current = window.setTimeout(() => speakLine(idx + 1), 850)
          })
          return
        }
      }

      if (allowOfflineFallback && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const voices = await waitForBrowserVoices()
        if (!mountedRef.current || sessionId !== sessionRef.current) return
        const utt = new SpeechSynthesisUtterance(spokenText)
        const chosen = pickNaturalBrowserVoice(voices, gender, spec.cacheId)
        if (chosen) utt.voice = chosen
        utt.rate = 0.95
        utt.pitch = 0.98
        utt.volume = 0.62
        utt.onend = () => {
          if (!mountedRef.current || sessionId !== sessionRef.current) return
          timerRef.current = window.setTimeout(() => speakLine(idx + 1), 360)
        }
        utt.onerror = () => {
          if (!mountedRef.current || sessionId !== sessionRef.current) return
          timerRef.current = window.setTimeout(() => speakLine(idx + 1), 1100)
        }
        window.speechSynthesis.speak(utt)
        return
      }

      if (busyError && mountedRef.current) {
        setPlaybackError(busyError)
      }
      timerRef.current = window.setTimeout(() => speakLine(idx + 1), 1300)
    }

    // Let the opening tuning sweep / click breathe briefly before the first spoken word
    timerRef.current = window.setTimeout(
      () => speakLine(0),
      acousticProfile === 'broadcast' ? 320 : 140,
    )
  }

  const toggleFragment = (id: string) => {
    playAudioCue('pin')
    setDecodedFragments((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  return (
    <div className="cyber-cut-panel flex flex-col gap-3 border border-primary/50 bg-background p-4">
      <div className="cyber-bar-edge -mx-4 -mt-4 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Volume2 className={cn('size-4', playing ? 'text-accent animate-pulse' : 'text-primary')} aria-hidden="true" />
          <div className="min-w-0">
            <span className="block font-display text-[11px] font-semibold uppercase tracking-widest text-primary">
              {forensics.tapeLabel}
            </span>
            <span className="block font-mono text-[10px] text-muted-foreground">
              {forensics.durationLabel} · {getTapeProfileLabel(acousticProfile, mode === 'reversed')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasReversed && (
            <button
              type="button"
              onClick={() => switchMode(mode === 'normal' ? 'reversed' : 'normal')}
              className={cn(
                'cyber-cut-sm-alt flex items-center gap-1 border px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider transition-colors',
                mode === 'reversed'
                  ? 'border-accent bg-accent/20 text-accent'
                  : 'border-border bg-background/60 text-muted-foreground hover:border-accent hover:text-accent',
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
              'cyber-cut-sm flex items-center gap-1.5 border px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider transition-colors',
              playing
                ? 'border-accent bg-accent text-accent-foreground'
                : 'border-primary bg-primary text-primary-foreground hover:opacity-90',
            )}
          >
            {playing ? (
              <>
                <Square className="size-3" aria-hidden="true" />
                {acousticProfile === 'broadcast'
                  ? 'Stop Broadcast'
                  : acousticProfile === 'relay'
                    ? 'Stop Relay'
                    : 'Stop Tape'}
              </>
            ) : (
              <>
                <Play className="size-3" aria-hidden="true" />
                {mode === 'reversed'
                  ? 'Decode Reverse'
                  : acousticProfile === 'broadcast'
                    ? 'Play Broadcast'
                    : acousticProfile === 'relay'
                      ? 'Play Relay'
                      : 'Play Tape'}
              </>
            )}
          </button>
        </div>
      </div>

      {playbackError && (
        <p role="alert" className="rounded-sm border border-accent/40 bg-accent/10 px-2.5 py-1.5 text-[11px] text-accent">
          {playbackError}
        </p>
      )}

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
