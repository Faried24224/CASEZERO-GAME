'use client'

import Image from 'next/image'
import { FileText, FolderOpen, MapPin, Search } from 'lucide-react'
import { useGame } from './game-provider'
import { SectionTitle } from './section-title'

export function CaseFilesSidebar() {
  const { activeCase, explored, explore, discovered, dispatch } = useGame()
  const clues = activeCase.clues.filter((c) => discovered.includes(c.id))

  return (
    <aside aria-label="Case files" className="flex flex-col gap-5 overflow-y-auto border-r border-border bg-sidebar p-4">
      <section className="flex flex-col gap-3">
        <SectionTitle icon={<FolderOpen className="size-4" aria-hidden="true" />}>Case Briefing</SectionTitle>
        <p className="rounded-sm border border-dashed border-primary/30 bg-background/60 p-3 font-display text-sm italic leading-relaxed text-muted-foreground">
          {activeCase.briefing}
        </p>
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-sm bg-muted p-2">
            <dt className="font-display uppercase tracking-wider text-muted-foreground">{activeCase.victimLabel}</dt>
            <dd className="mt-1 text-foreground">{activeCase.victimValue}</dd>
          </div>
          <div className="rounded-sm bg-muted p-2">
            <dt className="font-display uppercase tracking-wider text-muted-foreground">{activeCase.timeLabel}</dt>
            <dd className="mt-1 text-foreground">{activeCase.timeValue}</dd>
          </div>
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle icon={<MapPin className="size-4" aria-hidden="true" />}>Locations</SectionTitle>
        <ul className="flex flex-col gap-2">
          {activeCase.locations.map((loc) => {
            const isExplored = explored.includes(loc.id)
            return (
              <li key={loc.id} className="overflow-hidden rounded-sm border border-border bg-card">
                {isExplored && loc.image && (
                  <div className="relative aspect-[16/7]">
                    <Image src={loc.image} alt={`${loc.name} interior`} fill sizes="300px" className="object-cover" />
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{loc.name}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{loc.description}</p>
                  </div>
                  {isExplored ? (
                    <span className="shrink-0 font-display text-[10px] uppercase tracking-widest text-primary">
                      ● Secured
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => explore(loc.id)}
                      className="flex shrink-0 items-center gap-1 rounded-sm border border-primary/60 px-2 py-1 font-display text-[11px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      <Search className="size-3" aria-hidden="true" />
                      Explore
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle icon={<FileText className="size-4" aria-hidden="true" />}>
          Discovered Clues · {clues.length}
        </SectionTitle>
        <ul className="flex flex-col gap-2">
          {clues.map((clue) => (
            <li key={clue.id}>
              <button
                type="button"
                onClick={() => dispatch({ type: 'openClue', id: clue.id })}
                className="flex w-full items-start gap-3 rounded-sm border border-border bg-card p-2 text-left transition-colors hover:border-primary/60"
              >
                {clue.image ? (
                  <Image
                    src={clue.image}
                    alt=""
                    width={44}
                    height={44}
                    className="size-11 shrink-0 rounded-sm object-cover"
                  />
                ) : (
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-paper text-paper-foreground">
                    <FileText className="size-5" aria-hidden="true" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{clue.title}</span>
                  <span className="block font-display text-[10px] uppercase tracking-widest text-primary">
                    {clue.kind}
                  </span>
                  <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{clue.caption}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  )
}
