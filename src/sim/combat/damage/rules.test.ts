import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Readiness } from '../../air/readiness.ts'
import { timeFromGmt } from '../../core/clock.ts'
import { createState, type ShipDamage, type ShipState, type SimState } from '../../state.ts'
import { fixWeather } from '../../world/weather.ts'
import { loadWorld } from '../../world/testWorld.ts'
import { applyBombHit, applyTorpedoHit, condition, damageStep, ensureDamage, gutted, modelOf, repairBill, stability, torpedoAlong } from '../damage.ts'
import { repairDays } from '../../logistics/supply.ts'
import { type Compartment, type ShipModel, type SystemKind, deckOf } from '../shipModel.ts'
import { damageControlOf } from '../crews.ts'
import { openTanks } from './petrol.ts'
import { flow, holeSide } from './water.ts'
import { work } from './girder.ts'
import { officer } from './officer.ts'

/** The rules of `doc/simulation/damage.md`, one at a time, each on one ship at sea by herself with no enemy. */

const world = loadWorld()
const NO_PUMPS = { fixedM3: 0, portableM3: 0 }
const TIME = timeFromGmt(1942, 11, 13)

interface Hull {
  state: SimState
  ship: ShipState
  model: ShipModel
  damage: ShipDamage
}

function hull(id: string, seed = 1, time = TIME): Hull {
  const side = world.data.ships[id]?.navy === 'japan' ? 'japan' : 'allies'
  const state = createState(seed, time)
  state.taskForces.push({ id: state.nextId++, side, name: 'Test', position: { lat: 10, lon: 160 }, heading: 0, speedKnots: 0, shipIds: [id], outOfFuel: false, route: [] })
  const ship: ShipState = { id, side, fuelTons: 1000, taskForceId: state.taskForces[0]!.id }
  state.ships.push(ship)
  const model = modelOf(world.data, id)!.model
  return { state, ship, model, damage: ensureDamage(ship, model) }
}

/** Runs a ship's damage for a time, or until she is gone. */
function run({ state, ship }: Hull, seconds: number, step = 10): void {
  for (let at = 0; at < seconds && !ship.sunk; at += step) {
    state.time += step
    damageStep({ state, world }, ship, step)
  }
}

const water = ({ damage }: Hull, c: Compartment): number => damage.flood[c.index] as number

beforeEach(() => fixWeather({ cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 5, seaState: 1 }))
afterEach(() => fixWeather())

describe('water', () => {
  it('comes in by a hole above the waterline only once she heels it under', () => {
    const upright = hull('san-francisco')
    const c = deckOf(upright.model, 6)
    upright.damage.riddled[c.index] = 2
    flow({ state: upright.state, world }, upright.ship, upright.model, upright.damage, NO_PUMPS, 600)
    const slopped = water(upright, c)
    const heeled = hull('san-francisco')
    heeled.damage.riddled[c.index] = 2
    heeled.damage.list = 20
    flow({ state: heeled.state, world }, heeled.ship, heeled.model, heeled.damage, NO_PUMPS, 600)
    // Upright it takes a splash of a calm sea; heeled, the sea itself.
    expect(slopped).toBeLessThan(c.floodableM3 * 0.15)
    expect(water(heeled, c)).toBeGreaterThan(slopped * 3)
  })

  it('let into a wing space from the sea comes no further than about half way once she lists 16 degrees', () => {
    const share = (list: number): number => {
      const { state, ship, model, damage } = hull('takao')
      const wing = model.compartments.find(c => c.side === 'port' && c.level === 'hold') as Compartment
      damage.deliberate.push(wing.index)
      damage.list = list
      for (let at = 0; at < 1200; at += 10) flow({ state, world }, ship, model, damage, NO_PUMPS, 10)
      return (damage.flood[wing.index] as number) / wing.floodableM3
    }
    expect(share(10)).toBeGreaterThan(0.95)
    expect(share(20)).toBeCloseTo(0.55, 1)
  })

  it('takes over half an hour to fill a cruiser\'s fireroom by a shell\'s hole, and under three minutes by a torpedo\'s', () => {
    const time = (m2: number): number => {
      const { state, ship, model, damage } = hull('san-francisco')
      const room = model.compartments.find(c => c.kind === 'boilerRoom') as Compartment
      damage.breach[room.index] = m2
      let seconds = 0
      while ((damage.flood[room.index] as number) < room.floodableM3 * 0.95 && seconds < 86400) {
        flow({ state, world }, ship, model, damage, NO_PUMPS, 10)
        seconds += 10
      }
      return seconds
    }
    expect(time(2 * 0.203 ** 2)).toBeGreaterThan(1800)
    expect(time(8)).toBeLessThan(180)
  })

  it('seeps from a flooded space to the next until a party has made the bulkhead tight', () => {
    const left = hull('yubari')
    const minded = hull('yubari')
    for (const each of [left, minded]) {
      const room = each.model.compartments.find(c => c.kind === 'boilerRoom') as Compartment
      each.damage.breach[room.index] = 5
      // With power her pumps would keep up with it.
      for (const system of each.model.systems) if (system.kind === 'generator' || system.kind === 'dieselGenerator') each.damage.systems[system.index] = 0
    }
    left.damage.parties = []
    run(left, 6 * 3600, 60)
    run(minded, 6 * 3600, 60)
    expect(left.damage.floodTons).toBeGreaterThan(minded.damage.floodTons * 1.3)
    expect(minded.ship.sunk).toBeUndefined()
  })
})

