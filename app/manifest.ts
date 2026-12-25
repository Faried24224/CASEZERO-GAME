import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CASE ZERO — Cyber Noir Detective',
    short_name: 'Case Zero',
    description:
      'Examine evidence, interrogate AI-driven suspects who might be lying, and solve cyber-noir mysteries across Precinct 9.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b121b',
    theme_color: '#0b121b',
    icons: [
      {
        src: '/assets/aistudio/mm_87e4f97e.jpeg',
        sizes: '1254x1254',
        type: 'image/jpeg',
        purpose: 'any',
      },
    ],
  }
}
