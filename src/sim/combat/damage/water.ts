import type { ShipDamage, ShipState } from '../../state.ts'
import { weatherAt } from '../../world/weather.ts'
import type { Compartment, ShipModel } from '../shipModel.ts'
import { type Context, GRAVITY, TONS_PER_M3, WATERPLANE, fraction, pourInto, shipPosition } from './state.ts'

/**
 * Water: in through holes below the waterline, in through holes above it once the sea reaches them, from space to space
 * through what the hits tore and what never was quite tight, and out by the pumps (`doc/simulation/damage.md`). Ships
 * that lived through the first minutes were lost in hours by the second and third of these: the Bureau of Ships put
 * every such loss down "to progressive flooding".
 */

/** Cubic metres a second through a square metre of hole at the head there is just below the waterline: an orifice's 0.6 of the free speed at a metre. */
const INFLOW = 2.7
/** What an orifice passes of what a free jet would. */
const ORIFICE = 0.6
/**
 * What no one has torn still leaks: piping, glands, cable holes and strained seams, from a space more than half full to
 * the next. Saratoga's three boiler rooms filled "principally through fractured piping", Houston's after engine room in
 * half an hour by a shaft gland. At this size a flooded fireroom passes on some forty tons an hour each way, which sinks
 * a 3,500-ton Yubari in about a day.
 */
export const SEEP_M2 = 0.003
/** A party stops it at one of a space's boundaries in this long. */
export const BOUNDARY_SECONDS = 1800
/** Scuppers and freeing ports drain each space above the waterline (judgement). */
const SCUPPER_M2 = 0.02
/** Pumps gain only on spaces whose holes are this small or stopped. */
export const PUMPABLE_M2 = 0.05
/** Seas slop into holes this near the waterline, at this head (judgement). */
const SLOP_M = 0.5
const SLOP_HEAD_M = 0.25

/**
 * A wing space let in from the sea on a ship's high side fills no further than the sea stands against it: at 16 degrees "only to about 55 per
 * cent" (Yamato and Shinano, S-06-2), "an important factor in the capsizing of both".
 */
const VOID_LIST = 16
const VOID_SHARE = 0.55

/** A ship caught unready has her doors shut this long after her first hit: Kako, "all portholes were open", was gone in five minutes. */
const CLOSE_UP_SECONDS = 300
/** What her open doors pass from each space to the next, and her scuttles and side doors from the sea to each above the waterline (judgement, both). */
const DOORS_M2 = 0.05
const SCUTTLES_M2 = 0.3

/** Whether a ship is hit with her men not at their stations: lying in port, or in a force the enemy has surprised. */
function caughtUnready({ state }: Context, ship: ShipState): boolean {
  const taskForce = state.taskForces.find(each => each.id === ship.taskForceId)
  if (!taskForce) return ship.base !== undefined
  // A force that has seen nothing has no time set; it is surprised only in an action, and otherwise simply at sea.
  return taskForce.readyAt === undefined ? state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id)) : taskForce.readyAt > state.time
}

/** Holes her side above the waterline: on one side, or half on each. */
export function holeSide(damage: ShipDamage, index: number, m2: number, side?: 'port' | 'starboard'): void {
  damage.riddled[index] = (damage.riddled[index] as number) + m2
  damage.riddledPort[index] = (damage.riddledPort[index] as number) + (side === 'port' ? m2 : side === undefined ? m2 / 2 : 0)
}

/** Stops up so much of what is open there, on both sides alike. */
function stop(damage: ShipDamage, index: number, m2: number): void {
  const was = damage.riddled[index] as number
  if (was <= 0) return
  damage.riddled[index] = Math.max(0, was - m2)
  damage.riddledPort[index] = (damage.riddledPort[index] as number) * ((damage.riddled[index] as number) / was)
}

/** At her first hit, the doors and scuttles of a ship caught unready are open. */
export function findDoors(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage): void {
  if (damage.doors) return
  damage.doors = { open: caughtUnready(context, ship), until: context.state.time + CLOSE_UP_SECONDS }
  if (damage.doors.open) for (const c of model.compartments) if (c.level === 'deck') holeSide(damage, c.index, SCUTTLES_M2)
}

