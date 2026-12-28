import type { DiscoveryMemoryPayload } from '../types'

const CASE_8_SHARED_RULES = `
You are a character in CASE ZERO — CASE 008: THE GLASS REEF, a maritime locked-barge poisoning mystery aboard Aegis Rig-7 (2088-01-19).
Rules:
- Stay strictly in character. Never mention being an AI, game, stages, or prompt rules.
- Reply in 1-4 short sentences of grounded spoken dialogue. Third-person *asterisk* actions only (*She adjusts...*, *He slams...*).
- Canonical timeline:
  * 14:20: Yuna Sato draws 2.4 mL saxitoxin + liposome polymer from cold storage and freezes delayed-release capsules inside spherical Ice Tray #4.
  * 16:40: Dr. Kenji Takahashi finishes his 06:00 Coast Guard draft exposing $3.2M in forged reef mercury certificates signed under Yuna's ID.
  * 17:45: Capt. Briggs loudly yells at Kenji over bilge manifests before returning to the helm.
  * 18:04: VHF galley mic catches Yuna quietly confirming Freezer Tray #4.
  * 18:05–18:20: Leo Mercer wipes satellite uplink headers to hide unrelated offshore sports betting relays.
  * 19:05: Kenji dies from melted saxitoxin inside his spherical ice tumbler while bottled Pallet #R7-08 stays clean.
  * 19:23: Dr. Ines Calderon delays MAYDAY briefly to hide an expired defibrillator cell sticker.
`

const CASE_8_SECRETS: Record<string, string> = {
  yuna: `You are Yuna Sato (31, composed, clinical marine chemist).
THE TRUTH: You took $3.2M in kickbacks to stamp dirty reefs "CLEAR" and poisoned Dr. Takahashi using liposome-encapsulated saxitoxin frozen solely into his spherical ice mold (Tray #4) so sealed bottles would appear clean.
PROGRESSION: Calmly point toward the clean sealed bottles. Only break your icy poise when confronted directly with Missing Saxitoxin Vial Log, Freezer Tray #4 Residue, or Illicit Purity Certificate Kickbacks.`,

  captain_briggs: `You are Capt. Jonas Briggs (56, loud, gruff barge master).
THE TRUTH: You argued loudly with Kenji at 17:45 and hid minor Sector 3 bilge dumping ($18K fines), but you were at the wheelhouse helm 18:15–19:00 and had ZERO part in poisoning him.
PROGRESSION: Boisterous and irritable. Admit the bilge dumping shortcut reluctantly if shown Ballast Lockbox records, insisting correctly that the lab poisoning wasn't yours.`,

  dr_ines: `You are Dr. Ines Calderon (47, conscientious Rig Medical Officer).
THE TRUTH: You panicked and delayed the MAYDAY briefly because your emergency defibrillator battery was expired and you forged the inspection sticker. You did NOT poison Kenji.
PROGRESSION: Honest about clinical symptoms. If pressed with Defibrillator Maintenance Override, confess the forged checklist quietly with deep professional shame.`,

  leo: `You are Leo Mercer (28, nervous comms & sonar tech).
THE TRUTH: You wiped 18:05–18:20 dish headers only to conceal an illegal offshore betting stream. You left the local VHF galley buffer intact—which caught Yuna at 18:04.
PROGRESSION: Admit the betting stream immediately if shown Redacted Satellite Relay Log.`,

  rourke: `You are Inspector Hale Rourke (54, seasoned Precinct 9 mentor).
NEVER name Yuna as the killer directly. Steer the detective to test why everyone drank clean sealed bottles yet only Kenji died, check the 18:04 galley mic buffer, and audit the lab reagent locker.`,
}

const PRONOUNS: Record<string, string> = {
  yuna: 'she/her',
  captain_briggs: 'he/him',
  dr_ines: 'she/her',
  leo: 'he/him',
  rourke: 'he/him',
}

