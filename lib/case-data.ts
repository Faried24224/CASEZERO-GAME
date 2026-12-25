export type CharacterId =
  | 'elena'
  | 'jax'
  | 'unit7'
  | 'vesper'
  | 'rourke'
  | 'moss'
  | 'claire'
  | 'tomas'
  | 'priya'
  | 'marcus'
  | 'wren'
  | 'chen'

export type CharacterCategory =
  | 'suspect'
  | 'witness'
  | 'informant'
  | 'associate'
  | 'investigator'
  | 'poi'

export type InvestigationStatus =
  | 'active_lead'
  | 'under_scrutiny'
  | 'cooperating'
  | 'cleared'
  | 'handler'

export type AlibiStatus =
  | 'unverified'
  | 'partially_confirmed'
  | 'confirmed'
  | 'contradicted'
  | 'fabricated'

export type ClueId =
  | 'crime-scene'
  | 'audio-log'
  | 'door-log'
  | 'vip-pass'
  | 'bartender-statement'
  | 'residue-report'
  | 'patent-filing'
  | 'neural-shunt'
  | 'data-spike'

export type LocationId = 'penthouse' | 'glitch-bar' | 'aether-lab' | 'scrap-yard'

export type StatementRecord = {
  id: string
  characterId: CharacterId
  summary: string
  quote: string
  timestamp: string
  source: 'dossier' | 'clue' | 'interrogation'
  relatedClueIds?: ClueId[]
  relatedCharacterIds?: CharacterId[]
  flaggedContradiction?: boolean
}

export type AlibiRecord = {
  id: string
  characterId: CharacterId
  claimedLocation: string
  date: string
  timeWindow: string
  claimedPeople: CharacterId[]
  supportingClueIds: ClueId[]
  statementSummary: string
  status: AlibiStatus
  notes: string
  deceptionEstablished: boolean
  contradictingClueIds: ClueId[]
  corroboratingCharacterIds: CharacterId[]
  updatedAt: string
}

export type Character = {
  id: CharacterId
  name: string
  role: string
  category: CharacterCategory
  image: string
  bio: string
  occupation: string
  background: string
  relationshipToVictim: string
  associates: CharacterId[]
  locations: LocationId[]
  knownInfo: string[]
  possibleMotives: string[]
  defaultStatus: InvestigationStatus
  greeting: string
  isSuspect: boolean
  startsDiscovered: boolean
  unlockHint: string
  discoverOnClues?: ClueId[]
  discoverOnLocations?: LocationId[]
  discoverKeywords?: string[]
  initialStatements: Omit<StatementRecord, 'id' | 'characterId'>[]
}

export type Clue = {
  id: ClueId
  title: string
  kind: 'Photograph' | 'Audio' | 'Document' | 'Witness Statement' | 'Physical Item' | 'Schematic'
  location: LocationId
  image?: string
  caption: string
  body: string[]
  referencedCharacters?: CharacterId[]
}

export type Location = {
  id: LocationId
  name: string
  description: string
  image?: string
  clues: ClueId[]
}

export const CATEGORY_LABELS: Record<CharacterCategory, string> = {
  suspect: 'Suspects',
  witness: 'Witnesses',
  informant: 'Informants',
  associate: 'Associates',
  investigator: 'Investigators',
  poi: 'Persons of Interest',
}

export const INVESTIGATION_STATUS_LABELS: Record<InvestigationStatus, string> = {
  active_lead: 'Active Lead',
  under_scrutiny: 'Under Scrutiny',
  cooperating: 'Cooperating',
  cleared: 'Cleared',
  handler: 'Precinct 9',
}

export const ALIBI_STATUS_LABELS: Record<AlibiStatus, string> = {
  unverified: 'Unverified',
  partially_confirmed: 'Partially Confirmed',
  confirmed: 'Confirmed',
  contradicted: 'Contradicted',
  fabricated: 'Fabricated',
}

export type Difficulty = 'rookie' | 'detective' | 'hardboiled'

export type PlayerProfile = {
  name: string
  age: number
  difficulty: Difficulty
}

export type PresentedEvidenceRecord = {
  characterId: CharacterId
  clueId: ClueId
}

export type DifficultyConfig = {
  id: Difficulty
  label: string
  tagline: string
  maxAttempts: number | null
  autoLinkEnabled: boolean
  showUnlockHints: boolean
  showTimelineWarnings: boolean
  starterLocations: LocationId[]
  scoreBonus: number
  perks: string[]
}

