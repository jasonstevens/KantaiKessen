import { type Readiness, readinessOf } from '../../air/readiness.ts'
import type { ShipClass } from '../../data/schema.ts'
import { shipRecord } from '../../data/ships.ts'
import type { ShipDamage, ShipState } from '../../state.ts'
import { type DamageControl, damageControlOf } from '../crews.ts'
import { type Compartment, KEEPS_OUT_MM, type ShipModel, deckOf, inboard, outboard } from '../shipModel.ts'
import { burst, magazineExplosion, powderFire, shock, strikesTubes } from './fire.ts'
import { cutGirder, wreckEnd } from './girder.ts'
import { OPENED_BY_BOMB, OPENED_BY_TORPEDO, fixPetrol, openTanks } from './petrol.ts'
import { type Context, condition, ensureDamage, modelOf, note, openToSea, refresh, roll, sinkShip } from './state.ts'
import { findDoors, holeSide, tear, tornBetween } from './water.ts'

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
/** The chance a bomb cuts a riser of the fire main in the section it bursts in or the next, and that one bursting above the waterline blows out her side (judgement). */
const RISER_CUT = 0.5
const SIDE_BLOWN = 1 / 3
const SIDE_BLOWN_M2_PER_KG = 0.02
const SIDE_BLOWN_MOST_M2 = 6
/** It bursts one deck down, this deep: with two decks or more above the waterline the hole is over the lower of them, where no sea comes until she is going. */
const DECK_M = 2.5
/** The chance her hangar's sprinklers are got on at a hit: they were in Enterprise in 1942 and 1945, not in Princeton. */
const SPRINKLERS_ON = 0.5
/** Where a navy left a holed flight deck to a yard it is out of action for this long, which is to say until she is repaired. */
export const TILL_REPAIRED_HOURS = 5 * 365 * 24
/**
 * The share of shells bursting in a magazine's part of the ship that find its powder, and not the handling rooms, shell and passages round it: one
 * magazine burned, Boise's, of the 200 hits or so on her, Atlanta, Quincy, San Francisco, South Dakota and Vincennes, where every such burst lighting it gave four.
 */
const FINDS_POWDER = 0.25
/** Fuelled aircraft among which a bomb bursts are alight at once: this fiercely, and by so much more with a hangar full of them (judgement; Princeton's six had it out of hand in minutes). */
export const AIRCRAFT_FIRE = 0.6
export const AIRCRAFT_FIRE_FULL = 0.4
/** The chance a bomb bursting in a magazine sets it off, before the size of its burst is added. */
const MAGAZINE_RISK = 0.03

/** The explosive in a shell, where the data has none: about a fortieth of an armour-piercing shell and a twelfth of a high-explosive one. */
function burstKg(shell: { kind: string; weightKg: number; burstingChargeKg?: number | undefined }): number {
  return shell.burstingChargeKg ?? shell.weightKg * (shell.kind === 'highExplosive' ? 0.08 : 0.025)
}

/** A ship's damage as something strikes her, with her petrol as it stood when the first did. */
export function struck(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, warned = false): ShipDamage {
  const damage = ensureDamage(ship, model)
  fixPetrol(context, ship, shipClass, model, damage, warned)
  findDoors(context, ship, model, damage)
  return damage
}

export const controlOf = ({ state, world }: Context, ship: ShipState, shipClass: ShipClass): DamageControl => damageControlOf(world.data, shipRecord(world.data, ship.id)?.navy ?? shipClass.navy, state.time)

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
  const damage = struck(context, ship, shipClass, model)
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
      if (index === centreIndex && (model.compartments[index] as Compartment).kind === 'magazine' && roll(context) < FINDS_POWDER && powderFire(context, ship, model, damage, index, charge)) return result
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
      holeSide(damage, deckIndex, Math.min(SHELL_HOLE_MOST_M2, (gun.calibreMm / 1000) ** 2 * (pierces ? PIERCED : BLOWN_IN)), hit.from)
      if (index === centreIndex && (model.compartments[index] as Compartment).kind === 'magazine' && roll(context) < FINDS_POWDER && powderFire(context, ship, model, damage, index, charge)) return result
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

