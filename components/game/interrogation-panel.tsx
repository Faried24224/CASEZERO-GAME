'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useChat } from '@ai-sdk/react'
import {
  BookmarkPlus,
  Check,
  Database,
  FileSearch,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  SendHorizonal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  audioAdapter,
  playAudioCue,
  setAutoSpeakEnabled,
  speechInputAdapter,
  subscribeAutoSpeak,
} from '@/lib/audio/adapter'
import type { AudioPlaybackStatus, VoiceProfile } from '@/lib/audio/types'
import type { GenericClue } from '@/lib/cases/types'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { getChat, persistChatMessages } from './chat-store'

export function InterrogationPanel() {
  const { activeChat, caseKey, caseId } = useGame()
  if (!activeChat) return null
  return <ChatWindow key={`${caseKey}:${caseId}:${activeChat}`} characterId={activeChat} />
}

const FALLBACK_VOICE: VoiceProfile = {
  voiceId: 'casezero-default',
  provider: 'gemini-tts',
  gender: 'male',
  geminiVoice: 'Orus',
  speechStyle: 'Measured, articulate adult voice acting, calm cyber-noir realism.',
  label: 'Standard Voice',
  timbre: 'Neutral cyber-noir delivery',
  defaultEmotion: 'neutral',
  rate: 1.0,
  pitch: 0,
  subtitleStyle: 'default',
}

