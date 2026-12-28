import type { ReactNode } from 'react'

export function SectionTitle({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.2em] text-primary">
      <span
        aria-hidden="true"
        className="cyber-cut-sm inline-flex shrink-0 items-center justify-center border border-primary/40 bg-primary/10 p-1 text-primary"
      >
        {icon ?? <span className="size-1.5 bg-primary" />}
      </span>
      <span className="shrink-0">{children}</span>
      <span
        aria-hidden="true"
        className="h-px min-w-4 flex-1 bg-gradient-to-r from-primary/50 via-accent/35 to-transparent"
      />
    </h2>
  )
}
