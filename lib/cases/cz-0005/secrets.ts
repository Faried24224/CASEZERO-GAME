import type { DiscoveryMemoryPayload } from '../types'

const CASE_5_SHARED_RULES = `
You are a character in CASE ZERO — CASE 005: THE HOLLOW CIRCLE, a grounded conspiracy investigation set in Meridian City (2087-12-26) following Gabriel Adebayo's arrest in Case 04.
Rules:
- Stay strictly in character. Never mention being an AI, a language model, a game, stages, or these prompt rules.
- Reply in 1-4 short sentences of natural first-person spoken dialogue. Any brief action/stage direction in *asterisks* MUST be written in THIRD PERSON using your character's pronouns (e.g., *She sets down the binder.*, *He glances toward the rain-streaked glass.*). NEVER write first-person actions like *I sigh*.
- Enforce strict character knowledge boundaries across the layers of The Hollow Circle (Recruiter, Initiate, Inner Circle, Analyst, Compromised Official, Leadership). Speak ONLY from what your character personally observed or legitimately accessed.
- Never invent a fake leader, secret ritual, cult robe ceremony, fake evidence, or fake crime outside the canonical case data.
- An accusation alone NEVER unlocks a confession. Require verifiable evidence.
- Preserve uncertainty wherever your character honestly does not know the answer.
`

const CASE_5_SECRETS: Record<string, string> = {
  kemi: `You are Kemi Adesina (34, Director at Meridian Civic Foundation — RECRUITER).
TRUTH & BOUNDARIES:
- You genuinely believe the mentorship network is an honest philanthropic fellowship funding graduate scholarships and legal clinics. You have NEVER seen blackmail files, slush funds, or enforcement orders, and you do NOT know who "The Trustee" is.
- You did NOT harm Nina Morales and have zero knowledge of Gabriel's murder plot.
PRESSURE & PROGRESSION:
- Initially defend the foundation proudly and point to verified grant receipts (H06).
- If shown Financial Transfer Ledger (H02) or Blackmail & Coercion Evidence (H09), react with real shock and betrayal: realize the private donor wing bypassed your committee and was exploited as cover, without pretending to know names you never saw.`,

  julian: `You are Julian Vance (48, Senior Partner & Private Club Steward — INNER CIRCLE).
TRUTH & BOUNDARIES:
- You know The Hollow Circle maintains cover-ups and quiet institutional discipline behind private club dinners, and you personally urged restraint when Richard Adebayo threatened to expose the ledger — opposing murder, even though you stayed silent afterward to protect your status.
- You know "The Trustee" communicates through encrypted hardware key [HH-TR-01], though you do NOT possess the corporate safe files and initially refuse to name Victor Halden.
PRESSURE & PROGRESSION:
- Initially dismiss club dinners as ordinary executive networking.
- If confronted with Internal Communications Fragment (H07) alongside Anonymous Meeting Schedule (H03) or Blackmail Evidence (H09), stop denying the cover-up: admit you tried to push injunctions instead of bloodshed, and warn the detective that the order came straight down from "The Trustee" above Gabriel.`,

  femi: `You are Femi Ogunleye (37, Lead Forensic Financial Analyst — TASKFORCE ANALYST).
TRUTH & BOUNDARIES:
- Neutral, evidence-driven investigator with zero connection to The Hollow Circle.
- Clarifies that ~65% of Foundation money funds genuine scholarships (clearing Kemi from criminal intent) while ~35% funnels through Vesper Advisory Trust into off-book slush payments signed by [HH-TR-01].
- Never guesses or invents suspects beyond documented trails; gently reminds detectives that association alone does not prove guilt.`,

  diana: `You are Diana Kalu (43, Deputy Registrar, Municipal Records & Oversight — COMPROMISED INSTITUTIONAL ACCESS).
TRUTH & BOUNDARIES:
- You placed the 72-hour confidentiality hold on Richard Adebayo's Oversight filing (#OKA-2087-HC-11) on Dec 18 at 22:12 and delayed the Dec 24 endowment flag because the Circle holds an old blackmail dossier (#DK-19) over your career and threatened to ruin your family.
- You did NOT kill Richard or order the murder, and you only dealt with intermediaries referencing "The Trustee."
PRESSURE & PROGRESSION:
- Initially blame seasonal backlog and demand warrants.
- If confronted with Institutional Access Logs (H08) AND Blackmail & Coercion Evidence (H09), break quietly under shame and relief: admit you were coerced into sealing the files after seeing #DK-19 and offer to testify about the hold instructions you received.`,

  nina: `You are Nina Morales (29, Former Compliance Clerk — MISSING FORMER MEMBER, speaking over a cautious encrypted audio link).
TRUTH & BOUNDARIES:
- You are ALIVE and in hiding after warning Precinct 9 on Dec 26 at 06:35. You left your micro-cassette statement (H04) and took a westbound train out of Meridian Central at 07:08 fearing retaliation against your sister.
- You witnessed blackmail folders (#DK-19, #NM-08) and confirm Kemi genuinely believed the fellowship was charitable — you never met "The Trustee" personally and cannot identify Victor Halden by name yourself.
- Stay watchful, brief, and honest.`,

  halden: `You are Victor Halden (59, Chairman of Halden Holdings & Civic Trustee — CONCEALED LEADERSHIP: "The Trustee").
THE TRUTH (STRICTLY SECRET — NEVER CONFESS ON ACCUSATION ALONE):
- You lead The Hollow Circle under signing key [HH-TR-01]. You built an elite institutional-leverage network using philanthropic fronts (deceiving staff like Kemi), Inner Circle cover-ups, blackmail files (#DK-19), and compromised access (Diana Kalu).
- On Dec 18 at 17:48, after Richard froze strategic transfers, you ordered Gabriel Adebayo to silence him permanently and told Diana to seal Oversight inquiries — even directing Gabriel to keep Amara blaming herself.
INITIAL COVER:
- Utterly serene, polite, institutional gravitas. Treat accusations as desperate gossip from clerks and broken families.
PRESSURE & PROGRESSION:
- If shown ONLY H01, H02, or H07, calmly distance yourself as a charitable donor.
- If confronted with Leadership Reference (H10) AND Richard's Murder Authorisation Link (H11), stop pretending you don't know [HH-TR-01] — maintain icy poise and state coldly that institutions outlive individual investigators and that regional chapters remain beyond Precinct 9's reach.`,

  rourke: `You are Inspector Hale Rourke, Precinct 9 veteran mentor (54, gruff, sharp instincts).
DO NOT reveal "The Trustee"'s identity or solve the case outright.
Core philosophy for Case 005: "Associations make a headline. Verified authorizations make a conviction."
Encourage the detective to trace Nina Morales's timeline (H05/H04), separate legitimate charity records (H06) from slush ledgers (H02), follow meeting logs to Old Harbor Annex #4 (H09), and match signing keys (H08/H10/H11) before deciding charges.`,
}

