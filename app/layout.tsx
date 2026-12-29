import type { Metadata, Viewport } from 'next'
import { Chakra_Petch, IBM_Plex_Sans } from 'next/font/google'
import { FirebaseErrorBoundary } from '@/components/firebase/firebase-error-boundary'
import { FirebaseProvider } from '@/components/firebase/firebase-provider'
import { UiClickSounds } from '@/components/game/ui-click-sounds'
import { PwaLifecycle } from '@/components/pwa/pwa-support'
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
  title: 'Case Zero — Cyber Noir Detective',
  description:
    'Examine evidence, interrogate suspects who might be lying, and solve twenty connected cyber-noir mysteries across Precinct 9.',
  openGraph: {
    title: 'Case Zero — Cyber Noir Detective',
    description:
      'Examine evidence, interrogate suspects who might be lying, and solve twenty connected cyber-noir mysteries across Precinct 9.',
    images: [
      {
        url: '/assets/aistudio/mm_87e4f97e.jpeg',
        width: 1254,
        height: 1254,
        alt: 'Case Zero icon',
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Case Zero',
  },
  icons: {
    icon: [
      { url: '/pwa-192x192.png', type: 'image/png', sizes: '192x192' },
      { url: '/pwa-512x512.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/pwa-192x192.png',
    apple: [
      { url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  },
  other: {
    'screen-orientation': 'landscape',
    'x5-orientation': 'landscape',
    'mobile-web-app-capable': 'yes',
  },
}

const PREPAINT_LANDSCAPE_SCRIPT = `(function(){try{var p=localStorage.getItem('casezero:orientation:v1');if(p!=='portrait'&&p!=='auto')p='landscape';document.documentElement.dataset.orientationPref=p;if(p==='auto')return;if(window.CaseZeroNative&&typeof window.CaseZeroNative.setOrientation==='function'){try{window.CaseZeroNative.setOrientation(p);}catch(e){}}var o=screen&&screen.orientation;if(o&&typeof o.lock==='function'){o.lock(p).catch(function(){try{o.lock(p+'-primary').catch(function(){});}catch(e){}});}}catch(e){}})();`

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  colorScheme: 'dark',
  themeColor: '#0b121b',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-orientation-pref="landscape"
      suppressHydrationWarning
      className={`${chakra.variable} ${plex.variable} bg-background`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_LANDSCAPE_SCRIPT }} />
      </head>
      <body className="antialiased">
        <FirebaseErrorBoundary>
          <FirebaseProvider>{children}</FirebaseProvider>
        </FirebaseErrorBoundary>
        <UiClickSounds />
        <PwaLifecycle />
      </body>
    </html>
  )
}