/**
 * Of the weapons on aircraft armed on the flight deck, those over the place struck, which go down into the hangar with the burning petrol: a park
 * covers about half a deck of sixteen sections (judgement). The rest go off in the open or go over the side. A single crash or bomb through a deck of
 * armed and fuelled aircraft left Intrepid, Hancock and Ticonderoga, and Franklin in October 1944, to steam home.
 */
const DECK_WEAPONS_BELOW = 1 / 8

/** What stands in a carrier's hangar for a fire to feed on, and the weapons in it, which are returned. */
export function loadHangar(damage: ShipDamage, { armed, fireLoad, loose, onDeck = 0 }: Readiness): number {
  if (fireLoad > 0) damage.hangarLoad = Math.max(damage.hangarLoad ?? 0, fireLoad)
  // What lies loose on a deck where they are armed is on that deck too.
  const ordnance = onDeck > 0 ? Math.round((onDeck + loose) * DECK_WEAPONS_BELOW) + Math.max(0, armed - onDeck) : armed + loose
  if (ordnance > 0) damage.ordnance = Math.max(damage.ordnance ?? 0, ordnance)
  return ordnance
}

export interface BombHit {
  bombKg: number
  /** Where along her length it struck, 0 at the bow and 1 at the stern. */
  along: number
  /** Dropped from a height in level flight, which strikes harder than one from a dive. */
  level: boolean
  /** What was burning to be had where it struck: armed and fuelled aircraft, 0 for none and 1 for a deck or hangar full. */
  aircraft: number
  /** What a carrier had aboard, and whether the raid was seen coming. */
  readiness?: Readiness
  warned?: boolean
  /** The share of its piercing left to a bomb still on the aircraft that carried it, which struck at the aircraft's angle. */
  slant?: number
}

/** How much deck armour a bomb goes through, in millimetres: by its weight, and more from a height; `slant`, the share of it left to one carried in at an angle. */
export function bombPenetrationMm(bombKg: number, level: boolean, slant = 1): number {
  return 4.5 * Math.sqrt(bombKg) * (level ? 1.25 : 1) * slant
}

/**
 * A bomb's burst as `burst` counts it. About a third of its weight is its filling, which bursts in the open or in large spaces: it does there what
 * a shell's much smaller burster does shut inside a compartment, so it is counted at a seventh.
 */
export const bombCharge = (bombKg: number): number => Math.min(25, bombKg * 0.3 * 0.15)

