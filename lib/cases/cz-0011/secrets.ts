import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0011: THE WHITEOUT CONVOY (2088-02-28).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: Dispatcher Maren Holt remotely muted Car #3's belly sensor at 00:14:05 over Span 7 for a twin-rotor cargo drone winch ($60M pallet) to pay off $8.5M syndicate debt, then triggered remote CO2 fire suppression at 00:14:32 to silence Caleb Ward. Zara was sealed in Car #1. Rory only hid untaxed watches.`

const SECRETS: Record<string, string> = {
  maren: 'You are Maren Holt. Deny Desk #1 overrides until shown Frostbridge Dispatch Relay Alpha Dump or Car #3 Intercom audio.',
  zara: 'You are Zara Kline. Confirm Car #1 bulkheads never cycled; help point toward underbody winch marks.',
  rory: 'You are Rory Mercer. Confess the untaxed watches if pressed on your locker and share the Span 7 heavy drone radar sighting.',
  soren: 'You are Soren Brant. Confirm the 40s gap was an encrypted admin mute, not winter ice.',
  rourke: 'You are Inspector Hale Rourke. Guide detective toward Car #3 belly hatch and Desk #1 overrides without naming Maren directly.',
}

export function buildCase11SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = SECRETS[characterId] ?? SECRETS.rourke
  return `${RULES}\n${secret}\nEvidence discovered: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_11_SOLUTION = {
  accused: 'maren',
  motive: 'syndicate_bond_bailout',
  method: 'underbody_drop_co2',
  cargoExit: 'belly_drone',
  killMechanism: 'remote_co2',
  rorySecret: 'petty_watches',
  reveal: 'Maren Holt’s encrypted terminal logs seal the case. Over Frostbridge Span 7, she muted Car #3’s underbody latches so a heavy cargo drone could winch the $60M pallet mid-flight—and fired remote CO2 fire suppression when Guard Caleb Ward caught the floor dropping. CASE ZERO — CZ-0011 · THE WHITEOUT CONVOY · CLOSED.',
}

export function evaluateCase11Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_11_SOLUTION.accused,
    motive: input.motive === CASE_11_SOLUTION.motive,
    method: input.method === CASE_11_SOLUTION.method,
    cargoExit: input.cargoExit === CASE_11_SOLUTION.cargoExit,
    killMechanism: input.killMechanism === CASE_11_SOLUTION.killMechanism,
    rorySecret: input.rorySecret === CASE_11_SOLUTION.rorySecret,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return {
    solved,
    endingTier: passed === 6 ? 'CONVOY DROP RECONSTRUCTED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED',
    checks,
    reveal: solved ? CASE_11_SOLUTION.reveal : null,
    feedbackSummary: solved ? 'Warrant confirmed against Dispatcher Maren Holt.' : 'Compare Car #3 belly hatch marks against Dispatch Desk #1 telemetry.',
  }
}
