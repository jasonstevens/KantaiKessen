import { assembleData } from '../sim/data/assemble.ts'
import type { GameData } from '../sim/data/schema.ts'

/** The game's data as the app carries it: every file under this folder, built into the bundle. */
export function bundledData(): GameData {
  const modules = import.meta.glob('./**/*.json', { eager: true, import: 'default' })
  const files: Record<string, unknown> = {}
  for (const [path, contents] of Object.entries(modules)) files[path.replace(/^\.\//, '')] = contents
  return assembleData(files, false)
}
