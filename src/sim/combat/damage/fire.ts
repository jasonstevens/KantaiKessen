import type { ShipClass } from '../../data/schema.ts'
import type { ShipDamage, ShipState } from '../../state.ts'
import type { Compartment, CompartmentKind, ShipModel } from '../shipModel.ts'
import { type Condition, type Context, fraction, note, roll, sinkShip } from './state.ts'

/** Fire, what explodes in it, and what a burst inside a ship does (`doc/simulation/damage.md`). */

/** How readily each kind of space burns. One per line, in name order. */
const FLAMMABILITY: Record<CompartmentKind, number> = {
  boilerRoom: 0.5,
  engineRoom: 0.5,
  fuel: 0.6,
  hangar: 2,
  magazine: 0.3,
  quarters: 1,
  steering: 0.4,
  stores: 1,
  void: 0.1,
}
/**
 * What one repair party at full strength knocks a fire down in a second with fire main pressure. A fire grows by 0.002
 * of itself a second in a space that burns as quarters do, so two parties hold one that hasn't yet taken the whole space.
 */
const PARTY_FIRE = 0.0008
/** What a party's hoses put into the space they are playing on, in cubic metres a second: it stays aboard (Franklin took 13 degrees from it). */
const HOSE_M3_PER_S = 0.03
/** What there is to burn in a space lasts this long at full blaze; in a hangar, with aircraft, bombs and petrol in it, longer. */
const BURNS_SECONDS = 2400
const HANGAR_BURNS_SECONDS = 7200
/** An explosion of a size inside a compartment: what it wrecks, kills and sets alight. */
export function burst(context: Context, model: ShipModel, damage: ShipDamage, index: number, chargeKg: number): void {
  const compartment = model.compartments[index] as Compartment
  for (const system of model.systems) {
    if (system.compartment !== index || system.kind === 'magazine' || system.kind === 'turret') continue
    // One shell bursting in a boiler or engine room usually puts it out of action: steam lines, not the machines.
    if (roll(context) < Math.min(0.95, 0.5 + chargeKg / 10)) damage.systems[system.index] = 0
  }
  damage.fire[index] = Math.min(1, (damage.fire[index] as number) + (0.08 + chargeKg / 30) * Math.min(1.5, FLAMMABILITY[compartment.kind]) * (1 - (damage.burnt[index] as number)))
  // Above the waterline splinters riddle the light bulkheads and the deck: how the second decks of the cruisers lost at Savo came to flood from end to end (the figure is judgement).
  if (compartment.level === 'deck') damage.leak[index] = Math.min(1, (damage.leak[index] as number) + 0.1 * Math.sqrt(chargeKg))
  else if (roll(context) < chargeKg / 25) damage.leak[index] = (damage.leak[index] as number) + 0.05 + chargeKg / 200
  damage.crewLost += Math.round(chargeKg * (1 + 3 * roll(context)))
  for (const party of damage.parties) if (party.compartment === index && roll(context) < 0.5) party.strength = Math.max(0, party.strength - 0.5)
}

/** A magazine goes up, which destroys the ship. */
export function magazineExplosion(context: Context, ship: ShipState): void {
  sinkShip(context, ship, 'Blown up by a magazine explosion')
}

/**
 * A shell bursts in a magazine, or flash gets down to it. Now and then it goes up at once; else its powder burns, which
 * puts the turrets it serves out, and it goes up from the heat unless it is flooded: Boise's burned, and was drowned by
 * the sea through the hole that lit it. Returns true if it was the end of her.
 */
export function powderFire(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage, index: number, chargeKg: number): boolean {
  if (damage.deliberate.includes(index) || fraction(model, damage, index) > 0.6) return false
  if (roll(context) < 0.01 + chargeKg / 1000) {
    magazineExplosion(context, ship)
    return true
  }
  damage.fire[index] = Math.max(damage.fire[index] as number, 0.8)
  damage.heat[index] = Math.max(damage.heat[index] as number, 0.5)
  for (const magazine of model.systems) {
    if (magazine.kind !== 'magazine' || magazine.compartment !== index) continue
    const turret = model.systems.find(system => system.kind === 'turret' && system.mount === magazine.mount)
    if (turret) damage.systems[turret.index] = 0
  }
  note(context.state, damage, `Powder burning in the magazine in section ${(model.compartments[index] as Compartment).section + 1}.`)
  return false
}

/** The chance a shell or bomb bursting among loaded tubes sets off what is in them, and in the oxygen torpedoes' case. */
const TUBES_HIT = 0.06
const OXYGEN_TUBES_HIT = 0.12

