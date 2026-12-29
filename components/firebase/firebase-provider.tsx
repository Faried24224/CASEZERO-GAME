'use client'

import { onAuthStateChanged, type User } from 'firebase/auth'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { auth, signInWithGoogle, signOutFromCloud } from '@/lib/firebase/client'
import {
  fetchCloudUserState,
  upsertCloudCaseSave,
  type CloudUserState,
} from '@/lib/firebase/sync-service'
import { isFirestoreOfflineError } from '@/lib/firebase/errors'
import type { CloudCaseSavePayload, CloudUserProfilePayload } from '@/lib/firebase/cloud-sync'

type FirebaseContextValue = {
  user: User | null
  authReady: boolean
  signingIn: boolean
  cloudSyncing: boolean
  lastSyncedAt: string | null
  syncError: string | null
  signIn: () => Promise<User | null>
  signOut: () => Promise<void>
  pullCloudState: (uid?: string) => Promise<CloudUserState | null>
  pushCloudState: (
    profile: Omit<CloudUserProfilePayload, 'ownerId'>,
    save: Omit<CloudCaseSavePayload, 'ownerId'>,
  ) => Promise<boolean>
  clearSyncError: () => void
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null)

function friendlyAuthMessage(err: unknown): string {
  if (isFirestoreOfflineError(err)) return 'Offline — local progress saved cleanly.'
  const msg = err instanceof Error ? err.message : String(err)
  if (msg.includes('popup-closed-by-user')) return 'Sign-in cancelled before completion.'
  if (msg.includes('popup-blocked')) return 'Browser blocked the sign-in window. Allow popups (or open in Chrome/Safari) to link cloud saves.'
  if (msg.includes('unauthorized-domain')) return 'This domain is not yet allowed for Google Sign-In in Firebase Auth.'
  if (msg.includes('operation-not-supported-in-this-environment') || msg.includes('web-storage-unsupported')) {
    return 'This embedded browser blocked sign-in cookies. Open the game directly in Chrome or Safari to sync.'
  }
  if (msg.includes('disallowed_useragent')) return 'Google blocks sign-in inside in-app browsers. Open in Chrome or Safari to sync.'
  if (msg.includes('offline')) return 'Offline — local progress saved cleanly.'
  if (msg.startsWith('{')) return 'Cloud sync permission check failed. Local precinct save remains active.'
  return 'Could not connect to cloud sync right now. Local progress stays safe.'
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const [cloudSyncing, setCloudSyncing] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setAuthReady(true)
      if (!nextUser) {
        setSyncError(null)
      }
    })
    return () => unsub()
  }, [])

  const signIn = useCallback(async () => {
    setSigningIn(true)
    setSyncError(null)
    try {
      const cred = await signInWithGoogle()
      return cred.user
    } catch (err) {
      setSyncError(friendlyAuthMessage(err))
      return null
    } finally {
      setSigningIn(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    setSyncError(null)
    try {
      await signOutFromCloud()
      setLastSyncedAt(null)
    } catch (err) {
      setSyncError(friendlyAuthMessage(err))
    }
  }, [])

  const pullCloudState = useCallback(
    async (explicitUid?: string): Promise<CloudUserState | null> => {
      const activeUser = explicitUid ? { uid: explicitUid, emailVerified: true } : user
      if (!activeUser || !activeUser.emailVerified) return null
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncError('Offline — local progress saved cleanly.')
        return null
      }
      setCloudSyncing(true)
      setSyncError(null)
      try {
        const snapshot = await fetchCloudUserState(activeUser.uid)
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
        return snapshot
      } catch (err) {
        setSyncError(friendlyAuthMessage(err))
        return null
      } finally {
        setCloudSyncing(false)
      }
    },
    [user],
  )

  const pushCloudState = useCallback(
    async (
      profile: Omit<CloudUserProfilePayload, 'ownerId'>,
      save: Omit<CloudCaseSavePayload, 'ownerId'>,
    ): Promise<boolean> => {
      if (!user || !user.emailVerified) return false
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncError('Offline — local progress saved cleanly.')
        return false
      }
      setCloudSyncing(true)
      setSyncError(null)
      try {
        await upsertCloudCaseSave(user.uid, profile, save)
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
        return true
      } catch (err) {
        setSyncError(friendlyAuthMessage(err))
        return false
      } finally {
        setCloudSyncing(false)
      }
    },
    [user],
  )

  const clearSyncError = useCallback(() => setSyncError(null), [])

  const value = useMemo<FirebaseContextValue>(
    () => ({
      user,
      authReady,
      signingIn,
      cloudSyncing,
      lastSyncedAt,
      syncError,
      signIn,
      signOut,
      pullCloudState,
      pushCloudState,
      clearSyncError,
    }),
    [
      user,
      authReady,
      signingIn,
      cloudSyncing,
      lastSyncedAt,
      syncError,
      signIn,
      signOut,
      pullCloudState,
      pushCloudState,
      clearSyncError,
    ],
  )

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext)
  if (!ctx) throw new Error('useFirebase must be used within FirebaseProvider')
  return ctx
}
