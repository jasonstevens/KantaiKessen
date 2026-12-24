import { describe, expect, it } from 'vitest'
import type { AirOrderView, FlightView, SquadronView } from '../../sim/view.ts'
import { forceAir } from './forceAir.ts'

const squadron = (shipId: string, role: string, aloft: number): SquadronView => ({ home: { shipId }, role, aloft }) as SquadronView
const order = (shipId: string, staff: boolean, cap = 0): AirOrderView => ({ home: { shipId }, staff, cap }) as AirOrderView
const flight = (shipId: string, staff: boolean): FlightView => ({ home: { shipId }, staff }) as FlightView

describe('who flies a force\'s aircraft', () => {
  const pair = [squadron('a', 'fighter', 0), squadron('a', 'diveBomber', 3), squadron('b', 'fighter', 0)]

  it('is nobody as a war opens, and there are no fighters up', () => {
    expect(forceAir(pair, [], [order('a', false), order('b', false)])).toMatchObject({ aloft: 'No fighters aloft.', bare: true, flownBy: 'nobody' })
    expect(forceAir([], [], [])).toBeUndefined()
  })

  it('is the staff only where it has every ship', () => {
    expect(forceAir(pair, [], [order('a', true), order('b', false)])!.flownBy).toBe('nobody')
    expect(forceAir(pair, [], [order('a', true), order('b', true)])!.flownBy).toBe('staff')
  })

  it('is the player once a patrol is ordered or a flight is out', () => {
    expect(forceAir(pair, [], [order('a', false, 4), order('b', false)])!.flownBy).toBe('player')
    expect(forceAir(pair, [flight('b', false)], [order('a', false), order('b', false)])!.flownBy).toBe('player')
    expect(forceAir(pair, [flight('elsewhere', false), flight('a', true)], [order('a', false), order('b', false)])!.flownBy).toBe('nobody')
  })

  it('counts the fighters up, or the aircraft of a force without any', () => {
    expect(forceAir([squadron('a', 'fighter', 1)], [], [])!.aloft).toBe('1 fighter aloft.')
    expect(forceAir([squadron('a', 'fighter', 6), squadron('a', 'diveBomber', 2)], [], [])!.aloft).toBe('6 fighters aloft.')
    expect(forceAir([squadron('a', 'floatplane', 0)], [], [])).toMatchObject({ aloft: 'No aircraft aloft.', bare: false })
    expect(forceAir([squadron('a', 'floatplane', 1)], [], [])!.aloft).toBe('1 aircraft aloft.')
  })
})
