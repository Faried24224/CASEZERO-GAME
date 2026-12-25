'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import {
  DIFFICULTY_CONFIG,
  type AlibiStatus,
  type Difficulty,
  type InvestigationStatus,
  type PlayerProfile,
} from '@/lib/case-data'
import { getCaseBundle, isValidCaseKey } from '@/lib/cases'
import type {
  CaseKey,
  GenericAlibi,
  GenericCaseBundle,
  GenericCharacter,
  GenericClue,
  GenericStatement,
} from '@/lib/cases/types'
import {
  emptyCareerRecord,
  loadCareerRecord,
  saveSolvedCase,
  type CareerRecord,
  type SolvedCaseRecord,
} from '@/lib/cases/registry'
import {
  computeInspectorHint,
  getTodayKey,
  loadDailyHintState,
  saveDailyHintState,
  type DailyHintRecord,
} from '@/lib/cases/hint-engine'

export type BoardItem = { id: string; type: 'clue' | 'character'; x: number; y: number }
export type BoardLink = { from: string; to: string }
export type PresentedEvidenceEntry = { characterId: string; clueId: string }

export const BOARD_WIDTH = 1280
export const BOARD_HEIGHT = 820

const PROFILE_STORAGE_KEY = 'casezero:profile:v1'
const ACTIVE_CASE_STORAGE_KEY = 'casezero:active-case:v1'

function stateStorageKey(caseKey: CaseKey): string {
  return caseKey === 'cz-0001' ? 'casezero:state:v1' : `casezero:state:${caseKey}:v1`
}

type PersistedSlice = {
  accepted: boolean
  playerProfile: PlayerProfile | null
  explored: string[]
  inspectedClues: string[]
  interviewedCharacters: string[]
  presentedEvidence: PresentedEvidenceEntry[]
  discoveredCharacters: string[]
  characterStatuses: Partial<Record<string, InvestigationStatus>>
  statements: GenericStatement[]
  alibis: GenericAlibi[]
  board: BoardItem[]
  links: BoardLink[]
  showGrid: boolean
  warrantAttempts: number
  caseId: number
}

type State = PersistedSlice & {
  caseKey: CaseKey
  linkMode: boolean
  linkSource: string | null
  activeChat: string | null
  openClue: string | null
  dossierOpen: boolean
  dossierCharacterId: string | null
  alibiBoardOpen: boolean
  notebookOpen: boolean
  briefingOpen: boolean
  hintModalOpen: boolean
  helpOpen: boolean
  showTitle: boolean
  dailyHint: DailyHintRecord
  career: CareerRecord
  discoveryNotice: string | null
}

type Action =
  | { type: 'switchCase'; caseKey: CaseKey; hydrated?: Partial<PersistedSlice>; showIntro?: boolean; showBriefing?: boolean }
  | { type: 'hydrate'; data: Partial<PersistedSlice> }
  | { type: 'hydrateProfile'; profile: PlayerProfile | null }
  | { type: 'hydrateCareer'; career: CareerRecord }
  | { type: 'hydrateDailyHint'; hint: DailyHintRecord }
  | { type: 'recordSolvedCase'; record: SolvedCaseRecord }
  | { type: 'startFromTitle' }
  | { type: 'resumeFromTitle' }
  | { type: 'openTitle' }
  | { type: 'setHelpOpen'; open: boolean }
  | { type: 'accept'; profile: PlayerProfile; caseKey?: CaseKey }
  | { type: 'openCaseSelector' }
  | { type: 'setBriefingOpen'; open: boolean }
  | { type: 'setHintModalOpen'; open: boolean }
  | { type: 'setDailyHint'; hint: DailyHintRecord }
  | { type: 'explore'; location: string }
  | { type: 'recordInterview'; id: string }
  | { type: 'recordPresentedEvidence'; characterId: string; clueId: string }
  | { type: 'incrementWarrantAttempt' }
  | { type: 'setNotebookOpen'; open: boolean }
  | { type: 'discoverCharacter'; id: string; reason?: string }
  | { type: 'discoverFromText'; text: string }
  | { type: 'setCharacterStatus'; id: string; status: InvestigationStatus }
  | { type: 'addStatement'; statement: Omit<GenericStatement, 'id'> }
  | { type: 'toggleStatementFlag'; id: string }
  | { type: 'updateAlibi'; id: string; patch: Partial<Omit<GenericAlibi, 'id' | 'characterId'>> }
  | { type: 'addAlibi'; alibi: Omit<GenericAlibi, 'id' | 'updatedAt'> }
  | { type: 'pin'; id: string }
  | { type: 'move'; id: string; x: number; y: number }
  | { type: 'toggleLinkMode' }
  | { type: 'pick'; id: string }
  | { type: 'autoLink' }
  | { type: 'clearLinks' }
  | { type: 'toggleGrid' }
  | { type: 'openChat'; id: string | null }
  | { type: 'openClue'; id: string | null }
  | { type: 'openDossier'; id?: string | null }
  | { type: 'closeDossier' }
  | { type: 'setAlibiBoardOpen'; open: boolean }
  | { type: 'clearNotice' }
  | { type: 'resetView' }
  | { type: 'newCase' }

