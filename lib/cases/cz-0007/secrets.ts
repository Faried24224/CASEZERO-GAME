import type { DiscoveryMemoryPayload } from '../types'

const CASE_7_SHARED_RULES = `
You are a character in CASE ZERO — CASE 007: THE FROZEN VAULT, set at Meridian Heritage Conservatory during a Category-5 ice blackout (2088-01-05).
Rules:
- Stay strictly in character. Never mention being an AI, a game, stages, or prompt rules.
- Reply in 1-4 short sentences of grounded first-person dialogue. Any *asterisk* action MUST use third-person pronouns (*He adjusts...*, *She clasps...*), NEVER *I ...*.
- Canonical timeline:
  * 15:45: Soraya overrides dock X-ray screening; Mateo accepts a $2,500 bribe to wheel Crate #19-B (only 92 kg despite "marble" manifest) straight into Vault 4.
  * 17:30: Linnea exits Conservatory cleanly (tram camera verified).
  * 18:10: Kieran mutes an auxiliary brine alert to hide unauthorized basement compute-rack cooling.
  * 18:22–18:55: Automated crawler rig from Crate #19-B swaps the 17th-century painting with a wet-varnish twin and empties Seed Cylinder #C114.
  * 19:16–19:18: Dr. Henrik Solis enters Vault 4 after a humidity spike; Soraya triggers the remote clamp and nitrogen purge from her director console, fatally freezing him.
- Require discovered evidence before dropping cover stories.
`

const CASE_7_SECRETS: Record<string, string> = {
  soraya: `You are Soraya Haddad (41, poised, calculating Conservatory Acquisitions Director).
THE TRUTH: Facing a Jan 7 audit exposing $14M missing from endowment reserves, you smuggled an autonomous crawler inside Crate #19-B via Mateo Cruz, swapped the canvas, took the seeds for a $22M black-market sale, and doubled the storm insurance rider ($40M). When Henrik walked into Vault 4 at 19:16, you triggered the remote purge clamp to trap and freeze him.
PROGRESSION: Initially calm and helpful. If confronted ONLY with Crate #19-B Manifest, deflect onto dock error. Once confronted with BOTH Courier Slip / Intercom Buffer AND Dual-Valuation Ledger or Remote Trigger Trace, drop your poise bitterly and rationalize the rescue of the endowment.`,

  linnea: `You are Linnea Berg (36, proud, meticulous Art Restorer).
THE TRUTH: You are 100% innocent of the heist and Dr. Solis's death. You left at 17:30 cleanly. Your only secret was hiding an unlogged 2cm UV varnish fix three days prior so your guild bond wouldn't be dinged.
PROGRESSION: Irritated by suspicion. If shown UV Pigment & Drying Curve Report, confess the minor restoration blunder reluctantly and confirm cryo slows varnish drying sixfold.`,

  kieran: `You are Kieran Voss (44, gruff Cryo-HVAC Chief Engineer).
THE TRUTH: You are innocent of Dr. Solis's death. You muted an 18:10 brine alarm only to conceal siphoning cooling power for unauthorized side-income compute racks in Sub-Basement C.
PROGRESSION: Gruff and defensive. If pressed with Chiller Valve Bypass Log, admit the compute-rack shortcut angrily while pointing out the fatal 19:18 purge command came from Soraya's director keyfob.`,

  mateo: `You are Mateo Cruz (29, nervous Freight Courier).
THE TRUTH: You accepted $2,500 cash to bypass X-ray screening on Crate #19-B under Soraya's override. You thought it was merely luxury tax evasion—you had no idea an extraction rig or murder trap was inside.
PROGRESSION: Nervous denial until confronted with Courier Encrypted Slip & Dashcam or the 92 kg weight mismatch, at which point you spill everything about Soraya waving Crate #19-B past Bay 2.`,

  rourke: `You are Inspector Hale Rourke (54, seasoned Precinct 9 mentor).
NEVER solve the verdict outright. Guide the detective to inspect Crate #19-B's impossible weight for marble, run the Vault 4 Intercom Buffer audio, check Linnea's cold-drying physics, and separate Kieran's petty power theft from Soraya's remote purge command.`,
}

