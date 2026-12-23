import { describe, expect, it } from 'vitest'
import { order, timedSpeed, wantedLight } from '../ai/theatre.ts'
import { airStaff } from '../air/staff.ts'
import { benchState } from '../combat/bench.ts'
import { sinkShip } from '../combat/damage.ts'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY, timeFromGmt } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { newBase } from '../logistics/supply.ts'
import { destination } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AdmiralState, DEFAULT_DIRECTIVE, type Directive, STANDARD_DOCTRINE, ashoreBase, commanderOf, dayOfAdmirals, doctrineFor, doctrineOf, flagsIn, hourOfAdmirals, objectiveWeight, reportedObjectiveWeight, struckFromAir, travelSeconds, travellingTo } from './admiral.ts'
import type { TaskForce } from './taskForce.ts'

const world = loadWorld()

const admiralOf = (state: SimState, id: string): AdmiralState => {
  const admiral = state.admirals.find(each => each.id === id)
  if (!admiral) throw new Error(`${id} is not in the war.`)
  return admiral
}
const forceNamed = (state: SimState, name: string): TaskForce => {
  const taskForce = state.taskForces.find(each => each.name === name)
  if (!taskForce) throw new Error(`No task force "${name}".`)
  return taskForce
}
const forceWith = (state: SimState, shipId: string): TaskForce => {
  const taskForce = state.taskForces.find(each => each.shipIds.includes(shipId))
  if (!taskForce) throw new Error(`${shipId} is in no task force.`)
  return taskForce
}

/** The war's first day, with the air war left out. */
function war(scenario = '1941-12-08', human: 'allies' | 'japan' = 'allies'): SimState {
  const state = createWar(world, scenario, 3)
  state.squadrons = []
  state.human = human
  return state
}

/** An admiral put into a bench battle with his flag in a ship and a directive. */
function flag(state: SimState, id: string, flagship: string, directive: Partial<Directive> = {}): AdmiralState {
  const record = world.data.admirals[id]
  if (!record) throw new Error(`No admiral "${id}".`)
  const admiral: AdmiralState = { id, side: record.navy === 'japan' ? 'japan' : 'allies', rank: 'rearAdmiral', rankSince: 0, ashoreSince: 0, flagship, strain: 0, directive: { ...DEFAULT_DIRECTIVE, ...directive }, record: { daysAtSea: 0, actions: [], shipsLost: [] } }
  state.admirals.push(admiral)
  return admiral
}

/** Moves the war's clock on to when an admiral reaches his new post, and has him take it up. */
function arrive(state: SimState, admiral: AdmiralState): void {
  if (!admiral.travel) throw new Error(`${admiral.id} is not travelling.`)
  state.time = Math.ceil(admiral.travel.arrives / 3600) * 3600
  hourOfAdmirals(state, world)
}

const NOON = timeFromGmt(1942, 8, 8, 1, 0)
const SAVO = { lat: -9.2, lon: 159.8 }

/** Two cruiser forces in sight of each other by day off Savo Island. */
function meeting(nmi: number): SimState {
  return benchState(world, 7, NOON, [
    { side: 'japan', name: 'North', position: destination(SAVO, 0, nmi), heading: 180, speedKnots: 0, ships: ['chokai', 'aoba'] },
    { side: 'allies', name: 'South', position: SAVO, heading: 0, speedKnots: 0, ships: ['canberra', 'chicago'] },
  ])
}

describe('admirals in the data', () => {
  it('give every admiral a grade, a command and traits from 1 to 5, with his sources', () => {
    const entries = Object.entries(world.data.admirals)
    expect(entries.length).toBeGreaterThan(0)
    for (const [id, admiral] of entries) {
      expect(admiral.ranks.length, id).toBeGreaterThan(0)
      expect(admiral.commands.length, id).toBeGreaterThan(0)
      expect(admiral.sources.length, id).toBeGreaterThan(0)
      for (const trait of Object.values(admiral.traits)) {
        expect(trait, id).toBeGreaterThanOrEqual(1)
        expect(trait, id).toBeLessThanOrEqual(5)
      }
    }
  })
})

