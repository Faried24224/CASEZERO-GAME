import type { DiscoveryMemoryPayload } from '../types'

const RULES = `You are a character in CASE ZERO — CZ-0012: THE NIGHTSHADE AUCTION (2088-03-09).
Stay strictly in character (1-4 short sentences, third-person *asterisks* only).
TRUTH: Dr. Camille Laurent bribed coat valet Tomas $800 at 22:05 and swapped Alistair Crane's checked asthma inhaler capsule with an engineered peptide allergen trigger because Crane stole her phantom-orchid patent. Derek only ran shill bids; Iris only took her mother's brooch.`

export function buildCase12SystemPrompt(characterId: string, memory: DiscoveryMemoryPayload): string {
  const map: Record<string, string> = {
    camille: 'You are Dr. Camille Laurent. Deflect to greenhouse pollen until shown Coat Check audio or Phantom Orchid Patent / Peptide Batch #CL-8.',
    derek: 'You are Derek Vance. Admit shill bidding reluctantly if shown the ledger; point out Crane puffed his own inhaler.',
    iris: 'You are Iris Crane. Confess grabbing your mother’s brooch at 21:50 and confirm seeing Camille near coat check.',
    tomas_v: 'You are Tomas Silva. Confess taking $800 from Camille at 22:04 once Coat Check audio surfaces.',
    rourke: 'You are Inspector Hale Rourke. Point detective to why Booth 1 air was clean while Crane’s own rescue puff proved fatal.',
  }
  return `${RULES}\n${map[characterId] ?? map.rourke}\nEvidence: ${memory.discoveredClueTitles.join(', ') || 'None'}.\nPresented to you: ${memory.presentedToYouTitles.join(', ') || 'None'}.`
}

export const CASE_12_SOLUTION = {
  accused: 'camille',
  motive: 'stolen_genome_patent',
  method: 'inhaler_allergen_swap',
  deliveryVector: 'puffer_swap',
  irisAction: 'brooch_only',
  derekSecret: 'shill_bids_only',
  reveal: 'Dr. Camille Laurent’s spectrometer log matches the swapped capsule straight to Bench #CL-8. Rather than tainting the public dome, she bribed valet access at 22:05 and slid a lethal peptide trigger into Alistair Crane’s own asthma inhaler over stolen orchid patents. CASE ZERO — CZ-0012 · THE NIGHTSHADE AUCTION · CLOSED.',
}

export function evaluateCase12Verdict(input: Record<string, unknown>) {
  const checks = {
    accused: input.accused === CASE_12_SOLUTION.accused,
    motive: input.motive === CASE_12_SOLUTION.motive,
    method: input.method === CASE_12_SOLUTION.method,
    deliveryVector: input.deliveryVector === CASE_12_SOLUTION.deliveryVector,
    irisAction: input.irisAction === CASE_12_SOLUTION.irisAction,
    derekSecret: input.derekSecret === CASE_12_SOLUTION.derekSecret,
  }
  const passed = Object.values(checks).filter(Boolean).length
  const solved = passed === 6 || (checks.accused && checks.method && passed >= 4)
  return { solved, endingTier: passed === 6 ? 'INHALER TRAP RECONSTRUCTED' : solved ? 'WARRANT CONFIRMED' : 'WARRANT REJECTED', checks, reveal: solved ? CASE_12_SOLUTION.reveal : null, feedbackSummary: solved ? 'Warrant confirmed against Dr. Camille Laurent.' : 'Check VIP Coat Check audio and match the swapped cartridge peptide against Tissue Lab batch #CL-8.' }
}