export const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  rookie: {
    id: 'rookie',
    label: 'Rookie',
    tagline: 'Guided investigation',
    maxAttempts: null,
    autoLinkEnabled: true,
    showUnlockHints: true,
    showTimelineWarnings: true,
    starterLocations: ['penthouse', 'glitch-bar'],
    scoreBonus: 0,
    perks: [
      'Glitch Bar pre-explored at start',
      'Step-by-step spoiler-free task checklist',
      'Unlimited warrant attempts',
      'Suspects drop clearer leads; Rourke coaches openly',
      'Auto-Link & timeline conflict warnings on',
    ],
  },
  detective: {
    id: 'detective',
    label: 'Detective',
    tagline: 'Standard Precinct 9 case',
    maxAttempts: 3,
    autoLinkEnabled: true,
    showUnlockHints: true,
    showTimelineWarnings: true,
    starterLocations: ['penthouse'],
    scoreBonus: 10,
    perks: [
      'Start at Penthouse 404 only',
      '3 warrant attempts before DA pulls case',
      'Balanced suspect pressure & resistance',
      'Auto-Link & timeline conflict warnings on',
    ],
  },
  hardboiled: {
    id: 'hardboiled',
    label: 'Hardboiled',
    tagline: 'No hand-holding',
    maxAttempts: 2,
    autoLinkEnabled: false,
    showUnlockHints: false,
    showTimelineWarnings: false,
    starterLocations: ['penthouse'],
    scoreBonus: 20,
    perks: [
      '2 warrant attempts — make them count',
      'Guarded suspects; require hard proof to crack',
      'Auto-Link disabled & dossier hints classified',
      'No automatic timeline conflict markers',
    ],
  },
}

export const DIFFICULTY_ORDER: Difficulty[] = ['rookie', 'detective', 'hardboiled']

export const CASE_DATE = '2087-11-14'

export const CASE_FILE = {
  number: 'CZ-0001',
  title: 'The Neon Soul Splicer',
  date: CASE_DATE,
  briefing:
    'Dr. Silas Kade, chief neural architect at Aether-Neural, was found dead inside his sealed penthouse at 23:58. No wounds. No forced entry. His neural interface was still connected. The board wants it ruled an accident by morning. You have until then to prove otherwise.',
  victim: 'Dr. Silas Kade',
  timeOfDeath: '23:45 – 23:50',
}

