'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import {
  CASE_DATE,
  CHARACTERS,
  CLUES,
  DIFFICULTY_CONFIG,
  INITIAL_ALIBIS,
  LOCATIONS,
  SUGGESTED_LINKS,
  characterById,
  type AlibiRecord,
  type AlibiStatus,
  type CharacterId,
  type ClueId,
  type Difficulty,
  type InvestigationStatus,
  type LocationId,
  type PlayerProfile,
  type PresentedEvidenceRecord,
  type StatementRecord,
} from '@/lib/case-data'

export type BoardItem = { id: string; type: 'clue' | 'character'; x: number; y: number }
export type BoardLink = { from: string; to: string }

export const BOARD_WIDTH = 1280
export const BOARD_HEIGHT = 820
const STATE_STORAGE_KEY = 'casezero:state:v1'

const DEFAULT_POSITIONS: Record<string, { x: number; y: number }> = {
  'crime-scene': { x: 60, y: 50 },
  'residue-report': { x: 290, y: 40 },
  'vip-pass': { x: 520, y: 55 },
  elena: { x: 770, y: 45 },
  claire: { x: 1020, y: 45 },
  'neural-shunt': { x: 40, y: 290 },
  'audio-log': { x: 270, y: 290 },
  'patent-filing': { x: 510, y: 300 },
  marcus: { x: 770, y: 290 },
  unit7: { x: 1020, y: 290 },
  'door-log': { x: 50, y: 540 },
  'data-spike': { x: 280, y: 550 },
  jax: { x: 520, y: 530 },
  wren: { x: 770, y: 530 },
  tomas: { x: 1020, y: 530 },
  'bartender-statement': { x: 110, y: 690 },
  vesper: { x: 380, y: 690 },
  moss: { x: 610, y: 690 },
  priya: { x: 840, y: 690 },
  chen: { x: 1060, y: 690 },
  rourke: { x: 1060, y: 170 },
}

type PersistedSlice = {
  accepted: boolean
  playerProfile: PlayerProfile | null
  explored: LocationId[]
  inspectedClues: ClueId[]
  interviewedCharacters: CharacterId[]
  presentedEvidence: PresentedEvidenceRecord[]
  discoveredCharacters: CharacterId[]
  characterStatuses: Partial<Record<CharacterId, InvestigationStatus>>
  statements: StatementRecord[]
  alibis: AlibiRecord[]
  board: BoardItem[]
  links: BoardLink[]
  showGrid: boolean
  warrantAttempts: number
  caseId: number
}

type State = PersistedSlice & {
  linkMode: boolean
  linkSource: string | null
  activeChat: CharacterId | null
  openClue: ClueId | null
  dossierOpen: boolean
  dossierCharacterId: CharacterId | null
  alibiBoardOpen: boolean
  discoveryNotice: string | null
}

type Action =
  | { type: 'hydrate'; data: Partial<PersistedSlice> }
  | { type: 'accept'; profile: PlayerProfile }
  | { type: 'explore'; location: LocationId }
  | { type: 'recordInterview'; id: CharacterId }
  | { type: 'recordPresentedEvidence'; characterId: CharacterId; clueId: ClueId }
  | { type: 'incrementWarrantAttempt' }
  | { type: 'discoverCharacter'; id: CharacterId; reason?: string }
  | { type: 'discoverFromText'; text: string }
  | { type: 'setCharacterStatus'; id: CharacterId; status: InvestigationStatus }
  | { type: 'addStatement'; statement: Omit<StatementRecord, 'id'> }
  | { type: 'toggleStatementFlag'; id: string }
  | { type: 'updateAlibi'; id: string; patch: Partial<Omit<AlibiRecord, 'id' | 'characterId'>> }
  | { type: 'addAlibi'; alibi: Omit<AlibiRecord, 'id' | 'updatedAt'> }
  | { type: 'pin'; id: CharacterId }
  | { type: 'move'; id: string; x: number; y: number }
  | { type: 'toggleLinkMode' }
  | { type: 'pick'; id: string }
  | { type: 'autoLink' }
  | { type: 'clearLinks' }
  | { type: 'toggleGrid' }
  | { type: 'openChat'; id: CharacterId | null }
  | { type: 'openClue'; id: ClueId | null }
  | { type: 'openDossier'; id?: CharacterId | null }
  | { type: 'closeDossier' }
  | { type: 'setAlibiBoardOpen'; open: boolean }
  | { type: 'clearNotice' }
  | { type: 'resetView' }
  | { type: 'newCase' }

