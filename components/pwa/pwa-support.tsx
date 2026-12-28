'use client'

import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { syncSavedOrientation } from '@/lib/orientation'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function PwaLifecycle() {
  useEffect(() => {
    syncSavedOrientation()
    if (
      process.env.NODE_ENV === 'production' &&
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {})
    }
  }, [])

  return null
}

export function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    )
  })
  const [isIOS] = useState(() => {
    if (typeof window === 'undefined') return false
    return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase())
  })
  const [showIOSGuide, setShowIOSGuide] = useState(false)

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (isInstalled) return null

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={async () => {
          await deferredPrompt.prompt()
          const { outcome } = await deferredPrompt.userChoice
          if (outcome === 'accepted') {
            setIsInstalled(true)
            setDeferredPrompt(null)
          }
        }}
        className="flex items-center gap-1.5 rounded-sm border border-primary/50 bg-background/60 px-3 py-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:border-primary hover:text-primary"
      >
        <Download className="size-3.5 text-primary" aria-hidden="true" />
        Install App
      </button>
    )
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-sm border border-primary/50 bg-background/60 px-3 py-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <Download className="size-3.5 text-primary" aria-hidden="true" />
          Install App
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-sm border border-primary/60 bg-card p-5 text-left shadow-2xl">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-foreground">
                  Install Case Zero
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
            </div>
          </div>
        )}
      </>
    )
  }

  return null
}

export function AndroidApkButton() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-sm border border-primary/50 bg-background/60 px-3 py-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:border-primary hover:text-primary"
      >
        <Download className="size-3.5 text-primary" aria-hidden="true" />
        Android APK
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apk-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-sm border border-primary/60 bg-card p-5 text-left shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="font-display text-[10px] uppercase tracking-[0.2em] text-primary">Precinct 9 Dispatch</p>
                <h3 id="apk-dialog-title" className="font-display text-base font-bold uppercase tracking-wider text-foreground">
                  Case Zero Android Package
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Official signed <strong className="text-foreground">Landscape Fullscreen</strong> Android build (Trusted Web Activity). Choose an option below:
            </p>

            <div className="mt-4 space-y-3">
              {/* Option 1: Direct APK */}
              <div className="rounded-sm border border-primary/30 bg-primary/5 p-3.5 transition-colors hover:border-primary/60">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                      Install On Your Phone (Direct APK)
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      Signed landscape APK. Download and install directly on Android (no browser bar once published).
                    </p>
                  </div>
                </div>
                <a
                  href="/downloads/casezero.apk"
                  download="casezero.apk"
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-sm bg-primary px-3 py-2 font-display text-xs font-bold uppercase tracking-widest text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  Download casezero.apk
                </a>
              </div>

              {/* Option 2: Full Google Play Package */}
              <div className="rounded-sm border border-border bg-background/50 p-3.5 transition-colors hover:border-primary/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                      Full Store Package (.ZIP)
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      Contains <code className="text-primary font-mono text-[10px]">Case Zero.aab</code> for Google Play Console, keystore, and key passwords.
                    </p>
                  </div>
                </div>
                <a
                  href="/downloads/casezero-android-package.zip"
                  download="casezero-android-package.zip"
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-sm border border-primary/50 bg-background px-3 py-2 font-display text-xs font-semibold uppercase tracking-widest text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  Download Store ZIP
                </a>
              </div>
            </div>

            <div className="mt-4 rounded-sm border border-border/70 bg-card/60 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Quick Install Tip:</span> If Android warns about an unknown app, tap <em>Settings → Allow from this source</em> or <em>Install anyway</em>. Publish the latest app so <code className="font-mono text-[10px] text-primary">/.well-known/assetlinks.json</code> verifies full-screen mode.
            </div>
          </div>
        </div>
      )}
    </>
  )
}
