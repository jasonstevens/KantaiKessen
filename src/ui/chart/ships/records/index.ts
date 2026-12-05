import type { ShipRecord } from '../record.ts'
import { akagi } from './akagi.ts'
import { asashio } from './asashio.ts'
import { colorado } from './colorado.ts'
import { essex } from './essex.ts'
import { hiryu } from './hiryu.ts'
import { independence } from './independence.ts'
import { iowa } from './iowa.ts'
import { kaga } from './kaga.ts'
import { kongo } from './kongo.ts'
import { lexington } from './lexington.ts'
import { mogami } from './mogami.ts'
import { nagara } from './nagara.ts'
import { nagato } from './nagato.ts'
import { nevada } from './nevada.ts'
import { newMexico } from './new-mexico.ts'
import { northCarolina } from './north-carolina.ts'
import { pennsylvania } from './pennsylvania.ts'
import { shokaku } from './shokaku.ts'
import { soryu } from './soryu.ts'
import { southDakota } from './south-dakota.ts'
import { tennessee } from './tennessee.ts'
import { tone } from './tone.ts'
import { warspite } from './warspite.ts'
import { wasp } from './wasp.ts'
import { enterprise } from './yorktown.ts'

/** The classes drawn from a record of their own, by class: traced from a plan, or for want of one put together from the written record. One per line, in name order. */
export const TRACED: Readonly<Record<string, ShipRecord>> = {
  abukuma: nagara,
  akagi,
  asashio,
  colorado,
  essex,
  hiryu,
  independence,
  iowa,
  kaga,
  kagero: asashio,
  kongo,
  lexington,
  mogami,
  nagara,
  nagato,
  nevada,
  'new-mexico': newMexico,
  'north-carolina': northCarolina,
  pennsylvania,
  shokaku,
  soryu,
  'south-dakota': southDakota,
  tennessee,
  tone,
  warspite,
  wasp,
  yorktown: enterprise,
}
