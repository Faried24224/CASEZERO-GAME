import type { CaseKey, GenericAlibi, GenericCaseBundle } from './types'

export const DAILY_HINT_STORAGE_KEY = 'casezero:daily-hint:v1'

export type DailyHintRecord = {
  date: string
  used: boolean
  hintText: string | null
  caseKey: CaseKey | null
}

/** Local calendar date key (YYYY-MM-DD) so daily hint resets cleanly each day. */
export function getTodayKey(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function loadDailyHintState(): DailyHintRecord {
  const today = getTodayKey()
  if (typeof window === 'undefined') {
    return { date: today, used: false, hintText: null, caseKey: null }
  }
  try {
    const raw = window.localStorage.getItem(DAILY_HINT_STORAGE_KEY)
    if (!raw) return { date: today, used: false, hintText: null, caseKey: null }
    const parsed = JSON.parse(raw) as Partial<DailyHintRecord>
    if (parsed.date !== today) {
      // New calendar day — reset automatically
      return { date: today, used: false, hintText: null, caseKey: null }
    }
    return {
      date: today,
      used: Boolean(parsed.used),
      hintText: typeof parsed.hintText === 'string' ? parsed.hintText : null,
      caseKey:
        parsed.caseKey === 'cz-0001' ||
        parsed.caseKey === 'cz-0002' ||
        parsed.caseKey === 'cz-0003' ||
        parsed.caseKey === 'cz-0004' ||
        parsed.caseKey === 'cz-0005' ||
        parsed.caseKey === 'cz-0006'
          ? parsed.caseKey
          : null,
    }
  } catch {
    return { date: today, used: false, hintText: null, caseKey: null }
  }
}

export function saveDailyHintState(record: DailyHintRecord) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DAILY_HINT_STORAGE_KEY, JSON.stringify(record))
  } catch {
    // ignore storage errors
  }
}

/**
 * Generates a fair, spoiler-free investigative hint from Inspector Hale Rourke
 * based strictly on what the player has not yet uncovered in the active case.
 * Never reveals the culprit outright and costs $0 in API calls.
 */