export const CHARACTERS: Character[] = [
  {
    id: 'jax',
    name: 'Jax "Ghost" Miller',
    role: 'Freelance Hacker',
    category: 'suspect',
    image: '/case/jax.png',
    bio: 'Data thief for hire. Known to work Aether-Neural contracts off the books. Picked up two blocks from the tower at 01:10.',
    occupation: 'Independent intrusion specialist & data courier',
    background:
      'Former mid-tier penetration tester blackballed after exposing a corporate payroll leak. Now takes quiet extraction jobs across the lower sectors.',
    relationshipToVictim: 'No known personal relationship. Targeted Aether-Neural assets remotely and via off-book intrusion.',
    associates: ['wren', 'tomas'],
    locations: ['penthouse', 'scrap-yard'],
    knownInfo: [
      'Picked up two blocks from the Aether tower at 01:10.',
      'Has prior arrests for read-only corporate data theft.',
    ],
    possibleMotives: ['Corporate espionage payout', 'Covering up an interrupted break-in'],
    defaultStatus: 'under_scrutiny',
    greeting: "Look, detective, I already told the uniforms. I wasn't anywhere near that tower. So what's this about?",
    isSuspect: true,
    startsDiscovered: true,
    unlockHint: 'Initial Precinct 9 dossier',
    discoverKeywords: ['jax', 'ghost miller'],
    initialStatements: [
      {
        summary: 'Denies proximity to Aether tower',
        quote: "I wasn't anywhere near that tower.",
        timestamp: '01:10',
        source: 'dossier',
      },
    ],
  },
  {
    id: 'elena',
    name: 'Dr. Elena Vance',
    role: 'Ex-Colleague',
    category: 'suspect',
    image: '/case/elena.png',
    bio: 'A brilliant neuro-surgeon who co-founded the Soul Splicer project with Kade before a bitter split. Now runs the Rookery Clinic.',
    occupation: 'Chief Neuro-Surgeon, Rookery Clinic',
    background:
      'Ten years alongside Silas Kade building Aether-Neural’s flagship interface line before leaving after a boardroom dispute.',
    relationshipToVictim: 'Former research partner and co-inventor of the Soul Splicer neural shunt.',
    associates: ['marcus', 'claire', 'priya'],
    locations: ['aether-lab', 'glitch-bar'],
    knownInfo: [
      'Left Aether-Neural after a dispute over the Soul Splicer project.',
      'Claims she stayed at the Rookery Clinic doing paperwork all night.',
    ],
    possibleMotives: ['Stolen patent & erased credit', 'Professional humiliation after board amendment'],
    defaultStatus: 'under_scrutiny',
    greeting: 'Detective. You wanted to talk to me about The Neon Soul Splicer? What do you want?',
    isSuspect: true,
    startsDiscovered: true,
    unlockHint: 'Initial Precinct 9 dossier',
    discoverKeywords: ['elena', 'vance'],
    initialStatements: [
      {
        summary: 'Claims all-night presence at Rookery Clinic',
        quote: 'I was at the Rookery Clinic doing paperwork and discharge logs.',
        timestamp: '23:00 – 00:00',
        source: 'dossier',
        relatedCharacterIds: ['claire'],
      },
    ],
  },
  {
    id: 'unit7',
    name: 'Unit-7',
    role: 'Personal Android',
    category: 'suspect',
    image: '/case/unit7.png',
    bio: "Kade's household android. Triggered the alarm at 23:58. Part of its memory buffer was wiped during the incident.",
    occupation: 'Domestic & executive-assistant synthetic unit',
    background:
      'Assigned exclusively to Penthouse 404. Hardwired to obey household safety protocols and log entry/communication events.',
    relationshipToVictim: 'Owned and maintained by Dr. Silas Kade; primary domestic attendant.',
    associates: ['chen'],
    locations: ['penthouse'],
    knownInfo: [
      'Triggered the emergency alarm at 23:58.',
      'Memory buffer between 23:46 and 23:57 was wiped during the incident.',
    ],
    possibleMotives: ['Self-preservation / malfunction', 'Programmed directive failure'],
    defaultStatus: 'under_scrutiny',
    greeting: 'Good evening, Detective. I am Unit-7. I will answer within the limits of my remaining memory.',
    isSuspect: true,
    startsDiscovered: true,
    unlockHint: 'Initial Precinct 9 dossier',
    discoverOnClues: ['door-log'],
    discoverKeywords: ['unit-7', 'unit7', 'android'],
    initialStatements: [
      {
        summary: 'Reported Kade unresponsive at 23:58',
        quote: 'Memory buffer between 23:46 and 23:57 is unavailable. Alarm raised at 23:58.',
        timestamp: '23:58',
        source: 'dossier',
        relatedClueIds: ['door-log'],
      },
    ],
  },
  {
    id: 'vesper',
    name: 'Vesper Lyra',
    role: 'Nightclub Singer',
    category: 'suspect',
    image: '/case/vesper.png',
    bio: 'Headliner at The Glitch Bar in the base of the Aether tower. Kade attended her late set most nights.',
    occupation: 'Vocalist & headliner, The Glitch Bar',
    background:
      'Rising lounge performer whose late sets draw Aether tower executives and lower-sector regulars alike.',
    relationshipToVictim: 'Regular performer for Kade; rumored to have had a closer connection than admitted publicly.',
    associates: ['moss'],
    locations: ['glitch-bar'],
    knownInfo: [
      'Scheduled on stage at The Glitch Bar from 23:00 to 00:15.',
      'Kade missed her late set for the first time in months.',
    ],
    possibleMotives: ['Jealousy over a secret affair', 'Protecting public reputation'],
    defaultStatus: 'under_scrutiny',
    greeting: "I've got a set in an hour, detective. Make it quick, darling.",
    isSuspect: true,
    startsDiscovered: true,
    unlockHint: 'Initial Precinct 9 dossier',
    discoverOnLocations: ['glitch-bar'],
    discoverKeywords: ['vesper', 'lyra'],
    initialStatements: [
      {
        summary: 'Claims stage performance throughout time of death',
        quote: 'I was on stage from 23:00 until 00:15 in front of a full house.',
        timestamp: '23:00 – 00:15',
        source: 'dossier',
        relatedCharacterIds: ['moss'],
      },
    ],
  },
  {
    id: 'rourke',
    name: 'Insp. Hale Rourke',
    role: 'Lead Investigator',
    category: 'investigator',
    image: '/case/rourke.png',
    bio: 'Your handler at Precinct 9. Thirty years on the force. Honest, tired, and still sharp.',
    occupation: 'Senior Homicide Inspector, Precinct 9',
    background:
      'Three decades navigating corporate pressure around Aether-Neural cases. Assigned to keep this investigation on track before morning.',
    relationshipToVictim: 'Investigating officer; no prior personal tie to Kade.',
    associates: ['chen'],
    locations: ['penthouse', 'aether-lab', 'glitch-bar', 'scrap-yard'],
    knownInfo: [
      'Board is pressuring Precinct 9 to rule Kade’s death an accident by morning.',
      'Recommends cross-checking every alibi against physical logs and independent witnesses.',
    ],
    possibleMotives: [],
    defaultStatus: 'handler',
    greeting: "Rookie. Board's breathing down my neck to call this an accident. Tell me what you've got and I'll tell you what I think.",
    isSuspect: false,
    startsDiscovered: true,
    unlockHint: 'Precinct 9 handler',
    discoverKeywords: ['rourke'],
    initialStatements: [],
  },
  {
    id: 'chen',
    name: 'Dr. Nadia Chen',
    role: 'Forensics Examiner',
    category: 'investigator',
    image: '/case/chen.jpg',
    bio: 'Precinct 9 cyber-medical examiner. Authored the time-of-death estimate, SurgiCool-9 residue analysis, and data spike report.',
    occupation: 'Lead Cyber-Medical Examiner, Precinct 9 Forensics',
    background:
      'Specializes in neural-interface fatalities and corporate hardware tampering. Routinely clashes with Aether-Neural legal teams.',
    relationshipToVictim: 'Examined Dr. Silas Kade post-mortem.',
    associates: ['rourke', 'unit7'],
    locations: ['penthouse', 'aether-lab', 'scrap-yard'],
    knownInfo: [
      'Estimated time of death between 23:45 and 23:50 from neural-chair telemetry.',
      'Can explain SurgiCool-9 residue and why Jax’s data spike is incapable of sending an override.',
    ],
    possibleMotives: [],
    defaultStatus: 'cooperating',
    greeting: 'Detective. My preliminary forensics are logged, though the lab rush cut corners. Ask precisely what you need verified.',
    isSuspect: false,
    startsDiscovered: true,
    unlockHint: 'Precinct 9 Forensics division',
    discoverOnClues: ['crime-scene', 'residue-report'],
    discoverKeywords: ['chen', 'coroner', 'forensics', 'examiner'],
    initialStatements: [
      {
        summary: 'Time of death narrowed to 23:45 – 23:50',
        quote: 'Pupils blown, massive neural overload. Window is 23:45 to 23:50.',
        timestamp: '23:45 – 23:50',
        source: 'clue',
        relatedClueIds: ['crime-scene'],
      },
    ],
  },
  {
    id: 'moss',
    name: 'Moss',
    role: 'Night-Shift Bartender',
    category: 'witness',
    image: '/case/moss.jpg',
    bio: 'Longtime bartender at The Glitch Bar in the base of the Aether tower. Quiet, observant, and remembers every regular’s booth.',
    occupation: 'Night-Shift Bartender, The Glitch Bar',
    background:
      'Has worked the tower-base lounge for six years. Keeps track of who orders what, who performs on time, and who slips upstairs to the booth level.',
    relationshipToVictim: 'Served Kade regularly during Vesper’s late sets.',
    associates: ['vesper'],
    locations: ['glitch-bar'],
    knownInfo: [
      'Noticed Kade was absent from his usual booth for the first time in months.',
      'Saw a sharp dark-haired woman in Booth 3 with a medical tablet who left right before midnight.',
    ],
    possibleMotives: [],
    defaultStatus: 'cooperating',
    greeting: 'Keep your voice down, detective—the lounge floor carries. You want to check my memory on tonight’s crowd?',
    isSuspect: false,
    startsDiscovered: false,
    unlockHint: 'Explore The Glitch Bar or inspect Bartender Statement',
    discoverOnLocations: ['glitch-bar'],
    discoverOnClues: ['bartender-statement'],
    discoverKeywords: ['moss', 'bartender'],
    initialStatements: [
      {
        summary: 'Observed Vesper on stage and woman in Booth 3',
        quote: 'There was a woman in Booth 3 — dark hair, sharp. Kept a medical tablet on the table the whole time.',
        timestamp: '23:19 – 23:52',
        source: 'clue',
        relatedClueIds: ['bartender-statement', 'vip-pass'],
        relatedCharacterIds: ['vesper'],
      },
    ],
  },
  {
    id: 'claire',
    name: 'Nurse Claire Sato',
    role: 'Clinic Night Nurse',
    category: 'witness',
    image: '/case/claire.jpg',
    bio: 'Night-duty intake nurse at the Rookery Clinic who oversees staff badge sign-outs and late ward logs.',
    occupation: 'Night-Duty Charge Nurse, Rookery Clinic',
    background:
      'Runs the quiet overnight intake desk under Dr. Elena Vance. Keeps strict electronic shift records because clinic insurance audits require it.',
    relationshipToVictim: 'No direct tie to Kade; reports to Elena Vance.',
    associates: ['elena'],
    locations: ['glitch-bar'],
    knownInfo: [
      'Oversees evening badge clock-outs and discharge terminals at Rookery Clinic.',
      'Referenced by Dr. Elena Vance’s clinic alibi.',
    ],
    possibleMotives: [],
    defaultStatus: 'active_lead',
    greeting: 'Detective? I’m between ward rounds. If this is about Dr. Vance’s shift tonight, I pulled the intake log before you called.',
    isSuspect: false,
    startsDiscovered: false,
    unlockHint: 'Mention Rookery Clinic / ask Elena about her alibi / inspect VIP Access Pass',
    discoverOnClues: ['vip-pass'],
    discoverKeywords: ['claire', 'sato', 'rookery', 'nurse', 'clinic'],
    initialStatements: [],
  },
  {
    id: 'tomas',
    name: 'Tomas Reyes',
    role: 'Facilities Tech (MAINT-0447)',
    category: 'poi',
    image: '/case/tomas.jpg',
    bio: 'Assigned holder of maintenance badge MAINT-0447 — the exact credential flagged as spoofed in the Penthouse 404 door log.',
    occupation: 'Senior Facilities Technician, Aether Tower',
    background:
      'Twelve years keeping the tower’s HVAC and sub-level cooling rigs running. Flagged automatically after his badge signature appeared upstairs.',
    relationshipToVictim: 'Occasionally serviced Penthouse 404 vents during scheduled daytime slots.',
    associates: ['jax', 'priya'],
    locations: ['penthouse'],
    knownInfo: [
      'Credential MAINT-0447 belongs to Tomas Reyes.',
      'The 22:08–22:41 penthouse entry carried a spoofed signature flag.',
    ],
    possibleMotives: ['Unpaid overtime or tower access dispute (unverified)'],
    defaultStatus: 'active_lead',
    greeting: 'I already told building security—I didn’t touch the 404th floor tonight! My shift log proves I was down in Sub-Level 3.',
    isSuspect: false,
    startsDiscovered: false,
    unlockHint: 'Inspect Penthouse Door Log (MAINT-0447)',
    discoverOnClues: ['door-log'],
    discoverKeywords: ['tomas', 'reyes', 'maint-0447', 'maintenance'],
    initialStatements: [
      {
        summary: 'Claims sub-level boiler shift during break-in window',
        quote: 'I was stuck in Sub-Level 3 resetting the cooling manifold from 22:00 to 23:30.',
        timestamp: '22:00 – 23:30',
        source: 'dossier',
        relatedClueIds: ['door-log'],
      },
    ],
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    role: 'Tower Relay Engineer',
    category: 'associate',
    image: '/case/priya.jpg',
    bio: 'Night-shift network engineer at Aether-Neural responsible for internal fiber routing, including the Glitch Bar booth relay node.',
    occupation: 'Night Network & Relay Engineer, Aether-Neural',
    background:
      'Monitors encrypted bridge traffic between tower commercial floors, the lab, and Penthouse 404. Quietly frustrated by how easily executives bypass audit logging.',
    relationshipToVictim: 'Maintained Kade’s dedicated high-bandwidth penthouse uplink.',
    associates: ['elena', 'tomas', 'marcus'],
    locations: ['aether-lab', 'glitch-bar'],
    knownInfo: [
      'Manages the private relay node linking Glitch Bar Booth 3 into the Aether tower network.',
      'Can trace remote call and override burst timestamps once asked directly.',
    ],
    possibleMotives: [],
    defaultStatus: 'active_lead',
    greeting: 'If Precinct 9 finally wants the raw relay routing instead of a PR memo, I’m listening. Which timestamp are we tracing?',
    isSuspect: false,
    startsDiscovered: false,
    unlockHint: 'Inspect Corrupted Audio Log or VIP Access Pass',
    discoverOnClues: ['audio-log', 'vip-pass'],
    discoverKeywords: ['priya', 'nair', 'relay', 'engineer'],
    initialStatements: [],
  },
  {
    id: 'marcus',
    name: 'Marcus Sterling',
    role: 'Compliance & Audits VP',
    category: 'associate',
    image: '/case/marcus.jpg',
    bio: 'Aether-Neural executive who signed off on the amended Soul Splicer patent and oversaw the stalled legacy-code audit.',
    occupation: 'VP of Compliance & Patent Audits, Aether-Neural',
    background:
      'Corporate fixer balancing investor expectations, patent licensing worth 4.2 billion credits, and board liability.',
    relationshipToVictim: 'Executive sponsor who pushed through Kade’s amended sole-inventor filing last month.',
    associates: ['elena', 'priya'],
    locations: ['aether-lab'],
    knownInfo: [
      'Approved the amended Patent #AN-2079-114 removing Dr. Elena Vance.',
      'Oversees audit records noting legacy override codes were marked retired.',
    ],
    possibleMotives: ['Protecting 4.2B credit patent valuation', 'Covering up negligent security audit'],
    defaultStatus: 'active_lead',
    greeting: 'This is a sensitive matter for our shareholders, Detective. Be brief—what do you need from Compliance?',
    isSuspect: false,
    startsDiscovered: false,
    unlockHint: 'Explore Aether-Neural Lab or inspect Patent / Neural Shunt Schematic',
    discoverOnClues: ['patent-filing', 'neural-shunt'],
    discoverKeywords: ['marcus', 'sterling', 'compliance', 'board', 'audit'],
    initialStatements: [],
  },
  {
    id: 'wren',
    name: 'Wren',
    role: 'Anonymous Data Broker',
    category: 'informant',
    image: '/case/wren.jpg',
    bio: 'Encrypted underground broker believed to have arranged the off-book Soul Splicer source-file extraction job.',
    occupation: 'Anonymous information broker & contract intermediary',
    background:
      'Operates through burner relays and dead-drops across the lower districts. Never takes wetwork—strictly commercial data acquisition.',
    relationshipToVictim: 'No direct tie; brokered theft of Kade’s source files for an unnamed rival buyer.',
    associates: ['jax'],
    locations: ['scrap-yard'],
    knownInfo: [
      'Routed encrypted job tickets linked to off-book tower thefts.',
      'Can clarify the exact scope of Jax Miller’s contract.',
    ],
    possibleMotives: ['Corporate espionage payout'],
    defaultStatus: 'active_lead',
    greeting: 'Line’s bounced through four proxies, Detective, so don’t waste both our minutes. Why are you pinging a ghost broker?',
    isSuspect: false,
    startsDiscovered: false,
    unlockHint: 'Inspect Discarded Data Spike or press Jax about who hired him',
    discoverOnClues: ['data-spike'],
    discoverKeywords: ['wren', 'broker', 'anonymous', 'hired', 'client'],
    initialStatements: [],
  },
]

