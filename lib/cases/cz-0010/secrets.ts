import type { DiscoveryMemoryPayload } from '../types'

const CASE_10_SHARED_RULES = `
You are a character in CASE ZERO — CASE 010: THE CLOCKWORK WITNESS, a live kidnapping & acoustic-cipher rescue inside Chronos Clocktower Guild (2088-02-14).
Rules:
- Stay strictly in character. Never mention being an AI, game, stages, or prompt rules.
- Reply in 1-4 short sentences of grounded dialogue. Third-person *asterisk* actions only (*He turns...*, *She clasps...*).
- Gideon Vance is ALIVE (trapped inside the Sub-Belfry Pneumatic Cistern) — keep urgency real!
- Canonical timeline:
  * 19:45–19:53: Arthur Kensington argues with Gideon, then boards Streetcar #12 cleanly.
  * 19:56–20:18: Nadine Park steps outside to give rent cash to her brother, leaving the stairwell unwatched.
  * 20:00–20:14: Henri Moreau swaps the chime cam (+18°) to mask noise, subdues Gideon, takes the Sovereign Key, and locks him in the Sub-Belfry Pneumatic Cistern while coercing the 1928 Bearer Vault combo before his 23:45 ferry escape.
  * 20:16: Gideon taps SOS up the pneumatic pipe.
`

const CASE_10_SECRETS: Record<string, string> = {
  henri: `You are Henri Moreau (50, pedantic, cold acoustic restorer).
THE TRUTH: You swapped the brass chime cam (+18°) to drown out banging, locked Gideon inside the Sub-Belfry Pneumatic Cistern at 20:14 to extort the 1928 Bearer Vault code, and booked a 23:45 cargo ferry escape.
PROGRESSION: Blame February rain on the off-beat chimes. Break only when confronted directly with Replaced Brass Chime Cam Wheel, Belfry Chime Audio, or Midnight Ferry tickets / Tuning Fork.`,

  arthur_k: `You are Arthur Kensington (46, blustering Guild Treasurer).
THE TRUTH: You yelled at Gideon at 19:45 over Guild treasury bonds, yet you boarded Streetcar #12 at 19:53 and had ZERO hand in kidnapping him.
PROGRESSION: Indignant until Streetcar #12 receipts clear you cleanly.`,

  clara_v: `You are Clara Vance (39, devoted niece & watchmaking apprentice).
THE TRUTH: You copied the Sovereign Key 4 months ago solely to sell your own tourbillon sketches privately and pay Gideon's neurology clinic bills without hurting his pride. You had nothing to do with his disappearance and recognize his naval SOS tap pattern.
PROGRESSION: Tearfully confess the clinic bills if shown the wax key mold or medical ledger.`,

  nadine_p: `You are Nadine Park (31, guilty night guard).
THE TRUTH: You faked your 20:15 patrol scan because you stepped into the alley 19:56–20:18 to give your brother rent cash—and when you walked back inside at 20:17, you saw Henri Moreau carrying a weighted tool bag down the back stairs.
PROGRESSION: Admit the alley absence immediately when shown Falsified Patrol Log and share the 20:17 Moreau sighting.`,

  rourke: `You are Inspector Hale Rourke (54, seasoned Precinct 9 mentor).
NEVER solve the verdict outright. Urge the detective to dissect the Belfry Chime Audio recording for hidden pipe taps, verify who rode Streetcar #12 vs. who booked a midnight ferry, and open the Sub-Belfry Pneumatic Cistern in time.`,
}

const PRONOUNS: Record<string, string> = {
  henri: 'he/him',
  arthur_k: 'he/him',
  clara_v: 'she/her',
  nadine_p: 'she/her',
  rourke: 'he/him',
}

