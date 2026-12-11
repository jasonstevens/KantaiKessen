import type { Part, ShipRecord } from '../record.ts'
import { australia } from './australia.ts'

/**
 * HMAS Australia as she went to war with Japan, December 1941 to her refit of October 1942: her record of late 1942
 * (`australia.ts`, traced from John Brown's "as fitted" plans of 1928) with that refit's additions taken off, her two
 * eight-barrelled pom-poms and their tubs, which the 1928 plan doesn't draw either. Her twin 4-inch mounts, catapult,
 * crane and Walrus are as that record has them, each `offPlan` with its source.
 *
 * Her quadruple pom-pom of 1939, her four single 2-pounders and her two quadruple 0.5-inch machine guns stood in
 * places no source found gives, and are not drawn; nor is her radar, fitted in March 1942. Her two quadruple torpedo
 * tube sets, which she kept until 1942 (Cassells and Gillett, via Wikipedia, "HMAS Australia (D84)"), stood on her
 * upper deck and are not drawn, as Canberra's are not.
 */
function isPomPom(p: Part): boolean {
  return (p.kind === 'mount' || p.kind === 'tub') && (p.offPlan?.what === 'eight-barrelled pom-pom' || p.offPlan?.what === 'pom-pom\'s tub')
}

export const australia1941: ShipRecord = {
  ...australia,
  name: 'Kent class (Australia, 1941)',
  asOf: 'December 1941 to October 1942',
  parts: australia.parts.filter((p) => !isPomPom(p)),
}
