import type { Metadata, Viewport } from 'next'
import { Chakra_Petch, IBM_Plex_Sans } from 'next/font/google'
import { FirebaseErrorBoundary } from '@/components/firebase/firebase-error-boundary'
import { FirebaseProvider } from '@/components/firebase/firebase-provider'
import { UiClickSounds } from '@/components/game/ui-click-sounds'
import './globals.css'

const chakra = Chakra_Petch({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-chakra',
})
const plex = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex',
})

export const metadata: Metadata = {
  title: 'CASE ZERO — Cyber Noir Detective',
  description:
    'Examine evidence, interrogate suspects who might be lying, and solve five connected cyber-noir mysteries across Precinct 9.',
  openGraph: {
    title: 'CASE ZERO — Cyber Noir Detective',
    description:
      'Examine evidence, interrogate suspects who might be lying, and solve five connected cyber-noir mysteries across Precinct 9.',
    images: [
      {
        url: '/assets/aistudio/mm_87e4f97e.jpeg',
        width: 1254,
        height: 1254,
        alt: 'Case Zero icon',
      },
    ],
  },
  icons: {
    icon: [
      { url: '/assets/aistudio/mm_87e4f97e.jpeg', type: 'image/jpeg', sizes: '1254x1254' },
    ],
    shortcut: '/assets/aistudio/mm_87e4f97e.jpeg',
    apple: [
      { url: '/assets/aistudio/mm_87e4f97e.jpeg', type: 'image/jpeg', sizes: '1254x1254' },
    ],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0b121b',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${chakra.variable} ${plex.variable} bg-background`}>
      <body className="antialiased">
        <FirebaseErrorBoundary>
          <FirebaseProvider>{children}</FirebaseProvider>
        </FirebaseErrorBoundary>
        <UiClickSounds />
      </body>
    </html>
  )
}
