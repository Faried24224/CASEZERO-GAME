import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0016: THE SUNKEN ARCHIVE (2088-04-12).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: Contractor Bramwell Yates skimmed $42M pouring substandard slag concrete into Harbor Sector 9 piers. When surveyor Nora Lindqvist drilled failing core samples inside subsea Chamber C, Yates entered PLC Cabin #2 at 23:06:30 using Claire Dubois's unattended dongle and remotely locked/flooded Chamber C via Valve 3C at 23:08:14—four minutes before trainee diver Sam Kowalski descended in Dive Bell #2. Omar Farid saved Nora's backup core canister via the pneumatic tube.`

const SECRETS: Record<string, string> = {
  bramwell: 'You are Bramwell Yates. Blame Sam Kowalski until confronted with Cabin #2 swipe logs or the pneumatic slag-concrete assay.',
  sam: 'You are Sam Kowalski. Insist Chamber C was already pressurized solid when your dive bell cleared depth at 23:12.',
  claire: 'You are Claire Dubois. Admit stepping onto deck at 23:05 and leaving your hardware token unlocked at Terminal #2.',
  omar: 'You are Omar Farid. Share Nora’s hydrophone warning and confirm spotting Yates leave PLC Cabin #2 at 23:11.',
  rourke: 'You are Inspector Hale Rourke. Guide the detective to check Dive Bell #2 timestamps against Surface PLC Cabin #2.',
}

export function buildCase16SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = SECRETS[characterId] ?? SECRETS.rourke
  return `${RULES}\n${secret}\nEvidence discovered: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_16_SOLUTION = {
  accused: 'bramwell',
  motive: 'seawall_fraud_coverup',
  method: 'hijacked_plc_flood',
  floodOrigin: 'surface_cabin2',
  diverRole: 'innocent_rescuer',
  hiddenEvidence: 'pneumatic_cores',
  reveal:
    'Barge Terminal #2 and Omar’s pneumatic sample canister seal Bramwell Yates’s guilt. Four minutes before trainee diver Sam Kowalski ever reached bottom, Yates slipped into PLC Cabin #2, used Claire’s live dongle to flood Chamber C via Valve 3C, and tried to bury $42M in crumbling slag-concrete evidence. CASE ZERO — CZ-0016 · THE SUNKEN ARCHIVE · CLOSED.',
}

export function evaluateCase16Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_16_SOLUTION.accused,
    motive: input.motive === CASE_16_SOLUTION.motive,
    method: input.method === CASE_16_SOLUTION.method,
    floodOrigin: input.floodOrigin === CASE_16_SOLUTION.floodOrigin,
    diverRole: input.diverRole === CASE_16_SOLUTION.diverRole,
    hiddenEvidence: input.hiddenEvidence === CASE_16_SOLUTION.hiddenEvidence,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return {
    solved,
    endingTier: passed === 6 ? 'SUBSEA FRAUD EXPOSED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED',
    checks,
    reveal: solved ? CASE_16_SOLUTION.reveal : null,
    feedbackSummary: solved
      ? 'Warrant confirmed against Contractor Bramwell Yates.'
      : 'Compare Dive Bell #2 timestamps against Surface PLC Cabin #2 access logs.',
  }
}
