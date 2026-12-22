import { describe, expect, it } from 'vitest'
import { loadWorld } from '../world/testWorld.ts'
import { checkData } from './check.ts'

describe('the rules for a base\'s guns and airfields', () => {
  it('names each mistake', () => {
    const { data, mask } = loadWorld()
    const wrong = structuredClone(data)
    const gun = { battery: 'Wrong Battery', gun: 'usa-3in-m3', mounts: 1, barrels: 1, role: 'antiAircraft', emplacement: 'field', fix: 'estimated' } as const
    wrong.bases['midway']!.guns = [{ ...gun, navy: 'japan' }, { ...gun, battery: 'Lost Battery', navy: 'unitedStates', gun: 'no-such-gun' }]
    wrong.bases['johnston-island']!.guns = [{ ...gun, navy: 'unitedStates', from: '1943-02-01', until: '1943-01-01' }]
    wrong.bases['guam']!.airfield!.landFrom = '1941-12-08'
    const about = checkData(wrong, mask).filter(problem => /^bases\/(guam|johnston-island|midway):/.test(problem))
    expect(about).toEqual(expect.arrayContaining([
      'bases/midway: Wrong Battery is manned on 1941-12-08 by a side that does not hold the base.',
      'bases/midway: Lost Battery\'s gun "no-such-gun" is not in guns/.',
      'bases/johnston-island: Wrong Battery is gone before it is manned.',
      'bases/guam: its first field is in use from 1944-06-01, not its landFrom, 1941-12-08.',
    ]))
  })
})