/** Over seeds, how many times something holds. */
const times = (seeds: number, holds: (seed: number) => boolean): number => Array.from({ length: seeds }, (_, index) => holds(index + 1)).filter(Boolean).length

describe('a magazine flooded on purpose', () => {
  it('has its valves shut once it is full, and does not go on filling the ship through a leaking bulkhead', () => {
    const each = hull('san-francisco')
    const magazine = each.model.compartments.find(c => c.kind === 'magazine') as Compartment
    each.damage.deliberate.push(magazine.index)
    each.damage.leak[magazine.index] = 0.2
    run(each, 4 * 3600, 60)
    expect(each.damage.floodTons).toBeLessThan(magazine.floodableM3 * 1.1)
  })
})

describe('a torpedo', () => {
  const strike = (each: Hull, along: number, warheadKg = 230): void => applyTorpedoHit({ state: each.state, world }, each.ship, { along, from: 'port', warheadKg })

  it('splits a bulkhead two metres off, and leaves one twelve metres off to seep', () => {
    const { model, ...rest } = hull('san-francisco')
    const each = { model, ...rest }
    // Two metres inside the forward end of a fireroom.
    const room = model.compartments.find(c => c.kind === 'boilerRoom' && c.section >= 5) as Compartment
    strike(each, (room.section + 2 / model.sectionLengthM) / model.sections)
    const beside = (step: number): number => model.compartments.filter(c => c.level === 'hold' && c.section === room.section + step).reduce((most, c) => Math.max(most, ...model.compartments.filter(o => o.section === room.section && o.level === 'hold').map(o => each.damage.torn[c.index < o.index ? `${c.index}/${o.index}` : `${o.index}/${c.index}`] ?? 0)), 0)
    expect(beside(-1)).toBeGreaterThanOrEqual(0.5)
    expect(beside(1)).toBe(0)
  })

  it('in an engine room with a centreline bulkhead lists her more and stops fewer engines', () => {
    const shipClass = world.data.classes[world.data.ships.takao!.class]!
    const results = [true, false].map(centrelineBulkhead => {
      const data = { ...world.data, classes: { ...world.data.classes, [world.data.ships.takao!.class]: { ...shipClass, layout: { ...shipClass.layout, centrelineBulkhead, torpedoDefenceDepthM: 0 } } } }
      const model = modelOf(data, 'takao')!.model
      const damage = ensureDamage({ id: 'takao', side: 'japan', fuelTons: 0 }, model)
      const { section } = model.compartments.find(c => c.kind === 'engineRoom') as Compartment
      for (const c of model.compartments) if (c.section === section && (c.side === 'centre' || c.side === 'centrePort')) damage.flood[c.index] = c.floodableM3
      return { list: Math.abs(stability(model, damage).list), engines: condition(shipClass, model, damage).engines }
    })
    expect(results[0]!.list).toBeGreaterThan(results[1]!.list + 1)
    expect(results[0]!.engines).toBeGreaterThan(results[1]!.engines)
  })

  it('that cut a destroyer\'s girder breaks her in hours with three machinery spaces flooded, and seldom with two', () => {
    const breaks = (flooded: number): number => times(40, seed => {
      const each = hull('fletcher', seed)
      each.damage.girder.push({ atM: 55, loss: 0.8, holeM: 10 })
      each.model.compartments.filter(c => c.kind === 'boilerRoom' || c.kind === 'engineRoom').slice(0, flooded).forEach(c => { each.damage.flood[c.index] = c.floodableM3 })
      for (let minute = 0; minute < 600; minute++) if (!work({ state: each.state, world }, each.ship, each.model, each.damage, 60)) return true
      return false
    })
    const machinery = hull('fletcher').model.compartments.filter(c => c.kind === 'boilerRoom' || c.kind === 'engineRoom').length
    expect(breaks(machinery)).toBeGreaterThan(20)
    expect(breaks(2)).toBeLessThan(12)
  })

  it('in the foremost section of a cruiser never sinks her by itself', () => {
    expect(times(200, seed => {
      const each = hull('minneapolis', seed)
      strike(each, 0.03, 490)
      run(each, 3600, 60)
      return each.ship.sunk !== undefined
    })).toBe(0)
  })

  it('that nothing aimed strikes her anywhere, the ends as often as the middle', () => {
    const places = Array.from({ length: 1000 }, (_, index) => torpedoAlong(index / 1000))
    expect(places.filter(along => along < 0.05).length).toBeGreaterThan(30)
    expect(places.filter(along => along > 0.95).length).toBeGreaterThan(30)
  })
})

