import { describe, expect, it } from 'vitest'
import type { Message } from '../../sim/detect/messages.ts'
import { messageView } from '../../sim/view.ts'
import { loadWorld } from '../../sim/world/testWorld.ts'
import { describeMessage } from './describe.ts'

const world = loadWorld()
const told = (message: Partial<Message> & Pick<Message, 'kind'>): string => describeMessage(messageView(world, { id: 1, time: 0, side: 'japan', ...message }))

describe('a strike', () => {
  it('on a base is worded as a strike on it, by what flew it', () => {
    expect(told({ kind: 'strikeAttacked', baseId: 'midway', flownFrom: { shipId: 'akagi' }, detail: 'Bombed the guns.' })).toMatch(/Akagi's strike has attacked Midway[^']*\. Bombed the guns\.$/)
    expect(told({ kind: 'strikeAttacked', baseId: 'midway', flownFrom: { baseId: 'wake' }, detail: 'Bombed the guns.' })).toMatch(/^Wake Island's strike has attacked Midway/)
  })

  it('on ships is worded by its home', () => {
    expect(told({ kind: 'strikeAttacked', baseId: 'midway', contactId: 7, detail: 'No hits claimed on a destroyer.' })).toBe("Midway's strike has attacked contact 7. No hits claimed on a destroyer.")
  })
})
