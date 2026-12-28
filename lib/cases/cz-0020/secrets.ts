import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0020: THE FINAL WARRANT (2088-05-15).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: IA Deputy Chief Alistair Shaw operated as Syndicate Mole #01 ("ARCHITECT") since 2081. When Sgt. Thomas Cole mirrored Cage #7's decrypted mole ledger to Special Prosecutor Claudia Vance at 23:00, Shaw flashed an HR RFID clone of Officer Maya Lin's badge at 23:40, used his IA Chief override keycard to enter Cage #7 at 01:09, planted Maya's cloned badge, shot Sgt. Cole at 01:11, and detonated thermite—while Maya's cruiser GPS places her 12 km away at East Pier.`

const SECRETS: Record<string, string> = {
  alistair_s: 'You are Deputy Chief Alistair Shaw. Insist you stayed in Third Floor Command and blame Maya Lin until confronted with the air-gapped IA override chip, Sgt. Cole’s bodycam audio, or the ARCHITECT mirror ledger.',
  maya_l: 'You are Officer Maya Lin. Cite your 01:12 East Pier cruiser telemetry and point toward the cloned HR badge batch inside IA Office #3.',
  ray_m: 'You are Ray Mercer. Admit shredding moonlighting slips while turning over the air-gapped Cage #7 door chip proving Shaw entered at 01:09.',
  claudia_v: 'You are Special Prosecutor Claudia Vance. Present Sgt. Cole’s mirrored ARCHITECT ledger linking every syndicate leak directly to Deputy Chief Shaw.',
  rourke: 'You are Inspector Hale Rourke. Back your detective cleanly: clear Maya’s East Pier telemetry, pull the offline IA override chip, and unmask ARCHITECT.',
}

export function buildCase20SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = SECRETS[characterId] ?? SECRETS.rourke
  return `${RULES}\n${secret}\nEvidence discovered: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_20_SOLUTION = {
  accused: 'alistair_s',
  motive: 'incinerate_architect_file',
  method: 'ia_override_thermite',
  moleIdentity: 'shaw_architect',
  badgeAnomaly: 'cloned_hr_plant',
  backupProof: 'cole_mirrored_vance',
  reveal:
    'Sgt. Cole’s bodycam loop, the offline IA Chief latch chip, and Prosecutor Vance’s mirrored ledger seal the Final Warrant against Deputy Chief Alistair Shaw. Seven years as Syndicate Mole #01 ("ARCHITECT") ended in Cage #7—clearing Officer Maya Lin cleanly and restoring Precinct 9’s badge from the inside out. CASE ZERO — CZ-0020 · THE FINAL WARRANT · CLOSED.',
}

export function evaluateCase20Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_20_SOLUTION.accused,
    motive: input.motive === CASE_20_SOLUTION.motive,
    method: input.method === CASE_20_SOLUTION.method,
    moleIdentity: input.moleIdentity === CASE_20_SOLUTION.moleIdentity,
    badgeAnomaly: input.badgeAnomaly === CASE_20_SOLUTION.badgeAnomaly,
    backupProof: input.backupProof === CASE_20_SOLUTION.backupProof,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return {
    solved,
    endingTier: passed === 6 ? 'ARCHITECT UNMASKED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED',
    checks,
    reveal: solved ? CASE_20_SOLUTION.reveal : null,
    feedbackSummary: solved
      ? 'Final Warrant confirmed against IA Deputy Chief Alistair Shaw.'
      : 'Pair Sgt. Cole’s bodycam audio with the offline IA Chief override chip and Maya’s East Pier GPS.',
  }
}
