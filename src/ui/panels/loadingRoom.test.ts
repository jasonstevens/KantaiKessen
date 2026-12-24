import { describe, expect, it } from 'vitest'
import type { BaseView, ShippingView, ShipView } from '../../sim/view.ts'
import { loadingRoom, stillThere } from './loadingRoom.ts'

const shipping = (classId: string, name: string, count: number, troops: number): ShippingView => ({ classId, name, type: 'transport', count, oilTons: 0, suppliesTons: 0, troops })
const base = {
  ships: [{ id: 'worden', carriesMen: 150 }, { id: 'chicago' }, { id: 'hull', carriesMen: 150, laidUp: { until: 1, why: 'Mending' } }] as ShipView[],
  shipping: [shipping('kpm', 'KPM steamer', 14, 860), shipping('apa', 'Attack transport', 3, 1070), shipping('tanker', 'Tanker', 4, 0)],
  garrison: [{ unitId: 'marines', name: '1st Marine Division', men: 12000 }, { unitId: 'raiders', name: 'Raiders', men: 800 }],
} as unknown as BaseView

describe('the room for troops as a force is loaded', () => {
  it('counts merchant ships and the warships that take men', () => {
    expect(loadingRoom(base, new Set(['worden', 'chicago']), { merchants: { apa: 3 } })).toMatchObject({ room: 3360, men: 0, over: 0, says: 'Room for 3,360 men in the ships chosen.' })
    expect(loadingRoom(base, new Set(), {}).says).toBe('No room for men in the ships chosen.')
  })

  it('says they fit, or how many too many and which ships here would carry them', () => {
    expect(loadingRoom(base, new Set(), { merchants: { kpm: 1 }, units: ['raiders'] }).says).toBe('Room for 860 men in the ships chosen; 800 ticked. They fit.')
    const over = loadingRoom(base, new Set(), { merchants: { apa: 3 }, units: ['marines'] })
    expect(over.over).toBe(8790)
    expect(over.says).toBe('Room for 3,210 men in the ships chosen; 12,000 ticked. 8,790 too many: 11 more KPM steamers would carry them.')
    expect(loadingRoom(base, new Set(), { units: ['raiders'] }).says).toBe('No room for men in the ships chosen; 800 ticked. 800 too many: 1 more KPM steamer, or 1 more Attack transport, would carry them.')
  })

  it('says what every ship here would carry where no one class is enough', () => {
    expect(loadingRoom({ ...base, shipping: base.shipping.slice(1) }, new Set(), { units: ['marines'] }).says).toContain('12,000 too many: every ship here together has room for 3,360.')
  })

  it('drops what has left the base since it was chosen', () => {
    expect(stillThere({ merchants: { kpm: 20, gone: 2 }, units: ['raiders', 'left'], flotillas: [4], oilTons: 5 }, base, [])).toEqual({ merchants: { kpm: 14 }, units: ['raiders'], flotillas: [], oilTons: 5 })
  })
})