/** A bomb strikes a ship's deck: whether it gets through, and what it does where it bursts. */
export function applyBombHit(context: Context, ship: ShipState, hit: BombHit): 'deck' | 'hold' | undefined {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk) return undefined
  const { shipClass, model } = found
  const damage = struck(context, ship, shipClass, model, hit.warned)
  const control = controlOf(context, ship, shipClass)
  damage.bombHits++
  const section = Math.min(model.sections - 1, Math.floor(hit.along * model.sections))
  const inCitadel = section >= model.citadel[0] && section <= model.citadel[1]
  const deckIndex = deckOf(model, section).index
  const centreIndex = inboard(model, section, roll(context) < 0.5 ? 'port' : 'starboard').index
  const charge = bombCharge(hit.bombKg)
  const penetration = bombPenetrationMm(hit.bombKg, hit.level, hit.slant)
  let result: 'deck' | 'hold' = 'deck'
  if (shipClass.aircraft.flightDeck) {
    if (penetration >= (shipClass.armour.flightDeck ?? 0)) {
      // Each hole takes hours to plate over, in a navy that did it at sea; aircraft can't be worked across it.
      damage.deckOutUntil = Math.max(damage.deckOutUntil ?? state.time, state.time) + (control.flightDeckHours ?? TILL_REPAIRED_HOURS) * 3600
      note(state, damage, 'Bomb through the flight deck.')
    } else {
      note(state, damage, 'Bomb burst on the armoured flight deck.')
      damage.fire[deckIndex] = Math.min(1, (damage.fire[deckIndex] as number) + 0.05)
      refresh(context, ship, model, damage)
      return result
    }
  } else note(state, damage, `Bomb hit, frame ${Math.round(hit.along * 100)}.`)
  damage.bombsInside++
  // What is in her hangar feeds the fire there.
  const ordnance = loadHangar(damage, { ...(hit.readiness ?? { armed: 0, loose: 0, fuelling: false }), fireLoad: hit.aircraft })
  if (inCitadel && penetration >= shipClass.armour.deck + (shipClass.aircraft.flightDeck ? 25 : 0) && roll(context) < 0.6) {
    result = 'hold'
    // What gets through an armoured deck is the bomb's case more than its filling: less than half the burst of one on deck.
    burst(context, model, damage, centreIndex, charge * 0.4)
    if ((model.compartments[centreIndex] as Compartment).kind === 'magazine' && !damage.deliberate.includes(centreIndex) && roll(context) < MAGAZINE_RISK + charge / 400) {
      magazineExplosion(context, ship)
      return result
    }
    if (model.systems.some(system => system.kind === 'aviationFuel' && system.compartment === centreIndex)) openTanks(context, shipClass, model, damage, control, section, 0, OPENED_BY_BOMB)
  } else {
    burst(context, model, damage, deckIndex, charge)
    // What bursts under a flight deck does it above the hull's freeboard, where the sea doesn't reach.
    // Nor behind a belt: there it bursts over the armour, and bombs "can not do sinking damage unless they are capable of penetrating below the waterline".
    const belted = inCitadel && shipClass.armour.belt >= KEEPS_OUT_MM
    if (!shipClass.aircraft.flightDeck && !belted && model.freeboardM < 2 * DECK_M && roll(context) < SIDE_BLOWN) holeSide(damage, deckIndex, Math.min(SIDE_BLOWN_MOST_M2, SIDE_BLOWN_M2_PER_KG * hit.bombKg), roll(context) < 0.5 ? 'port' : 'starboard')
    if (ordnance > 0 && (model.compartments[deckIndex] as Compartment).kind === 'hangar') {
      damage.fire[deckIndex] = Math.max(damage.fire[deckIndex] as number, AIRCRAFT_FIRE + AIRCRAFT_FIRE_FULL * hit.aircraft)
      note(state, damage, 'Aircraft on fire in the hangar.')
    }
  }
  for (const riser of model.systems) {
    if (riser.kind === 'fireMain' && Math.abs((model.compartments[riser.compartment] as Compartment).section - section) <= 1 && roll(context) < RISER_CUT) damage.systems[riser.index] = 0
  }
  if (control.hangarSprinklers && !damage.sprinklers && model.compartments.some(c => c.kind === 'hangar') && condition(shipClass, model, damage).fireMain && roll(context) < SPRINKLERS_ON) damage.sprinklers = true
  refresh(context, ship, model, damage)
  return result
}

/** A near miss is a charge in the water of half the bomb's weight; it bursts this far off, evenly, where nothing says how far (judgement, all three). */
const FILLING = 0.5
const NEAR_LEAST_M = 2
const NEAR_MOST_M = 15
/** Nearer than this many metres to the cube root of its charge it opens her plating, by as much as this. */
const NEAR_REACH = 0.9
const NEAR_HOLE_M2 = 4
/** A ship under this tonnage with no side protection is opened in the next hold too, and shaken. */
const NEAR_SHAKES_TONS = 15000
const NEAR_SHOCK = 0.15

