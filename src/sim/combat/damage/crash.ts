import type { Readiness } from '../../air/readiness.ts'
import type { ShipState } from '../../state.ts'
import { type Compartment, deckOf, outboard } from '../shipModel.ts'
import { burst } from './fire.ts'
import { AIRCRAFT_FIRE, AIRCRAFT_FIRE_FULL, TILL_REPAIRED_HOURS, applyBombHit, applyNearMiss, applyTorpedoHit, bombCharge, bombPenetrationMm, controlOf, loadHangar, struck } from './hits.ts'
import { type Context, modelOf, note, openToSea, refresh, roll } from './state.ts'

/**
 * An aircraft strikes a ship (`doc/simulation/damage.md`, "Aircraft that crash into ships"): what its weight and speed, the petrol
 * in its tanks and the bomb it brought do, each by what is already here for a burst, a fire, a bomb and a torpedo.
 */

/** Half its energy does what a burster does; the rest tears the aircraft apart (judgement). */
const CRASH_WORK_SHARE = 0.5
const JOULES_PER_KG_TNT = 4.184e6
/** An airframe holes a flight deck thinner than this. Judgement: Formidable's 76 mm was dented, not holed (Wikipedia, "Kamikaze"). */
const AIRFRAME_HOLES_MM = 25
/** Petrol feeds a fire by a share for each this many kilograms, up to so much: 400 kg about as a 250 kg bomb's burst does (judgement). */
const PETROL_FIRE_KG = 1000
const PETROL_MOST = 0.6
/** Of four Ohkas that hit, one or two went through a ship without bursting (Wikipedia, "Yokosuka MXY-7 Ohka"); the hole, in square metres, is judgement. */
const THROUGH = 0.4
const THROUGH_BREACH_M2 = 0.3
/** What a bomb bursting on an armoured deck adds to a fire: so does petrol there, or alight on the water alongside. */
export const SPLASH_FIRE = 0.05
/** Under this a low aircraft strikes near enough the waterline for its bomb to open her side. */
const LOW_DEGREES = 15
/** The angle a bomb let go in a dive is taken to strike at: one carried in strikes at the aircraft's. */
const BOMB_FALLS_DEGREES = 60
/** The filling's share of a bomb. */
const FILLING_SHARE = 0.3

export interface CrashHit {
  /** The aircraft as it strikes: its weight in kilograms without its bomb, and its speed. */
  weightKg: number
  knots: number
  /** Petrol still in its tanks, in kilograms. */
  fuelKg: number
  /** Its bomb or warhead, if it brought one. */
  bombKg?: number
  /** A warhead whose fuze needs armour to fire it (the Ohka's). */
  delayed?: boolean
  /** The angle it came down at, from level. */
  diveDegrees: number
  /** Where along her length, 0 at the bow and 1 at the stern; whether it came down on her deck or flew into her side; and which side. */
  along: number
  onto: 'deck' | 'side'
  from: 'port' | 'starboard'
  /** As `BombHit.aircraft`: what there was to burn where it struck. */
  aircraft: number
  readiness?: Readiness
  warned?: boolean
}

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180)

/** An aircraft's blow as the charge of a burster, in kilograms. */
export function airframeCharge(weightKg: number, knots: number): number {
  return Math.min(25, ((0.5 * weightKg * (knots * 0.5144) ** 2) / JOULES_PER_KG_TNT) * CRASH_WORK_SHARE)
}