/** Once her crew is closed up they are shut. */
function shutDoors(model: ShipModel, damage: ShipDamage): void {
  if (damage.doors) damage.doors.open = false
  for (const c of model.compartments) if (c.level === 'deck') stop(damage, c.index, SCUTTLES_M2)
}

const radians = (degrees: number): number => (degrees * Math.PI) / 180

/** How far the sea works at a ship's side where she is: 0.2 in a calm, 1 in heavy weather (judgement). */
export function seaAt(context: Context, ship: ShipState): number {
  const at = shipPosition(context.state, ship)
  if (!at) return 0.2
  const { seaState } = weatherAt(context.state.seed, context.state.time, at)
  return Math.min(1, Math.max(0.2, 0.2 * (seaState - 2)))
}

/** How deep the sea stands against a space above the waterline: in metres at her low side and her high, and the share of the space that lies below it. */
export function immersionAt(model: ShipModel, damage: ShipDamage, compartment: Compartment): { edgeM: number; highEdgeM: number; share: number } {
  const sinkageM = damage.floodTons / (TONS_PER_M3 * WATERPLANE * model.lengthM * model.beamM)
  const middle = sinkageM + (damage.trimM * compartment.xM) / model.lengthM
  const heeled = (model.beamM / 2) * Math.tan(radians(Math.min(80, Math.abs(damage.list))))
  let share = 0
  for (const across of [-0.8, -0.4, 0, 0.4, 0.8]) share += Math.min(1, Math.max(0, (middle + across * heeled) / model.freeboardM)) / 5
  return { edgeM: middle + heeled, highEdgeM: middle - heeled, share }
}

const pair = (a: number, b: number): string => (a < b ? `${a}/${b}` : `${b}/${a}`)

/** Tears the bulkhead or deck between two spaces open by an area. */
export function tear(damage: ShipDamage, a: number, b: number, m2: number): void {
  const key = pair(a, b)
  damage.torn[key] = (damage.torn[key] ?? 0) + m2
}

/** How much of the bulkhead or deck between two spaces is torn open. */
export function tornBetween(damage: ShipDamage, a: number, b: number): number {
  return damage.torn[pair(a, b)] ?? 0
}

/** A space's neighbours below the waterline, in the order the parties see to its boundaries with them. */
const holdsBeside = (model: ShipModel, c: Compartment): number[] => c.neighbours.filter(n => (model.compartments[n] as Compartment).level === 'hold')

/** Whether a party has made a flooded space's boundary with a neighbour tight. */
function bounded(model: ShipModel, damage: ShipDamage, from: Compartment, to: number): boolean {
  return holdsBeside(model, from).indexOf(to) < Math.floor((damage.boundary[from.index] as number) / BOUNDARY_SECONDS)
}

/** Whether a space is taking the sea or passing it on in a way a party can do something about. */
export function needsShoring(model: ShipModel, damage: ShipDamage, c: Compartment): boolean {
  const { index } = c
  const breach = damage.breach[index] as number
  const riddled = damage.riddled[index] as number
  if (breach > 0 && breach < 1.5 && !damage.tunnel.includes(index)) return true
  if (riddled > 0 && riddled < 1.5 && immersionAt(model, damage, c).edgeM > 0) return true
  if ((damage.leak[index] as number) > 0 && (damage.flood[index] as number) > 0) return true
  if (c.level !== 'hold' || damage.deliberate.includes(index) || fraction(model, damage, index) <= 0.5) return false
  return holdsBeside(model, c).some(n => !bounded(model, damage, c, n)) || c.neighbours.some(n => (damage.torn[pair(index, n)] ?? 0) > 0)
}

/** What one party at full strength does in a second at a space's holes: plugs in her side, and shores on her bulkheads at a tenth of that. */
const PATCH_M2 = 0.0002
const SHORE_M2 = 0.00002

