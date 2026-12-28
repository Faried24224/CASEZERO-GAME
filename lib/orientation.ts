export type OrientationPref = 'auto' | 'landscape' | 'portrait'

export const ORIENTATION_STORAGE_KEY = 'casezero:orientation:v1'

type ScreenOrientationWithLock = ScreenOrientation & {
  lock?: (orientation: 'any' | 'natural' | 'landscape' | 'portrait') => Promise<void>
  unlock?: () => void
}

export function loadOrientationPref(): OrientationPref {
  if (typeof window === 'undefined') return 'auto'
  try {
    const raw = window.localStorage.getItem(ORIENTATION_STORAGE_KEY)
    if (raw === 'landscape' || raw === 'portrait' || raw === 'auto') {
      return raw
    }
  } catch {
    // ignore storage errors
  }
  return 'auto'
}

export function saveOrientationPref(pref: OrientationPref): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ORIENTATION_STORAGE_KEY, pref)
  } catch {
    // ignore storage errors
  }
}

export async function applyOrientationPref(
  pref: OrientationPref,
): Promise<{ applied: boolean; note?: string }> {
  saveOrientationPref(pref)
  if (typeof window === 'undefined' || !window.screen?.orientation) {
    return {
      applied: false,
      note: 'Rotation lock isn’t supported by this browser — rotate your phone directly.',
    }
  }

  const orientation = window.screen.orientation as ScreenOrientationWithLock
  try {
    if (pref === 'auto') {
      if (typeof orientation.unlock === 'function') {
        orientation.unlock()
        return { applied: true }
      }
      return { applied: false }
    }

    if (typeof orientation.lock === 'function') {
      // On many Android browsers/WebViews, orientation lock works best when fullscreen is active.
      if (document.fullscreenElement === null && document.documentElement.requestFullscreen) {
        try {
          await document.documentElement.requestFullscreen()
        } catch {
          // Continue and try orientation lock anyway
        }
      }
      await orientation.lock(pref)
      return { applied: true }
    }
  } catch {
    return {
      applied: false,
      note:
        'Preference saved. If the screen doesn’t rotate, allow auto-rotate in your phone settings (or set screenOrientation to "fullSensor" in AndroidManifest.xml).',
    }
  }

  return {
    applied: false,
    note: 'Preference saved — rotate your device to switch views.',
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
