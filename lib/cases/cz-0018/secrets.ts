import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0018: THE ORBIT DROP (2088-04-29).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: VP Avionics Rohan Patel sold Apex turbine blueprints to rival Karl Hoffman for $18M. When Karl texted at 19:40 that Sasha Vermeer had traced the Zurich escrow, Rohan unlocked Tail #N9X on Sky-Port Bay 2 at 20:52 and flashed spoofed developer firmware [R.PATEL-DEV9] locking barometric altitude at 0m—killing Sasha by hypoxia at 9,000m while denying automatic oxygen masks. Elise Vanden stayed on Tower Console 1.`

const SECRETS: Record<string, string> = {
  rohan: 'You are Rohan Patel. Blame storm pitot icing until confronted with Bay 2 flash port logs, the signed hex dump, or the Zurich wire.',
  elise: 'You are Elise Vanden. Cite your continuous Tower Console 1 log and point toward the 20:52 Bay 2 diagnostic plug-in.',
  karl: 'You are Karl Hoffman. Admit buying leaked schematics if confronted with the Zurich escrow ping, while insisting Patel acted alone on murder.',
  zoe: 'You are Zoe Chen. Explain how flat 0m altitude telemetry rules out storm icing and identifies Patel’s developer key.',
  rourke: 'You are Inspector Hale Rourke. Guide the detective toward Bay 2 USB logs, the avionics hex dump, and the Zurich escrow warning.',
}

export function buildCase18SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = SECRETS[characterId] ?? SECRETS.rourke
  return `${RULES}\n${secret}\nEvidence discovered: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_18_SOLUTION = {
  accused: 'rohan',
  motive: 'hide_blueprint_treason',
  method: 'spoofed_altitude_patch',
  patchOrigin: 'dev_spoof_patch',
  rivalRole: 'espionage_buyer',
  flightOpsRole: 'cleared_tower',
  reveal:
    'Rohan Patel’s own signed hex dump brings down his alibi. Warned by rival Karl Hoffman that Sasha had traced their $18M Zurich blueprint escrow, Patel boarded Sky-Port Bay 2 at 20:52 and flashed spoofed 0m pitot firmware onto Tail #N9X—leaving Sasha’s cockpit blind to hypoxia at 9,000 meters. CASE ZERO — CZ-0018 · THE ORBIT DROP · CLOSED.',
}

export function evaluateCase18Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_18_SOLUTION.accused,
    motive: input.motive === CASE_18_SOLUTION.motive,
    method: input.method === CASE_18_SOLUTION.method,
    patchOrigin: input.patchOrigin === CASE_18_SOLUTION.patchOrigin,
    rivalRole: input.rivalRole === CASE_18_SOLUTION.rivalRole,
    flightOpsRole: input.flightOpsRole === CASE_18_SOLUTION.flightOpsRole,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return {
    solved,
    endingTier: passed === 6 ? 'FLIGHT BLACKBOX SOLVED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED',
    checks,
    reveal: solved ? CASE_18_SOLUTION.reveal : null,
    feedbackSummary: solved
      ? 'Warrant confirmed against Chief Avionics Engineer Rohan Patel.'
      : 'Compare Sky-Port Bay 2 flash port logs against Zoe Chen’s firmware hex dump.',
  }
}
