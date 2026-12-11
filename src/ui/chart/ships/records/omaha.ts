import type { ShipRecord } from '../record.ts'
import { omahaTenGun } from './omaha-ten-gun.ts'

const LANDED =
  'Navypedia, "OMAHA light cruisers (1923-1925)", and NavWeaps, "USA 6"/53 Marks 12, 14, 15 and 18": the lower after pair of 6-inch casemates, landed in Concord, Milwaukee and Trenton only in 1942; placed below the upper after pair'

/**
 * The Omaha class with all twelve 6-inch guns, as Concord, Milwaukee and Trenton were in December 1941: Omaha's
 * booklet of general plans of 1943 (`omaha-ten-gun.ts`), which draws her after the lower after pair of 6-inch casemates
 * had been landed and their ports plated, with that pair put back from the written record, in the hull's side at the
 * main deck under the upper after pair, trained astern.
 */
export const omaha: ShipRecord = {
  ...omahaTenGun,
  name: 'Omaha class',
  asOf: "1941, all twelve 6-inch: Omaha's booklet of general plans of 1943, with the lower after pair of 6-inch put back",
  parts: [
    ...omahaTenGun.parts,
    { kind: 'casemate', x: 22.2, y: 3.6, dir: 180, length: 3.25, r: 0.7, z0: 13, z: 18, mirror: true, offPlan: { plan: 'added', what: 'Lower after 6-inch casemate', source: LANDED } },
  ],
}
