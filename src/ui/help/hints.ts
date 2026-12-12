import { useSyncExternalStore } from 'react'

/**
 * "Hints": the one switch for the game's teaching (`doc/help.md`). On, tooltips carry a line saying what a control
 * does and game words are underlined to define themselves; off, tooltips give only a control's name and key. The
 * Field Manual and the panels' "?" are there either way, since they come only when asked for. Kept in the browser,
 * for every war, like the alert settings; it is never in a save.
 */
const HINTS_KEY = 'kantai-kessen.hints'

const listeners = new Set<() => void>()
let on = read()

function read(): boolean {
  try {
    return localStorage.getItem(HINTS_KEY) !== 'off'
  } catch {
    return true
  }
}

export function hintsOn(): boolean {
  return on
}

export function setHints(value: boolean): void {
  on = value
  try {
    if (value) localStorage.removeItem(HINTS_KEY)
    else localStorage.setItem(HINTS_KEY, 'off')
  } catch {
    // A browser that keeps nothing still has the switch for this visit.
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Whether hints are on, kept up to date. */
export function useHints(): boolean {
  return useSyncExternalStore(subscribe, hintsOn)
}
