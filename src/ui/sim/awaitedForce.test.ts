import { describe, expect, it } from 'vitest'
import { awaitedForce } from './awaitedForce.ts'

describe('a task force just ordered formed', () => {
  const awaited = { among: [1, 2], refusals: 3 }

  it('is the one that was not there before', () => {
    expect(awaitedForce(awaited, [1, 2], 3)).toBeUndefined()
    expect(awaitedForce(awaited, [1, 2, 9], 3)).toBe(9)
  })

  it('is not waited for once its order is refused, whatever force appears after', () => {
    expect(awaitedForce(awaited, [1, 2], 4)).toBe('refused')
    expect(awaitedForce(awaited, [1, 2, 9], 4)).toBe('refused')
  })
})
