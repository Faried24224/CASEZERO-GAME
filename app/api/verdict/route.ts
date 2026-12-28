import { getCaseBundle, isValidCaseKey } from '@/lib/cases'
import { evaluateCase3Verdict } from '@/lib/cases/cz-0003/secrets'
import { evaluateCase4Verdict } from '@/lib/cases/cz-0004/secrets'
import { evaluateCase5Verdict } from '@/lib/cases/cz-0005/secrets'
import { evaluateCase6Verdict } from '@/lib/cases/cz-0006/secrets'
import { evaluateCase7Verdict } from '@/lib/cases/cz-0007/secrets'
import { evaluateCase8Verdict } from '@/lib/cases/cz-0008/secrets'
import { evaluateCase9Verdict } from '@/lib/cases/cz-0009/secrets'
import { evaluateCase10Verdict } from '@/lib/cases/cz-0010/secrets'
import { evaluateCase11Verdict } from '@/lib/cases/cz-0011/secrets'
import { evaluateCase12Verdict } from '@/lib/cases/cz-0012/secrets'
import { evaluateCase13Verdict } from '@/lib/cases/cz-0013/secrets'
import { evaluateCase14Verdict } from '@/lib/cases/cz-0014/secrets'
import { evaluateCase15Verdict } from '@/lib/cases/cz-0015/secrets'
import { evaluateCase16Verdict } from '@/lib/cases/cz-0016/secrets'
import { evaluateCase17Verdict } from '@/lib/cases/cz-0017/secrets'
import { evaluateCase18Verdict } from '@/lib/cases/cz-0018/secrets'
import { evaluateCase19Verdict } from '@/lib/cases/cz-0019/secrets'
import { evaluateCase20Verdict } from '@/lib/cases/cz-0020/secrets'
import { getCaseSolution } from '@/lib/cases/server'
import type { CaseKey } from '@/lib/cases/types'

const EXTRA_SIX_POINT_EVALUATORS: Partial<
  Record<CaseKey, (input: Record<string, unknown>) => Record<string, unknown>>
