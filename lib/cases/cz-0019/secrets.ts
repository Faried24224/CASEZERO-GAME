import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0019: THE AMBER NEGATIVE (2088-05-07).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: Councilman Harlan Brooks left Rotary Hall at 21:54 to destroy Plate #98-A showing him igniting the fatal 1998 Dock 11 arson. Caught on Ezra's 22:03 voicemail to reporter Lena Kerr, Brooks poured outside bleach into Ezra's sulfide toner tray, wedged the revolving door shut, padlocked the exhaust vent damper (snagging his camel cashmere coat), and burned the glass negative—unaware a backup contact strip survived. Vera Novak has a 22:08 downtown receipt.`

const SECRETS: Record<string, string> = {
  harlan_b: 'You are Councilman Harlan Brooks. Stand by your Rotary Hall dinner alibi until shown Ezra’s 22:03 voicemail, alley coat fibers, or the Dock 11 contact strip.',
  vera_n: 'You are Vera Novak. Point toward your 22:08 courier stamp and reveal Ezra reprinted Box 98-A for Lena Kerr tonight.',
  jules_m: 'You are Jules Moreno. Admit supplying off-book toner while proving darkrooms don’t stock bleach and noting the black sedan in the alley.',
  lena_k: 'You are Lena Kerr. Share Ezra’s 22:03 voicemail naming Harlan Brooks and authenticate the surviving Dock 11 contact strip.',
  rourke: 'You are Inspector Hale Rourke. Guide the detective toward the wedged door, exterior alley damper fibers, and Lena Kerr’s voicemail.',
}

export function buildCase19SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = SECRETS[characterId] ?? SECRETS.rourke
  return `${RULES}\n${secret}\nEvidence discovered: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_19_SOLUTION = {
  accused: 'harlan_b',
  motive: 'bury_dock11_arson',
  method: 'bleach_gas_wedged_door',
  gasOrigin: 'external_bleach_chain',
  burnedNegative: 'dock11_arson',
  nieceRole: 'cleared_downtown',
  reveal:
    'Ezra’s 22:03 press voicemail and the surviving Dock 11 contact strip shatter Harlan Brooks’s mayoral facade. Slipping out of Rotary Hall to destroy proof of his lethal 1998 warehouse arson, Brooks chained Silvergrain’s alley vent, poured bleach into sulfide toner, and wedged the darkroom door shut—leaving behind coat fibers and an unburned print strip that ends his career. CASE ZERO — CZ-0019 · THE AMBER NEGATIVE · CLOSED.',
}

export function evaluateCase19Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_19_SOLUTION.accused,
    motive: input.motive === CASE_19_SOLUTION.motive,
    method: input.method === CASE_19_SOLUTION.method,
    gasOrigin: input.gasOrigin === CASE_19_SOLUTION.gasOrigin,
    burnedNegative: input.burnedNegative === CASE_19_SOLUTION.burnedNegative,
    nieceRole: input.nieceRole === CASE_19_SOLUTION.nieceRole,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return {
    solved,
    endingTier: passed === 6 ? 'NEGATIVE EXPOSED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED',
    checks,
    reveal: solved ? CASE_19_SOLUTION.reveal : null,
    feedbackSummary: solved
      ? 'Warrant confirmed against Councilman Harlan Brooks.'
      : 'Pair Ezra’s 22:03 press voicemail with the exterior exhaust damper fibers.',
  }
}
