import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { carries } from '../data/lift.ts'
import type { Contact } from '../detect/contacts.ts'
import type { Look } from '../intel/looks.ts'
import { BUILDERS } from '../land/fields.ts'
import { classOf, rangeNmi } from '../logistics/fuel.ts'
import { dangersOf } from '../logistics/routing.ts'
import { menOf } from '../logistics/supply.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds, tick } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, bearingDegrees, destination, distanceNmi, samplePath } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { believedStrength, dayOfEstimates, raidIsOut, raidLearnt, raidStruck } from './estimate.ts'
import { weigh } from './risk.ts'
import { plannedFor } from './redeploy.ts'
import { LANDING_KNOTS, LANDING_STAY_SECONDS, aims, comesBySea, comingInTo, dayOfTheatre, expedition, fitShips, guardOf, hourOfMissions, hourOfWaitingLandings, menToHold, outfit, sail, spareMen, staffRunsOperations, strikingForce, weighPassage, troopshipsLostNear } from './theatre.ts'

const world = loadWorld()

/** The war on its first day with the air war left out, played from one side or with no player. */
function war(human?: 'allies' | 'japan'): SimState {
  const state = createWar(world, '1941-12-08', 4)
  state.squadrons = []
  for (const side of ['allies', 'japan'] as const) state.estimates[side].fields = {}
  if (human) state.human = human
  return state
}

const baseOf = (state: SimState, id: string) => state.bases.find(base => base.id === id)!
const missionsOf = (state: SimState, side: string): TaskForce[] => state.taskForces.filter(taskForce => taskForce.side === side && taskForce.mission !== undefined)

describe('the staff\'s aims', () => {
  it('are the bases the side took in history, still in the enemy\'s hands', () => {
    const state = war()
    const list = aims(state, world, 'japan')
    expect(list.length).toBeGreaterThan(5)
    for (const { base } of list) {
      expect(base.side).toBe('allies')
      expect(world.data.bases[base.id]!.owners.some((owner, index) => index > 0 && owner.side === 'japan')).toBe(true)
    }
    expect(list.map(each => each.base.id)).toContain('guam')
    // Nothing a year off is planned for yet.
    expect(list.map(each => each.base.id)).not.toContain('attu')
  })

  it('come in the order history took them', () => {
    const list = aims(war(), world, 'japan')
    for (let index = 1; index < list.length; index++) expect(list[index]!.due).toBeGreaterThanOrEqual(list[index - 1]!.due)
  })

  it('count a garrison from the formations on record there, each by its quality', () => {
    const state = war()
    // The lists don't know who had sailed or marched as the war opened: men aboard or on the road then still count where they were stationed.
    const sailed = [...state.taskForces.flatMap(taskForce => taskForce.cargo?.troops ?? []), ...state.bases.flatMap(base => base.ashore?.troops ?? []), ...state.marches.flatMap(march => march.troops)]
    for (const base of state.bases) {
      const estimate = believedStrength(state, world, base.side === 'japan' ? 'allies' : 'japan', base.id)
      const away = sailed.filter(each => world.data.groundUnits[each.unitId]!.stations.findLast(station => timeOfDate(station.from) <= state.startTime)?.base === base.id)
      expect(estimate).toBeLessThanOrEqual(menOf(base.garrison) + menOf(away))
    }
    const manila = state.bases.find(base => base.id === 'manila')!
    const estimate = believedStrength(state, world, 'japan', 'manila')
    expect(estimate).toBeGreaterThan(0)
    expect(estimate).toBeLessThan(menOf(manila.garrison))
  })
})

describe('the staff\'s operations', () => {
  it('are the other side\'s always, and the player\'s only when left to the staff', () => {
    const state = war('allies')
    expect(staffRunsOperations(state, 'japan')).toBe(true)
    expect(staffRunsOperations(state, 'allies')).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'SetStaff', what: 'operations', on: true })).toEqual({ ok: true })
    expect(staffRunsOperations(state, 'allies')).toBe(true)
  })

  it('launch landings with troops aboard on the first day, and leave the player\'s forces alone', () => {
    const state = war('allies')
    const before = state.taskForces.filter(taskForce => taskForce.side === 'allies').map(taskForce => ({ id: taskForce.id, route: taskForce.route.length }))
    dayOfTheatre(state, world)
    // Those already under way as the war opened are marked the staff's by its first tick.
    const landings = missionsOf(state, 'japan').filter(taskForce => taskForce.mission!.kind === 'invade' && !taskForce.opening)
    expect(landings.length).toBeGreaterThan(0)
    for (const taskForce of landings) {
      expect(menOf(taskForce.cargo?.troops ?? [])).toBeGreaterThan(0)
      expect(taskForce.staff).toBe(true)
      const mission = taskForce.mission as { base: string }
      expect(state.bases.find(base => base.id === mission.base)!.side).toBe('allies')
    }
    expect(missionsOf(state, 'allies')).toEqual([])
    expect(state.taskForces.filter(taskForce => taskForce.side === 'allies').map(taskForce => ({ id: taskForce.id, route: taskForce.route.length }))).toEqual(before)
  })

  it('send no more men than a base can spare, and enough for what each landing is thought to meet', () => {
    const state = war('allies')
    const held = new Map(state.bases.map(base => [base.id, menOf(base.garrison)]))
    dayOfTheatre(state, world)
    const bound = new Map<string, number>()
    for (const taskForce of missionsOf(state, 'japan')) {
      if (taskForce.mission!.kind !== 'invade' || taskForce.opening) continue
      const base = (taskForce.mission as { base: string }).base
      bound.set(base, (bound.get(base) ?? 0) + menOf(taskForce.cargo?.troops ?? []))
    }
    for (const [base, men] of bound) expect(men).toBeGreaterThanOrEqual(Math.max(800, believedStrength(state, world, 'japan', base)))
    for (const base of state.bases) expect(menOf(base.garrison)).toBeLessThanOrEqual(held.get(base.id)!)
  })

  it('mount a landing from several bases together where no one base has the men', () => {
    const state = war('allies')
    // Hong Kong alone is left to take, and long overdue, so the staff settles for the lesser odds: it is held by
    // more than any one base near it can send.
    state.time = timeOfDate('1942-02-01')
    for (const { base } of aims(state, world, 'japan')) if (base.id !== 'hong-kong') base.side = 'japan'
    // Nor is there a fight under way at Kota Bharu, which would have Hainan's men first.
    const samah = state.bases.find(base => base.id === 'samah')!
    samah.garrison.push(...state.bases.find(base => base.id === 'kota-bharu')!.ashore!.troops)
    for (const base of state.bases) delete base.ashore
    // Nor an army on the road from Canton, where no landing would be made.
    state.marches = []
    // Only Formosa and Hainan have troops, and Formosa one division: neither has enough alone.
    for (const base of state.bases) if (base.side === 'japan' && base.id !== 'takao' && base.id !== 'samah') base.garrison = []
    const takao = state.bases.find(base => base.id === 'takao')!
    takao.garrison = takao.garrison.filter(each => each.unitId === 'ija-48th-division')
    // The whole division, with the men it has at sea as the war opens.
    takao.garrison[0]!.men = world.data.groundUnits['ija-48th-division']!.men
    dayOfTheatre(state, world)
    const forces = missionsOf(state, 'japan').filter(taskForce => taskForce.mission!.kind === 'invade' && (taskForce.mission as { base: string }).base === 'hong-kong')
    expect(forces.length).toBeGreaterThan(0)
    const homes = new Set(forces.map(taskForce => (taskForce.mission as { home: string }).home))
    expect(homes.size).toBe(forces.length)
    expect(homes.size).toBeGreaterThan(1)
    // Each base keeps men to hold it.
    for (const home of homes) expect(menOf(state.bases.find(base => base.id === home)!.garrison)).toBeGreaterThan(0)
    expect(forces.reduce((sum, taskForce) => sum + menOf(taskForce.cargo?.troops ?? []), 0)).toBeGreaterThanOrEqual(14_000 * 1.5)
  })

  it('land a force that has reached its beach even while it is in action', () => {
    const state = war('allies')
    dayOfTheatre(state, world)
    const taskForce = missionsOf(state, 'japan').find(each => each.mission!.kind === 'invade')!
    const base = (taskForce.mission as { base: string }).base
    const at = world.data.bases[base]!.position
    taskForce.position = { lat: at.lat, lon: at.lon + 0.05 }
    state.engagements.push({ id: state.nextId++, taskForceIds: [taskForce.id], opened: state.time, at: { ...taskForce.position } })
    hourOfMissions(state, world)
    expect(taskForce.landing).toEqual({ base })
    // One still on its way is left to the battle.
    const other = missionsOf(state, 'japan').find(each => each.mission!.kind === 'invade' && each !== taskForce)!
    const route = other.route.length
    state.engagements.push({ id: state.nextId++, taskForceIds: [other.id], opened: state.time, at: { ...other.position } })
    hourOfMissions(state, world)
    expect(other.landing).toBeUndefined()
    expect(other.route.length).toBe(route)
  })

  it('take a landing force home once it has put everything ashore, with the fight still on', () => {
    const state = war('allies')
    dayOfTheatre(state, world)
    const taskForce = missionsOf(state, 'japan').find(each => each.mission!.kind === 'invade')!
    const mission = taskForce.mission as { base: string; home: string }
    const base = state.bases.find(each => each.id === mission.base)!
    const at = world.data.bases[base.id]!.position
    taskForce.position = { lat: at.lat, lon: at.lon + 0.05 }
    taskForce.route = []
    // Its men are ashore and fighting, its stores landed.
    base.ashore = { side: 'japan', troops: taskForce.cargo!.troops, since: state.time, suppliesTons: 100 }
    taskForce.cargo = { ...taskForce.cargo!, troops: [], suppliesTons: 0 }
    hourOfMissions(state, world)
    expect(taskForce.mission).toEqual({ kind: 'retire', base: mission.home })
  })

  it('send escorts from a port nearby to join a landing force that sailed with no warship', () => {
    const state = war('allies')
    dayOfTheatre(state, world)
    const group = missionsOf(state, 'japan').find(each => each.mission!.kind === 'escort')!
    expect(group).toBeDefined()
    const charge = state.taskForces.find(each => each.id === (group.mission as { taskForceId: number }).taskForceId)!
    expect(['invade', 'reinforce']).toContain(charge.mission!.kind)
    const before = charge.shipIds.length
    const escorts = [...group.shipIds]
    // Close up with their charge, they join it.
    group.position = { lat: charge.position.lat, lon: charge.position.lon + 0.1 }
    hourOfMissions(state, world)
    expect(state.taskForces).not.toContain(group)
    expect(charge.shipIds).toHaveLength(before + escorts.length)
    for (const id of escorts) expect(state.ships.find(ship => ship.id === id)!.taskForceId).toBe(charge.id)
  })

  it('send a landing force\'s escorts home if it is gone before they reach it', () => {
    const state = war('allies')
    dayOfTheatre(state, world)
    const group = missionsOf(state, 'japan').find(each => each.mission!.kind === 'escort')!
    const mission = group.mission as { taskForceId: number; home: string }
    state.taskForces.find(each => each.id === mission.taskForceId)!.mission = { kind: 'retire', base: mission.home }
    hourOfMissions(state, world)
    expect(group.mission).toEqual({ kind: 'retire', base: mission.home })
  })

  it('tell the player what the staff has ordered for their own side, as the staff\'s', () => {
    const state = war('japan')
    state.staff.operations = true
    dayOfTheatre(state, world)
    const orders = state.messages.filter(message => message.kind === 'staffOrder')
    expect(orders.length).toBeGreaterThan(0)
    for (const message of orders) {
      expect(message.side).toBe('japan')
      expect(message.staff).toBe(true)
    }
  })

  it('take bases over the first fortnight with nobody playing', () => {
    const state = war()
    const japanese = state.bases.filter(base => base.side === 'japan').length
    advanceSeconds(state, world, 14 * SECONDS_PER_DAY)
    expect(state.bases.filter(base => base.side === 'japan').length).toBeGreaterThan(japanese)
    // Forces that have done come home: none lies stopped at sea with a mission and nowhere to go, unless its cargo is going ashore, once the hour's
    // orders are out to those the day's planning has just taken in. One that this hour's orders turn for home gets its course in the next.
    hourOfMissions(state, world)
    const retiring = new Set(state.taskForces.flatMap(taskForce => (taskForce.mission?.kind === 'retire' ? [taskForce.id] : [])))
    expect(retiring.size).toBeGreaterThan(0)
    hourOfMissions(state, world)
    for (const taskForce of state.taskForces) if (retiring.has(taskForce.id) && taskForce.mission?.kind === 'retire' && !taskForce.outOfFuel) expect(taskForce.route.length + (state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id)) || taskForce.unloading ? 1 : 0)).toBeGreaterThan(0)
  }, 120_000)
})

