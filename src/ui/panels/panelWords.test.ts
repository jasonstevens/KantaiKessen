import { describe, expect, it } from 'vitest'
import type { BaseView, MessageView } from '../../sim/view.ts'
import { describeMessage } from '../intel/describe.ts'
import { classAndType, classOf } from '../labels.ts'
import { airfieldTile } from './baseTiles.ts'

describe('the words of the panels', () => {
  it('says "class" once, whatever the record names the class', () => {
    expect(classAndType('Portland', 'heavyCruiser')).toBe('Portland class heavy cruiser')
    expect(classAndType('York class (Exeter)', 'heavyCruiser')).toBe('York class (Exeter), heavy cruiser')
    expect(classAndType('Leander class', 'lightCruiser')).toBe('Leander class light cruiser')
    expect(classOf('Omaha (ten 6 in guns)')).toBe('Omaha (ten 6 in guns) class')
  })

  it('ends a message with one full stop, whether or not its detail had its own', () => {
    const message = { id: 1, time: 0, side: 'allies', kind: 'landingBegun', baseName: 'Wake', detail: 'troops are going ashore.' } as MessageView
    expect(describeMessage(message)).toBe('Wake: troops are going ashore.')
    expect(describeMessage({ ...message, kind: 'baseLost', detail: 'the garrison surrendered.' })).toBe('Wake has fallen to the enemy: the garrison surrendered.')
    expect(describeMessage({ ...message, kind: 'look', detail: 'Nothing to see...' })).toBe('Nothing to see...')
  })
})

describe('the airfield on a base panel', () => {
  const field = (open: boolean, work = 0) => ({ name: 'A', open, work, days: 30 })
  const base = (airfield: BaseView['airfield'], each?: ReturnType<typeof field>[], believed: Partial<BaseView['believed']> = {}) => ({ airfield, ...(each && { fields: { each, aircraft: 0, room: 0 } }), believed }) as unknown as BaseView
  const land = { land: true, seaplanes: false, damage: 0 }

  it('is open only where a field is in use', () => {
    expect(airfieldTile(base(land, [field(true)]), true)).toEqual({ value: 'Open', note: 'land aircraft' })
    expect(airfieldTile(base(land, [field(false)]), true)).toEqual({ value: 'None' })
    expect(airfieldTile(base(land, [field(false, 4)]), true)).toEqual({ value: 'Building' })
    expect(airfieldTile(base({ ...land, seaplanes: true }, [field(false)]), true)).toEqual({ value: 'None', note: 'seaplanes only' })
    expect(airfieldTile(base(undefined), true)).toEqual({ value: 'None' })
  })

  it("claims no more of the enemy's than the staff knows", () => {
    expect(airfieldTile(base({ land: true, seaplanes: false }), false)).toEqual({ value: 'Not known' })
    expect(airfieldTile(base({ land: true, seaplanes: false }, undefined, { field: { aircraft: 4, counted: true, asOf: 0 } as never }), false)).toEqual({ value: 'In use', note: 'land aircraft' })
  })
})