const pos = (bundle: GenericCaseBundle, id: string) => bundle.defaultPositions[id] ?? { x: 500, y: 300 }

const clueItems = (bundle: GenericCaseBundle, locationId: string): BoardItem[] =>
  (bundle.locations.find((l) => l.id === locationId)?.clues ?? []).map((id) => ({
    id,
    type: 'clue' as const,
    ...pos(bundle, id),
  }))

function seedStatementsFor(bundle: GenericCaseBundle, characterIds: string[]): GenericStatement[] {
  const records: GenericStatement[] = []
  for (const id of characterIds) {
    const ch = bundle.characters.find((c) => c.id === id)
    if (!ch) continue
    ch.initialStatements.forEach((s, i) => {
      records.push({
        ...s,
        id: `stmt-seed-${bundle.id}-${id}-${i}`,
        characterId: id,
      })
    })
  }
  return records
}

function addMissingSeedStatements(
  bundle: GenericCaseBundle,
  existing: GenericStatement[],
  characterIds: string[],
): GenericStatement[] {
  const existingIds = new Set(existing.map((s) => s.id))
  const additions = seedStatementsFor(bundle, characterIds).filter((s) => !existingIds.has(s.id))
  return additions.length ? [...existing, ...additions] : existing
}

function initialStateForCase(
  caseKey: CaseKey,
  caseId = 0,
  preservedProfile: PlayerProfile | null = null,
  preservedCareer: CareerRecord = emptyCareerRecord(),
): State {
  const bundle = getCaseBundle(caseKey)
  const starterCharacters = bundle.characters.filter((c) => c.startsDiscovered).map((c) => c.id)
  return {
    caseKey,
    accepted: false,
    playerProfile: preservedProfile,
    explored: [bundle.starterLocationId],
    inspectedClues: [],
    interviewedCharacters: [],
    presentedEvidence: [],
    discoveredCharacters: starterCharacters,
    characterStatuses: {},
    statements: seedStatementsFor(bundle, starterCharacters),
    alibis: bundle.initialAlibis.map((a) => ({ ...a })),
    board: [
      ...clueItems(bundle, bundle.starterLocationId),
      ...bundle.initialBoardCharacters.map((id) => ({ id, type: 'character' as const, ...pos(bundle, id) })),
    ],
    links: [],
    linkMode: false,
    linkSource: null,
    activeChat: null,
    openClue: null,
    dossierOpen: false,
    dossierCharacterId: null,
    alibiBoardOpen: false,
    notebookOpen: false,
    briefingOpen: false,
    hintModalOpen: false,
    helpOpen: false,
    showTitle: true,
    dailyHint: { date: getTodayKey(), used: false, hintText: null, caseKey: null },
    career: preservedCareer,
    discoveryNotice: null,
    showGrid: true,
    warrantAttempts: 0,
    caseId,
  }
}

const sameLink = (a: BoardLink, b: BoardLink) =>
  (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from)

