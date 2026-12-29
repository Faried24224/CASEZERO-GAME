'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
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
  EvidenceReliability,
  GenericAlibi,
  GenericCaseBundle,
  GenericCharacter,
  GenericClue,
  GenericStatement,
} from '@/lib/cases/types'
import {
  emptyCareerRecord,
  isCaseUnlocked,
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
import { useFirebase } from '@/components/firebase/firebase-provider'
import type { CloudCaseSavePayload, CloudUserProfilePayload } from '@/lib/firebase/cloud-sync'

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
  corroboratedClues: string[]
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
  creditsOpen: boolean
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
  | { type: 'setCreditsOpen'; open: boolean }
  | { type: 'accept'; profile: PlayerProfile; caseKey?: CaseKey }
  | { type: 'openCaseSelector' }
  | { type: 'setBriefingOpen'; open: boolean }
  | { type: 'setHintModalOpen'; open: boolean }
  | { type: 'setDailyHint'; hint: DailyHintRecord }
  | { type: 'explore'; location: string }
  | { type: 'recordInterview'; id: string }
  | { type: 'recordPresentedEvidence'; characterId: string; clueId: string }
  | { type: 'corroborateClue'; id: string; reason?: string }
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
    corroboratedClues: [],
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
    creditsOpen: false,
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

function collectCorroboratedTargets(
  bundle: GenericCaseBundle,
  links: BoardLink[],
  existing: string[],
): string[] {
  const out = new Set<string>(existing)
  if (!bundle.connectionFeedback) return Array.from(out)
  const validClues = new Set(bundle.clues.map((c) => c.id))
  for (const link of links) {
    const matched = bundle.connectionFeedback.find(
      ({ pair }) =>
        (pair[0] === link.from && pair[1] === link.to) ||
        (pair[1] === link.from && pair[0] === link.to),
    )
    if (matched?.corroborationTargets) {
      for (const cid of matched.corroborationTargets) {
        if (validClues.has(cid)) out.add(cid)
      }
    }
  }
  return Array.from(out)
}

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
    ? Array.from(new Set(data.inspectedClues.filter((c): c is string => typeof c === 'string' && validClues.has(c))))
    : base.inspectedClues

  const links = Array.isArray(data.links) ? data.links : base.links
  const rawCorroborated = Array.isArray(data.corroboratedClues)
    ? data.corroboratedClues.filter((c): c is string => typeof c === 'string' && validClues.has(c))
    : base.corroboratedClues
  const corroboratedClues = collectCorroboratedTargets(bundle, links, rawCorroborated)

  const board = Array.isArray(data.board) && data.board.length > 0 ? data.board : base.board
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
    corroboratedClues,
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

function writeStoredSlice(caseKey: CaseKey, slice: Partial<PersistedSlice>) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(stateStorageKey(caseKey), JSON.stringify(slice))
  } catch {
    // ignore storage errors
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

function mergeCloudSaveIntoSlice(
  caseKey: CaseKey,
  cloudSave: CloudCaseSavePayload,
  profile: PlayerProfile | null,
): Partial<PersistedSlice> {
  const bundle = getCaseBundle(caseKey)
  const local = readStoredSlice(caseKey) ?? {}
  const base = initialStateForCase(caseKey, typeof local.caseId === 'number' ? local.caseId : 0, profile)
  const hydratedLocal = hydrateState(base, local)

  const explored = Array.from(new Set([...hydratedLocal.explored, ...cloudSave.explored]))
  const inspectedClues = Array.from(new Set([...hydratedLocal.inspectedClues, ...cloudSave.inspectedClues]))
  const discoveredCharacters = Array.from(new Set([...hydratedLocal.discoveredCharacters, ...cloudSave.discoveredCharacters]))
  const interviewedCharacters = Array.from(new Set([...hydratedLocal.interviewedCharacters, ...cloudSave.interviewedCharacters]))

  const presentedMap = new Map<string, PresentedEvidenceEntry>()
  for (const e of hydratedLocal.presentedEvidence) {
    presentedMap.set(`${e.characterId}:${e.clueId}`, e)
  }
  for (const pair of cloudSave.presentedPairs) {
    const [characterId, clueId] = pair.split(':')
    if (characterId && clueId) {
      presentedMap.set(`${characterId}:${clueId}`, { characterId, clueId })
    }
  }

  const nextLinks = [...hydratedLocal.links]
  for (const pair of cloudSave.linkedPairs) {
    const [from, to] = pair.split('->')
    if (from && to) {
      const link = { from, to }
      if (!nextLinks.some((l) => sameLink(l, link))) nextLinks.push(link)
    }
  }

  const corroboratedClues = collectCorroboratedTargets(
    bundle,
    nextLinks,
    Array.from(new Set([...hydratedLocal.corroboratedClues, ...cloudSave.corroboratedClues])),
  )

  const alibis = hydratedLocal.alibis.map((a) => {
    const cloudStatus = cloudSave.alibiStatusMap[a.characterId]
    if (cloudStatus && a.status === 'unverified' && cloudStatus !== 'unverified') {
      return {
        ...a,
        status: cloudStatus,
        deceptionEstablished: cloudStatus === 'fabricated' ? true : a.deceptionEstablished,
      }
    }
    return a
  })

  const characterStatuses: Partial<Record<string, InvestigationStatus>> = {
    ...cloudSave.characterStatusMap,
    ...hydratedLocal.characterStatuses,
  }

  // Ensure all explored locations' clues exist on board
  const existingBoardIds = new Set(hydratedLocal.board.map((b) => b.id))
  const extraClues = explored
    .filter((loc) => loc !== bundle.starterLocationId)
    .flatMap((loc) => clueItems(bundle, loc))
    .filter((item) => !existingBoardIds.has(item.id))

  return {
    accepted: hydratedLocal.accepted || cloudSave.accepted,
    playerProfile: profile ?? hydratedLocal.playerProfile,
    explored,
    inspectedClues,
    corroboratedClues,
    interviewedCharacters,
    presentedEvidence: Array.from(presentedMap.values()),
    discoveredCharacters,
    characterStatuses,
    statements: addMissingSeedStatements(bundle, hydratedLocal.statements, discoveredCharacters),
    alibis,
    board: [...hydratedLocal.board, ...extraClues],
    links: nextLinks,
    showGrid: hydratedLocal.showGrid,
    warrantAttempts: Math.max(hydratedLocal.warrantAttempts, cloudSave.warrantAttempts),
    caseId: hydratedLocal.caseId,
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
      if (!isCaseUnlocked(action.caseKey, state.career)) {
        return {
          ...state,
          discoveryNotice: 'Case 05 is locked. Complete Case 04: The Daughter’s Confession first.',
        }
      }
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
        creditsOpen: false,
      }
    case 'resumeFromTitle':
      return {
        ...state,
        showTitle: false,
        helpOpen: false,
        creditsOpen: false,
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
        creditsOpen: false,
      }
    case 'setHelpOpen':
      return { ...state, helpOpen: action.open }
    case 'setCreditsOpen':
      return { ...state, creditsOpen: action.open }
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
        creditsOpen: false,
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
      const requestedKey = action.caseKey ?? state.caseKey
      const targetKey: CaseKey = isCaseUnlocked(requestedKey, state.career) ? requestedKey : 'cz-0001'
      const lockedNotice =
        targetKey !== requestedKey
          ? 'Case 05 is locked. Complete Case 04: The Daughter’s Confession first.'
          : null
      if (targetKey !== state.caseKey) {
        const stored = readStoredSlice(targetKey)
        const targetBundle = getCaseBundle(targetKey)
        const fresh = initialStateForCase(targetKey, state.caseId + 1, action.profile, state.career)
        const base = stored ? hydrateState(fresh, stored) : fresh
        return applyDifficultyStarter(
          {
            ...base,
            showTitle: false,
            creditsOpen: false,
            accepted: true,
            briefingOpen: true,
            dailyHint: state.dailyHint,
            playerProfile: action.profile,
            discoveryNotice: lockedNotice ?? base.discoveryNotice,
          },
          targetBundle,
          action.profile.difficulty,
        )
      }
      return applyDifficultyStarter(
        {
          ...state,
          showTitle: false,
          creditsOpen: false,
          accepted: true,
          briefingOpen: true,
          playerProfile: action.profile,
          discoveryNotice: lockedNotice ?? state.discoveryNotice,
        },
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
    case 'corroborateClue': {
      if (!bundle.clues.some((c) => c.id === action.id)) return state
      const already = state.corroboratedClues.includes(action.id)
      const clueTitle = bundle.clues.find((c) => c.id === action.id)?.title ?? action.id
      return {
        ...state,
        corroboratedClues: already ? state.corroboratedClues : [...state.corroboratedClues, action.id],
        discoveryNotice: action.reason ?? `Evidence corroborated: ${clueTitle}`,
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
      const nextLinks = exists ? state.links.filter((l) => !sameLink(l, link)) : [...state.links, link]

      let linkNotice = state.discoveryNotice
      let nextCorroborated = state.corroboratedClues
      if (!exists && bundle.connectionFeedback) {
        const matched = bundle.connectionFeedback.find(
          ({ pair }) =>
            (pair[0] === link.from && pair[1] === link.to) ||
            (pair[1] === link.from && pair[0] === link.to),
        )
        if (matched?.corroborationTargets?.length) {
          nextCorroborated = Array.from(new Set([...state.corroboratedClues, ...matched.corroborationTargets]))
        }
        linkNotice = matched
          ? matched.message
          : 'Thread pinned on board — no direct corroboration logged between those two records yet.'
      }
      return {
        ...state,
        linkSource: null,
        links: nextLinks,
        corroboratedClues: nextCorroborated,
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
      const nextCorroborated = collectCorroboratedTargets(bundle, next, state.corroboratedClues)
      return { ...state, links: next, corroboratedClues: nextCorroborated }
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
  getEffectiveReliability: (clue: GenericClue) => EvidenceReliability | undefined
  syncNow: () => Promise<boolean>
}

const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, 'cz-0001' as CaseKey, (k) => initialStateForCase(k))
  const hydratedRef = useRef(false)
  const pulledUidRef = useRef<string | null>(null)
  const pullSucceededUidRef = useRef<string | null>(null)
  const lastPushedSigRef = useRef<string>('')
  const [onlineRetry, setOnlineRetry] = useState(0)

  const { user, authReady, pullCloudState, pushCloudState } = useFirebase()

  useEffect(() => {
    const triggerRetryIfNeeded = () => {
      if (user && pullSucceededUidRef.current !== user.uid) {
        pulledUidRef.current = null
        setOnlineRetry((n) => n + 1)
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerRetryIfNeeded()
      }
    }
    window.addEventListener('online', triggerRetryIfNeeded)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('online', triggerRetryIfNeeded)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [user])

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
      const creditsParam = new URLSearchParams(window.location.search).get('credits')
      if (creditsParam === '1' || creditsParam === 'complete') {
        dispatch({ type: 'setCreditsOpen', open: true })
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      hydratedRef.current = true
    }
  }, [])

  // Persist active case key + case-scoped state locally
  useEffect(() => {
    if (!hydratedRef.current) return
    const toSave: PersistedSlice = {
      accepted: state.accepted,
      playerProfile: state.playerProfile,
      explored: state.explored,
      inspectedClues: state.inspectedClues,
      corroboratedClues: state.corroboratedClues,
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
    state.corroboratedClues,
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

  // Build current cloud payloads cleanly from Game state
  const buildCloudPayloads = useCallback((): {
    profilePayload: Omit<CloudUserProfilePayload, 'ownerId'>
    savePayload: Omit<CloudCaseSavePayload, 'ownerId'>
  } => {
    const solvedRec = state.career.solvedCases[state.caseKey]
    const alibiStatusMap: Record<string, AlibiStatus> = {}
    for (const a of state.alibis) {
      alibiStatusMap[a.characterId] = a.status
    }
    const characterStatusMap: Record<string, InvestigationStatus> = {}
    for (const [cid, st] of Object.entries(state.characterStatuses)) {
      if (st) characterStatusMap[cid] = st
    }
    const profilePayload: Omit<CloudUserProfilePayload, 'ownerId'> = {
      detectiveName: state.playerProfile?.name ?? user?.displayName?.trim().slice(0, 32) ?? 'Detective',
      detectiveAge: state.playerProfile?.age ?? 32,
      difficulty: state.playerProfile?.difficulty ?? 'detective',
      activeCaseKey: state.caseKey,
      totalSolved: state.career.totalSolved,
      bestScore: state.career.bestScore,
    }
    const savePayload: Omit<CloudCaseSavePayload, 'ownerId'> = {
      caseKey: state.caseKey,
      accepted: state.accepted,
      explored: state.explored,
      inspectedClues: state.inspectedClues,
      corroboratedClues: state.corroboratedClues,
      interviewedCharacters: state.interviewedCharacters,
      discoveredCharacters: state.discoveredCharacters,
      presentedPairs: state.presentedEvidence.map((e) => `${e.characterId}:${e.clueId}`),
      linkedPairs: state.links.map((l) => `${l.from}->${l.to}`),
      alibiStatusMap,
      characterStatusMap,
      warrantAttempts: state.warrantAttempts,
      solved: Boolean(solvedRec),
      score: solvedRec?.score ?? 0,
      endingTier: solvedRec?.rank ?? '',
    }
    return { profilePayload, savePayload }
  }, [
    state.career.solvedCases,
    state.career.totalSolved,
    state.career.bestScore,
    state.caseKey,
    state.alibis,
    state.characterStatuses,
    state.playerProfile,
    state.accepted,
    state.explored,
    state.inspectedClues,
    state.corroboratedClues,
    state.interviewedCharacters,
    state.discoveredCharacters,
    state.presentedEvidence,
    state.links,
    state.warrantAttempts,
    user?.displayName,
  ])

  const applyCloudSnapshot = useCallback(
    (cloud: NonNullable<Awaited<ReturnType<typeof pullCloudState>>>) => {
      const resolvedProfile: PlayerProfile | null =
        state.playerProfile ??
        (cloud.profile
          ? {
              name: cloud.profile.detectiveName,
              age: cloud.profile.detectiveAge,
              difficulty: cloud.profile.difficulty,
            }
          : null)

      if (resolvedProfile && !state.playerProfile) {
        saveStoredProfile(resolvedProfile)
        dispatch({ type: 'hydrateProfile', profile: resolvedProfile })
      }

      const keys: CaseKey[] = [
        'cz-0001',
        'cz-0002',
        'cz-0003',
        'cz-0004',
        'cz-0005',
        'cz-0006',
        'cz-0007',
        'cz-0008',
        'cz-0009',
        'cz-0010',
        'cz-0011',
        'cz-0012',
        'cz-0013',
        'cz-0014',
        'cz-0015',
        'cz-0016',
        'cz-0017',
        'cz-0018',
        'cz-0019',
        'cz-0020',
      ]
      let mergedActiveSlice: ReturnType<typeof mergeCloudSaveIntoSlice> | null = null
      const targetActiveKey =
        !state.accepted &&
        Object.keys(state.career.solvedCases).length === 0 &&
        cloud.profile?.activeCaseKey &&
        cloud.profile.activeCaseKey !== state.caseKey
          ? cloud.profile.activeCaseKey
          : null

      for (const k of keys) {
        const cloudSave = cloud.saves[k]
        if (!cloudSave) continue
        const mergedSlice = mergeCloudSaveIntoSlice(k, cloudSave, resolvedProfile)
        writeStoredSlice(k, mergedSlice)
        if (k === state.caseKey) {
          dispatch({ type: 'hydrate', data: mergedSlice })
        }
        if (k === targetActiveKey) {
          mergedActiveSlice = mergedSlice
        }
        if (cloudSave.solved && cloudSave.score > 0 && !state.career.solvedCases[k]) {
          const b = getCaseBundle(k)
          dispatch({
            type: 'recordSolvedCase',
            record: {
              caseId: k,
              caseNumber: b.number,
              title: b.title,
              score: cloudSave.score,
              rank: cloudSave.endingTier || 'Solved',
              difficulty: resolvedProfile?.difficulty ?? 'detective',
              attempts: Math.max(1, cloudSave.warrantAttempts),
              solvedAt: new Date(cloudSave.updatedAtMs).toISOString(),
            },
          })
        }
      }

      if (targetActiveKey && mergedActiveSlice) {
        dispatch({ type: 'switchCase', caseKey: targetActiveKey, hydrated: mergedActiveSlice })
      }
    },
    [state.playerProfile, state.caseKey, state.accepted, state.career.solvedCases],
  )

  // One-time cloud pull & smart merge when authenticated with verified email
  useEffect(() => {
    if (!authReady || !hydratedRef.current) return
    if (!user || !user.emailVerified) {
      pulledUidRef.current = null
      pullSucceededUidRef.current = null
      return
    }
    if (pulledUidRef.current === user.uid) return
    pulledUidRef.current = user.uid

    let cancelled = false
    void (async () => {
      const cloud = await pullCloudState(user.uid)
      if (cancelled || !cloud) return
      pullSucceededUidRef.current = user.uid
      applyCloudSnapshot(cloud)
    })()

    return () => {
      cancelled = true
    }
  }, [authReady, user, pullCloudState, applyCloudSnapshot, onlineRetry])

  // Debounced milestone-only cloud sync (>= 3000ms) — never triggers on board drag or keystrokes
  const milestoneSignature = useMemo(() => {
    const alibiPairs = state.alibis.map((a) => `${a.characterId}:${a.status}`).join('|')
    const charStatusPairs = Object.entries(state.characterStatuses)
      .map(([k, v]) => `${k}:${v}`)
      .join('|')
    return JSON.stringify({
      caseKey: state.caseKey,
      accepted: state.accepted,
      explored: state.explored,
      inspectedClues: state.inspectedClues,
      corroboratedClues: state.corroboratedClues,
      interviewedCharacters: state.interviewedCharacters,
      discoveredCharacters: state.discoveredCharacters,
      presentedCount: state.presentedEvidence.length,
      linksCount: state.links.length,
      alibiPairs,
      charStatusPairs,
      warrantAttempts: state.warrantAttempts,
      totalSolved: state.career.totalSolved,
      bestScore: state.career.bestScore,
      name: state.playerProfile?.name ?? '',
      difficulty: state.playerProfile?.difficulty ?? '',
    })
  }, [
    state.caseKey,
    state.accepted,
    state.explored,
    state.inspectedClues,
    state.corroboratedClues,
    state.interviewedCharacters,
    state.discoveredCharacters,
    state.presentedEvidence.length,
    state.links.length,
    state.alibis,
    state.characterStatuses,
    state.warrantAttempts,
    state.career.totalSolved,
    state.career.bestScore,
    state.playerProfile,
  ])

  useEffect(() => {
    if (!authReady || !hydratedRef.current) return
    if (!user || !user.emailVerified || !state.playerProfile || !state.accepted) return
    if (milestoneSignature === lastPushedSigRef.current) return

    const timer = window.setTimeout(() => {
      const { profilePayload, savePayload } = buildCloudPayloads()
      lastPushedSigRef.current = milestoneSignature
      void pushCloudState(profilePayload, savePayload)
    }, 3200)

    return () => window.clearTimeout(timer)
  }, [authReady, user, state.playerProfile, state.accepted, milestoneSignature, buildCloudPayloads, pushCloudState])

  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!user || !user.emailVerified) return false
    const cloud = await pullCloudState(user.uid)
    if (cloud) {
      pullSucceededUidRef.current = user.uid
      pulledUidRef.current = user.uid
      applyCloudSnapshot(cloud)
    }
    if (!state.playerProfile || !state.accepted) {
      return Boolean(cloud)
    }
    const { profilePayload, savePayload } = buildCloudPayloads()
    lastPushedSigRef.current = milestoneSignature
    return pushCloudState(profilePayload, savePayload)
  }, [user, pullCloudState, applyCloudSnapshot, state.playerProfile, state.accepted, buildCloudPayloads, milestoneSignature, pushCloudState])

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

  const getEffectiveReliability = useCallback(
    (clue: GenericClue): EvidenceReliability | undefined => {
      if (!clue.reliability) return undefined
      return state.corroboratedClues.includes(clue.id) ? 'Corroborated' : clue.reliability
    },
    [state.corroboratedClues],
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
      getEffectiveReliability,
      syncNow,
    }),
    [
      state,
      activeCase,
      discovered,
      difficulty,
      explore,
      switchCase,
      requestDailyHint,
      getCharacter,
      getClue,
      getCharacterStatus,
      getEffectiveReliability,
      syncNow,
    ],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used within GameProvider')
  return ctx
}
