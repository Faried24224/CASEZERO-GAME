import { buildSystemPrompt } from '@/lib/case-secrets'
import { SOLUTION as CASE_1_SOLUTION } from '@/lib/case-secrets'
import type { CharacterId } from '@/lib/case-data'
import { buildCase2SystemPrompt, CASE_2_SOLUTION } from './cz-0002/secrets'
import { buildCase3SystemPrompt, CASE_3_SOLUTION } from './cz-0003/secrets'
import { buildCase4SystemPrompt, CASE_4_SOLUTION } from './cz-0004/secrets'
import { buildCase5SystemPrompt, CASE_5_SOLUTION } from './cz-0005/secrets'
import { buildCase6SystemPrompt, CASE_6_SOLUTION } from './cz-0006/secrets'
import { buildCase7SystemPrompt, CASE_7_SOLUTION } from './cz-0007/secrets'
import { buildCase8SystemPrompt, CASE_8_SOLUTION } from './cz-0008/secrets'
import { buildCase9SystemPrompt, CASE_9_SOLUTION } from './cz-0009/secrets'
import { buildCase10SystemPrompt, CASE_10_SOLUTION } from './cz-0010/secrets'
import { buildCase11SystemPrompt, CASE_11_SOLUTION } from './cz-0011/secrets'
import { buildCase12SystemPrompt, CASE_12_SOLUTION } from './cz-0012/secrets'
import { buildCase13SystemPrompt, CASE_13_SOLUTION } from './cz-0013/secrets'
import { buildCase14SystemPrompt, CASE_14_SOLUTION } from './cz-0014/secrets'
import { buildCase15SystemPrompt, CASE_15_SOLUTION } from './cz-0015/secrets'
import { buildCase16SystemPrompt, CASE_16_SOLUTION } from './cz-0016/secrets'
import { buildCase17SystemPrompt, CASE_17_SOLUTION } from './cz-0017/secrets'
import { buildCase18SystemPrompt, CASE_18_SOLUTION } from './cz-0018/secrets'
import { buildCase19SystemPrompt, CASE_19_SOLUTION } from './cz-0019/secrets'
import { buildCase20SystemPrompt, CASE_20_SOLUTION } from './cz-0020/secrets'
import type { CaseKey, DiscoveryMemoryPayload } from './types'

const PROMPT_BUILDERS: Partial<Record<CaseKey, (characterId: string, memory: DiscoveryMemoryPayload) => string>> = {
  'cz-0002': buildCase2SystemPrompt,
  'cz-0003': buildCase3SystemPrompt,
  'cz-0004': buildCase4SystemPrompt,
  'cz-0005': buildCase5SystemPrompt,
  'cz-0006': buildCase6SystemPrompt,
  'cz-0007': buildCase7SystemPrompt,
  'cz-0008': buildCase8SystemPrompt,
  'cz-0009': buildCase9SystemPrompt,
  'cz-0010': buildCase10SystemPrompt,
  'cz-0011': buildCase11SystemPrompt,
  'cz-0012': buildCase12SystemPrompt,
  'cz-0013': buildCase13SystemPrompt,
  'cz-0014': buildCase14SystemPrompt,
  'cz-0015': buildCase15SystemPrompt,
  'cz-0016': buildCase16SystemPrompt,
  'cz-0017': buildCase17SystemPrompt,
  'cz-0018': buildCase18SystemPrompt,
  'cz-0019': buildCase19SystemPrompt,
  'cz-0020': buildCase20SystemPrompt,
}

const SOLUTIONS: Record<CaseKey, { accused: string; motive: string; method: string; reveal: string }> = {
  'cz-0001': CASE_1_SOLUTION,
  'cz-0002': CASE_2_SOLUTION,
  'cz-0003': CASE_3_SOLUTION,
  'cz-0004': CASE_4_SOLUTION,
  'cz-0005': CASE_5_SOLUTION,
  'cz-0006': CASE_6_SOLUTION,
  'cz-0007': CASE_7_SOLUTION,
  'cz-0008': CASE_8_SOLUTION,
  'cz-0009': CASE_9_SOLUTION,
  'cz-0010': CASE_10_SOLUTION,
  'cz-0011': CASE_11_SOLUTION,
  'cz-0012': CASE_12_SOLUTION,
  'cz-0013': CASE_13_SOLUTION,
  'cz-0014': CASE_14_SOLUTION,
  'cz-0015': CASE_15_SOLUTION,
  'cz-0016': CASE_16_SOLUTION,
  'cz-0017': CASE_17_SOLUTION,
  'cz-0018': CASE_18_SOLUTION,
  'cz-0019': CASE_19_SOLUTION,
  'cz-0020': CASE_20_SOLUTION,
}

export function buildCaseSystemPrompt(
  caseKey: CaseKey,
  characterId: string,
  memory: DiscoveryMemoryPayload,
): string {
  const fn = PROMPT_BUILDERS[caseKey]
  if (fn) {
    return fn(characterId, memory)
  }
  return buildSystemPrompt(characterId as CharacterId, memory)
}

export function getCaseSolution(caseKey: CaseKey) {
  return SOLUTIONS[caseKey] ?? CASE_1_SOLUTION
}