describe('a landing that wants more men than there are', () => {
  /** Japan with Manila to take, and lesser places due after it, and so many men at Formosa and none elsewhere. */
  const short = (day: string, men: number, more: string[] = []): SimState => {
    const state = war('allies')
    state.time = timeOfDate(day)
    for (const { base } of aims(state, world, 'japan')) if (base.id !== 'manila' && !more.includes(base.id)) base.side = 'japan'
    for (const base of state.bases) {
      delete base.ashore
      if (base.side === 'japan') base.garrison = []
    }
    state.taskForces = state.taskForces.filter(each => each.side !== 'japan')
    state.estimates.japan.groups = []
    state.estimates.japan.garrisons.manila = { men: 20_000, quality: 1, asOf: state.time, from: 'record' }
    // Of a division the plan has nowhere else to be, so that all of them can go.
    baseOf(state, 'takao').garrison = [{ unitId: 'ija-21st-division', men }]
    return state
  }
  const sentTo = (state: SimState, id: string): number => missionsOf(state, 'japan').filter(each => each.mission!.kind === 'invade' && (each.mission as { base: string }).base === id).reduce((sum, each) => sum + menOf(each.cargo?.troops ?? []), 0)
  const planOf = (state: SimState) => state.plans.find(plan => plan.side === 'japan' && plan.kind === 'landing' && plan.base === 'manila')

  it('waits until its day, saying so, and from then on goes with what can be had at the lesser odds', () => {
    // Twice what is believed there: fewer than are wanted, and more than are enough.
    const before = short('1941-12-28', 41_000)
    dayOfTheatre(before, world)
    expect(sentTo(before, 'manila')).toBe(0)
    expect(planOf(before)).toMatchObject({ standing: 'held' })
    expect(planOf(before)!.why).toContain('Waiting for men')
    const after = short('1942-01-03', 41_000)
    dayOfTheatre(after, world)
    expect(sentTo(after, 'manila')).toBeGreaterThanOrEqual(30_000)
    const few = short('1942-01-03', 25_000)
    dayOfTheatre(few, world)
    expect(sentTo(few, 'manila')).toBe(0)
  })

  it('waits in port for the dark, where only the hours of daylight hold it', () => {
    const state = short('1942-01-03', 60_000)
    const squadron = createWar(world, '1941-12-08', 4).squadrons[0]!
    state.squadrons = [{ ...squadron, side: 'japan', aircraft: 'a6m2', strength: 60, home: { baseId: 'takao' } }]
    state.estimates.japan.fields = { manila: { aircraft: 40, asOf: state.time } }
    dayOfTheatre(state, world)
    const plan = planOf(state)!
    expect(plan).toMatchObject({ standing: 'held' })
    expect(plan.sails).toBeGreaterThan(state.time)
    expect(plan.sails! - state.time).toBeLessThan(SECONDS_PER_DAY)
    state.time = plan.sails! - 3600
    hourOfWaitingLandings(state, world)
    expect(sentTo(state, 'manila')).toBe(0)
    state.time += 3600
    hourOfWaitingLandings(state, world)
    expect(sentTo(state, 'manila')).toBeGreaterThanOrEqual(30_000)
    expect(planOf(state)).toMatchObject({ standing: 'ordered' })
    expect(plan.sails).toBeUndefined()
  })

  it('keeps the men it could go with from what is due after it, and no more than those', () => {
    const lesser = (men: number): number => {
      const state = short('1942-01-01', men, ['tarakan'])
      dayOfTheatre(state, world)
      expect(sentTo(state, 'manila')).toBe(0)
      return sentTo(state, 'tarakan')
    }
    expect(lesser(32_000)).toBe(0)
    // Too few for Manila in any case: they are not kept idle.
    expect(lesser(20_000)).toBeGreaterThan(0)
  })
})

