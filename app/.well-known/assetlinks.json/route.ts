import { NextResponse } from 'next/server'

const ASSET_LINKS = [
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: 'studio.ai.casezero',
      sha256_cert_fingerprints: [
        'EF:24:96:95:BA:FB:CA:14:32:8C:C9:15:4A:68:27:E6:00:1D:7D:BD:B8:71:9B:D7:91:1F:78:13:18:98:06:73',
      ],
    },
  },
]

export const dynamic = 'force-static'

export function GET() {
  return NextResponse.json(ASSET_LINKS, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
