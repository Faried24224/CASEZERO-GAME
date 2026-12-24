'use client'

import Image from 'next/image'
import { useRef } from 'react'
import { characterById, clueById, type CharacterId, type ClueId } from '@/lib/case-data'
import { cn } from '@/lib/utils'
import { BOARD_HEIGHT, BOARD_WIDTH, useGame, type BoardItem } from './game-provider'

export const CARD_WIDTH = { clue: 150, character: 170 }

function tilt(id: string) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0
  return ((Math.abs(h) % 7) - 3) * 0.8
}

export function BoardCard({ item }: { item: BoardItem }) {
  const { dispatch, linkMode, linkSource, activeChat } = useGame()
  const drag = useRef<{ dx: number; dy: number; startX: number; startY: number; moved: boolean } | null>(null)
  const width = item.type === 'character' ? CARD_WIDTH.character : CARD_WIDTH.clue

  const activate = () => {
    if (linkMode) {
      dispatch({ type: 'pick', id: item.id })
    } else if (item.type === 'clue') {
      dispatch({ type: 'openClue', id: item.id as ClueId })
    } else {
      dispatch({ type: 'openChat', id: item.id as CharacterId })
    }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { dx: e.clientX - item.x, dy: e.clientY - item.y, startX: e.clientX, startY: e.clientY, moved: false }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 5) return
    d.moved = true
    const x = Math.max(0, Math.min(BOARD_WIDTH - width, e.clientX - d.dx))
    const y = Math.max(0, Math.min(BOARD_HEIGHT - 230, e.clientY - d.dy))
    dispatch({ type: 'move', id: item.id, x, y })
  }

  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (d && !d.moved) activate()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      activate()
    }
  }

  const selected = linkSource === item.id || activeChat === item.id
  const character = item.type === 'character' ? characterById(item.id) : undefined
  const clue = item.type === 'clue' ? clueById(item.id) : undefined
  const label = character ? `${character.name}, ${character.role}` : clue ? `${clue.title}, ${clue.kind}` : item.id

  return (
    <button
      type="button"
      aria-label={linkMode ? `Link ${label}` : character ? `Interrogate ${label}` : `Inspect ${label}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onKeyDown={onKeyDown}
      className={cn(
        'absolute cursor-grab touch-none select-none text-left transition-shadow active:cursor-grabbing',
        'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary',
      )}
      style={{ left: item.x, top: item.y, width, transform: `rotate(${tilt(item.id)}deg)` }}
    >
      <span
        className="absolute -top-1.5 left-1/2 z-10 size-3 -translate-x-1/2 rounded-full bg-accent ring-2 ring-background"
        aria-hidden="true"
      />
      {character ? (
        <span
          className={cn(
            'block rounded-sm border bg-card p-2 shadow-lg shadow-background/80',
            selected ? 'glow-primary border-primary' : 'border-primary/40',
          )}
        >
          <span className="relative block aspect-[4/5] overflow-hidden rounded-sm">
            <Image src={character.image} alt="" fill sizes="170px" className="object-cover" draggable={false} />
          </span>
          <span className="mt-2 block text-center font-display text-sm font-bold uppercase leading-tight">
            {character.name}
          </span>
          <span className="block text-center font-display text-[10px] uppercase tracking-widest text-primary">
            {character.role}
          </span>
        </span>
      ) : clue?.image ? (
        <span
          className={cn(
            'block bg-paper p-2 pb-3 text-paper-foreground shadow-lg shadow-background/80',
            selected && 'glow-primary',
          )}
        >
          <span className="relative block aspect-square overflow-hidden">
            <Image src={clue.image} alt="" fill sizes="150px" className="object-cover" draggable={false} />
          </span>
          <span className="mt-2 block font-display text-[11px] font-bold uppercase leading-tight">{clue.title}</span>
          <span className="mt-0.5 line-clamp-2 block text-[10px] leading-snug opacity-80">{clue.caption}</span>
        </span>
      ) : clue ? (
        <span
          className={cn(
            'block bg-paper p-3 text-paper-foreground shadow-lg shadow-background/80',
            selected && 'glow-primary',
          )}
        >
          <span className="block border-b border-paper-foreground/30 pb-1 font-display text-[11px] font-bold uppercase">
            {clue.title}
          </span>
          <span className="mt-2 line-clamp-6 block font-mono text-[10px] leading-snug opacity-80">
            {clue.body.join(' ')}
          </span>
          <span className="mt-2 block font-display text-[9px] uppercase tracking-widest opacity-60">{clue.kind}</span>
        </span>
      ) : null}
    </button>
  )
}
