import { buildSystemPrompt } from '@/lib/case-secrets'
import { SOLUTION as CASE_1_SOLUTION } from '@/lib/case-secrets'
import type { CharacterId } from '@/lib/case-data'
import { buildCase2SystemPrompt, CASE_2_SOLUTION } from './cz-0002/secrets'
import { buildCase3SystemPrompt, CASE_3_SOLUTION } from './cz-0003/secrets'
import { buildCase4SystemPrompt, CASE_4_SOLUTION } from './cz-0004/secrets'
import { buildCase5SystemPrompt, CASE_5_SOLUTION } from './cz-0005/secrets'
import { buildCase6SystemPrompt, CASE_6_SOLUTION } from './cz-0006/secrets'
import type { CaseKey, DiscoveryMemoryPayload } from './types'

export function buildCaseSystemPrompt(
  caseKey: CaseKey,
  characterId: string,
  memory: DiscoveryMemoryPayload,
): string {
  if (caseKey === 'cz-0006') {
    return buildCase6SystemPrompt(characterId, memory)
  }
  if (caseKey === 'cz-0005') {
    return buildCase5SystemPrompt(characterId, memory)
  }
  if (caseKey === 'cz-0004') {
    return buildCase4SystemPrompt(characterId, memory)
  }
  if (caseKey === 'cz-0003') {
    return buildCase3SystemPrompt(characterId, memory)
  }
  if (caseKey === 'cz-0002') {
    return buildCase2SystemPrompt(characterId, memory)
  }
  return buildSystemPrompt(characterId as CharacterId, memory)
}

export function getCaseSolution(caseKey: CaseKey) {
  if (caseKey === 'cz-0006') {
    return CASE_6_SOLUTION
  }
  if (caseKey === 'cz-0005') {
    return CASE_5_SOLUTION
  }
  if (caseKey === 'cz-0004') {
    return CASE_4_SOLUTION
  }
  if (caseKey === 'cz-0003') {
    return CASE_3_SOLUTION
  }
  if (caseKey === 'cz-0002') {
    return CASE_2_SOLUTION
  }
  return CASE_1_SOLUTION
}
