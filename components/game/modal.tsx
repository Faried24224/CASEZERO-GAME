'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string
  onClose?: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const pointerDownOnBackdrop = useRef(false)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose?.()
      }}
      onPointerDown={(e) => {
        pointerDownOnBackdrop.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        const startedOnBackdrop = pointerDownOnBackdrop.current
        pointerDownOnBackdrop.current = false
        if (e.target === e.currentTarget && startedOnBackdrop) onClose?.()
      }}
      className={`cyber-cut-panel m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] flex-col overflow-hidden bg-gradient-to-br from-primary/70 via-primary/30 to-accent/55 p-[1.5px] text-card-foreground shadow-[0_0_28px_oklch(0.8_0.13_205_/_18%)] open:flex backdrop:bg-background/80 backdrop:backdrop-blur-sm sm:w-[calc(100%-2rem)] [@media(max-height:540px)]:max-h-[95dvh] ${wide ? 'max-w-4xl' : 'max-w-lg'}`}
    >
      <div className="cyber-cut-panel flex min-h-0 flex-1 flex-col overflow-hidden bg-card">
        <div className="cyber-bar-edge flex shrink-0 items-center justify-between gap-3 px-5 py-3 [@media(max-height:540px)]:px-3.5 [@media(max-height:540px)]:py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="h-3.5 w-1 shrink-0 bg-gradient-to-b from-primary to-accent" />
            <h2 className="truncate font-display text-sm font-bold uppercase tracking-widest sm:text-base [@media(max-height:540px)]:text-xs">
              {title}
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="cyber-cut-sm border border-primary/40 bg-background/60 p-1.5 text-muted-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5 [@media(max-height:540px)]:p-3.5">{children}</div>
      </div>
    </dialog>
  )
}