describe('doctrine', () => {
  const middling = { name: 'Middling', navy: 'unitedStates' as const, born: '1888-01-01', ranks: [{ rank: 'rearAdmiral' as const, from: '1940-01-01' }], commands: [{ from: '1941-01-01', command: 'A task force' }], aviator: false, traits: { aggression: 3, prudence: 3, nerve: 3 }, sources: ['A test.'] }

  it('is the staff\'s standard doctrine for an admiral of the middle in every trait under the default directive', () => {
    expect(doctrineFor(middling, { directive: DEFAULT_DIRECTIVE, strain: 0 })).toEqual(STANDARD_DOCTRINE)
  })

  it('is the standard doctrine for a force with no flag officer', () => {
    const state = meeting(13)
    expect(doctrineOf(state, world, forceNamed(state, 'South'))).toBe(STANDARD_DOCTRINE)
  })

  it('fights at longer odds for a bolder man and a bolder directive, and at shorter for a strained one', () => {
    const bold = doctrineFor({ ...middling, traits: { aggression: 5, prudence: 3, nerve: 3 } }, { directive: DEFAULT_DIRECTIVE, strain: 0 })
    const timid = doctrineFor({ ...middling, traits: { aggression: 1, prudence: 3, nerve: 3 } }, { directive: DEFAULT_DIRECTIVE, strain: 0 })
    expect(bold.retireRatio).toBeLessThan(STANDARD_DOCTRINE.retireRatio)
    expect(timid.retireRatio).toBeGreaterThan(STANDARD_DOCTRINE.retireRatio)
    expect(bold.seekOdds).toBeLessThan(timid.seekOdds)
    expect(bold.night).toBe('seek')
    expect(timid.night).toBe('avoid')
    const seeking = doctrineFor(middling, { directive: { ...DEFAULT_DIRECTIVE, posture: 'seek', breakOff: 'beaten' }, strain: 0 })
    const avoiding = doctrineFor(middling, { directive: { ...DEFAULT_DIRECTIVE, posture: 'avoid', breakOff: 'evenOdds' }, strain: 0 })
    expect(seeking.retireRatio).toBeLessThan(STANDARD_DOCTRINE.retireRatio)
    expect(avoiding.retireRatio).toBeGreaterThan(1)
    expect(doctrineFor(middling, { directive: DEFAULT_DIRECTIVE, strain: 0.8 }).retireRatio).toBeGreaterThan(STANDARD_DOCTRINE.retireRatio)
    // An explicit standing order on night action stands whatever his character.
    expect(doctrineFor({ ...middling, traits: { aggression: 5, prudence: 3, nerve: 3 } }, { directive: { ...DEFAULT_DIRECTIVE, nightAction: 'avoid' }, strain: 0 }).night).toBe('avoid')
  })

  it('keeps more fuel and aircraft in hand for a prudent man and a low risk', () => {
    const prudent = doctrineFor({ ...middling, traits: { aggression: 3, prudence: 5, nerve: 3 } }, { directive: { ...DEFAULT_DIRECTIVE, risk: 'low' }, strain: 0 })
    const rash = doctrineFor({ ...middling, traits: { aggression: 3, prudence: 1, nerve: 3 } }, { directive: { ...DEFAULT_DIRECTIVE, risk: 'high' }, strain: 0 })
    expect(prudent.homeMargin).toBeGreaterThan(STANDARD_DOCTRINE.homeMargin)
    expect(rash.homeMargin).toBeLessThan(STANDARD_DOCTRINE.homeMargin)
    expect(rash.homeMargin).toBeGreaterThan(1)
    expect(prudent.fewestStrikers).toBeGreaterThan(STANDARD_DOCTRINE.fewestStrikers)
    expect(rash.fewestStrikers).toBeLessThan(STANDARD_DOCTRINE.fewestStrikers)
    expect(doctrineFor(middling, { directive: { ...DEFAULT_DIRECTIVE, damageAccepted: 'light' }, strain: 0 }).damageLimit).toBeLessThan(doctrineFor(middling, { directive: { ...DEFAULT_DIRECTIVE, damageAccepted: 'moderate' }, strain: 0 }).damageLimit as number)
  })

  it('makes a ship of his first objective the nearer target, his second the next', () => {
    expect(objectiveWeight([], 'transport')).toBe(1)
    expect(objectiveWeight(['transports', 'carriers'], 'transport')).toBeLessThan(objectiveWeight(['transports', 'carriers'], 'fleetCarrier'))
    expect(objectiveWeight(['transports', 'carriers'], 'fleetCarrier')).toBeLessThan(objectiveWeight(['transports', 'carriers'], 'heavyCruiser'))
  })
})

describe('the opening of a war', () => {
  it('flies each admiral\'s flag where history had it that day, the senior in command', () => {
    const state = war()
    const halsey = admiralOf(state, 'halsey')
    expect(halsey.flagship).toBe('enterprise')
    expect(halsey.rank).toBe('viceAdmiral')
    const taskForce8 = forceWith(state, 'enterprise')
    expect(commanderOf(state, taskForce8)?.id).toBe('halsey')
    // Spruance's cruisers were with Halsey: he is second.
    expect(flagsIn(state, taskForce8).map(admiral => admiral.id)).toEqual(['halsey', 'spruance'])
    expect(commanderOf(state, forceWith(state, 'akagi'))?.id).toBe('nagumo')
    // Fletcher had no command at sea that day; Phillips's flag was in Prince of Wales at Singapore.
    expect(admiralOf(state, 'fletcher').flagship).toBeUndefined()
    expect(admiralOf(state, 'phillips').flagship).toBe('prince-of-wales')
    // Scott was not yet a flag officer.
    expect(state.admirals.some(admiral => admiral.id === 'scott')).toBe(false)
  }, 60_000)

  it('leaves out the dead and those gone for good, and keeps away those history had away', () => {
    const state = war('1942-06-08')
    expect(state.admirals.some(admiral => admiral.id === 'yamaguchi' || admiral.id === 'phillips' || admiral.id === 'doorman')).toBe(false)
    // Brown left the fleet for good in April 1942; Halsey was in hospital until September, McCain held his command ashore at Nouméa.
    expect(state.admirals.some(admiral => admiral.id === 'brown')).toBe(false)
    expect(admiralOf(state, 'halsey').leave?.until).toBe(timeOfDate('1942-09-15'))
    expect(admiralOf(state, 'ghormley').ashore).toEqual({ base: 'noumea', flag: true })
    expect(admiralOf(state, 'fletcher').flagship).toBe('astoria')
    expect(commanderOf(state, forceWith(state, 'enterprise'))?.id).toBe('spruance')
  })
})

