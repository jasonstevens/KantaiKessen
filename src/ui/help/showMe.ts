/** How long a control shown by the Field Manual pulses: three beats. */
const PULSE_MS = 3600

let clear: (() => void) | undefined

/**
 * Finds the control a Field Manual page points to, by its `data-guide` name, brings it into view and has it pulse.
 * False where it isn't on screen now, so the page can say where to find it.
 */
export function showMe(guide: string): boolean {
  const element = [...document.querySelectorAll<HTMLElement>(`[data-guide="${CSS.escape(guide)}"]`)].find(each => each.getClientRects().length > 0)
  if (!element) return false
  clear?.()
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  element.setAttribute('data-guide-highlight', '')
  const timer = window.setTimeout(() => clear?.(), PULSE_MS)
  clear = () => {
    window.clearTimeout(timer)
    element.removeAttribute('data-guide-highlight')
    clear = undefined
  }
  return true
}
