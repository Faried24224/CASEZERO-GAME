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

  // Step 8: Issue Final Verdict when ready
  const step8: RookieTask = {
    id: 'issue-verdict',
    step: 8,
    title: 'File your Final Verdict',
    instruction:
      caseKey === 'cz-0006'
        ? 'Once you compare the forensic time of death against every visit and hotel record, submit the six Room 909 determinations on the right. Rookie mode gives unlimited attempts.'
        : caseKey === 'cz-0005'
        ? 'Once your network map and leadership records line up, complete the six exposure conclusions on the right. Rookie mode gives unlimited attempts.'
        : caseKey === 'cz-0004'
          ? 'Once you test the confession against the forensic clock and access records, fill out the Final Verdict on the right. Rookie mode gives unlimited attempts.'
          : caseKey === 'cz-0003'
            ? 'Once your board and alibis align, fill out the Final Verdict on the right. Rookie mode gives unlimited attempts.'
            : 'Once your evidence and alibis point clearly to what happened, submit the Final Verdict on the right. Rookie mode gives unlimited attempts.',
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
