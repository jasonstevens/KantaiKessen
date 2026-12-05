import type { ShipRecord } from '../record.ts'
import { kongo } from './kongo.ts'
import { lexington } from './lexington.ts'
import { mogami } from './mogami.ts'
import { nagato } from './nagato.ts'
import { shokaku } from './shokaku.ts'
import { warspite } from './warspite.ts'
import { enterprise } from './yorktown.ts'

/** The classes traced from their plans, by class. One per line, in name order. */
export const TRACED: Readonly<Record<string, ShipRecord>> = {
  kongo,
  lexington,
  mogami,
  nagato,
  shokaku,
  warspite,
  yorktown: enterprise,
}