describe('the men to hold what is taken', () => {
  it('are for what the enemy is believed able to bring back in a week: by convoy, or by night alone where aircraft would sink it', () => {
    const state = createWar(world, '1942-06-08', 1)
    const target = state.bases.find(base => base.id === 'guadalcanal')!
    const believe = (men: number): void => {
      state.estimates.allies.garrisons.rabaul = { men, quality: 1, asOf: state.time, from: 'fought' }
    }
    for (const base of state.bases) if (base.side === 'japan') state.estimates.allies.garrisons[base.id] = { men: 0, quality: 1, asOf: state.time, from: 'fought' }
    state.squadrons = state.squadrons.filter(each => each.side === 'japan')
    believe(4000)
    // Three quarters of them could come, and would want half as many again as they met.
    expect(menToHold(state, world, 'allies', target)).toBe(2000)
    // The true garrison makes no odds.
    state.bases.find(base => base.id === 'rabaul')!.garrison = []
    expect(menToHold(state, world, 'allies', target)).toBe(2000)
    // However many he has, no more came in a week than the record has.
    believe(40_000)
    expect(menToHold(state, world, 'allies', target)).toBe(3334)
    // From Truk, 1,150 miles off, only a convoy could: none does where it would be sunk.
    believe(0)
    state.estimates.allies.garrisons.truk = { men: 4000, quality: 1, asOf: state.time, from: 'fought' }
    expect(menToHold(state, world, 'allies', target)).toBe(2000)
    const bombers = structuredClone(createWar(world, '1942-06-08', 1).squadrons.find(each => each.side === 'allies' && each.aircraft === 'sbd-3')!)
    state.squadrons.push({ ...bombers, home: { baseId: 'tulagi' }, strength: 24 })
    expect(menToHold(state, world, 'allies', target)).toBe(0)
    believe(4000)
    expect(menToHold(state, world, 'allies', target)).toBe(2000)
  })

  it('on Guadalcanal are the 1st Marine Division, brought by troopships sent to it in time', () => {
    const state = createWar(world, '1942-06-08', 4)
    state.time = timeOfDate('1942-07-28')
    const wellington = baseOf(state, 'wellington')
    wellington.garrison = [{ unitId: '1st-marine-division', men: 15_000 }]
    expect([...plannedFor(state, world, 'allies', 'guadalcanal')]).toEqual(['1st-marine-division'])
    // The ships are at Sydney: they are sent for the division, though it lies further from Guadalcanal than a landing's staging bases.
    for (const base of state.bases) if (base.side === 'allies') base.shipping = {}
    baseOf(state, 'sydney').shipping = { 'attack-transport': 15 }
    // No field waits for builders, who would have the ships first.
    for (const base of state.bases) if (base.side === 'allies') for (const field of base.fields ?? []) field.open = true
    Object.assign(state.estimates.allies, { fields: {}, groups: [] })
    state.contests = []
    dayOfTheatre(state, world)
    expect(state.taskForces.filter(each => each.side === 'allies' && each.name === 'Transports for Wellington')).toHaveLength(1)
  })
})

describe('the garrison of a place won from the enemy', () => {
  /** Guadalcanal the Allies' for half a year, with a division there, and so many men believed at Rabaul. */
  const won = (rabaul = 4000): { state: SimState; base: SimState['bases'][number] } => {
    const state = createWar(world, '1942-06-08', 1)
    state.squadrons = []
    for (const base of state.bases) if (base.side === 'japan') state.estimates.allies.garrisons[base.id] = { men: base.id === 'rabaul' ? rabaul : 0, quality: 1, asOf: state.time, from: 'fought' }
    const base = baseOf(state, 'guadalcanal')
    const taken = state.time - 180 * SECONDS_PER_DAY
    Object.assign(base, { side: 'allies', taken, lostAt: { japan: taken }, garrison: [{ unitId: '1st-marine-division', men: 15_000 }] })
    for (const each of state.bases) if (each !== base) for (const side of ['allies', 'japan'] as const) if (each.lostAt?.[side] !== undefined) delete each.lostAt[side]
    for (const field of base.fields ?? []) field.open = true
    return { state, base }
  }
  const landed = (state: SimState, id: string, side: 'allies' | 'japan'): void => {
    baseOf(state, id).lostAt = { [side]: state.time - 200 * SECONDS_PER_DAY }
  }

  it('stays for as long as he could come back, once he has shown that he comes', () => {
    const { state, base } = won()
    const before = spareMen(state, world, base)
    expect(comesBySea(state, world, 'allies', world.data.bases.guadalcanal!.position)).toBe(false)
    expect(guardOf(state, world, base)).toBe(0)
    landed(state, 'tulagi', 'allies')
    state.time += 3600
    expect(comesBySea(state, world, 'allies', world.data.bases.guadalcanal!.position)).toBe(true)
    expect(guardOf(state, world, base)).toBe(2000)
    expect(spareMen(state, world, base)).toBeLessThanOrEqual(13_000)
    expect(spareMen(state, world, base)).toBeLessThanOrEqual(before)
    // A fight in hand has half of them, but not at the next island, nor where the place was only just taken.
    expect(guardOf(state, world, base, 'munda')).toBe(1000)
    expect(guardOf(state, world, base, 'tulagi')).toBe(2000)
    base.taken = state.time - 30 * SECONDS_PER_DAY
    expect(guardOf(state, world, base, 'munda')).toBe(2000)
    // One never his needs none.
    delete base.lostAt
    expect(guardOf(state, world, base)).toBe(0)
  })

  it('is left behind by a formation the plan has for elsewhere', () => {
    const { state, base } = won()
    landed(state, 'tulagi', 'allies')
    base.shipping = { 'attack-transport': 20 }
    base.suppliesTons = 50_000
    const going = expedition(state, world, base, 'munda', 10_000, 'invade', false, new Set(['1st-marine-division']))
    expect(menOf(going?.units ?? [])).toBe(13_000)
    expect(menOf(going?.stay ?? [])).toBe(2000)
  })

  it('is sent to one left bare', () => {
    const { state, base } = won()
    landed(state, 'tulagi', 'allies')
    base.garrison = []
    Object.assign(state.estimates.allies, { fields: {}, groups: [] })
    state.contests = []
    const from = baseOf(state, 'espiritu-santo')
    Object.assign(from, { side: 'allies', suppliesTons: 50_000, shipping: { 'attack-transport': 4 }, garrison: [{ unitId: 'efate-garrison-24th-infantry-regiment', men: 5000 }] })
    dayOfTheatre(state, world)
    const sent = state.taskForces.filter(each => each.side === 'allies' && each.mission?.kind === 'reinforce' && each.mission.base === 'guadalcanal')
    expect(sent.reduce((sum, each) => sum + menOf(each.cargo?.troops ?? []), 0)).toBeGreaterThanOrEqual(500)
  })
})

describe('a landing on a place the enemy holds', () => {
  const regulars = Object.entries(world.data.groundUnits).filter(([, unit]) => unit.navy === 'japan' && unit.quality === undefined && (unit.men ?? 0) < 10_000).map(([id]) => id)
  /** Lae the enemy's since so many days ago, with so many men believed there, and Japan's at Rabaul with ships for them. */
  const against = (daysAgo: number, men: readonly number[] = [5000], destroyers = 2): SimState => {
    const state = createWar(world, '1942-06-08', 1)
    state.time = timeOfDate('1943-06-01')
    state.squadrons = []
    state.taskForces = []
    state.contests = []
    Object.assign(state.estimates.japan, { fields: {}, groups: [] })
    for (const base of state.bases) {
      delete base.lostAt
      state.estimates.japan.garrisons[base.id] = { men: base.id === 'lae' ? 400 : base.id === 'port-moresby' ? 4000 : 0, quality: 1, asOf: state.time, from: 'fought' }
      if (base.side === 'japan') Object.assign(base, { garrison: [], shipping: {} })
    }
    const kept = state.ships.filter(ship => ship.side === 'japan' && !ship.sunk && classOf(world.data, ship.id)?.type === 'destroyer').slice(0, destroyers)
    state.ships = state.ships.filter(ship => ship.side !== 'japan' || kept.includes(ship))
    kept.forEach(ship => {
      for (const each of ['damage', 'elsewhere', 'laidUp', 'taskForceId', 'withdraw'] as const) delete ship[each]
      Object.assign(ship, { base: 'rabaul', fuelTons: 400 })
    })
    const lost = state.time - daysAgo * SECONDS_PER_DAY
    Object.assign(baseOf(state, 'lae'), { side: 'allies', taken: lost, lostAt: { japan: lost }, garrison: [] })
    Object.assign(baseOf(state, 'rabaul'), { suppliesTons: 50_000, oilTons: 50_000, shipping: { 'japanese-transport': 10 }, garrison: men.map((each, index) => ({ unitId: regulars[index]!, men: each })) })
    return state
  }
  const landing = (state: SimState): number => {
    dayOfTheatre(state, world)
    return missionsOf(state, 'japan').filter(each => each.mission!.kind === 'invade' && (each.mission as { base: string }).base === 'lae').reduce((sum, each) => sum + menOf(each.cargo?.troops ?? []), 0)
  }

  it('under his aircraft goes with an escort or not at all', () => {
    /** Twenty aircraft believed at Lae, and enough fighters at Rabaul to cover a landing there. */
    const underAir = (destroyers: number): SimState => {
      const state = against(10, [5000], destroyers)
      state.estimates.japan.fields = { lae: { aircraft: 20, asOf: state.time } }
      const squadron = createWar(world, '1942-06-08', 1).squadrons.find(each => each.side === 'japan')!
      state.squadrons = [{ ...squadron, aircraft: 'a6m2', strength: 40, home: { baseId: 'rabaul' } }]
      return state
    }
    expect(landing(underAir(2))).toBeGreaterThan(0)
    expect(landing(against(10, [5000], 0))).toBeGreaterThan(0)
    const bare = underAir(0)
    expect(landing(bare)).toBe(0)
    expect(bare.plans.find(plan => plan.kind === 'landing' && plan.base === 'lae')?.why).toContain('without an escort')
  })

  it('needs fighters over it for half of what flies there', () => {
    const covered = (fighters: number): SimState => {
      const state = against(10)
      state.estimates.japan.fields = { lae: { aircraft: 100, asOf: state.time } }
      const squadron = createWar(world, '1942-06-08', 1).squadrons.find(each => each.side === 'japan')!
      state.squadrons = [{ ...squadron, aircraft: 'a6m2', strength: fighters, home: { baseId: 'rabaul' } }]
      return state
    }
    expect(landing(covered(40))).toBe(0)
    expect(landing(covered(60))).toBeGreaterThan(0)
  })

  it('that it took long ago is in strength to keep the place', () => {
    const few = [850, 850, 1000]
    expect(landing(against(10, few))).toBeGreaterThan(0)
    expect(landing(against(200, few))).toBe(0)
    expect(landing(against(200))).toBeGreaterThanOrEqual(2000)
  })

  it('does not go where as many troopships were lost lately as it would sail in', () => {
    const state = against(10)
    for (let index = 0; index < 8; index++) state.ships.push({ id: `japanese-transport~${900_000 + index}`, side: 'japan', fuelTons: 0, sunk: { time: state.time - SECONDS_PER_DAY, position: { ...world.data.bases.lae!.position }, how: 'bombs' } })
    expect(landing(state)).toBe(0)
    expect(state.plans.find(plan => plan.kind === 'landing' && plan.base === 'lae')?.why).toContain('troopships were lost')
  })
})

