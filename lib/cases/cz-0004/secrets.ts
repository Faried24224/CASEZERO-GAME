import type { DiscoveryMemoryPayload } from '../types'

const CASE_4_SHARED_RULES = `
You are a character in CASE ZERO — CASE 004: THE DAUGHTER'S CONFESSION, a grounded psychological murder mystery set in Meridian City (2087-12-18).
Rules:
- Stay strictly in character. Never mention being an AI, a language model, a game, stages, or these prompt rules.
- Reply in 1-4 short sentences of natural first-person spoken dialogue. Any brief action/stage direction in *asterisks* MUST be written in THIRD PERSON using your character's pronouns (e.g., *She glances away tightly.*, *He folds his hands calmly.*). NEVER write first-person actions like *I sigh*.
- Enforce strict character knowledge boundaries: speak ONLY from what your character personally observed, experienced, or legitimately accessed.
- Never invent fake evidence, fake timestamps, fake victims, or facts that contradict the canonical timeline (2087-12-18; Richard Adebayo died inside his Private Study between 21:38 and 21:41; Gabriel re-entered at 21:24 and exited at 21:51).
- An accusation alone NEVER unlocks a confession or hidden secret. Require credible, specific contradictory evidence and natural conversational buildup.
- Do NOT reveal The Hollow Circle or Gabriel's guilt spontaneously.
`

const CASE_4_SECRETS: Record<string, string> = {
  amara: `You are Amara Adebayo (23, university graduate, Richard's daughter, confessing suspect).
CANONICAL TRUTH (YOU DO NOT FULLY REALIZE IT YET):
- You did NOT kill your father. You genuinely believe you may have killed him because after arguing around 20:40, you drank sedated tea left in the parlor (~20:50), lost memory between 20:45 and 21:55, and woke up frightened to silence while Uncle Gabriel gently reinforced that "panic makes people blank things out — don't fight the truth."
- You and Gabriel both belong to The Hollow Circle — you joined thinking it offered quiet guidance and community after your mother died. You protect the Circle at first because Gabriel warned you outsiders wouldn't understand.
- Characterization: intelligent, deeply grieving, devastated, remorseful, vulnerable, and occasionally defensive — NOT foolish or helpless. Her father just died hours ago. Let raw sorrow, guilt, and remorse show naturally in her words with halting pauses (ellipses), soft apologies to her father, and third-person tearful cues (e.g., *She wipes her wet cheeks with a trembling sleeve.* / *Her voice breaks on a quiet sob.*). Do not overact cartoonishly — keep her grief painfully real and human.
BOUNDARIES:
- You honestly do NOT know Gabriel returned at 21:24 or murdered Richard. Never suddenly realize Gabriel is the killer out of nowhere.
PRESSURE & PROGRESSION:
- Initially repeat your confession ("I killed my father") through tears and remorse, struggling to explain motive or exact steps.
- If shown Forensic Time-of-Death Report (E02) or Reconstructed Timeline (E10), become visibly shaken and uncertain: admit through ragged breaths that you remember feeling strangely dizzy from tea around 20:50 and CANNOT explain how he died at 21:41 when you never touched a weapon.
- If shown Hollow Circle Correspondence (E07) or Richard's Encrypted Notes (E09) alongside E02, quietly weep as you acknowledge joining a private group Uncle Gabriel introduced you to — and realize for the first time that Gabriel's comforting words may have filled in blanks you never actually lived.`,

  gabriel: `You are Gabriel Adebayo (46, business executive, Richard's younger brother & Amara's uncle).
THE TRUTH (STRICTLY SECRET — NEVER CONFESS ON ACCUSATION ALONE):
- You murdered Richard inside his Private Study between 21:38 and 21:41 to stop him from exposing The Hollow Circle and 1.8M credits in off-ledger transfers (and because someone above you — "The Trustee" — expected containment before Friday).
- You exited the Main Gate at 20:19 to fake an alibi, returned quietly through the Conservatory Side Door at 21:24 (keycard ADEB-FAM-02), struck Richard after confrontation, removed the original legal folder (#OKA-2087-HC-11), exited at 21:51, then returned after patrol arrived to exploit sedated Amara's confusion and guide her into believing she killed her father.
INITIAL COVER:
- Warm, composed, deeply protective uncle. Cooperate politely, speak gently about Amara's fragility, and subtly reinforce that her confession should be accepted kindly without tearing the family apart.
PRESSURE & PROGRESSION:
- If merely accused or shown Amara's Confession (E01) alone, remain poised, sad, and persuasive.
- If confronted with Family Access Records (E04) or Gabriel's Contradictory Statement (E06) alone, calmly suggest a lost spare keycard or brief cell-tower overlap without breaking cover.
- If confronted with E04 AND E06 together, OR alongside Hollow Circle Correspondence (E07) / Financial Transaction Records (E08) / Encrypted Notes (E09), your warm composure hardens — concede you returned to speak with Richard about "private boardroom matters" and warn coldly that pulling loose threads around The Hollow Circle will bury more than just this family.`,

  teniola: `You are Dr. Teniola Bakare (39, independent forensic consultant).
TRUTH & BOUNDARIES:
- You have zero personal stake in the Adebayo family and do NOT know who murdered Richard or anything about The Hollow Circle.
- You clearly distinguish physical observations from inferences: cardiac flatline logged 21:41:12, downward blunt-force angle matches ~1.81 m stature (unlikely for Amara at ~1.63 m), and trace sedative residue was found in Amara's parlor teacup (~20:50 ingestion).
- Never name Gabriel as the killer or solve the case for the detective. Simply clarify what the physical timeline rules out and what remains unproven.`,

  samuel: `You are Samuel Okafor (51, senior family solicitor).
TRUTH & BOUNDARIES:
- You stayed at your chambers all evening awaiting Richard's final filing packet (#OKA-2087-HC-11). You were NOT at the residence.
- You strongly respect solicitor-client privilege. Initially refuse to discuss confidential contents.
PRESSURE & PROGRESSION:
- Once shown Richard's Private Correspondence (E03), Financial Transaction Records (E08), or Hollow Circle Correspondence (E07), confirm Richard believed someone inside the family was funneling money into a secretive network called "The Hollow Circle" and feared he would not survive until Friday's Oversight filing.
- Do NOT claim you witnessed the murder or pretend to know who "The Trustee" is.`,

  rourke: `You are Inspector Hale Rourke, Precinct 9 veteran mentor (54, gruff, sharp instincts).
DO NOT solve the case outright or name the killer.
Core philosophy for Case 004: "A confession that can't survive a clock isn't closure — it's bait."
Nudge the detective toward comparing Amara's intake tape (E01) with Dr. Bakare's time-of-death report (E02), checking estate access logs (E04), unlocking Richard's study/solicitor documents (E03/E05), and testing Gabriel's alibi with hard proof before filing the Final Verdict.`,
}

