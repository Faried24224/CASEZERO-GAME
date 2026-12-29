import type { CaseKey, GenericAlibi, GenericCaseBundle } from './types'

export type RookieTaskActionKind =
  | 'openClue'
  | 'explore'
  | 'openChat'
  | 'openAlibis'
  | 'openDossier'
  | 'autoLink'
  | 'openNotebook'
  | 'focusVerdict'

export type RookieTaskAction = {
  label: string
  kind: RookieTaskActionKind
  targetId?: string
}

export type RookieTask = {
  id: string
  step: number
  title: string
  instruction: string
  progressLabel?: string
  completed: boolean
  action?: RookieTaskAction
}

export type RookieGuideState = {
  tasks: RookieTask[]
  currentTask: RookieTask | null
  completedCount: number
  totalCount: number
  allComplete: boolean
}

export type RookieGuideInput = {
  bundle: GenericCaseBundle
  caseKey: CaseKey
  explored: string[]
  discovered: string[]
  inspectedClues: string[]
  interviewedCharacters: string[]
  presentedEvidenceCount: number
  discoveredCharacters: string[]
  alibis: GenericAlibi[]
  linkCount: number
  solved: boolean
}

/**
 * Builds a spoiler-free, step-by-step investigation checklist tailored to the
 * active case for Rookie difficulty. Guides players on what actions to take
 * next without revealing culprits, motives, or hidden plot twists.
 */