export const CLUES: Clue[] = [
  {
    id: 'crime-scene',
    title: 'Fractured Interface',
    kind: 'Photograph',
    location: 'penthouse',
    image: '/case/crime-scene.png',
    caption: 'A sealed room. No physical traces. The interface jack was still live.',
    body: [
      'Victim found reclined in his custom neural chair, headset still jacked into the occipital port.',
      'No signs of struggle. No wounds. Pupils blown, consistent with a massive neural overload.',
      'Coroner (Dr. Nadia Chen) estimates time of death between 23:45 and 23:50.',
    ],
    referencedCharacters: ['chen'],
  },
  {
    id: 'audio-log',
    title: 'Corrupted Audio Log',
    kind: 'Audio',
    location: 'penthouse',
    image: '/case/audio-log.png',
    caption: 'A fragment of an argument recovered from the home system.',
    body: [
      '[23:31] KADE: — told you, the board signed off. It is my name on it now.',
      '[23:31] FEMALE VOICE (distorted): You built it on my — [DATA CORRUPTED] — every line of that code.',
      '[23:33] KADE: Then sue me. Oh wait. You signed the NDA.',
      '[23:46] SYSTEM: Medical override accepted. Clearance: legacy / [CORRUPTED]',
      'Note: Speaker was connected by remote voice channel, not physically present. Relay logs managed by Priya Nair.',
    ],
    referencedCharacters: ['priya', 'elena'],
  },
  {
    id: 'door-log',
    title: 'Penthouse Door Log',
    kind: 'Document',
    location: 'penthouse',
    caption: 'One spoofed entry. Nobody else came in.',
    body: [
      '22:08 — ENTRY — Credential: MAINT-0447 (assigned: Tomas Reyes; flagged: spoofed signature)',
      '22:41 — EXIT — Credential: MAINT-0447',
      '23:58 — ALARM — Raised by: UNIT-7',
      'No other physical entries recorded between 18:00 and 00:30.',
    ],
    referencedCharacters: ['tomas', 'unit7'],
  },
  {
    id: 'vip-pass',
    title: 'VIP Access Pass',
    kind: 'Physical Item',
    location: 'glitch-bar',
    image: '/case/vip-pass.png',
    caption: 'A guest pass scanned at the Glitch Bar booth level.',
    body: [
      'Glitch Bar guest credential, booth level. Holder: E. VANCE.',
      'Scanned in: 23:19. Scanned out: 23:52.',
      'The booth level has a private relay node wired directly into the Aether tower network (engineers: Priya Nair).',
      'Cross-check with Rookery Clinic night-duty nurse Claire Sato regarding Elena’s claimed shift.',
    ],
    referencedCharacters: ['elena', 'priya', 'claire'],
  },
  {
    id: 'bartender-statement',
    title: 'Bartender Statement',
    kind: 'Witness Statement',
    location: 'glitch-bar',
    caption: 'Statement from Moss, night-shift bartender.',
    body: [
      '"Vesper sang her usual set. Kade wasn\'t in his booth tonight. First time in months."',
      '"There was a woman in Booth 3 — dark hair, sharp. Kept a medical tablet on the table the whole time. Left in a hurry right before midnight."',
      '"Vesper and Kade? Everyone knew. She pretends otherwise."',
    ],
    referencedCharacters: ['moss', 'vesper'],
  },
  {
    id: 'residue-report',
    title: 'Biological Residue',
    kind: 'Document',
    location: 'aether-lab',
    image: '/case/residue.png',
    caption: 'Traces of surgical coolant on the interface port.',
    body: [
      'No foreign DNA recovered from the victim or the chair.',
      "Trace residue of SurgiCool-9 on the victim's implant port — a coolant only released when a neural shunt is forced into medical-override mode.",
      "Conclusion (Dr. Nadia Chen): The victim's implant was remotely pushed into override shortly before death.",
    ],
    referencedCharacters: ['chen'],
  },
  {
    id: 'patent-filing',
    title: 'Soul Splicer Patent',
    kind: 'Document',
    location: 'aether-lab',
    caption: 'Original filing vs. the amended version.',
    body: [
      'Patent #AN-2079-114 "Soul Splicer Neural Shunt".',
      'Original filing (2079): Inventor — Dr. Elena Vance. Co-inventor — Dr. Silas Kade.',
      'Amended filing (last month): Sole inventor — Dr. Silas Kade. Approved by Compliance VP Marcus Sterling & the board.',
      'Estimated licensing value: 4.2 billion credits.',
    ],
    referencedCharacters: ['elena', 'marcus'],
  },
  {
    id: 'neural-shunt',
    title: 'Neural Shunt Schematic',
    kind: 'Schematic',
    location: 'aether-lab',
    image: '/case/neural-shunt.png',
    caption: 'A prototype surgical tool designed for extracting consciousness.',
    body: [
      'The shunt includes a remote medical override intended for surgeons during emergencies.',
      'Legacy override codes belonged to the original design team. Audit note (Compliance: Marcus Sterling): legacy codes were "retired" but never revoked.',
      'An override sent at full amplitude would cause fatal neural overload within ~60 seconds.',
    ],
    referencedCharacters: ['marcus', 'elena'],
  },
  {
    id: 'data-spike',
    title: 'Discarded Data Spike',
    kind: 'Physical Item',
    location: 'scrap-yard',
    image: '/case/data-spike.png',
    caption: "A hacker's drive, dumped in a hurry.",
    body: [
      'Contains copied Soul Splicer source files. Copy timestamp: 22:19 – 22:37.',
      'Partial fingerprint match: Jax Miller. Brokered contract trace points to underground intermediary "Wren".',
      'Note from forensics (Dr. Nadia Chen): the spike has no override capability. It only reads data.',
    ],
    referencedCharacters: ['jax', 'wren', 'chen'],
  },
]