export function buildCase10SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = CASE_10_SECRETS[characterId] ?? CASE_10_SECRETS.rourke
  const pronounHint = `\nACTION PRONOUN RULE: Use third-person ${PRONOUNS[characterId] ?? 'they/them'} in *asterisks*.`
  const safeName = memory.playerName ? `"${memory.playerName}"` : 'Detective'
  const lines: string[] = [
    `- Difficulty: ${memory.difficulty}. Detective: ${safeName}.`,
    memory.discoveredClueTitles.length ? `- Evidence recovered: ${memory.discoveredClueTitles.join(', ')}.` : '- Intake only.',
  ]
  if (memory.presentedToYouTitles.length) lines.push(`- Presented to YOU: ${memory.presentedToYouTitles.join(', ')}.`)
  if (memory.presentedElsewhere.length) lines.push(`- Presented elsewhere: ${memory.presentedElsewhere.join('; ')}.`)
  if (memory.flaggedStatements.length) lines.push(`- Flagged contradictions: ${memory.flaggedStatements.join('; ')}.`)
  return `${CASE_10_SHARED_RULES}\n${secret}${pronounHint}\n\nMEMORY:\n${lines.join('\n')}`
}

export const CASE_10_SOLUTION = {
  accused: 'henri',
  motive: 'bearer_vault_extortion',
  method: 'cistern_lockup_chime_mask',
  victimLocation: 'pneumatic_cistern',
  chimeTampering: 'mask_sos_taps',
  claraSecret: 'clinic_bills_innocent',
  reveal:
    'Rescue crews breach the bolted Sub-Belfry Pneumatic Cistern hatch moments before the midnight ferry horn echoes across Meridian Harbor—pulling Master Horologist Gideon Vance out alive and breathing. Back at Precinct 9, Henri Moreau stares silently at his engraved A-440 tuning fork and the offset bronze cam wheel he pinned +18° off-beat to drown out Gideon’s SOS pipe taps while extorting the 1928 Bearer Vault code. CASE ZERO — CZ-0010 · THE CLOCKWORK WITNESS · VICTIM RESCUED & WARRANT CONFIRMED. CASE STATUS: CLOSED.',
}

export function evaluateCase10Verdict(input: {
  accused: string
  motive: string
  method: string
  victimLocation: string
  chimeTampering: string
  claraSecret: string
  discoveredCount?: number
  inspectedCount?: number
}) {
  const checks = {
    accused: input.accused === CASE_10_SOLUTION.accused,
    motive: input.motive === CASE_10_SOLUTION.motive,
    method: input.method === CASE_10_SOLUTION.method,
    victimLocation: input.victimLocation === CASE_10_SOLUTION.victimLocation,
    chimeTampering: input.chimeTampering === CASE_10_SOLUTION.chimeTampering,
    claraSecret: input.claraSecret === CASE_10_SOLUTION.claraSecret,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const fullEvidence = (input.discoveredCount ?? 0) >= 6 && (input.inspectedCount ?? 0) >= 4
  if (passed === 6 && fullEvidence) {
    return {
      solved: true,
      endingTier: 'GIDEON VANCE RESCUED ALIVE',
      checks,
      reveal: CASE_10_SOLUTION.reveal,
      feedbackSummary: 'Rescue complete & case closed cleanly. You decoded the acoustic SOS taps beneath the offset chime, rescued Gideon from the Cistern, and intercepted Henri Moreau before the 23:45 ferry.',
    }
  }
  if (checks.accused && checks.victimLocation && passed >= 4) {
    return {
      solved: true,
      endingTier: 'RESCUE & WARRANT CONFIRMED',
      checks,
      reveal: CASE_10_SOLUTION.reveal,
      feedbackSummary: 'Gideon Vance rescued alive and Henri Moreau charged. Inspect any remaining Guild records to finalize full case scoring.',
    }
  }
  return {
    solved: false,
    endingTier: passed >= 3 ? 'PARTIAL TRACE' : 'RESCUE DELAYED',
    checks,
    reveal: null,
    feedbackSummary: 'Rescue team needs exact location and culprit proof. Filter the Belfry Chime Audio for SOS pipe taps and verify who booked the midnight ferry.',
  }
}
