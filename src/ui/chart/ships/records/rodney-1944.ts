import type { ShipRecord } from '../record.ts'
import { rodney } from './rodney.ts'

/**
 * Rodney from her repairs at Rosyth of January to March 1944 (class rodney-1944): her record of 1942 (`rodney.ts`)
 * without the catapult on X turret's roof and her Walrus, landed there (naval-history.net, Lt Cdr G. B. Mason, "HMS
 * Rodney": in dry dock from 28 February 1944 "her torpedo tubes, aircraft and aircraft catapult etc" were removed; so
 * too Ballantyne, HMS Rodney (2008), p. 214, as Wikipedia cites it, where Brown and Brown have the catapult gone in
 * May 1943). The turret's roof under it is Nelson's, as the drawing draws it.
 *
 * Not drawn: the single and twin Oerlikons of 1943 and 1944, none placed by a source found.
 */
export const rodney1944: ShipRecord = {
  ...rodney,
  name: 'Nelson class (Rodney, 1944)',
  asOf: 'March 1944, after her repairs at Rosyth',
  parts: rodney.parts.filter((p) => p.kind !== 'catapult' && p.kind !== 'aircraft'),
}
