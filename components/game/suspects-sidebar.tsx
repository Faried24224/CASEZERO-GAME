'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Database, FolderSearch, MessageSquare, Pin, Scale, Shield, Users } from 'lucide-react'
import { ALIBI_STATUS_LABELS, CATEGORY_LABELS } from '@/lib/case-data'
import type { GenericCharacter } from '@/lib/cases/types'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { SectionTitle } from './section-title'
import { VerdictForm } from './verdict-form'

type SidebarTab = 'all' | 'suspects' | 'leads' | 'precinct'

export function SuspectsSidebar() {
  const { activeCase, discoveredCharacters, alibis, dispatch } = useGame()
  const [tab, setTab] = useState<SidebarTab>('all')

  const discovered = activeCase.characters.filter((c) => discoveredCharacters.includes(c.id))
  const suspects = discovered.filter((c) => c.isSuspect)
  const leads = discovered.filter((c) => !c.isSuspect && c.category !== 'investigator')
  const investigators = discovered.filter((c) => c.category === 'investigator')
  const unverifiedCount = alibis.filter((a) => a.status === 'unverified').length

  return (
    <aside aria-label="Suspects and verdict" className="flex flex-col gap-4 overflow-y-auto border-l border-primary/25 bg-sidebar p-4">
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle icon={<Users className="size-4" aria-hidden="true" />}>
            Characters · {discoveredCharacters.length}/{activeCase.characters.length}
          </SectionTitle>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => dispatch({ type: 'openDossier' })}
            className="cyber-cut-sm flex items-center justify-center gap-1.5 border border-primary/60 bg-card px-2 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
          >
            <Database className="size-3.5" aria-hidden="true" />
            Dossiers
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: 'setAlibiBoardOpen', open: true })}
            className="cyber-cut-sm-alt flex items-center justify-center gap-1.5 border border-accent/60 bg-card px-2 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent/15"
          >
            <Scale className="size-3.5" aria-hidden="true" />
            Alibis{unverifiedCount > 0 ? ` (${unverifiedCount})` : ''}
          </button>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-primary/20 pb-2.5">
          {(
            [
              ['all', 'All'],
              ['suspects', `Suspects (${suspects.length})`],
              ['leads', `Leads (${leads.length})`],
              ['precinct', 'Precinct 9'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={cn(
                'cyber-cut-sm border px-2.5 py-0.5 font-display text-[9px] font-semibold uppercase tracking-wider transition-colors',
                tab === id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card/50 text-muted-foreground hover:border-primary/40 hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {(tab === 'all' || tab === 'suspects') && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle icon={<Users className="size-3.5" aria-hidden="true" />}>Suspects</SectionTitle>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Every one of them is hiding something. Not all of them are lying about the same thing.
          </p>
          <ul className="flex flex-col gap-2">
            {suspects.map((c) => (
              <CharacterRow key={c.id} character={c} />
            ))}
          </ul>
        </section>
      )}

      {(tab === 'all' || tab === 'leads') && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle icon={<FolderSearch className="size-3.5" aria-hidden="true" />}>
            Witnesses &amp; Leads
          </SectionTitle>
          {leads.length === 0 ? (
            <p className="rounded-sm border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
              Explore locations, inspect evidence, or press suspects to unlock witnesses, informants, and associates.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {leads.map((c) => (
                <CharacterRow key={c.id} character={c} />
              ))}
            </ul>
          )}
        </section>
      )}

      {(tab === 'all' || tab === 'precinct') && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle icon={<Shield className="size-3.5" aria-hidden="true" />}>Precinct 9</SectionTitle>
          <ul className="flex flex-col gap-2">
            {investigators.map((c) => (
              <CharacterRow key={c.id} character={c} />
            ))}
          </ul>
        </section>
      )}

      <VerdictForm />
    </aside>
  )
}

function CharacterRow({ character }: { character: GenericCharacter }) {
  const { activeChat, board, alibis, dispatch } = useGame()
  const active = activeChat === character.id
  const pinned = board.some((b) => b.id === character.id)
  const alibi = alibis.find((a) => a.characterId === character.id)

  return (
    <li className={cn('rounded-sm border bg-card p-3', active ? 'glow-primary border-primary' : 'border-border')}>
      <div className="flex gap-3">
        <Image
          src={character.image}
          alt={`Portrait of ${character.name}`}
          width={48}
          height={48}
          className="size-12 shrink-0 rounded-sm object-cover object-top"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold uppercase">{character.name}</p>
          <p className="truncate font-display text-[10px] uppercase tracking-widest text-primary">
            {CATEGORY_LABELS[character.category]} · {character.role}
          </p>
          {alibi && (
            <p
              className={cn(
                'mt-0.5 font-display text-[9px] uppercase tracking-wider',
                alibi.status === 'confirmed'
                  ? 'text-primary'
                  : alibi.status === 'contradicted' || alibi.status === 'fabricated'
                    ? 'text-accent'
                    : 'text-muted-foreground',
              )}
            >
              Alibi: {ALIBI_STATUS_LABELS[alibi.status]}
            </p>
          )}
        </div>
      </div>
      {active && <p className="mt-2 text-xs italic leading-relaxed text-muted-foreground">{character.bio}</p>}
      <div className="mt-3 flex gap-1.5">
        <button
          type="button"
          onClick={() => dispatch({ type: 'openChat', id: active ? null : character.id })}
          className={cn(
            'flex flex-1 items-center justify-center gap-1.5 rounded-sm border px-2 py-1.5 font-display text-[11px] font-semibold uppercase tracking-wider transition-colors',
            active
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-primary/50 text-primary hover:bg-primary/10',
          )}
        >
          <MessageSquare className="size-3" aria-hidden="true" />
          {active
            ? 'End'
            : character.isSuspect
              ? 'Interrogate'
              : character.category === 'investigator'
                ? 'Consult'
                : 'Interview'}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'openDossier', id: character.id })}
          aria-label={`Open dossier for ${character.name}`}
          title="Open dossier"
          className="flex items-center justify-center rounded-sm border border-border px-2 text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <Database className="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={pinned}
          onClick={() => dispatch({ type: 'pin', id: character.id })}
          aria-label={pinned ? `${character.name} is on the board` : `Pin ${character.name} to board`}
          title={pinned ? 'Pinned to board' : 'Pin to board'}
          className="flex items-center justify-center rounded-sm border border-border px-2 text-muted-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40 disabled:hover:border-border disabled:hover:text-muted-foreground"
        >
          <Pin className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </li>
  )
}
