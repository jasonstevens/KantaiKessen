import type { Part, ShipRecord } from '../record.ts'
import { fletcher } from './fletcher.ts'

const FIT =
  'Wikipedia, "Fletcher-class destroyer", Armament, after N. Friedman, US Destroyers (2004): the first ships\' six 20 mm, two before and below the bridge and four amidships; the 40 mm mounts abreast the after funnel (February 1943) and the bridge (June 1943) came later'

/**
 * The first Fletchers as they joined the theatre in 1942 and early 1943, before the two refits of 1943: the class's
 * record (`fletcher.ts`, Sigsbee's booklet of general plans of January 1944) with the 40 mm mounts of those refits
 * taken off, the pair abreast the after funnel with its platforms (February 1943) and the pair abreast the bridge
 * (June 1943), and the 20 mm platform's three guns on the quarterdeck; a 20 mm gun a side put in the place of the
 * bridge's 40 mm, in front of and below the bridge where the written record has the first ships' forward pair. The
 * twin 40 mm on the after deckhouse's gun platform stays: the one the first ships carried, in the place of the
 * quadruple 1.1-inch of the design.
 *
 * Not drawn, nothing found placing them on Sigsbee's plan: the quadruple 1.1-inch of Nicholas, O'Bannon and
 * Chevalier in that mount's place; the 36-inch searchlight on the after funnel's platform, which the 40 mm mounts
 * displaced; and the twin 40 mm on the fantail some ships had in 1942.
 */
function isLater(p: Part): boolean {
  if (p.kind === 'block' && p.id === 'aa40') return true
  if (p.kind === 'tub') return (p.x === 46.4 || p.x === 73.3 || ((p.x === 7.8 || p.x === 5.8) && p.r === 0.42))
  if (p.kind === 'mount') {
    const middle = Math.round(((p.rect[0] + p.rect[1]) / 2) * 100) / 100
    return middle === 46.4 || middle === 73.3
  }
  if (p.kind === 'gun') return p.x === 7.8 || p.x === 5.8
  return false
}

const LEVEL01 = 24.5

export const fletcher1942: ShipRecord = {
  ...fletcher,
  name: 'Fletcher class (1942)',
  asOf: "1942 to mid-1943, the first ships as completed: Sigsbee's booklet of general plans with the 40 mm of 1943 taken off",
  parts: [
    ...fletcher.parts.filter(p => !isLater(p)),
    { kind: 'tub', offPlan: { plan: 'added', what: '20 mm tub', source: FIT }, x: 73.3, y: 2.65, r: 0.42, z0: LEVEL01, z: LEVEL01 + 3.5, mirror: true },
    { kind: 'gun', offPlan: { plan: 'added', what: '20 mm gun before the bridge', source: FIT }, x: 73.3, y: 2.65, r: 0.1, dir: 90, length: 0.75, z: LEVEL01 + 4.5, mirror: true },
  ],
}