describe('what a landing costs', () => {
  const sunkOff = (state: SimState, count: number, daysAgo: number): void => {
    for (let index = 0; index < count; index++) state.ships.push({ id: `japanese-transport~${900_000 + index + daysAgo * 100}`, side: 'japan', fuelTons: 0, sunk: { time: state.time - daysAgo * SECONDS_PER_DAY, position: { ...world.data.bases.lae!.position }, how: 'bombs' } })
  }

  it('is learnt from the troopships lost there, for less the longer ago', () => {
    const state = createWar(world, '1942-06-08', 1)
    const lost = () => troopshipsLostNear(state, world, 'japan', world.data.bases.lae!.position)
    expect(lost()).toBe(0)
    sunkOff(state, 4, 0)
    expect(lost()).toBe(4)
    expect(troopshipsLostNear(state, world, 'allies', world.data.bases.lae!.position)).toBe(0)
    expect(troopshipsLostNear(state, world, 'japan', world.data.bases.kwajalein!.position)).toBe(0)
    state.time += 60 * SECONDS_PER_DAY
    expect(lost()).toBeCloseTo(2, 1)
    state.time += 60 * SECONDS_PER_DAY
    expect(lost()).toBe(0)
  })
})

describe('the men building a field', () => {
  it('are left to finish it: an anchorage gives up the rest and no more', () => {
    const state = createWar(world, '1942-06-08', 1)
    const base = state.bases.find(each => each.id === 'wallis-island')!
    const unitId = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.navy === 'unitedStates')!
    base.garrison = [{ unitId, men: 2700 }]
    // The work begins in September: until it is near, all of them are to be had, as at any anchorage.
    expect(spareMen(state, world, base)).toBe(2700)
    state.time = timeOfDate('1942-09-20')
    expect(spareMen(state, world, base)).toBe(2700 - BUILDERS)
    for (const field of base.fields!) field.open = true
    expect(spareMen(state, world, base)).toBe(2700)
  })
  it('stay too at a lagoon that is to be a port, which is not left empty', () => {
    const state = createWar(world, '1942-06-08', 1)
    state.time = timeOfDate('1944-02-02')
    const base = state.bases.find(each => each.id === 'majuro')!
    const unitId = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.navy === 'unitedStates')!
    Object.assign(base, { side: 'allies', taken: timeOfDate('1944-01-31'), garrison: [{ unitId, men: 2700 }] })
    for (const field of base.fields!) field.open = true
    const kept = 2700 - spareMen(state, world, base)
    expect(kept).toBeGreaterThan(0)
    // It is a port now, and keeps as many.
    state.time = timeOfDate('1944-03-01')
    expect(2700 - spareMen(state, world, base)).toBe(kept)
  })

})

describe('the men who took a base', () => {
  it('can go on from it while its old garrison holds out inland, all but those hunting it', () => {
    const state = createWar(world, '1941-12-08', 1)
    const base = state.bases.find(each => each.id === 'takao')!
    const regulars = Object.keys(world.data.groundUnits).filter(id => world.data.groundUnits[id]!.navy === 'japan' && world.data.groundUnits[id]!.quality === undefined).slice(0, 10)
    const beaten = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.navy === 'unitedStates' && world.data.groundUnits[id]!.quality === undefined)!
    base.garrison = regulars.map(unitId => ({ unitId, men: 3000 }))
    base.ashore = { side: 'allies', troops: [{ unitId: beaten, men: 4000 }], since: state.time, suppliesTons: 0 }
    expect(expedition(state, world, base, 'aparri', 5000, 'invade')).toBeUndefined()
    base.ashore.fellBack = true
    // Their staff has had two weeks to count them.
    for (let day = 0; day < 14; day++) dayOfEstimates(state, world)
    expect(expedition(state, world, base, 'aparri', 5000, 'invade')?.strength).toBeGreaterThanOrEqual(5000)
    const spare = spareMen(state, world, base)
    expect(spare).toBeGreaterThan(5000)
    // Nor do formations the plan has for the place go if too few would be left to hunt them.
    const going = expedition(state, world, base, 'aparri', 5000, 'invade', false, new Set(regulars))
    expect(menOf(going?.units ?? [])).toBeGreaterThanOrEqual(5000)
    expect(menOf(going?.units ?? [])).toBeLessThanOrEqual(spare)
    // Fewer than can be spared with nobody in the hills.
    delete base.ashore
    expect(spareMen(state, world, base)).toBeGreaterThan(spare)
  })
})

describe('a base the enemy landed on lately', () => {
  it('keeps the men to meet him again, while he has men in reach to come with', () => {
    const state = war()
    const base = baseOf(state, 'lingayen')
    base.side = 'japan'
    delete base.ashore
    base.garrison = [{ unitId: 'ija-48th-division', men: 15_000 }]
    const spare = (landed: boolean, atManila: number): number => {
      state.estimates.japan.garrisons = {}
      for (const each of state.bases) if (each.side === 'allies') state.estimates.japan.garrisons[each.id] = { men: each.id === 'manila' ? atManila : 0, quality: 1, asOf: state.time, from: 'record' }
      if (landed) base.landedOn = state.time - SECONDS_PER_DAY
      else delete base.landedOn
      return spareMen(state, world, base)
    }
    expect(spare(true, 40_000)).toBeLessThanOrEqual(0)
    expect(spare(true, 10_000)).toBeLessThan(spare(false, 10_000))
    // Once Manila is empty nobody is left to come: a landing long beaten holds nobody there.
    expect(spare(true, 0)).toBe(spare(false, 0))
    expect(spare(true, 0)).toBeGreaterThan(10_000)
  })
})

