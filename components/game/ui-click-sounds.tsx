'use client'

import { useEffect } from 'react'
import { playUiClick } from '@/lib/audio/ui-clicks'

const SECTION_SELECTOR = [
  '[role="tab"]',
  '[role="option"]',
  '[role="menuitem"]',
  'summary',
  'select',
  'input[type="checkbox"]',
  'input[type="radio"]',
  '[data-ui-click="section"]',
].join(',')

const BUTTON_SELECTOR = ['button', '[role="button"]', 'a[href]', '[data-ui-click]'].join(',')

const COMBINED_SELECTOR = `${SECTION_SELECTOR},${BUTTON_SELECTOR}`

function isDisabledControl(el: Element): boolean {
  if (el instanceof HTMLButtonElement || el instanceof HTMLSelectElement || el instanceof HTMLInputElement) {
    if (el.disabled) return true
  }
  return el.getAttribute('aria-disabled') === 'true'
}

/**
 * Global capture-phase listener that plays crisp, subtle tactile click sounds
 * whenever players press buttons, tabs, dropdowns, cards, or interactive sections.
 */
export function UiClickSounds() {
  useEffect(() => {
    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return
      const target = ev.target
      if (!(target instanceof Element)) return

      const control = target.closest(COMBINED_SELECTOR)
      if (!control || isDisabledControl(control)) return

      const isSection =
        control.matches(SECTION_SELECTOR) ||
        control.getAttribute('aria-expanded') !== null ||
        control.getAttribute('aria-pressed') !== null

      playUiClick(isSection ? 'section' : 'button')
    }

    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true })
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, { capture: true })
    }
  }, [])

  return null
}
