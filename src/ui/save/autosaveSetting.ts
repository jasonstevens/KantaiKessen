import { useSyncExternalStore } from 'react'

/** "Autosave": on unless turned off in Settings, and kept in the browser for every war, like "Hints". */
const AUTOSAVE_KEY = 'kantai-kessen.autosave'

const listeners = new Set<() => void>()
let on = read()

function read(): boolean {
  try {
    return localStorage.getItem(AUTOSAVE_KEY) !== 'off'
  } catch {
    return true
  }
}

function autosaveOn(): boolean {
  return on
}

export function setAutosave(value: boolean): void {
  on = value
  try {
    if (value) localStorage.removeItem(AUTOSAVE_KEY)
    else localStorage.setItem(AUTOSAVE_KEY, 'off')
  } catch {
    // A browser that keeps nothing still has the switch for this visit.
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Whether the war is saved on its own, kept up to date. */
export function useAutosave(): boolean {
  return useSyncExternalStore(subscribe, autosaveOn)
}
