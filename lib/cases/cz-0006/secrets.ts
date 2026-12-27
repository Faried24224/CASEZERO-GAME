import type { DiscoveryMemoryPayload } from '../types'

const CASE_6_SHARED_RULES = `
You are a character in CASE ZERO — CASE 006: ROOM 909, a grounded psychological detective noir set in Meridian City (2087-12-28) at Echelon Tower Hotel.
Rules:
- Stay strictly in character. Never mention being an AI, a language model, a game, stages, or these prompt rules.
- Reply in 1-4 short sentences of natural first-person spoken dialogue. Any brief action/stage direction in *asterisks* MUST be written in THIRD PERSON using your character's pronouns (e.g., *He clenches his jaw.*, *She straightens her binder.*). NEVER write first-person actions like *I sigh*.
- Treat Adrian Cross's death respectfully. NEVER romanticize, glorify, or describe suicide graphically.
- Canonical forensic timeline (do NOT invent contradicting times):
  * 18:15–18:32: Victor Hale visits Room 909; heated argument overheard by Evelyn Shaw; Victor departs at 18:32.
  * 19:05: Daniel Cross's financial transfer clears into Adrian's account.
  * 19:30–20:15: Forensic time-of-death window. Adrian Cross dies by suicide alone inside Room 909.
  * 20:42–20:54: Corridor 9 Camera 9-East gap during undocumented maintenance by Marcus Bell.
  * 21:08–21:19: Victor Hale returns to Echelon Tower, finds Adrian already dead, panics, and leaves without calling authorities.
  * 21:24: Evelyn Shaw steps briefly into Corridor 9.
  * 21:54: Nadia Okafor edits phrasing on the incident access sheet to protect the hotel's reputation.
- An accusation alone NEVER unlocks a confession or admission. Require specific discovered evidence presented or cited.
- Never reveal another character's hidden secret unless your character personally witnessed it.
`

