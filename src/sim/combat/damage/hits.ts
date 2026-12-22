import type { Readiness } from '../../air/readiness.ts'
import { timeFromGmt } from '../../core/clock.ts'
import type { ShipDamage, ShipState } from '../../state.ts'
import { type Compartment, type ShipModel, deckOf, inboard, outboard } from '../shipModel.ts'
import { burst, magazineExplosion, powderFire, strikesTubes } from './fire.ts'
import { cutGirder, wreckEnd } from './girder.ts'
import { type Context, ensureDamage, modelOf, note, refresh, roll, sinkShip } from './state.ts'
import { tear } from './water.ts'

/** What strikes a ship, where it gets to, and what it does there (`doc/simulation/damage.md`). */

/** The share of hits in a turret's part of the ship that strike the turret, its barbette or its guns. */
const TURRET_SHARE = 0.3
/**
 * The share of hits on a ship's side that are at or below her waterline: about four of the 79 on San Francisco, South
 * Dakota and Boise.
 */
const WATERLINE_SHARE = 0.05
/**
 * The hole a shell makes, in calibres squared: an armour-piercing one little more than its own size (judgement), any
 * other what one did to Boise's light plating, four feet by five; and the most one can make, in square metres.
 */
const PIERCED = 2
const BLOWN_IN = 40
const BLOWN_IN_LOW = 6
const SHELL_HOLE_MOST_M2 = 3
/**
 * Midway taught Japan's carriers to drain and purge their petrol lines before an attack, as Shokaku did at Santa Cruz,
 * where bombs through her flight deck started no great petrol fire: a hit feeds the hangar's fires this much less.
 */
const LINES_DRAINED_FROM = timeFromGmt(1942, 7, 1)
const LINES_DRAINED = 0.4
/** The chance a bomb bursting in a magazine sets it off, before the size of its burst is added. */
const MAGAZINE_RISK = 0.03

/** The explosive in a shell, where the data has none: about a fortieth of an armour-piercing shell and a twelfth of a high-explosive one. */
function burstKg(shell: { kind: string; weightKg: number; burstingChargeKg?: number | undefined }): number {
  return shell.burstingChargeKg ?? shell.weightKg * (shell.kind === 'highExplosive' ? 0.08 : 0.025)
}

export interface ShellHit {
  gun: string
  /** Where along her length it struck, 0 at the bow and 1 at the stern. */
  along: number
  /** The side it came from. */
  from: 'port' | 'starboard'
  angleOfFallDegrees: number
  sidePenetrationMm: number
  deckPenetrationMm: number
  /** How far off the beam the line of fire is, in degrees: 0 square on, 90 end on. */
  obliquityDegrees: number
}

/** What a hit did, for the log and the tests. */
export type HitResult = 'belt' | 'bounced' | 'deck' | 'passedThrough' | 'turret' | 'underwater' | 'upperWorks'