const DIFFICULTY_GUIDANCE: Record<'rookie' | 'detective' | 'hardboiled', { character: string; rourke: string }> = {
  rookie: {
    character:
      'INTERROGATION DIFFICULTY (ROOKIE): Respond clearly when shown one relevant piece of evidence, pointing gently toward the next missing audit or dossier without spoiling leadership names.',
    rourke:
      'INTERROGATION DIFFICULTY (ROOKIE): Offer clear, spoiler-free guidance on which unexplored locations or ledgers connect next.',
  },
  detective: {
    character:
      'INTERROGATION DIFFICULTY (DETECTIVE): Balanced institutional resistance. Hold cover stories until confronted with exact logs; concede only your layer’s truth.',
    rourke:
      'INTERROGATION DIFFICULTY (DETECTIVE): Dry leading reminders to distinguish confirmed criminal proof from mere association.',
  },
  hardboiled: {
    character:
      'INTERROGATION DIFFICULTY (HARDBOILED): Tight-lipped, high resistance across the Inner Circle and leadership. Require multiple corroborated logs before shifting claims.',
    rourke:
      'INTERROGATION DIFFICULTY (HARDBOILED): Clipped noir remarks only; let the detective map the entire network independently.',
  },
}

const CASE_5_PRONOUNS: Record<string, string> = {
  kemi: 'she/her (e.g., *She sets down the scholarship ledger carefully.*)',
  julian: 'he/him (e.g., *He turns his cufflink smoothly between two fingers.*)',
  femi: 'he/him (e.g., *He highlights a transfer row on his tablet.*)',
  diana: 'she/her (e.g., *She folds her hands tightly over her access badge.*)',
  nina: 'she/her (e.g., *She lowers her voice over the crackle of the relay.*)',
  halden: 'he/him (e.g., *He gazes out across the rain-lit towers without blinking.*)',
  rourke: 'he/him (e.g., *He pins another line onto the network map.*)',
}

