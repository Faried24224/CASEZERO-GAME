import type {
  AlibiStatus,
  CharacterCategory,
  Difficulty,
  InvestigationStatus,
} from '@/lib/case-data'
import type { TapeAcousticProfile } from '@/lib/audio/tape-fx'
import type { VoiceProfile } from '@/lib/audio/types'

export type CaseKey =
  | 'cz-0001'
  | 'cz-0002'
  | 'cz-0003'
  | 'cz-0004'
  | 'cz-0005'
  | 'cz-0006'
  | 'cz-0007'
  | 'cz-0008'
  | 'cz-0009'
  | 'cz-0010'
  | 'cz-0011'
  | 'cz-0012'
  | 'cz-0013'
  | 'cz-0014'
  | 'cz-0015'
  | 'cz-0016'
  | 'cz-0017'
  | 'cz-0018'
  | 'cz-0019'
  | 'cz-0020'

export type EvidenceReliability = 'Unverified' | 'Partially verified' | 'Verified' | 'Corroborated' | 'Disputed'

export type GenericStatement = {
  id: string
  characterId: string
  summary: string
  quote: string
  timestamp: string
  source: 'dossier' | 'clue' | 'interrogation'
  relatedClueIds?: string[]
  relatedCharacterIds?: string[]
  flaggedContradiction?: boolean
}

export type GenericAlibi = {
  id: string
  characterId: string
  claimedLocation: string
  date: string
  timeWindow: string
  claimedPeople: string[]
  supportingClueIds: string[]
  statementSummary: string
  status: AlibiStatus
  notes: string
  deceptionEstablished: boolean
  contradictingClueIds: string[]
  corroboratingCharacterIds: string[]
  updatedAt: string
}

export type GenericCharacter = {
  id: string
  name: string
  age?: number
  role: string
  category: CharacterCategory
  image: string
  bio: string
  occupation: string
  appearance?: string
  personality?: string
  background: string
  relationshipToVictim: string
  associates: string[]
  locations: string[]
  knownInfo: string[]
  possibleMotives: string[]
  defaultStatus: InvestigationStatus
  greeting: string
  isSuspect: boolean
  startsDiscovered: boolean
  unlockHint: string
  discoverOnClues?: string[]
  discoverOnLocations?: string[]
  discoverKeywords?: string[]
  initialStatements: Omit<GenericStatement, 'id' | 'characterId'>[]
}

export type AudioForensicsMeta = {
  tapeLabel: string
  durationLabel: string
  acousticProfile?: TapeAcousticProfile
  normalTranscript: string[]
  /** Optional reversed-audio / backmasking lines uncovered when playing in reverse */
  reversedTranscript?: string[]
  /** Optional scrambled carrier segments that the player can reassemble */
  fragments?: {
    id: string
    label: string
    scrambled: string
    reconstructed: string
  }[]
  /** Deliberately ambiguous forensic telemetry — never an infallible verdict */
  authenticitySignals: {
    label: string
    reading: string
    tone: 'neutral' | 'warn'
  }[]
  disclaimer: string
}

export type GenericClue = {
  id: string
  code?: string
  title: string
  kind: 'Photograph' | 'Audio' | 'Document' | 'Witness Statement' | 'Physical Item' | 'Schematic'
  location: string
  source?: string
  reliability?: EvidenceReliability
  relevance?: string
  image?: string
  caption: string
  body: string[]
  referencedCharacters?: string[]
  audioForensics?: AudioForensicsMeta
  forensicCrossCheck?: {
    actionLabel: string
    requiresClueId: string
    lockedText: string
    resolvedText: string
    unlockCharacterId?: string
    targetCorroborateClueId?: string
  }
}

export type GenericLocation = {
  id: string
  name: string
  description: string
  image?: string
  clues: string[]
}

export type LocationRequirement = {
  requiredClues: string[]
  lockedReason: string
}

export type InvestigationStage = {
  stage: number
  title: string
  description: string
  unlockHint: string
  requiredClues?: string[]
  requiredAnyClues?: string[]
  requiredLocations?: string[]
  minInterviewed?: number
  minInspected?: number
}

export type ConnectionFeedbackRule = {
  pair: [string, string]
  verdict: 'corroborates' | 'contradicts' | 'leads_to' | 'suspected' | 'disputed' | 'disproven'
  message: string
  corroborationTargets?: string[]
}

export type TimelineEvidencePin = {
  id: string
  time: string
  startMin: number
  endMin: number
  label: string
  clueId: string
  accent?: boolean
}

export type TimelineConfig = {
  startMin: number
  totalMin: number
  ticks: string[]
  evidencePins: TimelineEvidencePin[]
}

export type VerdictOption = {
  id: string
  label: string
}

export type ExtraVerdictField = {
  name: string
  label: string
  placeholder: string
  options: VerdictOption[]
}

export type VerdictFieldLabels = {
  accused: string
  motive: string
  method: string
  accusedPlaceholder: string
  motivePlaceholder: string
  methodPlaceholder: string
}

export type TruthTimelineEntry = {
  time: string
  text: string
}

export type GenericCaseBundle = {
  id: CaseKey
  number: string
  title: string
  date: string
  tagline: string
  briefing: string
  anonymousMessage?: string
  victimLabel: string
  victimValue: string
  timeLabel: string
  timeValue: string
  relationshipHeading: string
  coverImage: string
  starterLocationId: string
  rookieExtraLocations: string[]
  initialBoardCharacters: string[]
  characters: GenericCharacter[]
  clues: GenericClue[]
  locations: GenericLocation[]
  locationRequirements?: Record<string, LocationRequirement>
  stages?: InvestigationStage[]
  connectionFeedback?: ConnectionFeedbackRule[]
  initialAlibis: GenericAlibi[]
  motives: VerdictOption[]
  methods: VerdictOption[]
  extraVerdictFields?: ExtraVerdictField[]
  verdictLabels: VerdictFieldLabels
  suggestedLinks: [string, string][]
  defaultPositions: Record<string, { x: number; y: number }>
  timeline: TimelineConfig
  truthTimeline: TruthTimelineEntry[]
  keyAlibiChecks: {
    characterId: string
    label: string
    expected: AlibiStatus[]
  }[]
  voiceProfiles: Record<string, VoiceProfile>
  /** Optional Case-specific subtitle note for difficulty perks */
  rookieExtraLocationLabel: string
}

export type DiscoveryMemoryPayload = {
  playerName?: string
  playerAge?: number
  difficulty: Difficulty
  discoveredClueTitles: string[]
  inspectedClueTitles: string[]
  corroboratedClueTitles?: string[]
  presentedToYouTitles: string[]
  presentedElsewhere: string[]
  interviewedCharacterNames: string[]
  unlockedCharacterNames: string[]
  alibiSummaries: string[]
  flaggedStatements: string[]
}