describe('a landing\'s covering forces', () => {
  it('are more than one where the first is not enough for what the landing may meet', () => {
    const covers = (battleships: number): number => {
      const state = war('allies')
      state.estimates.japan.groups = battleships === 0 ? [] : [{ at: { ...world.data.bases.singapore!.position }, baseId: 'singapore', types: { battleship: battleships }, asOf: state.time, from: 'list' }]
      // Cruisers in two ports within reach of Kota Bharu, and nothing heavier.
      const cruisers = state.ships.filter(ship => ship.side === 'japan' && !ship.elsewhere && !ship.sunk && classOf(world.data, ship.id)?.type === 'heavyCruiser').slice(0, 8)
      const destroyers = state.ships.filter(ship => ship.side === 'japan' && !ship.elsewhere && !ship.sunk && classOf(world.data, ship.id)?.type === 'destroyer').slice(0, 30)
      for (const taskForce of state.taskForces) if (taskForce.side === 'japan') taskForce.shipIds = []
      state.taskForces = state.taskForces.filter(taskForce => taskForce.side !== 'japan')
      for (const ship of state.ships) if (ship.side === 'japan') {
        delete ship.taskForceId
        delete ship.base
      }
      for (const [index, ship] of [...cruisers, ...destroyers].entries()) Object.assign(ship, { base: index % 2 === 0 ? 'cam-ranh-bay' : 'saigon', fuelTons: classOf(world.data, ship.id)!.fuel.tons })
      dayOfTheatre(state, world)
      return missionsOf(state, 'japan').filter(each => each.mission!.kind === 'cover' && (each.mission as { base: string }).base === 'kota-bharu').length
    }
    expect(covers(0)).toBe(1)
    expect(covers(4)).toBe(2)
  })
  it('go with the carriers they were weighed with, or not at all', () => {
    for (const destroyers of [6, 10, 14, 18]) {
      const state = war('allies')
      state.estimates.japan.groups = [{ at: { ...world.data.bases.singapore!.position }, baseId: 'singapore', types: { battleship: 4 }, asOf: state.time, from: 'list' }]
      const lying = (type: string, count: number) => state.ships.filter(ship => ship.side === 'japan' && !ship.elsewhere && !ship.sunk && classOf(world.data, ship.id)?.type === type).slice(0, count)
      const ships = [...lying('fleetCarrier', 2), ...lying('heavyCruiser', 6), ...lying('destroyer', destroyers)]
      state.taskForces = state.taskForces.filter(taskForce => taskForce.side !== 'japan')
      for (const ship of state.ships) if (ship.side === 'japan') {
        delete ship.taskForceId
        delete ship.base
      }
      for (const ship of ships) Object.assign(ship, { base: 'cam-ranh-bay', fuelTons: classOf(world.data, ship.id)!.fuel.tons })
      state.squadrons = createWar(world, '1941-12-08', 4).squadrons.filter(squadron => 'shipId' in squadron.home && ships.some(ship => ship.id === (squadron.home as { shipId: string }).shipId))
      dayOfTheatre(state, world)
      const plan = state.plans.find(each => each.side === 'japan' && each.base === 'kota-bharu' && each.kind === 'landing')
      const carriers = missionsOf(state, 'japan').filter(each => each.mission!.kind === 'raid' && (each.mission as { base: string }).base === 'kota-bharu')
      // What it was weighed with is what sails: no landing goes on the strength of carriers that stay in port.
      if (plan?.standing === 'ordered') expect(carriers.length > 0, `${destroyers} destroyers`).toBe(plan.why.includes('two carriers'))
      if (destroyers === 18) expect([plan?.standing, carriers.length]).toEqual(['ordered', 1])
    }
  })
})

describe('the way a force goes', () => {
  it('is round the enemy\'s fields for carriers on a raid and for a covering force, and the shortest for one after a contact', () => {
    const state = war()
    state.estimates.japan.fields = { manila: { aircraft: 35, asOf: state.time } }
    state.estimates.japan.dangers = dangersOf(state, world, 'japan').dangers
    state.estimates.japan.covers = []
    const [manila, kure, kuching] = (['manila', 'kure', 'kuching'] as const).map(id => world.data.bases[id]!.position)
    const nearest = (mission: TaskForce['mission']): number => {
      const taskForce = { ...structuredClone(state.taskForces.find(each => each.side === 'japan')!), position: { ...kure! }, route: [], mission: mission! }
      expect(sail(state, world, taskForce, kuching!, 'kure', 18)).toBe(true)
      return Math.min(...taskForce.route.flatMap((point, index) => samplePath(taskForce.route[index - 1] ?? kure!, point, 20)).map(point => distanceNmi(point, manila!)))
    }
    const straight = nearest({ kind: 'intercept', contactId: 1, home: 'kure' })
    expect(straight).toBeLessThan(200)
    for (const kind of ['cover', 'raid'] as const) expect(nearest({ kind, base: 'kuching', home: 'kure', until: state.time + SECONDS_PER_DAY })).toBeGreaterThan(straight + 200)
  })
})

describe('a force on station', () => {
  /** Japanese destroyers alone at sea off Wake, on a mission from Kwajalein, for so many hours; the speed they made and how far off they were each hour. */
  const lie = (mission: NonNullable<TaskForce['mission']>, nmi: number, hours: number, each?: (state: SimState, taskForce: TaskForce, hour: number) => void): { knots: number[]; off: number[]; force: TaskForce } => {
    const state = war()
    const [wake, kwajalein] = [world.data.bases.wake!.position, world.data.bases.kwajalein!.position]
    const force = state.taskForces.find(taskForce => taskForce.side === 'japan' && taskForce.shipIds.length > 1 && taskForce.shipIds.every(id => classOf(world.data, id)?.type === 'destroyer'))
      ?? state.taskForces.find(taskForce => taskForce.side === 'japan' && taskForce.shipIds.some(id => classOf(world.data, id)?.type === 'destroyer'))!
    Object.assign(force, { position: destination(wake, bearingDegrees(wake, kwajalein), nmi), route: [], mission, staff: true })
    delete force.cargo
    for (const id of force.shipIds) state.ships.find(ship => ship.id === id)!.fuelTons = classOf(world.data, id)!.fuel.tons
    state.taskForces = [force]
    const [knots, off]: [number[], number[]] = [[], []]
    for (let hour = 0; hour < hours; hour++) {
      each?.(state, force, hour)
      hourOfMissions(state, world)
      for (let minute = 0; minute < 60; minute++) {
        advanceSeconds(state, world, 60)
        knots.push(force.route.length > 0 ? force.speedKnots : 0)
      }
      off.push(distanceNmi(force.position, wake))
    }
    return { knots, off, force }
  }

  it('is never stopped, and keeps to its distance', () => {
    const { knots, off, force } = lie({ kind: 'raid', base: 'wake', home: 'kwajalein' }, 170, 24)
    expect(force.mission?.kind).toBe('raid')
    expect(Math.min(...knots)).toBeGreaterThanOrEqual(10)
    for (const nmi of off) expect(Math.abs(nmi - 170)).toBeLessThan(16)
  })
})