const pos = (id: string) => DEFAULT_POSITIONS[id] ?? { x: 500, y: 300 }

const clueItems = (location: LocationId): BoardItem[] =>
  (LOCATIONS.find((l) => l.id === location)?.clues ?? []).map((id) => ({
    id,
    type: 'clue' as const,
    ...pos(id),
  }))

function seedStatementsFor(characterIds: CharacterId[]): StatementRecord[] {
  const records: StatementRecord[] = []
  for (const id of characterIds) {
    const ch = characterById(id)
    if (!ch) continue
    ch.initialStatements.forEach((s, i) => {
      records.push({
        ...s,
        id: `stmt-seed-${id}-${i}`,
        characterId: id,
      })
    })
  }
  return records
}

function addMissingSeedStatements(existing: StatementRecord[], characterIds: CharacterId[]): StatementRecord[] {
  const existingIds = new Set(existing.map((s) => s.id))
  const additions = seedStatementsFor(characterIds).filter((s) => !existingIds.has(s.id))
  return additions.length ? [...existing, ...additions] : existing
}

function initialState(caseId = 0, preservedProfile: PlayerProfile | null = null): State {
  const starterCharacters = CHARACTERS.filter((c) => c.startsDiscovered).map((c) => c.id)
  return {
    accepted: false,
    playerProfile: preservedProfile,
    explored: ['penthouse'],
    inspectedClues: [],
    interviewedCharacters: [],
    presentedEvidence: [],
    discoveredCharacters: starterCharacters,
    characterStatuses: {},
    statements: seedStatementsFor(starterCharacters),
    alibis: INITIAL_ALIBIS.map((a) => ({ ...a })),
    board: [
      ...clueItems('penthouse'),
      { id: 'elena', type: 'character', ...pos('elena') },
      { id: 'jax', type: 'character', ...pos('jax') },
    ],
    links: [],
    linkMode: false,
    linkSource: null,
    activeChat: null,
    openClue: null,
    dossierOpen: false,
    dossierCharacterId: null,
    alibiBoardOpen: false,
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
  ids: CharacterId[],
  reason: string,
): { discoveredCharacters: CharacterId[]; statements: StatementRecord[]; discoveryNotice: string | null } {
  const set = new Set(state.discoveredCharacters)
  const newlyUnlocked: CharacterId[] = []
  for (const id of ids) {
    if (!set.has(id) && characterById(id)) {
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
  const names = newlyUnlocked.map((id) => characterById(id)?.name ?? id).join(', ')
  const discoveredCharacters = Array.from(set)
  return {
    discoveredCharacters,
    statements: addMissingSeedStatements(state.statements, newlyUnlocked),
    discoveryNotice: `New dossier unlocked: ${names} (${reason})`,
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate': {
      const data = action.data
      const validChars = new Set(CHARACTERS.map((c) => c.id))
      const validLocs = new Set(LOCATIONS.map((l) => l.id))
      const validClues = new Set(CLUES.map((c) => c.id))
      const starterChars = CHARACTERS.filter((c) => c.startsDiscovered).map((c) => c.id)

      const mergedChars = Array.from(
        new Set([
          ...starterChars,
          ...(Array.isArray(data.discoveredCharacters)
            ? data.discoveredCharacters.filter((id): id is CharacterId => validChars.has(id))
            : []),
        ]),
      )

      const explored =
        Array.isArray(data.explored) && data.explored.length > 0
          ? Array.from(new Set(['penthouse' as LocationId, ...data.explored.filter((l): l is LocationId => validLocs.has(l))]))
          : state.explored

      const inspectedClues = Array.isArray(data.inspectedClues)
        ? data.inspectedClues.filter((c): c is ClueId => validClues.has(c))
        : state.inspectedClues

      const board = Array.isArray(data.board) && data.board.length > 0 ? data.board : state.board
      const links = Array.isArray(data.links) ? data.links : state.links
      const statements = Array.isArray(data.statements)
        ? addMissingSeedStatements(data.statements, mergedChars)
        : addMissingSeedStatements(state.statements, mergedChars)
      const alibis = Array.isArray(data.alibis) && data.alibis.length > 0 ? data.alibis : state.alibis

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
          ? { name: rawProfile.name.trim().slice(0, 32), age: Math.round(rawProfile.age), difficulty: rawProfile.difficulty }
          : state.playerProfile

      const interviewedCharacters = Array.isArray(data.interviewedCharacters)
        ? Array.from(new Set(data.interviewedCharacters.filter((id): id is CharacterId => validChars.has(id))))
        : state.interviewedCharacters

      const presentedEvidence = Array.isArray(data.presentedEvidence)
        ? data.presentedEvidence.filter(
            (e): e is PresentedEvidenceRecord =>
              !!e && validChars.has(e.characterId) && validClues.has(e.clueId),
          )
        : state.presentedEvidence

      return {
        ...state,
        accepted: typeof data.accepted === 'boolean' ? data.accepted : state.accepted,
        playerProfile,
        explored,
        inspectedClues,
        interviewedCharacters,
        presentedEvidence,
        discoveredCharacters: mergedChars,
        characterStatuses: data.characterStatuses ?? state.characterStatuses,
        statements,
        alibis,
        board,
        links,
        showGrid: typeof data.showGrid === 'boolean' ? data.showGrid : state.showGrid,
        warrantAttempts:
          typeof data.warrantAttempts === 'number' && Number.isFinite(data.warrantAttempts) && data.warrantAttempts >= 0
            ? Math.floor(data.warrantAttempts)
            : state.warrantAttempts,
        caseId: typeof data.caseId === 'number' ? data.caseId : state.caseId,
      }
    }
    case 'accept': {
      const cfg = DIFFICULTY_CONFIG[action.profile.difficulty]
      const extraLocations = cfg.starterLocations.filter((l) => !state.explored.includes(l))
      if (extraLocations.length === 0) {
        return { ...state, accepted: true, playerProfile: action.profile }
      }
      const existingBoardIds = new Set(state.board.map((b) => b.id))
      const addedClues = extraLocations.flatMap((loc) =>
        clueItems(loc).filter((i) => !existingBoardIds.has(i.id)),
      )
      const toUnlock = CHARACTERS.filter((c) =>
        c.discoverOnLocations?.some((loc) => extraLocations.includes(loc)),
      ).map((c) => c.id)
      const unlocked = unlockCharacters(state, toUnlock, `${cfg.label} briefing`)
      return {
        ...state,
        accepted: true,
        playerProfile: action.profile,
        explored: [...state.explored, ...extraLocations],
        board: [...state.board, ...addedClues],
        ...unlocked,
      }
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
      const existing = new Set(state.board.map((b) => b.id))
      const locName = LOCATIONS.find((l) => l.id === action.location)?.name ?? action.location
      const toUnlock = CHARACTERS.filter((c) => c.discoverOnLocations?.includes(action.location)).map((c) => c.id)
      const unlocked = unlockCharacters(state, toUnlock, `Exploring ${locName}`)
      return {
        ...state,
        explored: [...state.explored, action.location],
        board: [...state.board, ...clueItems(action.location).filter((i) => !existing.has(i.id))],
        ...unlocked,
      }
    }
    case 'discoverCharacter': {
      const unlocked = unlockCharacters(state, [action.id], action.reason ?? 'Reference lead')
      return { ...state, ...unlocked }
    }
    case 'discoverFromText': {
      const lower = action.text.toLowerCase()
      if (!lower.trim()) return state
      const matches = CHARACTERS.filter(
        (c) =>
          !state.discoveredCharacters.includes(c.id) &&
          c.discoverKeywords?.some((kw) => lower.includes(kw.toLowerCase())),
      ).map((c) => c.id)
      if (matches.length === 0) return state
      const unlocked = unlockCharacters(state, matches, 'Referenced in interrogation')
      return { ...state, ...unlocked }
    }
    case 'setCharacterStatus':
      return {
        ...state,
        characterStatuses: { ...state.characterStatuses, [action.id]: action.status },
      }
    case 'addStatement': {
      const newStmt: StatementRecord = {
        ...action.statement,
        id: `stmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }
      const unlocked = action.statement.relatedCharacterIds?.length
        ? unlockCharacters(state, action.statement.relatedCharacterIds, 'Logged testimony reference')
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
          // Enforce rule: Fabricated requires deliberate deception to be established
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
      const newAlibi: AlibiRecord = {
        ...action.alibi,
        date: action.alibi.date || CASE_DATE,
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
      return { ...state, board: [...state.board, { id: action.id, type: 'character', ...pos(action.id) }] }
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
      return {
        ...state,
        linkSource: null,
        links: exists ? state.links.filter((l) => !sameLink(l, link)) : [...state.links, link],
      }
    }
    case 'autoLink': {
      const diff = state.playerProfile?.difficulty ?? 'detective'
      if (!DIFFICULTY_CONFIG[diff].autoLinkEnabled) return state
      const onBoard = new Set(state.board.map((b) => b.id))
      const next = [...state.links]
      for (const [from, to] of SUGGESTED_LINKS) {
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
      const clue = CLUES.find((c) => c.id === action.id)
      const inspectedClues = state.inspectedClues.includes(action.id)
        ? state.inspectedClues
        : [...state.inspectedClues, action.id]
      const toUnlock = [
        ...CHARACTERS.filter((c) => c.discoverOnClues?.includes(action.id!)).map((c) => c.id),
        ...(clue?.referencedCharacters ?? []),
      ]
      const unlocked = unlockCharacters(state, toUnlock, `Evidence: ${clue?.title ?? action.id}`)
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
      return { ...state, board: state.board.map((b) => ({ ...b, ...pos(b.id) })), linkMode: false, linkSource: null }
    case 'newCase':
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(STATE_STORAGE_KEY)
        } catch {
          // ignore
        }
      }
      return initialState(state.caseId + 1, state.playerProfile)
  }
}

type GameContextValue = State & {
  discovered: ClueId[]
  difficulty: Difficulty
  dispatch: React.Dispatch<Action>
  explore: (location: LocationId) => void
  getCharacterStatus: (id: CharacterId) => InvestigationStatus
}

const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, 0, initialState)
  const hydratedRef = useRef(false)

  // Hydrate persisted state cleanly on client after first mount (avoids SSR mismatch)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STATE_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedSlice>
        dispatch({ type: 'hydrate', data: parsed })
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      hydratedRef.current = true
    }
  }, [])

  // Save state slice across sessions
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
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(toSave))
    } catch {
      // Ignore storage quota errors
    }
  }, [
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

  // Auto-dismiss discovery notice banner after 5.5s
  useEffect(() => {
    if (!state.discoveryNotice) return
    const timer = window.setTimeout(() => dispatch({ type: 'clearNotice' }), 5500)
    return () => window.clearTimeout(timer)
  }, [state.discoveryNotice])

  const discovered = useMemo(
    () => LOCATIONS.filter((l) => state.explored.includes(l.id)).flatMap((l) => l.clues),
    [state.explored],
  )

  const difficulty: Difficulty = state.playerProfile?.difficulty ?? 'detective'

  const explore = useCallback((location: LocationId) => dispatch({ type: 'explore', location }), [])

  const getCharacterStatus = useCallback(
    (id: CharacterId): InvestigationStatus =>
      state.characterStatuses[id] ?? characterById(id)?.defaultStatus ?? 'active_lead',
    [state.characterStatuses],
  )

  const value = useMemo(
    () => ({ ...state, discovered, difficulty, dispatch, explore, getCharacterStatus }),
    [state, discovered, difficulty, explore, getCharacterStatus],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used within GameProvider')
  return ctx
}