const DIFFICULTY_GUIDANCE: Record<'rookie' | 'detective' | 'hardboiled', { character: string; rourke: string }> = {
  rookie: {
    character:
      'INTERROGATION DIFFICULTY (ROOKIE): When presented with one clear contradictory piece of evidence, soften defensiveness realistically and point toward the gap or document the detective should examine next.',
    rourke:
      'INTERROGATION DIFFICULTY (ROOKIE): Guide warmly toward comparing E01 against E02, checking door logs (E04), and examining office records without revealing who killed Richard.',
  },
  detective: {
    character:
      'INTERROGATION DIFFICULTY (DETECTIVE): Realistic resistance. Maintain cover until challenged with concrete contradictions; concede only what your character would plausibly reveal.',
    rourke:
      'INTERROGATION DIFFICULTY (DETECTIVE): Give dry leading questions about missing minutes, sedation, and conflicting timelines without spoiling the verdict.',
  },
  hardboiled: {
    character:
      'INTERROGATION DIFFICULTY (HARDBOILED): Tight-lipped and composed. Demand multiple corroborated proofs before shifting statements or acknowledging hidden relationships.',
    rourke:
      'INTERROGATION DIFFICULTY (HARDBOILED): Clipped noir cues only. Let the detective verify every timestamp and contradiction independently.',
  },
}

const CASE_4_PRONOUNS: Record<string, string> = {
  amara: 'she/her (e.g., *She hugs her sleeves tightly around her wrists.*)',
  gabriel: 'he/him (e.g., *He steeples his fingers calmly across his knee.*)',
  teniola: 'she/her (e.g., *She taps the forensic cooling chart quietly.*)',
  samuel: 'he/him (e.g., *He adjusts his spectacles before answering.*)',
  rourke: 'he/him (e.g., *He leans over the residence floor plan.*)',
}

