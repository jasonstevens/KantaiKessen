import files from 'virtual:game-data'
import { assembleData } from '../sim/data/assemble.ts'
import type { GameData } from '../sim/data/schema.ts'

/** The game's data as the app carries it: every file under this folder, built into the bundle as one module (`vite.config.ts`). */
export function bundledData(): GameData {
  return assembleData(files, false)
}
