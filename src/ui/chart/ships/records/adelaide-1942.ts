import type { ShipRecord } from '../record.ts'
import { adelaide } from './adelaide.ts'

/**
 * HMAS Adelaide after her refit at Garden Island, Sydney, of May to July 1942: her record of 1941 (`adelaide.ts`,
 * traced from FM 30-51's plan of her, with her own departures from it) with that refit made. The refit fitted six
 * single 20 mm Oerlikons (the Sea Power Centre's history of her; Cassells, The Capital Ships, p. 6, via Wikipedia,
 * "HMAS Adelaide (1918)"; Navypedia, 7/1942), and larger shields on her 6-inch guns (the Naval Historical Society
 * of Australia).
 *
 * Not drawn, no source found placing them: the six Oerlikons; and no plan or photograph found shows the new
 * shields' shape, so her guns are drawn as before. Her Type 271 radar (Navypedia), in its lantern, is not drawn
 * either: no source found places it.
 */
export const adelaide1942: ShipRecord = {
  ...adelaide,
  name: 'Town class of 1910 (Adelaide, 1942)',
  asOf: 'July 1942 on',
}