describe('troopships', () => {
  /** Efate wants men to build its strip; the only men are a division at one port, and the only troopships at another. */
  function building(): SimState {
    const state = createWar(world, '1942-06-08', 4)
    state.taskForces = []
    state.contests = []
    state.estimates.allies.groups = []
    state.estimates.allies.fields = {}
    for (const base of state.bases) {
      if (base.side !== 'allies') continue
      base.shipping = {}
      base.garrison = []
      for (const field of base.fields ?? []) field.open = true
      delete base.landedOn
      delete base.taken
      delete base.ashore
    }
    for (const field of baseOf(state, 'efate').fields!) field.open = false
    baseOf(state, 'noumea').garrison = [{ unitId: 'us-1st-marine-division', men: 14_000 }]
    baseOf(state, 'auckland').shipping = { 'attack-transport': 4 }
    return state
  }

  it('are brought to where a party of builders would come from', () => {
    const state = building()
    dayOfTheatre(state, world)
    expect(state.taskForces.filter(each => each.side === 'allies' && each.name === 'Transports for Nouméa').map(each => each.mission)).toEqual([{ kind: 'retire', base: 'noumea' }])
  })

  it('go with an escort where the port they leave has one', () => {
    const state = building()
    const lying = state.ships.filter(ship => ship.side === 'allies' && world.data.ships[ship.id] && classOf(world.data, ship.id)!.type === 'destroyer' && !ship.sunk && !ship.elsewhere).slice(0, 5)
    for (const ship of lying) {
      delete ship.taskForceId
      delete ship.laidUp
      delete ship.damage
      ship.base = 'auckland'
      ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
    }
    dayOfTheatre(state, world)
    const [ferry] = state.taskForces.filter(each => each.side === 'allies' && each.name === 'Transports for Nouméa')
    expect(ferry?.shipIds.filter(id => lying.some(ship => ship.id === id))).toHaveLength(3)
  })

  it('leave a port his aircraft reach by day, though the way out of it is as long under them', () => {
    const ferries = (fields: SimState['estimates']['allies']['fields']): number => {
      const state = building()
      baseOf(state, 'auckland').shipping = {}
      baseOf(state, 'lae').side = 'allies'
      baseOf(state, 'lae').shipping = { 'attack-transport': 4 }
      baseOf(state, 'rabaul').side = 'japan'
      state.estimates.allies.fields = Object.fromEntries(Object.entries(fields).map(([id, field]) => [id, { ...field, asOf: state.time }]))
      state.squadrons = []
      dayOfTheatre(state, world)
      return state.taskForces.filter(each => each.side === 'allies' && each.name === 'Transports for Nouméa').length
    }
    const strikers = { aircraft: 40, asOf: 0, reachNmi: 690 }
    expect(ferries({ gasmata: { aircraft: 40, asOf: 0, strikers } })).toBe(1)
  })

  it('that are cargo ships carry men between the side\'s own ports, and to no enemy beach', () => {
    const state = building()
    const port = baseOf(state, 'noumea')
    port.shipping = { 'liberty-ship': 6 }
    expect(menOf(expedition(state, world, port, 'efate', 2000, 'reinforce')!.units)).toBeGreaterThanOrEqual(2000)
    expect(expedition(state, world, port, 'tulagi', 2000, 'invade')).toBeUndefined()
  })

  it('stay where they are while heavy enemy ships are believed off where they would go', () => {
    const state = building()
    state.estimates.allies.groups = [{ at: { ...world.data.bases.noumea!.position }, types: { heavyCruiser: 4 }, asOf: state.time, from: 'contact' }]
    dayOfTheatre(state, world)
    expect(state.taskForces.filter(each => each.side === 'allies' && each.name.startsWith('Transports for'))).toEqual([])
  })

  it('turn back with men aboard when what is believed off the base has changed', () => {
    const state = building()
    baseOf(state, 'noumea').shipping = { 'attack-transport': 4 }
    dayOfTheatre(state, world)
    const [party] = missionsOf(state, 'allies').filter(each => each.mission!.kind === 'reinforce')
    hourOfMissions(state, world)
    expect(party!.mission!.kind).toBe('reinforce')
    state.estimates.allies.groups = [{ at: { ...world.data.bases.efate!.position }, types: { heavyCruiser: 4 }, asOf: state.time, from: 'contact' }]
    hourOfMissions(state, world)
    expect(party!.mission).toEqual({ kind: 'retire', base: 'noumea' })
  })

  it('go on into a quiet port of their own on the weighing they sailed on, with the oil to get there and not to come back', () => {
    const [from, to] = [world.data.bases.shanghai!.position, world.data.bases.bangkok!.position]
    const state = war('allies')
    // The day the 33rd Division was to sail, with heavy ships at Trincomalee too far off to meet it before it is in port.
    state.time = timeOfDate('1941-12-29')
    state.estimates.japan.groups = [{ at: { ...world.data.bases.trincomalee!.position }, types: { battleship: 2, heavyCruiser: 1 }, asOf: state.time, from: 'list' }]
    expect(weighPassage(state, world, 'japan', from, to, { transport: 1 }, LANDING_KNOTS, 'medium').go).toBe(true)
    const destroyer = state.ships.find(ship => ship.side === 'japan' && world.data.classes[world.data.ships[ship.id]!.class]!.type === 'destroyer')!
    const at = { lat: 10, lon: 107.5 }
    const type = world.data.classes[world.data.ships[destroyer.id]!.class]!
    const enoughFor = (nmi: number): number => (type.fuel.tons * nmi) / rangeNmi(type, type.fuel.tons, 12)
    const onWay = (position: Position, fuelTons: number, base = 'bangkok'): TaskForce => {
      destroyer.fuelTons = fuelTons
      const force = { id: state.nextId++, side: 'japan', name: 'Relief', position, heading: 0, speedKnots: LANDING_KNOTS, route: [], formation: 'column', shipIds: [destroyer.id], staff: true, outOfFuel: false, cargo: { troops: [{ unitId: 'ija-33rd-division', men: 9000 }], oilTons: 0, suppliesTons: 0, merchants: { 'japanese-transport': 4 } }, mission: { kind: 'reinforce', base, home: 'shanghai', arrive: state.time + 8 * SECONDS_PER_DAY } } as unknown as TaskForce
      state.taskForces = [force]
      hourOfMissions(state, world)
      return force
    }
    expect(onWay({ ...from }, type.fuel.tons).mission!.kind).toBe('reinforce')
    // Off Cochin China, with the oil for Bangkok and on to Saigon, and too little for Shanghai.
    expect(onWay(at, enoughFor(1500)).mission!.kind).toBe('reinforce')
    // The same oil turns it back from a port where it would have to lie off a fight.
    const bangkok = baseOf(state, 'bangkok')
    bangkok.ashore = { side: 'allies', troops: [{ unitId: '17th-indian-division', men: 5000 }], since: state.time, suppliesTons: 100 }
    expect(onWay(at, enoughFor(1500)).mission).toMatchObject({ kind: 'retire', base: 'shanghai' })
  })

  it('are not turned back by the hour alone, with nothing new believed of the enemy', () => {
    const from = world.data.bases.townsville!.position
    const to = world.data.bases.guadalcanal!.position
    const start = building()
    Object.assign(baseOf(start, 'guadalcanal'), { side: 'allies', garrison: [{ unitId: 'us-1st-marine-division', men: 9000 }] })
    Object.assign(start.estimates.allies, { fields: { shortland: { aircraft: 10, asOf: start.time } } })
    const nmi = distanceNmi(from, to)
    let [kept, clock] = [0, 0]
    for (let hour = 0; hour < 24; hour += 6) for (let off = 1000; off < 1600; off += 100) {
      const state = structuredClone(start)
      state.time += hour * 3600
      state.estimates.allies.groups = [{ at: destination(to, 340, off), types: { battleship: 4 }, asOf: state.time, from: 'contact' }]
      state.estimates.allies.fields.shortland!.asOf = state.time
      const arrive = state.time + (nmi / LANDING_KNOTS) * 3600
      const asOf = (at: Position, when: number) => weigh(state, world, { side: 'allies', at: to, from: at, arrive: when, leave: when + LANDING_STAY_SECONDS, speedKnots: LANDING_KNOTS, ships: { transport: 1 }, risk: 'medium' }).go
      if (!asOf(from, arrive)) continue
      const way = { id: state.nextId++, side: 'allies' as const, name: 'Relief', position: from, heading: 0, speedKnots: 14, route: [], formation: 'column' as const, shipIds: [], staff: true, outOfFuel: false, cargo: { troops: [{ unitId: '5th-australian-division', men: 1000 }], oilTons: 0, suppliesTons: 0, merchants: { 'attack-transport': 1 } }, mission: { kind: 'reinforce' as const, base: 'guadalcanal', home: 'townsville', arrive } } as unknown as TaskForce
      state.taskForces = [way]
      // At 14 knots, two better than it was weighed at.
      for (let gone = 84; gone < nmi - 100; gone += 84) {
        state.time += 6 * 3600
        way.position = destination(from, bearingDegrees(from, to), gone)
        if (!asOf(way.position, state.time + (distanceNmi(way.position, to) / LANDING_KNOTS) * 3600)) clock++
        hourOfMissions(state, world)
        expect(way.mission?.kind).toBe('reinforce')
        kept++
      }
    }
    // Some would have been turned back by the hour they were then due.
    expect([kept > 0, clock > 0]).toEqual([true, true])
  })

  it('turn back where the enemy is now believed too strong, and the base keeps that a ship was stopped', () => {
    const state = building()
    const from = world.data.bases.townsville!.position
    const to = world.data.bases.guadalcanal!.position
    const base = baseOf(state, 'guadalcanal')
    Object.assign(base, { side: 'allies', garrison: [{ unitId: 'us-1st-marine-division', men: 9000 }] })
    state.estimates.allies.groups = [{ at: { ...to }, types: { battleship: 4 }, asOf: state.time, from: 'contact' }]
    while (state.time % (6 * 3600) !== 0) state.time += 3600
    const way = { id: state.nextId++, side: 'allies' as const, name: 'Relief', position: { ...from }, heading: 0, speedKnots: 14, route: [], formation: 'column' as const, shipIds: [], staff: true, outOfFuel: false, cargo: { troops: [{ unitId: '5th-australian-division', men: 1000 }], oilTons: 0, suppliesTons: 0, merchants: { 'attack-transport': 1 } }, mission: { kind: 'reinforce' as const, base: 'guadalcanal', home: 'townsville', arrive: state.time + 5 * SECONDS_PER_DAY } } as unknown as TaskForce
    state.taskForces = [way]
    hourOfMissions(state, world)
    expect(way.mission).toEqual({ kind: 'retire', base: 'townsville' })
    expect(base.shipStopped).toEqual({ allies: { time: state.time, how: 'turnedBack' } })
  })

  it('take as many of a division as there are ships for, if they are enough', () => {
    const state = building()
    const port = baseOf(state, 'noumea')
    port.shipping = { 'attack-transport': 3 }
    const lift = carries(world.data.classes['attack-transport']!).troops * 3
    const going = (need: number, planned?: string): number | undefined => {
      const found = expedition(state, world, port, 'efate', need, 'invade', false, new Set(planned ? [planned] : []))
      if (found) expect(menOf(found.units) + menOf(found.stay)).toBe(14_000)
      return found && menOf(found.units)
    }
    expect(lift).toBeLessThan(13_000)
    expect(going(1000)).toBe(lift)
    expect(going(lift + 1)).toBeUndefined()
    // A formation moved to where the side's plan has it goes whole or not at all.
    expect(going(0, 'us-1st-marine-division')).toBeUndefined()
  })

  it('take no division the plan has for somewhere else soon, but one it has not, or a detachment', () => {
    const state = createWar(world, '1941-12-08', 3)
    const bangkok = state.bases.find(base => base.id === 'bangkok')!
    const sent = (unitId: string, men: number): number => {
      bangkok.garrison = [{ unitId, men }, { unitId: 'hong-kong-garrison', men: 700 }]
      bangkok.shipping = { [Object.keys(world.data.classes).find(id => world.data.classes[id]!.type === 'transport' && world.data.classes[id]!.navy === 'japan')!]: 40 }
      const found = expedition(state, world, bangkok, 'miri', 3000, 'invade', true)
      const going = found?.units.find(each => each.unitId === unitId)?.men ?? 0
      if (going > 0) expect(going + (found?.stay.find(each => each.unitId === unitId)?.men ?? 0)).toBe(men)
      return going
    }
    expect(sent('ija-55th-division', 13_000)).toBe(0)
    expect(sent('ija-kawaguchi-detachment-35th-brigade', 4852)).toBeGreaterThan(3000)
    expect(sent('ija-21st-division', 13_000)).toBeGreaterThan(12_000)
    // Nor one that came here before its day, and is to go on by road: the 33rd, at Bangkok from 10 January for Rangoon.
    state.time = timeOfDate('1942-01-08')
    expect(sent('ija-33rd-division', 14_000)).toBe(0)
    state.time = state.startTime
    // For where the plan has it, or a place on the way there by road, it goes whole.
    bangkok.garrison = [{ unitId: 'ija-55th-division', men: 13_000 }, { unitId: 'hong-kong-garrison', men: 700 }]
    expect(menOf(expedition(state, world, bangkok, 'moulmein', 6000, 'invade', true)!.units)).toBeGreaterThan(12_000)
  })

  it('take a party to build, not the whole of a division', () => {
    const state = building()
    baseOf(state, 'noumea').shipping = { 'attack-transport': 4 }
    dayOfTheatre(state, world)
    const [party] = missionsOf(state, 'allies').filter(each => each.mission!.kind === 'reinforce')
    expect(party?.mission).toMatchObject({ base: 'efate' })
    expect(menOf(party!.cargo!.troops)).toBeGreaterThanOrEqual(500)
    expect(menOf(party!.cargo!.troops)).toBeLessThan(2000)
    expect(menOf(baseOf(state, 'noumea').garrison)).toBeGreaterThan(12_000)
  })
})

