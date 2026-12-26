import { timeFromGmt } from '../core/clock.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { type LandMask, isLand } from '../world/landMask.ts'
import { isOpenSea } from '../world/pathfinding.ts'
import { HARBOUR_REACH_M, abreastOf, berthOf } from './berths.ts'
import { carries } from './lift.ts'
import { begunOn } from './ports.ts'
import { ADMIRAL_RANKS, type Base, type GameData, type Navy, type Scenario } from './schema.ts'

/** The side a navy fought on. */
export function sideOf(navy: Navy): Side {
  return navy === 'japan' || navy === 'germany' ? 'japan' : 'allies'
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

/** Whether a place is inside any of the boxes a side meant to hold at all costs (`specialAttack/`). */
export function insideLine(line: GameData['specialAttack'][string]['line'], at: Position): boolean {
  return line.some(box => at.lat >= box.south && at.lat <= box.north && at.lon >= box.west && at.lon <= box.east)
}

/** Who held a base at a time, or undefined before its first owner. */
export function ownerAt(base: Base, time: number): Base['owners'][number] | undefined {
  let owner: Base['owners'][number] | undefined
  for (const entry of base.owners) if (timeOfDate(entry.from) <= time) owner = entry
  return owner
}

/**
 * The navy of a side that holds a base, or last held it: the latest of its owners on that side by the time, or the
 * first of them if none is yet. Undefined where the record has no owner on that side.
 */
export function navyAt(base: Base, side: Side, time: number): Navy | undefined {
  let navy: Navy | undefined
  for (const owner of base.owners) if (owner.side === side && (navy === undefined || timeOfDate(owner.from) <= time)) navy = owner.navy
  return navy
}

/** The first day of the war on the chart; every base has an owner by then. */
export const WAR_OPENS = '1941-12-08'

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
    for (const battery of shipClass.batteries) {
      if (!data.guns[battery.gun]) problems.push(`${at}: a battery's gun "${battery.gun}" is not in guns/.`)
      if (battery.stations && (battery.placing !== 'centreline' || battery.stations.length !== battery.mounts)) problems.push(`${at}: a battery's stations are not one to each of its mounts on the centreline.`)
    }
    if (shipClass.fleetOiler && shipClass.type !== 'oiler') problems.push(`${at}: a fleet oiler is not an oiler.`)
    for (const tubes of shipClass.torpedoes) if (!data.torpedoes[tubes.torpedo]) problems.push(`${at}: its torpedo "${tubes.torpedo}" is not in torpedoes/.`)
    if ((shipClass.dimensions.depthM ?? Infinity) <= shipClass.dimensions.draughtM) problems.push(`${at}: her hull is no deeper than she draws.`)
    if (Math.min(...Object.values(shipClass.dimensions.weatherDeckM ?? {})) <= shipClass.dimensions.draughtM) problems.push(`${at}: her weather deck is no higher than she draws.`)
    if (shipClass.displacement.fullLoadTons <= shipClass.displacement.standardTons) problems.push(`${at}: full load is not above standard displacement.`)
    if (isCarrier(shipClass.type) !== (shipClass.aircraft.flightDeck !== undefined)) problems.push(`${at}: a carrier, and only a carrier, has a flight deck.`)
    if (new Set(shipClass.main.map(turret => turret.name)).size !== shipClass.main.length) problems.push(`${at}: two turrets share a name.`)
    const floatplane = shipClass.aircraft.floatplane
    if (floatplane !== undefined && !data.aircraft[floatplane]) problems.push(`${at}: its floatplane "${floatplane}" is not in aircraft/.`)
    if ((floatplane !== undefined) !== (shipClass.aircraft.carried > 0 && !isCarrier(shipClass.type))) problems.push(`${at}: a ship that carries aircraft and isn't a carrier, and only she, names her floatplane.`)
  }

  for (const [id, aircraft] of Object.entries(data.aircraft)) {
    const at = `aircraft/${id}`
    if (aircraft.torpedo !== undefined && !data.torpedoes[aircraft.torpedo]) problems.push(`${at}: its torpedo "${aircraft.torpedo}" is not in torpedoes/.`)
    if (aircraft.carries !== undefined && data.aircraft[aircraft.carries]?.role !== 'pilotedBomb') problems.push(`${at}: it carries "${aircraft.carries}", which is no piloted bomb.`)
    if (aircraft.maxKnots <= aircraft.cruiseKnots) problems.push(`${at}: cruises no slower than its greatest speed.`)
    if (aircraft.radiusNmi * 2 > aircraft.rangeNmi) problems.push(`${at}: its radius is more than half its range.`)
    if ((aircraft.role === 'fighter') !== (aircraft.airCombat >= 4)) problems.push(`${at}: a fighter, and only a fighter, is rated 4 or more in air combat.`)
    for (const old of aircraft.replaces ?? []) {
      const older = data.aircraft[old]
      if (!older) {
        problems.push(`${at}: it replaces "${old}", which is not in aircraft/.`)
        continue
      }
      if (older.role !== aircraft.role || (older.floats ?? false) !== (aircraft.floats ?? false)) problems.push(`${at}: it replaces "${old}", which does other work.`)
      if (sideOf(older.navy) !== sideOf(aircraft.navy)) problems.push(`${at}: it replaces "${old}", which the other side flew.`)
      if (older.from >= aircraft.from) problems.push(`${at}: it replaces "${old}", which is no older.`)
    }
    if (aircraft.replaces && aircraft.replaces.join() !== aircraft.replaces.toSorted().join()) problems.push(`${at}: what it replaces is not in name order.`)
  }

  // One record a ship: two of a navy with one name, commissioned within two months of each other, are the same ship
  // entered twice. (A name used again, or a ship rebuilt as another class, is years apart or says what she was.)
  const named = new Map<string, { id: string; commissioned: number }[]>()
  for (const [id, ship] of Object.entries(data.ships)) {
    const key = `${ship.navy}:${ship.name}`
    const others = named.get(key) ?? []
    const commissioned = timeOfDate(ship.commissioned)
    for (const other of others) {
      if (Math.abs(other.commissioned - commissioned) < 60 * 86_400) problems.push(`ships/${id}: the same ship as ships/${other.id}, entered twice.`)
    }
    named.set(key, [...others, { id, commissioned }])
  }

  for (const [id, ship] of Object.entries(data.ships)) {
    const at = `ships/${id}`
    if (!data.classes[ship.class]) problems.push(`${at}: its class "${ship.class}" is not in classes/.`)
    if (LOSSES.includes(ship.fate.kind) && !ship.fate.date) problems.push(`${at}: a lost ship needs the date it was lost.`)
    if (ship.fate.date && ship.fate.date < ship.commissioned) problems.push(`${at}: its fate is dated before it commissioned.`)
    if (ship.canal && ship.navy !== 'unitedStates') problems.push(`${at}: only the United States' ships come through the Panama Canal.`)
    const passed = ship.canal?.date
    if (passed !== undefined && (passed < ship.commissioned || (ship.joins !== undefined && passed > ship.joins.date))) problems.push(`${at}: she passes the canal before she commissioned or after she joins.`)
    let last = ship.commissioned
    const became = new Set([ship.class])
    for (const rebuild of ship.rebuilds ?? []) {
      const next = data.classes[rebuild.class]
      if (!next) problems.push(`${at}: the class "${rebuild.class}" she is rebuilt as is not in classes/.`)
      else if (next.navy !== ship.navy) problems.push(`${at}: she is rebuilt as "${rebuild.class}", another navy's class.`)
      if (became.has(rebuild.class)) problems.push(`${at}: she is rebuilt as "${rebuild.class}", which she already was.`)
      became.add(rebuild.class)
      if (rebuild.from < last) problems.push(`${at}: her rebuilds are not in date order, each after she commissioned.`)
      last = rebuild.from
      for (const yard of rebuild.yards) {
        const base = data.bases[yard]
        if (!base) problems.push(`${at}: the yard "${yard}" is not in bases/.`)
        else if (ownerAt(base, timeOfDate(rebuild.from))?.side !== sideOf(ship.navy)) problems.push(`${at}: her side does not hold the yard "${yard}" on ${rebuild.from}.`)
      }
    }
    // A minor refit is a new fit on the same hull: her navy's class of her type and length, in history's order,
    // each opening once the one before was done. A ship has refits or rebuilds, not both.
    if (ship.refits && ship.rebuilds) problems.push(`${at}: she has both refits and rebuilds.`)
    let refitted = timeOfDate(ship.commissioned)
    let was = data.classes[ship.class]
    for (const refit of ship.refits ?? []) {
      const next = data.classes[refit.class]
      if (!next) problems.push(`${at}: the class "${refit.class}" she is refitted as is not in classes/.`)
      else if (next.navy !== ship.navy) problems.push(`${at}: she is refitted as "${refit.class}", another navy's class.`)
      else if (was && (next.type !== was.type || next.dimensions.lengthM !== was.dimensions.lengthM)) problems.push(`${at}: she is refitted as "${refit.class}", another type or hull.`)
      if (became.has(refit.class)) problems.push(`${at}: she is refitted as "${refit.class}", which she already was.`)
      became.add(refit.class)
      if (timeOfDate(refit.from) < refitted) problems.push(`${at}: her refits are not in date order, each after she commissioned and the one before was done.`)
      refitted = timeOfDate(refit.from) + refit.days * 86_400
      was = next ?? was
    }
    for (const fit of ship.sensors ?? []) {
      const sensor = data.sensors[fit.sensor]
      if (!sensor) problems.push(`${at}: its sensor "${fit.sensor}" is not in sensors/.`)
      else if (fit.from < sensor.from) problems.push(`${at}: carries "${fit.sensor}" before the set first went to sea.`)
      if (fit.until && fit.until <= fit.from) problems.push(`${at}: a sensor is taken out before it is fitted.`)
    }
  }

  for (const [id, ship] of Object.entries(data.ships)) {
    if (ship.whatIf === undefined) continue
    const at = `ships/${id}`
    const whatIf = data.whatIfs[ship.whatIf]
    if (!whatIf) problems.push(`${at}: its what-if "${ship.whatIf}" is not in whatIfs/.`)
    else if (whatIf.side !== sideOf(ship.navy)) problems.push(`${at}: her navy is not on the side of her what-if.`)
    if (!ship.joins) problems.push(`${at}: a ship of a what-if needs the day and base she arrives.`)
    else if (!data.bases[ship.joins.base]) problems.push(`${at}: she arrives at "${ship.joins.base}", which is not in bases/.`)
    else if (ownerAt(data.bases[ship.joins.base] as Base, timeOfDate(ship.joins.date))?.side !== sideOf(ship.navy)) problems.push(`${at}: her side does not hold "${ship.joins.base}" on ${ship.joins.date}.`)
  }
  for (const [id, ship] of Object.entries(data.ships)) {
    if (!ship.airGroup) continue
    const at = `ships/${id}`
    const shipClass = data.classes[ship.class]
    if (shipClass && !shipClass.aircraft.flightDeck) problems.push(`${at}: brings an air group, and her class has no flight deck.`)
    const day = ship.joins?.date ?? ship.commissioned
    let count = 0
    for (const squadron of ship.airGroup) {
      count += squadron.count
      const aircraft = data.aircraft[squadron.aircraft]
      if (!aircraft) problems.push(`${at}: ${squadron.name} flies "${squadron.aircraft}", which is not in aircraft/.`)
      else {
        if (!aircraft.carrier) problems.push(`${at}: ${squadron.name} flies ${squadron.aircraft}, which can't fly from a carrier.`)
        if (sideOf(aircraft.navy) !== sideOf(ship.navy)) problems.push(`${at}: ${squadron.name} flies ${squadron.aircraft}, which the other side flew.`)
        if (aircraft.from > day) problems.push(`${at}: ${squadron.name} flies ${squadron.aircraft} before it entered service.`)
      }
    }
    if (shipClass && count > shipClass.aircraft.carried * 1.4) problems.push(`${at}: brings ${count} aircraft, and her class carries ${shipClass.aircraft.carried}.`)
  }
  for (const [id, whatIf] of Object.entries(data.whatIfs)) {
    const at = `whatIfs/${id}`
    if (!Object.values(data.ships).some(ship => ship.whatIf === id) && !whatIf.sooner) problems.push(`${at}: no ship in ships/ names it, and it brings none sooner.`)
    for (const line of whatIf.sooner ?? []) {
      const ship = data.ships[line.ship]
      if (!ship) {
        problems.push(`${at}: brings sooner "${line.ship}", which is not in ships/.`)
        continue
      }
      if (ship.whatIf !== undefined) problems.push(`${at}: brings sooner ${line.ship}, who comes only by a what-if.`)
      if (sideOf(ship.navy) !== whatIf.side) problems.push(`${at}: brings sooner ${line.ship}, of the other side.`)
      if (!ship.joins || line.joins.date >= ship.joins.date) problems.push(`${at}: brings ${line.ship} no sooner than she came.`)
      if (line.joins.date < ship.commissioned) problems.push(`${at}: brings ${line.ship} before she commissioned.`)
      const base = data.bases[line.joins.base]
      if (!base) problems.push(`${at}: brings ${line.ship} to "${line.joins.base}", which is not in bases/.`)
      else if (ownerAt(base, timeOfDate(line.joins.date))?.side !== whatIf.side) problems.push(`${at}: its side does not hold "${line.joins.base}" on ${line.joins.date}.`)
    }
  }

  // Every navy with ships has its crews' damage control from the war's first day, one entry to a day.
  for (const navy of new Set(Object.values(data.ships).map(ship => ship.navy))) {
    const entries = Object.values(data.crews).filter(entry => entry.navy === navy)
    if (!entries.some(entry => entry.from <= WAR_OPENS)) problems.push(`crews: ${navy} has ships and no entry from ${WAR_OPENS}.`)
    if (new Set(entries.map(entry => entry.from)).size < entries.length) problems.push(`crews: ${navy} has two entries from one day.`)
  }
  for (const [id, entry] of Object.entries(data.crews)) {
    const { electricPumps, portablePumps } = entry.damageControl
    for (const size of ['capital', 'cruiser', 'destroyer'] as const) if (electricPumps[size] > portablePumps[size]) problems.push(`crews/${id}: has more electric portable pumps than portable pumps for a ${size}.`)
    const year = entry.from.slice(0, 4)
    const second = Object.values(data.crews).some(other => other.navy === entry.navy && other.from.startsWith(year) && other.from < entry.from)
    const name = `${entry.navy}-${second ? entry.from.slice(0, 7) : year}`
    if (id !== name) problems.push(`crews/${id}: is named for its navy and when it holds from, "${name}".`)
  }
  // Every navy with ships knows how it fights at night from the war's first day, one entry to a day.
  for (const navy of new Set(Object.values(data.ships).map(ship => ship.navy))) {
    const entries = Object.values(data.nightFighting).filter(entry => entry.navy === navy && entry.ship === undefined)
    if (!entries.some(entry => entry.from <= WAR_OPENS)) problems.push(`nightFighting: ${navy} has ships and no entry from ${WAR_OPENS}.`)
    if (new Set(entries.map(entry => entry.from)).size < entries.length) problems.push(`nightFighting: ${navy} has two entries from one day.`)
  }
  // Each side has what its air forces could keep up from before the war (`air/effort.ts`), one entry a day for a navy.
  for (const navy of ['japan', 'unitedStates'] as const) {
    const entries = Object.values(data.airOperations).filter(entry => entry.navy === navy)
    if (!entries.some(entry => entry.from <= WAR_OPENS)) problems.push(`airOperations: ${navy} has no entry from ${WAR_OPENS}.`)
  }
  for (const [id, entry] of Object.entries(data.airOperations)) {
    const names = [`${entry.navy}-${entry.from.slice(0, 4)}`, `${entry.navy}-${entry.from.slice(0, 7)}`]
    if (!names.includes(id)) problems.push(`airOperations/${id}: is named for its navy and the year or month it holds from, "${names.join('" or "')}".`)
    if (Object.entries(data.airOperations).some(([other, each]) => other !== id && each.navy === entry.navy && each.from === entry.from)) problems.push(`airOperations: ${entry.navy} has two entries from one day.`)
  }
  // A navy with a flight deck in the data has its air practice from before the war, and one entry a day.
  for (const navy of new Set(Object.values(data.classes).filter(shipClass => shipClass.aircraft.flightDeck).map(shipClass => shipClass.navy))) {
    const entries = Object.values(data.airPractice).filter(entry => entry.navy === navy)
    if (!entries.some(entry => entry.from <= WAR_OPENS)) problems.push(`airPractice: ${navy} has carriers and no entry from ${WAR_OPENS}.`)
    if (new Set(entries.map(entry => entry.from)).size < entries.length) problems.push(`airPractice: ${navy} has two entries from one day.`)
  }
  // And its practice in massing carriers, the same.
  for (const navy of new Set(Object.values(data.classes).filter(shipClass => shipClass.aircraft.flightDeck).map(shipClass => shipClass.navy))) {
    const entries = Object.values(data.carrierPractice).filter(entry => entry.navy === navy)
    if (!entries.some(entry => entry.from <= WAR_OPENS)) problems.push(`carrierPractice: ${navy} has carriers and no entry from ${WAR_OPENS}.`)
    if (new Set(entries.map(entry => entry.from)).size < entries.length) problems.push(`carrierPractice: ${navy} has two entries from one day.`)
  }
  for (const [id, entry] of Object.entries(data.carrierPractice)) {
    if (entry.group > entry.together) problems.push(`carrierPractice/${id}: a group is more than it ever sent together.`)
    const names = [`${entry.navy}-${entry.from.slice(0, 4)}`, `${entry.navy}-${entry.from.slice(0, 7)}`]
    if (!names.includes(id)) problems.push(`carrierPractice/${id}: is named for its navy and the year or month it holds from, "${names.join('" or "')}".`)
  }
  // Every navy with ships has its practice with merchant shipping from the war's first day, and one entry a day.
  for (const navy of new Set(Object.values(data.ships).map(ship => ship.navy))) {
    const entries = Object.values(data.shippingPractice).filter(entry => entry.navy === navy)
    if (!entries.some(entry => entry.from <= WAR_OPENS)) problems.push(`shippingPractice: ${navy} has ships and no entry from ${WAR_OPENS}.`)
    if (new Set(entries.map(entry => entry.from)).size < entries.length) problems.push(`shippingPractice: ${navy} has two entries from one day.`)
  }
  // And what its men and ships use, in a file named for it.
  for (const navy of new Set([...Object.values(data.ships), ...Object.values(data.groundUnits)].map(each => each.navy))) if (data.supplyPractice[navy]?.navy !== navy) problems.push(`supplyPractice: nothing for ${navy}.`)
  for (const [id, entry] of Object.entries(data.shippingPractice)) {
    const names = [`${entry.navy}-${entry.from.slice(0, 4)}`, `${entry.navy}-${entry.from.slice(0, 7)}`]
    if (!names.includes(id)) problems.push(`shippingPractice/${id}: is named for its navy and the year or month it holds from, "${names.join('" or "')}".`)
  }
  for (const [id, entry] of Object.entries(data.specialAttack)) {
    if (id !== `${entry.navy}-${entry.from.slice(0, 7)}`) problems.push(`specialAttack/${id}: is named for its navy and the month it holds from, "${entry.navy}-${entry.from.slice(0, 7)}".`)
    for (const box of entry.line) if (box.south >= box.north || box.west >= box.east) problems.push(`specialAttack/${id}: its box "${box.name}" has no room in it.`)
    if (!Object.values(data.bases).some(base => insideLine(entry.line, base.position))) problems.push(`specialAttack/${id}: no base is inside its line.`)
  }
  for (const [id, entry] of Object.entries(data.specialDefence)) {
    const name = `${entry.navy}-${String(entry.afterDays).padStart(3, '0')}`
    if (id !== name) problems.push(`specialDefence/${id}: is named for its navy and the days it comes after, "${name}".`)
  }
  // What every navy with escorts hunts submarines with, and how every navy with submarines uses them, the same.
  const withTypes = (types: readonly string[]): Set<string> => new Set(Object.values(data.ships).filter(ship => types.includes(data.classes[ship.class]?.type ?? '')).map(ship => ship.navy))
  for (const [kind, navies] of [['antiSubmarine', withTypes(['destroyer', 'escort'])], ['submarinePractice', withTypes(['submarine'])]] as const) {
    const all = Object.entries<{ navy: string; from: string }>(data[kind])
    for (const navy of navies) if (!all.some(([, entry]) => entry.navy === navy && entry.from <= WAR_OPENS)) problems.push(`${kind}: ${navy} has ships for it and no entry from ${WAR_OPENS}.`)
    for (const [id, entry] of all) {
      const names = [`${entry.navy}-${entry.from.slice(0, 4)}`, `${entry.navy}-${entry.from.slice(0, 7)}`]
      if (!names.includes(id)) problems.push(`${kind}/${id}: is named for its navy and the year or month it holds from, "${names.join('" or "')}".`)
      if (all.some(([other, each]) => other !== id && each.navy === entry.navy && each.from === entry.from)) problems.push(`${kind}/${id}: another entry is from the same day.`)
    }
  }
  for (const [id, entry] of Object.entries(data.antiSubmarine)) {
    for (const weapon of [entry.charge, ...(entry.ahead ? [entry.ahead.weapon] : [])]) {
      const known = data.aswWeapons[weapon]
      if (!known) problems.push(`antiSubmarine/${id}: its "${weapon}" is not in aswWeapons/.`)
      else if (known.from > entry.from) problems.push(`antiSubmarine/${id}: has "${weapon}" before it came into service.`)
      else if (known.kind !== (weapon === entry.charge ? 'depthCharge' : 'aheadThrown')) problems.push(`antiSubmarine/${id}: "${weapon}" is not that kind of weapon.`)
    }
  }
  for (const [id, entry] of Object.entries(data.aswWeapons)) if ((entry.kind === 'depthCharge') !== entry.depthsM.length > 0) problems.push(`aswWeapons/${id}: a depth charge has settings, and a weapon that bursts on touching has none.`)
  for (const [id, entry] of Object.entries(data.submarinePractice)) if (Math.abs(entry.tasks.commerce + entry.tasks.fleet - 1) > 1e-6) problems.push(`submarinePractice/${id}: its boats' tasks don't add to one.`)
  for (const [id, entry] of Object.entries(data.patrolAreas)) if (Object.entries(data.patrolAreas).some(([other, each]) => other < id && each.side === entry.side && each.name === entry.name)) problems.push(`patrolAreas/${id}: another area of its side has its name.`)
  for (const [id, entry] of Object.entries(data.airPractice)) {
    const names = [`${entry.navy}-${entry.from.slice(0, 4)}`, `${entry.navy}-${entry.from.slice(0, 7)}`]
    if (!names.includes(id)) problems.push(`airPractice/${id}: is named for its navy and the year or month it holds from, "${names.join('" or "')}".`)
  }
  for (const [id, entry] of Object.entries(data.nightFighting)) {
    // A navy's second change in one year is named for its month too, and one ship's own entry for her.
    const year = entry.from.slice(0, 4)
    const second = Object.values(data.nightFighting).some(other => other.navy === entry.navy && other.ship === entry.ship && other.from.startsWith(year) && other.from < entry.from)
    const name = `${entry.navy}-${second ? entry.from.slice(0, 7) : year}${entry.ship === undefined ? '' : `-${entry.ship}`}`
    if (entry.ship !== undefined && data.ships[entry.ship]?.navy !== entry.navy) problems.push(`nightFighting/${id}: is of "${entry.ship}", which is no ship of that navy.`)
    if (id !== name) problems.push(`nightFighting/${id}: is named for its navy, when it holds from and its ship if it is of one, "${name}".`)
  }

  if (Object.values(data.bases).filter(base => base.canal).length > 1) problems.push('bases: more than one holds the Panama Canal\'s locks.')
  for (const [id, base] of Object.entries(data.bases)) {
    const at = `bases/${id}`
    const wrong = afloat(base.position)
    if (wrong) problems.push(`${at}: its position ${wrong}.`)
    if ((base.owners[0] as Base['owners'][number]).from > WAR_OPENS) problems.push(`${at}: has no owner on ${WAR_OPENS}.`)
    for (let index = 1; index < base.owners.length; index++) {
      if ((base.owners[index] as Base['owners'][number]).from <= (base.owners[index - 1] as Base['owners'][number]).from) problems.push(`${at}: its owners are not in date order.`)
    }
    for (const owner of base.owners) if (sideOf(owner.navy) !== owner.side) problems.push(`${at}: an owner's navy is not on its side.`)
    const holds = (navy: Base['owners'][number]['navy'], day: string): boolean => ownerAt(base, timeOfDate(day))?.side === sideOf(navy)
    if (base.ports) {
      if (!base.sources.some(source => source.startsWith('Ports: '))) problems.push(`${at}: says what port it grew into with no source for it.`)
      base.ports.forEach((grown, index) => {
        const before = base.ports?.[index - 1]
        const begun = begunOn(base, grown)
        if (before && before.from >= grown.from) problems.push(`${at}: its ports are not in date order.`)
        if (!holds(grown.navy, grown.from)) problems.push(`${at}: grows into a ${grown.port} on ${grown.from} under a side that does not hold the base.`)
        if (begun === undefined) problems.push(`${at}: grows into a ${grown.port} on ${grown.from}, was never taken, and does not say when the work began.`)
        else if (begun > grown.from || !holds(grown.navy, begun)) problems.push(`${at}: the work on it was begun on ${begun}, after it was done or by a side that did not hold the base.`)
      })
    }
    for (const gun of base.guns ?? []) {
      if (!data.guns[gun.gun]) problems.push(`${at}: ${gun.battery}'s gun "${gun.gun}" is not in guns/.`)
      if (gun.from !== undefined && gun.until !== undefined && gun.from >= gun.until) problems.push(`${at}: ${gun.battery} is gone before it is manned.`)
      if (!holds(gun.navy, gun.from ?? WAR_OPENS)) problems.push(`${at}: ${gun.battery} is manned on ${gun.from ?? WAR_OPENS} by a side that does not hold the base.`)
    }
    const torpedoes = base.airfield?.torpedoes ?? []
    for (const [index, entry] of torpedoes.entries()) {
      if (index > 0 && entry.from <= (torpedoes[index - 1] as typeof entry).from) problems.push(`${at}: its torpedoes are not in date order.`)
      if (entry.until !== undefined && entry.until <= entry.from) problems.push(`${at}: its torpedoes are gone before they come.`)
      if (!holds(entry.navy, entry.from < WAR_OPENS ? WAR_OPENS : entry.from)) problems.push(`${at}: has torpedoes on ${entry.from} for a side that does not hold the base.`)
    }
    const fields = base.airfield?.fields
    if (fields) {
      const landFrom = base.airfield?.landFrom
      if (!base.airfield?.land) problems.push(`${at}: has fields for land aircraft, but none can fly from it.`)
      if (new Set(fields.map(field => field.name)).size < fields.length) problems.push(`${at}: two of its fields share a name.`)
      for (const field of fields) {
        if (field.from !== undefined && field.until !== undefined && field.from >= field.until) problems.push(`${at}: ${field.name} is given up before it is in use.`)
        if (!holds(field.navy, field.begun ?? field.from ?? WAR_OPENS)) problems.push(`${at}: ${field.name} was begun by a side that did not hold the base.`)
      }
      const days = fields.map(field => field.from ?? '').sort()
      if (landFrom === undefined && days[0] !== '') problems.push(`${at}: none of its fields was in use when the war opened, but it has no landFrom.`)
      if (landFrom !== undefined && days[0] !== landFrom) problems.push(`${at}: its first field is in use from ${days[0] || 'the opening'}, not its landFrom, ${landFrom}.`)
    }
    if (base.water && !base.sources.some(source => source.startsWith('Water: '))) problems.push(`${at}: says where its water came from with no source for it.`)
    if (base.marker && distanceNmi(base.marker, base.position) > 3) problems.push(`${at}: its marker is more than 3 nautical miles from its position.`)
    const names = new Set<string>()
    for (const berth of base.berths ?? []) {
      if (names.has(berth.name)) problems.push(`${at}: two berths are named "${berth.name}".`)
      names.add(berth.name)
      if (distanceNmi(berth.position, base.position) * 1852 > HARBOUR_REACH_M) problems.push(`${at}: berth ${berth.name} is outside its harbour.`)
    }
    for (const wreck of base.wrecks ?? []) {
      const berth = berthOf(base, wreck.berth)
      if (!berth) problems.push(`${at}: the wreck of ${wreck.name} lies in berth "${wreck.berth}", which it does not have.`)
      else if ((wreck.slot ?? 0) >= abreastOf(berth)) problems.push(`${at}: the wreck of ${wreck.name} is outboard of all berth ${wreck.berth} takes.`)
      if (wreck.ship !== undefined && !data.ships[wreck.ship]) problems.push(`${at}: the wreck of ${wreck.name} is "${wreck.ship}", which is not in ships/.`)
      if (wreck.ship === undefined && (wreck.lengthM === undefined || wreck.beamM === undefined)) problems.push(`${at}: the wreck of ${wreck.name} is no ship of ships/ and has no size.`)
      if (wreck.until !== undefined && wreck.until <= wreck.from) problems.push(`${at}: the wreck of ${wreck.name} is gone before she lies there.`)
    }
  }

  // Roads join two bases, each pair once, and follow the land.
  for (const [id, route] of Object.entries(data.landRoutes)) {
    const at = `landRoutes/${id}`
    const [first, second] = route.between
    if (first >= second) problems.push(`${at}: its two bases are not different and in name order.`)
    if (id !== `${first}--${second}`) problems.push(`${at}: is named for its two bases, "${first}--${second}".`)
    for (const end of route.between) if (!data.bases[end]) problems.push(`${at}: its end "${end}" is not in bases/.`)
    for (const [what, end] of [['track', route.track?.at], ['crossing', route.crossing?.to]] as const) if (end !== undefined && !route.between.includes(end)) problems.push(`${at}: its ${what} is at "${end}", which is neither of its ends.`)
    if (route.track && route.track.nmi > route.nmi) problems.push(`${at}: more of it is track than it is long.`)
    if (route.track && route.track.at === undefined && route.track.nmi !== route.nmi) problems.push(`${at}: all of it is track, which its track's length does not say.`)
    const ends = [route.path[0], route.path.at(-1)] as [Position, Position]
    if (route.nmi < distanceNmi(...ends) - 0.1) problems.push(`${at}: it is shorter than the straight line between its ends.`)
    const long = route.path.slice(1).reduce((sum, each, index) => sum + distanceNmi(route.path[index] as Position, each), 0)
    if (route.fix === 'generated' && Math.abs(long - route.nmi) > 0.2) problems.push(`${at}: its length is not its path's, ${long.toFixed(1)} nautical miles; run \`node scripts/buildLandRoutes.ts\`.`)
    route.between.forEach((end, index) => {
      const base = data.bases[end]
      if (base && distanceNmi(base.position, ends[index as 0 | 1]) > 12.5) problems.push(`${at}: its path ends more than 12 nautical miles from ${end}.`)
    })
    const over = route.crossing && data.bases[route.crossing.to]
    for (const point of route.path) {
      if (over && distanceNmi(point, over.position) <= 5) continue
      const ashore = [0, 1, 2].some(out => Array.from({ length: 8 }, (_, turn) => destination(point, turn * 45, out)).some(near => isLand(mask, near.lat, near.lon)))
      if (!ashore) problems.push(`${at}: its path runs over water at ${point.lat}, ${point.lon}.`)
    }
  }
  // Every navy with an army has its practice of giving up from the war's first day, and one entry a day.
  for (const navy of new Set(Object.values(data.groundUnits).map(unit => unit.navy))) {
    const entries = Object.values(data.surrenderPractice).filter(entry => entry.navy === navy)
    if (!entries.some(entry => entry.from <= WAR_OPENS)) problems.push(`surrenderPractice: ${navy} has formations and no entry from ${WAR_OPENS}.`)
    if (new Set(entries.map(entry => entry.from)).size < entries.length) problems.push(`surrenderPractice: ${navy} has two entries from one day.`)
  }
  for (const [id, entry] of Object.entries(data.surrenderPractice)) {
    const names = [`${entry.navy}-${entry.from.slice(0, 4)}`, `${entry.navy}-${entry.from.slice(0, 7)}`]
    if (!names.includes(id)) problems.push(`surrenderPractice/${id}: is named for its navy and the year or month it holds from, "${names.join('" or "')}".`)
  }

  // Men taken prisoner are of this war, and each file is named for its place and the year.
  for (const [id, { date }] of Object.entries(data.prisoners)) {
    if (date < WAR_OPENS || date > '1945-08-15') problems.push(`prisoners/${id}: its day, ${date}, is not in the war.`)
    if (!new RegExp(`-${date.slice(0, 4)}(-${date.slice(5, 7)})?$`).test(id)) problems.push(`prisoners/${id}: is named for its place and the year, or year and month, they were taken.`)
  }

  for (const [id, craft] of Object.entries(data.craft)) {
    for (const mount of craft.guns) if (!data.guns[mount.gun]) problems.push(`craft/${id}: its gun "${mount.gun}" is not in guns/.`)
    if ((craft.chargeKg !== undefined) !== (craft.kind === 'explosiveMotorBoat')) problems.push(`craft/${id}: an explosive boat, and only one, has a charge.`)
    if (craft.torpedoes && !data.torpedoes[craft.torpedoes.torpedo]) problems.push(`craft/${id}: its torpedo "${craft.torpedoes.torpedo}" is not in torpedoes/.`)
  }
  /** A flotilla or a stock of merchant ships must be somewhere its side holds on the day it is first there. */
  const stationed = (at: string, entry: { navy: Navy; base: string; scenario?: string | undefined; from?: string | undefined }): void => {
    const day = entry.scenario ?? entry.from
    if (!day || (entry.scenario !== undefined && entry.from !== undefined)) return void problems.push(`${at}: names one of a scenario or a date it arrives, not both or neither.`)
    if (entry.scenario !== undefined && !data.scenarios[entry.scenario]) problems.push(`${at}: its scenario "${entry.scenario}" is not in scenarios/.`)
    const base = data.bases[entry.base]
    if (!base) return void problems.push(`${at}: its base "${entry.base}" is not in bases/.`)
    if (ownerAt(base, timeOfDate(day))?.side !== sideOf(entry.navy)) problems.push(`${at}: its side does not hold "${entry.base}" on ${day}.`)
  }
  const unitNames = new Set<string>()
  for (const [id, unit] of Object.entries(data.airUnits)) {
    const at = `airUnits/${id}`
    stationed(at, unit)
    if (unitNames.has(unit.name)) problems.push(`${at}: another air unit has its name.`)
    if (Object.values(data.scenarios).some(scenario => scenario.airGroups.some(group => group.squadrons.some(squadron => squadron.name === unit.name)))) problems.push(`${at}: a scenario opens with it, so it does not arrive.`)
    unitNames.add(unit.name)
    for (const name of unit.formedFrom ?? []) {
      const sides = Object.values(data.airUnits).flatMap(each => (each.name === name && each !== unit && each.from <= unit.from ? [sideOf(each.navy)] : []))
      for (const scenario of Object.values(data.scenarios)) {
        for (const group of scenario.airGroups) for (const squadron of group.squadrons) {
          const type = data.aircraft[squadron.aircraft]
          if (squadron.name === name && type) sides.push(sideOf(type.navy))
        }
      }
      if (sides.length === 0) problems.push(`${at}: it was formed from "${name}", which is neither a scenario's squadron nor an air unit that came before it.`)
      else if (sides.some(side => side !== sideOf(unit.navy))) problems.push(`${at}: it was formed from "${name}", which is the enemy's.`)
    }
    const aircraft = data.aircraft[unit.aircraft]
    if (!aircraft) {
      problems.push(`${at}: it flies "${unit.aircraft}", which is not in aircraft/.`)
      continue
    }
    if (sideOf(aircraft.navy) !== sideOf(unit.navy)) problems.push(`${at}: it flies ${unit.aircraft}, which the other side flew.`)
    if (aircraft.from > unit.from) problems.push(`${at}: it flies ${unit.aircraft} before it entered service.`)
    const airfield = data.bases[unit.base]?.airfield
    const water = aircraft.role === 'floatplane' || aircraft.role === 'flyingBoat' || aircraft.floats === true
    if (airfield && !(water ? airfield.seaplanes : airfield.land && (airfield.landFrom ?? '') <= unit.from)) problems.push(`${at}: "${unit.base}" has nowhere for ${unit.aircraft} to work from on ${unit.from}.`)
    if (data.bases[unit.base] && !airfield) problems.push(`${at}: "${unit.base}" has no airfield.`)
  }
  for (const [id, flotilla] of Object.entries(data.flotillas)) {
    if (!data.craft[flotilla.craft]) problems.push(`flotillas/${id}: its craft "${flotilla.craft}" is not in craft/.`)
    stationed(`flotillas/${id}`, flotilla)
  }
  for (const [id, merchant] of Object.entries(data.merchants)) {
    const shipClass = data.classes[merchant.class]
    if (!shipClass) problems.push(`merchants/${id}: its class "${merchant.class}" is not in classes/.`)
    else if (!['cargoShip', 'oiler', 'transport'].includes(shipClass.type)) problems.push(`merchants/${id}: its class is not a cargo ship, an oiler or a transport.`)
    stationed(`merchants/${id}`, merchant)
  }
  for (const [id, unit] of Object.entries(data.groundUnits)) {
    const at = `groundUnits/${id}`
    unit.stations.forEach((station, index) => {
      const base = data.bases[station.base]
      if (!base) return void problems.push(`${at}: its station "${station.base}" is not in bases/.`)
      if (ownerAt(base, timeOfDate(station.from))?.side !== sideOf(unit.navy)) problems.push(`${at}: its side does not hold "${station.base}" on ${station.from}.`)
      if (index > 0 && station.from <= (unit.stations[index - 1] as (typeof unit.stations)[number]).from) problems.push(`${at}: its stations are not in date order.`)
    })
    for (const earlier of unit.formedFrom ?? []) {
      const other = data.groundUnits[earlier]
      if (!other) problems.push(`${at}: it was formed from "${earlier}", which is not in groundUnits/.`)
      else if (sideOf(other.navy) !== sideOf(unit.navy)) problems.push(`${at}: it was formed from "${earlier}", which is the enemy's.`)
      else if (other === unit || (other.stations[0]?.from ?? '') > (unit.stations[0]?.from ?? '')) problems.push(`${at}: it was formed from "${earlier}", which did not come before it.`)
    }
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
    // The men of each formation that the forces at sea have with them, or have landed.
    const away = new Map<string, number>()
    for (const force of scenario.forces) {
      const wrong = afloat(force.position)
      if (wrong) problems.push(`${at}: force "${force.name}" ${wrong}.`)
      if (typeof force.boundFor === 'string' && !data.bases[force.boundFor]) problems.push(`${at}: force "${force.name}" is bound for "${force.boundFor}", which is not in bases/.`)
      // Boats at sea that are not on their way to a base are on patrol, and need one of their own to go back to.
      const boats = force.ships.every(ship => { const record = data.ships[ship]; return record !== undefined && data.classes[record.class]?.type === 'submarine' })
      const home = force.patrolFrom === undefined ? undefined : data.bases[force.patrolFrom]
      if (force.patrolFrom !== undefined && !boats) problems.push(`${at}: force "${force.name}" is on patrol and is not all submarines.`)
      if (force.patrolFrom !== undefined && typeof force.boundFor === 'string') problems.push(`${at}: force "${force.name}" is both on patrol and bound for "${force.boundFor}".`)
      if (force.patrolUntil !== undefined && (force.patrolFrom === undefined || timeOfDate(force.patrolUntil) <= start)) problems.push(`${at}: force "${force.name}" leaves its patrol before the war opens, or has none.`)
      if (force.patrolThen && (force.patrolUntil === undefined || (force.patrolThen.until !== undefined && timeOfDate(force.patrolThen.until) <= timeOfDate(force.patrolUntil)))) problems.push(`${at}: force "${force.name}" is sent on from a patrol with no end, or that ends after the next.`)
      const next = force.patrolThen && afloat(force.patrolThen.position)
      if (next) problems.push(`${at}: the next patrol of force "${force.name}" ${next}.`)
      if (boats && typeof force.boundFor !== 'string' && (!home || ownerAt(home, start)?.side !== force.side)) problems.push(`${at}: the submarines of force "${force.name}" need a base of their side they patrol from.`)
      for (const ship of force.ships) {
        place(ship)
        const record = data.ships[ship]
        if (record && sideOf(record.navy) !== force.side) problems.push(`${at}: ${ship} is in force "${force.name}" of the other side.`)
      }
      // Its merchant ships are merchant ships, its men fit in what it has, and what it is to do is at a base.
      let lift = 0
      for (const [classId, count] of [...Object.entries(force.merchants ?? {}), ...force.ships.map((ship): [string, number] => [data.ships[ship]?.class ?? '', 1])]) {
        const shipClass = data.classes[classId]
        if (shipClass) lift += count * carries(shipClass).troops
      }
      for (const classId of Object.keys(force.merchants ?? {})) if (!['cargoShip', 'oiler', 'transport'].includes(data.classes[classId]?.type ?? '')) problems.push(`${at}: force "${force.name}" has "${classId}" in company, which is not a class of merchant ship in classes/.`)
      const men = (force.troops ?? []).reduce((sum, each) => sum + (each.men ?? data.groundUnits[each.unit]?.men ?? 0), 0)
      if (men > lift) problems.push(`${at}: force "${force.name}" has ${men} men aboard and room for ${lift}.`)
      for (const each of [...(force.troops ?? []), ...(force.ashore?.troops ?? [])]) {
        const unit = data.groundUnits[each.unit]
        if (!unit) problems.push(`${at}: force "${force.name}" carries "${each.unit}", which is not in groundUnits/.`)
        else if (sideOf(unit.navy) !== force.side) problems.push(`${at}: force "${force.name}" carries "${each.unit}" of the other side.`)
        else away.set(each.unit, (away.get(each.unit) ?? 0) + (each.men ?? unit.men))
      }
      for (const base of [force.mission?.base, force.ashore?.base]) if (base !== undefined && !data.bases[base]) problems.push(`${at}: force "${force.name}" is ordered to "${base}", which is not in bases/.`)
      if (force.mission?.kind === 'invade' && men === 0) problems.push(`${at}: force "${force.name}" is to land and has no men aboard.`)
      // Fuel given only for its own ships, and how it is known said.
      for (const ship of Object.keys(force.fuel ?? {})) if (!force.ships.includes(ship)) problems.push(`${at}: force "${force.name}" gives fuel for ${ship}, who is not in it.`)
      if ((force.fuel !== undefined || force.oilTons !== undefined) && !force.fuelNotes) problems.push(`${at}: force "${force.name}" gives fuel or oil without fuelNotes saying how it is known.`)
      if (force.oilTons !== undefined && !force.ships.some(ship => { const record = data.ships[ship]; return record !== undefined && data.classes[record.class]?.type === 'oiler' })) problems.push(`${at}: force "${force.name}" carries oil with no oiler to carry it.`)
    }
    for (const march of scenario.marches) {
      const route = data.landRoutes[march.road]
      const from = data.bases[march.from]
      const side = from && ownerAt(from, start)?.side
      if (!route || !route.between.includes(march.from)) { problems.push(`${at}: an army is on "${march.road}" from "${march.from}", which is no such road.`); continue }
      if (march.doneNmi > route.nmi) problems.push(`${at}: the army on ${march.road} has marched further than it is long.`)
      for (const each of march.troops) {
        const unit = data.groundUnits[each.unit]
        if (!unit) problems.push(`${at}: the army on ${march.road} has "${each.unit}", which is not in groundUnits/.`)
        else if (sideOf(unit.navy) !== side) problems.push(`${at}: the army on ${march.road} has "${each.unit}", which is not of the side that holds ${march.from}.`)
        else away.set(each.unit, (away.get(each.unit) ?? 0) + (each.men ?? unit.men))
      }
    }
    for (const [unit, men] of away) if (men > (data.groundUnits[unit]?.men ?? 0)) problems.push(`${at}: ${men} men of ${unit} are at sea, landed or on the road, more than it has.`)
    // Every ship given a berth fits it, in a place in it no other ship or wreck lying there that day has.
    const slots = new Map<string, string>()
    for (const base of [...new Set([...scenario.ports.map(port => port.base), ...scenario.laidUp.map(laidUp => laidUp.base)])]) {
      for (const wreck of data.bases[base]?.wrecks ?? []) {
        if (timeOfDate(wreck.from) <= start && (wreck.until === undefined || timeOfDate(wreck.until) > start)) slots.set(`${base}:${wreck.berth}:${wreck.slot ?? 0}`, `the wreck of ${wreck.name}`)
      }
    }
    const berthed = (baseId: string, ship: string, given: NonNullable<Scenario['laidUp'][number]['berth']>): void => {
      const base = data.bases[baseId]
      const berth = base && berthOf(base, given.berth)
      if (!berth) return void problems.push(`${at}: ${ship} is in berth "${given.berth}", which ${baseId} does not have.`)
      const record = data.ships[ship]
      const length = record && data.classes[record.class]?.dimensions.lengthM
      if (length !== undefined && length > berth.lengthM) problems.push(`${at}: ${ship} is too long for berth ${given.berth}.`)
      if ((given.slot ?? 0) >= abreastOf(berth)) problems.push(`${at}: ${ship} is outboard of all berth ${given.berth} takes.`)
      const key = `${baseId}:${given.berth}:${given.slot ?? 0}`
      const other = slots.get(key)
      if (other !== undefined) problems.push(`${at}: ${ship} and ${other} are in the same place in berth ${given.berth}.`)
      slots.set(key, ship)
    }
    for (const port of scenario.ports) {
      for (const ship of port.ships) {
        place(ship)
        baseHeldBy(port.base, ship, ship)
      }
      for (const [ship, given] of Object.entries(port.berths ?? {})) {
        if (!port.ships.includes(ship)) problems.push(`${at}: ${ship} has a berth at ${port.base} and is not among its ships there.`)
        berthed(port.base, ship, given)
      }
    }
    for (const laidUp of scenario.laidUp) {
      place(laidUp.ship)
      baseHeldBy(laidUp.base, laidUp.ship, laidUp.ship)
      if (timeOfDate(laidUp.until) <= start) problems.push(`${at}: ${laidUp.ship} is laid up until a day already past.`)
      if (laidUp.berth) berthed(laidUp.base, laidUp.ship, laidUp.berth)
      if (laidUp.settled && timeOfDate(laidUp.settled.until) <= start) problems.push(`${at}: ${laidUp.ship} was refloated before the day.`)
    }
    for (const elsewhere of scenario.elsewhere) {
      place(elsewhere.ship)
      if (elsewhere.arrives) {
        if (!data.bases[elsewhere.arrives.base]) problems.push(`${at}: ${elsewhere.ship} arrives at "${elsewhere.arrives.base}", which is not in bases/.`)
        if (timeOfDate(elsewhere.arrives.date) <= start) problems.push(`${at}: ${elsewhere.ship} arrives on a day already past.`)
      }
    }
    // A ship history had in a yard being rebuilt on the day is laid up there for it, and comes out as that class.
    const DAY = 86_400
    for (const laidUp of scenario.laidUp) {
      if (laidUp.rebuilding !== undefined && !data.ships[laidUp.ship]?.rebuilds?.some(rebuild => rebuild.class === laidUp.rebuilding)) problems.push(`${at}: ${laidUp.ship} is being rebuilt as "${laidUp.rebuilding}", which is not among her rebuilds.`)
    }
    for (const [id, ship] of Object.entries(data.ships)) {
      for (const rebuild of ship.rebuilds ?? []) {
        const from = timeOfDate(rebuild.from)
        if (from > start || from + rebuild.days * DAY <= start) continue
        if (!scenario.laidUp.some(laidUp => laidUp.ship === id && laidUp.rebuilding === rebuild.class)) problems.push(`${at}: ${id} was being rebuilt as "${rebuild.class}" on the day, and is not laid up for it.`)
      }
    }
    for (const group of scenario.airGroups) {
      const group_ = group.ship ?? group.base ?? ''
      const base = group.base === undefined ? undefined : data.bases[group.base]
      const record = group.ship === undefined ? undefined : data.ships[group.ship]
      const shipClass = record && data.classes[record.class]
      if ((group.ship === undefined) === (group.base === undefined)) problems.push(`${at}: an air group is at a ship or at a base, one of the two.`)
      if (!base && !shipClass) problems.push(`${at}: an air group is at "${group_}", which is not in the data.`)
      if (shipClass && !isCarrier(shipClass.type)) problems.push(`${at}: an air group is in ${group_}, which is not a carrier.`)
      if (shipClass && !placed.has(group_)) problems.push(`${at}: an air group is in ${group_}, which the scenario doesn't place.`)
      if (base && !base.airfield) problems.push(`${at}: an air group is at ${group_}, which has no airfield.`)
      let count = 0
      for (const squadron of group.squadrons) {
        count += squadron.count
        const aircraft = data.aircraft[squadron.aircraft]
        if (!aircraft) {
          problems.push(`${at}: ${squadron.name} at ${group_} flies "${squadron.aircraft}", which is not in aircraft/.`)
          continue
        }
        if (timeOfDate(aircraft.from) > start) problems.push(`${at}: ${squadron.name} at ${group_} flies ${squadron.aircraft} before it entered service.`)
        if (shipClass && !aircraft.carrier) problems.push(`${at}: ${squadron.name} in ${group_} flies ${squadron.aircraft}, which can't fly from a carrier.`)
        const water = aircraft.role === 'floatplane' || aircraft.role === 'flyingBoat' || aircraft.floats === true
        if (base?.airfield && !(water ? base.airfield.seaplanes : base.airfield.land && (base.airfield.landFrom === undefined || timeOfDate(base.airfield.landFrom) <= start))) problems.push(`${at}: ${squadron.name} at ${group_} flies ${squadron.aircraft}, which can't fly from there.`)
      }
      // A deck park took a carrier past the figure her class is given, and further when she ferried aircraft; not by more than two fifths.
      if (shipClass && count > shipClass.aircraft.carried * 1.4) problems.push(`${at}: ${group_} carries ${count} aircraft, and her class ${shipClass.aircraft.carried}.`)
    }
    if (new Set(scenario.airGroups.map(group => group.ship ?? `base ${group.base}`)).size !== scenario.airGroups.length) problems.push(`${at}: two air groups are at one place.`)
    for (const [ship, count] of placed) {
      if (!data.ships[ship]) problems.push(`${at}: places "${ship}", which is not in ships/.`)
      else if (count > 1) problems.push(`${at}: places ${ship} ${count} times.`)
    }
    for (const [ship, record] of Object.entries(data.ships)) {
      if (record.whatIf !== undefined) {
        if (placed.has(ship)) problems.push(`${at}: places ${ship}, who comes only by a what-if.`)
        continue
      }
      const inCommission = timeOfDate(record.commissioned) <= start
        && !(LOSSES.includes(record.fate.kind) && record.fate.date !== undefined && timeOfDate(record.fate.date) <= start)
      if (inCommission && !placed.has(ship)) problems.push(`${at}: does not place ${ship}, in commission on its date.`)
      if (!inCommission && placed.has(ship)) problems.push(`${at}: places ${ship}, not in commission on its date.`)
    }
  }

  for (const [id, admiral] of Object.entries(data.admirals)) {
    const at = `admirals/${id}`
    // His grades rise in seniority, one after another, each later than the last.
    admiral.ranks.forEach((entry, index) => {
      const before = admiral.ranks[index - 1]
      if (before && (entry.from <= before.from || ADMIRAL_RANKS.indexOf(entry.rank) <= ADMIRAL_RANKS.indexOf(before.rank))) problems.push(`${at}: his grades are not each senior to and later than the one before.`)
      if (entry.from <= admiral.born) problems.push(`${at}: he holds a grade before he was born.`)
    })
    admiral.commands.forEach((command, index) => {
      const before = admiral.commands[index - 1]
      if (before && command.from < before.from) problems.push(`${at}: his commands are not in date order.`)
      if (command.until !== undefined && command.until <= command.from) problems.push(`${at}: his command "${command.command}" ends before it begins.`)
      const flagship = command.flagship === undefined ? undefined : data.ships[command.flagship]
      if (command.flagship !== undefined && !flagship) problems.push(`${at}: his flagship "${command.flagship}" is not in ships/.`)
      else if (flagship && sideOf(flagship.navy) !== sideOf(admiral.navy)) problems.push(`${at}: his flagship ${command.flagship} is the other side's.`)
      if (admiral.died && command.from > admiral.died.date) problems.push(`${at}: he holds a command after he died.`)
      // A command held ashore says so, flies its flag at a base, and has no flagship at sea.
      if ((command.ashore !== undefined) !== /\bashore\b/.test(command.command)) problems.push(`${at}: his command "${command.command}" says it was held ashore but names no base for it, or names one and doesn't say so.`)
      if (command.ashore !== undefined && !data.bases[command.ashore]) problems.push(`${at}: the base "${command.ashore}" his command was held at is not in bases/.`)
      if (command.ashore !== undefined && command.flagship !== undefined) problems.push(`${at}: his command "${command.command}" is held ashore and at sea in a flagship.`)
    })
    for (const away of admiral.away ?? []) if (away.until <= away.from) problems.push(`${at}: a time away ends before it begins.`)
    admiral.leaves?.forEach((leaving, index) => {
      const before = admiral.leaves?.[index - 1]
      if (before && (before.returns === undefined || leaving.date < before.returns)) problems.push(`${at}: he leaves the fleet again before he came back.`)
      if (leaving.returns !== undefined && leaving.returns <= leaving.date) problems.push(`${at}: he comes back to the fleet before he left it.`)
      // Gone, he holds no command at sea.
      for (const command of admiral.commands) {
        if (command.flagship !== undefined && command.from < (leaving.returns ?? '9999') && (command.until ?? '9999') > leaving.date) problems.push(`${at}: his command "${command.command}" falls while he is gone from the fleet.`)
      }
    })
    if (admiral.died && admiral.died.date <= admiral.born) problems.push(`${at}: he dies before he was born.`)
  }
  return problems
}
