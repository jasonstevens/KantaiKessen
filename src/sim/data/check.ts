import { timeFromGmt } from '../core/clock.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import { type LandMask, isLand } from '../world/landMask.ts'
import { isOpenSea } from '../world/pathfinding.ts'
import type { Base, GameData, Navy, Scenario } from './schema.ts'

/** The side a navy fought on. */
export function sideOf(navy: Navy): Side {
  return navy === 'japan' ? 'japan' : 'allies'
}

/** A "YYYY-MM-DD" date as the simulation's time, at midnight GMT. */
export function timeOfDate(date: string): number {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  return timeFromGmt(year, month, day)
}

/** When a scenario opens. */
export function scenarioStart(scenario: Scenario): number {
  return timeOfDate(scenario.start.date) + scenario.start.hourGmt * 3600
}

/** Who held a base at a time, or undefined before its first owner. */
export function ownerAt(base: Base, time: number): Base['owners'][number] | undefined {
  let owner: Base['owners'][number] | undefined
  for (const entry of base.owners) if (timeOfDate(entry.from) <= time) owner = entry
  return owner
}

/** The first day of the war on the chart; every base has an owner by then. */
const WAR_OPENS = '1941-12-08'

/** The kinds of fate that take a ship out of the war on their date. */
const LOSSES: readonly string[] = ['constructiveLoss', 'expended', 'scuttled', 'sunk']

function isCarrier(type: string): boolean {
  return type === 'escortCarrier' || type === 'fleetCarrier' || type === 'lightCarrier'
}

/**
 * Everything wrong with the data that a schema can't see: the rules every entry must follow, across files and
 * against the chart. Each problem is a sentence naming its file. Empty when all is well.
 */
