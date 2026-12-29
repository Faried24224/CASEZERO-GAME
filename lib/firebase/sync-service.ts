'use client'

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from './client'
import {
  sanitizeCaseSavePayload,
  sanitizeUserProfilePayload,
  VALID_CASE_KEYS,
  type CloudCaseSavePayload,
  type CloudUserProfilePayload,
} from './cloud-sync'
import { FirestoreOfflineError, handleFirestoreError, OperationType } from './errors'
import type { CaseKey } from '@/lib/cases/types'

export type CloudUserState = {
  profile: (CloudUserProfilePayload & { updatedAtMs: number }) | null
  saves: Partial<Record<CaseKey, CloudCaseSavePayload & { updatedAtMs: number }>>
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis()
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: unknown }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis()
  }
  return Date.now()
}

export async function fetchCloudUserState(uid: string): Promise<CloudUserState> {
  const userPath = `users/${uid}`
  const savesPath = `users/${uid}/caseSaves`

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new FirestoreOfflineError('Failed to get document because the client is offline.', OperationType.GET, userPath)
  }

  let profile: CloudUserState['profile'] = null
  try {
    const profileSnap = await getDoc(doc(db, 'users', uid))
    if (profileSnap.exists()) {
      const raw = profileSnap.data()
      const clean = sanitizeUserProfilePayload({
        ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : uid,
        detectiveName: typeof raw.detectiveName === 'string' ? raw.detectiveName : 'Detective',
        detectiveAge: typeof raw.detectiveAge === 'number' ? raw.detectiveAge : 32,
        difficulty: typeof raw.difficulty === 'string' ? raw.difficulty : 'detective',
        activeCaseKey: typeof raw.activeCaseKey === 'string' ? raw.activeCaseKey : 'cz-0001',
        totalSolved: typeof raw.totalSolved === 'number' ? raw.totalSolved : 0,
        bestScore: typeof raw.bestScore === 'number' ? raw.bestScore : 0,
      })
      profile = {
        ...clean,
        updatedAtMs: toMillis(raw.updatedAt),
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath)
  }

  const saves: CloudUserState['saves'] = {}
  try {
    const q = query(
      collection(db, 'users', uid, 'caseSaves'),
      where('ownerId', '==', uid),
      limit(25),
    )
    const snap = await getDocs(q)
    for (const d of snap.docs) {
      const raw = d.data()
      const key = typeof raw.caseKey === 'string' ? raw.caseKey : d.id
      if (!VALID_CASE_KEYS.has(key)) continue
      const clean = sanitizeCaseSavePayload({
        ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : uid,
        caseKey: key,
        accepted: Boolean(raw.accepted),
        explored: raw.explored,
        inspectedClues: raw.inspectedClues,
        corroboratedClues: raw.corroboratedClues,
        interviewedCharacters: raw.interviewedCharacters,
        discoveredCharacters: raw.discoveredCharacters,
        presentedPairs: raw.presentedPairs,
        linkedPairs: raw.linkedPairs,
        alibiStatusMap: raw.alibiStatusMap,
        characterStatusMap: raw.characterStatusMap,
        warrantAttempts: typeof raw.warrantAttempts === 'number' ? raw.warrantAttempts : 0,
        solved: Boolean(raw.solved),
        score: typeof raw.score === 'number' ? raw.score : 0,
        endingTier: typeof raw.endingTier === 'string' ? raw.endingTier : '',
      })
      saves[clean.caseKey] = {
        ...clean,
        updatedAtMs: toMillis(raw.updatedAt),
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, savesPath)
  }

  return { profile, saves }
}

export async function upsertCloudUserProfile(
  uid: string,
  input: Omit<CloudUserProfilePayload, 'ownerId'>,
): Promise<boolean> {
  const userPath = `users/${uid}`
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new FirestoreOfflineError('Client is offline.', OperationType.WRITE, userPath)
  }
  const clean = sanitizeUserProfilePayload({ ...input, ownerId: uid })
  const ref = doc(db, 'users', uid)

  let exists = false
  try {
    const existing = await getDoc(ref)
    exists = existing.exists()
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath)
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return true
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath)
    }
  } else {
    try {
      await updateDoc(ref, {
        detectiveName: clean.detectiveName,
        detectiveAge: clean.detectiveAge,
        difficulty: clean.difficulty,
        activeCaseKey: clean.activeCaseKey,
        totalSolved: clean.totalSolved,
        bestScore: clean.bestScore,
        updatedAt: serverTimestamp(),
      })
      return false
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath)
    }
  }
}

export async function upsertCloudCaseSave(
  uid: string,
  profileInput: Omit<CloudUserProfilePayload, 'ownerId'>,
  saveInput: Omit<CloudCaseSavePayload, 'ownerId'>,
): Promise<void> {
  // Parent user document must exist before Firestore rule allows creating caseSaves
  await upsertCloudUserProfile(uid, profileInput)

  const clean = sanitizeCaseSavePayload({ ...saveInput, ownerId: uid })
  const savePath = `users/${uid}/caseSaves/${clean.caseKey}`
  const ref = doc(db, 'users', uid, 'caseSaves', clean.caseKey)

  let exists = false
  try {
    const existing = await getDoc(ref)
    exists = existing.exists()
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath)
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, savePath)
    }
  } else {
    try {
      await updateDoc(ref, {
        accepted: clean.accepted,
        explored: clean.explored,
        inspectedClues: clean.inspectedClues,
        corroboratedClues: clean.corroboratedClues,
        interviewedCharacters: clean.interviewedCharacters,
        discoveredCharacters: clean.discoveredCharacters,
        presentedPairs: clean.presentedPairs,
        linkedPairs: clean.linkedPairs,
        alibiStatusMap: clean.alibiStatusMap,
        characterStatusMap: clean.characterStatusMap,
        warrantAttempts: clean.warrantAttempts,
        solved: clean.solved,
        score: clean.score,
        endingTier: clean.endingTier,
        updatedAt: serverTimestamp(),
      })
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, savePath)
    }
  }
}