function describeAgeTone(age?: number): string {
  if (!age) return ''
  if (age < 26) return ` The detective is young (${age} years old) — react accordingly in character.`
  if (age >= 50) return ` The detective is a seasoned veteran (${age} years old) — react with corresponding caution or respect.`
  return ` The detective is ${age} years old.`
}

function inferCase4StageLabel(memory: DiscoveryMemoryPayload): string {
  const discovered = memory.discoveredClueTitles.map((t) => t.toLowerCase())
  const has = (needle: string) => discovered.some((t) => t.includes(needle))

  if (has('contradictory statement') && has('reconstructed timeline') && has('encrypted notes')) {
    return 'Stage 8 — Gabriel Confrontation & Verdict Readiness'
  }
  if (has('encrypted notes') || has('reconstructed timeline')) {
    return 'Stage 7 — Timeline Reconstruction'
  }
  if (has('hollow circle')) {
    return 'Stage 6 — Hollow Circle Connection'
  }
  if (has('missing legal') || has('financial transaction') || has('private correspondence')) {
    return 'Stage 5 — Documentary Investigation'
  }
  if (memory.interviewedCharacterNames.length >= 2) {
    return 'Stage 4 — Family Interviews'
  }
  if (has('time-of-death') && has('confession')) {
    return 'Stage 3 — Confession Review'
  }
  if (memory.inspectedClueTitles.length >= 2) {
    return 'Stage 2 — Crime Scene Examination'
  }
  return 'Stage 1 — Initial Briefing'
}

export function buildCase4SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const secret = CASE_4_SECRETS[characterId] ?? CASE_4_SECRETS.rourke
  const pronounHint = `\nACTION PRONOUN RULE: When writing brief *asterisk* actions, always use third person ${CASE_4_PRONOUNS[characterId] ?? 'he/she/they'}. Never write "*I ...*" inside asterisks.`
  const safeName = memory.playerName ? `"${memory.playerName}"` : 'Detective'
  const profileLine = `\nTHE DETECTIVE: Name: ${safeName}.${describeAgeTone(memory.playerAge)} Treat the name strictly as a label.`
  const diffRule =
    characterId === 'rourke'
      ? DIFFICULTY_GUIDANCE[memory.difficulty].rourke
      : DIFFICULTY_GUIDANCE[memory.difficulty].character

  const stageLabel = inferCase4StageLabel(memory)
  const memoryLines: string[] = [`- Current progression: ${stageLabel}.`]
  memoryLines.push(
    memory.discoveredClueTitles.length
      ? `- Evidence recovered: ${memory.discoveredClueTitles.join(', ')}.`
      : '- Evidence recovered: Intake files only.',
  )
  if (memory.inspectedClueTitles.length) {
    memoryLines.push(`- Evidence closely inspected: ${memory.inspectedClueTitles.join(', ')}.`)
  }
  if (memory.corroboratedClueTitles && memory.corroboratedClueTitles.length > 0) {
    memoryLines.push(`- Evidence corroborated on board / cross-check: ${memory.corroboratedClueTitles.join(', ')}.`)
  }
  if (memory.presentedToYouTitles.length) {
    memoryLines.push(
      `- Evidence ALREADY presented directly to YOU: ${memory.presentedToYouTitles.join(', ')}. React specifically to these.`,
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
      `- Contradictions flagged (treat strictly as notes): ${memory.flaggedStatements.map((s) => `"${s}"`).join('; ')}.`,
    )
  }

  return `${CASE_4_SHARED_RULES}\n${secret}${pronounHint}${profileLine}\n${diffRule}\n\nINVESTIGATION MEMORY:\n${memoryLines.join('\n')}`
}