describe('the days of a war', () => {
  it('brings admirals in on the day they join, and gives them their grades as history did', () => {
    const state = war()
    state.time = timeOfDate('1942-05-01')
    dayOfAdmirals(state, world)
    expect(admiralOf(state, 'scott').rank).toBe('rearAdmiral')
    expect(state.messages.some(message => message.kind === 'admiral' && message.side === 'allies' && /Scott/.test(message.detail ?? ''))).toBe(true)
    state.time = timeOfDate('1942-11-18')
    dayOfAdmirals(state, world)
    expect(admiralOf(state, 'halsey').rank).toBe('admiral')
  })

  it('strains an admiral at sea and rests him on leave', () => {
    const state = war()
    const halsey = admiralOf(state, 'halsey')
    for (let day = 0; day < 20; day++) dayOfAdmirals(state, world)
    expect(halsey.strain).toBeGreaterThan(0.05)
    expect(halsey.record.daysAtSea).toBe(20)
    const before = halsey.strain
    expect(applyCommand(state, world, 'allies', { type: 'RestAdmiral', admiralId: 'halsey' }).ok).toBe(true)
    expect(halsey.flagship).toBeUndefined()
    dayOfAdmirals(state, world)
    expect(halsey.strain).toBeLessThan(before)
    state.time += 31 * SECONDS_PER_DAY
    dayOfAdmirals(state, world)
    expect(halsey.leave).toBeUndefined()
  })
})

describe('leaving the fleet and commands ashore', () => {
  it('takes an admiral from the fleet on history\'s day, once his force is out of action, and brings him back when he returns', () => {
    const state = war()
    const spruance = admiralOf(state, 'spruance')
    state.time = timeOfDate('1942-06-18')
    dayOfAdmirals(state, world)
    expect(spruance.flagship).toBeUndefined()
    expect(spruance.leave).toEqual({ until: timeOfDate('1943-08-05'), why: expect.stringMatching(/chief of staff/i) })
    expect(cannotFor(state, 'spruance')).toBe('He is on leave.')
    state.time = timeOfDate('1943-08-05')
    dayOfAdmirals(state, world)
    expect(spruance.leave).toBeUndefined()
    expect(cannotFor(state, 'spruance')).toBeUndefined()
  })

  it('takes one for good on his day, and never brings him back', () => {
    const state = war('1942-06-08')
    const ghormley = admiralOf(state, 'ghormley')
    state.time = timeOfDate('1942-10-18')
    dayOfAdmirals(state, world)
    expect(ghormley.leave?.until).toBeUndefined()
    expect(cannotFor(state, 'ghormley')).toBe('He has left the fleet.')
    state.time += 400 * SECONDS_PER_DAY
    dayOfAdmirals(state, world)
    expect(cannotFor(state, 'ghormley')).toBe('He has left the fleet.')
  })

  it('keeps a commander ashore out of command at sea: never the staff\'s choice, and refused to the player', () => {
    const state = war('1942-06-08', 'japan')
    expect(cannotFor(state, 'ghormley')).toMatch(/command ashore/)
    const taskForce = forceWith(state, 'enterprise')
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'ghormley', taskForceId: taskForce.id }).ok).toBe(false)
    for (const admiral of state.admirals) if (admiral.side === 'allies' && admiral.id !== 'ghormley') admiral.leave = { why: 'A test.' }
    for (const admiral of flagsIn(state, taskForce)) delete admiral.flagship
    order(state, world, taskForce, { kind: 'raid', base: 'wake', home: 'pearl-harbor' }, 'A test.')
    expect(travellingTo(state, taskForce)).toEqual([])
  })

  it('sends an admiral from his flagship to the base of the command he takes up ashore, and frees him when it ends', () => {
    const state = war('1942-06-08')
    const halsey = admiralOf(state, 'halsey')
    delete halsey.leave
    halsey.flagship = 'enterprise'
    state.time = timeOfDate('1942-10-18')
    dayOfAdmirals(state, world)
    expect(halsey.travel).toMatchObject({ base: 'noumea' })
    arrive(state, halsey)
    expect(halsey.ashore).toEqual({ base: 'noumea', flag: true })
    state.time = timeOfDate('1944-06-15')
    dayOfAdmirals(state, world)
    expect(halsey.ashore).toEqual({ base: 'noumea' })
    expect(cannotFor(state, 'halsey')).toBeUndefined()
  })
})

