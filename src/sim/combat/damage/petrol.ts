import { practiceFor } from '../../air/practice.ts'
import { readinessOf } from '../../air/readiness.ts'
import type { ShipClass } from '../../data/schema.ts'
import type { ShipDamage, ShipState } from '../../state.ts'
import type { DamageControl } from '../crews.ts'
import { type Compartment, KEEPS_OUT_MM, type ShipModel, deckOf } from '../shipModel.ts'
import { burst, shock } from './fire.ts'
import { type Context, note, report, roll } from './state.ts'

/** Petrol for aircraft, and the weapons among them (`doc/simulation/damage.md`): what lost Lexington and Taiho hours after hits they had mastered, and gutted Princeton and Franklin. */

/** The chance tanks are opened by a torpedo or mine in their section or the next, and by a bomb or near miss at them (Shokaku's, Houston's and Kinugasa's were). */
export const OPENED_BY_TORPEDO = 0.9
export const OPENED_BY_BOMB = 0.5
/** Purged and filled with inert gas, petrol gets out one time in this many (judgement). */
const PURGED_LEAKS = 0.2
/** Petrol in the lines burns at once, this fiercely. */
const IN_USE_FIRE = 0.8
/** Vapour fills the ship in this long, and from this much finds a flame at this chance a minute when full: about four hours on in Shokaku, 1944. */
const VAPOUR_SECONDS = 3600
const VAPOUR_LEAST = 0.3
const VAPOUR_FLAME = 0.004
/** In use, with petrol burning at the tanks, the chance in a minute that vapour goes up too: "within minutes" in Soryu. */
const IN_USE_FLAME = 0.1
/** It goes up through the hangar for two sections either way, and through all of it where vapour fills the ship; what petrol it throws there burns as aircraft do. */
const VAPOUR_REACH = 2
/** Its explosion, in the kilograms `burst` counts in, and the hole it blows in her bottom one time in two (judgement). */
const VAPOUR_BURST_KG = 60
const VAPOUR_HOLE_M2 = 2
/** A cruiser's opened tanks burn this fiercely at once, whatever the state of them, and fill nothing with vapour: Houston's and Kinugasa's did, and every vapour explosion read of was in a carrier (the figure is judgement). */
const FLOATPLANES_FIRE = 0.4
/** Her few tons, against a carrier's hundreds, go up from the heat of a fire with this much and open nothing (judgement). */
const FLOATPLANES_BURST_KG = 15
/** The chance in a minute that a weapon in a burning hangar goes off, and its burst: Princeton's first 9 minutes after the hangar was alight, Franklin's for five hours. */
const WEAPON_GOES = 0.02
const WEAPON_BURST_KG = 30
/** Where her petrol tanks are: a fleet carrier's before and abaft her machinery, any other's in one place. */
export const tanksOf = (model: ShipModel): Compartment[] => model.systems.filter(system => system.kind === 'aviationFuel').map(system => model.compartments[system.compartment] as Compartment)

/** Fixes how a ship's petrol stood when she was first hit. `warned`: the attack was seen coming. */
export function fixPetrol({ state, world }: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, warned: boolean): void {
  if (damage.fuel || tanksOf(model).length === 0) return
  const inUse = shipClass.aircraft.flightDeck !== undefined && readinessOf(state, world, ship.id, warned).fuelling
  damage.fuel = { state: inUse ? 'inUse' : warned && practiceFor(state, world, { shipId: ship.id }).fuelPurged ? 'purged' : 'secured', vapour: 0 }
}

/** Something has struck at a section: it may open her petrol tanks. */
export function openTanks(context: Context, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, control: DamageControl, section: number, reach: number, chance: number): void {
  const tanks = tanksOf(model).find(each => Math.abs(each.section - section) <= reach)
  if (!tanks || !damage.fuel || damage.fuel.leakingSince !== undefined || damage.fuel.spent) return
  if (roll(context) >= chance * (control.tanksProtected ? 0.5 : 1)) return
  if (!shipClass.aircraft.flightDeck) {
    const { index } = deckOf(model, tanks.section)
    damage.fire[index] = Math.max(damage.fire[index] as number, FLOATPLANES_FIRE)
    damage.fuel.spent = true
    note(context.state, damage, 'Petrol on fire.')
    return
  }
  if (damage.fuel.state === 'inUse') {
    for (const c of model.compartments) {
      if (c.level === 'deck' && (c.section === tanks.section || (c.kind === 'hangar' && Math.abs(c.section - tanks.section) <= 1))) damage.fire[c.index] = Math.max(damage.fire[c.index] as number, IN_USE_FIRE)
    }
    damage.fuel.leakingSince = context.state.time
    damage.fuel.tanks = tanks.index
    note(context.state, damage, 'Petrol on fire.')
    return
  }
  if (damage.fuel.state === 'purged' && roll(context) >= PURGED_LEAKS) return
  damage.fuel.leakingSince = context.state.time
  damage.fuel.tanks = tanks.index
  note(context.state, damage, 'Petrol tanks opened; vapour in the ship.')
}

