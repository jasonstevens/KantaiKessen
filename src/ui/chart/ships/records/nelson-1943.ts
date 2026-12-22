import type { ShipRecord } from '../record.ts'
import { nelson1942, oerlikon, ONI_1942, WRITTEN } from './nelson-1942.ts'

/**
 * Nelson from her short refit at Devonport of 31 May to 7 June 1943 to Philadelphia in July 1944 (class nelson-1943):
 * her record of 1942 (`nelson-1942.ts`) without the quadruple 0.5-inch machine guns, which that refit landed (her
 * written record: Wikipedia, "HMS Nelson (28)", after "Brown & Brown" as it cites them, pp. 97-98). The third
 * Oerlikon on C turret's roof, of September to October 1942, is where ONI 201's sheet draws it.
 *
 * Not drawn: the 26 single Oerlikons the same refit added, five of them on C turret, none placed by a source found.
 */
export const nelson1943: ShipRecord = {
  ...nelson1942,
  name: 'Nelson class (1943)',
  asOf: 'June 1943, after her refit at Devonport',
  parts: [
    ...nelson1942.parts.filter((p) => p.offPlan?.what !== 'quadruple 0.5-inch machine guns'),
    ...oerlikon(51.4, 0, 40.7, 0, false, `${ONI_1942}; ${WRITTEN}: a third added on C turret in her refit of September to October 1942`, '1942'),
  ],
}