function unlockCharacters(
  state: State,
  bundle: GenericCaseBundle,
  ids: string[],
  reason: string,
): { discoveredCharacters: string[]; statements: GenericStatement[]; discoveryNotice: string | null } {
  const set = new Set(state.discoveredCharacters)
  const newlyUnlocked: string[] = []
  for (const id of ids) {
    if (!set.has(id) && bundle.characters.some((c) => c.id === id)) {
      set.add(id)
      newlyUnlocked.push(id)
    }
  }
  if (newlyUnlocked.length === 0) {
    return {
      discoveredCharacters: state.discoveredCharacters,
      statements: state.statements,
      discoveryNotice: state.discoveryNotice,
    }
  }
  const names = newlyUnlocked.map((id) => bundle.characters.find((c) => c.id === id)?.name ?? id).join(', ')
  const discoveredCharacters = Array.from(set)
  return {
    discoveredCharacters,
    statements: addMissingSeedStatements(bundle, state.statements, newlyUnlocked),
    discoveryNotice: `New dossier unlocked: ${names} (${reason})`,
  }
}

function hydrateState(base: State, data: Partial<PersistedSlice>): State {
  const bundle = getCaseBundle(base.caseKey)
  const validChars = new Set(bundle.characters.map((c) => c.id))
  const validLocs = new Set(bundle.locations.map((l) => l.id))
  const validClues = new Set(bundle.clues.map((c) => c.id))
  const starterChars = bundle.characters.filter((c) => c.startsDiscovered).map((c) => c.id)

  const mergedChars = Array.from(
    new Set([
      ...starterChars,
      ...(Array.isArray(data.discoveredCharacters)
        ? data.discoveredCharacters.filter((id): id is string => typeof id === 'string' && validChars.has(id))
        : []),
    ]),
  )

  const explored =
    Array.isArray(data.explored) && data.explored.length > 0
      ? Array.from(
          new Set([
            bundle.starterLocationId,
            ...data.explored.filter((l): l is string => typeof l === 'string' && validLocs.has(l)),
          ]),
        )
      : base.explored

  const inspectedClues = Array.isArray(data.inspectedClues)
    ? data.inspectedClues.filter((c): c is string => typeof c === 'string' && validClues.has(c))
    : base.inspectedClues

  const board = Array.isArray(data.board) && data.board.length > 0 ? data.board : base.board
  const links = Array.isArray(data.links) ? data.links : base.links
  const statements = Array.isArray(data.statements)
    ? addMissingSeedStatements(bundle, data.statements, mergedChars)
    : addMissingSeedStatements(bundle, base.statements, mergedChars)
  const alibis = Array.isArray(data.alibis) && data.alibis.length > 0 ? data.alibis : base.alibis

  const validDifficulties = new Set<Difficulty>(['rookie', 'detective', 'hardboiled'])
  const rawProfile = data.playerProfile
  const playerProfile: PlayerProfile | null =
    rawProfile &&
    typeof rawProfile.name === 'string' &&
    rawProfile.name.trim().length > 0 &&
    typeof rawProfile.age === 'number' &&
    Number.isFinite(rawProfile.age) &&
    rawProfile.age >= 13 &&
    rawProfile.age <= 120 &&
    validDifficulties.has(rawProfile.difficulty)
      ? {
          name: rawProfile.name.trim().slice(0, 32),
          age: Math.round(rawProfile.age),
          difficulty: rawProfile.difficulty,
        }
      : base.playerProfile

  const interviewedCharacters = Array.isArray(data.interviewedCharacters)
    ? Array.from(new Set(data.interviewedCharacters.filter((id): id is string => typeof id === 'string' && validChars.has(id))))
    : base.interviewedCharacters

  const presentedEvidence = Array.isArray(data.presentedEvidence)
    ? data.presentedEvidence.filter(
        (e): e is PresentedEvidenceEntry =>
          !!e && validChars.has(e.characterId) && validClues.has(e.clueId),
      )
    : base.presentedEvidence

  return {
    ...base,
    accepted: typeof data.accepted === 'boolean' ? data.accepted : base.accepted,
    playerProfile,
    explored,
    inspectedClues,
    interviewedCharacters,
    presentedEvidence,
    discoveredCharacters: mergedChars,
    characterStatuses: data.characterStatuses ?? base.characterStatuses,
    statements,
    alibis,
    board,
    links,
    showGrid: typeof data.showGrid === 'boolean' ? data.showGrid : base.showGrid,
    warrantAttempts:
      typeof data.warrantAttempts === 'number' && Number.isFinite(data.warrantAttempts) && data.warrantAttempts >= 0
        ? Math.floor(data.warrantAttempts)
        : base.warrantAttempts,
    caseId: typeof data.caseId === 'number' ? data.caseId : base.caseId,
  }
}

