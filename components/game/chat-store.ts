'use client'

import { Chat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai/ui'
import { characterById, type CharacterId } from '@/lib/case-data'

const CHAT_STORAGE_KEY = 'casezero:chats:v1'
const chats = new Map<CharacterId, Chat<UIMessage>>()

function loadStoredMessages(id: CharacterId): UIMessage[] | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY)
    if (!raw) return null
    const all = JSON.parse(raw) as Partial<Record<CharacterId, UIMessage[]>>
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

export function persistChatMessages(id: CharacterId, messages: UIMessage[]) {
  if (typeof window === 'undefined') return
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY)
    const all = raw ? (JSON.parse(raw) as Partial<Record<CharacterId, UIMessage[]>>) : {}
    all[id] = messages.slice(-40)
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(all))
  } catch {
    // Ignore storage quota or serialization errors
  }
}

export function getChat(id: CharacterId) {
  let chat = chats.get(id)
  if (!chat) {
    const character = characterById(id)
    const stored = loadStoredMessages(id)
    const initialMessages: UIMessage[] =
      stored ??
      (character
        ? [{ id: `${id}-greeting`, role: 'assistant', parts: [{ type: 'text', text: character.greeting }] }]
        : [])
    chat = new Chat<UIMessage>({
      id: `interrogation-${id}`,
      transport: new DefaultChatTransport({ api: '/api/interrogate' }),
      messages: initialMessages,
    })
    chats.set(id, chat)
  }
  return chat
}

export function resetChats() {
  chats.clear()
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(CHAT_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