/** A shell strikes a ship: where, whether it gets through her armour there, and what it does inside. */
export function applyShellHit(context: Context, ship: ShipState, hit: ShellHit): HitResult | undefined {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  const gun = world.data.guns[hit.gun]
  const shell = gun?.shells[0]
  if (!found || !gun || !shell || ship.sunk) return undefined
  const { shipClass, model } = found
  const damage = ensureDamage(ship, model)
  damage.shellHits++
  const section = Math.min(model.sections - 1, Math.floor(hit.along * model.sections))
  const inCitadel = section >= model.citadel[0] && section <= model.citadel[1]
  const charge = burstKg(shell)
  const deckIndex = deckOf(model, section).index
  const centreIndex = inboard(model, section, hit.from).index
  const wingIndex = outboard(model, section, hit.from).index

  const pierces = shell.kind === 'armourPiercing'
  // The deck shows more of itself to a plunging shell, the side to a flat one.
  const fall = (hit.angleOfFallDegrees * Math.PI) / 180
  const deckShown = shipClass.dimensions.beamM * Math.sin(fall)
  const sideShown = (model.freeboardM + 2) * Math.cos(fall)
  const where = roll(context) * (deckShown + sideShown)
  const turret = model.systems.find(system => system.kind === 'turret' && (model.compartments[system.compartment] as Compartment).section === section && (damage.systems[system.index] as number) > 0)
  let result: HitResult
  if (turret && roll(context) < TURRET_SHARE) {
    result = 'turret'
    if (hit.sidePenetrationMm >= shipClass.armour.turretFace) {
      damage.systems[turret.index] = 0
      damage.crewLost += Math.round(4 + 10 * roll(context))
      const magazine = model.systems.find(system => system.kind === 'magazine' && system.mount === turret.mount)
      // Flash down the hoists reaches the magazine now and then, unless it has been flooded.
      if (magazine && !damage.deliberate.includes(magazine.compartment) && roll(context) < 0.04) {
        if (powderFire(context, ship, model, damage, magazine.compartment, charge)) return result
      }
      note(state, damage, `${turret.name} knocked out.`)
    } else if (roll(context) < 0.35) {
      damage.systems[turret.index] = 0.4
      note(state, damage, `${turret.name} jammed by a hit.`)
    }
  } else if (where < deckShown) {
    if (!inCitadel || hit.deckPenetrationMm >= shipClass.armour.deck) {
      result = 'deck'
      const index = inCitadel || roll(context) < 0.4 ? centreIndex : deckIndex
      burst(context, model, damage, index, charge)
      if (index === centreIndex && (model.compartments[index] as Compartment).kind === 'magazine' && powderFire(context, ship, model, damage, index, charge)) return result
    } else {
      result = 'upperWorks'
      burst(context, model, damage, deckIndex, charge)
    }
  } else if (roll(context) < WATERLINE_SHARE) {
    // A shell at the waterline or falling just short opens her plating to the sea.
    result = 'underwater'
    damage.breach[wingIndex] = (damage.breach[wingIndex] as number) + (gun.calibreMm / 1000) ** 2 * (pierces ? PIERCED : BLOWN_IN_LOW)
  } else if (roll(context) < 0.4) {
    const belt = inCitadel ? shipClass.armour.belt : 0
    const effective = hit.sidePenetrationMm * Math.cos((Math.min(80, hit.obliquityDegrees) * Math.PI) / 180)
    if (effective >= belt) {
      result = 'belt'
      // Through the belt and whatever lies outboard of the machinery and magazines.
      const index = !model.wide || effective >= belt * 1.25 + 25 ? centreIndex : wingIndex
      burst(context, model, damage, index, charge)
      // The hole is in her side above the water, and passes none until the sea reaches it.
      damage.riddled[deckIndex] = (damage.riddled[deckIndex] as number) + Math.min(SHELL_HOLE_MOST_M2, (gun.calibreMm / 1000) ** 2 * (pierces ? PIERCED : BLOWN_IN))
      if (index === centreIndex && (model.compartments[index] as Compartment).kind === 'magazine' && powderFire(context, ship, model, damage, index, charge)) return result
    } else {
      result = 'bounced'
    }
  } else if (shell.kind === 'armourPiercing' && gun.calibreMm >= 200 && shipClass.armour.belt === 0 && roll(context) < 0.6) {
    // Heavy armour-piercing shell goes through an unarmoured ship without meeting anything to burst on.
    result = 'passedThrough'
    damage.crewLost += Math.round(3 * roll(context))
  } else {
    result = 'upperWorks'
    burst(context, model, damage, deckIndex, charge)
    strikesTubes(context, ship, shipClass, model, damage, deckIndex)
  }
  refresh(context, ship, model, damage)
  return result
}

export interface BombHit {
  bombKg: number
  /** Where along her length it struck, 0 at the bow and 1 at the stern. */
  along: number
  /** Dropped from a height in level flight, which strikes harder than one from a dive. */
  level: boolean
  /** What was burning to be had where it struck: armed and fuelled aircraft, 0 for none and 1 for a deck or hangar full. */
  aircraft: number
  /** What a carrier had aboard, and whether the raid was seen coming: not used here yet. */
  readiness?: Readiness
  warned?: boolean
}

/** How much deck armour a bomb goes through, in millimetres: by its weight, and more from a height. */
export function bombPenetrationMm(bombKg: number, level: boolean): number {
  return 4.5 * Math.sqrt(bombKg) * (level ? 1.25 : 1)
}