function readStoredSlice(caseKey: CaseKey): Partial<PersistedSlice> | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    const raw = window.localStorage.getItem(stateStorageKey(caseKey))
    if (!raw) return undefined
    return JSON.parse(raw) as Partial<PersistedSlice>
  } catch {
    return undefined
  }
}

function readStoredProfile(): PlayerProfile | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<PlayerProfile>
    const valid = new Set<Difficulty>(['rookie', 'detective', 'hardboiled'])
    if (
      typeof p.name === 'string' &&
      p.name.trim().length > 0 &&
      typeof p.age === 'number' &&
      Number.isFinite(p.age) &&
      p.age >= 13 &&
      p.age <= 120 &&
      p.difficulty &&
      valid.has(p.difficulty)
    ) {
      return { name: p.name.trim().slice(0, 32), age: Math.round(p.age), difficulty: p.difficulty }
    }
    return null
  } catch {
    return null
  }
}

function saveStoredProfile(profile: PlayerProfile) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // ignore
  }
}

function applyDifficultyStarter(state: State, bundle: GenericCaseBundle, difficulty: Difficulty): State {
  const extras = difficulty === 'rookie' ? bundle.rookieExtraLocations.filter((l) => !state.explored.includes(l)) : []
  if (extras.length === 0) return state
  const existingBoardIds = new Set(state.board.map((b) => b.id))
  const addedClues = extras.flatMap((loc) => clueItems(bundle, loc).filter((i) => !existingBoardIds.has(i.id)))
  const toUnlock = bundle.characters
    .filter((c) => c.discoverOnLocations?.some((loc) => extras.includes(loc)))
    .map((c) => c.id)
  const unlocked = unlockCharacters(state, bundle, toUnlock, `${DIFFICULTY_CONFIG[difficulty].label} briefing`)
  return {
    ...state,
    explored: [...state.explored, ...extras],
    board: [...state.board, ...addedClues],
    ...unlocked,
  }
}

