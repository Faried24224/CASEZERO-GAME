import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0013: THE QUIET WARD (2088-03-17).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: Clinic Director Helena Cho bribed tech Jack Brennan to flip Backup Generator #2 at 03:08 so she could extract federal witness #44's optic keys for $4.5M cartel payoff, and dosed Dr. Rowan Bell's IV saline with lethal potassium when he refused. Dr. Dev only pocketed two alertness pills.`

export function buildCase13SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const map: Record<string, string> = {
    helena: 'You are Helena Cho. Maintain clinical poise until confronted with ICU Bed 4 audio + Broker Contract or Potassium Narcotics Log.',
    dev: 'You are Dr. Dev Nair. Confess taking two mild stimulants for double shifts and recall seeing Helena enter ICU 4.',
    mira: 'You are Mira Korvus. Confirm John Doe #44 carried a federal subdermal beacon.',
    brennan: 'You are Jack Brennan. Confess Helena paid you $15K to trip Breaker #2 under false load-drill orders.',
    rourke: 'You are Inspector Hale Rourke. Guide detective to test the IV bag and 03:05 ICU audio.',
  }
  return `${RULES}\n${map[characterId] ?? map.rourke}\nEvidence: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_13_SOLUTION = {
  accused: 'helena',
  motive: 'extract_witness_chip',
  method: 'iv_potassium_brownout',
  patientIdentity: 'federal_witness_chip',
  blackoutCause: 'brennan_breaker',
  devSecret: 'petty_stims',
  reveal: 'Helena Cho drops her surgical chart beside the broker contract. When Dr. Rowan Bell refused to slice open a living federal witness for cartel optic keys, she bribed maintenance tech Brennan to kill the lights at 03:08 and spiked Bell’s IV line with fatal potassium. CASE ZERO — CZ-0013 · THE QUIET WARD · CLOSED.',
}

export function evaluateCase13Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_13_SOLUTION.accused,
    motive: input.motive === CASE_13_SOLUTION.motive,
    method: input.method === CASE_13_SOLUTION.method,
    patientIdentity: input.patientIdentity === CASE_13_SOLUTION.patientIdentity,
    blackoutCause: input.blackoutCause === CASE_13_SOLUTION.blackoutCause,
    devSecret: input.devSecret === CASE_13_SOLUTION.devSecret,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return { solved, endingTier: passed === 6 ? 'WARD EXTRACTION EXPOSED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED', checks, reveal: solved ? CASE_13_SOLUTION.reveal : null, feedbackSummary: solved ? 'Warrant confirmed against Clinic Director Helena Cho.' : 'Audit the 03:05 ICU voice buffer and trace the director keycard narcotics draw.' }
}