export function computeInspectorHint(params: {
  bundle: GenericCaseBundle
  explored: string[]
  discovered: string[]
  inspectedClues: string[]
  discoveredCharacters: string[]
  interviewedCharacters: string[]
  alibis: GenericAlibi[]
}): string {
  const {
    bundle,
    explored,
    discovered,
    inspectedClues,
    discoveredCharacters,
    interviewedCharacters,
    alibis,
  } = params

  // 1. Check for unexplored locations first (prefer unlocked ones)
  const unexploredUnlockedLoc = bundle.locations.find((l) => {
    if (explored.includes(l.id)) return false
    const req = bundle.locationRequirements?.[l.id]
    return !req || req.requiredClues.every((cid) => discovered.includes(cid))
  })
  if (unexploredUnlockedLoc) {
    if (bundle.id === 'cz-0006') {
      return `Rourke taps the Echelon Tower floorplan: "Keep checking the clocks, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()} Remember: looking guilty and causing a death aren't the same thing."`
    }
    if (bundle.id === 'cz-0005') {
      return `Rourke taps the Hollow Circle dossier map: "Keep digging, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()} Remember: don't confuse association with criminal orders."`
    }
    if (bundle.id === 'cz-0004') {
      return `Rourke slides the residence sketch toward you: "Don't settle for an easy confession, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()} Check the clocks before believing anyone's guilt."`
    }
    if (bundle.id === 'cz-0003') {
      return `Rourke taps the transit schematic: "Stop circling Halcyon Central, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()} Compare telemetry before pressing the suspects again."`
    }
    return bundle.id === 'cz-0002'
      ? `Rourke lowers his signal scanner: "You're still missing ground truth, Detective. Get eyes on ${unexploredUnlockedLoc.name} — ${unexploredUnlockedLoc.description.toLowerCase()} Don't trust any tape until you've cleared every room."`
      : `Rourke taps the map on his desk: "Don't stare at the same corkboard all night, rookie. You haven't swept ${unexploredUnlockedLoc.name} yet. Send a team there and pull every record you can."`
  }

  // 2. Check for discovered clues the player hasn't opened/inspected closely (especially audio forensics)
  const uninspectedAudio = bundle.clues.find(
    (c) => discovered.includes(c.id) && c.audioForensics && !inspectedClues.includes(c.id),
  )
  if (uninspectedAudio) {
    return bundle.id === 'cz-0002'
      ? `Rourke leans over the audio deck: "You logged ${uninspectedAudio.title}, Detective, but you haven't actually run it through the Audio Forensics Lab. Play it closely — try reversing the track or aligning the scrambled packets."`
      : `Rourke nods toward the evidence tray: "You pulled ${uninspectedAudio.title}, rookie, but never played it back. Listen closely to the timestamps and what's behind the voices."`
  }

  const uninspected = bundle.clues.find((c) => discovered.includes(c.id) && !inspectedClues.includes(c.id))
  if (uninspected) {
    return `Rourke slides a file forward: "Read the fine print on ${uninspected.title} (${uninspected.kind}). Details buried on the back of a log beat ten guesses in an interrogation room."`
  }

  // 3. Check for discovered characters not yet interviewed
  const uninterviewed = bundle.characters.find(
    (c) => c.id !== 'rourke' && discoveredCharacters.includes(c.id) && !interviewedCharacters.includes(c.id),
  )
  if (uninterviewed) {
    return `Rourke rubs the back of his neck: "You unlocked ${uninterviewed.name}'s file (${uninterviewed.role}), yet nobody's sat across from them. Ask what they saw and press them with your recovered logs."`
  }

  // 4. Check for unverified key alibis
  const unverifiedKey = bundle.keyAlibiChecks.find((check) => {
    const alibi = alibis.find((a) => a.characterId === check.characterId)
    return !alibi || alibi.status === 'unverified'
  })
  if (unverifiedKey) {
    const ch = bundle.characters.find((c) => c.id === unverifiedKey.characterId)
    return `Rourke circles a line on the Alibis chart: "One claim is still hanging loose — ${ch?.name ?? unverifiedKey.label}. Cross-check their time window against your verified evidence pins before trusting a word."`
  }

  // 5. All major leads explored — give a sharp closing deduction nudge without naming the culprit
  if (bundle.id === 'cz-0006') {
    return `Rourke sets down the Room 909 folder: "Every floor is cleared, Detective. Compare the 19:30–20:15 forensic clock against Victor's 21:08 return, then separate unrelated cover-ups from what actually happened inside Suite 909."`
  }
  if (bundle.id === 'cz-0005') {
    return `Rourke leans over the network chart: "Every room is cleared, Detective. Separate three facts before filing: which layer actually authorized Richard's silencing, whether the former member vanished alive or worse, and who genuinely believed the charitable front."`
  }
  if (bundle.id === 'cz-0004') {
    return `Rourke taps the forensic clock: "You have the full residence record on your board, Detective. Ask three questions: can Amara's 20:40 confession match the 21:41 flatline, whose badge re-entered after 21:20, and what did Richard plan to expose?"`
  }
  if (bundle.id === 'cz-0003') {
    return `Rourke sets his transit pass down: "You have the full Line 9 record on your board, Detective. Trace three questions: who could order an authority-wide camera blackout, whose deleted archive matches a silver briefcase, and which maintenance technician had hatch access during that two-minute window."`
  }
  if (bundle.id === 'cz-0002') {
    return `Rourke sets his coffee down: "Every piece is on your board, Detective. Ask yourself two questions: why did nobody hear the 02:17 clip live, and which station key signed both the offline cache and the Relay 4 vocoder patch?"`
  }
  return `Rourke leans back and sighs: "You've got the whole board lit up, rookie. Put three threads together: who could reach a sealed penthouse remotely, whose legacy key was never revoked, and who lost billions on the patent."`
}

