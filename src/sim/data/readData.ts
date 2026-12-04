import { readFileSync, readdirSync } from 'node:fs'
import { assembleData } from './assemble.ts'
import type { GameData } from './schema.ts'

const ROOT = new URL('../../data/', import.meta.url)

/** Every data file's contents by its path under `src/data/`, read from disk: for tests, scripts and headless runs. */
export function readDataFiles(): Record<string, unknown> {
  const files: Record<string, unknown> = {}
  for (const entry of readdirSync(ROOT, { recursive: true, encoding: 'utf8' })) {
    if (entry.endsWith('.json')) files[entry.replaceAll('\\', '/')] = JSON.parse(readFileSync(new URL(entry, ROOT), 'utf8'))
  }
  return files
}

/** The game's data from disk, every file held to its schema. */
export function readData(): GameData {
  return assembleData(readDataFiles(), true)
}
