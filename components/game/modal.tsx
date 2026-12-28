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
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-sm border border-primary/60 bg-card p-0 text-card-foreground open:flex backdrop:bg-background/80 backdrop:backdrop-blur-sm sm:w-[calc(100%-2rem)] [@media(max-height:540px)]:max-h-[95dvh] ${wide ? 'max-w-4xl' : 'max-w-lg'}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3 [@media(max-height:540px)]:px-3.5 [@media(max-height:540px)]:py-2">
        <h2 className="font-display text-sm font-bold uppercase tracking-widest sm:text-base [@media(max-height:540px)]:text-xs">{title}</h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 [@media(max-height:540px)]:p-3.5">{children}</div>
    </dialog>
  )
}