describe('a shaft', () => {
  const FOUR = 'prince-of-wales'
  /** A torpedo to port, and the engine room at the head of that side's outer shaft. */
  const struckAt = (id: string, along: number, says: { mine?: true; shaft?: boolean; tunnel?: boolean }): { each: Hull; room: Compartment; turns: () => boolean } => {
    const each = hull(id)
    applyTorpedoHit({ state: each.state, world }, each.ship, { along, from: 'port', warheadKg: 205, ...says })
    const room = each.model.compartments.find(c => c.kind === 'engineRoom') as Compartment
    const turbines = each.model.systems.filter(system => system.kind === 'turbine' && system.compartment === room.index)
    return { each, room, turns: () => turbines.every(system => each.damage.systems[system.index] === 1) }
  }

  it('thrown with its tunnel open lets the sea into the engine room at its head, where no party can stop it and no pump gains', () => {
    const { each, room, turns } = struckAt(FOUR, 0.95, { shaft: true, tunnel: true })
    expect(turns()).toBe(false)
    const open = each.damage.breach[room.index] as number
    expect(open).toBeGreaterThan(0)
    for (const party of each.damage.parties.slice(0, 2)) Object.assign(party, { compartment: room.index, task: 'flood' })
    run(each, 3600)
    expect(each.ship.sunk).toBeUndefined()
    expect(each.damage.breach[room.index]).toBe(open)
    expect(water(each, room)).toBeGreaterThan(room.floodableM3 * 0.95)
    // The boiler room next abaft fills from it.
    const beside = each.model.compartments.find(c => c.section === room.section + 1 && c.side === room.side && c.level === 'hold') as Compartment
    expect(water(each, beside)).toBeGreaterThan(beside.floodableM3 / 2)
  })

  it('thrown with its tunnel whole stops its engines and leaves their room dry', () => {
    const { each, room, turns } = struckAt(FOUR, 0.95, { shaft: true, tunnel: false })
    expect(turns()).toBe(false)
    run(each, 600)
    expect(water(each, room)).toBe(0)
  })

  it('is thrown only right aft, by a torpedo, in a ship of two or more', () => {
    const certain = { shaft: true, tunnel: true }
    for (const { each } of [struckAt(FOUR, 0.5, certain), struckAt(FOUR, 0.95, { ...certain, mine: true }), struckAt('bogue', 0.95, certain)]) expect(each.damage.tunnel).toEqual([])
    expect(struckAt('fletcher', 0.95, certain).each.damage.tunnel).toHaveLength(1)
  })

  it('keeps its tunnel open through a save', () => {
    const { each, room } = struckAt(FOUR, 0.95, { shaft: true, tunnel: true })
    const state = JSON.parse(JSON.stringify(each.state)) as SimState
    const loaded: Hull = { ...each, state, ship: state.ships[0]!, damage: state.ships[0]!.damage! }
    expect(loaded.damage.tunnel).toEqual([room.index])
    for (const one of [each, loaded]) run(one, 1800)
    expect(loaded.damage).toEqual(each.damage)
  })
})

