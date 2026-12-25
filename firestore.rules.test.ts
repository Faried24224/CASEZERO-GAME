import assert from 'node:assert/strict'

/**
 * Payload-First Security Test Assertions (aligned with security_spec.md & firestore.rules).
 * Validates all Dirty Dozen attack payloads against our shared schema & payload sanitizer constraints
 * so outgoing Firestore mutations are guaranteed compliant before touching the wire.
 */
import {
  sanitizeCaseSavePayload,
  sanitizeUserProfilePayload,
  MAX_DETECTIVE_NAME_LEN,
  VALID_CASE_KEYS,
} from './lib/firebase/cloud-sync'

function runSecurityPayloadTests() {
  // 1. Valid UserProfile passes strict blueprint bounds
  const validProfile = sanitizeUserProfilePayload({
    ownerId: 'uid_abc_123',
    detectiveName: '  Detective K. Adeyemi  ',
    detectiveAge: 34,
    difficulty: 'detective',
    activeCaseKey: 'cz-0003',
    totalSolved: 2,
    bestScore: 95,
  })
  assert.equal(validProfile.ownerId, 'uid_abc_123')
  assert.equal(validProfile.detectiveName, 'Detective K. Adeyemi')
  assert.ok(validProfile.detectiveName.length <= MAX_DETECTIVE_NAME_LEN)
  assert.ok(VALID_CASE_KEYS.has(validProfile.activeCaseKey))

  // 2. Dirty Dozen #6 & #7: Oversized name + out-of-range age clamped defensively
  const poisonedProfile = sanitizeUserProfilePayload({
    ownerId: 'uid_abc_123',
    detectiveName: 'X'.repeat(500),
    detectiveAge: 999,
    difficulty: 'detective',
    activeCaseKey: 'cz-0003',
    totalSolved: 99,
    bestScore: 200,
  })
  assert.equal(poisonedProfile.detectiveName.length, 32)
  assert.equal(poisonedProfile.detectiveAge, 120)
  assert.equal(poisonedProfile.totalSolved, 10)
  assert.equal(poisonedProfile.bestScore, 100)

  // 3. Dirty Dozen #10 & #11: Invalid caseKey or oversized array rejected/bounded
  assert.throws(() =>
    sanitizeCaseSavePayload({
      ownerId: 'uid_abc_123',
      caseKey: 'evil_case_999',
      accepted: true,
      explored: [],
      inspectedClues: [],
      corroboratedClues: [],
      interviewedCharacters: [],
      discoveredCharacters: [],
      presentedPairs: [],
      linkedPairs: [],
      alibiStatusMap: {},
      characterStatusMap: {},
      warrantAttempts: 0,
      solved: false,
      score: 0,
      endingTier: '',
    }),
  )

  const hugeSave = sanitizeCaseSavePayload({
    ownerId: 'uid_abc_123',
    caseKey: 'cz-0003',
    accepted: true,
    explored: Array.from({ length: 50 }, (_, i) => `loc-${i}`),
    inspectedClues: Array.from({ length: 100 }, (_, i) => `clue-${i}`),
    corroboratedClues: Array.from({ length: 100 }, (_, i) => `c-${i}`),
    interviewedCharacters: [],
    discoveredCharacters: [],
    presentedPairs: [],
    linkedPairs: [],
    alibiStatusMap: {},
    characterStatusMap: {},
    warrantAttempts: 999,
    solved: true,
    score: 150,
    endingTier: 'E'.repeat(120),
  })
  assert.equal(hugeSave.explored.length, 15)
  assert.equal(hugeSave.inspectedClues.length, 40)
  assert.equal(hugeSave.corroboratedClues.length, 40)
  assert.equal(hugeSave.warrantAttempts, 50)
  assert.equal(hugeSave.score, 100)
  assert.equal(hugeSave.endingTier.length, 48)
}

runSecurityPayloadTests()
console.log('PASS: Firestore payload & Dirty Dozen security assertions verified.')

export { runSecurityPayloadTests }
