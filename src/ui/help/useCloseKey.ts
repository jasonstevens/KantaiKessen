import { useEffect } from 'react'
import { isKey } from './keys.ts'

/** Escape closes a dialog, and nothing open under it. */
export function useCloseKey(onClose: () => void): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      // While a word is being put together in another script, Escape is that keyboard's.
      if (!isKey('close', event) || event.isComposing) return
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
}
