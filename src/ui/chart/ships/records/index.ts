import type { ShipRecord } from '../record.ts'
import { akagi } from './akagi.ts'
import { asashio } from './asashio.ts'
import { hiryu } from './hiryu.ts'
import { kaga } from './kaga.ts'
import { kongo } from './kongo.ts'
import { lexington } from './lexington.ts'
import { mogami } from './mogami.ts'
import { nagara } from './nagara.ts'
import { nagato } from './nagato.ts'
import { shokaku } from './shokaku.ts'
import { soryu } from './soryu.ts'
import { tone } from './tone.ts'
import { warspite } from './warspite.ts'
import { enterprise } from './yorktown.ts'

/** The classes drawn from a record of their own, by class: traced from a plan, or for want of one put together from the written record. One per line, in name order. */
export const TRACED: Readonly<Record<string, ShipRecord>> = {
  abukuma: nagara,
  akagi,
  asashio,
  hiryu,
  kaga,
  kagero: asashio,
  kongo,
  lexington,
  mogami,
  nagara,
  nagato,
  shokaku,
  soryu,
  tone,
  warspite,
  yorktown: enterprise,
}
