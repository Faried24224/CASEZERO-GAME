'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { Download, RefreshCw, WifiOff, X } from 'lucide-react'
import { audioAdapter } from '@/lib/audio/adapter'
import { ambientNoir } from '@/lib/audio/ambient'
import { syncSavedOrientation } from '@/lib/orientation'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function subscribeOnlineStatus(cb: () => void): () => void {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

export function PwaLifecycle() {
  const [dismissedOffline, setDismissedOffline] = useState(false)
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => (typeof navigator === 'undefined' ? true : navigator.onLine),
    () => true,
  )

  useEffect(() => {
    syncSavedOrientation()
    const onFirstGesture = () => {
      syncSavedOrientation()
    }
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true })

    const unsubDucking = audioAdapter.subscribe((status) => {
      ambientNoir.setDucked(status.state === 'playing' || status.state === 'loading')
    })

    if (
      process.env.NODE_ENV === 'production' &&
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {})
    }

    return () => {
      window.removeEventListener('pointerdown', onFirstGesture)
      unsubDucking()
      ambientNoir.setDucked(false)
    }
  }, [])

  if (isOnline || dismissedOffline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="cyber-cut-panel fixed inset-x-3 bottom-3 z-[80] mx-auto max-w-md bg-gradient-to-r from-accent/80 via-accent/45 to-primary/50 p-[1.5px] shadow-[0_0_24px_oklch(0.68_0.2_350_/_25%)]"
    >
      <div className="cyber-cut-panel flex items-center justify-between gap-3 bg-card/95 px-3.5 py-2.5 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2.5">
          <WifiOff className="size-4 shrink-0 text-accent" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-display text-[10px] font-bold uppercase tracking-widest text-accent">
              No Internet Connection
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              Suspect interrogations and cloud sync require network access.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="cyber-cut-sm flex items-center gap-1 border border-primary/60 bg-primary/15 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-wider text-primary hover:bg-primary hover:text-primary-foreground"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            Retry
          </button>
          <button
            type="button"
            onClick={() => setDismissedOffline(true)}
            aria-label="Dismiss offline notice"
            className="cyber-cut-sm border border-border p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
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
        className="cyber-cut-sm flex items-center gap-1.5 border border-primary/50 bg-background/60 px-3 py-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:border-primary hover:text-primary"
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
          className="cyber-cut-sm flex items-center gap-1.5 border border-primary/50 bg-background/60 px-3 py-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <Download className="size-3.5 text-primary" aria-hidden="true" />
          Install App
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
            <div className="cyber-cut-panel w-full max-w-sm border border-primary/60 bg-card p-5 text-left shadow-2xl">
              <div className="cyber-bar-edge -mx-5 -mt-5 flex items-center justify-between px-5 py-3">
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