/** A bomb strikes a ship's deck: whether it gets through, and what it does where it bursts. */
export function applyBombHit(context: Context, ship: ShipState, hit: BombHit): 'deck' | 'hold' | undefined {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk) return undefined
  const { shipClass, model } = found
  const damage = ensureDamage(ship, model)
  damage.bombHits++
  const section = Math.min(model.sections - 1, Math.floor(hit.along * model.sections))
  const inCitadel = section >= model.citadel[0] && section <= model.citadel[1]
  const deckIndex = deckOf(model, section).index
  const centreIndex = inboard(model, section, roll(context) < 0.5 ? 'port' : 'starboard').index
  // About a third of a bomb's weight is its filling, which bursts in the open or in large spaces: it does there what
  // a shell's much smaller burster does shut inside a compartment, so it is counted at a seventh.
  const charge = Math.min(25, hit.bombKg * 0.3 * 0.15)
  const penetration = bombPenetrationMm(hit.bombKg, hit.level)
  let result: 'deck' | 'hold' = 'deck'
  if (shipClass.aircraft.flightDeck) {
    if (penetration >= (shipClass.armour.flightDeck ?? 0)) {
      // Each hole takes hours to plate over; aircraft can't be worked across it.
      damage.deckOutUntil = Math.max(damage.deckOutUntil ?? state.time, state.time) + (ship.side === 'allies' ? 1.5 : 4) * 3600
      note(state, damage, 'Bomb through the flight deck.')
    } else {
      note(state, damage, 'Bomb burst on the armoured flight deck.')
      damage.fire[deckIndex] = Math.min(1, (damage.fire[deckIndex] as number) + 0.05)
      refresh(context, ship, model, damage)
      return result
    }
  }
  if (inCitadel && penetration >= shipClass.armour.deck + (shipClass.aircraft.flightDeck ? 25 : 0) && roll(context) < 0.6) {
    result = 'hold'
    // What gets through an armoured deck is the bomb's case more than its filling: less than half the burst of one on deck.
    burst(context, model, damage, centreIndex, charge * 0.4)
    if ((model.compartments[centreIndex] as Compartment).kind === 'magazine' && !damage.deliberate.includes(centreIndex) && roll(context) < MAGAZINE_RISK + charge / 400) {
      magazineExplosion(context, ship)
      return result
    }
  } else {
    burst(context, model, damage, deckIndex, charge)
  }
  // Armed and fuelled aircraft where it burst feed the fire, and the hangar's length with it.
  if (hit.aircraft > 0) {
    for (const compartment of model.compartments) {
      if (compartment.kind !== 'hangar') continue
      const near = Math.abs(compartment.section - section) <= 1 ? 1 : 0.5
      damage.fire[compartment.index] = Math.min(1, (damage.fire[compartment.index] as number) + 0.6 * hit.aircraft * near * (ship.side === 'japan' && state.time >= LINES_DRAINED_FROM ? LINES_DRAINED : 1))
    }
    note(state, damage, 'Aircraft on fire; bombs and fuel going up among them.')
  }
  refresh(context, ship, model, damage)
  return result
}

/** A bomb bursts in the water close alongside, which opens her plating a little. */
export function applyNearMiss(context: Context, ship: ShipState, bombKg: number, along: number, from: 'port' | 'starboard'): void {
  const found = modelOf(context.world.data, ship.id)
  if (!found || ship.sunk) return
  const { model } = found
  const damage = ensureDamage(ship, model)
  const section = Math.min(model.sections - 1, Math.floor(along * model.sections))
  const wing = outboard(model, section, from)
  damage.breach[wing.index] = (damage.breach[wing.index] as number) + 0.02 + bombKg / 5000
  refresh(context, ship, model, damage)
}

/**
 * What heavy weather does to a ship over a spell of it (`doc/simulation/weather.md`, "Typhoons"): the sea stoves in
 * her forward plating and floods the bow, carries away what stands on deck (radar, directors, torpedo mounts),
 * strains her hull (days of yard work on her repair bill) and on a carrier can fold the forward flight deck; and a
 * small ship light for want of fuel can roll over. `severity` is 0 in a whole gale and grows with the wind: 1 at 100
 * knots, 2.8 at 140. Returns what happened worth telling, if anything.
 */