function reducer(state: State, action: Action): State {
  const bundle = getCaseBundle(state.caseKey)

  switch (action.type) {
    case 'switchCase': {
      const targetBundle = getCaseBundle(action.caseKey)
      const fresh = initialStateForCase(action.caseKey, state.caseId + 1, state.playerProfile, state.career)
      const hydrated = action.hydrated ? hydrateState(fresh, action.hydrated) : fresh
      const profile = state.playerProfile ?? hydrated.playerProfile
      const nextState: State = {
        ...hydrated,
        accepted: action.showIntro ? false : action.showBriefing ? true : hydrated.accepted,
        briefingOpen: Boolean(action.showBriefing),
        showTitle: state.showTitle && !action.showIntro && !action.showBriefing,
        dailyHint: state.dailyHint,
        playerProfile: profile,
      }
      return action.showBriefing
        ? applyDifficultyStarter(nextState, targetBundle, profile?.difficulty ?? 'detective')
        : nextState
    }
    case 'startFromTitle':
      return {
        ...state,
        showTitle: false,
        accepted: false,
        briefingOpen: false,
        helpOpen: false,
      }
    case 'resumeFromTitle':
      return {
        ...state,
        showTitle: false,
        helpOpen: false,
      }
    case 'openTitle':
      return {
        ...state,
        showTitle: true,
        activeChat: null,
        openClue: null,
        dossierOpen: false,
        alibiBoardOpen: false,
        notebookOpen: false,
        hintModalOpen: false,
        helpOpen: false,
      }
    case 'setHelpOpen':
      return { ...state, helpOpen: action.open }
    case 'hydrate':
      return hydrateState(state, action.data)
    case 'hydrateProfile':
      return action.profile ? { ...state, playerProfile: action.profile } : state
    case 'hydrateCareer':
      return { ...state, career: action.career }
    case 'hydrateDailyHint':
      return { ...state, dailyHint: action.hint }
    case 'setDailyHint':
      return { ...state, dailyHint: action.hint }
    case 'recordSolvedCase':
      return { ...state, career: saveSolvedCase(action.record) }
    case 'openCaseSelector':
      return {
        ...state,
        accepted: false,
        briefingOpen: false,
        hintModalOpen: false,
        activeChat: null,
        openClue: null,
        dossierOpen: false,
        alibiBoardOpen: false,
        notebookOpen: false,
      }
    case 'setBriefingOpen':
      return { ...state, briefingOpen: action.open }
    case 'setHintModalOpen':
      return { ...state, hintModalOpen: action.open }
    case 'setNotebookOpen':
      return { ...state, notebookOpen: action.open }
    case 'accept': {
      saveStoredProfile(action.profile)
      const targetKey = action.caseKey ?? state.caseKey
      if (targetKey !== state.caseKey) {
        const stored = readStoredSlice(targetKey)
        const targetBundle = getCaseBundle(targetKey)
        const fresh = initialStateForCase(targetKey, state.caseId + 1, action.profile, state.career)
        const base = stored ? hydrateState(fresh, stored) : fresh
        return applyDifficultyStarter(
          {
            ...base,
            showTitle: false,
            accepted: true,
            briefingOpen: true,
            dailyHint: state.dailyHint,
            playerProfile: action.profile,
          },
          targetBundle,
          action.profile.difficulty,
        )
      }
      return applyDifficultyStarter(
        { ...state, showTitle: false, accepted: true, briefingOpen: true, playerProfile: action.profile },
        bundle,
        action.profile.difficulty,
      )
    }
    case 'recordInterview':
      if (state.interviewedCharacters.includes(action.id)) return state
      return { ...state, interviewedCharacters: [...state.interviewedCharacters, action.id] }
    case 'recordPresentedEvidence': {
      const exists = state.presentedEvidence.some(
        (e) => e.characterId === action.characterId && e.clueId === action.clueId,
      )
      if (exists) return state
      return {
        ...state,
        presentedEvidence: [
          ...state.presentedEvidence,
          { characterId: action.characterId, clueId: action.clueId },
        ],
      }
    }
    case 'incrementWarrantAttempt':
      return { ...state, warrantAttempts: state.warrantAttempts + 1 }
    case 'explore': {
      if (state.explored.includes(action.location)) return state
      const req = bundle.locationRequirements?.[action.location]
      if (req) {
        const currentDiscovered = bundle.locations
          .filter((l) => state.explored.includes(l.id))
          .flatMap((l) => l.clues)
        const hasAll = req.requiredClues.every((cid) => currentDiscovered.includes(cid))
        if (!hasAll) {
          return {
            ...state,
            discoveryNotice: req.lockedReason,
          }
        }
      }
      const existing = new Set(state.board.map((b) => b.id))
      const locName = bundle.locations.find((l) => l.id === action.location)?.name ?? action.location
      const toUnlock = bundle.characters.filter((c) => c.discoverOnLocations?.includes(action.location)).map((c) => c.id)
      const unlocked = unlockCharacters(state, bundle, toUnlock, `Exploring ${locName}`)
      return {
        ...state,
        explored: [...state.explored, action.location],
        board: [...state.board, ...clueItems(bundle, action.location).filter((i) => !existing.has(i.id))],
        ...unlocked,
      }
    }
    case 'discoverCharacter': {
      const unlocked = unlockCharacters(state, bundle, [action.id], action.reason ?? 'Reference lead')
      return { ...state, ...unlocked }
    }
    case 'discoverFromText': {
      const lower = action.text.toLowerCase()
      if (!lower.trim()) return state
      const matches = bundle.characters
        .filter(
          (c) =>
            !state.discoveredCharacters.includes(c.id) &&
            c.discoverKeywords?.some((kw) => lower.includes(kw.toLowerCase())),
        )
        .map((c) => c.id)
      if (matches.length === 0) return state
      const unlocked = unlockCharacters(state, bundle, matches, 'Referenced in interrogation')
      return { ...state, ...unlocked }
    }
    case 'setCharacterStatus':
      return {
        ...state,
        characterStatuses: { ...state.characterStatuses, [action.id]: action.status },
      }
    case 'addStatement': {
      const newStmt: GenericStatement = {
        ...action.statement,
        id: `stmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }
      const unlocked = action.statement.relatedCharacterIds?.length
        ? unlockCharacters(state, bundle, action.statement.relatedCharacterIds, 'Logged testimony reference')
        : {
            discoveredCharacters: state.discoveredCharacters,
            statements: state.statements,
            discoveryNotice: state.discoveryNotice,
          }
      return {
        ...state,
        ...unlocked,
        statements: [newStmt, ...unlocked.statements],
      }
    }
    case 'toggleStatementFlag':
      return {
        ...state,
        statements: state.statements.map((s) =>
          s.id === action.id ? { ...s, flaggedContradiction: !s.flaggedContradiction } : s,
        ),
      }
    case 'updateAlibi': {
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      return {
        ...state,
        alibis: state.alibis.map((a) => {
          if (a.id !== action.id) return a
          const nextDeception = action.patch.deceptionEstablished ?? a.deceptionEstablished
          let nextStatus: AlibiStatus = action.patch.status ?? a.status
          if (nextStatus === 'fabricated' && !nextDeception) {
            nextStatus = 'contradicted'
          }
          return {
            ...a,
            ...action.patch,
            deceptionEstablished: nextDeception,
            status: nextStatus,
            updatedAt: `Updated ${stamp}`,
          }
        }),
      }
    }
    case 'addAlibi': {
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      const newAlibi: GenericAlibi = {
        ...action.alibi,
        date: action.alibi.date || bundle.date,
        status:
          action.alibi.status === 'fabricated' && !action.alibi.deceptionEstablished
            ? 'contradicted'
            : action.alibi.status,
        id: `alibi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: `Logged ${stamp}`,
      }
      return {
        ...state,
        alibis: [newAlibi, ...state.alibis],
      }
    }
    case 'pin':
      if (state.board.some((b) => b.id === action.id)) return state
      return { ...state, board: [...state.board, { id: action.id, type: 'character', ...pos(bundle, action.id) }] }
    case 'move':
      return {
        ...state,
        board: state.board.map((b) => (b.id === action.id ? { ...b, x: action.x, y: action.y } : b)),
      }
    case 'toggleLinkMode':
      return { ...state, linkMode: !state.linkMode, linkSource: null }
    case 'pick': {
      if (!state.linkSource) return { ...state, linkSource: action.id }
      if (state.linkSource === action.id) return { ...state, linkSource: null }
      const link = { from: state.linkSource, to: action.id }
      const exists = state.links.some((l) => sameLink(l, link))
      let linkNotice = state.discoveryNotice
      if (!exists && bundle.connectionFeedback) {
        const matched = bundle.connectionFeedback.find(
          ({ pair }) =>
            (pair[0] === link.from && pair[1] === link.to) ||
            (pair[1] === link.from && pair[0] === link.to),
        )
        linkNotice = matched
          ? matched.message
          : 'Thread pinned on board — no direct corroboration logged between those two records yet.'
      }
      return {
        ...state,
        linkSource: null,
        links: exists ? state.links.filter((l) => !sameLink(l, link)) : [...state.links, link],
        discoveryNotice: linkNotice,
      }
    }
    case 'autoLink': {
      const diff = state.playerProfile?.difficulty ?? 'detective'
      if (!DIFFICULTY_CONFIG[diff].autoLinkEnabled) return state
      const onBoard = new Set(state.board.map((b) => b.id))
      const next = [...state.links]
      for (const [from, to] of bundle.suggestedLinks) {
        const link = { from, to }
        if (onBoard.has(from) && onBoard.has(to) && !next.some((l) => sameLink(l, link))) next.push(link)
      }
      return { ...state, links: next }
    }
    case 'clearLinks':
      return { ...state, links: [], linkSource: null }
    case 'toggleGrid':
      return { ...state, showGrid: !state.showGrid }
    case 'openChat':
      return { ...state, activeChat: action.id }
    case 'openClue': {
      if (!action.id) return { ...state, openClue: null }
      const clue = bundle.clues.find((c) => c.id === action.id)
      const inspectedClues = state.inspectedClues.includes(action.id)
        ? state.inspectedClues
        : [...state.inspectedClues, action.id]
      const toUnlock = [
        ...bundle.characters.filter((c) => c.discoverOnClues?.includes(action.id!)).map((c) => c.id),
        ...(clue?.referencedCharacters ?? []),
      ]
      const unlocked = unlockCharacters(state, bundle, toUnlock, `Evidence: ${clue?.title ?? action.id}`)
      return {
        ...state,
        openClue: action.id,
        inspectedClues,
        ...unlocked,
      }
    }
    case 'openDossier':
      return {
        ...state,
        dossierOpen: true,
        dossierCharacterId: action.id !== undefined ? action.id : state.dossierCharacterId,
      }
    case 'closeDossier':
      return { ...state, dossierOpen: false }
    case 'setAlibiBoardOpen':
      return { ...state, alibiBoardOpen: action.open }
    case 'clearNotice':
      return { ...state, discoveryNotice: null }
    case 'resetView':
      return { ...state, board: state.board.map((b) => ({ ...b, ...pos(bundle, b.id) })), linkMode: false, linkSource: null }
    case 'newCase':
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(stateStorageKey(state.caseKey))
        } catch {
          // ignore
        }
      }
      return initialStateForCase(state.caseKey, state.caseId + 1, state.playerProfile, state.career)
  }
}

