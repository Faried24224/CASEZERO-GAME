'use client'

import Image from 'next/image'
import { CASE_FILE } from '@/lib/case-data'
import { useGame } from './game-provider'
import { Modal } from './modal'

export function IntroOverlay() {
  const { accepted, dispatch } = useGame()
  if (accepted) return null

  return (
    <Modal title="Incoming Case File" wide>
      <div className="flex flex-col gap-5 md:flex-row">
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-sm md:aspect-auto md:w-64">
          <Image src="/case/crime-scene.png" alt="The crime scene in Penthouse 404" fill sizes="256px" className="object-cover" priority />
        </div>
        <div className="flex flex-col gap-3">
          <p className="font-display text-[11px] uppercase tracking-[0.25em] text-primary">
            {CASE_FILE.number} · Priority: Black
          </p>
          <h3 className="font-display text-2xl font-bold uppercase leading-tight text-balance">{CASE_FILE.title}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{CASE_FILE.briefing}</p>
          <ul className="flex flex-col gap-1 text-sm leading-relaxed">
            <li>Explore locations to recover evidence.</li>
            <li>Interrogate suspects. Some of them will lie to you.</li>
            <li>Connect the strings, then issue a warrant: who, why, and how.</li>
          </ul>
          <button
            type="button"
            onClick={() => dispatch({ type: 'accept' })}
            className="mt-2 self-start rounded-sm bg-primary px-6 py-3 font-display text-sm font-bold uppercase tracking-[0.25em] text-primary-foreground hover:opacity-90"
          >
            Accept Case
          </button>
        </div>
      </div>
    </Modal>
  )
}