> = {
  'cz-0011': evaluateCase11Verdict,
  'cz-0012': evaluateCase12Verdict,
  'cz-0013': evaluateCase13Verdict,
  'cz-0014': evaluateCase14Verdict,
  'cz-0015': evaluateCase15Verdict,
  'cz-0016': evaluateCase16Verdict,
  'cz-0017': evaluateCase17Verdict,
  'cz-0018': evaluateCase18Verdict,
  'cz-0019': evaluateCase19Verdict,
  'cz-0020': evaluateCase20Verdict,
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const caseKey = isValidCaseKey(body.caseId) ? body.caseId : 'cz-0001'
  const accused = typeof body.accused === 'string' ? body.accused : ''
  const motive = typeof body.motive === 'string' ? body.motive : ''
  const method = typeof body.method === 'string' ? body.method : ''

  const evaluator11To20 = EXTRA_SIX_POINT_EVALUATORS[caseKey]
  if (evaluator11To20) {
    const bundle = getCaseBundle(caseKey)
    const extraNames = (bundle.extraVerdictFields ?? []).map((f) => f.name)
    const payload: Record<string, unknown> = { accused, motive, method }
    for (const name of extraNames) {
      payload[name] = typeof body[name] === 'string' ? body[name] : ''
    }
    if (!accused || !motive || !method || extraNames.some((n) => !payload[n])) {
      return Response.json(
        { error: `All six ${bundle.number} verdict conclusions are required.` },
        { status: 400 },
      )
    }
    return Response.json(evaluator11To20(payload))
  }

  if (caseKey === 'cz-0010') {
    const victimLocation = typeof body.victimLocation === 'string' ? body.victimLocation : ''
    const chimeTampering = typeof body.chimeTampering === 'string' ? body.chimeTampering : ''
    const claraSecret = typeof body.claraSecret === 'string' ? body.claraSecret : ''
    if (!accused || !motive || !method || !victimLocation || !chimeTampering || !claraSecret) {
      return Response.json({ error: 'All six Case 10 rescue conclusions are required.' }, { status: 400 })
    }
    return Response.json(
      evaluateCase10Verdict({
        accused,
        motive,
        method,
        victimLocation,
        chimeTampering,
        claraSecret,
        discoveredCount: typeof body.discoveredCount === 'number' ? body.discoveredCount : undefined,
        inspectedCount: typeof body.inspectedCount === 'number' ? body.inspectedCount : undefined,
      }),
    )
  }

  if (caseKey === 'cz-0009') {
    const trueVictim = typeof body.trueVictim === 'string' ? body.trueVictim : ''
    const ignitionOrigin = typeof body.ignitionOrigin === 'string' ? body.ignitionOrigin : ''
    const samiraRole = typeof body.samiraRole === 'string' ? body.samiraRole : ''
    if (!accused || !motive || !method || !trueVictim || !ignitionOrigin || !samiraRole) {
      return Response.json({ error: 'All six Case 09 verdict conclusions are required.' }, { status: 400 })
    }
    return Response.json(
      evaluateCase9Verdict({
        accused,
        motive,
        method,
        trueVictim,
        ignitionOrigin,
        samiraRole,
        discoveredCount: typeof body.discoveredCount === 'number' ? body.discoveredCount : undefined,
        inspectedCount: typeof body.inspectedCount === 'number' ? body.inspectedCount : undefined,
      }),
    )
  }

  if (caseKey === 'cz-0008') {
    const deliveryVehicle = typeof body.deliveryVehicle === 'string' ? body.deliveryVehicle : ''
    const redHerringBriggs = typeof body.redHerringBriggs === 'string' ? body.redHerringBriggs : ''
    const motiveReport = typeof body.motiveReport === 'string' ? body.motiveReport : ''
    if (!accused || !motive || !method || !deliveryVehicle || !redHerringBriggs || !motiveReport) {
      return Response.json({ error: 'All six Case 08 verdict conclusions are required.' }, { status: 400 })
    }
    return Response.json(
      evaluateCase8Verdict({
        accused,
        motive,
        method,
        deliveryVehicle,
        redHerringBriggs,
        motiveReport,
        discoveredCount: typeof body.discoveredCount === 'number' ? body.discoveredCount : undefined,
        inspectedCount: typeof body.inspectedCount === 'number' ? body.inspectedCount : undefined,
      }),
    )
  }

  if (caseKey === 'cz-0007') {
    const crateEntry = typeof body.crateEntry === 'string' ? body.crateEntry : ''
    const paintingClue = typeof body.paintingClue === 'string' ? body.paintingClue : ''
    const kieranSecret = typeof body.kieranSecret === 'string' ? body.kieranSecret : ''
    if (!accused || !motive || !method || !crateEntry || !paintingClue || !kieranSecret) {
      return Response.json({ error: 'All six Case 07 verdict conclusions are required.' }, { status: 400 })
    }
    return Response.json(
      evaluateCase7Verdict({
        accused,
        motive,
        method,
        crateEntry,
        paintingClue,
        kieranSecret,
        discoveredCount: typeof body.discoveredCount === 'number' ? body.discoveredCount : undefined,
        inspectedCount: typeof body.inspectedCount === 'number' ? body.inspectedCount : undefined,
      }),
    )
  }

  if (caseKey === 'cz-0006') {
    const wasMurdered = typeof body.wasMurdered === 'string' ? body.wasMurdered : ''
    const victorCausedDeath =
      typeof body.victorCausedDeath === 'string' ? body.victorCausedDeath : ''
    const otherInterference =
      typeof body.otherInterference === 'string' ? body.otherInterference : ''

    if (
      !accused ||
      !motive ||
      !method ||
      !wasMurdered ||
      !victorCausedDeath ||
      !otherInterference
    ) {
      return Response.json(
        { error: 'All six Case 06 verdict conclusions are required.' },
        { status: 400 },
      )
    }

    const result = evaluateCase6Verdict({
      accused,
      motive,
      method,
      wasMurdered,
      victorCausedDeath,
      otherInterference,
      discoveredCount: typeof body.discoveredCount === 'number' ? body.discoveredCount : undefined,
      inspectedCount: typeof body.inspectedCount === 'number' ? body.inspectedCount : undefined,
      alibisAccurate: typeof body.alibisAccurate === 'number' ? body.alibisAccurate : undefined,
    })

    return Response.json(result)
  }

  if (caseKey === 'cz-0005') {
    const organisationPurpose =
      typeof body.organisationPurpose === 'string' ? body.organisationPurpose : ''
    const missingWitness = typeof body.missingWitness === 'string' ? body.missingWitness : ''
    const recruiterRole = typeof body.recruiterRole === 'string' ? body.recruiterRole : ''

    if (
      !accused ||
      !motive ||
      !method ||
      !organisationPurpose ||
      !missingWitness ||
      !recruiterRole
    ) {
      return Response.json(
        { error: 'All six Case 05 verdict conclusions are required.' },
        { status: 400 },
      )
    }

    const result = evaluateCase5Verdict({
      accused,
      motive,
      method,
      organisationPurpose,
      missingWitness,
      recruiterRole,
      discoveredCount: typeof body.discoveredCount === 'number' ? body.discoveredCount : undefined,
      inspectedCount: typeof body.inspectedCount === 'number' ? body.inspectedCount : undefined,
      alibisAccurate: typeof body.alibisAccurate === 'number' ? body.alibisAccurate : undefined,
    })

    return Response.json(result)
  }

  if (caseKey === 'cz-0004') {
    const confessionAssessment =
      typeof body.confessionAssessment === 'string' ? body.confessionAssessment : ''
    const manipulation = typeof body.manipulation === 'string' ? body.manipulation : ''
    const circleLink = typeof body.circleLink === 'string' ? body.circleLink : ''

    if (
      !accused ||
      !motive ||
      !method ||
      !confessionAssessment ||
      !manipulation ||
      !circleLink
    ) {
      return Response.json(
        { error: 'All six Case 04 verdict conclusions are required.' },
        { status: 400 },
      )
    }

    const result = evaluateCase4Verdict({
      accused,
      motive,
      method,
      confessionAssessment,
      manipulation,
      circleLink,
      discoveredCount: typeof body.discoveredCount === 'number' ? body.discoveredCount : undefined,
      inspectedCount: typeof body.inspectedCount === 'number' ? body.inspectedCount : undefined,
      alibisAccurate: typeof body.alibisAccurate === 'number' ? body.alibisAccurate : undefined,
    })

    return Response.json(result)
  }

  if (caseKey === 'cz-0003') {
    const passenger = typeof body.passenger === 'string' ? body.passenger : ''
    const assistant = typeof body.assistant === 'string' ? body.assistant : ''
    const civicMirror = typeof body.civicMirror === 'string' ? body.civicMirror : ''

    if (!accused || !motive || !method || !passenger || !assistant || !civicMirror) {
      return Response.json({ error: 'All six Case 03 verdict conclusions are required.' }, { status: 400 })
    }

    const result = evaluateCase3Verdict({
      accused,
      motive,
      method,
      passenger,
      assistant,
      civicMirror,
      discoveredCount: typeof body.discoveredCount === 'number' ? body.discoveredCount : undefined,
      inspectedCount: typeof body.inspectedCount === 'number' ? body.inspectedCount : undefined,
      alibisAccurate: typeof body.alibisAccurate === 'number' ? body.alibisAccurate : undefined,
      stageReached: typeof body.stageReached === 'number' ? body.stageReached : undefined,
    })

    return Response.json(result)
  }

  const solution = getCaseSolution(caseKey)

  if (!accused || !motive || !method) {
    return Response.json({ error: 'All three verdict fields are required.' }, { status: 400 })
  }

  const checks = {
    accused: accused === solution.accused,
    motive: motive === solution.motive,
    method: method === solution.method,
  }
  const solved = checks.accused && checks.motive && checks.method

  return Response.json({
    solved,
    checks,
    reveal: solved ? solution.reveal : null,
  })
}
