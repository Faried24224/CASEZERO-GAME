'use client'

import { UserPlus, X } from 'lucide-react'
import { useGame } from './game-provider'

export function DiscoveryToast() {
  const { discoveryNotice, dispatch } = useGame()
  if (!discoveryNotice) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-40 flex max-w-sm items-start gap-2.5 rounded-sm border border-primary/70 bg-card px-3.5 py-2.5 shadow-2xl shadow-background"
    >
      <UserPlus className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-xs leading-snug text-foreground">{discoveryNotice}</p>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'clearNotice' })
            dispatch({ type: 'openDossier' })
          }}
          className="mt-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary hover:underline"
        >
          Open Dossier Database
        </button>
      </div>
      <button
        type="button"
        onClick={() => dispatch({ type: 'clearNotice' })}
        aria-label="Dismiss notification"
        className="text-muted-foreground hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}
