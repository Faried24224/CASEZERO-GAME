import { SOLUTION } from '@/lib/case-secrets'

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const accused = typeof body.accused === 'string' ? body.accused : ''
  const motive = typeof body.motive === 'string' ? body.motive : ''
  const method = typeof body.method === 'string' ? body.method : ''

  if (!accused || !motive || !method) {
    return Response.json({ error: 'Accused, motive and method are required' }, { status: 400 })
  }

  const checks = {
    accused: accused === SOLUTION.accused,
    motive: motive === SOLUTION.motive,
    method: method === SOLUTION.method,
  }
  const solved = checks.accused && checks.motive && checks.method

  return Response.json({
    solved,
    checks,
    reveal: solved ? SOLUTION.reveal : null,
  })
}