describe('fire', () => {
  const kill = ({ model, damage }: Hull, ...kinds: SystemKind[]): void => {
    for (const system of model.systems) if (kinds.includes(system.kind)) damage.systems[system.index] = 0
  }

  it('fought for two hours leaves hundreds of tons of water in the ship, faster than her portable pumps lift it off a deck', () => {
    const each = hull('san-francisco')
    const deck = deckOf(each.model, 6)
    for (let minute = 0; minute < 120; minute++) {
      each.damage.fire[deck.index] = 0.6
      each.damage.burnt[deck.index] = 0
      run(each, 60)
    }
    expect(each.ship.sunk).toBeUndefined()
    expect(each.damage.floodTons).toBeGreaterThan(200)
  })

  it('without power is fought faster by a ship with diesel fire pumps than by one with buckets', () => {
    // The United States' cruisers had none in 1942 and one each from June 1943.
    const left = [timeFromGmt(1942, 11, 13), timeFromGmt(1943, 11, 13)].map(time => {
      const each = hull('san-francisco', 1, time)
      kill(each, 'generator')
      const deck = deckOf(each.model, 6)
      each.damage.fire[deck.index] = 0.3
      run(each, 900)
      return each.damage.fire[deck.index] as number
    })
    expect(left[1]).toBeLessThan((left[0] as number) * 0.6)
  })

  it('beside a magazine does not set it off in the first hour', () => {
    expect(times(20, seed => {
      const each = hull('san-francisco', seed)
      each.damage.parties = []
      each.ship.conned = true
      const magazine = each.model.compartments.find(c => c.kind === 'magazine') as Compartment
      each.damage.fire[deckOf(each.model, magazine.section).index] = 1
      run(each, 3600)
      return each.ship.sunk?.how.startsWith('Blown up') ?? false
    })).toBe(0)
  })
})

describe('a carrier', () => {
  const FULL = { fireLoad: 1, armed: 30, loose: 0, fuelling: false }
  const EMPTY = { fireLoad: 0, armed: 0, loose: 0, fuelling: false }
  /** Of 40 seeds in which one bomb bursts in the middle of her hangar, the share in which something holds a time after. */
  const bombed = (readiness: Readiness, main: 0 | 1, seconds: number, holds: (each: Hull) => boolean): number => {
    let burst = 0
    return times(40, seed => {
      const each = hull('enterprise', seed)
      if (applyBombHit({ state: each.state, world }, each.ship, { bombKg: 250, along: 0.5, level: false, aircraft: readiness.fireLoad, readiness }) !== 'deck') return false
      burst++
      for (const system of each.model.systems) if (system.kind === 'fireMain') each.damage.systems[system.index] = main
      run(each, seconds)
      return holds(each)
    }) / burst
  }

  it('with nothing in her hangar and her fire main whole has a bomb\'s fire out within half an hour', () => {
    expect(bombed(EMPTY, 1, 1800, each => each.damage.fire.every(fire => fire <= 0.05))).toBeGreaterThan(0.9)
  })

  it('with it full of armed aircraft has it alight from end to end within half an hour', () => {
    const alight = ({ model, damage }: Hull): boolean => model.compartments.every(c => c.kind !== 'hangar' || (damage.fire[c.index] as number) > 0.5)
    expect(bombed(FULL, 0, 1800, alight)).toBeGreaterThan(0.6)
  })

  it('whose petrol tanks are opened burns at once with petrol in the lines, explodes hours later with it shut off, and seldom with it purged', () => {
    const opened = (state: 'inUse' | 'purged' | 'secured'): { atOnce: number; exploded: number } => {
      let atOnce = 0
      const exploded = times(40, seed => {
        const each = hull('enterprise', seed)
        each.damage.fuel = { state, vapour: 0 }
        const tanks = each.model.compartments[each.model.systems.find(system => system.kind === 'aviationFuel')!.compartment] as Compartment
        openTanks({ state: each.state, world }, modelOf(world.data, 'enterprise')!.shipClass, each.model, each.damage, damageControlOf(world.data, 'unitedStates', TIME), tanks.section, 0, 1)
        if (each.damage.fire.some(fire => fire > 0.5)) atOnce++
        run(each, 12 * 3600, 60)
        return each.damage.log.some(entry => entry.text === 'Petrol vapour exploded.')
      })
      return { atOnce, exploded }
    }
    const [inUse, secured, purged] = [opened('inUse'), opened('secured'), opened('purged')]
    expect(inUse.atOnce).toBe(40)
    expect(secured.atOnce).toBe(0)
    expect(secured.exploded).toBeGreaterThan(20)
    expect(purged.exploded).toBeLessThan(16)
    // In use, the fire at the tanks finds the vapour in minutes, as Soryu's and Wasp's did.
    expect(inUse.exploded).toBeGreaterThan(30)
  })

  it('that arms on her flight deck has few of those weapons in a hangar fire', () => {
    const [below, onDeck] = [FULL, { ...FULL, onDeck: 30 }].map(readiness => {
      const each = hull('enterprise')
      applyBombHit({ state: each.state, world }, each.ship, { bombKg: 250, along: 0.5, level: false, aircraft: 1, readiness })
      return each.damage.ordnance
    })
    expect(below).toBe(30)
    expect(onDeck).toBe(4)
    const guttedBy = (onBoard: Partial<Readiness>): number => bombed({ ...FULL, fireLoad: 0.67, ...onBoard }, 1, 4 * 3600, each => gutted(each.model, each.damage))
    expect(guttedBy({ onDeck: 30 })).toBeLessThan(guttedBy({}) * 0.75)
  })

  it('burning in her hangar has the fire go down to her machinery less where there are hoses to cool the deck over it', () => {
    const reached = (main: 0 | 1): number => times(40, seed => {
      const each = hull('independence', seed)
      const from = each.model.compartments.find(c => c.kind === 'boilerRoom')!
      const above = from.neighbours.find(n => each.model.compartments[n]!.level === 'deck')!
      each.damage.fire[above] = 1
      for (const system of each.model.systems) if (system.kind === 'fireMain') each.damage.systems[system.index] = main
      for (const party of each.damage.parties) party.strength = 0
      run(each, 900)
      return each.model.compartments.some(c => c.level === 'hold' && each.damage.burnt[c.index]! > 0)
    })
    expect(reached(0)).toBeGreaterThan(8)
    expect(reached(1)).toBeLessThan(reached(0) * 0.6)
  })

  it('torpedoed with armed aircraft aboard has them to feed a fire from below', () => {
    const each = hull('wasp')
    applyTorpedoHit({ state: each.state, world }, each.ship, { along: 0.5, from: 'starboard', warheadKg: 405, readiness: FULL })
    expect(each.damage.hangarLoad).toBe(1)
    expect(each.damage.ordnance).toBe(30)
  })
})