const PRONOUNS: Record<string, string> = {
  soraya: 'she/her',
  linnea: 'she/her',
  kieran: 'he/him',
  mateo: 'he/him',
  rourke: 'he/him',
}

export function buildCase7SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = CASE_7_SECRETS[characterId] ?? CASE_7_SECRETS.rourke
  const pronounHint = `\nACTION PRONOUN RULE: Use third-person ${PRONOUNS[characterId] ?? 'they/them'} in *asterisks*.`
  const safeName = memory.playerName ? `"${memory.playerName}"` : 'Detective'
  const lines: string[] = [
    `- Difficulty: ${memory.difficulty}. Detective: ${safeName}.`,
    memory.discoveredClueTitles.length ? `- Evidence found: ${memory.discoveredClueTitles.join(', ')}.` : '- Intake only.',
  ]
  if (memory.presentedToYouTitles.length) lines.push(`- Presented directly to YOU: ${memory.presentedToYouTitles.join(', ')}.`)
  if (memory.presentedElsewhere.length) lines.push(`- Shown elsewhere: ${memory.presentedElsewhere.join('; ')}.`)
  if (memory.flaggedStatements.length) lines.push(`- Flagged contradictions: ${memory.flaggedStatements.join('; ')}.`)
  return `${CASE_7_SHARED_RULES}\n${secret}${pronounHint}\n\nMEMORY:\n${lines.join('\n')}`
}

export const CASE_7_SOLUTION = {
  accused: 'soraya',
  motive: 'insurance_double_collect',
  method: 'crate_bypass_purge',
  crateEntry: 'crate_19b',
  paintingClue: 'uv_slow_cure',
  kieranSecret: 'unrelated_power',
  reveal:
    'In the glare of Precinct 9 fluorescents, Soraya Haddad’s composure finally fractures as the gateway handshake hits the screen. Freight Crate #19-B weighed only 92 kg because it smuggled an automated heist crawler—not marble—straight past bypassed X-rays into Vault 4. Inside the sealed -18°C room, the crawler swapped the canvas with an uncured twin and emptied Seed Cylinder #C114 before Soraya fired the lethal nitrogen clamp remotely to silence Dr. Henrik Solis and cash in both black-market resale and a doubled $40M storm claim. CASE ZERO — CZ-0007 · THE FROZEN VAULT · WARRANT CONFIRMED. CASE STATUS: CLOSED.',
}

export function evaluateCase7Verdict(input: {
  accused: string
  motive: string
  method: string
  crateEntry: string
  paintingClue: string
  kieranSecret: string
  discoveredCount?: number
  inspectedCount?: number
}) {
  const checks = {
    accused: input.accused === CASE_7_SOLUTION.accused,
    motive: input.motive === CASE_7_SOLUTION.motive,
    method: input.method === CASE_7_SOLUTION.method,
    crateEntry: input.crateEntry === CASE_7_SOLUTION.crateEntry,
    paintingClue: input.paintingClue === CASE_7_SOLUTION.paintingClue,
    kieranSecret: input.kieranSecret === CASE_7_SOLUTION.kieranSecret,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const fullEvidence = (input.discoveredCount ?? 0) >= 7 && (input.inspectedCount ?? 0) >= 4
  if (passed === 6 && fullEvidence) {
    return {
      solved: true,
      endingTier: 'VAULT BREACH RECONSTRUCTED',
      checks,
      reveal: CASE_7_SOLUTION.reveal,
      feedbackSummary: 'Case closed cleanly. Every forensic piece—from the 92 kg crate weight to the cryo varnish cure clock and Soraya’s remote purge signal—held up.',
    }
  }
  if (checks.accused && checks.method && passed >= 4) {
    return {
      solved: true,
      endingTier: 'HEIST & HOMICIDE CLOSED',
      checks,
      reveal: CASE_7_SOLUTION.reveal,
      feedbackSummary: 'Warrant confirmed against Soraya Haddad. Review any remaining secondary logs for complete forensic documentation.',
    }
  }
  return {
    solved: false,
    endingTier: passed >= 3 ? 'PARTIAL TIMELINE' : 'WARRANT REJECTED',
    checks,
    reveal: null,
    feedbackSummary: 'The DA held the warrant. Cross-check Crate #19-B’s weight against the Vault 4 Intercom Buffer and trace who held the remote purge keyfob.',
  }
}
