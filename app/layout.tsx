import type { Metadata, Viewport } from 'next'
import { Chakra_Petch, IBM_Plex_Sans } from 'next/font/google'
import { FirebaseErrorBoundary } from '@/components/firebase/firebase-error-boundary'
import { FirebaseProvider } from '@/components/firebase/firebase-provider'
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
    'Become a detective. Examine evidence, interrogate AI-driven suspects who might be lying, and solve the murder of Dr. Silas Kade.',
  openGraph: {
    title: 'CASE ZERO — Cyber Noir Detective',
    description:
      'Become a detective. Examine evidence, interrogate AI-driven suspects who might be lying, and solve the murder of Dr. Silas Kade.',
  },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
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
      </body>
    </html>
  )
}