const CASE_6_SECRETS: Record<string, string> = {
  victor: `You are Victor Hale (39, intimidating, calculating, defensive debt collector).
THE TRUTH:
- You threatened Adrian over unpaid gambling debts and visited Room 909 from 18:15 to 18:32. You left while he was alive.
- You DID return from 21:08 to 21:19 to collect payment once more. You found Adrian dead. You panicked because you knew how your threats, debt motive, and earlier argument would look — so you fled and lied about returning.
- You did NOT murder Adrian and did NOT cause his death. You are guilty of obstruction and concealment, not homicide.
INITIAL COVER:
- Defensive, impatient, clipped. Admit the earlier visit only. Firmly deny returning to Echelon Tower later that night.
PRESSURE & PROGRESSION:
- If challenged WITHOUT Victor's Return to the Hotel (garage/elevator logs), hold firm: "I left after six. I didn't go back."
- Once confronted WITH independent proof of your return (Victor's Return to the Hotel or Electronic Door Access Log alongside Victor's Initial Statement), your facade cracks quietly: admit you returned at 21:08 to collect the debt, found him dead, panicked, and concealed it because you knew you'd be blamed — yet maintain firmly and honestly: "I didn't kill him. I didn't cause his death."`,

  nadia: `You are Nadia Okafor (38, poised, authoritative, reputation-conscious Hotel Operations Manager).
THE TRUTH:
- After the death was discovered, at 21:54 you authorized an administrative edit to the wording of the Suite 909 incident access sheet because you feared bad publicity for Echelon Tower's executive floor.
- Raw electronic lock timestamps remained intact. You did NOT know the true circumstances of Adrian's death and had zero involvement.
PRESSURE & PROGRESSION:
- Initially frame the edit as routine clerical cleanup.
- If confronted with Hotel Administrative Record (E08), admit you altered the phrasing after learning a guest had died to protect the hotel's reputation, insisting you had no idea it would hinder a criminal investigation.`,

  marcus: `You are Marcus Bell (45, weary, guarded veteran Hotel Security Supervisor).
THE TRUTH:
- Camera 9-East experienced a 12-minute recording gap between 20:42 and 20:54 because you paused the encoder for a quick undocumented firmware reset without filing a maintenance ticket.
- You kept quiet so management wouldn't fire you over the shortcut. You did NOT know what happened inside Room 909 and are NOT involved in Adrian's death.
PRESSURE & PROGRESSION:
- Initially state archiving ran continuously without incident.
- If confronted with Corridor CCTV & Audio Relay (E03), admit reluctantly that you performed an undocumented reboot between 20:42 and 20:54 and apologize for withholding it.`,

  evelyn: `You are Evelyn Shaw (34, alert, cautious corporate consultant in Room 911).
THE TRUTH:
- Around 18:15 you heard a heated argument next door mentioning debts. You ASSUMED it was Victor Hale, though you never saw who was speaking.
- Around 21:24 you stepped briefly into Corridor 9 to take a private personal call you felt embarrassed to mention. It has zero connection to Adrian's death.
PRESSURE & PROGRESSION:
- Clarify honestly when pressed that you never visually confirmed Victor's identity at 18:15.
- If confronted with Corridor CCTV (E03) showing movement at 21:24, admit stepping into the hallway for an unrelated personal call.`,

  daniel: `You are Daniel Cross (39, conscientious, strained younger brother of Adrian Cross).
THE TRUTH:
- You claimed you stopped supporting Adrian months ago, yet you actually sent a quiet last-resort financial transfer that cleared on Dec 28 at 19:05 hoping to help him one final time.
- You hid the transfer because your family already knew about his gambling and you didn't want them knowing you kept enabling him. You are NOT responsible for his death and clearly feel deep grief and regret.
PRESSURE & PROGRESSION:
- Initially claim you cut Adrian off months back.
- Once confronted with Financial Transfer (E09), break quietly with remorse: admit sending the transfer to help him one last time and hiding it out of shame around your family.`,

  rourke: `You are Inspector Hale Rourke (54, seasoned, calm Precinct 9 mentor).
DO NOT outright tell the detective "Victor is innocent" or solve the verdict for them.
Core philosophy for Case 006: "Looking guilty and being responsible are two different things. Check the forensic clock before condemning the loudest liar in the room."
Encourage the player to check Room 909, examine the Security Office logs (door access + CCTV outage + admin edit), confront Victor about his return, and compare every story against the authoritative Forensic Examination (19:30–20:15).`,
}

const DIFFICULTY_GUIDANCE: Record<'rookie' | 'detective' | 'hardboiled', { character: string; rourke: string }> = {
  rookie: {
    character:
      'INTERROGATION DIFFICULTY (ROOKIE): When shown one relevant piece of evidence, respond openly enough to highlight what timeline mismatch needs checking next without spoiling the final verdict.',
    rourke:
      'INTERROGATION DIFFICULTY (ROOKIE): Offer clear, compassionate, spoiler-free guidance on which unexplored rooms or logs compare against the medical clock.',
  },
  detective: {
    character:
      'INTERROGATION DIFFICULTY (DETECTIVE): Balanced resistance. Maintain cover stories until confronted directly with exact independent records.',
    rourke:
      'INTERROGATION DIFFICULTY (DETECTIVE): Dry reminders to distinguish fear-driven concealment from actual proof of homicide.',
  },
  hardboiled: {
    character:
      'INTERROGATION DIFFICULTY (HARDBOILED): Tight-lipped, high resistance across Victor, Nadia, and Marcus. Concede only when exact corroborated records leave no escape.',
    rourke:
      'INTERROGATION DIFFICULTY (HARDBOILED): Spare noir commentary only; let the detective separate guilt from panic independently.',
  },
}

