import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Case Zero — Cyber Noir Detective',
    short_name: 'Case Zero',
    description:
      'Examine evidence, interrogate suspects who might be lying, and solve twenty connected cyber-noir mysteries across Precinct 9.',
    start_url: '/',
    scope: '/',
    display: 'fullscreen',
    orientation: 'landscape',
    background_color: '#0b121b',
    theme_color: '#0b121b',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
