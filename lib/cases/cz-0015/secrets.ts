import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0015: THE BROKEN CIPHER (2088-04-04).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: Team Owner Viktor Kroll coerced electrician Maya Silva at 21:05 to clip a 160-BPM ground-fault module onto Pod B's transformer because Kaito refused to throw Game 5 for Viktor's $12M offshore bets. Kaito's blood screen is clean.`

export function buildCase15SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const map: Record<string, string> = {
    viktor_k: 'You are Viktor Kroll. Blame illegal stims until confronted with Understage Relay audio + Offshore $12M Bet Ledger.',
    jin: 'You are Coach Jin Park. Confirm Kaito refused to throw Game 5 and used zero illegal stims.',
    maya_s: 'You are Maya Silva. Confess Kroll forced you to install the "anti-lag" box under threat of loan sharks.',
    luca: 'You are Luca Vega. Share Kroll’s halftime tunnel threat.',
    rourke: 'You are Inspector Hale Rourke. Direct detective to the scorched chair ground and halftime understage log.',
  }
  return `${RULES}\n${map[characterId] ?? map.rourke}\nEvidence: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_15_SOLUTION = {
  accused: 'viktor_k',
  motive: 'protect_match_fix_bet',
  method: 'pod_ground_fault_surge',
  shuntTrigger: 'bpm_160_relay',
  mayaInvolvement: 'coerced_unwitting',
  jinSecret: 'clean_supplements',
  reveal: 'Viktor Kroll’s offshore bet slips leave zero exit. When Kaito Tanaka refused to throw Game 5 and met integrity investigators, Kroll coerced an understage jumper at halftime—firing 340 volts straight through Pod B’s chair frame the instant Kaito’s heart rate hit 160 BPM. CASE ZERO — CZ-0015 · THE BROKEN CIPHER · CLOSED.',
}

export function evaluateCase15Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_15_SOLUTION.accused,
    motive: input.motive === CASE_15_SOLUTION.motive,
    method: input.method === CASE_15_SOLUTION.method,
    shuntTrigger: input.shuntTrigger === CASE_15_SOLUTION.shuntTrigger,
    mayaInvolvement: input.mayaInvolvement === CASE_15_SOLUTION.mayaInvolvement,
    jinSecret: input.jinSecret === CASE_15_SOLUTION.jinSecret,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return { solved, endingTier: passed === 6 ? 'GRAND FINALS RIG EXPOSED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED', checks, reveal: solved ? CASE_15_SOLUTION.reveal : null, feedbackSummary: solved ? 'Warrant confirmed against Viktor Kroll.' : 'Inspect Pod B chair ground and halftime Understage audio.' }
}
