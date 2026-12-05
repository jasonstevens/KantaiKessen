import type { ShipRecord } from '../record.ts'
import { lexington } from './lexington.ts'
import { nagato } from './nagato.ts'
import { warspite } from './warspite.ts'
import { enterprise } from './yorktown.ts'

/** The classes traced from their plans, by class. One per line, in name order. */
export const TRACED: Readonly<Record<string, ShipRecord>> = {
  lexington,
  nagato,
  warspite,
  yorktown: enterprise,
}
