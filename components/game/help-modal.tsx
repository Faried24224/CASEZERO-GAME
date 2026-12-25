'use client'

import { useState } from 'react'
import {
  Clock,
  Compass,
  FileSearch,
  Lightbulb,
  MessageSquare,
  Share2,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useGame } from './game-provider'
import { Modal } from './modal'

type HelpSectionId =
  | 'overview'
  | 'evidence'
  | 'suspects'
  | 'interrogations'
  | 'alibis'
  | 'board'
  | 'hints'

const HELP_SECTIONS: Array<{
  id: HelpSectionId
  label: string
  icon: React.ComponentType<{ className?: string }>
  heading: string
  intro: string
  items: Array<{ title: string; detail: string }>
  tip?: string
}> = [
  {
    id: 'overview',
    label: 'Overview',
    icon: Compass,
    heading: 'How Case Zero Works',
    intro:
      'Case Zero is a cyber-noir detective mystery anthology. You investigate crimes by gathering evidence, checking alibis, questioning suspects who react dynamically to what you know, and issuing a warrant built on proof.',
    items: [
      {
        title: '1. Register & Choose a Case',
        detail:
          'Enter your detective name, age, and difficulty level, then select any active case file from the Precinct 9 anthology. Suspects remember your name and react to your experience level.',
      },
      {
        title: '2. Lead Inspector Briefing',
        detail:
          'Before entering the board, Inspector Hale Rourke briefs you on what happened and introduces the suspects detained for questioning. You can listen to his briefing with browser voice playback.',
      },
      {
        title: '3. Difficulty Modes',
        detail:
          'Rookie gives extra pre-explored locations, unlimited warrant attempts, Auto-Link, dossier unlock hints, and timeline conflict markers. Detective offers balanced suspect resistance and 3 warrant attempts. Hardboiled hides dossier unlock hints and timeline warnings, disables Auto-Link, raises suspect resistance, and gives 2 warrant attempts.',
      },
      {
        title: '4. Close the Case & Advance',
        detail:
          'Submit your Final Warrant in the right sidebar. When all three findings hold up, you receive your Case Score, Rank, verified truth timeline, Career Record update, and a Next Case button to move straight into the next investigation.',
      },
    ],
    tip: 'Your progress for each case file is saved separately in your browser, so switching cases never erases your other investigations.',
  },
  {
    id: 'evidence',
    label: 'Evidence',
    icon: FileSearch,
    heading: 'Evidence & Audio Forensics Lab',
    intro:
      'Every major conclusion is backed by discoverable records, logs, photographs, physical items, and audio recordings found across case locations.',
    items: [
      {
        title: 'Explore Every Location',
        detail:
          'Use the Case Files sidebar on the left to click Explore on each locked location. Exploring uncovers its clues, pins them onto your board, and can unlock hidden witness dossiers.',
      },
      {
        title: 'Inspect Clues Closely',
        detail:
          'Click any clue on the board or sidebar to open its full dossier. Reading clues closely marks them as inspected — which improves your final detective score and unlocks references to linked characters.',
      },
      {
        title: 'Audio Forensics Lab',
        detail:
          'Audio clues open an interactive waveform lab. Use Play Backwards to uncover hidden phase-inverted sub-tracks, and click scrambled Signal Fragment packets to realign broken carrier transmissions.',
      },
      {
        title: 'No Infallible AI Proof',
        detail:
          'Automated voice authenticity readings are intentionally ambiguous. Never rely on a single voice detector percentage — cross-check audio findings against access logs, timestamps, and witness accounts.',
      },
    ],
  },
  {
    id: 'suspects',
    label: 'Suspects',
    icon: Users,
    heading: 'Suspects, Witnesses & Dossiers',
    intro:
      'Not everyone in your case file starts unlocked. Crucial witnesses, technicians, and informants appear as you pull records and press leads.',
    items: [
      {
        title: 'Unlocking Hidden Dossiers',
        detail:
          'Open the Database modal to track locked contacts. Exploring locations, inspecting referenced clues, or getting suspects to mention a name during interrogation automatically unlocks their dossier.',
      },
      {
        title: 'Investigation Statuses',
        detail:
          'Update each person’s status (Under Scrutiny, Active Lead, Cooperating, Cleared, or Handler) inside their dossier to keep your board organized as theories evolve.',
      },
      {
        title: 'Statements & Contradictions',
        detail:
          'Save important quotes straight from chat into a character’s dossier. When a quote clashes with hard evidence, flag it as a Contradiction — flagged statements appear in your Case Notebook and are remembered across interviews.',
      },
      {
        title: 'Pinning to the Board',
        detail:
          'Any unlocked character can be pinned to or focused on the central Murder Board so you can connect them directly to clues and other witnesses.',
      },
    ],
  },
  {
    id: 'interrogations',
    label: 'Interrogations',
    icon: MessageSquare,
    heading: 'Interrogations, Memory & Voices',
    intro:
      'Click any suspect or witness to open a live interrogation channel. Each character follows strict canonical knowledge, motives, and secrets.',
    items: [
      {
        title: 'Present Evidence Directly',
        detail:
          'Click the magnifying glass icon beside the input bar to open your Present Evidence tray. Confronting a suspect with a matching clue forces them to respond directly to that piece of proof.',
      },
      {
        title: 'Cross-Character Memory',
        detail:
          'Every character remembers what you have discovered, inspected, presented to them, or uncovered from other witnesses and alibis. Press them consistently — contradictions tighten their composure.',
      },
      {
        title: 'Voice Playback & Microphone',
        detail:
          'Use Play Voice on any reply (or enable Auto-play) to hear each character speak via browser Web Speech voices. Click the Microphone button to ask questions out loud with push-to-talk speech input.',
      },
      {
        title: 'Log Key Quotes',
        detail:
          'Click Log Statement beneath any revealing answer to archive that quote in the character’s dossier and your Case Notebook.',
      },
    ],
    tip: 'Suspects never invent fake case clues, and stage directions appear in third person inside asterisks while spoken dialogue stays natural.',
  },
  {
    id: 'alibis',
    label: 'Alibis',
    icon: Clock,
    heading: 'Alibis & Timeline Reconstruction',
    intro:
      'Unverified alibis are not automatically false. The Alibis board helps you test every claimed time window against independent logs and witness testimony.',
    items: [
      {
        title: 'Interactive Timeline Chart',
        detail:
          'Every discovered timestamp clue drops onto the Verified Logs track. Compare suspect claim bars directly against those evidence pins to spot impossible overlaps or gaps.',
      },
      {
        title: 'Cross-Check Evidence Chips',
        detail:
          'Click clue chips inside an alibi card to cycle them between Neutral, Supporting (✓), and Contradicting (✕).',
      },
      {
        title: 'Named Witness References',
        detail:
          'Click unlocked witness buttons on any alibi card to jump straight into their interrogation and verify whether they really saw the suspect where claimed.',
      },
      {
        title: 'Fabricated vs. Contradicted',
        detail:
          'A claim contradicted by a log may still be a mistake. To mark an alibi Fabricated, you must first check Deliberate Deception Established once you have proof the suspect lied on purpose.',
      },
    ],
  },
  {
    id: 'board',
    label: 'Murder Board',
    icon: Share2,
    heading: 'Murder Board & Connection Strings',
    intro:
      'The central corkboard is your visual workspace for connecting clues, suspects, and witnesses into one coherent theory.',
    items: [
      {
        title: 'Drag & Arrange Cards',
        detail:
          'Press and drag any pinned clue or portrait card to organize your board by location, suspect, or timeline.',
      },
      {
        title: 'Link Mode & Strings',
        detail:
          'Toggle Link Mode in the board toolbar, then click one card followed by a second card to stretch a magenta string between them. Click the same pair again to remove the link.',
      },
      {
        title: 'Auto-Link & Grid Tools',
        detail:
          'On Rookie and Detective difficulties, Auto-Link connects clearly related clues and suspects to help structure your board. Hardboiled disables Auto-Link so you build every connection manually.',
      },
      {
        title: 'Reset View',
        detail:
          'If cards get tangled or pushed off-edge, click Reset View in the header to snap every card back to its clean default layout without losing your clues or strings.',
      },
    ],
  },
  {
    id: 'hints',
    label: 'Hints & Resets',
    icon: Lightbulb,
    heading: 'Daily Free Hint, Notebook & Resets',
    intro:
      'Stuck on a lead? You can consult Lead Inspector Hale Rourke anytime or claim your free daily spoiler-free hint.',
    items: [
      {
        title: '1 Free Hint Every Day',
        detail:
          'Click Hint (1) in the top header — or Get Hint inside Inspector Rourke’s chat — to receive one tailored, spoiler-free lead based on what you haven’t explored, inspected, interviewed, or verified yet.',
      },
      {
        title: 'Automatic Daily Reset',
        detail:
          'Your free hint allowance resets automatically at midnight (new calendar day). After claiming it, you can still re-read or replay today’s hint anytime until the reset.',
      },
      {
        title: 'Case Notebook',
        detail:
          'Open Notebook in the header to review every confrontation, flagged contradiction, interview status, and uninspected evidence item in one place, with one-click jumps back to any dossier or chat.',
      },
      {
        title: 'Restarting & Switching Cases',
        detail:
          'Restart Case wipes only the currently active case file so you can replay fresh. Cases lets you switch freely between available investigations while keeping your Detective Career Record intact.',
      },
    ],
    tip: 'Your Neon ambient music button toggles a 4-track cyber-noir synthwave soundtrack that automatically shifts every 90 seconds—or click Skip right beside it to jump to the next movement anytime.',
  },
]

