import type { ShipRecord } from '../record.ts'
import { akagi } from './akagi.ts'
import { aoba } from './aoba.ts'
import { asashio } from './asashio.ts'
import { colorado } from './colorado.ts'
import { essex } from './essex.ts'
import { furutaka } from './furutaka.ts'
import { fuso } from './fuso.ts'
import { hiryu } from './hiryu.ts'
import { hiyo } from './hiyo.ts'
import { hosho } from './hosho.ts'
import { independence } from './independence.ts'
import { iowa } from './iowa.ts'
import { ise } from './ise.ts'
import { iseHybrid } from './ise-hybrid.ts'
import { kaga } from './kaga.ts'
import { kent } from './kent.ts'
import { kongo } from './kongo.ts'
import { lexington } from './lexington.ts'
import { mogami } from './mogami.ts'
import { myoko } from './myoko.ts'
import { nagara } from './nagara.ts'
import { nagato } from './nagato.ts'
import { nevada } from './nevada.ts'
import { newMexico } from './new-mexico.ts'
import { northCarolina } from './north-carolina.ts'
import { pennsylvania } from './pennsylvania.ts'
import { ryuho } from './ryuho.ts'
import { ryujo } from './ryujo.ts'
import { shokaku } from './shokaku.ts'
import { soryu } from './soryu.ts'
import { southDakota } from './south-dakota.ts'
import { takao } from './takao.ts'
import { tennessee } from './tennessee.ts'
import { tone } from './tone.ts'
import { unryu } from './unryu.ts'
import { warspite } from './warspite.ts'
import { wasp } from './wasp.ts'
import { zuiho } from './zuiho.ts'
import { enterprise } from './yorktown.ts'

/** The classes drawn from a record of their own, by class: traced from a plan, or for want of one put together from the written record. One per line, in name order. */
export const TRACED: Readonly<Record<string, ShipRecord>> = {
  abukuma: nagara,
  akagi,
  aoba,
  asashio,
  canberra: kent,
  colorado,
  essex,
  furutaka,
  fuso,
  hiryu,
  hiyo,
  hosho,
  independence,
  iowa,
  ise,
  'ise-hybrid': iseHybrid,
  kaga,
  kagero: asashio,
  kent,
  kongo,
  lexington,
  maya: takao,
  mogami,
  myoko,
  nagara,
  nagato,
  nevada,
  'new-mexico': newMexico,
  'north-carolina': northCarolina,
  pennsylvania,
  ryuho,
  ryujo,
  shokaku,
  soryu,
  'south-dakota': southDakota,
  takao,
  tennessee,
  tone,
  unryu,
  warspite,
  wasp,
  yorktown: enterprise,
  zuiho,
}
