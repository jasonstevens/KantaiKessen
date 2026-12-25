import type { ShipClass } from '../../data/schema.ts'
import type { ShipDamage, ShipState } from '../../state.ts'
import { type DamageControl, portablePumpsOf, sizeOf } from '../crews.ts'
import { type Compartment, type CompartmentKind, KEEPS_OUT_MM, type ShipModel, type ShipSystem } from '../shipModel.ts'
import { petrolExplosion, tanksOf } from './petrol.ts'
import { type Condition, type Context, fraction, note, pourInto, roll, SALVAGE_SHARE, sinkShip, working } from './state.ts'

/** Fire, what explodes in it, and what a burst inside a ship does (`doc/simulation/damage.md`). */

/** How readily each kind of space burns. One per line, in name order. */
const FLAMMABILITY: Record<CompartmentKind, number> = {
  boilerRoom: 0.5,
  engineRoom: 0.5,
  fuel: 0.6,
  hangar: 0.8,
  magazine: 0.3,
  quarters: 1,
  steering: 0.4,
  stores: 1,
  void: 0.1,
}
/** A hangar burns this much more readily when it is full of armed and fuelled aircraft. */
const HANGAR_LOADED = 1.7
/**
 * Nothing divides a hangar: a full one burning takes the next stretch of it in about this many minutes, already well alight, which has it
 * burning from end to end in some fifteen, as Princeton's was. An empty one's fire spreads as any other does.
 */
const HANGAR_CATCHES_A_MINUTE = 1
const HANGAR_CATCHES_AT = 0.5
/**
 * With hoses on the deck over it to cool it, a fire takes the space beneath this much less readily (judgement). Where the main is dry it goes down as it
 * goes anywhere: Bunker Hill, Intrepid and Franklin of October 1944 kept theirs, burned out above and steamed home; Akagi and Kaga did not.
 */
const GOES_DOWN = 0.2
const flammability = (kind: CompartmentKind, damage: ShipDamage): number => FLAMMABILITY[kind] + (kind === 'hangar' ? HANGAR_LOADED * (damage.hangarLoad ?? 0) : 0)
/**
 * What one repair party at full strength knocks a fire down in a second with fire main pressure. A fire grows by 0.002
 * of itself a second in a space that burns as quarters do, so two parties hold one that hasn't yet taken the whole space.
 */
const PARTY_FIRE = 0.0008
/** What a party's hoses put into the space they are playing on, in cubic metres a second: it stays aboard (Franklin took 13 degrees from it). */
const HOSE_M3_PER_S = 0.03
/** What a hangar compartment's sprinklers pour into it: about 2,000 tons in half an hour from three of Enterprise's, 1945. */
const SPRINKLER_M3_PER_S = 0.3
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
  damage.fire[index] = Math.min(1, (damage.fire[index] as number) + (0.08 + chargeKg / 30) * Math.min(1.5, flammability(compartment.kind, damage)) * (1 - (damage.burnt[index] as number)))
  // Above the waterline splinters riddle the light bulkheads and the deck: how the second decks of the cruisers lost at Savo came to flood from end to end (the figure is judgement).
  // Not a hangar's: it lies over the hull, and the explosions in Princeton's and Franklin's for hours let no sea in.
  if (compartment.level === 'deck' && compartment.kind !== 'hangar') damage.leak[index] = Math.min(1, (damage.leak[index] as number) + 0.1 * Math.sqrt(chargeKg))
  else if (compartment.level === 'hold' && roll(context) < chargeKg / 25) damage.leak[index] = (damage.leak[index] as number) + 0.05 + chargeKg / 200
  // With all but a salvage party off her there are fewer to kill.
  damage.crewLost += Math.round(chargeKg * (1 + 3 * roll(context)) * (damage.salvageParty === undefined ? 1 : SALVAGE_SHARE))
  for (const party of damage.parties) if (party.compartment === index && roll(context) < 0.5) party.strength = Math.max(0, party.strength - 0.5)
}

/** The chance a shock puts a system out of action, in the section it came from and those next to it. */
const SHOCK = [0.5, 0.3, 0.12] as const