function ChatWindow({ characterId }: { characterId: string }) {
  const {
    activeCase,
    caseKey,
    dispatch,
    discovered,
    inspectedClues,
    corroboratedClues,
    interviewedCharacters,
    presentedEvidence,
    discoveredCharacters,
    alibis,
    statements,
    playerProfile,
    difficulty,
    dailyHint,
    getCharacter,
  } = useGame()
  const character = getCharacter(characterId)
  const voiceProfile = activeCase.voiceProfiles[characterId] ?? FALLBACK_VOICE
  const { messages, sendMessage, regenerate, clearError, status, error } = useChat({
    chat: getChat(caseKey, characterId),
  })

  const [input, setInput] = useState('')
  const [savedMsgId, setSavedMsgId] = useState<string | null>(null)
  const [showEvidenceTray, setShowEvidenceTray] = useState(false)
  const [autoSpeak, setAutoSpeak] = useState(false)
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  const ttsSupported = useSyncExternalStore(
    () => () => {},
    () => audioAdapter.enabled,
    () => false,
  )
  const micSupported = useSyncExternalStore(
    () => () => {},
    () => speechInputAdapter.enabled,
    () => false,
  )
  const [audioStatus, setAudioStatus] = useState<AudioPlaybackStatus>({
    state: 'idle',
    messageId: null,
    progress: 0,
    muted: false,
  })
  const [compactHeight, setCompactHeight] = useState(false)
  const [tightKeyboard, setTightKeyboard] = useState(false)

  const dialogRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const lastScannedRef = useRef<string>('')
  const lastSpokenRef = useRef<string>('')
  const busy = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    audioAdapter.hydrateVoicePrefs()
    const unsubAudio = audioAdapter.subscribe(setAudioStatus)
    const unsubAutoSpeak = subscribeAutoSpeak(setAutoSpeak)
    return () => {
      unsubAudio()
      unsubAutoSpeak()
      audioAdapter.stop()
      speechInputAdapter.stopListening().catch(() => {})
    }
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages, showEvidenceTray, tightKeyboard])

  useEffect(() => {
    // Only auto-focus on pointer-fine (desktop) devices so mobile/landscape keyboards don't hide the greeting on open.
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
      inputRef.current?.focus()
    }
  }, [])

  // Keep the chat pinned strictly inside the visible viewport when the mobile keyboard opens (especially in landscape).
  useEffect(() => {
    if (typeof window === 'undefined') return
    const vv = window.visualViewport
    const syncViewport = () => {
      const el = dialogRef.current
      const height = vv ? vv.height : window.innerHeight
      const top = vv ? vv.offsetTop : 0
      const width = vv ? vv.width : window.innerWidth
      const isCompact = height < 520
      const isTight = height < 310
      setCompactHeight(isCompact)
      setTightKeyboard(isTight)

      if (!el) return
      const shouldPinToVisualViewport = isCompact || width < 1024
      if (shouldPinToVisualViewport) {
        const pad = isTight ? 2 : 6
        const targetH = Math.max(120, Math.round(height - pad * 2))
        el.style.position = 'fixed'
        el.style.top = `${Math.round(top + pad)}px`
        el.style.bottom = 'auto'
        el.style.left = `${pad}px`
        el.style.right = `${pad}px`
        el.style.width = 'auto'
        el.style.height = `${targetH}px`
        el.style.maxHeight = `${targetH}px`
        if (isTight) {
          setShowEvidenceTray(false)
          scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
        }
      } else {
        el.style.position = ''
        el.style.top = ''
        el.style.bottom = ''
        el.style.left = ''
        el.style.right = ''
        el.style.width = ''
        el.style.height = ''
        el.style.maxHeight = ''
      }
    }

    syncViewport()
    vv?.addEventListener('resize', syncViewport)
    vv?.addEventListener('scroll', syncViewport)
    window.addEventListener('resize', syncViewport)
    window.addEventListener('orientationchange', syncViewport)
    return () => {
      vv?.removeEventListener('resize', syncViewport)
      vv?.removeEventListener('scroll', syncViewport)
      window.removeEventListener('resize', syncViewport)
      window.removeEventListener('orientationchange', syncViewport)
    }
  }, [])

  // Persist transcript, discover references ($0 extra API cost), and optionally speak new replies
  useEffect(() => {
    persistChatMessages(caseKey, characterId, messages)
    if (status === 'ready') {
      const latest = messages[messages.length - 1]
      if (latest && latest.role === 'assistant') {
        const text = latest.parts
          .filter((p) => p.type === 'text')
          .map((p) => p.text)
          .join('')
        if (text && latest.id !== lastScannedRef.current) {
          lastScannedRef.current = latest.id
          dispatch({ type: 'discoverFromText', text })
          if (
            autoSpeak &&
            !audioStatus.muted &&
            ttsSupported &&
            latest.id !== lastSpokenRef.current &&
            !latest.id.endsWith('-greeting')
          ) {
            lastSpokenRef.current = latest.id
            audioAdapter.speak(text, voiceProfile, voiceProfile.defaultEmotion, latest.id).catch(() => {})
          }
        }
      }
    }
  }, [caseKey, characterId, messages, status, dispatch, autoSpeak, audioStatus.muted, ttsSupported, voiceProfile])

  if (!character) return null

  const discoveredClues = activeCase.clues.filter((c) => discovered.includes(c.id))

  const buildRequestBody = (extraPresented?: { characterId: string; clueId: string }) => {
    const nextInterviewed = interviewedCharacters.includes(characterId)
      ? interviewedCharacters
      : [...interviewedCharacters, characterId]
    const nextPresented = extraPresented
      ? [
          ...presentedEvidence,
          ...(presentedEvidence.some(
            (e) => e.characterId === extraPresented.characterId && e.clueId === extraPresented.clueId,
          )
            ? []
            : [extraPresented]),
        ]
      : presentedEvidence
    const flaggedStatements = statements
      .filter((s) => s.flaggedContradiction)
      .slice(0, 10)
      .map((s) => s.summary)

    return {
      caseId: caseKey,
      characterId,
      discovered,
      player: {
        name: playerProfile?.name,
        age: playerProfile?.age,
        difficulty,
      },
      memory: {
        discovered,
        inspected: inspectedClues,
        corroborated: corroboratedClues,
        presentedEvidence: nextPresented,
        interviewedCharacters: nextInterviewed,
        discoveredCharacters,
        alibis: alibis.map((a) => ({ characterId: a.characterId, status: a.status })),
        flaggedStatements,
      },
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    audioAdapter.stop()
    dispatch({ type: 'recordInterview', id: characterId })
    sendMessage({ text }, { body: buildRequestBody() })
    setInput('')
  }

  const presentEvidence = (clue: GenericClue) => {
    if (busy) return
    audioAdapter.stop()
    playAudioCue('evidence')
    dispatch({ type: 'recordInterview', id: characterId })
    dispatch({ type: 'recordPresentedEvidence', characterId, clueId: clue.id })
    const keyFact = clue.body[0] ?? clue.caption
    const message = `[Presents Evidence: ${clue.title}] "${clue.caption}" (${keyFact}) — What do you have to say about this?`
    sendMessage(
      { text: message },
      { body: buildRequestBody({ characterId, clueId: clue.id }) },
    )
    setShowEvidenceTray(false)
  }

  const toggleVoiceMessage = (msgId: string, text: string) => {
    if (
      (audioStatus.state === 'playing' || audioStatus.state === 'loading') &&
      audioStatus.messageId === msgId
    ) {
      audioAdapter.stop()
      return
    }
    audioAdapter.speak(text, voiceProfile, voiceProfile.defaultEmotion, msgId).catch(() => {})
  }

  const toggleMic = () => {
    if (!micSupported) return
    if (listening) {
      void speechInputAdapter.stopListening()
      setListening(false)
      return
    }
    audioAdapter.stop()
    setMicError(null)
    setListening(true)
    void speechInputAdapter.startListening(
      (transcript, isFinal) => {
        setInput(transcript)
        if (isFinal) {
          setListening(false)
          inputRef.current?.focus()
        }
      },
      {
        onError: (msg) => {
          setMicError(msg)
          setListening(false)
        },
        onEnd: () => {
          setListening(false)
        },
      },
    )
  }

  const saveStatement = (msgId: string, text: string) => {
    const clean = text.trim()
    if (!clean) return
    const summary = clean.length > 72 ? `${clean.slice(0, 69)}…` : clean
    dispatch({
      type: 'addStatement',
      statement: {
        characterId,
        summary,
        quote: clean,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source: 'interrogation',
      },
    })
    playAudioCue('pin')
    setSavedMsgId(msgId)
    window.setTimeout(() => setSavedMsgId((curr) => (curr === msgId ? null : curr)), 2000)
  }

  const activeSpeakingMsg =
    audioStatus.state === 'playing' && audioStatus.messageId
      ? messages.find((m) => m.id === audioStatus.messageId)
      : undefined
  const activeSubtitle = activeSpeakingMsg
    ? activeSpeakingMsg.parts
        .filter((p) => p.type === 'text')
        .map((p) => p.text)
        .join('')
        .replace(/\*[^*]+\*/g, '')
        .trim()
    : ''

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-label={`Interrogation with ${character.name}`}
      className="cyber-cut-panel fixed inset-x-2 bottom-2 z-30 flex h-[74dvh] max-h-[calc(100dvh-1rem)] flex-col overflow-hidden bg-gradient-to-br from-primary/70 via-primary/35 to-accent/55 p-[1.5px] shadow-[0_0_28px_oklch(0.8_0.13_205_/_22%)] lg:absolute lg:inset-x-auto lg:bottom-4 lg:left-4 lg:h-[540px] lg:max-h-[calc(100%-2rem)] lg:w-[440px]"
    >
      <div className="cyber-cut-panel flex min-h-0 flex-1 flex-col overflow-hidden bg-card">
        <div
          className={cn(
            'cyber-bar-edge flex shrink-0 items-center',
            compactHeight ? 'gap-2 px-2.5 py-1' : 'gap-2.5 p-3',
          )}
        >
          <Image
            src={character.image}
            alt=""
            width={40}
            height={40}
            className={cn(
              'cyber-cut-sm shrink-0 border border-primary/40 object-cover object-top',
              compactHeight ? 'size-7' : 'size-10',
            )}
          />
        <div className="min-w-0 flex-1">
          <p className={cn('truncate font-display font-bold uppercase', compactHeight ? 'text-xs' : 'text-sm')}>
            {character.name}
          </p>
          {!tightKeyboard && (
            <p className="flex items-center gap-1.5 truncate font-display text-[10px] uppercase tracking-widest text-primary">
              <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              Channel secured · {character.role}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!ttsSupported}
          onClick={() => audioAdapter.setMuted(!audioStatus.muted)}
          title={
            ttsSupported
              ? audioStatus.muted
                ? 'Unmute character voice'
                : 'Mute character voice'
              : 'Browser voice playback unavailable'
          }
          aria-label={audioStatus.muted ? 'Unmute character voice' : 'Mute character voice'}
          className={cn(
            'rounded-sm p-1 transition-colors disabled:cursor-not-allowed disabled:opacity-40',
            audioStatus.muted ? 'text-accent hover:text-accent' : 'text-muted-foreground hover:text-primary',
          )}
        >
          {audioStatus.muted ? <VolumeX className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'openDossier', id: character.id })}
          title="Open character dossier"
          aria-label={`Open dossier for ${character.name}`}
          className="rounded-sm p-1 text-muted-foreground hover:text-primary"
        >
          <Database className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'openChat', id: null })}
          className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
          aria-label="Close interrogation"
        >
          <X className="size-4" />
        </button>
      </div>

      <div
        ref={scrollRef}
        className={cn(
          'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain',
          compactHeight ? 'gap-2 px-2.5 py-1.5' : 'gap-3 p-3',
        )}
        aria-live="polite"
      >
        {messages.map((m) => {
          const text = m.parts
            .filter((p) => p.type === 'text')
            .map((p) => p.text)
            .join('')
          if (!text) return null
          const mine = m.role === 'user'
          const evidenceMatch = mine ? text.match(/^\[Presents Evidence:\s*([^\]]+)\]\s*([\s\S]*)$/) : null
          const isEvidenceCard = Boolean(evidenceMatch)
          const presentedClue = evidenceMatch
            ? activeCase.clues.find((c) => c.title.toLowerCase() === evidenceMatch[1].trim().toLowerCase())
            : undefined
          const saved = savedMsgId === m.id
          const isSpeaking = audioStatus.state === 'playing' && audioStatus.messageId === m.id
          const isVoiceLoading = audioStatus.state === 'loading' && audioStatus.messageId === m.id

          return (
            <div
              key={m.id}
              className={cn(
                'max-w-[88%] rounded-sm px-3 py-2 text-sm leading-relaxed',
                mine
                  ? isEvidenceCard
                    ? 'self-end border border-accent/70 bg-accent/10 text-foreground'
                    : 'self-end border border-primary/50 bg-primary/10 text-foreground'
                  : 'self-start bg-muted text-foreground',
                isSpeaking && 'ring-1 ring-primary',
              )}
            >
              {isEvidenceCard && presentedClue ? (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'openClue', id: presentedClue.id })}
                    className="group overflow-hidden rounded-sm border border-border/80 bg-paper text-left text-paper-foreground shadow-sm transition-transform hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {presentedClue.image?.trim() ? (
                      <div className="relative aspect-[16/10] w-full min-w-[200px] overflow-hidden bg-black">
                        <Image
                          src={presentedClue.image}
                          alt={presentedClue.title}
                          fill
                          sizes="280px"
                          className="object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div className="flex min-w-[200px] items-center gap-2 border-b border-paper-foreground/20 bg-paper-foreground/5 px-2.5 py-2">
                        <FileSearch className="size-4 shrink-0 text-accent" aria-hidden="true" />
                        <span className="line-clamp-2 font-mono text-[10px] leading-snug text-paper-foreground/80">
                          {presentedClue.body[0] ?? presentedClue.caption}
                        </span>
                      </div>
                    )}
                    <div className="px-2.5 py-1.5">
                      <p className="font-display text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
                        Presented Evidence · {presentedClue.kind}
                      </p>
                      <p className="font-display text-xs font-bold uppercase leading-tight text-paper-foreground">
                        {presentedClue.title}
                      </p>
                    </div>
                  </button>
                  <p className="text-xs leading-relaxed text-foreground/90">
                    {evidenceMatch?.[2]?.trim() || presentedClue.caption}
                  </p>
                </div>
              ) : (
                <p className={isEvidenceCard ? 'font-mono text-xs' : undefined}>{text}</p>
              )}
              {!mine && (
                <div className="mt-1.5 flex flex-wrap items-center justify-end gap-2">
                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() => toggleVoiceMessage(m.id, text)}
                      disabled={audioStatus.muted}
                      className={cn(
                        'flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-display text-[9px] uppercase tracking-wider transition-colors disabled:opacity-40',
                        isSpeaking || isVoiceLoading
                          ? 'bg-primary/20 text-primary'
                          : 'text-muted-foreground hover:bg-background/60 hover:text-primary',
                      )}
                    >
                      {isVoiceLoading ? (
                        <>
                          <Loader2 className="size-2.5 animate-spin" aria-hidden="true" />
                          Loading
                        </>
                      ) : isSpeaking ? (
                        <>
                          <Square className="size-2.5" aria-hidden="true" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Play className="size-2.5" aria-hidden="true" />
                          Play Voice
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => saveStatement(m.id, text)}
                    className={cn(
                      'flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-display text-[9px] uppercase tracking-wider transition-colors',
                      saved
                        ? 'text-primary'
                        : 'text-muted-foreground hover:bg-background/60 hover:text-primary',
                    )}
                  >
                    {saved ? (
                      <>
                        <Check className="size-2.5" aria-hidden="true" />
                        Logged
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="size-2.5" aria-hidden="true" />
                        Log Statement
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )
        })}
        {status === 'submitted' && (
          <p className="self-start font-display text-xs uppercase tracking-widest text-muted-foreground">
            {character.name.split(' ')[0]} is thinking…
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-accent"
          >
            <span className="min-w-0 flex-1">{formatChatError(error)}</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                clearError()
                regenerate({ body: buildRequestBody() }).catch(() => {})
              }}
              className="flex shrink-0 items-center gap-1 rounded-sm border border-accent/60 bg-background/70 px-2 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-foreground disabled:opacity-40"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Present Evidence collapsible tray */}
      {showEvidenceTray && (
        <div className="max-h-40 overflow-y-auto border-t border-accent/40 bg-background/90 p-2.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-display text-[10px] font-semibold uppercase tracking-widest text-accent">
              Present Discovered Evidence ({discoveredClues.length})
            </span>
            <button
              type="button"
              onClick={() => setShowEvidenceTray(false)}
              className="text-[10px] text-muted-foreground hover:text-foreground"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {discoveredClues.map((clue) => (
              <button
                key={clue.id}
                type="button"
                disabled={busy}
                onClick={() => presentEvidence(clue)}
                className="flex items-center gap-2 rounded-sm border border-border bg-card p-1.5 text-left transition-colors hover:border-accent hover:bg-accent/10 disabled:opacity-40"
              >
                <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-border/80 bg-black">
                  {clue.image?.trim() ? (
                    <Image
                      src={clue.image}
                      alt=""
                      fill
                      sizes="36px"
                      className="object-cover"
                    />
                  ) : (
                    <FileSearch className="size-4 text-accent/80" aria-hidden="true" />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-display text-[10px] font-bold uppercase text-foreground">
                    {clue.title}
                  </span>
                  <span className="truncate text-[9px] text-muted-foreground">{clue.kind}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quick Free Daily Hint shortcut when consulting Inspector Hale Rourke */}
      {characterId === 'rourke' && !tightKeyboard && (
        <div className="cyber-bar-edge-top flex shrink-0 items-center justify-between gap-2 bg-primary/10 px-3 py-1.5">
          <span className="flex items-center gap-1.5 text-[10px] text-foreground">
            <Lightbulb className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            {dailyHint.used
              ? 'Today’s free hint claimed (resets tomorrow).'
              : '1 free daily hint ready from Insp. Rourke.'}
          </span>
          <button
            type="button"
            onClick={() => dispatch({ type: 'setHintModalOpen', open: true })}
            className="cyber-cut-sm shrink-0 border border-primary/70 bg-background px-2.5 py-0.5 font-display text-[9px] font-bold uppercase tracking-wider text-primary hover:bg-primary hover:text-primary-foreground"
          >
            {dailyHint.used ? 'View Hint' : 'Get Hint'}
          </button>
        </div>
      )}

      {/* Voice status & subtitle bar */}
      {(activeSubtitle || micError || (audioStatus.state === 'error' && audioStatus.error) || (ttsSupported && !tightKeyboard)) && (
        <div className="shrink-0 border-t border-primary/20 bg-background/60 px-3 py-1 text-[10px]">
          {activeSubtitle ? (
            <div className="flex flex-col gap-1">
              <p className="line-clamp-2 italic text-foreground">&ldquo;{activeSubtitle}&rdquo;</p>
              <div className="cyber-progress-track h-1 w-full">
                <div
                  className="cyber-progress-fill transition-all duration-150"
                  style={{ width: `${Math.max(8, Math.round(audioStatus.progress * 100))}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 text-muted-foreground">
              {micError ? (
                <span className="truncate text-accent" title={micError}>
                  {micError}
                </span>
              ) : audioStatus.state === 'error' && audioStatus.error ? (
                <span className="truncate text-accent">{audioStatus.error}</span>
              ) : (
                <span />
              )}
              {ttsSupported && (
                <label className="flex shrink-0 cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(e) => setAutoSpeakEnabled(e.target.checked)}
                    className="accent-primary"
                  />
                  <span>Auto-play</span>
                </label>
              )}
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={submit}
        className={cn(
          'cyber-bar-edge-top flex shrink-0',
          compactHeight ? 'gap-1 p-1.5' : 'gap-1.5 p-3',
        )}
      >
        <button
          type="button"
          onClick={() => setShowEvidenceTray((v) => !v)}
          disabled={busy || discoveredClues.length === 0}
          title="Present evidence to confront suspect"
          aria-label="Present evidence"
          aria-pressed={showEvidenceTray}
          className={cn(
            'cyber-cut-sm flex shrink-0 items-center justify-center border transition-colors disabled:opacity-40',
            compactHeight ? 'size-8' : 'size-9',
            showEvidenceTray
              ? 'border-accent bg-accent text-accent-foreground'
              : 'border-accent/55 bg-accent/10 text-accent hover:bg-accent/20',
          )}
        >
          <FileSearch className="size-4" aria-hidden="true" />
        </button>
        <label htmlFor="interrogation-input" className="sr-only">
          Question for {character.name}
        </label>
        <input
          id="interrogation-input"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => {
            if (typeof window !== 'undefined' && (window.visualViewport?.height ?? window.innerHeight) < 360) {
              setShowEvidenceTray(false)
            }
          }}
          maxLength={500}
          placeholder={listening ? 'Listening… speak your question' : 'Type interrogation query…'}
          autoComplete="off"
          className={cn(
            'cyber-cut-sm min-w-0 flex-1 border border-primary/35 bg-background placeholder:text-muted-foreground focus:border-primary focus:outline-none',
            compactHeight ? 'px-2.5 py-1 text-xs' : 'px-3 py-2 text-sm',
          )}
        />
        <button
          type="button"
          disabled={!micSupported || busy}
          onClick={toggleMic}
          title={
            micSupported
              ? listening
                ? 'Stop listening'
                : 'Speak your question'
              : 'Speech recognition unavailable in this browser'
          }
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          aria-pressed={listening}
          className={cn(
            'cyber-cut-sm-alt flex shrink-0 items-center justify-center border transition-colors disabled:cursor-not-allowed disabled:opacity-40',
            compactHeight ? 'size-8' : 'size-9',
            listening
              ? 'border-accent bg-accent text-accent-foreground animate-pulse'
              : 'border-border bg-background/60 text-muted-foreground hover:border-primary hover:text-primary',
          )}
        >
          {micSupported ? <Mic className="size-4" aria-hidden="true" /> : <MicOff className="size-4" aria-hidden="true" />}
        </button>
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Send question"
          className={cn(
            'cyber-cut-sm flex shrink-0 items-center justify-center bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40',
            compactHeight ? 'size-8' : 'size-9',
          )}
        >
          <SendHorizonal className="size-4" />
        </button>
      </form>
      </div>
    </div>
  )
}

function formatChatError(error: Error): string {
  const raw = error.message?.trim()
  if (!raw) {
    return 'Unable to reach the interrogation service. Please try again.'
  }
  try {
    const parsed = JSON.parse(raw) as { error?: unknown }
    if (typeof parsed?.error === 'string' && parsed.error.trim()) {
      return parsed.error.trim()
    }
  } catch {
    // Not JSON; fall through to friendly error classification
  }
  const lower = raw.toLowerCase()
  if (
    lower.includes('function_invocation_timeout') ||
    lower.includes('an error occurred with your deployment') ||
    lower.includes('gateway timeout') ||
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('504')
  ) {
    return 'The interrogation channel timed out before the suspect responded. Please try sending your question again.'
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Network error: unable to reach the interrogation API. Check your connection and try again.'
  }
  if (lower.includes('<html') || lower.includes('<!doctype') || lower.includes('function_invocation_failed')) {
    return 'The interrogation service ran into a temporary interruption. Please try sending your question again.'
  }
  return raw.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]')
}
