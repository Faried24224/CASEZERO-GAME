import type { DiscoveryMemoryPayload } from '../types'

const CASE_9_SHARED_RULES = `
You are a character in CASE ZERO — CASE 009: THE ENCORE FIRE, an arson-homicide mystery at Velvet Rotunda Opera Theater (2088-02-02).
Rules:
- Stay strictly in character. Never mention being an AI, game, stages, or prompt rules.
- Reply in 1-4 short sentences of grounded dialogue. Third-person *asterisk* actions only (*He smooths his coat...*, *She exhales...*).
- Canonical timeline:
  * 21:15: Samira Kouri tests unpermitted flares on the balcony; later her spare pyro coat goes missing.
  * 22:22: Dante Moretti leaves the Conservatory gala secretly in his sedan.
  * 22:30: Samira badges out of Velvet Rotunda cleanly.
  * 22:48: Dante kills auditor Owen Sterling with blunt trauma in the prop cellar and drapes Samira's coat over him.
  * 22:55: Dante shuts the cellar sprinkler valve (leaving plum cuff fibers) and pours glycol on the paper escrow books.
  * 23:12: Dante remotely fires Cue #44 via Executive RF Keyfob [DM-01] to cover up $14.2M embezzled into Cayman bonds.
`

const CASE_9_SECRETS: Record<string, string> = {
  dante: `You are Dante Moretti (48, cultured, dramatic opera producer).
THE TRUTH: You embezzled $14.2M from reconstruction escrow into Cayman bearer bonds. When auditor Owen Sterling threatened a 09:00 injunction, you slipped out of the gala, killed him at 22:48, closed the sprinkler valve at 22:55, planted Samira's jacket, and triggered Cue #44 remotely at 23:12.
PROGRESSION: Suave denial until confronted with Gala Valet ANPR logs + DM-01 Keyfob trace or Tampered Valve sleeve fibers.`,

  samira: `You are Samira Kouri (33, blunt, fierce lead pyrotechnician).
THE TRUTH: Innocent of arson and murder. You bypassed a balcony sensor at 21:15 for bright flares, badged out at 22:30, and someone stole your spare coat to frame you.
PROGRESSION: Admit the 21:15 flare rule-break sharply if asked, pointing clearly to Cue #44 firing 42 minutes after your badge exited.`,

  celeste: `You are Celeste Moretti (42, dignified soprano).
THE TRUTH: You hid a pension petition draft out of fear of theater bankruptcy and initially backed Dante's gala alibi—until confronted with Valet ANPR or Hidden Escrow Draft, when you confess Dante slipped away around 22:25.`,

  garrett: `You are Garrett Boone (51, nervous fire marshal).
THE TRUTH: You accepted $4,000 in hospitality tickets three weeks ago to skip a cellar gasket check, and doctored paperwork afterward out of sheer terror—you did NOT close the sprinkler wheel on opening night.`,

  rourke: `You are Inspector Hale Rourke (54, seasoned Precinct 9 mentor).
NEVER name Dante directly. Remind the detective to check why the dead body had zero soot in his lungs, why Cue #44 fired 42 minutes after Samira left, and whose car actually left the donor gala.`,
}

const PRONOUNS: Record<string, string> = {
  dante: 'he/him',
  samira: 'she/her',
  celeste: 'she/her',
  garrett: 'he/him',
  rourke: 'he/him',
}

export function buildCase9SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = CASE_9_SECRETS[characterId] ?? CASE_9_SECRETS.rourke
  const pronounHint = `\nACTION PRONOUN RULE: Use third-person ${PRONOUNS[characterId] ?? 'they/them'} in *asterisks*.`
  const safeName = memory.playerName ? `"${memory.playerName}"` : 'Detective'
  const lines: string[] = [
    `- Difficulty: ${memory.difficulty}. Detective: ${safeName}.`,
    memory.discoveredClueTitles.length ? `- Evidence found: ${memory.discoveredClueTitles.join(', ')}.` : '- Intake only.',
  ]
  if (memory.presentedToYouTitles.length) lines.push(`- Presented to YOU: ${memory.presentedToYouTitles.join(', ')}.`)
  if (memory.presentedElsewhere.length) lines.push(`- Presented elsewhere: ${memory.presentedElsewhere.join('; ')}.`)
  if (memory.flaggedStatements.length) lines.push(`- Flagged contradictions: ${memory.flaggedStatements.join('; ')}.`)
  return `${CASE_9_SHARED_RULES}\n${secret}${pronounHint}\n\nMEMORY:\n${lines.join('\n')}`
}

export const CASE_9_SOLUTION = {
  accused: 'dante',
  motive: 'conceal_14m_embezzle',
  method: 'blunt_then_remote_flare',
  trueVictim: 'sterling_pre_fire',
  ignitionOrigin: 'rf_keyfob_dm01',
  samiraRole: 'framed_left_2230',
  reveal:
    'Silence settles across Precinct 9 as Dante Moretti stares at the Conservatory ANPR printouts and the plum cuff fibers lifted off the shut sprinkler wheel. Owen Sterling never perished in an accident—Dante murdered the auditor at 22:48 to bury $14.2M in embezzled Cayman bonds, shut down cellar suppression at 22:55, draped Samira’s stolen jacket over the corpse, and fired Cue #44 remotely via Executive Keyfob DM-01 at 23:12. CASE ZERO — CZ-0009 · THE ENCORE FIRE · WARRANT CONFIRMED. CASE STATUS: CLOSED.',
}

export function evaluateCase9Verdict(input: {
  accused: string
  motive: string
  method: string
  trueVictim: string
  ignitionOrigin: string
  samiraRole: string
  discoveredCount?: number
  inspectedCount?: number
}) {
  const checks = {
    accused: input.accused === CASE_9_SOLUTION.accused,
    motive: input.motive === CASE_9_SOLUTION.motive,
    method: input.method === CASE_9_SOLUTION.method,
    trueVictim: input.trueVictim === CASE_9_SOLUTION.trueVictim,
    ignitionOrigin: input.ignitionOrigin === CASE_9_SOLUTION.ignitionOrigin,
    samiraRole: input.samiraRole === CASE_9_SOLUTION.samiraRole,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const fullEvidence = (input.discoveredCount ?? 0) >= 7 && (input.inspectedCount ?? 0) >= 4
  if (passed === 6 && fullEvidence) {
    return {
      solved: true,
      endingTier: 'ARSON COVER-UP EXPOSED',
      checks,
      reveal: CASE_9_SOLUTION.reveal,
      feedbackSummary: 'Case closed cleanly. You proved Owen Sterling died before the fire, cleared Samira Kouri, and dismantled Dante’s gala alibi.',
    }
  }
  if (checks.accused && checks.method && passed >= 4) {
    return {
      solved: true,
      endingTier: 'ARSON WARRANT CONFIRMED',
      checks,
      reveal: CASE_9_SOLUTION.reveal,
      feedbackSummary: 'Warrant confirmed against Dante Moretti. Review remaining backstage files for a complete case record.',
    }
  }
  return {
    solved: false,
    endingTier: passed >= 3 ? 'PARTIAL RECONSTRUCTION' : 'WARRANT REJECTED',
    checks,
    reveal: null,
    feedbackSummary: 'Verify why zero soot appeared in Owen Sterling’s lungs, trace Keyfob DM-01, and check Grand Conservatory valet plate logs.',
  }
}