/** A bomb bursts in the water alongside: close, it opens her side to the sea; farther off, it starts her seams. */
export function applyNearMiss(context: Context, ship: ShipState, bombKg: number, along: number, from: 'port' | 'starboard', metresOff?: number, warned = false): void {
  const found = modelOf(context.world.data, ship.id)
  if (!found || ship.sunk) return
  const { shipClass, model } = found
  const damage = struck(context, ship, shipClass, model, warned)
  note(context.state, damage, `Bomb close alongside to ${from}, frame ${Math.round(along * 100)}.`)
  const section = Math.min(model.sections - 1, Math.floor(along * model.sections))
  const open = (at: number, m2: number): void => {
    const { index } = outboard(model, at, from)
    openToSea(damage, index, m2)
  }
  const metres = metresOff ?? NEAR_LEAST_M + (NEAR_MOST_M - NEAR_LEAST_M) * roll(context)
  const reach = NEAR_REACH * Math.cbrt(FILLING * bombKg)
  if (metres >= reach) open(section, 0.02 + bombKg / 5000)
  else {
    const hole = NEAR_HOLE_M2 * (1 - metres / reach) ** 2
    open(section, hole)
    if (model.displacementTons < NEAR_SHAKES_TONS && shipClass.layout.torpedoDefenceDepthM === 0) {
      open(Math.min(model.sections - 1, Math.max(0, section + (roll(context) < 0.5 ? -1 : 1))), hole / 2)
      for (const system of model.systems) if ((model.compartments[system.compartment] as Compartment).section === section && roll(context) < NEAR_SHOCK) damage.systems[system.index] = 0
      openTanks(context, shipClass, model, damage, controlOf(context, ship, shipClass), section, 0, OPENED_BY_BOMB)
    }
  }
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
  /** Whether a raid it came from was seen coming. */
  warned?: boolean
  /** What a carrier had aboard; left out, it is looked up. */
  readiness?: Readiness
  /** Whether it threw a shaft, and whether that opened the shaft's tunnel, where a record says (`damageCases.ts`); left out, chance decides. */
  shaft?: boolean
  tunnel?: boolean
}

/** Where along her length a torpedo strikes that nothing aimed: anywhere, the bow and the stern as often as any other stretch. */
export const torpedoAlong = (roll: number): number => roll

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
/**
 * A hit from her foremost engine room aft may throw a shaft out of line, which tears its gland out of the next bulkhead no
 * blast has split. It flooded a further space at once in Beatty (a bulkhead 37 ft off), Wadleigh, Chevalier (when she was rammed), Canberra and
 * Houston, and not in Hambleton, La Vallette, Denver, Independence or Reno: five of ten.
 */
const SHAFT_TEARS = 0.5
/**
 * Where the wing shafts and their brackets are: from here aft, about the last seventh of her length (judgement; Prince
 * of Wales's hit, where her port outer shaft leaves the hull, is at 0.89).
 */
const SHAFT_RUN_FROM = 0.85
/** The chance a hit there throws the shaft on its side, 14 of 25 told of, and that the thrown shaft opens its tunnel to the sea, two of seven (`doc/torpedo-damage-design.md`, section 10). */
const SHAFT_THROWN = 0.5
const TUNNEL_OPENS = 0.3
/** The way a thrown shaft's opened tunnel leaves for the sea into its engine room, in square metres: that of a split bulkhead (judgement). */
const TUNNEL_M2 = 0.5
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

/** A shaft thrown out of line tears the nearest bulkhead it runs through that the blast has not split. */
function throwShaft(context: Context, model: ShipModel, damage: ShipDamage, section: number, along: number, from: 'port' | 'starboard'): void {
  const foremost = model.compartments.find(c => c.kind === 'engineRoom')?.section
  if (foremost === undefined || section < foremost || roll(context) >= SHAFT_TEARS) return
  const at = along * model.sections
  const holds = (a: number): number => inboard(model, a, from).index
  // Each bulkhead stands between a section and the next: from her foremost engine room's forward one to the last before the steering gear.
  const bulkheads = Array.from({ length: model.sections - 1 - foremost }, (_, index) => foremost + index).filter(before => before >= 1 && before < model.sections - 2)
  const whole = bulkheads.filter(before => tornBetween(damage, holds(before - 1), holds(before)) < SPLIT_M2).sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0]
  if (whole !== undefined) tear(damage, holds(whole - 1), holds(whole), SPLIT_M2)
}

/**
 * A torpedo right aft may throw the wing shaft on its side. The shaft's engines are done for, and it may open its
 * tunnel to the sea all the way to them, as Prince of Wales's did: water no party can stop, for the hole is not in her side.
 * Returns whether the hit was one this rule is for.
 */