describe('what the last carrier raid taught', () => {
  const raided = (gained: number, daysAgo: number, cost = 0): SimState => {
    const state = createWar(world, '1942-06-08', 4)
    state.time += 200 * 86_400
    for (const side of ['allies', 'japan'] as const) state.estimates[side].raids = { jaluit: { time: state.time - daysAgo * 86_400, expected: 4, gained, cost } }
    return state
  }

  it('is the share it can expect to destroy, less sure the older it is, for both sides', () => {
    for (const side of ['allies', 'japan'] as const) {
      expect(raidLearnt(raided(4, 10), world, side, 'jaluit').share).toBe(1)
      expect(raidLearnt(raided(1, 1), world, side, 'jaluit').share).toBeLessThan(0.3)
      expect(raidLearnt(raided(1, 110), world, side, 'jaluit').share).toBeGreaterThan(0.8)
      expect(raidLearnt(raided(0, 45), world, side, 'jaluit').share).toBe(0)
      expect(raidLearnt(raided(1, 1, 9), world, side, 'truk')).toEqual({ share: 1, cost: 0 })
    }
  })

  it('is what it cost, there and at bases near, and is not held against what a look has shown since where it found nothing', () => {
    const state = raided(0, 20, 10)
    const near = raidLearnt(state, world, 'allies', 'majuro')
    expect(near.share).toBe(1)
    expect(near.cost).toBeGreaterThan(8)
    expect(raidLearnt(state, world, 'allies', 'jaluit').share).toBeLessThan(0.2)
    state.estimates.allies.looks.jaluit = [{ time: state.time, types: {} } as unknown as Look]
    expect(raidLearnt(state, world, 'allies', 'jaluit').share).toBeLessThan(0.2)
    state.estimates.allies.looks.jaluit = [{ time: state.time, types: { heavyCruiser: 2 } } as unknown as Look]
    expect(raidLearnt(state, world, 'allies', 'jaluit').share).toBe(1)
  })

  it('counts the ships it cost when they are in, and is out until then', () => {
    const state = createWar(world, '1942-06-08', 4)
    const enterprise = state.ships.find(ship => ship.id === 'enterprise')!
    state.estimates.allies.raids = { jaluit: { time: state.time, ships: ['enterprise'], expected: 4, gained: 0, cost: 0 } }
    raidStruck(state, 'allies', 'jaluit', 'enterprise', 2, 0.5)
    raidStruck(state, 'allies', 'jaluit', 'hornet', 9, 9)
    expect(raidIsOut(state, 'allies')).toBe(true)
    enterprise.sunk = { time: state.time, how: 'torpedoed' } as unknown as NonNullable<typeof enterprise.sunk>
    dayOfEstimates(state, world)
    expect(raidIsOut(state, 'allies')).toBe(false)
    expect(state.estimates.allies.raids.jaluit).toMatchObject({ gained: 2, cost: 10.5 })
  })
})

