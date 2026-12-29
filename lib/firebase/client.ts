'use client'

import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth'
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore'
import firebaseConfig from '../../firebase-applet-config.json'

const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      { experimentalForceLongPolling: true },
      firebaseConfig.firestoreDatabaseId,
    )
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId)
  }
}

// CRITICAL: Pass explicit firestoreDatabaseId rather than default database
export const db = createFirestoreInstance()
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()

let connectionTested = false

export async function testFirestoreConnection(): Promise<void> {
  if (typeof window === 'undefined' || connectionTested) return
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    window.addEventListener('online', () => void testFirestoreConnection(), { once: true })
    return
  }
  connectionTested = true
  try {
    await getDocFromServer(doc(db, 'test', 'connection'))
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('client is offline')) {
      console.warn(
        'Firestore connection check: client is currently offline; local precinct saves remain active.',
      )
    }
  }
}

if (typeof window !== 'undefined') {
  void testFirestoreConnection()
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider)
}

export async function signOutFromCloud() {
  return signOut(auth)
}