describe('the player\'s orders to admirals', () => {
  it('gives an admiral a command, bringing its commander ashore', () => {
    const state = war()
    const taskForce12 = forceWith(state, 'lexington')
    expect(commanderOf(state, taskForce12)?.id).toBe('newton')
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'fletcher', taskForceId: taskForce12.id }).ok).toBe(true)
    // Newton comes ashore at once; Fletcher, ashore at Pearl Harbor, flies out to her.
    const fletcher = admiralOf(state, 'fletcher')
    expect(admiralOf(state, 'newton').flagship).toBeUndefined()
    expect(commanderOf(state, taskForce12)).toBeUndefined()
    expect(travellingTo(state, taskForce12)).toEqual([fletcher])
    // Not again while he is on his way, nor another admiral to the force he is going to.
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'fletcher', taskForceId: forceWith(state, 'enterprise').id }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'brown', taskForceId: taskForce12.id }).ok).toBe(false)
    arrive(state, fletcher)
    expect(commanderOf(state, taskForce12)?.id).toBe('fletcher')
    expect(fletcher.flagship).toBe('chicago')
    // Not twice, not the enemy's, and not one of the enemy's admirals.
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'fletcher', taskForceId: taskForce12.id }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'fletcher', taskForceId: forceWith(state, 'akagi').id }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'nagumo', taskForceId: taskForce12.id }).ok).toBe(false)
  })

  it('refuses a command to an admiral on leave, relieved lately, or not yet in the war', () => {
    const state = war()
    const taskForce12 = forceWith(state, 'lexington')
    expect(applyCommand(state, world, 'allies', { type: 'RelieveAdmiral', admiralId: 'newton' }).ok).toBe(true)
    expect(admiralOf(state, 'newton').relieved).toBe(state.time)
    expect(commanderOf(state, taskForce12)).toBeUndefined()
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'newton', taskForceId: taskForce12.id }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'PromoteAdmiral', admiralId: 'newton' }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'RestAdmiral', admiralId: 'kinkaid' }).ok).toBe(true)
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'kinkaid', taskForceId: taskForce12.id }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'scott', taskForceId: taskForce12.id }).ok).toBe(false)
    state.time += 61 * SECONDS_PER_DAY
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'newton', taskForceId: taskForce12.id }).ok).toBe(true)
  })

  it('promotes an admiral a grade at a time, and no higher than admiral', () => {
    const state = war()
    expect(applyCommand(state, world, 'allies', { type: 'PromoteAdmiral', admiralId: 'kinkaid' }).ok).toBe(true)
    expect(admiralOf(state, 'kinkaid').rank).toBe('viceAdmiral')
    expect(applyCommand(state, world, 'allies', { type: 'PromoteAdmiral', admiralId: 'kinkaid' }).ok).toBe(true)
    expect(applyCommand(state, world, 'allies', { type: 'PromoteAdmiral', admiralId: 'kinkaid' }).ok).toBe(false)
    // An admiral he now outranks no longer commands over him.
    const taskForce8 = forceWith(state, 'enterprise')
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'kinkaid', taskForceId: taskForce8.id }).ok).toBe(true)
    expect(admiralOf(state, 'halsey').flagship).toBeUndefined()
    // Until he arrives, the flag officer left in the force commands it.
    expect(commanderOf(state, taskForce8)?.id).toBe('spruance')
    arrive(state, admiralOf(state, 'kinkaid'))
    expect(commanderOf(state, taskForce8)?.id).toBe('kinkaid')
    // The flag officer second in the force stays: Spruance is junior to him.
    expect(admiralOf(state, 'spruance').flagship).toBe('northampton')
  })

  it('sets a directive and refuses one it can\'t carry out', () => {
    const state = war()
    expect(applyCommand(state, world, 'allies', { type: 'SetDirective', admiralId: 'halsey', directive: { posture: 'seek', objectives: ['carriers', 'transports'] } }).ok).toBe(true)
    expect(admiralOf(state, 'halsey').directive).toEqual({ ...DEFAULT_DIRECTIVE, posture: 'seek', objectives: ['carriers', 'transports'] })
    expect(applyCommand(state, world, 'allies', { type: 'SetDirective', admiralId: 'halsey', directive: { objectives: ['carriers', 'carriers'] } }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'SetDirective', admiralId: 'halsey', directive: { posture: 'charge' as 'seek' } }).ok).toBe(false)
  })
})

describe('admirals in action', () => {
  it('has a bold admiral stand where a cautious one breaks off', () => {
    /** What the Allied force does once it is in action. */
    const decides = (directive: Partial<Directive>): string | undefined => {
      const state = meeting(13)
      flag(state, 'scott', 'chicago', directive)
      for (let seconds = 0; seconds < 1200 && !forceNamed(state, 'South').battle?.mode; seconds += 15) advanceSeconds(state, world, 15)
      advanceSeconds(state, world, 30)
      return forceNamed(state, 'South').battle?.mode
    }
    expect(decides({ posture: 'seek', breakOff: 'beaten' })).not.toBe('retire')
    expect(decides({ posture: 'avoid', breakOff: 'evenOdds' })).toBe('retire')
  })

  it('puts an action on the record of each admiral in it, and strains him', () => {
    const state = meeting(6)
    const scott = flag(state, 'scott', 'chicago')
    const goto = flag(state, 'goto', 'aoba')
    advanceSeconds(state, world, 900)
    for (const admiral of [scott, goto]) {
      expect(admiral.record.actions).toHaveLength(1)
      expect(admiral.record.actions[0]?.taskForceName).toBe(admiral === scott ? 'South' : 'North')
      expect(admiral.strain).toBeGreaterThan(0)
    }
  })

  it('loses an admiral with his flagship, or shifts his flag, and puts her on his record', () => {
    let killed = 0
    let shifted = 0
    for (let seed = 1; seed <= 12; seed++) {
      const state = meeting(13)
      state.seed = seed
      const scott = flag(state, 'scott', 'chicago')
      sinkShip({ state, world }, state.ships.find(ship => ship.id === 'chicago') as SimState['ships'][number], 'A test.')
      expect(scott.record.shipsLost).toEqual(['chicago'])
      if (scott.killed) killed++
      else {
        expect(scott.flagship).toBe('canberra')
        shifted++
      }
      expect(state.messages.some(message => message.kind === 'admiral')).toBe(true)
    }
    expect(killed).toBeGreaterThan(0)
    expect(shifted).toBeGreaterThan(killed)
  })
})