describe('the staff\'s care of its ships', () => {
  const typeOf = (id: string): string => classOf(world.data, id)!.type
  const HEAVY = new Set(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier'])
  /** Puts ships of a type, from wherever else they lie, in a port, fuelled. */
  function put(state: SimState, base: string, side: string, type: string, count: number): string[] {
    const ships = state.ships.filter(ship => ship.side === side && ship.base !== undefined && ship.base !== base && !ship.laidUp && !ship.elsewhere && !ship.withdraw && !ship.damage && !ship.sunk && world.data.ships[ship.id] && typeOf(ship.id) === type).slice(0, count)
    expect(ships.length).toBe(count)
    for (const ship of ships) {
      ship.base = base
      ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
    }
    return ships.map(ship => ship.id)
  }
  function contact(state: SimState, off: string, types: NonNullable<Contact['estimate']['types']>): Contact {
    const place = world.data.bases[off]!.position
    const seen: Contact = { id: state.nextId++, side: 'allies', taskForceId: -1, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: true, position: { lat: place.lat - 2, lon: place.lon }, estimate: { count: Object.values(types).reduce((sum, count) => sum + count, 0), types } }
    state.contacts.push(seen)
    return seen
  }
  const striking = (state: SimState): TaskForce[] => state.taskForces.filter(taskForce => taskForce.mission?.kind === 'intercept')

  it('sends no gunship after a submarine', () => {
    const state = war('japan')
    put(state, 'pearl-harbor', 'allies', 'destroyer', 4)
    contact(state, 'pearl-harbor', { submarine: 1 })
    dayOfTheatre(state, world)
    expect(striking(state)).toEqual([])
    // The same day with a convoy there as well. (Not the next day: the destroyers may have gone with builders by then.)
    const convoy = war('japan')
    put(convoy, 'pearl-harbor', 'allies', 'destroyer', 4)
    contact(convoy, 'pearl-harbor', { submarine: 1 })
    contact(convoy, 'pearl-harbor', { cargoShip: 2, transport: 2 })
    dayOfTheatre(convoy, world)
    expect(striking(convoy).length).toBe(1)
  })

  it('sends the lightest ships that are enough after a convoy, never one alone, and no battleship', () => {
    const state = war('japan')
    put(state, 'pearl-harbor', 'allies', 'destroyer', 4)
    contact(state, 'pearl-harbor', { cargoShip: 2, transport: 2 })
    dayOfTheatre(state, world)
    const [force] = striking(state)
    expect(force!.shipIds.length).toBeGreaterThanOrEqual(3)
    expect(force!.shipIds.filter(id => typeOf(id) === 'destroyer').length).toBeGreaterThanOrEqual(2)
    expect(force!.shipIds.some(id => typeOf(id).startsWith('battle'))).toBe(false)
  })

  it('sends nothing after a contact through hours of daylight under ship-killers, without cover', () => {
    const sentFrom = (strikers: boolean): number => {
      const state = createWar(world, '1942-06-08', 1)
      put(state, 'midway', 'allies', 'destroyer', 12)
      state.squadrons = []
      state.contacts = []
      state.estimates.allies.groups = []
      // Between Midway and Wake, the nearer to Wake.
      contact(state, 'midway', { cargoShip: 2 }).position = { lat: 23.9, lon: 173.2 }
      state.estimates.allies.fields = { wake: { aircraft: 40, asOf: state.time, ...(strikers && { strikers: { aircraft: 40, asOf: state.time, reachNmi: 690 } }) } }
      dayOfTheatre(state, world)
      return striking(state).filter(each => each.side === 'allies').length
    }
    expect([sentFrom(false), sentFrom(true)]).toEqual([1, 0])
  })

  it('makes up a striking force with its screen, of battleships only where they are wanted, or none', () => {
    const state = war()
    const fit = (types: Record<string, number>): ReturnType<typeof fitShips> =>
      Object.entries(types).flatMap(([type, count]) => state.ships.filter(ship => world.data.ships[ship.id] && typeOf(ship.id) === type).slice(0, count).map(ship => ({ ship, type }) as ReturnType<typeof fitShips>[number]))
    expect(strikingForce(fit({ battleship: 2, heavyCruiser: 1 }), 3, true)).toEqual([])
    expect(strikingForce(fit({ battleship: 2, destroyer: 6 }), 9, false)).toEqual([])
    const against = strikingForce(fit({ battleship: 4, destroyer: 16, heavyCruiser: 4 }), 21, true).map(ship => typeOf(ship.id))
    expect(against.length).toBeLessThanOrEqual(12)
    expect(against).toContain('battleship')
    expect(against.filter(type => type === 'destroyer').length).toBeGreaterThanOrEqual(2 * against.filter(type => HEAVY.has(type)).length)
  })

  it('sails no heavy ship without destroyers', () => {
    const state = war()
    const base = state.bases.find(each => each.id === 'truk')!
    for (const ship of state.ships) if (ship.base === 'truk') delete ship.base
    const cruisers = put(state, 'truk', 'japan', 'lightCruiser', 1)
    const heavy = state.ships.filter(ship => ship.side === 'japan' && world.data.ships[ship.id] && typeOf(ship.id) === 'heavyCruiser' && !ship.laidUp).slice(0, 2)
    for (const ship of heavy) Object.assign(ship, { base: 'truk', fuelTons: classOf(world.data, ship.id)!.fuel.tons })
    const chosen = [...heavy, ...state.ships.filter(ship => cruisers.includes(ship.id))]
    const none = outfit(world, base, fitShips(state, world.data, 'truk', 'japan'), chosen, 100)
    expect(none.ships.map(ship => ship.id)).toEqual(cruisers)
    // Unless they are to get away as they are.
    expect(outfit(world, base, fitShips(state, world.data, 'truk', 'japan'), chosen, 100, true).ships.length).toBe(3)
    put(state, 'truk', 'japan', 'destroyer', 6)
    const screened = outfit(world, base, fitShips(state, world.data, 'truk', 'japan'), chosen, 100)
    expect(screened.ships.filter(ship => typeOf(ship.id) === 'destroyer').length).toBe(4)
    expect(screened.ships.length).toBe(7)
  })

  it('sends no oiler to a submarine, into the enemy\'s waters, or far out without an escort', () => {
    const errands = (state: SimState): TaskForce[] => state.taskForces.filter(taskForce => taskForce.mission?.kind === 'fuel')
    const state = war('japan')
    const stranded = state.taskForces.find(taskForce => taskForce.side === 'allies' && taskForce.submerged === undefined && taskForce.shipIds.some(id => typeOf(id) === 'heavyCruiser'))!
    stranded.outOfFuel = true
    stranded.route = []
    // Eight hundred miles north of Oahu, far from any base.
    stranded.position = { lat: 34, lon: -158 }
    const boat = state.taskForces.find(taskForce => taskForce.side === 'allies' && taskForce.submerged !== undefined)!
    boat.outOfFuel = true
    dayOfTheatre(state, world)
    expect(errands(state).map(taskForce => (taskForce.mission as { taskForceId: number }).taskForceId)).toEqual([stranded.id])
    const oiler = errands(state)[0]!
    expect(oiler.shipIds.some(id => typeOf(id) === 'destroyer' || typeOf(id) === 'escort')).toBe(true)
    // Not a second while the first is lately sunk.
    state.taskForces.splice(state.taskForces.indexOf(oiler), 1)
    state.messages.push({ id: state.nextId++, time: state.time, side: 'allies', kind: 'shipSunk', position: { ...stranded.position }, taskForceId: oiler.id, taskForceName: oiler.name, detail: 'Sunk.' })
    dayOfTheatre(state, world)
    expect(errands(state)).toEqual([])
    // Off an enemy harbour none goes at all.
    state.time += 8 * SECONDS_PER_DAY
    const yokosuka = world.data.bases['yokosuka']!.position
    stranded.position = { lat: yokosuka.lat - 2, lon: yokosuka.lon }
    dayOfTheatre(state, world)
    expect(errands(state)).toEqual([])
  })

  it('keeps the men of a base just taken where they are, but to land further on', () => {
    const mounted = (kind: 'invade' | 'reinforce', taken: boolean): number => {
      const state = war()
      // Kota Bharu is fought over as the war opens: the Allies have men to send there, and Japan has landings due.
      const side = kind === 'invade' ? 'japan' : 'allies'
      if (taken) for (const base of state.bases) if (base.side === side) base.taken = state.time - SECONDS_PER_DAY
      dayOfTheatre(state, world)
      // Not counting the landings under way as the war opened.
      return missionsOf(state, side).filter(taskForce => taskForce.mission!.kind === kind && !taskForce.opening).length
    }
    expect(mounted('reinforce', false)).toBeGreaterThan(0)
    expect(mounted('reinforce', true)).toBe(0)
    expect(mounted('invade', true)).toBeGreaterThan(0)
  })

  it('takes up what is due on the war\'s first day as it opens', () => {
    const state = createWar(world, '1941-12-08', 4)
    expect(state.plans).toEqual([])
    tick(state, world)
    // Each landing due is ordered, or held for what the staff believes would meet it.
    expect(state.plans.filter(plan => plan.side === 'japan' && plan.kind === 'landing').length).toBeGreaterThan(0)
    expect(missionsOf(state, 'allies').filter(taskForce => taskForce.mission!.kind === 'reinforce' && !taskForce.opening).length).toBeGreaterThan(0)
  })

  it('brings a force in to a port out of the enemy\'s reach, or held by its side\'s own aircraft', () => {
    // Kiska is five miles off and within reach of the enemy's aircraft.
    const june = createWar(world, '1942-06-08', 1)
    const kiska = world.data.bases['kiska']!.position
    expect(distanceNmi(world.data.bases[comingInTo(june, world, 'japan', kiska)!]!.position, kiska)).toBeGreaterThan(800)
    // The South China Sea is as near the enemy, and Japan's own aircraft hold it.
    const december = createWar(world, '1941-12-08', 1)
    const off = { lat: 8, lon: 105 }
    expect(distanceNmi(world.data.bases[comingInTo(december, world, 'japan', off)!]!.position, off)).toBeLessThan(400)
  })
})

describe('a mission from the player', () => {
  /** Two destroyers out of Pearl Harbor, the player's. */
  function force(state: SimState): TaskForce {
    const ships = state.ships.filter(ship => ship.base === 'pearl-harbor' && ship.side === 'allies' && !ship.laidUp && world.data.classes[world.data.ships[ship.id]!.class]!.type === 'destroyer').slice(0, 2)
    expect(applyCommand(state, world, 'allies', { type: 'FormTaskForce', base: 'pearl-harbor', shipIds: ships.map(ship => ship.id), name: 'Scouts' })).toEqual({ ok: true })
    return state.taskForces.find(taskForce => taskForce.name === 'Scouts')!
  }

  it('to return to base is run by the staff until the ships are in port', () => {
    const state = war('allies')
    const taskForce = force(state)
    const ships = [...taskForce.shipIds]
    const pearl = world.data.bases['pearl-harbor']!.position
    taskForce.position = { lat: pearl.lat - 0.5, lon: pearl.lon - 0.5 }
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'retire', base: 'truk' } })).toEqual({ ok: false, reason: 'That is not one of your bases.' })
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'retire', base: 'pearl-harbor' } })).toEqual({ ok: true })
    expect(taskForce.staff).toBe(true)
    hourOfMissions(state, world)
    expect(taskForce.route.length).toBeGreaterThan(0)
    expect(taskForce.speedKnots).toBeGreaterThan(0)
    advanceSeconds(state, world, 8 * 3600)
    expect(state.taskForces).not.toContain(taskForce)
    for (const id of ships) expect(state.ships.find(ship => ship.id === id)!.base).toBe('pearl-harbor')
  })

  it('is given up when the player takes command or orders a route', () => {
    const state = war('allies')
    const taskForce = force(state)
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'retire', base: 'pearl-harbor' } })).toEqual({ ok: true })
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: null })).toEqual({ ok: true })
    expect(taskForce.mission).toBeUndefined()
    expect(taskForce.staff).toBeUndefined()
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'retire', base: 'pearl-harbor' } })).toEqual({ ok: true })
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: taskForce.id, destination: { lat: 20, lon: -160 } })).toEqual({ ok: true })
    expect(taskForce.mission).toBeUndefined()
  })

  it('to intercept needs a contact the side holds, and steers for it', () => {
    const state = war('allies')
    const taskForce = force(state)
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'intercept', contactId: 999_999 } })).toEqual({ ok: false, reason: 'No such contact.' })
    advanceSeconds(state, world, 2 * SECONDS_PER_DAY)
    const contact = state.contacts.find(each => each.side === 'allies')
    if (!contact) return
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'intercept', contactId: contact.id } })).toEqual({ ok: true })
    expect(taskForce.mission).toMatchObject({ kind: 'intercept', contactId: contact.id })
    expect(distanceNmi(taskForce.position, contact.position)).toBeGreaterThan(0)
  }, 60_000)
})