/** An aircraft crashes into a ship. */
export function applyCrash(context: Context, ship: ShipState, hit: CrashHit): void {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk) return
  const { shipClass, model } = found
  const damage = struck(context, ship, shipClass, model, hit.warned)
  const section = Math.min(model.sections - 1, Math.floor(hit.along * model.sections))
  const deck = deckOf(model, section)
  const { flightDeck } = shipClass.aircraft
  const deckMm = shipClass.armour.flightDeck ?? 0
  const slant = Math.min(1, sine(hit.diveDegrees) / sine(BOMB_FALLS_DEGREES))
  const bombKg = hit.bombKg ?? 0
  const onDeck = hit.onto === 'deck'
  const bombBefore = damage.bombHits
  const torpedoBefore = damage.torpedoHits
  // The repair bill counts it as the hit of one bomb, whether or not it brought one.
  const bombDone = (): void => {
    if (damage.bombHits === bombBefore) {
      damage.bombHits++
      damage.bombsInside++
    }
  }
  note(state, damage, hit.delayed ? 'Struck by a piloted bomb.' : 'Struck by an aircraft.')
  // An armoured flight deck, or the armoured side of a hangar, keeps the airframe and its petrol out: they burn outside.
  const sideMm = shipClass.armour.hangarSide ?? 0
  const keptOut = flightDeck !== undefined && (onDeck ? deckMm : sideMm) >= AIRFRAME_HOLES_MM
  if (keptOut) damage.fire[deck.index] = Math.min(1, (damage.fire[deck.index] as number) + SPLASH_FIRE)
  else {
    burst(context, model, damage, deck.index, airframeCharge(hit.weightKg, hit.knots))
    damage.fire[deck.index] = Math.min(1, (damage.fire[deck.index] as number) + Math.min(PETROL_MOST, hit.fuelKg / PETROL_FIRE_KG) * (1 - (damage.burnt[deck.index] as number)))
    // One hole to plate over, the bomb's where that makes one.
    if (onDeck && flightDeck && bombPenetrationMm(hit.delayed ? 0 : bombKg, false, slant) < Math.max(deckMm, 1)) damage.deckOutUntil = Math.max(damage.deckOutUntil ?? state.time, state.time) + (controlOf(context, ship, shipClass).flightDeckHours ?? TILL_REPAIRED_HOURS) * 3600
  }
  // What stands in her hangar burns with it, though no bomb came.
  const hangar = deck.kind === 'hangar' && !keptOut && hit.readiness !== undefined
  if (hangar) {
    const ordnance = loadHangar(damage, { ...(hit.readiness as Readiness), fireLoad: hit.aircraft })
    if (ordnance > 0) damage.fire[deck.index] = Math.max(damage.fire[deck.index] as number, AIRCRAFT_FIRE + AIRCRAFT_FIRE_FULL * hit.aircraft)
  }
  const bare = shipClass.armour.deck === 0 || section < model.citadel[0] || section > model.citadel[1]
  if (hit.delayed && bombKg > 0 && bare && !keptOut) {
    if (roll(context) < THROUGH) {
      openToSea(damage, outboard(model, section, hit.from === 'port' ? 'starboard' : 'port').index, THROUGH_BREACH_M2)
      note(state, damage, 'Its warhead has gone through her without bursting.')
      bombDone()
    } else applyTorpedoHit(context, ship, { along: hit.along, from: hit.from, warheadKg: bombKg * FILLING_SHARE, ...(hit.warned !== undefined && { warned: hit.warned }), ...(hit.readiness && { readiness: hit.readiness }) })
  } else if (bombKg > 0 && onDeck) {
    applyBombHit(context, ship, { bombKg, along: hit.along, level: false, aircraft: hit.aircraft, slant, ...(hit.readiness && { readiness: hit.readiness }), ...(hit.warned !== undefined && { warned: hit.warned }) })
  } else if (bombKg > 0) {
    // It gets into an armoured hangar if it can pierce the side as it would a deck.
    if (keptOut && bombPenetrationMm(bombKg, false) < sideMm) note(state, damage, 'Bomb burst on the hangar\'s armoured side.')
    else burst(context, model, damage, deck.index, bombCharge(bombKg))
    bombDone()
    if (hit.diveDegrees < LOW_DEGREES) applyNearMiss(context, ship, bombKg, hit.along, hit.from, undefined, hit.warned)
  } else bombDone()
  const { crashHits } = damage
  damage.crashHits = { bombs: (crashHits?.bombs ?? 0) + damage.bombHits - bombBefore, torpedoes: (crashHits?.torpedoes ?? 0) + damage.torpedoHits - torpedoBefore }
  if (!ship.sunk) refresh(context, ship, model, damage)
}

/** One falls close aboard: its bomb bursts in the water, and its petrol burns there against her. */
export function crashAlongside(context: Context, ship: ShipState, hit: Pick<CrashHit, 'along' | 'bombKg' | 'from' | 'fuelKg' | 'warned'>, metresOff: number): void {
  if (hit.bombKg !== undefined) applyNearMiss(context, ship, hit.bombKg, hit.along, hit.from, metresOff, hit.warned)
  const found = modelOf(context.world.data, ship.id)
  if (!found || ship.sunk || hit.fuelKg <= 0) return
  const damage = struck(context, ship, found.shipClass, found.model, hit.warned)
  const section = Math.min(found.model.sections - 1, Math.floor(hit.along * found.model.sections))
  const { index } = deckOf(found.model, section) as Compartment
  damage.fire[index] = Math.min(1, (damage.fire[index] as number) + SPLASH_FIRE)
  refresh(context, ship, found.model, damage)
}
