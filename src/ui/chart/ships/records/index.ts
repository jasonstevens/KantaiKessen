import type { ShipRecord } from '../record.ts'
import { lexington } from './lexington.ts'
import { nagato } from './nagato.ts'
import { shokaku } from './shokaku.ts'
import { warspite } from './warspite.ts'
import { enterprise } from './yorktown.ts'

/** The classes traced from their plans, by class. One per line, in name order. */
export const TRACED: Readonly<Record<string, ShipRecord>> = {
  lexington,
  nagato,
  shokaku,
  warspite,
  yorktown: enterprise,
}
