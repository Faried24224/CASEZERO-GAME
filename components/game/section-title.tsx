import type { ReactNode } from 'react'

export function SectionTitle({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.2em] text-primary">
      {icon}
      {children}
    </h2>
  )
}