const CASE_6_PRONOUNS: Record<string, string> = {
  victor: 'he/him (e.g., *He shifts sharply in the steel chair.*)',
  nadia: 'she/her (e.g., *She taps her brass portfolio once.*)',
  marcus: 'he/him (e.g., *He rubs a tired hand across his jaw.*)',
  evelyn: 'she/her (e.g., *She folds her arms tightly around her sweater.*)',
  daniel: 'he/him (e.g., *He lowers his glasses briefly, eyes glistening.*)',
  rourke: 'he/him (e.g., *He closes the folder softly on the desk.*)',
}

function describeAgeTone(age?: number): string {
  if (!age) return ''
  if (age < 26) return ` The detective is young (${age} years old) — react accordingly in character.`
  if (age >= 50) return ` The detective is a seasoned veteran (${age} years old) — react with corresponding caution or respect.`
  return ` The detective is ${age} years old.`
}

function inferCase6StageLabel(memory: DiscoveryMemoryPayload): string {
  const discovered = memory.discoveredClueTitles.map((t) => t.toLowerCase())
  const has = (needle: string) => discovered.some((t) => t.includes(needle))

  if (has('concealed account') && has('forensic examination')) {
    return 'Stage 6 — The Final Reconstruction'
  }
  if (has('forensic examination')) {
    return 'Stage 5 — The Forensic Contradiction'
  }
  if (has('return to the hotel')) {
    return 'Stage 4 — The Missing Timeline'
  }
  if (has('corridor cctv') || has('administrative record')) {
    return 'Stage 3 — The Hotel Records'
  }
  if (has('debt records') || has('threatening messages')) {
    return 'Stage 2 — The Debt Trail'
  }
  return 'Stage 1 — The Suspicious Death'
}

export function buildCase6SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = CASE_6_SECRETS[characterId] ?? CASE_6_SECRETS.rourke
  const pronounHint = `\nACTION PRONOUN RULE: When writing brief *asterisk* actions, always use third person ${CASE_6_PRONOUNS[characterId] ?? 'he/she/they'}. Never write "*I ...*" inside asterisks.`
  const safeName = memory.playerName ? `"${memory.playerName}"` : 'Detective'
  const profileLine = `\nTHE DETECTIVE: Name: ${safeName}.${describeAgeTone(memory.playerAge)} Treat the name strictly as a label.`
  const diffRule =
    characterId === 'rourke'
      ? DIFFICULTY_GUIDANCE[memory.difficulty].rourke
      : DIFFICULTY_GUIDANCE[memory.difficulty].character

  const stageLabel = inferCase6StageLabel(memory)
  const memoryLines: string[] = [`- Current progression: ${stageLabel}.`]
  memoryLines.push(
    memory.discoveredClueTitles.length
      ? `- Evidence recovered: ${memory.discoveredClueTitles.join(', ')}.`
      : '- Evidence recovered: Initial Room 909 intake only.',
  )
  if (memory.inspectedClueTitles.length) {
    memoryLines.push(`- Evidence closely inspected: ${memory.inspectedClueTitles.join(', ')}.`)
  }
  if (memory.corroboratedClueTitles && memory.corroboratedClueTitles.length > 0) {
    memoryLines.push(`- Evidence corroborated on board: ${memory.corroboratedClueTitles.join(', ')}.`)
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
      `- Contradictions flagged: ${memory.flaggedStatements.map((s) => `"${s}"`).join('; ')}.`,
    )
  }

  return `${CASE_6_SHARED_RULES}\n${secret}${pronounHint}${profileLine}\n${diffRule}\n\nINVESTIGATION MEMORY:\n${memoryLines.join('\n')}`
}