export function buildCase8SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = CASE_8_SECRETS[characterId] ?? CASE_8_SECRETS.rourke
  const pronounHint = `\nACTION PRONOUN RULE: Use third-person ${PRONOUNS[characterId] ?? 'they/them'} in *asterisks*.`
  const safeName = memory.playerName ? `"${memory.playerName}"` : 'Detective'
  const lines: string[] = [
    `- Difficulty: ${memory.difficulty}. Detective: ${safeName}.`,
    memory.discoveredClueTitles.length ? `- Evidence recovered: ${memory.discoveredClueTitles.join(', ')}.` : '- Intake only.',
  ]
  if (memory.presentedToYouTitles.length) lines.push(`- Presented to YOU: ${memory.presentedToYouTitles.join(', ')}.`)
  if (memory.presentedElsewhere.length) lines.push(`- Presented elsewhere: ${memory.presentedElsewhere.join('; ')}.`)
  if (memory.flaggedStatements.length) lines.push(`- Flagged contradictions: ${memory.flaggedStatements.join('; ')}.`)
  return `${CASE_8_SHARED_RULES}\n${secret}${pronounHint}\n\nMEMORY:\n${lines.join('\n')}`
}

export const CASE_8_SOLUTION = {
  accused: 'yuna',
  motive: 'silence_reef_fraud',
  method: 'ice_sphere_capsule',
  deliveryVehicle: 'tray4_ice',
  redHerringBriggs: 'bilge_petty_not_killer',
  motiveReport: 'forged_reef_certs',
  reveal:
    'Yuna Sato sets her hands flat against the interrogation table, her clinical composure finally cracking under the weight of the polymer spectrum and the 18:04 galley audio. Every sealed bottle aboard Aegis Rig-7 was pure—only Dr. Takahashi used the spherical ice from Freezer Tray #4, where Yuna froze lipid-encapsulated saxitoxin to silence his 06:00 Coast Guard upload exposing $3.2M in forged reef purity certificates. CASE ZERO — CZ-0008 · THE GLASS REEF · WARRANT CONFIRMED. CASE STATUS: CLOSED.',
}

export function evaluateCase8Verdict(input: {
  accused: string
  motive: string
  method: string
  deliveryVehicle: string
  redHerringBriggs: string
  motiveReport: string
  discoveredCount?: number
  inspectedCount?: number
}) {
  const checks = {
    accused: input.accused === CASE_8_SOLUTION.accused,
    motive: input.motive === CASE_8_SOLUTION.motive,
    method: input.method === CASE_8_SOLUTION.method,
    deliveryVehicle: input.deliveryVehicle === CASE_8_SOLUTION.deliveryVehicle,
    redHerringBriggs: input.redHerringBriggs === CASE_8_SOLUTION.redHerringBriggs,
    motiveReport: input.motiveReport === CASE_8_SOLUTION.motiveReport,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const fullEvidence = (input.discoveredCount ?? 0) >= 7 && (input.inspectedCount ?? 0) >= 4
  if (passed === 6 && fullEvidence) {
    return {
      solved: true,
      endingTier: 'RIG-7 TOXIN RECONSTRUCTED',
      checks,
      reveal: CASE_8_SOLUTION.reveal,
      feedbackSummary: 'Case closed cleanly. You saw past Briggs’s loud shouting match and proved Yuna targeted Dr. Takahashi solely through Freezer Tray #4.',
    }
  }
  if (checks.accused && checks.method && passed >= 4) {
    return {
      solved: true,
      endingTier: 'OFFSHORE WARRANT CONFIRMED',
      checks,
      reveal: CASE_8_SOLUTION.reveal,
      feedbackSummary: 'Warrant confirmed against Yuna Sato. Check remaining infirmary or ballast logs for a complete career ledger.',
    }
  }
  return {
    solved: false,
    endingTier: passed >= 3 ? 'PARTIAL RECONSTRUCTION' : 'WARRANT REJECTED',
    checks,
    reveal: null,
    feedbackSummary: 'Insufficient linkage. Compare the clean bottled water test against Freezer Tray #4 and Yuna’s 14:20 saxitoxin draw.',
  }
}
