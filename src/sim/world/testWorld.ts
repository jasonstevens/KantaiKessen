import { readFileSync } from 'node:fs'
import type { World } from '../state.ts'
import { createLandMask } from './landMask.ts'

/** The real world for tests and headless runs, read from the built land mask. */
export function loadWorld(): World {
  const bytes = readFileSync(new URL('../../../public/world/land-mask.bin', import.meta.url))
  return { mask: createLandMask(new Uint8Array(bytes)) }
}
