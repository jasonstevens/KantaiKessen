import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { insideLine, timeOfDate } from '../data/check.ts'
import { tell } from '../detect/messages.ts'
import { type SimState, createState } from '../state.ts'
import { buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { ASK_AGAIN_DAYS, LEAST_SENT, dayOfSpecialAttack, specialCase, specialPractice, strikeMakesFor, strikeEnded, strikeSent } from './special.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
const DAY = 86400

/** A war with all three conditions true for Japan on a day, but for what a test takes away. */
function ripe(date: string): SimState {
  const state = createState(3, timeOfDate(date))
  const base = (id: string, side: 'allies' | 'japan', taken?: number) => ({ ...createWar(world, '1942-06-08', 3).bases.find(each => each.id === id)!, side, ...(taken !== undefined && { taken }) })
  state.bases.push(base('leyte', 'allies', state.time - DAY), base('manila', 'japan'), base('truk', 'japan'))
  state.squadrons.push(
    { id: state.nextId++, side: 'japan', name: 'New', aircraft: 'a6m5', home: { baseId: 'manila' }, strength: 40, establishment: 40, experience: 'green', servicing: [] },
    { id: state.nextId++, side: 'japan', name: 'Old', aircraft: 'g4m2', home: { baseId: 'manila' }, strength: 20, establishment: 20, experience: 'trained', servicing: [] },
  )
  state.strikeDays.push({ day: Math.floor(state.time / DAY) - 20, side: 'japan', sent: LEAST_SENT + 10, lost: LEAST_SENT - 40 })
  return state
}

const proposed = (state: SimState): boolean => {
  dayOfSpecialAttack(state, world)
  return state.special?.proposed !== undefined
}

describe('special attack: the line', () => {
  it('takes in what the Sho plans named and nothing beyond', () => {
    const { line } = specialPractice(world.data, timeOfDate('1944-10-25'))!
    const inside = (id: string): boolean => insideLine(line, world.data.bases[id]!.position)
    for (const id of ['leyte', 'lingayen', 'mindoro', 'naha', 'takao', 'kagoshima', 'iwo-jima']) expect(inside(id), id).toBe(true)
    for (const id of ['palau', 'saipan', 'ulithi', 'truk', 'rabaul', 'singapore']) expect(inside(id), id).toBe(false)
  })
})

describe('special attack: the strikes that count', () => {
  /** A strike of ten sent at one of two forces, that attacks one of them or neither, four of them lost. */
  function counted(sentAt: 'carriers' | 'cruisers', attacked?: 'carriers' | 'cruisers'): { sent: number; lost: number }[] {
    const state = createState(3, timeOfDate('1944-06-19'))
    const force = (id: number, ...shipIds: string[]) => ({ id, side: 'allies', name: 'Force', shipIds, position: { lat: 14, lon: 143 } }) as unknown as SimState['taskForces'][number]
    state.taskForces.push(force(1, 'gambier-bay', 'johnston'), force(2, 'san-francisco', 'johnston'))
    const ids = { carriers: 1, cruisers: 2 }
    const flight = { id: 5, side: 'japan', mission: 'strike', parts: [{ squadronId: 1, count: 10 }], target: { taskForceId: ids[sentAt], position: { lat: 14, lon: 143 } } } as unknown as Flight
    strikeSent(state, world, flight)
    if (attacked) strikeMakesFor(state, world, flight, ids[attacked])
    flight.parts[0]!.count = 6
    strikeEnded(state, flight, true)
    return state.strikeDays.map(({ sent, lost }) => ({ sent, lost }))
  }

  it('are those at a force with a carrier: the one they attacked, or the one they were sent at if they attacked none', () => {
    expect(counted('carriers')).toEqual([{ sent: 10, lost: 4 }])
    expect(counted('carriers', 'carriers')).toEqual([{ sent: 10, lost: 4 }])
    expect(counted('cruisers', 'carriers')).toEqual([{ sent: 10, lost: 4 }])
    expect(counted('carriers', 'cruisers')).toEqual([])
    expect(counted('cruisers')).toEqual([])
  })
})

describe('special attack: whether Japan has come to it', () => {
  it('is put when all three hold and not while any one fails', () => {
    expect(proposed(ripe('1944-10-20'))).toBe(true)
    const few = ripe('1944-10-20')
    few.strikeDays[0]!.sent = LEAST_SENT - 1
    expect(proposed(few)).toBe(false)
    const back = ripe('1944-10-20')
    back.strikeDays[0]!.lost = 60
    expect(proposed(back)).toBe(false)
    const old = ripe('1944-10-20')
    old.strikeDays[0]!.day -= 540
    expect(proposed(old)).toBe(false)
    const skilled = ripe('1944-10-20')
    skilled.squadrons[1]!.strength = 61
    expect(proposed(skilled)).toBe(false)
    const outside = ripe('1944-10-20')
    outside.bases[0]!.side = 'japan'
    expect(proposed(outside)).toBe(false)
    outside.bases[0]!.ashore = { side: 'allies', troops: [], suppliesTons: 0 } as never
    expect(proposed(outside)).toBe(true)
  })

  it('remembers for a year the worst 180 days it has had, and says which they were', () => {
    const state = ripe('1944-10-20')
    const today = Math.floor(state.time / DAY)
    // Half a year of cheap strikes since: 250 of 760 lost over the last 180 days, though 110 of 160 in the 180 before 1 May.
    state.strikeDays = [{ day: today - 172, side: 'japan', sent: 160, lost: 110 }, { day: today - 150, side: 'japan', sent: 600, lost: 140 }]
    const practice = specialPractice(world.data, state.time)!
    expect(specialCase(state, world, 'japan', practice)).toMatchObject({ sent: 160, lost: 110, until: today - 151, failing: true })
    expect(proposed(state)).toBe(true)
    expect(state.messages.at(-1)!.detail).toContain('Of 160 aircraft sent against carrier forces in the 180 days to 22 May 1944, 110 did not return; 67 in 100')
    // The last days to hold them ended on the 151st day before; past a year they count no longer.
    const later = (days: number): boolean => specialCase({ ...state, time: state.time + days * DAY }, world, 'japan', practice).failing
    expect(later(213)).toBe(true)
    expect(later(214)).toBe(false)
  })

  it('cannot come in April 1942, though the enemy is inside the line: few have been sent at carriers and few crews are new', () => {
    // As two long wars had it then: 12 lost of 23, and 2 in 100 of its aircraft with new crews.
    const early = (): SimState => {
      const state = ripe('1942-04-08')
      state.strikeDays = [{ day: Math.floor(state.time / DAY) - 20, side: 'japan', sent: 23, lost: 12 }]
      state.squadrons[0]!.strength = 1
      state.squadrons[1]!.strength = 49
      return state
    }
    expect(proposed(early())).toBe(false)
    const losses = early()
    losses.strikeDays[0] = { ...losses.strikeDays[0]!, sent: LEAST_SENT, lost: LEAST_SENT }
    expect(proposed(losses)).toBe(false)
    const crews = early()
    crews.squadrons[0]!.strength = 49
    expect(proposed(crews)).toBe(false)
  })

  it('goes by the state of the war and by no date', () => {
    for (const date of ['1943-02-01', '1945-06-01']) expect(proposed(ripe(date)), date).toBe(true)
  })

  it('is not for a side whose navy has no practice of it', () => {
    const state = ripe('1944-10-20')
    for (const each of state.strikeDays) each.side = 'allies'
    expect(proposed(state)).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'SetSpecialAttack', authorised: true }).ok).toBe(false)
  })

  it('is authorised the same day by a staff that commands', () => {
    const state = ripe('1944-10-20')
    state.human = 'allies'
    dayOfSpecialAttack(state, world)
    expect(state.special!.authorised).toBe(state.time)
    expect(state.messages).toHaveLength(1)
    expect(state.messages[0]).toMatchObject({ side: 'japan', kind: 'staffOrder' })
    expect(buildView(state, world, 'allies').specialAttack).toBeUndefined()
    expect(JSON.stringify(buildView(state, world, 'allies'))).not.toContain('pecial attack')
  })
})