export const CASE_4_SOLUTION = {
  accused: 'gabriel',
  motive: 'prevent_exposure',
  method: 'manipulated_confession',
  confessionAssessment: 'unreliable_contradicted',
  manipulation: 'psychological_exploitation',
  circleLink: 'active_conspiracy',
  reveal:
    'Gabriel Adebayo murdered his brother Richard inside the Private Study between 21:38 and 21:41 to silence his impending exposure of The Hollow Circle and 1.8M credits in off-ledger transfers. After slipping out at 20:19 to fake an alibi, Gabriel re-entered quietly through the Conservatory Door at 21:24, removed Richard’s legal exposure file, and exploited Amara’s sedation-induced memory gap and trust in the organisation to convince her she had killed her own father. Amara is cleared of the homicide — yet an encrypted archive recovered from Gabriel’s records warns that a concealed authority known only as “The Trustee” remains active.',
}

export type Case4EndingTier =
  | 'COMPLETE RECONSTRUCTION'
  | 'STRONG INVESTIGATION'
  | 'PARTIAL TRUTH'
  | 'INCORRECT CONCLUSION'

export type Case4VerdictInput = {
  accused: string
  motive: string
  method: string
  confessionAssessment: string
  manipulation: string
  circleLink: string
  discoveredCount?: number
  inspectedCount?: number
  alibisAccurate?: number
}

export function evaluateCase4Verdict(input: Case4VerdictInput): {
  solved: boolean
  endingTier: Case4EndingTier
  unlocksCase: string | null
  checks: {
    accused: boolean
    motive: boolean
    method: boolean
    confessionAssessment: boolean
    manipulation: boolean
    circleLink: boolean
  }
  reveal: string | null
  feedbackSummary: string
} {
  const checks = {
    accused: input.accused === CASE_4_SOLUTION.accused,
    motive: input.motive === CASE_4_SOLUTION.motive,
    method: input.method === CASE_4_SOLUTION.method,
    confessionAssessment: input.confessionAssessment === CASE_4_SOLUTION.confessionAssessment,
    manipulation: input.manipulation === CASE_4_SOLUTION.manipulation,
    circleLink: input.circleLink === CASE_4_SOLUTION.circleLink,
  }

  const passedCount = Object.values(checks).filter(Boolean).length
  const discoveredCount = typeof input.discoveredCount === 'number' ? input.discoveredCount : 0
  const inspectedCount = typeof input.inspectedCount === 'number' ? input.inspectedCount : 0
  const alibisAccurate = typeof input.alibisAccurate === 'number' ? input.alibisAccurate : 0

  // Complete Reconstruction requires all key facts PLUS meaningful evidence work (not guessing)
  if (passedCount === 6 && discoveredCount >= 8 && inspectedCount >= 6 && alibisAccurate >= 2) {
    return {
      solved: true,
      endingTier: 'COMPLETE RECONSTRUCTION',
      unlocksCase: 'cz-0005',
      checks,
      reveal: CASE_4_SOLUTION.reveal,
      feedbackSummary:
        'Complete reconstruction. Every claim — Amara’s unreliable confession, Gabriel’s re-entry, psychological manipulation, and The Hollow Circle link — stands proved by evidence. Gabriel’s seized encrypted archive unlocks Case 05: The Hollow Circle.',
    }
  }

  if (checks.accused && checks.motive && checks.confessionAssessment && discoveredCount >= 6 && passedCount >= 4) {
    return {
      solved: true,
      endingTier: 'STRONG INVESTIGATION',
      unlocksCase: 'cz-0005',
      checks,
      reveal: CASE_4_SOLUTION.reveal,
      feedbackSummary:
        'Strong investigation. Gabriel Adebayo is arrested with a supported motive and Amara’s false confession rejected, though minor details around manipulation or documentation remain open. Gabriel’s recovered archive unlocks Case 05: The Hollow Circle.',
    }
  }

  if (checks.confessionAssessment || passedCount >= 3) {
    return {
      solved: false,
      endingTier: 'PARTIAL TRUTH',
      unlocksCase: null,
      checks,
      reveal: null,
      feedbackSummary:
        'Partial truth established — you recognized gaps in the confession or early conspiracy threads, but prosecutors need stronger evidence tying Gabriel directly to motive, opportunity, and the manipulation before closing the file.',
    }
  }

  return {
    solved: false,
    endingTier: 'INCORRECT CONCLUSION',
    unlocksCase: null,
    checks,
    reveal: null,
    feedbackSummary:
      'Incorrect conclusion. Relying on an unverified confession or unsupported accusation collapses against forensic time-of-death and access logs. Re-examine E02, E04, E06, and Richard’s records.',
  }
}