export function getInspectorBriefingIntro(caseKey: CaseKey): {
  headline: string
  briefingLines: string[]
  suspectLeadNote: string
} {
  if (caseKey === 'cz-0006') {
    return {
      headline: 'Precinct 9 Intake Briefing — Room 909',
      briefingLines: [
        'Evening, Detective. Technology investor Adrian Cross was found dead inside Suite 909 at Echelon Tower Hotel — locked door, no forced entry, and no confirmed unauthorized access.',
        'Debt collector Victor Hale threatened Adrian earlier that day and returned later that evening, then kept quiet about his visit. That looks ugly on paper, so patrol flagged this as a suspected homicide.',
        'Don’t jump from panic to murder. Pin down the exact time of death, inspect the corridor recording gap, and separate unrelated secrets from what actually happened in Room 909.',
      ],
      suspectLeadNote: 'Primary Suspect, Hotel Staff, Witness & Family Logged',
    }
  }
  if (caseKey === 'cz-0005') {
    return {
      headline: 'Precinct 9 Taskforce Briefing — The Hollow Circle',
      briefingLines: [
        'Good to have you back, Detective. Solving Richard Adebayo’s murder cracked open something much bigger than one family.',
        'The encrypted archive seized from Gabriel’s records outlines a layered network called The Hollow Circle — recruiters, inner-circle fixers, coerced officials, slush accounts, and one unidentified authority referred to only as “The Trustee.”',
        'A former member called us hours ago warning leadership knows we started looking, then vanished before we could sit down with her. Don’t confuse association with guilt — prove who gave the order and separate every layer on hard evidence.',
      ],
      suspectLeadNote: 'Network Figures, Witnesses & Taskforce Analyst Logged',
    }
  }
  if (caseKey === 'cz-0004') {
    return {
      headline: 'Precinct 9 Intake Briefing — Adebayo Residence',
      briefingLines: [
        'Listen closely, Detective. Prominent businessman Richard Adebayo was just found dead inside his private study in Ridgecrest.',
        'His 23-year-old daughter, Amara, met patrol at the door and immediately confessed: “I killed my father.” Case closed? Not even close — she can’t explain why she did it, her memory has massive gaps, and the forensic clock doesn’t line up with her story.',
        'Treat that confession as a lead, not a verdict. Check the residence access logs, talk to Dr. Bakare at the lab, and find out what Richard was preparing to expose before tonight.',
      ],
      suspectLeadNote: 'Family Members, Solicitor & Forensic Specialist Logged',
    }
  }
  if (caseKey === 'cz-0003') {
    return {
      headline: 'Precinct 9 Intake Briefing — Helix Metro Line 9',
      briefingLines: [
        'Evening, Detective. Automated Line 9 just pulled into Halcyon Central with an impossible discrepancy inside Carriage 4.',
        'Three passengers saw a sixth man carrying a silver briefcase, and a corrupted CCTV frame shows his silhouette reflected in the glass. Yet Meridian Transit Authority swears only five passengers ever boarded — zero tickets, zero turnstile logs.',
        'Even weirder, someone dropped an encrypted message straight onto your Precinct terminal: "You are looking for someone who officially never existed. Stop searching for his name. Search for what he knew." Don’t buy the authority’s glitch excuse until every record and alibi lines up.',
      ],
      suspectLeadNote: 'Authority Personnel, Witnesses & Forensic Leads Logged',
    }
  }
  if (caseKey === 'cz-0002') {
    return {
      headline: 'Precinct 9 Intake Briefing — Night Signal FM',
      briefingLines: [
        'Listen up, Detective. Four days after we closed the Kade tower murder, late-night radio host Elias Voss vanished off the air.',
        'At 02:17 AM, thousands of listeners woke up with a 43-second warning from Elias cached on their phones — telling them not to trust the recording and not to play it backwards. Problem is, nobody remembers hearing it live.',
        'Three days later, Night Signal FM got a fresh plea for help in Elias’s voice. I brought in four persons of interest for questioning. None of them are clean until their clocks and carrier logs match.',
      ],
      suspectLeadNote: 'Suspects Detained / Brought In for Questioning',
    }
  }
  return {
    headline: 'Precinct 9 Intake Briefing — Aether Tower',
    briefingLines: [
      'Glad you’re on shift, Detective. Chief neural architect Dr. Silas Kade was found dead inside Penthouse 404 — top floor of Aether Tower, locked from the inside.',
      'No gun, no knife, no broken glass. His own Soul Splicer neural implant fried him right in his chair just before midnight, and his household android went blank right as it happened.',
      'I’ve had patrol bring in our primary suspects for questioning. Remember: everybody in this tower has a secret, so don’t chase the loud lie until you prove who had the window and the key.',
    ],
    suspectLeadNote: 'Suspects Detained / Brought In for Questioning',
  }
}