export function applyStormDamage(context: Context, ship: ShipState, severity: number, seconds: number, typhoon: boolean): string | undefined {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk || severity <= 0) return undefined
  const { shipClass, model } = found
  // A submarine dives and rides it out below.
  if (shipClass.type === 'submarine') return undefined
  const spell = seconds / 600
  // Small ships take it worst; a destroyer of 1,600 tons about one and a half times a 3,000-ton ship, a battleship a fifth.
  const small = Math.min(3, Math.max(0.15, (3000 / shipClass.displacement.standardTons) ** 0.7))
  // A ship low on fuel rides high and rolls: her tanks are her ballast below a third full unless she floods them.
  const fuelShare = shipClass.fuel.tons > 0 ? ship.fuelTons / shipClass.fuel.tons : 1
  const light = 1 + (3 * Math.max(0, 0.3 - fuelShare)) / 0.3
  // Rolling over takes a typhoon's worst at sea, steep in the wind; a winter gale's long seas only strain her (war
  // runs with gales able to roll ships over lost the Allies over a hundred escorts and submarines to them).
  const capsize = typhoon ? 0.0002 * severity ** 2.5 * small ** 3 * light * light * spell : 0
  if (roll(context) < capsize) {
    sinkShip(context, ship, 'Capsized in a typhoon')
    return 'capsized'
  }
  const damage = ensureDamage(ship, model)
  let told: string | undefined
  // A typhoon's seas breaking over the bow open her forward plating. Not a gale's: nothing at sea mends it, so a
  // gale's share would build up voyage after voyage.
  const bow = model.compartments.find(c => c.section === 0 && c.level === 'hold' && c.side === 'centre') ?? model.compartments.find(c => c.section === 0 && c.level === 'hold')
  if (bow && typhoon) damage.breach[bow.index] = (damage.breach[bow.index] as number) + 0.0015 * severity * small * spell
  // What stands on deck is carried away.
  for (const system of model.systems) {
    if (system.kind !== 'radar' && system.kind !== 'director' && system.kind !== 'torpedoMount') continue
    if ((damage.systems[system.index] as number) > 0 && roll(context) < 0.012 * severity * small * spell) {
      damage.systems[system.index] = 0
      note(state, damage, `${system.name} carried away by the sea.`)
      told ??= `${system.name} carried away`
    }
  }
  // The hull strained: plates sprung, frames buckled. A long ship can lose her bow.
  damage.stormDays = (damage.stormDays ?? 0) + 0.12 * severity * small * spell
  if (roll(context) < 0.003 * severity * spell) {
    damage.stormDays += 20
    note(state, damage, 'Her bow has buckled under the seas.')
    told = 'her bow buckled'
  }
  if (shipClass.aircraft.flightDeck && roll(context) < 0.015 * severity * spell) {
    damage.deckOutUntil = Math.max(damage.deckOutUntil ?? state.time, state.time) + 2 * 86400
    damage.stormDays += 10
    note(state, damage, 'The forward flight deck has folded under the seas.')
    told = 'the forward flight deck folded'
  }
  refresh(context, ship, model, damage)
  return ship.sunk ? 'capsized' : told
}

export interface TorpedoHit {
  along: number
  from: 'port' | 'starboard'
  /** The warhead, in kilograms of TNT. */
  warheadKg: number
  /** A mine goes off under her bottom, where no side protection is. */
  mine?: true
}

/** The Type 93's warhead: the size of a hole goes with the two-thirds power of the charge. */
const FULL_WARHEAD_KG = 490
const HOLE_M2 = 8
const INNER_HOLE_M2 = 4
/** Side protection holds this many kilograms a metre of its depth: North Carolina's 5.6 m let some water by a 405 kg warhead. */
const HELD_KG_PER_M = 70
/** A bulkhead this near, in metres to the cube root of the charge, is sprung; within half of it, split. Houston's, 16 and 24 ft from 237 kg, both gave. */
const BULKHEAD_REACH = 1.35
const SPLIT_M2 = 0.5
const SPRUNG_M2 = 0.2
/** The chance its shock puts a system out of action, in the section it struck and those next to it. */
const SHOCK = [0.5, 0.3, 0.12] as const
/** One hit in two opens the deck above it as well (judgement; Denver flooded at once on two decks). */
const OPENS_UPWARDS = 0.5
/** The chance oil from her opened bunkers takes fire: "unusual" in destroyers. */
const OIL_FIRE_DESTROYER = 0.1
const OIL_FIRE = 0.25
/** The chance a hit that opens a main magazine sets it off: Juneau's, and none of seven others. */
const MAGAZINE_GOES = 0.08
/** Bombs stowed with nothing between them and her side go up half the time (Liscome Bay; the figure is judgement). */
const BARE_STOWAGE_GOES = 0.5
/** A cruiser's bombs for her floatplanes, in her foremost magazines, take her bow off (New Orleans, against four that kept theirs). */
const FLOATPLANE_BOMBS_GO = 0.2
/** A carrier of less than this is destroyed by her bomb stowage going up; a larger one loses that end. */
const SMALL_CARRIER_TONS = 15000

/** Opens the bulkheads at either end of a space something has exploded against, the nearer the wider. */
function springBulkheads(model: ShipModel, damage: ShipDamage, section: number, along: number, tntKg: number, holdOf: (section: number) => Compartment): void {
  const reach = BULKHEAD_REACH * Math.cbrt(tntKg)
  const inside = (along * model.sections - section) * model.sectionLengthM
  for (const [beside, metres] of [[section - 1, inside], [section + 1, model.sectionLengthM - inside]] as const) {
    if (beside < 0 || beside >= model.sections || metres >= reach) continue
    tear(damage, holdOf(section).index, holdOf(beside).index, metres < reach / 2 ? SPLIT_M2 : SPRUNG_M2 * (1 - metres / reach))
  }
}