describe('the staff and its admirals', () => {
  it('gives a force it sends out a flag officer of its navy where it has none', () => {
    const state = war('1941-12-08', 'japan')
    const taskForce12 = forceWith(state, 'lexington')
    expect(applyCommand(state, world, 'allies', { type: 'RelieveAdmiral', admiralId: 'newton' }).ok).toBe(true)
    order(state, world, taskForce12, { kind: 'raid', base: 'wake', home: 'pearl-harbor' }, 'A test.')
    // Fletcher, ashore, is the senior of those free; he travels to the force as one the player sends does.
    const fletcher = admiralOf(state, 'fletcher')
    expect(travellingTo(state, taskForce12)).toEqual([fletcher])
    expect(commanderOf(state, taskForce12)).toBeUndefined()
    // The staff gives the force no one else while he is on his way.
    order(state, world, taskForce12, { kind: 'raid', base: 'wake', home: 'pearl-harbor' }, 'A test.')
    expect(state.admirals.filter(admiral => admiral.travel)).toEqual([fletcher])
    arrive(state, fletcher)
    expect(commanderOf(state, taskForce12)?.id).toBe('fletcher')
  })

  it('fits the man to the force: a carrier admiral to carriers, a rear admiral to a cruiser division, then the one longest ashore', () => {
    const state = war('1942-06-08', 'japan')
    const free = (ids: string[]): void => {
      for (const admiral of state.admirals) {
        if (admiral.side !== 'allies') continue
        delete admiral.flagship
        if (ids.includes(admiral.id)) delete admiral.leave
        else admiral.leave = { why: 'A test.' }
      }
    }
    // Carriers: Fitch, an aviator, before Newton, a cruiser man, though Newton is the longer ashore.
    free(['fitch', 'newton'])
    admiralOf(state, 'fitch').ashoreSince = state.time
    admiralOf(state, 'newton').ashoreSince = state.time - 30 * SECONDS_PER_DAY
    const force = forceWith(state, 'enterprise')
    order(state, world, force, { kind: 'raid', base: 'wake', home: 'pearl-harbor' }, 'A test.')
    expect(travellingTo(state, force).map(admiral => admiral.id)).toEqual(['fitch'])
    // Cruisers: a rear admiral before a vice admiral, and the longer ashore of two rear admirals.
    delete admiralOf(state, 'fitch').travel
    free(['newton', 'scott', 'callaghan'])
    admiralOf(state, 'scott').rank = 'viceAdmiral'
    admiralOf(state, 'scott').ashoreSince = state.time - 90 * SECONDS_PER_DAY
    admiralOf(state, 'newton').ashoreSince = state.time - 60 * SECONDS_PER_DAY
    admiralOf(state, 'callaghan').ashoreSince = state.time - 30 * SECONDS_PER_DAY
    force.shipIds = force.shipIds.filter(id => ['heavyCruiser', 'lightCruiser', 'destroyer'].includes(world.data.classes[world.data.ships[id]?.class ?? '']?.type ?? ''))
    delete force.mission
    order(state, world, force, { kind: 'cover', base: 'midway', home: 'pearl-harbor', until: state.time + SECONDS_PER_DAY }, 'A test.')
    expect(travellingTo(state, force).map(admiral => admiral.id)).toEqual(['newton'])
  })

  it('gives no admiral to a routine run of men and supplies, nor to a pair of destroyers, but one to a run of warships alone to a base with the enemy ashore', () => {
    const state = war('1942-06-08', 'allies')
    const runOf = (ships: string[], base: string): TaskForce => {
      const taskForce = forceWith(state, ships[0] ?? '')
      taskForce.shipIds = ships
      for (const admiral of flagsIn(state, taskForce)) delete admiral.flagship
      order(state, world, taskForce, { kind: 'reinforce', base, home: 'truk' }, 'A test.')
      return taskForce
    }
    const japanese = state.taskForces.filter(taskForce => taskForce.side === 'japan')
    const destroyers = japanese.flatMap(taskForce => taskForce.shipIds).filter(id => world.data.classes[world.data.ships[id]?.class ?? '']?.type === 'destroyer').slice(0, 4)
    expect(destroyers).toHaveLength(4)
    const pair = forceWith(state, destroyers[0] ?? '')
    pair.shipIds = destroyers.slice(0, 2)
    for (const admiral of flagsIn(state, pair)) delete admiral.flagship
    order(state, world, pair, { kind: 'intercept', contactId: 1, home: 'truk' }, 'A test.')
    expect(travellingTo(state, pair)).toEqual([])
    delete pair.mission
    const quiet = runOf(destroyers, 'rabaul')
    expect(travellingTo(state, quiet)).toEqual([])
    const rabaul = state.bases.find(base => base.id === 'rabaul')
    if (!rabaul) throw new Error('No Rabaul.')
    rabaul.ashore = { side: 'allies', troops: [], since: state.time, suppliesTons: 0 }
    delete quiet.mission
    order(state, world, quiet, { kind: 'reinforce', base: 'rabaul', home: 'truk' }, 'A test.')
    expect(travellingTo(state, quiet)).toHaveLength(1)
  })

  it('leaves the player\'s forces alone while the player runs operations', () => {
    const state = war()
    const taskForce12 = forceWith(state, 'lexington')
    expect(applyCommand(state, world, 'allies', { type: 'RelieveAdmiral', admiralId: 'newton' }).ok).toBe(true)
    order(state, world, taskForce12, { kind: 'raid', base: 'wake', home: 'pearl-harbor' }, 'A test.')
    expect(commanderOf(state, taskForce12)).toBeUndefined()
  })
})

