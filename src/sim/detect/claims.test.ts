import { describe, expect, it } from 'vitest'
import type { AttackSection } from '../air/types.ts'
import { enterBattle } from '../combat/engagement.ts'
import { sinkShip } from '../combat/damage.ts'
import type { ShipType } from '../data/schema.ts'
import type { ShipState, SimState } from '../state.ts'
import { afloat } from '../ai/estimate.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { claimAfterAction, claimFromAir, sightedAgain, struckInAction, watchStruck } from './claims.ts'
import type { Contact } from './contacts.ts'

const world = loadWorld()

/** A war, a Japanese force in it that has a carrier or a destroyer, and the Allied contact on it. */
function sighted(type: ShipType, level: Contact['level']): { state: SimState; ship: ShipState; force: TaskForce; contact: Contact } {
  const state = createWar(world, '1941-12-08', 3)
  const typeOf = (id: string): ShipType | undefined => world.data.classes[world.data.ships[id]?.class ?? '']?.type
  const force = state.taskForces.find(each => each.side === 'japan' && each.shipIds.length > 3 && each.shipIds.some(id => typeOf(id) === type))!
  const types: Partial<Record<ShipType, number>> = {}
  for (const id of force.shipIds) types[typeOf(id)!] = (types[typeOf(id)!] ?? 0) + 1
  const contact: Contact = { id: state.nextId++, side: 'allies', taskForceId: force.id, level, by: 'visual', firstSeen: state.time, lastSeen: state.time, held: true, position: { ...force.position }, estimate: { count: force.shipIds.length, types, ...(level === 'identified' && { shipIds: [...force.shipIds] }) } }
  state.contacts.push(contact)
  return { state, force, contact, ship: state.ships.find(each => each.id === force.shipIds.find(id => typeOf(id) === type))! }
}

const section = (shipId: string, kind: AttackSection['kind'], bombHits: number, torpedoHits: number, claimed: number): AttackSection =>
  ({ part: 0, count: 9, kind, at: 0, from: 0, run: { shipId, position: { lat: 0, lon: 0 }, fire: 0, downed: 0, dropped: 9, bombHits, torpedoHits, nearMisses: 0, claimed } })

describe('claims', () => {
  it('hold a carrier sunk on the hits claimed on her, until she is sighted again', () => {
    const { state, ship, contact } = sighted('fleetCarrier', 'identified')
    const before = afloat(state, world, 'allies').fleetCarrier!
    // Two bombs hit and three torpedoes were claimed, none of which did.
    claimFromAir(state, world, 'allies', [section(ship.id, 'dive', 2, 0, 2), section(ship.id, 'torpedo', 0, 0, 3)], contact)
    expect(state.estimates.allies.claims).toMatchObject([{ type: 'fleetCarrier', shipId: ship.id, grounds: 'claimed', by: 'aircraft' }])
    expect(afloat({ ...state, contacts: [] }, world, 'allies').fleetCarrier).toBe(before - 1)
    expect(state.messages.at(-1)).toMatchObject({ side: 'allies', kind: 'enemyShipSunk', claim: 'made' })
    state.time += 3600
    sightedAgain(state, world, contact)
    expect(state.estimates.allies.claims[0]!.struck).toBe('sighted')
    expect(state.messages.at(-1)!.detail).toMatch(/, claimed sunk on 8 December, has been sighted\.$/)
  })

  it('are not made on too few hits', () => {
    const { state, ship, contact } = sighted('fleetCarrier', 'identified')
    claimFromAir(state, world, 'allies', [section(ship.id, 'dive', 4, 0, 5)], contact)
    expect(state.estimates.allies.claims).toEqual([])
  })

  it('take a ship seen to sink for what her contact was thought to hold', () => {
    const { state, ship, contact } = sighted('destroyer', 'classified')
    contact.estimate = { count: 2, types: { battleship: 2 } }
    sinkShip({ state, world }, ship, 'Gunfire')
    expect(state.estimates.allies.claims).toMatchObject([{ type: 'battleship', grounds: 'seen' }])
    expect(state.estimates.allies.claims[0]!.shipId).toBeUndefined()
    expect(state.estimates.japan.claims).toEqual([])
  })

  it('are one for each ship that saw her target burn and vanish by night, and one in all where she was known', () => {
    for (const [level, count, claims] of [['classified', 4, 3], ['classified', 2, 2], ['identified', 4, 1]] as const) {
      const { state, ship, force, contact } = sighted('destroyer', level)
      contact.estimate = { ...contact.estimate, count, types: { destroyer: count } }
      const own = state.taskForces.find(each => each.side === 'allies' && each.shipIds.length >= 3)!
      const shooters = own.shipIds.slice(0, 3).map(id => state.ships.find(each => each.id === id)!)
      enterBattle(world, own, shooters)
      enterBattle(world, force, [ship])
      const byId = new Map(state.ships.map(each => [each.id, each]))
      ship.battle!.speedKnots = 0
      ship.battle!.seen = true
      for (const shooter of shooters) struckInAction(state, shooter, ship)
      watchStruck(shooters, byId)
      // Still in sight as the action ends: they can see she floats.
      const inSight = structuredClone(state)
      claimAfterAction(inSight, world, inSight.ships.filter(each => shooters.some(shooter => shooter.id === each.id)))
      expect(inSight.estimates.allies.claims).toEqual([])
      delete ship.battle!.seen
      claimAfterAction(state, world, shooters)
      expect(state.estimates.allies.claims.length).toBe(claims)
    }
  })
})