type GameContextValue = State & {
  activeCase: GenericCaseBundle
  discovered: string[]
  difficulty: Difficulty
  dispatch: React.Dispatch<Action>
  explore: (location: string) => void
  switchCase: (caseKey: CaseKey, showIntro?: boolean, showBriefing?: boolean) => void
  requestDailyHint: () => { text: string; alreadyUsed: boolean }
  getCharacter: (id: string) => GenericCharacter | undefined
  getClue: (id: string) => GenericClue | undefined
  getCharacterStatus: (id: string) => InvestigationStatus
}

const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, 'cz-0001' as CaseKey, (k) => initialStateForCase(k))
  const hydratedRef = useRef(false)

  // Hydrate persisted active case, profile, career, and daily hint cleanly on client after mount
  useEffect(() => {
    try {
      const savedActiveCase = window.localStorage.getItem(ACTIVE_CASE_STORAGE_KEY)
      const caseKey: CaseKey = isValidCaseKey(savedActiveCase) ? savedActiveCase : 'cz-0001'
      const savedProfile = readStoredProfile()
      const savedCareer = loadCareerRecord()
      const savedHint = loadDailyHintState()
      const savedSlice = readStoredSlice(caseKey)

      if (savedProfile) dispatch({ type: 'hydrateProfile', profile: savedProfile })
      dispatch({ type: 'hydrateCareer', career: savedCareer })
      dispatch({ type: 'hydrateDailyHint', hint: savedHint })
      if (caseKey !== 'cz-0001') {
        dispatch({ type: 'switchCase', caseKey, hydrated: savedSlice })
      } else if (savedSlice) {
        dispatch({ type: 'hydrate', data: savedSlice })
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      hydratedRef.current = true
    }
  }, [])

  // Persist active case key + case-scoped state
  useEffect(() => {
    if (!hydratedRef.current) return
    const toSave: PersistedSlice = {
      accepted: state.accepted,
      playerProfile: state.playerProfile,
      explored: state.explored,
      inspectedClues: state.inspectedClues,
      interviewedCharacters: state.interviewedCharacters,
      presentedEvidence: state.presentedEvidence,
      discoveredCharacters: state.discoveredCharacters,
      characterStatuses: state.characterStatuses,
      statements: state.statements,
      alibis: state.alibis,
      board: state.board,
      links: state.links,
      showGrid: state.showGrid,
      warrantAttempts: state.warrantAttempts,
      caseId: state.caseId,
    }
    try {
      window.localStorage.setItem(ACTIVE_CASE_STORAGE_KEY, state.caseKey)
      window.localStorage.setItem(stateStorageKey(state.caseKey), JSON.stringify(toSave))
    } catch {
      // ignore
    }
  }, [
    state.caseKey,
    state.accepted,
    state.playerProfile,
    state.explored,
    state.inspectedClues,
    state.interviewedCharacters,
    state.presentedEvidence,
    state.discoveredCharacters,
    state.characterStatuses,
    state.statements,
    state.alibis,
    state.board,
    state.links,
    state.showGrid,
    state.warrantAttempts,
    state.caseId,
  ])

  useEffect(() => {
    if (!state.discoveryNotice) return
    const timer = window.setTimeout(() => dispatch({ type: 'clearNotice' }), 5500)
    return () => window.clearTimeout(timer)
  }, [state.discoveryNotice])

  const activeCase = useMemo(() => getCaseBundle(state.caseKey), [state.caseKey])

  const discovered = useMemo(
    () => activeCase.locations.filter((l) => state.explored.includes(l.id)).flatMap((l) => l.clues),
    [activeCase, state.explored],
  )

  const difficulty: Difficulty = state.playerProfile?.difficulty ?? 'detective'

  const explore = useCallback((location: string) => dispatch({ type: 'explore', location }), [])

  const switchCase = useCallback((caseKey: CaseKey, showIntro = false, showBriefing = false) => {
    const stored = readStoredSlice(caseKey)
    dispatch({ type: 'switchCase', caseKey, hydrated: stored, showIntro, showBriefing })
  }, [])

  const requestDailyHint = useCallback(() => {
    const current = loadDailyHintState()
    if (current.used && current.hintText) {
      dispatch({ type: 'hydrateDailyHint', hint: current })
      return { text: current.hintText, alreadyUsed: true }
    }
    const text = computeInspectorHint({
      bundle: activeCase,
      explored: state.explored,
      discovered,
      inspectedClues: state.inspectedClues,
      discoveredCharacters: state.discoveredCharacters,
      interviewedCharacters: state.interviewedCharacters,
      alibis: state.alibis,
    })
    const next: DailyHintRecord = {
      date: getTodayKey(),
      used: true,
      hintText: text,
      caseKey: state.caseKey,
    }
    saveDailyHintState(next)
    dispatch({ type: 'setDailyHint', hint: next })
    return { text, alreadyUsed: false }
  }, [
    activeCase,
    discovered,
    state.explored,
    state.inspectedClues,
    state.discoveredCharacters,
    state.interviewedCharacters,
    state.alibis,
    state.caseKey,
  ])

  const getCharacter = useCallback(
    (id: string) => activeCase.characters.find((c) => c.id === id),
    [activeCase],
  )

  const getClue = useCallback(
    (id: string) => activeCase.clues.find((c) => c.id === id),
    [activeCase],
  )

  const getCharacterStatus = useCallback(
    (id: string): InvestigationStatus =>
      state.characterStatuses[id] ?? activeCase.characters.find((c) => c.id === id)?.defaultStatus ?? 'active_lead',
    [state.characterStatuses, activeCase],
  )

  const value = useMemo(
    () => ({
      ...state,
      activeCase,
      discovered,
      difficulty,
      dispatch,
      explore,
      switchCase,
      requestDailyHint,
      getCharacter,
      getClue,
      getCharacterStatus,
    }),
    [state, activeCase, discovered, difficulty, explore, switchCase, requestDailyHint, getCharacter, getClue, getCharacterStatus],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used within GameProvider')
  return ctx
}
