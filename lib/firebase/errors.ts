'use client'

import { auth } from './client'

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string
  operationType: OperationType
  path: string | null
  authInfo: {
    userId?: string | null
    email?: string | null
    emailVerified?: boolean | null
    isAnonymous?: boolean | null
    tenantId?: string | null
    providerInfo?: {
      providerId?: string | null
      email?: string | null
    }[]
  }
}

export class FirestoreOfflineError extends Error {
  readonly operationType: OperationType
  readonly path: string | null

  constructor(message: string, operationType: OperationType, path: string | null) {
    super(message)
    this.name = 'FirestoreOfflineError'
    this.operationType = operationType
    this.path = path
  }
}

export function isFirestoreOfflineError(error: unknown): boolean {
  if (error instanceof FirestoreOfflineError) return true
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : ''
  if (code === 'unavailable' || code === 'failed-precondition') {
    const msg = error instanceof Error ? error.message.toLowerCase() : ''
    if (code === 'unavailable' || msg.includes('offline')) return true
  }
  const message = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase()
  return (
    message.includes('the client is offline') ||
    message.includes('client is offline') ||
    message.includes('network-request-failed') ||
    message.includes('failed to fetch') ||
    message.includes('network error')
  )
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  if (isFirestoreOfflineError(error)) {
    const msg = error instanceof Error ? error.message : 'Client is offline.'
    throw new FirestoreOfflineError(msg, operationType, path)
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo))
  throw new Error(JSON.stringify(errInfo))
}