describe('trim and holes', () => {
  it('a destroyer flooded solid over a quarter of her length forward trims by about nine feet, as Killen did', () => {
    const each = hull('fletcher')
    const forward = each.model.compartments.filter(c => c.level === 'hold' && c.section >= 1 && c.section <= 3)
    for (const c of forward) each.damage.flood[c.index] = c.floodableM3
    const { floodTons, trimM } = stability(each.model, each.damage)
    // Hers was some 700 tons.
    expect((trimM * 700) / floodTons).toBeGreaterThan(2)
    expect((trimM * 700) / floodTons).toBeLessThan(4.5)
  })

  it('a hole on the side a list lifts clear passes nothing', () => {
    const [low, high] = ['starboard', 'port'].map(side => {
      const each = hull('san-francisco')
      const c = deckOf(each.model, 6)
      holeSide(each.damage, c.index, 2, side as 'port' | 'starboard')
      each.damage.list = 15
      flow({ state: each.state, world }, each.ship, each.model, each.damage, NO_PUMPS, 60)
      return water(each, c)
    }) as [number, number]
    expect(low).toBeGreaterThan(high * 5)
  })
})

describe('the officer', () => {
  /** A cruiser listing 20 degrees without power, a destroyer by her, asked about once a minute for twenty minutes with her list growing by so much each time. */
  const asked = (growing: number, consort = true): string[] => {
    const each = hull('san-francisco')
    each.ship.conned = true
    if (consort) {
      each.state.ships.push({ id: 'farenholt', side: 'allies', fuelTons: 100, taskForceId: each.ship.taskForceId! })
      each.state.taskForces[0]!.shipIds.push('farenholt')
    }
    for (const system of each.model.systems) if (system.kind === 'generator' || system.kind === 'dieselGenerator') each.damage.systems[system.index] = 0
    const { shipClass } = modelOf(world.data, 'san-francisco')!
    const kinds = new Set<string>()
    for (let minute = 0; minute < 20; minute++) {
      each.state.time += 60
      each.damage.list = 20 + growing * minute
      officer({ state: each.state, world }, each.ship, shipClass, each.model, each.damage, condition(shipClass, each.model, each.damage), damageControlOf(world.data, 'unitedStates', TIME))
      for (const decision of each.damage.decisions) kinds.add(decision.kind)
    }
    return [...kinds]
  }

  it('floods a Japanese ship\'s wing spaces by sea valve with her power gone, and no other navy\'s', () => {
    const spaces = (navy: 'japan' | 'unitedStates'): number => {
      const each = hull('natori')
      each.ship.conned = true
      for (const system of each.model.systems) if (system.kind === 'generator' || system.kind === 'dieselGenerator') each.damage.systems[system.index] = 0
      const { shipClass } = modelOf(world.data, 'natori')!
      for (const c of each.model.compartments) if (c.side === 'starboard' && c.level === 'hold') each.damage.flood[c.index] = c.floodableM3
      each.damage.list = stability(each.model, each.damage).list
      const now = condition(shipClass, each.model, each.damage)
      expect(now.power).toBe(0)
      officer({ state: each.state, world }, each.ship, shipClass, each.model, each.damage, now, damageControlOf(world.data, navy, TIME))
      return each.damage.decisions.flatMap(decision => (decision.kind === 'counterFlood' ? decision.compartments : [])).filter(index => each.model.compartments[index]!.side === 'port').length
    }
    expect(spaces('japan')).toBeGreaterThan(0)
    expect(spaces('unitedStates')).toBe(0)
  })

  it('asks to take off all but a salvage party from a ship listing 20 degrees and steady, and does not give her up', () => {
    expect(asked(0)).toContain('salvageParty')
    expect(asked(0)).not.toContain('abandonShip')
    expect(asked(0, false)).not.toContain('salvageParty')
  })

  it('gives her up when her deck edge is under and she is still going over', () => {
    expect(asked(1)).toContain('abandonShip')
  })
})