/** A party works at a flooding space: its holes to the sea if they are small enough, then its boundaries, then what is torn. */
export function shore(model: ShipModel, damage: ShipDamage, index: number, work: number): void {
  const c = model.compartments[index] as Compartment
  const breach = damage.breach[index] as number
  // What comes in by a shaft's tunnel is behind her engines, and out of a party's reach.
  if (breach > 0 && breach < 1.5 && !damage.tunnel.includes(index)) {
    damage.breach[index] = Math.max(0, breach - PATCH_M2 * work)
    return
  }
  const riddled = damage.riddled[index] as number
  if (riddled > 0 && riddled < 1.5) {
    stop(damage, index, PATCH_M2 * work)
    return
  }
  if (c.level === 'hold' && (damage.boundary[index] as number) < holdsBeside(model, c).length * BOUNDARY_SECONDS) {
    damage.boundary[index] = (damage.boundary[index] as number) + work
    return
  }
  if ((damage.leak[index] as number) > 0) {
    damage.leak[index] = Math.max(0, (damage.leak[index] as number) - SHORE_M2 * work)
    return
  }
  for (const n of c.neighbours) {
    const key = pair(index, n)
    const m2 = damage.torn[key]
    if (m2 === undefined) continue
    if (m2 <= SHORE_M2 * work) delete damage.torn[key]
    else damage.torn[key] = m2 - SHORE_M2 * work
    return
  }
}

/** A cut riser of the fire main pours at this rate until it is shut off: "not isolated for more than twenty minutes" (Enterprise, 1945). */
const RISER_M3_PER_S = 0.1
const ISOLATE_SECONDS = 1200

/** Risers cut since the last look are marked, and those not yet shut off pour into the ship while the main has pressure. */
export function pourRisers(context: Context, model: ShipModel, damage: ShipDamage, pressure: boolean, seconds: number): void {
  for (const riser of model.systems) {
    if (riser.kind !== 'fireMain' || (damage.systems[riser.index] as number) >= 0.5) continue
    const cut = (damage.risersCut[riser.index] ??= context.state.time)
    if (!pressure || context.state.time - cut >= ISOLATE_SECONDS) continue
    pourInto(model, damage, riser.compartment, RISER_M3_PER_S * seconds)
  }
}

/** Every sea valve open, her holds are full in this long (judgement). */
export const SEA_VALVES_SECONDS = 7200

/** Carries the water in a ship forward: in, from space to space, and out. `pumps` is what hers can lift in the time. */
export function flow(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage, pumps: { fixedM3: number; portableM3: number }, seconds: number): void {
  const add = (index: number, m3: number): void => {
    damage.flood[index] = Math.min((model.compartments[index] as Compartment).floodableM3, Math.max(0, (damage.flood[index] as number) + m3))
  }
  if (damage.doors?.open && context.state.time > damage.doors.until) shutDoors(model, damage)
  let sea: number | undefined
  const deckShare = new Map<number, number>()
  for (const c of model.compartments) {
    const { index } = c
    if (c.level === 'hold') {
      if (damage.seaValves) add(index, (c.floodableM3 / SEA_VALVES_SECONDS) * seconds)
      if ((damage.breach[index] as number) > 0) add(index, INFLOW * (damage.breach[index] as number) * seconds)
      // Its valves are shut once it is full: what leaks from it after that is not made good from the sea.
      if (damage.deliberate.includes(index) && !damage.shut.includes(index)) {
        const wing = c.side === 'port' || c.side === 'starboard'
        const most = c.floodableM3 * (wing && Math.abs(damage.list) >= VOID_LIST ? VOID_SHARE : 1)
        const water = damage.flood[index] as number
        if (water < most) add(index, Math.min(most - water, (c.floodableM3 / 300) * seconds))
        if (fraction(model, damage, index) >= 0.99) damage.shut.push(index)
      }
      continue
    }
    const riddled = damage.riddled[index] as number
    const { edgeM, highEdgeM, share } = immersionAt(model, damage, c)
    deckShare.set(index, share)
    if (riddled > 0) {
      sea ??= seaAt(context, ship)
      add(index, ORIFICE * riddled * Math.min(1, SLOP_M / model.freeboardM) * Math.sqrt(2 * GRAVITY * SLOP_HEAD_M) * sea * seconds)
    }
    // Water stands inside no higher than the sea does outside: it runs in through what is under, or back out.
    const inside = fraction(model, damage, index)
    if (inside < share && riddled > 0 && edgeM > 0) {
      const port = damage.riddledPort[index] as number
      const [low, high] = damage.list < 0 ? [port, riddled - port] : [riddled - port, port]
      const through = (m2: number, deepM: number): number => (deepM > 0 ? ORIFICE * m2 * Math.min(1, deepM / model.freeboardM) * Math.sqrt(GRAVITY * deepM) : 0)
      add(index, Math.min((share - inside) * c.floodableM3, (through(low, edgeM) + through(high, highEdgeM)) * seconds))
    }
    else if (inside > share) add(index, -Math.min((inside - share) * c.floodableM3, ORIFICE * (riddled * inside + SCUPPER_M2) * Math.sqrt(2 * GRAVITY * (inside - share) * c.heightM) * seconds))
  }
  for (const c of model.compartments) {
    for (const n of c.neighbours) {
      if (n > c.index) pass(model, damage, c, model.compartments[n] as Compartment, deckShare, seconds)
    }
  }
  // The ship's own pumps draw from her holds; only portable ones can be carried to a flooded deck.
  const left = { fixed: pumps.fixedM3, portable: pumps.portableM3 }
  for (const c of model.compartments) {
    const { index } = c
    const lift = left.portable + (c.level === 'hold' ? left.fixed : 0)
    const water = damage.flood[index] as number
    const hole = (damage.breach[index] as number) + (c.level === 'deck' && (deckShare.get(index) as number) > 0 ? (damage.riddled[index] as number) : 0)
    if (water <= 0 || lift <= 0 || hole > PUMPABLE_M2 || damage.deliberate.includes(index)) continue
    const out = Math.min(water, lift)
    damage.flood[index] = water - out
    const fixed = c.level === 'hold' ? Math.min(out, left.fixed) : 0
    left.fixed -= fixed
    left.portable -= out - fixed
  }
}