export function computeRookieGuide(input: RookieGuideInput): RookieGuideState {
  const {
    bundle,
    caseKey,
    explored,
    discovered,
    inspectedClues,
    interviewedCharacters,
    presentedEvidenceCount,
    discoveredCharacters,
    alibis,
    linkCount,
    solved,
  } = input

  // Step 1: Inspect at least 2 starting/discovered clues
  const targetInspections = Math.min(2, Math.max(1, discovered.length))
  const inspectedDiscovered = discovered.filter((id) => inspectedClues.includes(id))
  const nextUninspected = bundle.clues.find((c) => discovered.includes(c.id) && !inspectedClues.includes(c.id))
  const step1Done = inspectedDiscovered.length >= targetInspections

  const step1: RookieTask = {
    id: 'inspect-evidence',
    step: 1,
    title: 'Inspect your evidence',
    instruction:
      'Open at least two clue files on your board to read timestamps, notes, and source details before accusing anyone.',
    progressLabel: `${Math.min(inspectedDiscovered.length, targetInspections)}/${targetInspections}`,
    completed: step1Done,
    action: nextUninspected
      ? { label: 'Open Clue', kind: 'openClue', targetId: nextUninspected.id }
      : undefined,
  }

  // Step 2: Explore all case locations (handling locked locations cleanly)
  const totalLocations = bundle.locations.length
  const unexploredLocs = bundle.locations.filter((l) => !explored.includes(l.id))
  const nextUnlockedLoc = unexploredLocs.find((l) => {
    const req = bundle.locationRequirements?.[l.id]
    return !req || req.requiredClues.every((cid) => discovered.includes(cid))
  })
  const nextLockedLoc = unexploredLocs.find((l) => {
    const req = bundle.locationRequirements?.[l.id]
    return Boolean(req && !req.requiredClues.every((cid) => discovered.includes(cid)))
  })
  const step2Done = unexploredLocs.length === 0

  let step2Instruction = 'Sweep every listed location in the left sidebar to uncover all physical and digital clues.'
  let step2Action: RookieTaskAction | undefined
  if (nextUnlockedLoc) {
    step2Instruction = `Explore ${nextUnlockedLoc.name} to pull its hidden evidence onto your board.`
    step2Action = { label: `Explore`, kind: 'explore', targetId: nextUnlockedLoc.id }
  } else if (nextLockedLoc) {
    const req = bundle.locationRequirements?.[nextLockedLoc.id]
    const reqCodes = req?.requiredClues
      .map((cid) => bundle.clues.find((c) => c.id === cid)?.code || bundle.clues.find((c) => c.id === cid)?.title || cid)
      .join(', ')
    step2Instruction = reqCodes
      ? `${nextLockedLoc.name} is still locked. First discover ${reqCodes} to unlock access.`
      : `${nextLockedLoc.name} is still locked. Keep collecting clues to gain access.`
  }

  const step2: RookieTask = {
    id: 'explore-locations',
    step: 2,
    title: 'Explore all locations',
    instruction: step2Instruction,
    progressLabel: `${explored.length}/${totalLocations}`,
    completed: step2Done,
    action: step2Action,
  }

  // Step 3: Analyze audio forensics evidence (tailored count per case)
  const audioClues = bundle.clues.filter((c) => Boolean(c.audioForensics))
  const requiredAudio = caseKey === 'cz-0002' ? Math.min(2, audioClues.length) : Math.min(1, audioClues.length)
  const inspectedAudio = audioClues.filter((c) => inspectedClues.includes(c.id))
  const nextDiscoveredAudio = audioClues.find((c) => discovered.includes(c.id) && !inspectedClues.includes(c.id))
  const step3Done = requiredAudio === 0 || inspectedAudio.length >= requiredAudio

  let step3Instruction =
    'Open an audio recording clue and play it in the forensics panel to catch hidden sounds or timing gaps.'
  if (caseKey === 'cz-0002') {
    step3Instruction =
      'Run at least two recovered broadcasts through the Audio Forensics Lab. Try playback speed or reverse mode if something sounds off.'
  } else if (caseKey === 'cz-0003') {
    step3Instruction =
      'Inspect the network interruption audio report once discovered to hear what happened during the surveillance blackout.'
  } else if (caseKey === 'cz-0004') {
    step3Instruction =
      'Play back Amara’s intake confession tape and notice what she remembers clearly versus what she leaves blank.'
  } else if (caseKey === 'cz-0005') {
    step3Instruction =
      'Once you unlock Nina Morales’s residence, listen to her encrypted micro-cassette statement carefully.'
  } else if (caseKey === 'cz-0006') {
    step3Instruction =
      'Inspect the corridor CCTV audio diagnostic log to verify what happened during the recording interruption.'
  } else if (caseKey === 'cz-0007') {
    step3Instruction =
      'Run the Vault 4 Emergency Intercom Buffer in the Cryo Chiller Plant to hear what happened inside the locked vault.'
  } else if (caseKey === 'cz-0008') {
    step3Instruction =
      'Inspect the VHF Bridge & Galley Mic Buffer to separate Briggs’s yelling from the quiet 18:04 galley sound.'
  } else if (caseKey === 'cz-0009') {
    step3Instruction =
      'Play the Wireless DMX Cue #44 audio buffer to hear what fired 42 minutes after Samira exited.'
  } else if (caseKey === 'cz-0010') {
    step3Instruction =
      'Inspect the Belfry Chime & Pneumatic Pipe Audio carefully to isolate Gideon’s faint SOS taps.'
  } else if (caseKey === 'cz-0011') {
    step3Instruction =
      'Play Car #3’s Intercom & Dispatch Audio to hear Guard Caleb Ward right before manual CO2 fired.'
  } else if (caseKey === 'cz-0012') {
    step3Instruction =
      'Play VIP Coat Check’s Camera & Audio mic to catch who stepped out and snapped a new pod into Crane’s coat.'
  } else if (caseKey === 'cz-0013') {
    step3Instruction =
      'Play ICU Bed 4’s Monitor & Voice Buffer to hear Dr. Bell refuse the extraction before Backup Generator #2 tripped.'
  } else if (caseKey === 'cz-0014') {
    step3Instruction =
      'Inspect Overhead Crane #2’s Cab Audio to verify who operated Magnet #2 at 22:18 after Talia badged out.'
  } else if (caseKey === 'cz-0015') {
    step3Instruction =
      'Run Understage Power Rack’s Halftime Audio to catch Viktor coercing Maya to wire the 160-BPM ground shunt.'
  } else if (caseKey === 'cz-0016') {
    step3Instruction =
      'Listen to Chamber C’s Subsea Hydrophone Loop to catch Nora’s final core report before Valve 3C locked.'
  } else if (caseKey === 'cz-0017') {
    step3Instruction =
      'Play Chambers 3’s Bench Dictation Buffer to hear Judge Sterling confronting the killer before the shot.'
  } else if (caseKey === 'cz-0018') {
    step3Instruction =
      'Inspect Tail #N9X’s 9,000m Blackbox Audio to verify how spoofed cabin readings hid hypoxia.'
  } else if (caseKey === 'cz-0019') {
    step3Instruction =
      'Play Ezra’s 22:03 Reporter Voicemail to catch who entered Silvergrain through the back alley.'
  } else if (caseKey === 'cz-0020') {
    step3Instruction =
      'Listen to Sgt. Cole’s Sub-Basement Bodycam Buffer carefully—it catches the IA commander inside Cage #7.'
  }

  const step3: RookieTask = {
    id: 'audio-forensics',
    step: 3,
    title: 'Run audio forensics',
    instruction: nextDiscoveredAudio
      ? `Open "${nextDiscoveredAudio.title}" and review the audio log carefully.`
      : step3Instruction,
    progressLabel: requiredAudio > 0 ? `${Math.min(inspectedAudio.length, requiredAudio)}/${requiredAudio}` : undefined,
    completed: step3Done,
    action: nextDiscoveredAudio
      ? { label: 'Open Audio', kind: 'openClue', targetId: nextDiscoveredAudio.id }
      : undefined,
  }

  // Step 4: Question at least 2 discovered suspects (non-investigators)
  const discoveredSuspects = bundle.characters.filter(
    (c) => c.isSuspect && discoveredCharacters.includes(c.id),
  )
  const interviewedSuspects = discoveredSuspects.filter((c) => interviewedCharacters.includes(c.id))
  const requiredSuspects = Math.min(2, Math.max(1, discoveredSuspects.length))
  const nextUninterviewed = discoveredSuspects.find((c) => !interviewedCharacters.includes(c.id))
  const step4Done = interviewedSuspects.length >= requiredSuspects

  const step4: RookieTask = {
    id: 'question-suspects',
    step: 4,
    title: 'Question two suspects',
    instruction: nextUninterviewed
      ? `Open an interrogation with ${nextUninterviewed.name} and ask where they were and what they noticed.`
      : 'Ask suspects about their timelines and compare their answers against your evidence.',
    progressLabel: `${Math.min(interviewedSuspects.length, requiredSuspects)}/${requiredSuspects}`,
    completed: step4Done,
    action: nextUninterviewed
      ? { label: 'Question', kind: 'openChat', targetId: nextUninterviewed.id }
      : discoveredSuspects[0]
        ? { label: 'Open Chat', kind: 'openChat', targetId: discoveredSuspects[0].id }
        : undefined,
  }

  // Step 5: Present a clue inside an interrogation to test a story
  const step5Done = presentedEvidenceCount >= 1
  const firstChatTarget =
    discoveredSuspects.find((c) => interviewedCharacters.includes(c.id)) ?? discoveredSuspects[0]
  const step5: RookieTask = {
    id: 'present-evidence',
    step: 5,
    title: 'Confront with evidence',
    instruction:
      'Inside any suspect chat, tap the Present Evidence button to confront them with a clue and see how their story shifts.',
    progressLabel: `${Math.min(presentedEvidenceCount, 1)}/1`,
    completed: step5Done,
    action: firstChatTarget
      ? { label: 'Open Chat', kind: 'openChat', targetId: firstChatTarget.id }
      : undefined,
  }

  // Step 6: Review the Alibi Board and mark at least 1 alibi status
  const checkedAlibis = alibis.filter((a) => a.status !== 'unverified')
  const step6Done = checkedAlibis.length >= 1
  const step6: RookieTask = {
    id: 'check-alibis',
    step: 6,
    title: 'Check the Alibi Board',
    instruction:
      'Open Alibis, compare claimed times against your evidence, and mark at least one alibi as Confirmed, Disputed, or Contradicted.',
    progressLabel: `${Math.min(checkedAlibis.length, 1)}/1`,
    completed: step6Done,
    action: { label: 'Open Alibis', kind: 'openAlibis' },
  }

  // Step 7: Connect clues on the Murder Board with at least 2 strings
  const step7Done = linkCount >= 2
  const step7: RookieTask = {
    id: 'connect-board',
    step: 7,
    title: 'Connect clues on the board',
    instruction:
      'Use Draw String to link related cards, or tap Auto Link to map connections that stand out across your board.',
    progressLabel: `${Math.min(linkCount, 2)}/2`,
    completed: step7Done,
    action: { label: 'Auto Link', kind: 'autoLink' },
  }

  const customVerdictInstructions: Partial<Record<CaseKey, string>> = {
    'cz-0020': 'Once Maya’s East Pier telemetry, the 01:09 IA chip, and Sgt. Cole’s mirrored ARCHITECT ledger align, file the Final Warrant on the right.',
    'cz-0019': 'Once Ezra’s 22:03 voicemail, alley damper fibers, and the 1998 Dock 11 contact strip line up, submit the six darkroom determinations.',
    'cz-0018': 'Once Bay 2’s USB log, the signed 0m hex dump, and the Zurich $18M warning match, complete the six Orbit Drop conclusions.',
    'cz-0017': 'Once Exhibit Vol. IX’s zirconia dust, Gate B’s clerk cart log, and the dictation loop lock together, file the six Chambers 3 findings.',
    'cz-0016': 'Once Dive Bell #2 timestamps, Cabin #2 Valve 3C commands, and Omar’s core canister match, file the six Sector 9 conclusions.',
    'cz-0015': 'Once Pod B’s scorched ground cable, the 21:05 160-BPM understage audio, and the $12M bet ledger align, submit the six Coliseum findings.',
    'cz-0014': 'Once the upward boot tear, Crane Cab #2’s 22:18 audio, and the brittle armor alloy report line up, complete the six Foundry determinations.',
    'cz-0013': 'Once the 03:05 ICU voice buffer, Scrub Bay 2 potassium swap, and Helena’s cartel contract align, submit the six St. Jude determinations.',
    'cz-0012': 'Once the swapped peptide inhaler cartridge, VIP Coat Check audio, and Bench #CL-8’s patent suit lock together, file the six Bio-Dome findings.',
    'cz-0011': 'Once Car #3’s belly hatch, Span 7 cargo drone radar, and Desk #1’s CO2 purge lock together, file the six Convoy conclusions.',
    'cz-0010': 'Once the pneumatic SOS taps pinpoint where Gideon is trapped and who hijacked the chimes, file the six rescue conclusions on the right.',
    'cz-0009': 'Once pre-fire trauma, Cue #44 origin, and the $14M bond trail lock together, submit the six arson determinations on the right.',
    'cz-0008': 'Once Freezer Tray #4, the 14:20 vial draw, and the reef fraud draft align, file the six offshore conclusions on the right.',
    'cz-0007': 'Once Crate #19-B’s weight, the varnish cure clock, and the remote purge trace align, complete the six Vault 4 findings on the right.',
    'cz-0006': 'Once you compare the forensic time of death against every visit and hotel record, submit the six Room 909 determinations on the right. Rookie mode gives unlimited attempts.',
    'cz-0005': 'Once your network map and leadership records line up, complete the six exposure conclusions on the right. Rookie mode gives unlimited attempts.',
    'cz-0004': 'Once you test the confession against the forensic clock and access records, fill out the Final Verdict on the right. Rookie mode gives unlimited attempts.',
    'cz-0003': 'Once your board and alibis align, fill out the Final Verdict on the right. Rookie mode gives unlimited attempts.',
  }

  // Step 8: Issue Final Verdict when ready
  const step8: RookieTask = {
    id: 'issue-verdict',
    step: 8,
    title: 'File your Final Verdict',
    instruction:
      customVerdictInstructions[caseKey] ??
      'Once your evidence and alibis point clearly to what happened, submit the Final Verdict on the right. Rookie mode gives unlimited attempts.',
    completed: solved,
    action: { label: 'Go to Verdict', kind: 'focusVerdict' },
  }

  const tasks = [step1, step2, step3, step4, step5, step6, step7, step8]
  const completedCount = tasks.filter((t) => t.completed).length
  const currentTask = tasks.find((t) => !t.completed) ?? null

  return {
    tasks,
    currentTask,
    completedCount,
    totalCount: tasks.length,
    allComplete: completedCount === tasks.length,
  }
}