describe('a ship caught unready', () => {
  it('floods faster than one closed up, and has her doors shut in five minutes', () => {
    const [ready, unready] = [0, 1e9].map(later => {
      const each = hull('kako')
      each.state.taskForces[0]!.readyAt = each.state.time + later
      applyTorpedoHit({ state: each.state, world }, each.ship, { along: 0.5, from: 'port', warheadKg: 237 })
      return each
    }) as [Hull, Hull]
    const open = deckOf(unready.model, 1).index
    expect(unready.damage.riddled[open]).toBeCloseTo(0.3)
    run(ready, 280)
    run(unready, 280)
    expect(unready.damage.floodTons).toBeGreaterThan(ready.damage.floodTons)
    run(unready, 60)
    expect(unready.damage.riddled[open]).toBe(0)
  })
})

describe('the repair bill', () => {
  /** Her days at a fleet base's yard, an hour after what was done to her. */
  const days = (each: Hull): number => {
    run(each, 3600)
    return repairDays(each.state, world, each.ship, 'pearl-harbor')
  }

  it('is over three months for one torpedo amidships, and longer for two', () => {
    const one = hull('portland')
    applyTorpedoHit({ state: one.state, world }, one.ship, { along: 0.6, from: 'port', warheadKg: 237 })
    const two = hull('portland')
    for (const along of [0.55, 0.62]) applyTorpedoHit({ state: two.state, world }, two.ship, { along, from: 'port', warheadKg: 237 })
    const bill = days(one)
    expect(bill).toBeGreaterThan(90)
    expect(days(two)).toBeGreaterThan(bill)
  })

  it('comes to the days two of the ships it was drawn from took, within a quarter', () => {
    const bill = (opened: number, drowned: number, more: Partial<ShipDamage> = {}): number => {
      const each = hull('new-orleans')
      return repairBill(each.model, Object.assign(each.damage, { opened, drowned: Array.from({ length: drowned }, (_, index) => index) }, more))
    }
    const laVallette = bill(2, 2)
    const houston = bill(6, 4, { girder: [{ atM: 90, loss: 0.7, holeM: 10 }] })
    expect(laVallette / 114).toBeGreaterThan(0.75)
    expect(laVallette / 114).toBeLessThan(1.25)
    expect(houston / 196).toBeGreaterThan(0.75)
    expect(houston / 196).toBeLessThan(1.25)
  })
})
