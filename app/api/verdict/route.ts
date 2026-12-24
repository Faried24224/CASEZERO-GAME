import { isValidCaseKey } from '@/lib/cases'
import { getCaseSolution } from '@/lib/cases/server'

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const caseKey = isValidCaseKey(body.caseId) ? body.caseId : 'cz-0001'
  const solution = getCaseSolution(caseKey)

  const accused = typeof body.accused === 'string' ? body.accused : ''
  const motive = typeof body.motive === 'string' ? body.motive : ''
  const method = typeof body.method === 'string' ? body.method : ''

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
