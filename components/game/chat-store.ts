'use client'

import { Chat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai/ui'
import { getCaseBundle } from '@/lib/cases'
import type { CaseKey } from '@/lib/cases/types'

function storageKeyForCase(caseKey: CaseKey): string {
  return caseKey === 'cz-0001' ? 'casezero:chats:v1' : `casezero:chats:${caseKey}:v1`
}

const chats = new Map<string, Chat<UIMessage>>()

function mapKey(caseKey: CaseKey, id: string) {
  return `${caseKey}:${id}`
}

function loadStoredMessages(caseKey: CaseKey, id: string): UIMessage[] | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(storageKeyForCase(caseKey))
    if (!raw) return null
    const all = JSON.parse(raw) as Partial<Record<string, UIMessage[]>>
    const msgs = all[id]
    if (!Array.isArray(msgs) || msgs.length === 0) return null
    return msgs.filter(
      (m): m is UIMessage =>
        !!m &&
        typeof m === 'object' &&
        (m.role === 'user' || m.role === 'assistant') &&
        Array.isArray(m.parts),
    )
  } catch {
    return null
  }
}

export function persistChatMessages(caseKey: CaseKey, id: string, messages: UIMessage[]) {
  if (typeof window === 'undefined') return
  try {
    const key = storageKeyForCase(caseKey)
    const raw = window.localStorage.getItem(key)
    const all = raw ? (JSON.parse(raw) as Partial<Record<string, UIMessage[]>>) : {}
    all[id] = messages.slice(-40)
    window.localStorage.setItem(key, JSON.stringify(all))
  } catch {
    // Ignore storage quota or serialization errors
  }
}

export function getChat(caseKey: CaseKey, id: string) {
  const mk = mapKey(caseKey, id)
  let chat = chats.get(mk)
  if (!chat) {
    const bundle = getCaseBundle(caseKey)
    const character = bundle.characters.find((c) => c.id === id)
    const stored = loadStoredMessages(caseKey, id)
    const initialMessages: UIMessage[] =
      stored ??
      (character
        ? [{ id: `${caseKey}-${id}-greeting`, role: 'assistant', parts: [{ type: 'text', text: character.greeting }] }]
        : [])
    chat = new Chat<UIMessage>({
      id: `interrogation-${caseKey}-${id}`,
      transport: new DefaultChatTransport({ api: '/api/interrogate' }),
      messages: initialMessages,
    })
    chats.set(mk, chat)
  }
  return chat
}

export function resetChats(caseKey?: CaseKey) {
  if (!caseKey) {
    chats.clear()
    if (typeof window === 'undefined') return
    try {
      const allCases: CaseKey[] = ['cz-0001', 'cz-0002', 'cz-0003', 'cz-0004', 'cz-0005', 'cz-0006']
      for (const key of allCases) {
        window.localStorage.removeItem(storageKeyForCase(key))
      }
    } catch {
      // ignore
    }
    return
  }
  const prefix = `${caseKey}:`
  for (const k of Array.from(chats.keys())) {
    if (k.startsWith(prefix)) chats.delete(k)
  }
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(storageKeyForCase(caseKey))
  } catch {
    // ignore
  }
}
