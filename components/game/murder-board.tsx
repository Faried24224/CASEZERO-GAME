'use client'

import { DIFFICULTY_CONFIG } from '@/lib/case-data'
import { cn } from '@/lib/utils'
import { BOARD_HEIGHT, BOARD_WIDTH, useGame } from './game-provider'
import { BoardCard, CARD_WIDTH } from './board-card'
import { RookieGuideBar } from './rookie-guide-bar'

export function MurderBoard() {
  const { board, links, linkMode, linkSource, showGrid, difficulty, dispatch } = useGame()
  const autoLinkEnabled = DIFFICULTY_CONFIG[difficulty].autoLinkEnabled

  const anchor = (id: string) => {
    const item = board.find((b) => b.id === id)
    if (!item) return null
    const width = item.type === 'character' ? CARD_WIDTH.character : CARD_WIDTH.clue
    return { x: item.x + width / 2, y: item.y + 10 }
  }

  return (
    <section aria-label="Murder board" className="flex min-h-0 flex-1 flex-col">
      <div className="cyber-bar-edge flex flex-wrap items-center gap-2 px-4 py-2">
        <div className="mr-2 flex items-center gap-2">
          <span aria-hidden="true" className="h-3.5 w-1 bg-gradient-to-b from-primary to-accent" />
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.2em]">Murder Board</h2>
        </div>
        <ToolbarButton active={linkMode} onClick={() => dispatch({ type: 'toggleLinkMode' })}>
          {linkMode ? 'Linking…' : 'Draw String'}
        </ToolbarButton>
        <ToolbarButton
          disabled={!autoLinkEnabled}
          title={autoLinkEnabled ? 'Auto-connect suggested evidence strings' : 'Disabled on Hardboiled difficulty'}
          onClick={() => dispatch({ type: 'autoLink' })}
        >
          Auto Link
        </ToolbarButton>
        <ToolbarButton active={!showGrid} onClick={() => dispatch({ type: 'toggleGrid' })}>
          {showGrid ? 'Hide Noise' : 'Show Noise'}
        </ToolbarButton>
        <button
          type="button"
          onClick={() => dispatch({ type: 'clearLinks' })}
          className="cyber-cut-sm-alt border border-accent/60 bg-accent/10 px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          Clear Strings
        </button>
        <p className="ml-auto text-xs text-muted-foreground" aria-live="polite">
          {linkMode
            ? linkSource
              ? 'Select a second card to tie the string.'
              : 'Select a card to start a string.'
            : 'Drag cards to rearrange. Click to inspect.'}
        </p>
      </div>

      <RookieGuideBar />

      <div className="relative min-h-[380px] flex-1 overflow-auto lg:min-h-[520px]">
        <div
          className={cn('relative', showGrid && 'board-grid')}
          style={{ width: BOARD_WIDTH, height: BOARD_HEIGHT }}
        >
          <svg
            className="pointer-events-none absolute inset-0"
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            aria-hidden="true"
          >
            {links.map((link, i) => {
              const a = anchor(link.from)
              const b = anchor(link.to)
              if (!a || !b) return null
              const sag = Math.min(80, Math.hypot(b.x - a.x, b.y - a.y) * 0.15)
              const mx = (a.x + b.x) / 2
              const my = (a.y + b.y) / 2 + sag
              return (
                <path
                  key={`${link.from}-${link.to}`}
                  d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                  fill="none"
                  stroke={i % 2 === 0 ? 'var(--primary)' : 'var(--accent)'}
                  strokeWidth={2}
                  strokeDasharray={i % 3 === 0 ? '6 5' : undefined}
                  opacity={0.85}
                />
              )
            })}
          </svg>
          {board.map((item) => (
            <BoardCard key={item.id} item={item} />
          ))}
        </div>
        {showGrid && <div className="scanlines pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />}
      </div>
    </section>
  )
}

function ToolbarButton({
  active,
  disabled,
  title,
  onClick,
  children,
}: {
  active?: boolean
  disabled?: boolean
  title?: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'cyber-cut-sm border px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-primary/50 bg-background/50 text-primary hover:bg-primary/15',
      )}
    >
      {children}
    </button>
  )
}
