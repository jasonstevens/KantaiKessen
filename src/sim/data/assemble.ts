import { DATA_KINDS, type GameData, NAVIES, type Scenario, type ScenarioAirGroup, type ScenarioNavy, scenarioAirSchema, scenarioNavySchema, scenarioSchema } from './schema.ts'

/** The id a data file's path gives its entry: its name without ".json". */
function idOf(path: string): string {
  return (path.split('/').at(-1) as string).replace(/\.json$/, '')
}

/**
 * Builds the game's data from its files' contents, keyed by their path under `src/data/` ("classes/kongo.json").
 * With `validate`, every file is held to its schema and the first that fails throws, naming the file; without, the
 * files are trusted as the tests have already held them.
 */
export function assembleData(files: Record<string, unknown>, validate: boolean): GameData {
  const data: GameData = { admirals: {}, airOperations: {}, airPractice: {}, airUnits: {}, aircraft: {}, antiSubmarine: {}, aswWeapons: {}, bases: {}, carrierPractice: {}, classes: {}, craft: {}, crews: {}, flotillas: {}, groundUnits: {}, guns: {}, landRoutes: {}, merchants: {}, nightFighting: {}, patrolAreas: {}, prisoners: {}, rangeTables: {}, scenarios: {}, sensors: {}, ships: {}, shippingPractice: {}, specialAttack: {}, specialDefence: {}, submarinePractice: {}, supplyPractice: {}, surrenderPractice: {}, torpedoes: {}, whatIfs: {} }
  const scenarioNavies: Record<string, ScenarioNavy[]> = {}
  const airGroups: Record<string, ScenarioAirGroup[]> = {}
  const paths = Object.keys(files).sort()
  for (const path of paths) {
    const [kind, ...rest] = path.split('/') as [string, ...string[]]
    const read = (schema: { parse: (value: unknown) => unknown }): unknown => {
      if (!validate) return files[path]
      try {
        return schema.parse(files[path])
      } catch (error) {
        throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`, { cause: error })
      }
    }
    if (kind === 'scenarios') {
      const [start, file] = rest as [string, string]
      if (file === 'scenario.json') {
        data.scenarios[start] = { ...(read(scenarioSchema) as Scenario), forces: [], ports: [], laidUp: [], elsewhere: [], marches: [], airGroups: [] }
      } else if (file === 'air.json') {
        ;(airGroups[start] ??= []).push(...(read(scenarioAirSchema) as { groups: ScenarioAirGroup[] }).groups)
      } else {
        if (!(NAVIES as readonly string[]).includes(idOf(file))) throw new Error(`${path}: a scenario's files are scenario.json, air.json and one named for each navy.`)
        ;(scenarioNavies[start] ??= []).push(read(scenarioNavySchema) as ScenarioNavy)
      }
      continue
    }
    if (!(kind in DATA_KINDS)) throw new Error(`${path}: no such kind of data.`)
    const key = kind as keyof typeof DATA_KINDS
    ;(data[key] as Record<string, unknown>)[idOf(path)] = read(DATA_KINDS[key])
  }
  for (const [start, navies] of Object.entries(scenarioNavies)) {
    const scenario = data.scenarios[start]
    if (!scenario) throw new Error(`scenarios/${start}: no scenario.json.`)
    for (const part of navies) {
      scenario.forces.push(...part.forces)
      scenario.ports.push(...part.ports)
      scenario.laidUp.push(...part.laidUp)
      scenario.elsewhere.push(...part.elsewhere)
      scenario.marches.push(...(part.marches ?? []))
    }
  }
  for (const [start, groups] of Object.entries(airGroups)) {
    const scenario = data.scenarios[start]
    if (!scenario) throw new Error(`scenarios/${start}: no scenario.json.`)
    scenario.airGroups.push(...groups)
  }
  return data
}