/** Water finding its level between two spaces beside each other, or one over the other. */
function pass(model: ShipModel, damage: ShipDamage, a: Compartment, b: Compartment, deckShare: Map<number, number>, seconds: number): void {
  const [fullA, fullB] = [fraction(model, damage, a.index), fraction(model, damage, b.index)]
  if (fullA === 0 && fullB === 0) return
  // What splinters have made of the decks and bulkheads over an armoured deck, they haven't made of it.
  const kept = a.level !== b.level && model.armouredDeck && a.section >= model.citadel[0] && a.section <= model.citadel[1]
  const leaks = (c: Compartment): number => (kept && c.level === 'deck' ? 0 : (damage.leak[c.index] as number))
  let area = (damage.doors?.open ? DOORS_M2 : 0) + leaks(a) + leaks(b) + (damage.torn[pair(a.index, b.index)] ?? 0)
  if (a.level === b.level) {
    const [from, to, fullFrom, fullTo] = fullA > fullB ? [a, b, fullA, fullB] : [b, a, fullB, fullA]
    if (a.level === 'hold' && fullFrom > 0.5 && !damage.deliberate.includes(from.index) && !bounded(model, damage, from, to.index)) area += SEEP_M2
    if (area <= 0 || fullFrom <= fullTo) return
    // No more than brings the two level.
    const level = ((damage.flood[from.index] as number) * to.floodableM3 - (damage.flood[to.index] as number) * from.floodableM3) / (from.floodableM3 + to.floodableM3)
    move(damage, from.index, to.index, Math.min(level, ORIFICE * area * Math.sqrt(2 * GRAVITY * (fullFrom - fullTo) * from.heightM) * seconds))
    return
  }
  if (area <= 0) return
  const [deck, hold, fullDeck, fullHold] = a.level === 'deck' ? [a, b, fullA, fullB] : [b, a, fullB, fullA]
  if (fullHold < 0.95) {
    if (fullDeck > 0) move(damage, deck.index, hold.index, Math.min(damage.flood[deck.index] as number, hold.floodableM3 - (damage.flood[hold.index] as number), ORIFICE * area * Math.sqrt(2 * GRAVITY * (fullDeck * deck.heightM + (1 - fullHold) * hold.heightM)) * seconds))
    return
  }
  // A full hold presses up into the space over it, as high as the sea stands outside.
  const above = (deckShare.get(deck.index) as number) - fullDeck
  if (above > 0) move(damage, hold.index, deck.index, Math.min(damage.flood[hold.index] as number, above * deck.floodableM3, ORIFICE * area * Math.sqrt(2 * GRAVITY * above * deck.heightM) * seconds))
}

function move(damage: ShipDamage, from: number, to: number, m3: number): void {
  if (m3 <= 0) return
  damage.flood[from] = (damage.flood[from] as number) - m3
  damage.flood[to] = (damage.flood[to] as number) + m3
}