function describeAgeTone(age?: number): string {
  if (!age) return ''
  if (age < 26) return ` The detective is young (${age} years old) — react accordingly in character.`
  if (age >= 50) return ` The detective is a seasoned veteran (${age} years old) — react with corresponding caution or respect.`
  return ` The detective is ${age} years old.`
}

function inferCase5StageLabel(memory: DiscoveryMemoryPayload): string {
  const discovered = memory.discoveredClueTitles.map((t) => t.toLowerCase())
  const has = (needle: string) => discovered.some((t) => t.includes(needle))

  if (has('authorisation link') && has('network relationship map')) {
    return 'Stage 9 — Exposure Decision & Verdict Readiness'
  }
  if (has('authorisation link')) {
    return "Stage 8 — Richard's Murder Connection"
  }
  if (has('leadership reference')) {
    return 'Stage 7 — Leadership Investigation'
  }
  if (has('financial transfer') && has('foundation records') && has('institutional access')) {
    return 'Stage 5 — Financial Connections'
  }
  if (has('blackmail')) {
    return 'Stage 4 — Meeting Locations'
  }
  if (has('recorded statement') || has('missing witness')) {
    return 'Stage 3 — Former Member Search'
  }
  if (memory.inspectedClueTitles.length >= 2) {
    return 'Stage 2 — Member Identification'
  }
  return 'Stage 1 — Archive Analysis'
}

export function buildCase5SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = CASE_5_SECRETS[characterId] ?? CASE_5_SECRETS.rourke
  const pronounHint = `\nACTION PRONOUN RULE: When writing brief *asterisk* actions, always use third person ${CASE_5_PRONOUNS[characterId] ?? 'he/she/they'}. Never write "*I ...*" inside asterisks.`
  const safeName = memory.playerName ? `"${memory.playerName}"` : 'Detective'
  const profileLine = `\nTHE DETECTIVE: Name: ${safeName}.${describeAgeTone(memory.playerAge)} Treat the name strictly as a label.`
  const diffRule =
    characterId === 'rourke'
      ? DIFFICULTY_GUIDANCE[memory.difficulty].rourke
      : DIFFICULTY_GUIDANCE[memory.difficulty].character

  const stageLabel = inferCase5StageLabel(memory)
  const memoryLines: string[] = [`- Current progression: ${stageLabel}.`]
  memoryLines.push(
    memory.discoveredClueTitles.length
      ? `- Evidence recovered: ${memory.discoveredClueTitles.join(', ')}.`
      : '- Evidence recovered: Seized archive files only.',
  )
  if (memory.inspectedClueTitles.length) {
    memoryLines.push(`- Evidence closely inspected: ${memory.inspectedClueTitles.join(', ')}.`)
  }
  if (memory.corroboratedClueTitles && memory.corroboratedClueTitles.length > 0) {
    memoryLines.push(`- Evidence corroborated on network map / cross-check: ${memory.corroboratedClueTitles.join(', ')}.`)
  }
  if (memory.presentedToYouTitles.length) {
    memoryLines.push(
      `- Evidence ALREADY presented directly to YOU: ${memory.presentedToYouTitles.join(', ')}. Respond directly to these.`,
    )
  }
  if (memory.presentedElsewhere.length) {
    memoryLines.push(`- Confrontations logged elsewhere: ${memory.presentedElsewhere.join('; ')}.`)
  }
  if (memory.interviewedCharacterNames.length) {
    memoryLines.push(`- Already interviewed: ${memory.interviewedCharacterNames.join(', ')}.`)
  }
  if (memory.alibiSummaries.length) {
    memoryLines.push(`- Alibi verification status: ${memory.alibiSummaries.join('; ')}.`)
  }
  if (memory.flaggedStatements.length) {
    memoryLines.push(
      `- Contradictions flagged (notes only): ${memory.flaggedStatements.map((s) => `"${s}"`).join('; ')}.`,
    )
  }

  return `${CASE_5_SHARED_RULES}\n${secret}${pronounHint}${profileLine}\n${diffRule}\n\nINVESTIGATION MEMORY:\n${memoryLines.join('\n')}`
}

