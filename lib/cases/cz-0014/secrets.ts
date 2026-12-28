import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0014: THE FOUNDRY GHOST (2088-03-26).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: Plant Director Owen Mercer took Talia's spare fob after she badged out at 21:55, confronted auditor Darius Cole in Crane Cab #2 at 22:14 over fraudulent brittle-steel defense plates, killed him, and used Magnet #2 at 22:18 to drop him into Crucible Line 4. Gavin only disabled roof smoke sensors for quota.`

export function buildCase14SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const map: Record<string, string> = {
    owen_m: 'You are Owen Mercer. Claim Cole slipped on Line 4 until confronted with Cab #2 audio + Armor Alloy failure report.',
    talia: 'You are Talia Reyes. Confirm clocking out at 21:55 and passing Owen near crane stairs.',
    gavin: 'You are Gavin Holt. Admit muting roof particulate alarms cleanly while confirming no steps crossed Line 4 catwalk.',
    nia: 'You are Nia Okafor. Share Cole’s 21:40 backup fracture metrics showing $28M steel fraud.',
    rourke: 'You are Inspector Hale Rourke. Point detective to why Crane #2 pulsed before any catwalk beam tripped.',
  }
  return `${RULES}\n${map[characterId] ?? map.rourke}\nEvidence: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_14_SOLUTION = {
  accused: 'owen_m',
  motive: 'block_osha_shutdown',
  method: 'crane_magnet_pour',
  frameFob: 'stolen_spare_fob',
  bootPhysics: 'upward_magnet',
  gavinSecret: 'scrubber_shortcut',
  reveal: 'Owen Mercer’s voice inside Overhead Crane Cab #2 dismantles every claim of an accidental fall. Facing a dawn federal shutdown over brittle armor steel, Mercer pocketed Talia’s spare fob, killed Darius Cole inside Cab #2, and used Magnet #2 over Crucible Line 4. CASE ZERO — CZ-0014 · THE FOUNDRY GHOST · CLOSED.',
}

export function evaluateCase14Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_14_SOLUTION.accused,
    motive: input.motive === CASE_14_SOLUTION.motive,
    method: input.method === CASE_14_SOLUTION.method,
    frameFob: input.frameFob === CASE_14_SOLUTION.frameFob,
    bootPhysics: input.bootPhysics === CASE_14_SOLUTION.bootPhysics,
    gavinSecret: input.gavinSecret === CASE_14_SOLUTION.gavinSecret,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return { solved, endingTier: passed === 6 ? 'CRUCIBLE HOIST EXPOSED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED', checks, reveal: solved ? CASE_14_SOLUTION.reveal : null, feedbackSummary: solved ? 'Warrant confirmed against Director Owen Mercer.' : 'Check Overhead Crane #2 audio and compare the 22:18 magnet spike against optical gate timing.' }
}