/** An explosion's shock breaks machinery loose and cuts power well beyond its hole. */
export function shock(context: Context, model: ShipModel, damage: ShipDamage, section: number, strength: number): void {
  for (const system of model.systems) {
    const away = Math.abs((model.compartments[system.compartment] as Compartment).section - section)
    if (away < SHOCK.length && roll(context) < (SHOCK[away] as number) * strength) damage.systems[system.index] = 0
  }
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

/** What there is to fight a fire with in a third of the ship, against a fire main with pressure; and whether it is the ship's own water from the sea. */
const DIESEL_PUMP_WATER = 0.7
const PORTABLE_WATER = 0.5
export const BUCKETS = 0.15
/** Portable pumps are enough to fight a fire with above this many cubic metres a minute. */
const PORTABLE_ENOUGH = 3

const thirdOf = (model: ShipModel, section: number): number => Math.min(2, Math.floor((section * 3) / model.sections))

export function waterIn(model: ShipModel, shipClass: ShipClass, damage: ShipDamage, control: DamageControl, now: Condition, third: number): { rate: number; hoses: boolean } {
  const risers = model.systems.filter(system => system.kind === 'fireMain')
  const whole = (riser: ShipSystem | undefined): boolean => riser !== undefined && working(model, damage, riser.index)
  if (now.pumps > 0 && (control.loopedFireMain ? risers.some(whole) : whole(risers[third]))) return { rate: 1, hoses: true }
  const dry = (at: number): boolean => fraction(model, damage, at) < 0.3 && (damage.fire[at] as number) < 0.5
  if (control.dieselFirePumps[sizeOf(shipClass.type)] > 0 && model.systems.some(system => system.kind === 'dieselGenerator' && dry(system.compartment))) return { rate: DIESEL_PUMP_WATER, hoses: true }
  if (damage.alongside || portablePumpsOf(control, shipClass.type, now.power > 0) > PORTABLE_ENOUGH) return { rate: PORTABLE_WATER, hoses: false }
  return { rate: BUCKETS, hoses: false }
}

/** A ship stripped of paint, linoleum and furniture burns this much less in her living spaces (the practice is sourced, the figure judgement). */
const STRIPPED = 0.75
/** The chance in a minute that a full fire overhead drives the watch out of a machinery space: Princeton's went "almost immediately", Franklin's after two hours and more. */
const SMOKED_OUT = 0.02
/** Hours beside a full fire before a magazine goes: Princeton's bombs after 5 h 45 min, Monssen the next forenoon; Duncan burned all night and never did. */
const MAGAZINE_HEAT_SECONDS = 14400

/** Fire grows on what there is to burn, spreads with the heat, and dies when it has burnt it or been put out; heat reaches magazines and the torpedoes on deck. Returns false if it was the end of her. */
export function burn(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, now: Condition, control: DamageControl, seconds: number): boolean {
  const burns = (kind: CompartmentKind): number => flammability(kind, damage) * (control.stripped && (kind === 'quarters' || kind === 'stores') ? STRIPPED : 1)
  const armoured = shipClass.armour.deck >= KEEPS_OUT_MM
  const cooled = [0, 1, 2].map(third => waterIn(model, shipClass, damage, control, now, third).hoses)
  for (const c of model.compartments) {
    const index = c.index
    let fire = damage.fire[index] as number
    if (fire <= 0) continue
    if (fraction(model, damage, index) > 0.6) fire = 0
    const burnt = damage.burnt[index] as number
    fire = Math.min(1, fire + fire * 0.002 * burns(c.kind) * (1 - burnt) * seconds)
    damage.burnt[index] = Math.min(1, burnt + (fire * seconds) / (c.kind === 'hangar' ? HANGAR_BURNS_SECONDS : BURNS_SECONDS))
    if (burnt >= 1) fire = Math.max(0, fire - 0.002 * seconds)
    if (fire > 0.6) {
      for (const n of c.neighbours) {
        const other = model.compartments[n] as Compartment
        if ((damage.fire[n] as number) > 0 || (damage.burnt[n] as number) >= 1) continue
        const along = c.kind === 'hangar' && other.kind === 'hangar' ? (damage.hangarLoad ?? 0) : 0
        const down = c.level === 'deck' && other.level === 'hold' && cooled[thirdOf(model, c.section)] ? GOES_DOWN : 1
        if (roll(context) < Math.max(0.04 * burns(other.kind) * down, HANGAR_CATCHES_A_MINUTE * along) * (seconds / 60)) damage.fire[n] = Math.max(0.1, HANGAR_CATCHES_AT * along)
      }
      for (const system of model.systems) if (system.compartment === index && system.kind !== 'magazine' && (damage.systems[system.index] as number) > 0 && roll(context) < 0.1 * (seconds / 60)) damage.systems[system.index] = 0
    }
    damage.fire[index] = fire
  }
  const water = [0, 1, 2].map(third => waterIn(model, shipClass, damage, control, now, third))
  for (const party of damage.parties) {
    if (party.strength <= 0 || party.task !== 'fire') continue
    const c = model.compartments[party.compartment] as Compartment
    const { rate, hoses } = water[thirdOf(model, c.section)] as { rate: number; hoses: boolean }
    // Water alone does little for burning oil and petrol: fog and foam do. An empty hangar has none in it.
    const oil = c.kind === 'hangar' ? (damage.hangarLoad ?? 0) : c.kind === 'fuel' || model.systems.some(system => system.kind === 'aviationFuel' && system.compartment === c.index) ? 1 : 0
    const skill = (0.6 + 0.4 * control.fireSchooled) * (control.fogAndFoam ? 1 : 1 - 0.5 * oil)
    damage.fire[c.index] = Math.max(0, (damage.fire[c.index] as number) - PARTY_FIRE * party.strength * rate * skill * seconds)
    if (hoses) pourInto(model, damage, c.index, HOSE_M3_PER_S * party.strength * seconds)
  }
  // Her hangar's sprinklers are as good as two parties wherever it burns, for as long as there is pressure on that third of the main.
  if (damage.sprinklers) {
    for (const c of model.compartments) {
      if (c.kind !== 'hangar' || (damage.fire[c.index] as number) <= 0 || (water[thirdOf(model, c.section)] as { rate: number }).rate < 1) continue
      damage.fire[c.index] = Math.max(0, (damage.fire[c.index] as number) - 2 * PARTY_FIRE * seconds)
      pourInto(model, damage, c.index, SPRINKLER_M3_PER_S * seconds)
    }
  }
  // Heat and smoke drive the watch from the machinery under a fire.
  for (const c of model.compartments) {
    if (c.kind !== 'boilerRoom' && c.kind !== 'engineRoom') continue
    const above = Math.max(0, ...c.neighbours.map(n => ((model.compartments[n] as Compartment).level === 'deck' ? (damage.fire[n] as number) : 0)))
    const left = damage.smokedOut.includes(c.index)
    if (left && above < 0.3) damage.smokedOut = damage.smokedOut.filter(index => index !== c.index)
    else if (!left && above > 0.6 && roll(context) < SMOKED_OUT * above * (seconds / 60)) damage.smokedOut.push(c.index)
  }
  // Heat reaches magazines, petrol tanks and the torpedoes on deck.
  const tanks = damage.fuel && !damage.fuel.spent ? tanksOf(model) : []
  for (const c of model.compartments) {
    // One the sea has got into can't go up.
    if ((c.kind !== 'magazine' && !tanks.includes(c)) || damage.deliberate.includes(c.index) || fraction(model, damage, c.index) > 0.6) continue
    // Deck armour keeps the heat of a fire over it out.
    const fire = Math.max(damage.fire[c.index] as number, ...c.neighbours.map(n => (armoured && (model.compartments[n] as Compartment).level === 'deck' ? 0 : (damage.fire[n] as number))))
    damage.heat[c.index] = fire > 0.05 ? (damage.heat[c.index] as number) + (fire * seconds) / MAGAZINE_HEAT_SECONDS : Math.max(0, (damage.heat[c.index] as number) - seconds / MAGAZINE_HEAT_SECONDS)
    if ((damage.heat[c.index] as number) >= 1 && c.kind !== 'magazine') {
      damage.heat[c.index] = 0
      petrolExplosion(context, ship, shipClass, model, damage, c)
    } else if ((damage.heat[c.index] as number) >= 1) {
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
