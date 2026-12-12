import { createContext, useContext } from 'react'
import type { ManualPageId } from './manual/pages.ts'

export interface Help {
  /** Opens the Field Manual: at a page, or where the player left it. */
  openManual: (page?: ManualPageId) => void
}

const HelpContext = createContext<Help>({ openManual: () => {} })

export const HelpProvider = HelpContext.Provider

export function useHelp(): Help {
  return useContext(HelpContext)
}