describe('what a side is shown of its admirals', () => {
  it('shows its own admirals and who commands its forces, and never the enemy\'s', () => {
    const state = war()
    const view = buildView(state, world, 'allies')
    expect(view.admirals.length).toBeGreaterThan(0)
    expect(view.admirals.every(admiral => world.data.admirals[admiral.id]?.navy !== 'japan')).toBe(true)
    expect(view.admirals.find(admiral => admiral.id === 'halsey')).toMatchObject({ status: 'command', flagshipName: 'Enterprise', taskForceName: 'Task Force 8' })
    expect(view.admirals.find(admiral => admiral.id === 'spruance')?.status).toBe('second')
    expect(view.admirals.find(admiral => admiral.id === 'fletcher')?.status).toBe('ashore')
    expect(view.admirals.find(admiral => admiral.id === 'phillips')?.status).toBe('port')
    expect(view.taskForces.find(taskForce => taskForce.shipIds.includes('enterprise'))?.commander?.name).toBe('William F. Halsey Jr.')
    expect(JSON.stringify(view)).not.toContain('Nagumo')
  })
})

describe('the aviator mark', () => {
  const record = (aviator: boolean) => ({ name: 'Middling', navy: 'unitedStates' as const, born: '1888-01-01', ranks: [{ rank: 'rearAdmiral' as const, from: '1940-01-01' }], commands: [{ from: '1941-01-01', command: 'A task force' }], aviator, traits: { aggression: 3, prudence: 3, nerve: 3 }, sources: ['A test.'] })

  it('leaves a man of the middle in every trait and no aviator to the standard doctrine, in a force as on paper', () => {
    expect(doctrineFor(record(false), { directive: DEFAULT_DIRECTIVE, strain: 0 })).toEqual(STANDARD_DOCTRINE)
    const state = meeting(13)
    const scott = flag(state, 'scott', 'chicago')
    const middling = { ...world.data, admirals: { ...world.data.admirals, scott: { ...record(false), name: 'Scott' } } }
    expect(doctrineOf(state, { ...world, data: middling }, forceNamed(state, 'South'))).toEqual(STANDARD_DOCTRINE)
    expect(scott.flagship).toBe('chicago')
  })

  it('has an aviator seek carrier battle at shorter odds, launch from further off, and keep fewer aircraft back', () => {
    const aviator = doctrineFor(record(true), { directive: DEFAULT_DIRECTIVE, strain: 0 })
    expect(aviator.seekOdds).toBeCloseTo(STANDARD_DOCTRINE.seekOdds * 0.8)
    expect(aviator.reachShare).toBeGreaterThan(STANDARD_DOCTRINE.reachShare)
    expect(aviator.fewestStrikers).toBe(STANDARD_DOCTRINE.fewestStrikers - 3)
    // Nothing else of his doctrine changes.
    expect({ ...aviator, seekOdds: 0, reachShare: 0, fewestStrikers: 0 }).toEqual({ ...STANDARD_DOCTRINE, seekOdds: 0, reachShare: 0, fewestStrikers: 0 })
  })
})

describe('objectives for air strikes', () => {
  it('weigh a force reported with ships of several types by the best of them', () => {
    expect(reportedObjectiveWeight(['transports', 'carriers'], ['destroyer', 'transport'])).toBe(objectiveWeight(['transports', 'carriers'], 'transport'))
    expect(reportedObjectiveWeight(['transports', 'carriers'], ['destroyer', 'fleetCarrier'])).toBe(objectiveWeight(['transports', 'carriers'], 'fleetCarrier'))
    expect(reportedObjectiveWeight([], ['transport'])).toBe(1)
    expect(reportedObjectiveWeight(['warships'], ['transport'])).toBe(1)
  })

  /** A carrier strike's choice between a carrier force and a convoy reported near it, with her admiral's objectives. */
  function strikesAt(objectives: Directive['objectives']): string {
    const at = { lat: -10, lon: 162 }
    const morning = timeFromGmt(1942, 10, 25, 20, 0)
    const state = benchState(world, 3, morning, [
      { side: 'allies', name: 'Task Force 16', position: at, heading: 90, speedKnots: 20, ships: ['enterprise', 'northampton'] },
      { side: 'japan', name: 'Carriers', position: destination(at, 300, 140), heading: 270, speedKnots: 20, ships: ['hiryu', 'tone'] },
      { side: 'japan', name: 'Convoy', position: destination(at, 0, 120), heading: 270, speedKnots: 8, ships: ['argentina-maru', 'kagero'] },
    ])
    state.human = 'japan'
    state.squadrons.push({ id: state.nextId++, side: 'allies', name: 'VB-10', aircraft: 'sbd-3', home: { shipId: 'enterprise' }, strength: 18, experience: 'trained', servicing: [] })
    flag(state, 'kinkaid', 'enterprise', { objectives })
    const report = (taskForce: TaskForce, types: Record<string, number>) => ({ id: state.nextId++, side: 'allies' as const, taskForceId: taskForce.id, level: 'identified' as const, by: 'aircraft' as const, firstSeen: morning, lastSeen: morning, held: true, position: { ...taskForce.position }, heading: taskForce.heading, speedKnots: taskForce.speedKnots, estimate: { count: Object.values(types).reduce((sum, count) => sum + count, 0), types } })
    state.contacts.push(report(forceNamed(state, 'Carriers'), { fleetCarrier: 1, heavyCruiser: 1 }), report(forceNamed(state, 'Convoy'), { transport: 3, destroyer: 1 }))
    airStaff(state, world)
    const strike = state.flights.find(flight => flight.mission === 'strike')
    return state.taskForces.find(taskForce => taskForce.id === strike?.target?.taskForceId)?.name ?? 'none'
  }

  it('go for the carriers by the staff\'s weighing, and for the convoy under an admiral whose first objective is transports', () => {
    expect(strikesAt([])).toBe('Carriers')
    expect(strikesAt(['transports'])).toBe('Convoy')
    expect(strikesAt(['carriers', 'transports'])).toBe('Carriers')
  })
})

