import { isValidCaseKey } from '@/lib/cases'
import { evaluateCase3Verdict } from '@/lib/cases/cz-0003/secrets'
import { evaluateCase4Verdict } from '@/lib/cases/cz-0004/secrets'
import { evaluateCase5Verdict } from '@/lib/cases/cz-0005/secrets'
import { evaluateCase6Verdict } from '@/lib/cases/cz-0006/secrets'
import { getCaseSolution } from '@/lib/cases/server'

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