/** A torpedo explodes against a ship's side, or a mine under her. */
export function applyTorpedoHit(context: Context, ship: ShipState, hit: TorpedoHit): void {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk) return
  const { shipClass, model } = found
  const damage = ensureDamage(ship, model)
  damage.torpedoHits++
  const along = Math.min(0.999, Math.max(0, hit.along))
  const section = Math.floor(along * model.sections)
  const size = (hit.warheadKg / FULL_WARHEAD_KG) ** (2 / 3)
  const inner = inboard(model, section, hit.from)
  const outer = hit.mine ? inner : outboard(model, section, hit.from)
  const open = (c: Compartment, m2: number): void => {
    damage.breach[c.index] = (damage.breach[c.index] as number) + m2
  }
  note(state, damage, hit.mine ? `Mine under her, frame ${Math.round(along * 100)}.` : `Torpedo hit to ${hit.from}, frame ${Math.round(along * 100)}.`)
  open(outer, HOLE_M2 * size)
  springBulkheads(model, damage, section, along, hit.warheadKg, at => (hit.mine ? inboard(model, at, hit.from) : outboard(model, at, hit.from)))
  // A side protection system holds a warhead it was deep enough for, leaks at one a little larger, and is broken by the rest.
  const depth = !hit.mine && outer.kind === 'void' ? shipClass.layout.torpedoDefenceDepthM : 0
  const load = depth > 0 ? hit.warheadKg / (HELD_KG_PER_M * depth) : Infinity
  const opened = load > 1.3
  if (opened && outer !== inner) {
    open(inner, INNER_HOLE_M2 * size)
    springBulkheads(model, damage, section, along, hit.warheadKg, at => inboard(model, at, hit.from))
  } else if (!opened && load > 0.8) tear(damage, outer.index, inner.index, (0.3 * (load - 0.8)) / 0.5)

  if (!cutGirder(context, ship, model, damage, along, hit.warheadKg)) return
  if (opened && inner.kind === 'magazine' && !damage.deliberate.includes(inner.index)) {
    const carrier = shipClass.aircraft.flightDeck
    if (roll(context) < (carrier ? BARE_STOWAGE_GOES : MAGAZINE_GOES)) {
      if (!carrier || model.displacementTons < SMALL_CARRIER_TONS) {
        magazineExplosion(context, ship)
        return
      }
      note(state, damage, 'Her bomb stowage has gone up.')
      wreckEnd(context, ship, model, damage, section < model.sections / 2 ? 'bow' : 'stern', section)
      for (const beside of [section - 1, section + 1]) if (beside >= 0 && beside < model.sections) open(inboard(model, beside, hit.from), INNER_HOLE_M2)
    } else if (shipClass.aircraft.carried > 0 && (shipClass.type === 'heavyCruiser' || shipClass.type === 'lightCruiser') && !model.compartments.some(c => c.kind === 'magazine' && c.section < section) && roll(context) < FLOATPLANE_BOMBS_GO) {
      note(state, damage, 'The bombs for her floatplanes have gone up.')
      wreckEnd(context, ship, model, damage, 'bow', section)
    }
  }
  // The shock breaks machinery loose and cuts power well beyond the hole, less where the blast was kept out.
  for (const system of model.systems) {
    const away = Math.abs((model.compartments[system.compartment] as Compartment).section - section)
    if (away < SHOCK.length && roll(context) < (SHOCK[away] as number) * (opened ? 0.5 + Math.min(1, size) : 0.5)) damage.systems[system.index] = 0
  }
  const deck = deckOf(model, section)
  if (roll(context) < OPENS_UPWARDS) {
    damage.riddled[deck.index] = (damage.riddled[deck.index] as number) + 2 * size
    damage.leak[deck.index] = (damage.leak[deck.index] as number) + 0.1
  }
  // Oil from her opened bunkers burns, and the fire goes up through the hole with it.
  if (roll(context) < (shipClass.type === 'destroyer' || shipClass.type === 'escort' ? OIL_FIRE_DESTROYER : OIL_FIRE)) {
    for (const index of [inner.index, deck.index]) damage.fire[index] = Math.min(1, (damage.fire[index] as number) + 0.3 + 0.4 * Math.min(1, size))
  }
  damage.crewLost += Math.round(10 + 30 * roll(context))
  refresh(context, ship, model, damage)
}