/** Petrol vapour, or her tanks from the heat of a fire, explode. */
export function petrolExplosion(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, tanks: Compartment): void {
  if (!damage.fuel) return
  const { vapour } = damage.fuel
  delete damage.fuel.leakingSince
  damage.fuel.vapour = 0
  damage.fuel.spent = true
  note(context.state, damage, 'Petrol vapour exploded.')
  report(context.state, ship, 'Petrol vapour exploded')
  if (!shipClass.aircraft.flightDeck) {
    for (const c of [tanks, deckOf(model, tanks.section)]) burst(context, model, damage, c.index, FLOATPLANES_BURST_KG)
    return
  }
  damage.hangarLoad = Math.max(damage.hangarLoad ?? 0, vapour)
  const reach = Math.max(VAPOUR_REACH, vapour * model.sections)
  const reached = model.compartments.filter(c => c === tanks || c === deckOf(model, tanks.section) || (c.kind === 'hangar' && Math.abs(c.section - tanks.section) <= reach))
  for (const c of reached) {
    burst(context, model, damage, c.index, VAPOUR_BURST_KG)
    damage.fire[c.index] = 1
  }
  if (roll(context) < 0.5) damage.breach[tanks.index] = (damage.breach[tanks.index] as number) + VAPOUR_HOLE_M2
  shock(context, model, damage, tanks.section, 1)
}

/** Carries petrol vapour and the weapons in a burning hangar forward. */
export function petrolAndOrdnance(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, seconds: number): void {
  const { fuel } = damage
  if (fuel?.leakingSince !== undefined) {
    fuel.vapour = Math.min(1, fuel.vapour + seconds / VAPOUR_SECONDS)
    const tanks = tanksOf(model).find(each => each.index === fuel.tanks) ?? (tanksOf(model)[0] as Compartment)
    // Fed from open lines, a fire at the tanks is the flame it needs.
    const alight = fuel.state === 'inUse' ? Math.max(damage.fire[tanks.index] as number, ...tanks.neighbours.map(n => damage.fire[n] as number)) : 0
    const chance = Math.max(fuel.vapour >= VAPOUR_LEAST ? VAPOUR_FLAME * fuel.vapour : 0, IN_USE_FLAME * alight)
    if (roll(context) < chance * (seconds / 60)) petrolExplosion(context, ship, shipClass, model, damage, tanks)
  }
  if (!damage.ordnance) return
  const alight = model.compartments.filter(c => c.kind === 'hangar' && (damage.fire[c.index] as number) > 0.5)
  if (alight.length === 0) return
  let going = 0
  for (let item = 0; item < damage.ordnance; item++) if (roll(context) < WEAPON_GOES * (seconds / 60)) going++
  if (going === 0) return
  damage.ordnance -= going
  damage.ordnanceAt = context.state.time
  note(context.state, damage, 'Bombs and torpedoes going off in the hangar.')
  for (; going > 0; going--) {
    const c = alight[Math.min(alight.length - 1, Math.floor(roll(context) * alight.length))] as Compartment
    burst(context, model, damage, c.index, WEAPON_BURST_KG)
    if (shipClass.armour.deck < KEEPS_OUT_MM && roll(context) < 1 / 3) {
      const below = c.neighbours.find(n => (model.compartments[n] as Compartment).level === 'hold')
      if (below !== undefined) burst(context, model, damage, below, WEAPON_BURST_KG)
    }
    if (roll(context) < 1 / 3) {
      const away = (compartment: number): number => Math.abs((model.compartments[compartment] as Compartment).section - c.section)
      const riser = model.systems.filter(system => system.kind === 'fireMain').sort((a, b) => away(a.compartment) - away(b.compartment))[0]
      if (riser) damage.systems[riser.index] = 0
    }
  }
}
