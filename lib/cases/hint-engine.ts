import { isValidCaseKey } from './index'
import type { CaseKey, GenericAlibi, GenericCaseBundle } from './types'

export const DAILY_HINT_STORAGE_KEY = 'casezero:daily-hint:v1'

export type DailyHintRecord = {
  date: string
  used: boolean
  hintText: string | null
  caseKey: CaseKey | null
}

/** Local calendar date key (YYYY-MM-DD) so daily hint resets cleanly each day. */
export function getTodayKey(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function loadDailyHintState(): DailyHintRecord {
  const today = getTodayKey()
  if (typeof window === 'undefined') {
    return { date: today, used: false, hintText: null, caseKey: null }
  }
  try {
    const raw = window.localStorage.getItem(DAILY_HINT_STORAGE_KEY)
    if (!raw) return { date: today, used: false, hintText: null, caseKey: null }
    const parsed = JSON.parse(raw) as Partial<DailyHintRecord>
    if (parsed.date !== today) {
      // New calendar day — reset automatically
      return { date: today, used: false, hintText: null, caseKey: null }
    }
    return {
      date: today,
      used: Boolean(parsed.used),
      hintText: typeof parsed.hintText === 'string' ? parsed.hintText : null,
      caseKey: isValidCaseKey(parsed.caseKey) ? parsed.caseKey : null,
    }
  } catch {
    return { date: today, used: false, hintText: null, caseKey: null }
  }
}

export function saveDailyHintState(record: DailyHintRecord) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DAILY_HINT_STORAGE_KEY, JSON.stringify(record))
  } catch {
    // ignore storage errors
  }
}

/**
 * Generates a fair, spoiler-free investigative hint from Inspector Hale Rourke
 * based strictly on what the player has not yet uncovered in the active case.
 * Never reveals the culprit outright and costs $0 in API calls.
 */
