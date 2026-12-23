import { describe, expect, it } from 'vitest'
import { SHIP_TYPES, type ShipType } from '../../sim/data/schema.ts'
import { FORCE_GROUP_LABELS, FORCE_GROUP_ORDER, forceGroup } from './forceGroups.ts'

const force = (types: readonly ShipType[], convoy?: { from: string; to: string }) => ({ ships: types.map(type => ({ type })), convoy })
const carriers: readonly ShipType[] = ['escortCarrier', 'fleetCarrier', 'lightCarrier']
const merchants: readonly ShipType[] = ['cargoShip', 'oiler', 'transport']

describe('the forces list\'s groups', () => {
  it('lists every group once, each with a label', () => {
    expect(new Set(FORCE_GROUP_ORDER).size).toBe(FORCE_GROUP_ORDER.length)
    expect(Object.keys(FORCE_GROUP_LABELS).sort()).toEqual([...FORCE_GROUP_ORDER].sort())
  })

  it('puts a force with an aircraft carrier of any kind among the carrier forces, whatever else is with her', () => {
    for (const carrier of carriers) {
      for (const other of SHIP_TYPES) expect(forceGroup(force([other, carrier]))).toBe('carrier')
      expect(forceGroup(force([carrier], { from: 'a', to: 'b' }))).toBe('carrier')
    }
  })

  it('puts a force of submarines only among the submarines, even a convoy of them', () => {
    expect(forceGroup(force(['submarine']))).toBe('submarine')
    expect(forceGroup(force(['submarine', 'submarine'], { from: 'a', to: 'b' }))).toBe('submarine')
  })

  it('puts a convoy, or a force with merchant ships and no carrier, among the convoys and escorts', () => {
    expect(forceGroup(force(['destroyer'], { from: 'a', to: 'b' }))).toBe('convoy')
    expect(forceGroup(force(['cargoShip', 'escort'], { from: 'a', to: 'b', trade: 'cargo' }))).toBe('trade')
    for (const merchant of merchants) {
      expect(forceGroup(force([merchant]))).toBe('convoy')
      expect(forceGroup(force(['submarine', merchant]))).toBe('convoy')
      for (const other of SHIP_TYPES.filter(type => !carriers.includes(type))) expect(forceGroup(force([other, merchant]))).toBe('convoy')
    }
  })

  it('puts every other force among the surface forces', () => {
    for (const type of SHIP_TYPES.filter(type => !carriers.includes(type) && !merchants.includes(type) && type !== 'submarine')) {
      expect(forceGroup(force([type]))).toBe('surface')
      expect(forceGroup(force([type, 'submarine']))).toBe('surface')
    }
  })
})
