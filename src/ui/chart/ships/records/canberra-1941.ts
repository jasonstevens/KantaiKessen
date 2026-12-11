import type { Part, ShipRecord } from '../record.ts'
import { canberra } from './canberra.ts'

/**
 * HMAS Canberra as she went to war with Japan, December 1941 to her refit at Sydney of February to May 1942: her
 * record of 1942 (`canberra.ts`, Australia's plans with her own differences) with that refit's additions taken off,
 * her two eight-barrelled pom-poms and their tubs, which the 1928 plan doesn't draw either. Her four single 4-inch
 * guns, catapult, crane and Walrus are as that record has them.
 *
 * Her four single 2-pounders and her two quadruple 0.5-inch machine guns stood in places no source found gives, and
 * are not drawn.
 */
function isPomPom(p: Part): boolean {
  return (p.kind === 'mount' || p.kind === 'tub') && (p.offPlan?.what === 'eight-barrelled pom-pom' || p.offPlan?.what === 'pom-pom\'s tub')
}

export const canberra1941: ShipRecord = {
  ...canberra,
  name: 'Kent class (Canberra, 1941)',
  asOf: 'December 1941 to February 1942',
  parts: canberra.parts.filter((p) => !isPomPom(p)),
}