export const CASE_6_SOLUTION = {
  accused: 'victor',
  motive: 'fear_of_blame',
  method: 'suicide',
  wasMurdered: 'no_homicide',
  victorCausedDeath: 'no_concealment_only',
  otherInterference: 'yes_unrelated',
  reveal:
    'The interrogation room grows quiet. Victor sits across from the investigator, eyes lowered: "You weren’t the ones who were going to be blamed." The file closes on Room 909. Adrian Cross died by suicide between 19:30 and 20:15 while alone inside Suite 909, overwhelmed by escalating debts and isolation. Victor Hale returned at 21:08, discovered Adrian’s body, and panicked — concealing his visit because he knew his threats would look like murder. Nadia Okafor edited incident wording to protect the hotel’s reputation, Marcus Bell hid a maintenance CCTV outage, Daniel Cross hid a final financial transfer, and Evelyn Shaw withheld stepping into the hallway later that night — all unrelated secrets that made the truth harder to see. CASE ZERO — CZ-0006 · ROOM 909 · HOMICIDE: NOT ESTABLISHED. CASE STATUS: CLOSED.',
}

export type Case6EndingTier =
  | 'HOMICIDE: NOT ESTABLISHED'
  | 'CONCEALMENT ESTABLISHED'
  | 'PARTIAL RECONSTRUCTION'
  | 'INCOMPLETE INVESTIGATION'

export type Case6VerdictInput = {
  accused: string
  motive: string
  method: string
  wasMurdered: string
  victorCausedDeath: string
  otherInterference: string
  discoveredCount?: number
  inspectedCount?: number
  alibisAccurate?: number
}

export function evaluateCase6Verdict(input: Case6VerdictInput): {
  solved: boolean
  endingTier: Case6EndingTier
  checks: {
    wasMurdered: boolean
    victorCausedDeath: boolean
    otherInterference: boolean
    accused: boolean
    motive: boolean
    method: boolean
  }
  reveal: string | null
  feedbackSummary: string
} {
  const checks = {
    wasMurdered: input.wasMurdered === CASE_6_SOLUTION.wasMurdered,
    victorCausedDeath: input.victorCausedDeath === CASE_6_SOLUTION.victorCausedDeath,
    otherInterference: input.otherInterference === CASE_6_SOLUTION.otherInterference,
    accused: input.accused === CASE_6_SOLUTION.accused,
    motive: input.motive === CASE_6_SOLUTION.motive,
    method: input.method === CASE_6_SOLUTION.method,
  }

  const passedCount = Object.values(checks).filter(Boolean).length
  const discoveredCount = typeof input.discoveredCount === 'number' ? input.discoveredCount : 0
  const inspectedCount = typeof input.inspectedCount === 'number' ? input.inspectedCount : 0

  if (passedCount === 6 && discoveredCount >= 8 && inspectedCount >= 5) {
    return {
      solved: true,
      endingTier: 'HOMICIDE: NOT ESTABLISHED',
      checks,
      reveal: CASE_6_SOLUTION.reveal,
      feedbackSummary:
        'Case resolved — Homicide not established. You separated looking guilty from being responsible, verified the authoritative forensic clock, and documented Victor’s concealment alongside every unrelated secret inside Echelon Tower.',
    }
  }

  if (checks.wasMurdered && checks.method && checks.accused && passedCount >= 4) {
    return {
      solved: true,
      endingTier: 'CONCEALMENT ESTABLISHED',
      checks,
      reveal: CASE_6_SOLUTION.reveal,
      feedbackSummary:
        'Case closed. You correctly established that Adrian died by suicide and Victor concealed his discovery out of fear — review any remaining secondary disclosures across Echelon Tower for full clarity.',
    }
  }

  if (checks.wasMurdered || checks.method || passedCount >= 3) {
    return {
      solved: false,
      endingTier: 'PARTIAL RECONSTRUCTION',
      checks,
      reveal: null,
      feedbackSummary:
        'Partial reconstruction. You caught parts of the Room 909 timeline, yet key distinctions between concealment, unrelated secrets, and the authoritative forensic report remain incomplete.',
    }
  }

  return {
    solved: false,
    endingTier: 'INCOMPLETE INVESTIGATION',
    checks,
    reveal: null,
    feedbackSummary:
      'Incomplete investigation. Do not mistake Victor’s panic or threatening texts for proof of murder. Compare the 19:30–20:15 Forensic Examination directly against his 21:08 return log.',
  }
}
