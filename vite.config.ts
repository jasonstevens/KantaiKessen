import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const DATA = fileURLToPath(new URL('./src/data/', import.meta.url))
const GAME_DATA = 'virtual:game-data'

/**
 * Every data file under `src/data/` as one module (`virtual:game-data`), keyed by its path there. There are
 * thousands of files: imported one by one, the dev server would be asked for each on every page load.
 */
function gameData(): Plugin {
  return {
    name: 'game-data',
    resolveId: id => (id === GAME_DATA ? `\0${GAME_DATA}` : undefined),
    load(id) {
      if (id !== `\0${GAME_DATA}`) return undefined
      const files: Record<string, unknown> = {}
      for (const entry of readdirSync(DATA, { recursive: true, encoding: 'utf8' })) {
        if (entry.endsWith('.json')) files[entry.replaceAll('\\', '/')] = JSON.parse(readFileSync(`${DATA}${entry}`, 'utf8'))
      }
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(files))})`
    },
    configureServer(server) {
      server.watcher.add(DATA)
      const changed = (file: string): void => {
        if (!file.startsWith(DATA) || !file.endsWith('.json')) return
        const module = server.moduleGraph.getModuleById(`\0${GAME_DATA}`)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', changed)
      server.watcher.on('change', changed)
      server.watcher.on('unlink', changed)
    },
  }
}

export default defineConfig({
  plugins: [react(), gameData()],
  worker: { format: 'es', plugins: () => [gameData()] },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