export function computeInspectorHint(params: {
  bundle: GenericCaseBundle
  explored: string[]
  discovered: string[]
  inspectedClues: string[]
  discoveredCharacters: string[]
  interviewedCharacters: string[]
  alibis: GenericAlibi[]
}): string {
  const {
    bundle,
    explored,
    discovered,
    inspectedClues,
    discoveredCharacters,
    interviewedCharacters,
    alibis,
  } = params

  // 1. Check for unexplored locations first (prefer unlocked ones)
  const unexploredUnlockedLoc = bundle.locations.find((l) => {
    if (explored.includes(l.id)) return false
    const req = bundle.locationRequirements?.[l.id]
    return !req || req.requiredClues.every((cid) => discovered.includes(cid))
  })
  if (unexploredUnlockedLoc) {
    if (bundle.id === 'cz-0020') {
      return `Rourke lowers his Precinct cipher pad: "Check every clearance badge below Grade 1, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0019') {
      return `Rourke glances toward the amber doorway: "Follow the gas trap out to the street, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0018') {
      return `Rourke points to the VTOL tarmac strip: "Storm ice didn’t write hex code, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0017') {
      return `Rourke taps the brass docket cart: "Zero steel at Gate B just rules out steel, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0016') {
      return `Rourke points at the depth chart: "Match the diver’s bell timestamp against surface valve commands. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0015') {
      return `Rourke points at the scorched chair base: "Clean tox just clears drugs, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0014') {
      return `Rourke taps the automated crane log: "No ghost swung that steel billet, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0013') {
      return `Rourke checks the generator breaker chart: "Follow the 12-minute blackout, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0012') {
      return `Rourke peers past the glass dome: "Check who handled that rescue puffer at Coat Check. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0011') {
      return `Rourke taps the Frostbridge viaduct map: "Side doors stayed welded—look below the train frame. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0010') {
      return `Rourke checks his pocket watch: "Gideon is still alive somewhere inside the clocktower, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0009') {
      return `Rourke gestures toward the charred blueprint: "Don't stare at the flames, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0008') {
      return `Rourke points to the rig deck plan: "Clean water bottles don't lie, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0007') {
      return `Rourke taps the frozen conservatory blueprint: "No outer lock broke, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()}"`
    }
    if (bundle.id === 'cz-0006') {
      return `Rourke taps the Echelon Tower floorplan: "Keep checking the clocks, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()} Remember: looking guilty and causing a death aren't the same thing."`
    }
    if (bundle.id === 'cz-0005') {
      return `Rourke taps the Hollow Circle dossier map: "Keep digging, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()} Remember: don't confuse association with criminal orders."`
    }
    if (bundle.id === 'cz-0004') {
      return `Rourke slides the residence sketch toward you: "Don't settle for an easy confession, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()} Check the clocks before believing anyone's guilt."`
    }
    if (bundle.id === 'cz-0003') {
      return `Rourke taps the transit schematic: "Stop circling Halcyon Central, Detective. Sweep ${unexploredUnlockedLoc.name} next — ${unexploredUnlockedLoc.description.toLowerCase()} Compare telemetry before pressing the suspects again."`
    }
    return bundle.id === 'cz-0002'
      ? `Rourke lowers his signal scanner: "You're still missing ground truth, Detective. Get eyes on ${unexploredUnlockedLoc.name} — ${unexploredUnlockedLoc.description.toLowerCase()} Don't trust any tape until you've cleared every room."`
      : `Rourke taps the map on his desk: "Don't stare at the same corkboard all night, rookie. You haven't swept ${unexploredUnlockedLoc.name} yet. Send a team there and pull every record you can."`
  }

  // 2. Check for discovered clues the player hasn't opened/inspected closely (especially audio forensics)
  const uninspectedAudio = bundle.clues.find(
    (c) => discovered.includes(c.id) && c.audioForensics && !inspectedClues.includes(c.id),
  )
  if (uninspectedAudio) {
    return bundle.id === 'cz-0002'
      ? `Rourke leans over the audio deck: "You logged ${uninspectedAudio.title}, Detective, but you haven't actually run it through the Audio Forensics Lab. Play it closely — try reversing the track or aligning the scrambled packets."`
      : `Rourke nods toward the evidence tray: "You pulled ${uninspectedAudio.title}, rookie, but never played it back. Listen closely to the timestamps and what's behind the voices."`
  }

  const uninspected = bundle.clues.find((c) => discovered.includes(c.id) && !inspectedClues.includes(c.id))
  if (uninspected) {
    return `Rourke slides a file forward: "Read the fine print on ${uninspected.title} (${uninspected.kind}). Details buried on the back of a log beat ten guesses in an interrogation room."`
  }

  // 3. Check for discovered characters not yet interviewed
  const uninterviewed = bundle.characters.find(
    (c) => c.id !== 'rourke' && discoveredCharacters.includes(c.id) && !interviewedCharacters.includes(c.id),
  )
  if (uninterviewed) {
    return `Rourke rubs the back of his neck: "You unlocked ${uninterviewed.name}'s file (${uninterviewed.role}), yet nobody's sat across from them. Ask what they saw and press them with your recovered logs."`
  }

  // 4. Check for unverified key alibis
  const unverifiedKey = bundle.keyAlibiChecks.find((check) => {
    const alibi = alibis.find((a) => a.characterId === check.characterId)
    return !alibi || alibi.status === 'unverified'
  })
  if (unverifiedKey) {
    const ch = bundle.characters.find((c) => c.id === unverifiedKey.characterId)
    return `Rourke circles a line on the Alibis chart: "One claim is still hanging loose — ${ch?.name ?? unverifiedKey.label}. Cross-check their time window against your verified evidence pins before trusting a word."`
  }

  // 5. All major leads explored — give a sharp closing deduction nudge without naming the culprit
  if (bundle.id === 'cz-0020') {
    return `Rourke locks the sub-basement file: "Every room is cleared, Detective. Clear Maya’s 01:12 East Pier telemetry, match the 01:09 IA Chief override chip against Sgt. Cole’s bodycam audio, and unmask ARCHITECT."`
  }
  if (bundle.id === 'cz-0019') {
    return `Rourke taps the darkroom contact strip: "Every room is cleared, Detective. Pair Ezra’s 22:03 press voicemail with the camel coat fibers on the locked exterior damper, then link the surviving 1998 Dock 11 proof."`
  }
  if (bundle.id === 'cz-0018') {
    return `Rourke sets the blackbox tablet down: "Every hangar is cleared, Detective. Connect Bay 2’s 20:52 USB access to the signed 0m altitude hex dump and the $18M Zurich warning text."`
  }
  if (bundle.id === 'cz-0017') {
    return `Rourke points to the carved leather spine: "Every room is cleared, Detective. Link the zirconia shards in Exhibit Vol. IX to Gate B’s clerk cart bypass and the bench dictation loop."`
  }
  if (bundle.id === 'cz-0016') {
    return `Rourke closes the subsea ledger: "Every bulkhead is cleared, Detective. Compare Dive Bell #2’s 23:12 arrival against Valve 3C’s 23:08 activation from Surface Cabin #2 and Omar’s core canister."`
  }
  if (bundle.id === 'cz-0015') {
    return `Rourke taps the arena wiring chart: "Every booth is cleared, Detective. Pair Pod B’s scorched chair rail with the 21:05 160-BPM understage relay and the $12M match-fixing ledger."`
  }
  if (bundle.id === 'cz-0014') {
    return `Rourke closes the foundry log: "Every gantry is cleared, Detective. Match the upward boot tear against Crane #2’s 22:18 magnet drop, Talia’s 21:55 gate exit, and the brittle alloy report."`
  }
  if (bundle.id === 'cz-0013') {
    return `Rourke shuts the surgical chart: "Every ward is cleared, Detective. Match the 03:05 ICU voice buffer to Scrub Bay 2’s rigged potassium IV and Helena’s cartel extraction contract."`
  }
  if (bundle.id === 'cz-0012') {
    return `Rourke sets the orchid bell jar down: "Every wing is cleared, Detective. Match Booth 1’s synthetic peptide inhaler against VIP Coat Check’s 22:05 swap and Bench #CL-8’s stolen patent."`
  }
  if (bundle.id === 'cz-0011') {
    return `Rourke rolls up the Frostbridge map: "Every relay is cleared, Detective. Connect Car #3’s belly-hatch scoring to the Span 7 cargo drone radar and Desk #1’s manual CO2 override."`
  }
  if (bundle.id === 'cz-0010') {
    return `Rourke points toward the clockface: "Every room is cleared, Detective. Filter the Belfry Chime Audio for SOS pipe taps, check who rode Streetcar #12 at 19:53, and dispatch rescue to the Cistern before 23:45."`
  }
  if (bundle.id === 'cz-0009') {
    return `Rourke closes the arson folder: "Every room is cleared, Detective. Put three facts together: why Sterling's lungs had zero soot, who held RF Keyfob DM-01 42 minutes after Samira clocked out, and whose tuxedo left fibers on the shut sprinkler wheel."`
  }
  if (bundle.id === 'cz-0008') {
    return `Rourke sets the chilled specimen bag down: "Every deck is cleared, Detective. Compare the clean bottled water test against Freezer Tray #4's lipid ice spheres, then follow the 14:20 saxitoxin draw."`
  }
  if (bundle.id === 'cz-0007') {
    return `Rourke taps the conservatory manifest: "Every floor is cleared, Detective. Compare Freight Crate #19-B's 92 kg weight against the 18:22 Vault Intercom Buffer and trace the remote purge trigger."`
  }
  if (bundle.id === 'cz-0006') {
    return `Rourke sets down the Room 909 folder: "Every floor is cleared, Detective. Compare the 19:30–20:15 forensic clock against Victor's 21:08 return, then separate unrelated cover-ups from what actually happened inside Suite 909."`
  }
  if (bundle.id === 'cz-0005') {
    return `Rourke leans over the network chart: "Every room is cleared, Detective. Separate three facts before filing: which layer actually authorized Richard's silencing, whether the former member vanished alive or worse, and who genuinely believed the charitable front."`
  }
  if (bundle.id === 'cz-0004') {
    return `Rourke taps the forensic clock: "You have the full residence record on your board, Detective. Ask three questions: can Amara's 20:40 confession match the 21:41 flatline, whose badge re-entered after 21:20, and what did Richard plan to expose?"`
  }
  if (bundle.id === 'cz-0003') {
    return `Rourke sets his transit pass down: "You have the full Line 9 record on your board, Detective. Trace three questions: who could order an authority-wide camera blackout, whose deleted archive matches a silver briefcase, and which maintenance technician had hatch access during that two-minute window."`
  }
  if (bundle.id === 'cz-0002') {
    return `Rourke sets his coffee down: "Every piece is on your board, Detective. Ask yourself two questions: why did nobody hear the 02:17 clip live, and which station key signed both the offline cache and the Relay 4 vocoder patch?"`
  }
  return `Rourke leans back and sighs: "You've got the whole board lit up, rookie. Put three threads together: who could reach a sealed penthouse remotely, whose legacy key was never revoked, and who lost billions on the patent."`
}

export function getInspectorBriefingIntro(caseKey: CaseKey): {
  headline: string
  briefingLines: string[]
  suspectLeadNote: string
} {
  if (caseKey === 'cz-0020') {
    return {
      headline: 'Precinct 9 Season Finale — Sub-Basement Evidence Cage #7',
      briefingLines: [
        'This hits home, Detective. At 01:12 a military thermite charge gutted Evidence Cage #7 right below our boots, killing Sgt. Thomas Cole and destroying the original syndicate mole drives.',
        'Internal Affairs sealed the floor within minutes because Patrol Officer Maya Lin’s melted precinct badge turned up in the ash—yet Maya swears she was 12 km away at East Pier.',
        'Clear Maya’s cruiser telemetry, pull the air-gapped vault door chip that IA missed, and trace who inside Precinct 9 is hiding under codename ARCHITECT.',
      ],
      suspectLeadNote: 'IA Brass, Partner, Custodian & Special Counsel Logged',
    }
  }
  if (caseKey === 'cz-0019') {
    return {
      headline: 'Precinct 9 Hazmat Inquiry — Silvergrain Analog Darkroom',
      briefingLines: [
        'Watch your footing around the wash sinks, Detective. Photojournalist Ezra Novak died of acute sulfur gas inside his light-trap darkroom behind a jammed revolving cylinder.',
        'Early notes blamed an accidental chemical mix—yet printer’s lead wedged the door shut from the hallway, bleach doesn’t belong in film baths, and a 1998 glass plate vanished into ash.',
        'Check who slipped out of Rotary Hall early, trace coat fibers on the exterior exhaust damper, and listen to Ezra’s final press voicemail.',
      ],
      suspectLeadNote: 'Councilman, Darkroom Niece, Supplier & Metro Reporter Logged',
    }
  }
  if (caseKey === 'cz-0018') {
    return {
      headline: 'Precinct 9 High-Altitude Brief — Apex Zenith Sky-Port',
      briefingLines: [
        'Keep your eyes on the software, Detective. Aerospace founder Sasha Vermeer died of hypoxia at 9,000 meters aboard her autonomous VTOL while cockpit gauges falsely read ground level.',
        'Flight regulators jumped straight to high-altitude pitot icing, yet Tower logs caught an unscheduled manual USB hookup inside Bay 2 twenty minutes before liftoff.',
        'Match who unlocked Bay 2’s port against the signed altitude hex dump and trace the $18M Zurich blueprint escrow warning.',
      ],
      suspectLeadNote: 'Avionics Chief, Operations Pilot, Rival CEO & Telemetry Analyst Logged',
    }
  }
  if (caseKey === 'cz-0017') {
    return {
      headline: 'Precinct 9 Judicial Briefing — Meridian Supreme Hall of Justice',
      briefingLines: [
        'Strange mechanics inside Chambers 3, Detective. Judge Harriet Sterling took a single fatal round fifteen minutes before an antitrust ruling—yet every courthouse metal gate scanned zero steel.',
        'Bailiff Frank Marlow carries an unlogged .38 revolver and slipped down the hall for coffee, making him an obvious target if you ignore ballistics.',
        'Look closer at the non-metallic barrel shards, audit how Exhibit Vol. IX rode inside the clerk cart past Gate B, and check who faced criminal perjury at eight.',
      ],
      suspectLeadNote: 'Defense Litigator, Bailiff, Law Clerk & Special Prosecutor Logged',
    }
  }
  if (caseKey === 'cz-0016') {
    return {
      headline: 'Precinct 9 Subsea Dispatch — Harbor Bulkhead Sector 9',
      briefingLines: [
        'Seventy meters under harbor chop, Detective. Surveyor Nora Lindqvist drowned inside caisson Chamber C after an automated flood valve slammed shut over her seawall cores.',
        'Trainee diver Sam Kowalski caught the blame when his transponder pinged outside her viewport—yet timestamps matter under pressure.',
        'Check when Dive Bell #2 actually left the surface versus when Valve 3C locked from the control barge, and recover Nora’s pneumatic sample tube.',
      ],
      suspectLeadNote: 'Contractor, Trainee Diver, PLC Engineer & Pier Watchman Logged',
    }
  }
  if (caseKey === 'cz-0015') {
    return {
      headline: 'Precinct 9 Cyber-Crime Brief — Apex Coliseum Esports',
      briefingLines: [
        'Ten thousand fans watched it happen live, Detective. Star prodigy Kaito Tanaka convulsed fatally inside soundproof Player Pod B from 340 volts straight up his chair frame.',
        'Arena medics jumped to illegal neural stims, yet Kaito’s blood screen is zero—and somebody clipped a conditional 160-BPM ground-fault jumper onto the understage rack.',
        'Play the halftime understage mic, check Viktor Kroll’s $12M match-fixing tablet, and check Coach Jin Park’s side cleanly.',
      ],
      suspectLeadNote: 'Franchise Owner, Coach, Electrician & League Caster Logged',
    }
  }
  if (caseKey === 'cz-0014') {
    return {
      headline: 'Precinct 9 Industrial Homicide — Vulkan Automated Foundry',
      briefingLines: [
        'No ghosts in a steel mill, Detective. Union auditor Darius Cole vanished beside Crucible Pour Line 4 leaving a single torn work boot behind.',
        'Management blames a reckless catwalk fall, yet Overhead Crane #2 swung unscheduled at 22:18 ninety seconds BEFORE any floor optical curtain tripped.',
        'Play Crane Cab #2’s voice buffer, clear Talia Reyes’s 21:55 gate exit, and uncover what brittle armor-plate alloy failure report Cole carried.',
      ],
      suspectLeadNote: 'Plant Director, Crane Operator, Shift Foreman & Union Advocate Logged',
    }
  }
  if (caseKey === 'cz-0013') {
    return {
      headline: 'Precinct 9 ICU Inquiry — St. Jude Neural & Prosthetic Clinic',
      briefingLines: [
        'A twelve-minute blackout down in the subterranean wing, Detective. Night surgeon Dr. Rowan Bell coded from potassium arrest inside Scrub Bay 2 while John Doe #44 vanished from ICU Bed 4.',
        'Hospital brass blames a routine city substation sag, yet Backup Generator #2 tripped offline seconds after Bell refused an illegal cortical chip extraction.',
        'Listen to ICU Bed 4’s voice buffer, check the Scrub Bay 2 narcotics log, and inspect Helena Cho’s vault safe.',
      ],
      suspectLeadNote: 'Clinic Director, Night Resident, ICU Nurse & Facilities Tech Logged',
    }
  }
  if (caseKey === 'cz-0012') {
    return {
      headline: 'Precinct 9 Botanical Brief — Veridian Bio-Dome',
      briefingLines: [
        'Humid glass hides subtle poisons, Detective. Wealthy collector Alistair Crane collapsed inside sealed Bidding Booth #1 seconds after puffing his own rescue asthma inhaler.',
        'Booth champagne and greenhouse orchid mist both tested clean—only Crane’s inhaler cartridge carried synthetic bradykinin allergen peptide.',
        'Pull the 22:05 VIP Coat Check camera audio, verify auctioneer shill bids separately, and trace peptide Bench #CL-8 in the Tissue Lab.',
      ],
      suspectLeadNote: 'Geneticist, Auctioneer, Niece & VIP Coat Valet Logged',
    }
  }
  if (caseKey === 'cz-0011') {
    return {
      headline: 'Precinct 9 Rail Heist Briefing — Frostbridge Mag-Lev Convoy',
      briefingLines: [
        'Impossible on paper, Detective. Sixty million in bearer notes vanished out of Car #3 aboard an automated mag-lev train moving 180 km/h—killing Guard Caleb Ward via vestibule CO2 purge.',
        'Every side door and inter-car seal remained pressure-locked from departure to terminus.',
        'Look underneath Car #3 over Span 7, pull Dispatch Relay Alpha’s manual override buffer, and clear petty caboose secrets from homicide.',
      ],
      suspectLeadNote: 'Route Dispatcher, Lead Courier, Caboose Guard & Rail Engineer Logged',
    }
  }
  if (caseKey === 'cz-0010') {
    return {
      headline: 'Precinct 9 Urgent Dispatch — Chronos Clocktower',
      briefingLines: [
        'No time to burn, Detective. Master Horologist Gideon Vance vanished from the bolted 12th-floor Belfry Workshop at 20:00, leaving behind a shattered watch stopped at 20:14.',
        'Seconds after he vanished, the tower chimes started ringing an irregular melody across the district. Listen underneath those bells—someone may be tapping for air.',
        'Arthur Kensington yelled at Gideon at 19:45, yet check every transit stamp and audio pipe trace before jumping at the loudest suspect.',
      ],
      suspectLeadNote: 'Guild Personnel, Conservator, Apprentice & Night Guard Logged',
    }
  }
  if (caseKey === 'cz-0009') {
    return {
      headline: 'Precinct 9 Arson-Homicide Briefing — Velvet Rotunda',
      briefingLines: [
        'Step carefully through the ash, Detective. Tonight’s 23:12 flash fire inside Velvet Rotunda Opera Theater looked like a rehearsal pyro mishap—until dental charts identified the corpse as CPA Owen Sterling.',
        'Sterling wore Lead Pyrotechnician Samira Kouri’s missing jacket, and basement sprinklers stayed bone-dry. Yet Samira badged out forty-two minutes before Cue #44 ever fired.',
        'Verify whether Sterling died before the flames, trace the $14M missing reconstruction escrow, and check who really skipped the donor gala.',
      ],
      suspectLeadNote: 'Producer, Pyrotechnician, Co-Owner & Fire Marshal Logged',
    }
  }
  if (caseKey === 'cz-0008') {
    return {
      headline: 'Precinct 9 Maritime Briefing — Aegis Rig-7',
      briefingLines: [
        'Storm chop cut off Aegis Rig-7 fourteen miles offshore, Detective. At 19:05, Chief Toxicologist Dr. Kenji Takahashi collapsed from fatal saxitoxin shock at the mess table.',
        'Every crew member drank from the exact same sealed batch of bottled mineral water—so how did poison hit only one man without touching the rest?',
        'Skipper Jonas Briggs shouted at Kenji before dinner, yet loud threats aren’t chemistry. Check Freezer Tray #4 and Kenji’s 06:00 Coast Guard draft.',
      ],
      suspectLeadNote: 'Rig Crew, Lab Chemist, Skipper, Medic & Comms Tech Logged',
    }
  }
  if (caseKey === 'cz-0007') {
    return {
      headline: 'Precinct 9 Vault Briefing — Meridian Conservatory',
      briefingLines: [
        'Bundle up, Detective. During tonight’s Category-5 ice blackout, Chief Curator Dr. Henrik Solis froze to death inside Cryo-Archive Vault 4 alongside an opened seed canister and a wet-varnish painted forgery.',
        'Vault 4’s outer titanium lock never cycled from outside after 17:45—so somebody moved inside a sealed freezer.',
        'Check Freight Crate #19-B’s dock weight, test how slowly alkyd varnish dries at minus eighteen, and trace who remotely slammed the nitrogen purge.',
      ],
      suspectLeadNote: 'Director, Art Restorer, Cryo-Engineer & Freight Courier Logged',
    }
  }
  if (caseKey === 'cz-0006') {
    return {
      headline: 'Precinct 9 Intake Briefing — Room 909',
      briefingLines: [
        'Evening, Detective. Technology investor Adrian Cross was found dead inside Suite 909 at Echelon Tower Hotel — locked door, no forced entry, and no confirmed unauthorized access.',
        'Debt collector Victor Hale threatened Adrian earlier that day and returned later that evening, then kept quiet about his visit. That looks ugly on paper, so patrol flagged this as a suspected homicide.',
        'Don’t jump from panic to murder. Pin down the exact time of death, inspect the corridor recording gap, and separate unrelated secrets from what actually happened in Room 909.',
      ],
      suspectLeadNote: 'Primary Suspect, Hotel Staff, Witness & Family Logged',
    }
  }
  if (caseKey === 'cz-0005') {
    return {
      headline: 'Precinct 9 Taskforce Briefing — The Hollow Circle',
      briefingLines: [
        'Good to have you back, Detective. Solving Richard Adebayo’s murder cracked open something much bigger than one family.',
        'The encrypted archive seized from Gabriel’s records outlines a layered network called The Hollow Circle — recruiters, inner-circle fixers, coerced officials, slush accounts, and one unidentified authority referred to only as “The Trustee.”',
        'A former member called us hours ago warning leadership knows we started looking, then vanished before we could sit down with her. Don’t confuse association with guilt — prove who gave the order and separate every layer on hard evidence.',
      ],
      suspectLeadNote: 'Network Figures, Witnesses & Taskforce Analyst Logged',
    }
  }
  if (caseKey === 'cz-0004') {
    return {
      headline: 'Precinct 9 Intake Briefing — Adebayo Residence',
      briefingLines: [
        'Listen closely, Detective. Prominent businessman Richard Adebayo was just found dead inside his private study in Ridgecrest.',
        'His 23-year-old daughter, Amara, met patrol at the door and immediately confessed: “I killed my father.” Case closed? Not even close — she can’t explain why she did it, her memory has massive gaps, and the forensic clock doesn’t line up with her story.',
        'Treat that confession as a lead, not a verdict. Check the residence access logs, talk to Dr. Bakare at the lab, and find out what Richard was preparing to expose before tonight.',
      ],
      suspectLeadNote: 'Family Members, Solicitor & Forensic Specialist Logged',
    }
  }
  if (caseKey === 'cz-0003') {
    return {
      headline: 'Precinct 9 Intake Briefing — Helix Metro Line 9',
      briefingLines: [
        'Evening, Detective. Automated Line 9 just pulled into Halcyon Central with an impossible discrepancy inside Carriage 4.',
        'Three passengers saw a sixth man carrying a silver briefcase, and a corrupted CCTV frame shows his silhouette reflected in the glass. Yet Meridian Transit Authority swears only five passengers ever boarded — zero tickets, zero turnstile logs.',
        'Even weirder, someone dropped an encrypted message straight onto your Precinct terminal: "You are looking for someone who officially never existed. Stop searching for his name. Search for what he knew." Don’t buy the authority’s glitch excuse until every record and alibi lines up.',
      ],
      suspectLeadNote: 'Authority Personnel, Witnesses & Forensic Leads Logged',
    }
  }
  if (caseKey === 'cz-0002') {
    return {
      headline: 'Precinct 9 Intake Briefing — Night Signal FM',
      briefingLines: [
        'Listen up, Detective. Four days after we closed the Kade tower murder, late-night radio host Elias Voss vanished off the air.',
        'At 02:17 AM, thousands of listeners woke up with a 43-second warning from Elias cached on their phones — telling them not to trust the recording and not to play it backwards. Problem is, nobody remembers hearing it live.',
        'Three days later, Night Signal FM got a fresh plea for help in Elias’s voice. I brought in four persons of interest for questioning. None of them are clean until their clocks and carrier logs match.',
      ],
      suspectLeadNote: 'Suspects Detained / Brought In for Questioning',
    }
  }
  return {
    headline: 'Precinct 9 Intake Briefing — Aether Tower',
    briefingLines: [
      'Glad you’re on shift, Detective. Chief neural architect Dr. Silas Kade was found dead inside Penthouse 404 — top floor of Aether Tower, locked from the inside.',
      'No gun, no knife, no broken glass. His own Soul Splicer neural implant fried him right in his chair just before midnight, and his household android went blank right as it happened.',
      'I’ve had patrol bring in our primary suspects for questioning. Remember: everybody in this tower has a secret, so don’t chase the loud lie until you prove who had the window and the key.',
    ],
    suspectLeadNote: 'Suspects Detained / Brought In for Questioning',
  }
}