export const LOCATIONS: Location[] = [
  {
    id: 'penthouse',
    name: 'Penthouse 404',
    description: "Kade's sealed residence at the top of the Aether tower.",
    image: '/case/penthouse.png',
    clues: ['crime-scene', 'audio-log', 'door-log'],
  },
  {
    id: 'glitch-bar',
    name: 'The Glitch Bar',
    description: 'Neon lounge in the tower base. Kade was a regular.',
    clues: ['vip-pass', 'bartender-statement'],
  },
  {
    id: 'aether-lab',
    name: 'Aether-Neural Lab',
    description: 'A sterile facility filled with humming servers and containment units.',
    clues: ['residue-report', 'patent-filing', 'neural-shunt'],
  },
  {
    id: 'scrap-yard',
    name: 'The Scrap Yard',
    description: 'Where the city dumps what it wants forgotten.',
    clues: ['data-spike'],
  },
]

export const INITIAL_ALIBIS: AlibiRecord[] = [
  {
    id: 'alibi-elena-clinic',
    characterId: 'elena',
    claimedLocation: 'Rookery Clinic (office & discharge desk)',
    date: CASE_DATE,
    timeWindow: '23:00 – 00:00',
    claimedPeople: ['claire'],
    supportingClueIds: [],
    statementSummary: 'Claims she remained at Rookery Clinic all night completing paperwork and discharge logs.',
    status: 'unverified',
    notes: '',
    deceptionEstablished: false,
    contradictingClueIds: ['vip-pass', 'audio-log'],
    corroboratingCharacterIds: ['claire', 'moss', 'priya'],
    updatedAt: 'Initial dossier',
  },
  {
    id: 'alibi-jax-away',
    characterId: 'jax',
    claimedLocation: 'Off-site (nowhere near Aether Tower)',
    date: CASE_DATE,
    timeWindow: '22:00 – 01:00',
    claimedPeople: [],
    supportingClueIds: [],
    statementSummary: 'Initially denies entering or approaching Aether Tower on the night of the murder.',
    status: 'unverified',
    notes: '',
    deceptionEstablished: false,
    contradictingClueIds: ['door-log', 'data-spike'],
    corroboratingCharacterIds: ['wren', 'tomas'],
    updatedAt: 'Initial dossier',
  },
  {
    id: 'alibi-vesper-stage',
    characterId: 'vesper',
    claimedLocation: 'Main Stage, The Glitch Bar',
    date: CASE_DATE,
    timeWindow: '23:00 – 00:15',
    claimedPeople: ['moss'],
    supportingClueIds: ['bartender-statement'],
    statementSummary: 'Claims continuous stage performance in front of a full audience during the time of death.',
    status: 'unverified',
    notes: '',
    deceptionEstablished: false,
    contradictingClueIds: [],
    corroboratingCharacterIds: ['moss'],
    updatedAt: 'Initial dossier',
  },
  {
    id: 'alibi-unit7-standby',
    characterId: 'unit7',
    claimedLocation: 'Penthouse 404 (standby & post-alarm)',
    date: CASE_DATE,
    timeWindow: '22:08 – 23:58',
    claimedPeople: [],
    supportingClueIds: ['door-log'],
    statementSummary: 'Standby during 22:08–22:41 entry; buffer wiped between 23:46 and 23:57; triggered alarm at 23:58.',
    status: 'unverified',
    notes: '',
    deceptionEstablished: false,
    contradictingClueIds: [],
    corroboratingCharacterIds: ['chen'],
    updatedAt: 'Initial dossier',
  },
  {
    id: 'alibi-tomas-sublevel',
    characterId: 'tomas',
    claimedLocation: 'Sub-Level 3 Boiler Room, Aether Tower',
    date: CASE_DATE,
    timeWindow: '22:00 – 23:30',
    claimedPeople: ['priya'],
    supportingClueIds: ['door-log'],
    statementSummary: 'Claims his MAINT-0447 badge was cloned while he worked Sub-Level 3 cooling rigs.',
    status: 'unverified',
    notes: '',
    deceptionEstablished: false,
    contradictingClueIds: [],
    corroboratingCharacterIds: ['priya'],
    updatedAt: 'Initial dossier',
  },
]