export function HelpModal() {
  const { helpOpen, dispatch } = useGame()
  const [activeId, setActiveId] = useState<HelpSectionId>('overview')

  if (!helpOpen) return null

  const section = HELP_SECTIONS.find((s) => s.id === activeId) ?? HELP_SECTIONS[0]
  const SectionIcon = section.icon

  return (
    <Modal
      title="Case Zero Field Manual & Player Guide"
      onClose={() => dispatch({ type: 'setHelpOpen', open: false })}
      wide
    >
      <div className="flex max-h-[80dvh] flex-col gap-4 overflow-hidden md:flex-row">
        {/* Section navigation tabs */}
        <nav
          aria-label="Help guide sections"
          className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-border pb-3 md:w-52 md:flex-col md:overflow-x-visible md:overflow-y-auto md:border-b-0 md:border-r md:pb-0 md:pr-3"
        >
          {HELP_SECTIONS.map((item) => {
            const Icon = item.icon
            const active = item.id === activeId
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border px-3 py-2 text-left text-xs font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-transparent text-muted-foreground hover:border-border hover:bg-muted/40 hover:text-foreground',
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Active guide content */}
        <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
          <div className="flex flex-col gap-1.5 border-b border-border pb-3">
            <p className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
              <SectionIcon className="size-4 text-primary" aria-hidden="true" />
              {section.heading}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">{section.intro}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {section.items.map((entry) => (
              <div
                key={entry.title}
                className="flex flex-col gap-1.5 rounded-sm border border-border bg-background/60 p-3.5"
              >
                <h3 className="font-display text-sm font-semibold text-foreground">{entry.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{entry.detail}</p>
              </div>
            ))}
          </div>

          {section.tip && (
            <div className="rounded-sm border border-primary/35 bg-primary/10 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
              <span className="font-semibold text-primary">Field Note: </span>
              {section.tip}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