export function checkData(data: GameData, mask: LandMask): string[] {
  const problems: string[] = []
  const afloat = (where: Position): string | undefined => {
    if (isLand(mask, where.lat, where.lon)) return 'is on land'
    if (!isOpenSea(mask, where)) return 'is on water with no way to the sea'
    return undefined
  }

  for (const [id, gun] of Object.entries(data.guns)) {
    if (!data.rangeTables[id]) problems.push(`guns/${id}: has no range table; run \`npm run build:ballistics\`.`)
    if (gun.published.some(line => line.rangeYards > gun.maxRange.yards)) problems.push(`guns/${id}: a published line is beyond its greatest range.`)
  }
  for (const id of Object.keys(data.rangeTables)) {
    if (!data.guns[id]) problems.push(`rangeTables/${id}: is for no gun.`)
  }

  for (const [id, shipClass] of Object.entries(data.classes)) {
    const at = `classes/${id}`
    for (const turret of shipClass.main) if (!data.guns[turret.gun]) problems.push(`${at}: turret ${turret.name}'s gun "${turret.gun}" is not in guns/.`)
    for (const battery of shipClass.batteries) if (!data.guns[battery.gun]) problems.push(`${at}: a battery's gun "${battery.gun}" is not in guns/.`)
    for (const tubes of shipClass.torpedoes) if (!data.torpedoes[tubes.torpedo]) problems.push(`${at}: its torpedo "${tubes.torpedo}" is not in torpedoes/.`)
    if (shipClass.displacement.fullLoadTons <= shipClass.displacement.standardTons) problems.push(`${at}: full load is not above standard displacement.`)
    if (isCarrier(shipClass.type) !== (shipClass.aircraft.flightDeck !== undefined)) problems.push(`${at}: a carrier, and only a carrier, has a flight deck.`)
    if (new Set(shipClass.main.map(turret => turret.name)).size !== shipClass.main.length) problems.push(`${at}: two turrets share a name.`)
  }

  for (const [id, ship] of Object.entries(data.ships)) {
    const at = `ships/${id}`
    if (!data.classes[ship.class]) problems.push(`${at}: its class "${ship.class}" is not in classes/.`)
    if (LOSSES.includes(ship.fate.kind) && !ship.fate.date) problems.push(`${at}: a lost ship needs the date it was lost.`)
    if (ship.fate.date && ship.fate.date < ship.commissioned) problems.push(`${at}: its fate is dated before it commissioned.`)
    for (const fit of ship.sensors ?? []) {
      const sensor = data.sensors[fit.sensor]
      if (!sensor) problems.push(`${at}: its sensor "${fit.sensor}" is not in sensors/.`)
      else if (fit.from < sensor.from) problems.push(`${at}: carries "${fit.sensor}" before the set first went to sea.`)
      if (fit.until && fit.until <= fit.from) problems.push(`${at}: a sensor is taken out before it is fitted.`)
    }
  }

  for (const [id, base] of Object.entries(data.bases)) {
    const at = `bases/${id}`
    const wrong = afloat(base.position)
    if (wrong) problems.push(`${at}: its position ${wrong}.`)
    if ((base.owners[0] as Base['owners'][number]).from > WAR_OPENS) problems.push(`${at}: has no owner on ${WAR_OPENS}.`)
    for (let index = 1; index < base.owners.length; index++) {
      if ((base.owners[index] as Base['owners'][number]).from <= (base.owners[index - 1] as Base['owners'][number]).from) problems.push(`${at}: its owners are not in date order.`)
    }
    for (const owner of base.owners) if (sideOf(owner.navy) !== owner.side) problems.push(`${at}: an owner's navy is not on its side.`)
  }

  for (const [id, scenario] of Object.entries(data.scenarios)) {
    const at = `scenarios/${id}`
    if (id !== scenario.start.date) problems.push(`${at}: its folder is not named for its start date.`)
    const start = scenarioStart(scenario)
    const placed = new Map<string, number>()
    const place = (ship: string): void => {
      placed.set(ship, (placed.get(ship) ?? 0) + 1)
    }
    const baseHeldBy = (baseId: string, ship: string, what: string): void => {
      const base = data.bases[baseId]
      if (!base) {
        problems.push(`${at}: ${what} is at "${baseId}", which is not in bases/.`)
        return
      }
      const record = data.ships[ship]
      const owner = ownerAt(base, start)
      if (record && owner && owner.side !== sideOf(record.navy)) problems.push(`${at}: ${what} is at ${baseId}, which the other side holds.`)
    }
    for (const force of scenario.forces) {
      const wrong = afloat(force.position)
      if (wrong) problems.push(`${at}: force "${force.name}" ${wrong}.`)
      if (typeof force.boundFor === 'string' && !data.bases[force.boundFor]) problems.push(`${at}: force "${force.name}" is bound for "${force.boundFor}", which is not in bases/.`)
      for (const ship of force.ships) {
        place(ship)
        const record = data.ships[ship]
        if (record && sideOf(record.navy) !== force.side) problems.push(`${at}: ${ship} is in force "${force.name}" of the other side.`)
      }
    }
    for (const port of scenario.ports) {
      for (const ship of port.ships) {
        place(ship)
        baseHeldBy(port.base, ship, ship)
      }
    }
    for (const laidUp of scenario.laidUp) {
      place(laidUp.ship)
      baseHeldBy(laidUp.base, laidUp.ship, laidUp.ship)
      if (timeOfDate(laidUp.until) <= start) problems.push(`${at}: ${laidUp.ship} is laid up until a day already past.`)
    }
    for (const elsewhere of scenario.elsewhere) {
      place(elsewhere.ship)
      if (elsewhere.arrives) {
        if (!data.bases[elsewhere.arrives.base]) problems.push(`${at}: ${elsewhere.ship} arrives at "${elsewhere.arrives.base}", which is not in bases/.`)
        if (timeOfDate(elsewhere.arrives.date) <= start) problems.push(`${at}: ${elsewhere.ship} arrives on a day already past.`)
      }
    }
    for (const [ship, count] of placed) {
      if (!data.ships[ship]) problems.push(`${at}: places "${ship}", which is not in ships/.`)
      else if (count > 1) problems.push(`${at}: places ${ship} ${count} times.`)
    }
    for (const [ship, record] of Object.entries(data.ships)) {
      const inCommission = timeOfDate(record.commissioned) <= start
        && !(LOSSES.includes(record.fate.kind) && record.fate.date !== undefined && timeOfDate(record.fate.date) <= start)
      if (inCommission && !placed.has(ship)) problems.push(`${at}: does not place ${ship}, in commission on its date.`)
      if (!inCommission && placed.has(ship)) problems.push(`${at}: places ${ship}, not in commission on its date.`)
    }
  }
  return problems
}
