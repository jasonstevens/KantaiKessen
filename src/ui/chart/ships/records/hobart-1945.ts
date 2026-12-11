import type { ShipRecord } from '../record.ts'
import { hobart } from './hobart.ts'

/**
 * HMAS Hobart as she came back from her repairs at Cockatoo Island, Sydney, after her torpedoing of July 1943, in
 * December 1944: her record of October 1942 to July 1943 (`hobart.ts`, Perth's plans with Hobart's own
 * differences) with that refit's changes, as far as a source places them. Navypedia (Sydney class, 1/1945) is the
 * only source found for them: four of her five twin Oerlikons off, a single one on; three twin and five single
 * 40 mm Bofors on; her radar renewed (Types 276, 277, 281B, an American SG and a Mark 3).
 *
 * Not drawn, no source found placing them: the eight Bofors mounts; and which of the six Oerlikon mounts of 1943
 * came off is not known, so all six are kept as that record draws them (she had three, one twin and two single,
 * by Navypedia). Her radar aerials are not drawn.
 */
export const hobart1945: ShipRecord = {
  ...hobart,
  name: 'Modified Leander (Hobart, 1945) class',
  asOf: 'December 1944 on (Hobart)',
}