describe('travel to a new post', () => {
  it('takes longer the further he goes: by boat in a harbour, by air across the ocean', () => {
    expect(travelSeconds(0)).toBe(2 * 3600)
    expect(travelSeconds(30)).toBe(4 * 3600)
    // Pearl Harbor to Nouméa, 3,400 miles: Halsey took three days.
    expect(travelSeconds(3400) / SECONDS_PER_DAY).toBeGreaterThan(2.5)
    expect(travelSeconds(3400) / SECONDS_PER_DAY).toBeLessThan(4)
    expect(travelSeconds(1000)).toBeGreaterThan(travelSeconds(500))
  })

  it('flies an admiral\'s flag ashore at a harbour of his side\'s, where the staff leaves him until he is given a flagship', () => {
    const state = war('1941-12-08', 'japan')
    const fletcher = admiralOf(state, 'fletcher')
    expect(ashoreBase(state, world, fletcher)).toBe('pearl-harbor')
    // Not at a bare anchorage, nor at the enemy's port.
    expect(applyCommand(state, world, 'allies', { type: 'FlyFlagAshore', admiralId: 'fletcher', baseId: 'addu-atoll' }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'FlyFlagAshore', admiralId: 'fletcher', baseId: 'kure' }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'FlyFlagAshore', admiralId: 'fletcher', baseId: 'sydney' }).ok).toBe(true)
    expect(fletcher.travel).toMatchObject({ base: 'sydney' })
    expect(cannotFor(state, 'fletcher')).toBeDefined()
    arrive(state, fletcher)
    expect(fletcher.ashore).toEqual({ base: 'sydney', flag: true })
    expect(buildView(state, world, 'allies').admirals.find(admiral => admiral.id === 'fletcher')).toMatchObject({ status: 'ashore', ashore: { baseId: 'sydney', flag: true } })
    // The staff gives a force it sends out someone else.
    const taskForce12 = forceWith(state, 'lexington')
    expect(applyCommand(state, world, 'allies', { type: 'RelieveAdmiral', admiralId: 'newton' }).ok).toBe(true)
    order(state, world, taskForce12, { kind: 'raid', base: 'wake', home: 'pearl-harbor' }, 'A test.')
    expect(travellingTo(state, taskForce12).map(admiral => admiral.id)).not.toContain('fletcher')
    // He goes from Sydney to his next command: further than from Pearl Harbor.
    const halsey = admiralOf(state, 'halsey')
    expect(applyCommand(state, world, 'allies', { type: 'RestAdmiral', admiralId: 'halsey' }).ok).toBe(true)
    expect(halsey.leave).toBeDefined()
    const taskForce8 = forceWith(state, 'enterprise')
    for (const admiral of flagsIn(state, taskForce8)) delete admiral.flagship
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'fletcher', taskForceId: taskForce8.id }).ok).toBe(true)
    expect((fletcher.travel?.arrives ?? 0) - state.time).toBeGreaterThan(travelSeconds(3000))
    expect(fletcher.ashore).toBeUndefined()
  })

  it('shows the player where he is going and when he arrives, on his line and on the force\'s card', () => {
    const state = war()
    const taskForce12 = forceWith(state, 'lexington')
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'fletcher', taskForceId: taskForce12.id }).ok).toBe(true)
    const arrives = admiralOf(state, 'fletcher').travel?.arrives
    const view = buildView(state, world, 'allies')
    expect(view.admirals.find(admiral => admiral.id === 'fletcher')).toMatchObject({ status: 'travelling', travel: { to: 'Chicago', ashore: false, arrives } })
    expect(view.taskForces.find(taskForce => taskForce.id === taskForce12.id)).toMatchObject({ incoming: { id: 'fletcher', arrives } })
    expect(view.taskForces.find(taskForce => taskForce.id === taskForce12.id)?.commander).toBeUndefined()
  })

  it('sends him to another ship of the force if hers is lost on his way, or ashore if none is left', () => {
    const state = meeting(40)
    const scott = flag(state, 'scott', 'chicago')
    delete scott.flagship
    scott.travel = { flagship: 'chicago', taskForceId: forceNamed(state, 'South').id, arrives: state.time + 3600 }
    sinkShip({ state, world }, state.ships.find(ship => ship.id === 'chicago') as SimState['ships'][number], 'A test.')
    expect(scott.travel).toMatchObject({ flagship: 'canberra' })
    sinkShip({ state, world }, state.ships.find(ship => ship.id === 'canberra') as SimState['ships'][number], 'A test.')
    expect(scott.travel).toBeUndefined()
    expect(scott.killed).toBeUndefined()
  })
})

/** Why an admiral can't be given a command, as his side is shown it. */
function cannotFor(state: SimState, id: string): string | undefined {
  return buildView(state, world, 'allies').admirals.find(admiral => admiral.id === id)?.cannotCommand
}

