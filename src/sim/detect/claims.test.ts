import { describe, expect, it } from 'vitest'
import type { AttackSection } from '../air/types.ts'
import { enterBattle } from '../combat/engagement.ts'
import { sinkShip } from '../combat/damage.ts'
import type { ShipType } from '../data/schema.ts'
import type { ShipState, SimState } from '../state.ts'
import { afloat } from '../ai/estimate.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { enemyFleetView } from '../staffView.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { claimAfterAction, fallOfShot, mistaken, watchStruck } from './battleClaims.ts'
import { attackedFromAir, claimFromAir, hitsClaimedText, sightedAgain } from './claims.ts'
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

  it('are of the type of the ship attacked, not of the type her force has most of', () => {
    const { state, ship, contact } = sighted('fleetCarrier', 'classified')
    contact.estimate = { count: 8, types: { fleetCarrier: 1, destroyer: 7 } }
    // Hits enough for a destroyer and too few for a carrier.
    claimFromAir(state, world, 'allies', [section(ship.id, 'dive', 3, 0, 4)], contact)
    expect(state.estimates.allies.claims).toEqual([])
    claimFromAir(state, world, 'allies', [section(ship.id, 'torpedo', 0, 1, 3)], contact)
    expect(state.estimates.allies.claims).toMatchObject([{ type: 'fleetCarrier', grounds: 'claimed' }])
    expect(state.estimates.allies.claims[0]!.shipId).toBeUndefined()
    expect(state.messages.at(-1)!.detail).toBe(`A carrier of contact ${contact.id}`)
  })

  it('take a ship seen to sink for what she is, or the class heavier an aircraft reported', () => {
    for (const [types, claimed] of [[{ battleship: 2 }, 'destroyer'], [{ lightCruiser: 2 }, 'lightCruiser'], [undefined, 'destroyer']] as const) {
      const { state, ship, contact } = sighted('destroyer', 'classified')
      contact.estimate = { count: 2, ...(types && { types }) }
      sinkShip({ state, world }, ship, 'Gunfire')
      expect(state.estimates.allies.claims).toMatchObject([{ type: claimed, grounds: 'seen' }])
      expect(state.estimates.allies.claims[0]!.shipId).toBeUndefined()
      expect(state.estimates.japan.claims).toEqual([])
    }
  })

  it('are one in an action however many ships saw her burn and vanish, and another in a later action', () => {
    for (const level of ['classified', 'identified'] as const) {
      const { state, ship, force } = sighted('destroyer', level)
      const own = state.taskForces.find(each => each.side === 'allies' && each.shipIds.length >= 3)!
      const shooters = own.shipIds.slice(0, 3).map(id => state.ships.find(each => each.id === id)!)
      const byId = new Map(state.ships.map(each => [each.id, each]))
      const fight = (): void => {
        enterBattle(world, own, shooters)
        enterBattle(world, force, [ship])
        ship.battle!.speedKnots = 0
        for (const shooter of shooters) {
          shooter.battle!.sees = { [ship.id]: 'eye' }
          fallOfShot(state, shooter, ship, 1, 0, 0)
        }
        watchStruck(state, world, shooters, byId, () => true)
      }
      fight()
      // Still in sight as the action ends: they can see she floats.
      const inSight = structuredClone(state)
      expect(shooters[0]!.battle!.struck?.[ship.id]?.sunk).toBeUndefined()
      claimAfterAction(inSight, world, inSight.ships.filter(each => shooters.some(shooter => shooter.id === each.id)))
      expect(inSight.estimates.allies.claims).toEqual([])
      for (const shooter of shooters) delete shooter.battle!.sees
      // One of them leaves the action before the others.
      claimAfterAction(state, world, shooters.slice(0, 1))
      state.time += 600
      claimAfterAction(state, world, shooters)
      expect(state.estimates.allies.claims).toMatchObject([{ type: 'destroyer', of: ship.id }])
      expect(state.messages.filter(message => message.kind === 'enemyShipSunk').length).toBe(1)
      // Met again the next night, not known for the same ship, she is claimed again.
      state.time += 86400
      fight()
      for (const shooter of shooters) delete shooter.battle!.sees
      claimAfterAction(state, world, shooters)
      expect(state.estimates.allies.claims.length).toBe(level === 'identified' ? 1 : 2)
    }
  })

  it('are made in the dark of a ship that vanishes under fire with hits enough believed on her, and not by day', () => {
    const { state, ship, force } = sighted('heavyCruiser', 'classified')
    const own = state.taskForces.find(each => each.side === 'allies' && each.shipIds.length >= 3)!
    const shooter = state.ships.find(each => each.id === own.shipIds[0])!
    const byId = new Map(state.ships.map(each => [each.id, each]))
    const fight = (hits: number, waited: number, follows: boolean): number => {
      const again = structuredClone(state)
      const [firer, target] = [shooter.id, ship.id].map(id => again.ships.find(each => each.id === id)!) as [typeof shooter, typeof ship]
      enterBattle(world, again.taskForces.find(each => each.id === own.id)!, [firer])
      enterBattle(world, again.taskForces.find(each => each.id === force.id)!, [target])
      target.battle!.speedKnots = 25
      const ships = new Map([...byId, [target.id, target], [firer.id, firer]])
      const look = (): void => watchStruck(again, world, [firer], ships, () => follows)
      firer.battle!.sees = { [target.id]: 'eye' }
      fallOfShot(again, firer, target, hits, 0, 0)
      look()
      again.time += waited
      delete firer.battle!.sees
      look()
      // She shows up again: another ship in the dark, the same one by day.
      firer.battle!.sees = { [target.id]: 'eye' }
      look()
      claimAfterAction(again, world, [firer])
      return again.estimates.allies.claims.length
    }
    expect(fight(3, 20, false)).toBe(1)
    expect(fight(2, 20, false)).toBe(0)
    expect(fight(3, 120, false)).toBe(0)
    expect(fight(3, 20, true)).toBe(0)
  })

  it('count a shell that falls close for a hit more often the worse the target is seen, and never surely', () => {
    const near = mistaken({ by: 'eye', plotted: false, yards: 3000, reachYards: 20000 })
    const far = mistaken({ by: 'eye', plotted: false, yards: 15000, reachYards: 20000 })
    const flash = mistaken({ by: 'flash', plotted: false, yards: 3000, reachYards: 5000 })
    const plot = mistaken({ by: 'radar', plotted: true, yards: 15000, reachYards: 5000 })
    expect(near).toBeLessThan(far)
    expect(far).toBeLessThan(flash)
    expect(plot).toBeLessThan(flash)
    expect(flash).toBeLessThan(1)
  })

  it('never show the side which ship an unnamed claim was truly made on', () => {
    const { state, ship, contact } = sighted('fleetCarrier', 'classified')
    claimFromAir(state, world, 'allies', [section(ship.id, 'torpedo', 0, 3, 3)], contact)
    expect(state.estimates.allies.claims[0]!.of).toBe(ship.id)
    const [shown] = enemyFleetView(state, world, 'allies').claims
    expect(shown).toMatchObject({ type: 'fleetCarrier' })
    expect(JSON.stringify(shown)).not.toContain(ship.id)
  })

  it('are worded by what was attacked, and by name only where she was known', () => {
    const { state, ship, force, contact } = sighted('fleetCarrier', 'classified')
    const typeOf = (id: string): ShipType | undefined => world.data.classes[world.data.ships[id]?.class ?? '']?.type
    const [first, second] = force.shipIds.filter(id => typeOf(id) === 'destroyer')
    sinkShip({ state, world }, state.ships.find(each => each.id === first)!, 'Bombs')
    const sections = [section(ship.id, 'dive', 2, 0, 3), section(ship.id, 'torpedo', 0, 1, 1), section(first!, 'dive', 1, 0, 1), section(second!, 'dive', 0, 0, 0)]
    expect(hitsClaimedText(world, attackedFromAir(state, world, sections, contact))).toBe('1 torpedo hit and 3 bomb hits claimed on a carrier; 1 bomb hit claimed on a destroyer, seen to sink; no hits claimed on another destroyer')
    contact.level = 'identified'
    contact.estimate.shipIds = [...force.shipIds]
    expect(hitsClaimedText(world, attackedFromAir(state, world, sections.slice(0, 1), contact))).toBe(`3 bomb hits claimed on ${world.data.ships[ship.id]!.name}`)
    expect(hitsClaimedText(world, [])).toBe('No hits claimed')
  })
})
