import { describe, expect, it } from 'vitest'
import { order } from '../ai/theatre.ts'
import { benchState } from '../combat/bench.ts'
import { sinkShip } from '../combat/damage.ts'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY, timeFromGmt } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AdmiralState, DEFAULT_DIRECTIVE, type Directive, STANDARD_DOCTRINE, commanderOf, dayOfAdmirals, doctrineFor, doctrineOf, flagsIn, objectiveWeight } from './admiral.ts'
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
  const admiral: AdmiralState = { id, side: record.navy === 'japan' ? 'japan' : 'allies', rank: 'rearAdmiral', rankSince: 0, flagship, strain: 0, directive: { ...DEFAULT_DIRECTIVE, ...directive }, record: { daysAtSea: 0, actions: [], shipsLost: [] } }
  state.admirals.push(admiral)
  return admiral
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

  it('leaves out the dead and keeps away those history had away', () => {
    const state = war('1942-06-08')
    expect(state.admirals.some(admiral => admiral.id === 'yamaguchi' || admiral.id === 'phillips' || admiral.id === 'doorman')).toBe(false)
    expect(admiralOf(state, 'brown').leave).toBeDefined()
    expect(admiralOf(state, 'brown').leave?.until).toBeUndefined()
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

describe('the player\'s orders to admirals', () => {
  it('gives an admiral a command, bringing its commander ashore', () => {
    const state = war()
    const taskForce12 = forceWith(state, 'lexington')
    expect(commanderOf(state, taskForce12)?.id).toBe('newton')
    expect(applyCommand(state, world, 'allies', { type: 'AssignAdmiral', admiralId: 'fletcher', taskForceId: taskForce12.id }).ok).toBe(true)
    expect(commanderOf(state, taskForce12)?.id).toBe('fletcher')
    expect(admiralOf(state, 'fletcher').flagship).toBe('chicago')
    expect(admiralOf(state, 'newton').flagship).toBeUndefined()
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
    expect(commanderOf(state, taskForce8)?.id).toBe('kinkaid')
    expect(admiralOf(state, 'halsey').flagship).toBeUndefined()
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
    // Fletcher, ashore, is the senior of those free.
    expect(commanderOf(state, taskForce12)?.id).toBe('fletcher')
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
