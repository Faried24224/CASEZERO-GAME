export type OrientationPref = 'auto' | 'landscape' | 'portrait'

export const ORIENTATION_STORAGE_KEY = 'casezero:orientation:v1'

type ScreenOrientationWithLock = ScreenOrientation & {
  lock?: (
    orientation:
      | 'any'
      | 'natural'
      | 'landscape'
      | 'portrait'
      | 'landscape-primary'
      | 'portrait-primary',
  ) => Promise<void>
  unlock?: () => void
}

type CaseZeroNativeWindow = Window & {
  CaseZeroNative?: {
    setOrientation?: (pref: OrientationPref) => void
  }
}

export function loadOrientationPref(): OrientationPref {
  if (typeof window === 'undefined') return 'landscape'
  try {
    const raw = window.localStorage.getItem(ORIENTATION_STORAGE_KEY)
    if (raw === 'landscape' || raw === 'portrait' || raw === 'auto') {
      return raw
    }
  } catch {
    // ignore storage errors
  }
  return 'landscape'
}

export function saveOrientationPref(pref: OrientationPref): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ORIENTATION_STORAGE_KEY, pref)
    document.documentElement.dataset.orientationPref = pref
  } catch {
    // ignore storage errors
  }
}

export async function applyOrientationPref(
  pref: OrientationPref,
  options?: { allowFullscreen?: boolean },
): Promise<boolean> {
  const allowFullscreen = options?.allowFullscreen ?? true
  saveOrientationPref(pref)
  if (typeof window === 'undefined') return false

  let locked = false

  // 1. Native Android Capacitor/WebView bridge if present on MainActivity
  try {
    const nativeBridge = (window as CaseZeroNativeWindow).CaseZeroNative
    if (nativeBridge && typeof nativeBridge.setOrientation === 'function') {
      nativeBridge.setOrientation(pref)
      locked = true
    }
  } catch {
    // continue to Web Screen Orientation API
  }

  // 2. Standard Web Screen Orientation API
  const orientation = window.screen?.orientation as ScreenOrientationWithLock | undefined
  if (!orientation) return locked

  try {
    if (pref === 'auto') {
      if (typeof orientation.unlock === 'function') {
        orientation.unlock()
      }
      return true
    }

    if (typeof orientation.lock === 'function') {
      const targets: Array<'landscape' | 'landscape-primary' | 'portrait' | 'portrait-primary'> =
        pref === 'landscape' ? ['landscape', 'landscape-primary'] : ['portrait', 'portrait-primary']

      for (const target of targets) {
        try {
          await orientation.lock(target)
          return true
        } catch {
          // Try requesting fullscreen once and retrying if browser requires fullscreen for orientation lock
          if (
            allowFullscreen &&
            document.fullscreenElement === null &&
            document.documentElement.requestFullscreen
          ) {
            try {
              await document.documentElement.requestFullscreen()
              await orientation.lock(target)
              return true
            } catch {
              // continue trying fallback
            }
          }
        }
      }
    }
  } catch {
    // ignore unsupported WebView lock rejections
  }

  return locked
}

export function syncSavedOrientation(): void {
  const pref = loadOrientationPref()
  if (pref !== 'auto') {
    void applyOrientationPref(pref, { allowFullscreen: false })
  }
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(document.fullscreenElement)
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen)
}

export async function toggleFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return false
    }
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen()
      return true
    }
  } catch {
    // ignore unsupported fullscreen requests
  }
  return Boolean(document.fullscreenElement)
}