describe('night action in the staff\'s plans', () => {
  it('times the rest of the way to arrive in the light wanted, the fastest that does, from within a day or two\'s steaming', () => {
    const at = { lat: -9.4, lon: 160 }
    const time = timeFromGmt(1942, 10, 12, 0, 0)
    const knots = timedSpeed(time, at, 250, 24, 'night')
    expect(lightAt(time + (250 / knots) * 3600, at).level).toBe('night')
    if (knots < 24) expect(lightAt(time + (250 / (knots + 1)) * 3600, at).level).not.toBe('night')
    const byDay = timedSpeed(time, at, 250, 24, 'day')
    expect(lightAt(time + (250 / byDay) * 3600, at).level).toBe('day')
    // Further off it goes as fast as the passage allows.
    expect(timedSpeed(time, at, 900, 24, 'night')).toBe(24)
  })

  it('wants night for an admiral who seeks night action, by his order or his character, and day for one who avoids it', () => {
    const state = meeting(40)
    const south = forceNamed(state, 'South')
    expect(wantedLight(state, world, south)).toBeUndefined()
    const goto = flag(state, 'goto', 'chicago')
    expect(wantedLight(state, world, south)).toBeUndefined()
    goto.directive = { ...DEFAULT_DIRECTIVE, nightAction: 'seek' }
    expect(wantedLight(state, world, south)).toBe('night')
    goto.directive = { ...DEFAULT_DIRECTIVE, nightAction: 'avoid' }
    expect(wantedLight(state, world, south)).toBe('day')
    state.admirals = []
    flag(state, 'tanaka', 'chicago')
    // Tanaka's aggression of 5 inclines him to it under "as his character inclines him".
    expect(commanderOf(state, south)?.id).toBe('tanaka')
    expect(wantedLight(state, world, south)).toBe('night')
  })

  /** When a run of destroyers down the Slot from the Shortlands gets to Guadalcanal, under an admiral with the night order given. */
  function runArrives(nightAction: Directive['nightAction']): { time: number; timed: string | undefined } {
    const state = benchState(world, 5, timeFromGmt(1942, 10, 11, 22, 0), [
      { side: 'japan', name: 'Reinforcement unit', position: world.data.bases.shortland?.position ?? { lat: 0, lon: 0 }, heading: 120, speedKnots: 0, ships: ['kawakaze', 'suzukaze', 'naganami'] },
    ])
    state.human = 'allies'
    state.bases.push(newBase(world.data, 'shortland', 'japan'), newBase(world.data, 'guadalcanal', 'japan'))
    const run = forceNamed(state, 'Reinforcement unit')
    run.route = []
    run.speedKnots = 0
    run.mission = { kind: 'reinforce', base: 'guadalcanal', home: 'shortland' }
    run.staff = true
    flag(state, 'goto', 'kawakaze', { nightAction })
    let timed: string | undefined
    for (let hour = 0; hour < 72; hour++) {
      advanceSeconds(state, world, 3600)
      if (run.mission?.kind === 'reinforce') timed = run.mission.timed ?? timed
      if (!state.taskForces.includes(run)) return { time: state.time, timed }
    }
    throw new Error('The run never got there.')
  }

  it('brings a run in by night under an admiral who seeks night action, and by day under one who avoids it', () => {
    const guadalcanal = world.data.bases.guadalcanal?.position ?? { lat: 0, lon: 0 }
    const night = runArrives('seek')
    expect(night.timed).toBe('night')
    expect(lightAt(night.time - 1800, guadalcanal).level).not.toBe('day')
    const day = runArrives('avoid')
    expect(day.timed).toBe('day')
    expect(lightAt(day.time - 1800, guadalcanal).level).not.toBe('night')
  }, 120_000)
})

describe('a war with admirals travelling and timing their runs', () => {
  it('is the same war from the same seed', () => {
    const play = (): string => {
      const state = createWar(world, '1942-06-08', 11)
      advanceSeconds(state, world, 6 * SECONDS_PER_DAY)
      return JSON.stringify({ admirals: state.admirals, missions: state.taskForces.map(taskForce => [taskForce.id, taskForce.mission, taskForce.speedKnots]), time: state.time })
    }
    expect(play()).toBe(play())
  }, 300_000)
})

describe('strain from the air', () => {
  it('comes once a day when ships of his force are struck, and once more for his own flagship', () => {
    const state = war()
    const force = state.taskForces.find(each => each.shipIds.length > 1 && each.side === 'japan')!
    state.admirals = []
    const admiral = flag(state, Object.entries(world.data.admirals).find(([, each]) => each.navy === 'japan')![0], force.shipIds[0]!)
    struckFromAir(state, world, force, new Set())
    expect(admiral.strain).toBe(0)
    struckFromAir(state, world, force, new Set([force.shipIds[1]!]))
    const once = admiral.strain
    expect(once).toBeGreaterThan(0)
    struckFromAir(state, world, force, new Set([force.shipIds[1]!]))
    expect(admiral.strain).toBe(once)
    struckFromAir(state, world, force, new Set([force.shipIds[0]!]))
    expect(admiral.strain).toBeCloseTo(2 * once)
    state.time += SECONDS_PER_DAY
    struckFromAir(state, world, force, new Set([force.shipIds[1]!]))
    expect(admiral.strain).toBeCloseTo(3 * once)
  })
})