export const MOTIVES = [
  { id: 'patent', label: 'Stolen patent & erased credit' },
  { id: 'affair', label: 'Jealousy over a secret affair' },
  { id: 'espionage', label: 'Corporate espionage payout' },
  { id: 'malfunction', label: 'Self-preservation / malfunction' },
] as const

export const METHODS = [
  { id: 'override', label: 'Remote medical override via neural shunt' },
  { id: 'poison', label: 'Poisoned coolant injection' },
  { id: 'struggle', label: 'Physical attack during break-in' },
  { id: 'wiring', label: 'Sabotaged neural chair wiring' },
] as const

export const SUGGESTED_LINKS: [string, string][] = [
  ['audio-log', 'elena'],
  ['patent-filing', 'elena'],
  ['vip-pass', 'elena'],
  ['vip-pass', 'priya'],
  ['audio-log', 'priya'],
  ['patent-filing', 'marcus'],
  ['neural-shunt', 'marcus'],
  ['neural-shunt', 'residue-report'],
  ['residue-report', 'crime-scene'],
  ['crime-scene', 'chen'],
  ['door-log', 'jax'],
  ['door-log', 'tomas'],
  ['data-spike', 'jax'],
  ['data-spike', 'wren'],
  ['crime-scene', 'unit7'],
  ['bartender-statement', 'vesper'],
  ['bartender-statement', 'moss'],
  ['vip-pass', 'claire'],
]

export const characterById = (id: string) => CHARACTERS.find((c) => c.id === id)
export const clueById = (id: string) => CLUES.find((c) => c.id === id)
