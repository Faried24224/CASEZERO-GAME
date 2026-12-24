import { CASE_0001_BUNDLE } from './cz-0001'
import { CASE_0002_BUNDLE } from './cz-0002/data'
import type { CaseKey, GenericCaseBundle } from './types'

export const CASE_BUNDLES: Record<CaseKey, GenericCaseBundle> = {
  'cz-0001': CASE_0001_BUNDLE,
  'cz-0002': CASE_0002_BUNDLE,
}

export const CASE_LIST: GenericCaseBundle[] = [CASE_0001_BUNDLE, CASE_0002_BUNDLE]

export function isValidCaseKey(value: unknown): value is CaseKey {
  return value === 'cz-0001' || value === 'cz-0002'
}

export function getCaseBundle(caseKey: CaseKey): GenericCaseBundle {
  return CASE_BUNDLES[caseKey] ?? CASE_0001_BUNDLE
}