function strikesShaft(context: Context, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, section: number, along: number, hit: TorpedoHit): boolean {
  const shafts = shipClass.machinery.shafts
  const sections = model.compartments.filter(c => c.kind === 'boilerRoom' || c.kind === 'engineRoom').map(c => c.section)
  if (hit.mine || shafts < 2 || along < SHAFT_RUN_FROM || section <= Math.max(...sections)) return false
  if (!(hit.shaft ?? roll(context) < SHAFT_THROWN)) return true
  // Four shafts have the outer two driven from the forward engine rooms, as in Prince of Wales; fewer, from the aftermost (judgement, but for her).
  const rooms = model.compartments.filter(c => c.kind === 'engineRoom').map(c => c.section)
  const room = inboard(model, shafts >= 4 ? Math.min(...rooms) : Math.max(...rooms), hit.from)
  for (const turbine of model.systems) if (turbine.kind === 'turbine' && turbine.compartment === room.index) damage.systems[turbine.index] = 0
  const side = hit.from === 'port' ? 'Port' : 'Starboard'
  if (!(hit.tunnel ?? roll(context) < TUNNEL_OPENS)) {
    note(context.state, damage, `${side} shaft thrown out of line.`)
    return true
  }
  note(context.state, damage, `${side} shaft thrown out of line, and its tunnel open to the sea as far as the engine room.`)
  openToSea(damage, room.index, TUNNEL_M2)
  if (!damage.tunnel.includes(room.index)) damage.tunnel.push(room.index)
  // The next machinery space abaft floods from it: Prince of Wales's Y boiler room.
  if (sections.includes(room.section + 1)) tear(damage, room.index, inboard(model, room.section + 1, hit.from).index, SPLIT_M2)
  return true
}

/** A torpedo explodes against a ship's side, or a mine under her. */
export function applyTorpedoHit(context: Context, ship: ShipState, hit: TorpedoHit): void {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk) return
  const { shipClass, model } = found
  const damage = struck(context, ship, shipClass, model, hit.warned)
  damage.torpedoHits++
  // Nothing is struck in her hangar, but what stands there is there for a fire from below to reach: Wasp's aircraft and their depth bombs burned.
  if (shipClass.aircraft.flightDeck) loadHangar(damage, hit.readiness ?? readinessOf(state, world, ship.id, hit.warned ?? false))
  const along = Math.min(0.999, Math.max(0, hit.along))
  const section = Math.floor(along * model.sections)
  const size = (hit.warheadKg / FULL_WARHEAD_KG) ** (2 / 3)
  const inner = inboard(model, section, hit.from)
  const outer = hit.mine ? inner : outboard(model, section, hit.from)
  const open = (c: Compartment, m2: number): void => {
    openToSea(damage, c.index, m2)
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

  if (!strikesShaft(context, shipClass, model, damage, section, along, hit) && opened) throwShaft(context, model, damage, section, along, hit.from)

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
  shock(context, model, damage, section, opened ? 0.5 + Math.min(1, size) : 0.5)
  openTanks(context, shipClass, model, damage, controlOf(context, ship, shipClass), section, 1, OPENED_BY_TORPEDO)
  const deck = deckOf(model, section)
  if (roll(context) < OPENS_UPWARDS) {
    holeSide(damage, deck.index, 2 * size, hit.mine ? undefined : hit.from)
    damage.leak[deck.index] = (damage.leak[deck.index] as number) + 0.1
  }
  // Oil from her opened bunkers burns, and the fire goes up through the hole with it.
  if (roll(context) < (shipClass.type === 'destroyer' || shipClass.type === 'escort' ? OIL_FIRE_DESTROYER : OIL_FIRE)) {
    for (const index of [inner.index, deck.index]) damage.fire[index] = Math.min(1, (damage.fire[index] as number) + 0.3 + 0.4 * Math.min(1, size))
  }
  damage.crewLost += Math.round(10 + 30 * roll(context))
  refresh(context, ship, model, damage)
}