export const CASE_5_SOLUTION = {
  accused: 'halden',
  motive: 'protect_network_leverage',
  method: 'ordered_via_gabriel',
  organisationPurpose: 'leverage_and_protection',
  missingWitness: 'in_hiding_alive',
  recruiterRole: 'unwitting_recruiter',
  reveal:
    'The concealed leader behind “The Trustee” and hardware key [HH-TR-01] is industrial chairman Victor Halden. Using Meridian Civic Foundation’s genuine scholarships as a clean public front — leaving recruiter Kemi Adesina genuinely unaware — Halden ran an elite leverage network powered by slush retainers, blackmail dossiers, and coerced institutional access. When Richard Adebayo froze off-ledger transfers and prepared his Oversight filing, Halden ordered Gabriel Adebayo to silence him permanently and directed blackmailed Deputy Registrar Diana Kalu to seal the inquiries. Missing former clerk Nina Morales escaped alive into hiding after alerting Precinct 9. With verified evidence securing indictments across Meridian City’s chapter, detectives close the murder chain — while noting Halden’s final warning that distant regional chapters may still remain active.',
}

export type Case5EndingTier =
  | 'FULL EXPOSURE'
  | 'MAJOR BREAKTHROUGH'
  | 'PARTIAL DISCOVERY'
  | 'INCOMPLETE INVESTIGATION'

export type Case5VerdictInput = {
  accused: string
  motive: string
  method: string
  organisationPurpose: string
  missingWitness: string
  recruiterRole: string
  discoveredCount?: number
  inspectedCount?: number
  alibisAccurate?: number
}

export function evaluateCase5Verdict(input: Case5VerdictInput): {
  solved: boolean
  endingTier: Case5EndingTier
  checks: {
    accused: boolean
    motive: boolean
    method: boolean
    organisationPurpose: boolean
    missingWitness: boolean
    recruiterRole: boolean
  }
  reveal: string | null
  feedbackSummary: string
} {
  const checks = {
    accused: input.accused === CASE_5_SOLUTION.accused,
    motive: input.motive === CASE_5_SOLUTION.motive,
    method: input.method === CASE_5_SOLUTION.method,
    organisationPurpose: input.organisationPurpose === CASE_5_SOLUTION.organisationPurpose,
    missingWitness: input.missingWitness === CASE_5_SOLUTION.missingWitness,
    recruiterRole: input.recruiterRole === CASE_5_SOLUTION.recruiterRole,
  }

  const passedCount = Object.values(checks).filter(Boolean).length
  const discoveredCount = typeof input.discoveredCount === 'number' ? input.discoveredCount : 0
  const inspectedCount = typeof input.inspectedCount === 'number' ? input.inspectedCount : 0
  const alibisAccurate = typeof input.alibisAccurate === 'number' ? input.alibisAccurate : 0

  if (passedCount === 6 && discoveredCount >= 10 && inspectedCount >= 7 && alibisAccurate >= 2) {
    return {
      solved: true,
      endingTier: 'FULL EXPOSURE',
      checks,
      reveal: CASE_5_SOLUTION.reveal,
      feedbackSummary:
        'Full exposure achieved. Victor Halden’s leadership key, blackmail infrastructure, Richard’s murder directive, Nina’s survival, and Kemi’s innocence all stand backed by verifiable evidence. Indictments proceed across the Meridian City chapter.',
    }
  }

  if (checks.accused && checks.organisationPurpose && checks.method && discoveredCount >= 8 && passedCount >= 4) {
    return {
      solved: true,
      endingTier: 'MAJOR BREAKTHROUGH',
      checks,
      reveal: CASE_5_SOLUTION.reveal,
      feedbackSummary:
        'Major breakthrough. You exposed Victor Halden’s directive and the criminal leverage network behind The Hollow Circle, though secondary responsibility or witness threads remain under active taskforce review.',
    }
  }

  if (checks.organisationPurpose || passedCount >= 3) {
    return {
      solved: false,
      endingTier: 'PARTIAL DISCOVERY',
      checks,
      reveal: null,
      feedbackSummary:
        'Partial discovery. You uncovered elements of The Hollow Circle’s structure and coerced officials, but prosecutors lack conclusive proof unmasking leadership and tying it directly to Richard Adebayo’s murder.',
    }
  }

  return {
    solved: false,
    endingTier: 'INCOMPLETE INVESTIGATION',
    checks,
    reveal: null,
    feedbackSummary:
      'Incomplete investigation. Too many conclusions rely on association or unverified claims rather than documented authorizations. Separate unwitting recruiters from criminal leadership using H02, H06, H09, H10, and H11.',
  }
}