function tubesLoaded(ship: ShipState, shipClass: ShipClass): boolean {
  return (ship.tubes ?? shipClass.torpedoes.map(group => group.mounts * group.tubes)).some(count => count > 0)
}

/** The torpedoes on deck go up: the deck and what is under it are wrecked and burning, and her side is opened. */
function tubesExplode(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage, index: number): void {
  note(context.state, damage, 'Torpedoes exploded in their tubes.')
  burst(context, model, damage, index, 120)
  const below = (model.compartments[index] as Compartment).neighbours.find(n => (model.compartments[n] as Compartment).level === 'hold')
  if (below !== undefined) {
    burst(context, model, damage, below, 60)
    damage.breach[below] = (damage.breach[below] as number) + 1
  }
  damage.jettisoned = true
  ship.tubes = ship.tubes?.map(() => 0)
}

/** Whether something bursting in a space on deck sets off loaded torpedo tubes there (Furutaka's, at Cape Esperance). */
export function strikesTubes(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, index: number): void {
  if (damage.jettisoned || !tubesLoaded(ship, shipClass)) return
  const mount = model.systems.find(system => system.kind === 'torpedoMount' && system.compartment === index)
  if (!mount) return
  const oxygen = shipClass.torpedoes[mount.mount ?? 0]?.torpedo === 'ijn-61cm-type-93'
  if (roll(context) < (oxygen ? OXYGEN_TUBES_HIT : TUBES_HIT)) tubesExplode(context, ship, model, damage, index)
}

/** Fire grows on what there is to burn, spreads with the heat, and dies when it has burnt it or been put out; heat reaches magazines and the torpedoes on deck. Returns false if it was the end of her. */
export function burn(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, now: Condition, seconds: number): boolean {
  for (const c of model.compartments) {
    const index = c.index
    let fire = damage.fire[index] as number
    if (fire <= 0) continue
    if (fraction(model, damage, index) > 0.6) fire = 0
    const burnt = damage.burnt[index] as number
    fire = Math.min(1, fire + fire * 0.002 * FLAMMABILITY[c.kind] * (1 - burnt) * seconds)
    damage.burnt[index] = Math.min(1, burnt + (fire * seconds) / (c.kind === 'hangar' ? HANGAR_BURNS_SECONDS : BURNS_SECONDS))
    if (burnt >= 1) fire = Math.max(0, fire - 0.002 * seconds)
    if (fire > 0.6) {
      for (const n of c.neighbours) {
        const other = model.compartments[n] as Compartment
        if ((damage.fire[n] as number) === 0 && (damage.burnt[n] as number) < 1 && roll(context) < 0.04 * FLAMMABILITY[other.kind] * (seconds / 60)) damage.fire[n] = 0.1
      }
      for (const system of model.systems) if (system.compartment === index && system.kind !== 'magazine' && (damage.systems[system.index] as number) > 0 && roll(context) < 0.1 * (seconds / 60)) damage.systems[system.index] = 0
    }
    damage.fire[index] = fire
  }
  for (const party of damage.parties) {
    if (party.strength <= 0 || party.task !== 'fire') continue
    damage.fire[party.compartment] = Math.max(0, (damage.fire[party.compartment] as number) - PARTY_FIRE * party.strength * (now.fireMain ? 1 : 0.3) * seconds)
    if (now.fireMain) damage.flood[party.compartment] = Math.min((model.compartments[party.compartment] as Compartment).floodableM3, (damage.flood[party.compartment] as number) + HOSE_M3_PER_S * party.strength * seconds)
  }
  // Heat reaches magazines and the torpedoes on deck.
  for (const c of model.compartments) {
    if (c.kind !== 'magazine' || damage.deliberate.includes(c.index)) continue
    const fire = Math.max(damage.fire[c.index] as number, 0.6 * Math.max(0, ...c.neighbours.map(n => damage.fire[n] as number)))
    damage.heat[c.index] = fire > 0.4 ? (damage.heat[c.index] as number) + (fire * seconds) / 480 : Math.max(0, (damage.heat[c.index] as number) - seconds / 1200)
    if ((damage.heat[c.index] as number) >= 1) {
      magazineExplosion(context, ship)
      return false
    }
  }
  if (!damage.jettisoned) {
    const aboard = tubesLoaded(ship, shipClass)
    for (const mount of model.systems) {
      if (mount.kind !== 'torpedoMount' || !aboard || (damage.fire[mount.compartment] as number) < 0.5) continue
      const oxygen = shipClass.torpedoes[mount.mount ?? 0]?.torpedo === 'ijn-61cm-type-93'
      if (roll(context) < (oxygen ? 0.1 : 0.05) * (seconds / 60)) {
        tubesExplode(context, ship, model, damage, mount.compartment)
        break
      }
    }
  }

  return true
}