describe('special attack: the player who is Japan', () => {
  it('is asked, and nothing is formed until they answer', () => {
    const state = ripe('1944-10-20')
    state.human = 'japan'
    expect(applyCommand(state, world, 'japan', { type: 'SetSpecialAttack', authorised: true }).ok).toBe(false)
    expect(buildView(state, world, 'japan').specialAttack).toEqual({ standing: 'notProposed' })
    for (let day = 0; day < 40; day++) {
      dayOfSpecialAttack(state, world)
      state.time += DAY
    }
    expect(state.special!.authorised).toBeUndefined()
    expect(state.messages.map(message => message.kind)).toEqual(['specialAttackProposed'])
    expect(buildView(state, world, 'japan').specialAttack).toMatchObject({ standing: 'proposed', landing: 'leyte' })
    expect(applyCommand(state, world, 'japan', { type: 'SetSpecialAttack', authorised: true }).ok).toBe(true)
    expect(state.special!.authorised).toBe(state.time)
  })

  it('finds the question in the log until they answer it, however much comes after', () => {
    const state = ripe('1944-10-20')
    state.human = 'japan'
    dayOfSpecialAttack(state, world)
    const fill = (): void => {
      for (let each = 0; each < 1000; each++) {
        state.time += 60
        tell(state, { side: 'japan', kind: 'look' })
      }
    }
    const asked = (): boolean => state.messages.some(message => message.kind === 'specialAttackProposed')
    fill()
    expect(asked()).toBe(true)
    applyCommand(state, world, 'japan', { type: 'SetSpecialAttack', authorised: false })
    fill()
    expect(asked()).toBe(false)
  })

  it('may refuse, and is asked again only for another landing and after a time', () => {
    const state = ripe('1944-10-20')
    state.human = 'japan'
    const days = (count: number): void => {
      for (let day = 0; day < count; day++) {
        state.time += DAY
        state.strikeDays[0]!.day++
        dayOfSpecialAttack(state, world)
      }
    }
    dayOfSpecialAttack(state, world)
    applyCommand(state, world, 'japan', { type: 'SetSpecialAttack', authorised: false })
    expect(buildView(state, world, 'japan').specialAttack).toMatchObject({ standing: 'refused' })
    days(ASK_AGAIN_DAYS + 5)
    expect(state.messages).toHaveLength(1)
    state.bases[1]!.side = 'allies'
    state.bases[1]!.taken = state.time
    days(1)
    expect(state.messages).toHaveLength(2)
    expect(state.special).toMatchObject({ proposedFor: 'manila' })
    // Never answered, it is not put a third time.
    days(60)
    expect(state.messages).toHaveLength(2)
    // They may order it of their own accord, and withdraw it.
    applyCommand(state, world, 'japan', { type: 'SetSpecialAttack', authorised: true })
    applyCommand(state, world, 'japan', { type: 'SetSpecialAttack', authorised: false })
    expect(state.special!.authorised).toBeUndefined()
  })
})
