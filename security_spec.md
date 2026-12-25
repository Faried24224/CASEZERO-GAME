# Case Zero Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and `/users/{userId}/caseSaves/{caseKey}` belongs exclusively to `request.auth.uid == userId`, with `ownerId == request.auth.uid` verified, immutable `ownerId`, and verified email required (`request.auth.token.email_verified == true`).
2. **Non-PII User Profile**: `/users/{userId}` stores only the in-game detective handle (`detectiveName`), age (`13..120`), preferred `difficulty`, `activeCaseKey`, and solved counters — never email, phone, or physical address.
3. **Path ID & Case Allowlist**: `{userId}` matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars) and `{caseKey}` must strictly equal `cz-0001`, `cz-0002`, or `cz-0003` and match `data.caseKey`.
4. **Strict Keys & No Ghost Fields**: Both `create` and `update` verify exact key allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update).
5. **Bounded Collections & No Raw Blobs**: Every string field and array has explicit `.size()` caps (`explored <= 15`, `inspectedClues <= 40`, `corroboratedClues <= 40`, `presentedPairs <= 120`, `linkedPairs <= 80`) and first-element type validation when non-empty.
6. **Temporal & Parent Integrity**: `createdAt == request.time` (immutable on update) and `updatedAt == request.time`. Creating or updating `/users/{userId}/caseSaves/{caseKey}` requires the parent `/users/{userId}` profile document to exist (`exists(...)` / Master Gate).
7. **No Blanket Collection Listing**: Listing `/users` is denied (`allow list: if false;`), and listing `/users/{userId}/caseSaves` requires owner UID + `resource.data.ownerId == request.auth.uid`.

## 2. Adversarial "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated read on profile**: `get(/users/uidA)` with `auth = null` -> DENIED.
2. **Cross-user profile read**: `get(/users/uidA)` signed in as `uidB` -> DENIED.
3. **Unverified email write**: `create /users/uidA` with `email_verified = false` -> DENIED.
4. **Identity spoofing**: `create /users/uidA` as `uidA` with `{ ownerId: "uidB", ... }` -> DENIED.
5. **Ghost / privilege field injection**: `create /users/uidA` adding `{ isAdmin: true }` or `{ role: "admin" }` -> DENIED (`hasOnly` rejects).
6. **Oversized detectiveName (DoW / resource poisoning)**: `detectiveName` of 5,000 chars -> DENIED (`<= 32`).
7. **Out-of-range age**: `detectiveAge: 5` or `999` -> DENIED (`13..120`).
8. **Mutating immutable createdAt or ownerId**: `update /users/uidA` changing `createdAt` or `ownerId` -> DENIED.
9. **Fake server timestamp**: `create /users/uidA/caseSaves/cz-0003` passing client timestamp instead of `request.time` -> DENIED.
10. **Invalid caseKey path/field**: `create /users/uidA/caseSaves/evil_case_999` -> DENIED.
11. **Unbounded array / Shadow key on CaseSave**: `update /users/uidA/caseSaves/cz-0003` with `inspectedClues` length 500 or `{ adminOverride: true }` -> DENIED.
12. **Blanket collection enumeration**: `list /users` even when authenticated -> DENIED (`allow list: if false;`).
