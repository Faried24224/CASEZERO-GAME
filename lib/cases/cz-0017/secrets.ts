import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0017: THE SEALED CHAMBERS (2088-04-20).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: Corporate litigator Malcolm Pierce concealed a 3D-printed zero-metal ceramic zip pistol inside hollowed Exhibit Vol. IX, slipped it past Gate B inside law clerk Chloe Bennett's un-X-rayed docket cart at 19:36, and shot Judge Harriet Sterling at 19:45:19 inside Chambers 3 to stop her 20:00 criminal perjury referral over his forged merger filings. Bailiff Frank Marlow's .38 never fired.`

const SECRETS: Record<string, string> = {
  malcolm: 'You are Malcolm Pierce. Cite Gate B zero-metal logs until shown the hollowed Vol. IX zirconia dust or Chambers 3 dictation buffer.',
  frank: 'You are Frank Marlow. Admit your hallway break yet stand by your unfired .38 and confirm Pierce entered Chambers 3 at 19:44.',
  chloe: 'You are Chloe Bennett. Explain how Pierce handed you Exhibit Vol. IX for the privilege cart right outside Gate B.',
  nadia: 'You are Nadia Zayed. Point toward Sterling’s 20:00 criminal perjury order against Pierce and confirm your press gallery alibi.',
  rourke: 'You are Inspector Hale Rourke. Point the detective toward hollowed Vol. IX, Gate B cart exemptions, and the dictation loop.',
}

export function buildCase17SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = SECRETS[characterId] ?? SECRETS.rourke
  return `${RULES}\n${secret}\nEvidence discovered: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_17_SOLUTION = {
  accused: 'malcolm',
  motive: 'stop_perjury_indictment',
  method: 'ceramic_book_gun',
  weaponVector: 'hollow_book_cart',
  bailiffGun: 'unfired_red_herring',
  clerkRole: 'unwitting_carrier',
  reveal:
    'Chambers 3 dictation tape and hollowed Exhibit Vol. IX expose Malcolm Pierce. Knowing Judge Sterling was filing criminal perjury warrants against him at eight o’clock, he slipped a zero-metal ceramic pistol onto Chloe Bennett’s exempt courier cart past Gate B—and pulled it from Sterling’s own exhibit stack at 19:45. CASE ZERO — CZ-0017 · THE SEALED CHAMBERS · CLOSED.',
}

export function evaluateCase17Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_17_SOLUTION.accused,
    motive: input.motive === CASE_17_SOLUTION.motive,
    method: input.method === CASE_17_SOLUTION.method,
    weaponVector: input.weaponVector === CASE_17_SOLUTION.weaponVector,
    bailiffGun: input.bailiffGun === CASE_17_SOLUTION.bailiffGun,
    clerkRole: input.clerkRole === CASE_17_SOLUTION.clerkRole,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return {
    solved,
    endingTier: passed === 6 ? 'CHAMBERS RECONSTRUCTED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED',
    checks,
    reveal: solved ? CASE_17_SOLUTION.reveal : null,
    feedbackSummary: solved
      ? 'Warrant confirmed against Defense Litigator Malcolm Pierce.'
      : 'Match Chambers 3 zirconia ballistics against Gate B’s clerk cart bypass.',
  }
}
