import type { ShipRecord } from '../record.ts'
import { adelaide } from './adelaide.ts'
import { adelaide1942 } from './adelaide-1942.ts'
import { admiralen } from './admiralen.ts'
import { agano, agano1943, aganoEarly1944, aganoMid1944, yahagi } from './agano.ts'
import { akagi } from './akagi.ts'
import { akashi } from './akashi.ts'
import { akatsuki } from './akatsuki.ts'
import { akitsushima } from './akitsushima.ts'
import { akizuki } from './akizuki.ts'
import { alaska } from './alaska.ts'
import { allenMSumner } from './allen-m-sumner.ts'
import { americanTanker } from './american-tanker.ts'
import { aoba } from './aoba.ts'
import { argentinaMaru } from './argentina-maru.ts'
import { arkRoyal } from './ark-royal.ts'
import { asashio } from './asashio.ts'
import { atlanta } from './atlanta.ts'
import { attackTransport } from './attack-transport.ts'
import { australia } from './australia.ts'
import { australia1941 } from './australia-1941.ts'
import { britishTanker } from './british-tanker.ts'
import { britishTroopship } from './british-troopship.ts'
import { c2CargoShip } from './c2-cargo-ship.ts'
import { cachalot } from './cachalot.ts'
import { caledon } from './caledon.ts'
import { canberra } from './canberra.ts'
import { canberra1941 } from './canberra-1941.ts'
import { balao, gato, gato1942, tench } from './balao.ts'
import { baltimore } from './baltimore.ts'
import { barnegat } from './barnegat.ts'
import { bathurst } from './bathurst.ts'
import { bellona } from './bellona.ts'
import { benson } from './benson.ts'
import { bismarck } from './bismarck.ts'
import { bogue } from './bogue.ts'
import { brooklyn } from './brooklyn.ts'
import { buckley } from './buckley.ts'
import { cannon } from './cannon.ts'
import { casablanca } from './casablanca.ts'
import { chidori } from './chidori.ts'
import { chitose } from './chitose.ts'
import { cimarron, kennebec, suamico } from './cimarron.ts'
import { clemson } from './clemson.ts'
import { cleveland } from './cleveland.ts'
import { cleveland1942 } from './cleveland-1942.ts'
import { colorado } from './colorado.ts'
import { colossus } from './colossus.ts'
import { commencementBay } from './commencement-bay.ts'
import { currituck } from './currituck.ts'
import { danae } from './danae.ts'
import { deRuyter } from './de-ruyter.ts'
import { dido } from './dido.ts'
import { didoFourTurret } from './dido-four-turret.ts'
import { dixie } from './dixie.ts'
import { edinburgh } from './edinburgh.ts'
import { edsall } from './edsall.ts'
import { emerald } from './emerald.ts'
import { empireCargoShip } from './empire-cargo-ship.ts'
import { essex } from './essex.ts'
import { etorofu } from './etorofu.ts'
import { evarts } from './evarts.ts'
import { farragut } from './farragut.ts'
import { fiji } from './fiji.ts'
import { fijiNineGun } from './fiji-nine-gun.ts'
import { fletcher } from './fletcher.ts'
import { fletcher1942 } from './fletcher-1942.ts'
import { fubuki } from './fubuki.ts'
import { fulton } from './fulton.ts'
import { furutaka } from './furutaka.ts'
import { gearing } from './gearing.ts'
import { fuso } from './fuso.ts'
import { fuso1942 } from './fuso-1942.ts'
import { grafZeppelin } from './graf-zeppelin.ts'
import { gridley } from './gridley.ts'
import { grimsby } from './grimsby.ts'
import { hatsuharu } from './hatsuharu.ts'
import { hatsutaka } from './hatsutaka.ts'
import { hiryu } from './hiryu.ts'
import { hiyo } from './hiyo.ts'
import { hobart } from './hobart.ts'
import { hobart1941 } from './hobart-1941.ts'
import { hobart1945 } from './hobart-1945.ts'
import { hogIslander } from './hog-islander.ts'
import { hokokuMaru } from './hokoku-maru.ts'
import { hood } from './hood.ts'
import { hosho } from './hosho.ts'
import { i400 } from './i-400.ts'
import { illustrious } from './illustrious.ts'
import { independence } from './independence.ts'
import { iowa } from './iowa.ts'
import { ise } from './ise.ts'
import { iseHybrid } from './ise-hybrid.ts'
import { jacobVanHeemskerck } from './jacob-van-heemskerck.ts'
import { japaneseCargoLiner } from './japanese-cargo-liner.ts'
import { japaneseFreighter } from './japanese-freighter.ts'
import { japaneseSmallFreighter } from './japanese-small-freighter.ts'
import { japaneseTanker } from './japanese-tanker.ts'
import { japaneseTransport } from './japanese-transport.ts'
import { java } from './java.ts'
import { johnCButler } from './john-c-butler.ts'
import { junsen } from './junsen.ts'
import { kViii } from './k-viii.ts'
import { kXi } from './k-xi.ts'
import { kXiv } from './k-xiv.ts'
import { kaga } from './kaga.ts'
import { kagero, kagero1943, kagero1944 } from './kagero.ts'
import { kaichu } from './kaichu.ts'
import { kaidai } from './kaidai.ts'
import { kamikawaMaru } from './kamikawa-maru.ts'
import { kamikaze } from './kamikaze.ts'
import { kanawha } from './kanawha.ts'
import { kanimbla } from './kanimbla.ts'
import { katori, katori1942, katoriEscort } from './katori.ts'
import { kawasakiTanker } from './kawasaki-tanker.ts'
import { kent } from './kent.ts'
import { kingGeorgeV } from './king-george-v.ts'
import { kingGeorgeV1944 } from './king-george-v-1944.ts'
import { kiraisen } from './kiraisen.ts'
import { kitakami, kitakamiKaiten, kitakamiTransport } from './kitakami.ts'
import { kongo } from './kongo.ts'
import { kongo1942 } from './kongo-1942.ts'
import { kongoMaru } from './kongo-maru.ts'
import { kuma } from './kuma.ts'
import { lapwing } from './lapwing.ts'
import { leander } from './leander.ts'
import { lexington } from './lexington.ts'
import { libertyShip } from './liberty-ship.ts'
import { london } from './london.ts'
import { mahan } from './mahan.ts'
import { matsu } from './matsu.ts'
import { maya } from './maya.ts'
import { mayaAntiAircraft } from './maya-anti-aircraft.ts'
import { minekaze } from './minekaze.ts'
import { mizuho } from './mizuho.ts'
import { mogami } from './mogami.ts'
import { mogamiAircraftCruiser } from './mogami-aircraft-cruiser.ts'
import { mutsuki } from './mutsuki.ts'
import { myoko } from './myoko.ts'
import { nClass } from './n-class.ts'
import { nagara } from './nagara.ts'
import { nagato } from './nagato.ts'
import { nagato1942 } from './nagato-1942.ts'
import { nelson } from './nelson.ts'
import { nelson1942 } from './nelson-1942.ts'
import { nelson1943 } from './nelson-1943.ts'
import { nelson1945 } from './nelson-1945.ts'
import { nevada } from './nevada.ts'
import { nevadaRebuilt } from './nevada-rebuilt.ts'
import { newMexico } from './new-mexico.ts'
import { newOrleans } from './new-orleans.ts'
import { northCarolina } from './north-carolina.ts'
import { northampton } from './northampton.ts'
import { o19 } from './o-19.ts'
import { okinoshima } from './okinoshima.ts'
import { omaha } from './omaha.ts'
import { omahaTenGun } from './omaha-ten-gun.ts'
import { otori } from './otori.ts'
import { oyodo, oyodo1944 } from './oyodo.ts'
import { patoka } from './patoka.ts'
import { pennsylvania } from './pennsylvania.ts'
import { pennsylvania1943 } from './pennsylvania-1943.ts'
import { pensacola } from './pensacola.ts'
import { perth } from './perth.ts'
import { porpoise } from './porpoise.ts'
import { porter } from './porter.ts'
import { portland } from './portland.ts'
import { prinzEugen } from './prinz-eugen.ts'
import { ranger } from './ranger.ts'
import { renown } from './renown.ts'
import { revenge } from './revenge.ts'
import { ro100 } from './ro-100.ts'
import { robertHSmith } from './robert-h-smith.ts'
import { rodney } from './rodney.ts'
import { rodney1944 } from './rodney-1944.ts'
import { rudderow } from './rudderow.ts'
import { ryuho } from './ryuho.ts'
import { ryujo } from './ryujo.ts'
import { sClassSubmarine } from './s-class-submarine.ts'
import { salmon } from './salmon.ts'
import { saratogaRebuilt } from './saratoga-rebuilt.ts'
import { sargo } from './sargo.ts'
import { scharnhorst } from './scharnhorst.ts'
import { scottClass } from './scott-class.ts'
import { sendai } from './sendai.ts'
import { shimakaze } from './shimakaze.ts'
import { shinano } from './shinano.ts'
import { shiratsuyu } from './shiratsuyu.ts'
import { shokaku } from './shokaku.ts'
import { shokaku1941 } from './shokaku-1941.ts'
import { soryu } from './soryu.ts'
import { southDakota } from './south-dakota.ts'
import { southampton } from './southampton.ts'
import { standardCargoShip2A } from './standard-cargo-ship-2a.ts'
import { standardTanker2TL } from './standard-tanker-2tl.ts'
import { sumatra } from './sumatra.ts'
import { tClassSubmarine } from './t-class-submarine.ts'
import { t2Tanker } from './t2-tanker.ts'
import { tachibana } from './tachibana.ts'
import { tacoma } from './tacoma.ts'
import { taiho } from './taiho.ts'
import { taiyo } from './taiyo.ts'
import { takao } from './takao.ts'
import { tennessee } from './tennessee.ts'
import { tennesseeRebuilt } from './tennessee-rebuilt.ts'
import { tenryu } from './tenryu.ts'
import { tirpitz } from './tirpitz.ts'
import { tone } from './tone.ts'
import { tribalClass } from './tribal-class.ts'
import { tromp } from './tromp.ts'
import { typeB } from './type-b.ts'
import { typeCEscort } from './type-c-escort.ts'
import { typeDEscort } from './type-d-escort.ts'
import { typeIxc, typeIxc40 } from './type-ixc.ts'
import { typeIxd1Transport, typeIxd2 } from './type-ixd2.ts'
import { typeL } from './type-l.ts'
import { typeXb } from './type-xb.ts'
import { hiburi, ukuru } from './ukuru.ts'
import { unryu } from './unryu.ts'
import { vAndWClass } from './v-and-w-class.ts'
import { vestal } from './vestal.ts'
import { vulcan } from './vulcan.ts'
import { wakatake } from './wakatake.ts'
import { warEmergencyDestroyer } from './war-emergency-destroyer.ts'
import { warspite } from './warspite.ts'
import { wasp } from './wasp.ts'
import { westVirginiaRebuilt } from './west-virginia-rebuilt.ts'
import { yamato } from './yamato.ts'
import { yamato1942 } from './yamato-1942.ts'
import { yamato1944 } from './yamato-1944.ts'
import { york } from './york.ts'
import { yubari } from './yubari.ts'
import { zuiho } from './zuiho.ts'
import { enterprise } from './yorktown.ts'
import { yugumo, yugumo1943, yugumo1944 } from './yugumo.ts'

/** The classes drawn from a record of their own, by class: traced from a plan, or for want of one put together from the written record. The American fits of 1943 and 1944 (`farragut-1943` and the like) are drawn as before their refits: no plan of them is traced. One per line, in name order. */
export const TRACED: Readonly<Record<string, ShipRecord>> = {
  abukuma: nagara,
  adelaide,
  'adelaide-1942': adelaide1942,
  admiralen,
  agano,
  'agano-1943': agano1943,
  'agano-early-1944': aganoEarly1944,
  'agano-mid-1944': aganoMid1944,
  akagi,
  akashi,
  akatsuki,
  akitsushima,
  akizuki,
  alaska,
  'allen-m-sumner': allenMSumner,
  'american-tanker': americanTanker,
  aoba,
  'argentina-maru': argentinaMaru,
  'ark-royal': arkRoyal,
  asashio,
  atlanta,
  'attack-transport': attackTransport,
  australia,
  'australia-1941': australia1941,
  bagley: gridley,
  'bagley-1943': gridley,
  balao,
  baltimore,
  barnegat,
  bathurst,
  bellona,
  benham: gridley,
  'benham-1943': gridley,
  benson,
  'benson-1943': benson,
  bismarck,
  bogue,
  'british-tanker': britishTanker,
  'british-troopship': britishTroopship,
  brooklyn,
  'brooklyn-1944': brooklyn,
  buckley,
  'c2-cargo-ship': c2CargoShip,
  cachalot,
  caledon,
  canberra,
  'canberra-1941': canberra1941,
  cannon,
  casablanca,
  chidori,
  chitose,
  cimarron,
  clemson,
  cleveland,
  'cleveland-1942': cleveland1942,
  colorado,
  'colorado-1944': colorado,
  colossus,
  'commencement-bay': commencementBay,
  currituck,
  danae,
  'de-ruyter': deRuyter,
  dido,
  'dido-four-turret': didoFourTurret,
  dixie,
  edinburgh,
  edsall,
  emerald,
  'empire-cargo-ship': empireCargoShip,
  'enterprise-1943': enterprise,
  essex,
  etorofu,
  evarts,
  farragut,
  'farragut-1943': farragut,
  fiji,
  'fiji-nine-gun': fijiNineGun,
  fletcher,
  'fletcher-1942': fletcher1942,
  fubuki,
  fulton,
  furutaka,
  fuso,
  gato,
  gearing,
  gleaves: benson,
  'gleaves-1943': benson,
  'graf-zeppelin': grafZeppelin,
  gridley,
  'gridley-1943': gridley,
  grimsby,
  hatsuharu,
  hatsutaka,
  hiburi,
  hiryu,
  hiyo,
  hobart,
  'hobart-1941': hobart1941,
  'hobart-1945': hobart1945,
  'hog-islander': hogIslander,
  'hokoku-maru': hokokuMaru,
  hood,
  hosho,
  'i-400': i400,
  illustrious,
  independence,
  'indianapolis-1944': portland,
  indomitable: illustrious,
  iowa,
  ise,
  'ise-hybrid': iseHybrid,
  'j-class': nClass,
  'jacob-van-heemskerck': jacobVanHeemskerck,
  'japanese-cargo-liner': japaneseCargoLiner,
  'japanese-freighter': japaneseFreighter,
  'japanese-small-freighter': japaneseSmallFreighter,
  'japanese-tanker': japaneseTanker,
  'japanese-transport': japaneseTransport,
  java,
  jintsu: sendai,
  'john-c-butler': johnCButler,
  junsen,
  'k-viii': kViii,
  'k-xi': kXi,
  'k-xiv': kXiv,
  kaga,
  kagero,
  'kagero-1943': kagero1943,
  'kagero-1944': kagero1944,
  kaichu,
  kaidai,
  'kamikawa-maru': kamikawaMaru,
  kamikaze,
  kanawha,
  kanimbla,
  katori,
  'katori-1942': katori1942,
  'katori-escort': katoriEscort,
  'katori-escort-1944': katoriEscort,
  'katori-escort-1945': katoriEscort,
  'kawasaki-tanker': kawasakiTanker,
  kennebec,
  kent,
  'king-george-v': kingGeorgeV,
  'king-george-v-1944': kingGeorgeV1944,
  kiraisen,
  kitakami,
  'kitakami-kaiten': kitakamiKaiten,
  'kitakami-transport': kitakamiTransport,
  kongo,
  'kongo-maru': kongoMaru,
  kuma,
  lapwing,
  leander,
  lexington,
  'liberty-ship': libertyShip,
  london,
  mahan,
  'mahan-1944': mahan,
  matsu,
  maya,
  'maya-anti-aircraft': mayaAntiAircraft,
  // The Mikura class: the same size, guns and depth charge gear as the Hiburi, which was her design made simpler to build.
  mikura: hiburi,
  minekaze,
  'mississippi-1944': newMexico,
  mizuho,
  mogami,
  'mogami-aircraft-cruiser': mogamiAircraftCruiser,
  // The Momi class, whose design the Wakatakes repeat with a little more beam.
  momi: wakatake,
  mutsuki,
  myoko,
  'n-class': nClass,
  nagara,
  nagato,
  nelson,
  'nelson-1943': nelson1943,
  'nelson-1945': nelson1945,
  'nelson-late-1942': nelson1942,
  nevada,
  'nevada-rebuilt': nevadaRebuilt,
  'new-mexico': newMexico,
  'new-mexico-1943': newMexico,
  'new-orleans': newOrleans,
  nisshin: mizuho,
  norfolk: london,
  'north-carolina': northCarolina,
  northampton,
  'northampton-1944': northampton,
  'o-19': o19,
  okinoshima,
  omaha,
  'omaha-ten-gun': omahaTenGun,
  otori,
  oyodo,
  'oyodo-1944': oyodo1944,
  patoka,
  pennsylvania,
  'pennsylvania-1943': pennsylvania1943,
  pensacola,
  'pensacola-1944': pensacola,
  perth,
  porpoise,
  porter,
  'porter-1943': porter,
  portland,
  'portland-1944': portland,
  'prinz-eugen': prinzEugen,
  ranger,
  renown,
  repulse: renown,
  revenge,
  'ro-100': ro100,
  'robert-h-smith': robertHSmith,
  rodney,
  'rodney-1943': rodney,
  'rodney-1944': rodney1944,
  'rodney-late-1942': rodney,
  'ro-500': typeIxc,
  rudderow,
  ruler: bogue,
  ryuho,
  ryujo,
  's-class-submarine': sClassSubmarine,
  salmon,
  'salt-lake-city-1944': pensacola,
  'saratoga-rebuilt': saratogaRebuilt,
  sargo,
  'scharnhorst-battleship': scharnhorst,
  'scott-class': scottClass,
  sendai,
  shimakaze,
  // The Shimushu class: the Etorofus were her design with the bow and rudder simplified, the same from overhead but for more depth charges.
  shimushu: etorofu,
  shinano,
  shiratsuyu,
  shokaku,
  sims: gridley,
  'sims-1943': gridley,
  soryu,
  'south-dakota': southDakota,
  southampton,
  'st-louis': brooklyn,
  'st-louis-1944': brooklyn,
  'standard-cargo-ship-2a': standardCargoShip2A,
  'standard-tanker-2tl': standardTanker2TL,
  suamico,
  sumatra,
  't-class-submarine': tClassSubmarine,
  't2-tanker': t2Tanker,
  tachibana,
  tacoma,
  taiho,
  taiyo,
  takao,
  tench,
  tennessee,
  'tennessee-rebuilt': tennesseeRebuilt,
  tenryu,
  tirpitz,
  tone,
  'tribal-class': tribalClass,
  tromp,
  tuscaloosa: newOrleans,
  'type-b': typeB,
  'type-c-escort': typeCEscort,
  'type-d-escort': typeDEscort,
  'type-ixc': typeIxc,
  'type-ixc-40': typeIxc40,
  'type-ixd1-transport': typeIxd1Transport,
  'type-ixd2': typeIxd2,
  'type-l': typeL,
  'type-xb': typeXb,
  ukuru,
  unryu,
  'v-and-w-class': vAndWClass,
  vestal,
  vulcan,
  wakatake,
  'war-emergency-destroyer': warEmergencyDestroyer,
  warspite,
  wasp,
  'west-virginia-rebuilt': westVirginiaRebuilt,
  // The Wickes class, the Clemsons' forerunner: the same flush-deck ship from overhead (FM 30-50 draws them as one).
  wickes: clemson,
  yahagi,
  'yahagi-1945': aganoMid1944,
  yamato,
  york,
  yorktown: enterprise,
  yubari,
  yugumo,
  'yugumo-1943': yugumo1943,
  'yugumo-1944': yugumo1944,
  zuiho,
}

/**
 * A class's record for part of the war, where her fit changed: drawn while the chart's time is from `from` (if
 * given) until `until` (if given), times in seconds since the epoch. A class's record in `TRACED` is drawn at every
 * time none of her fits holds, and in the gallery.
 */
export interface DatedRecord {
  /** The name her tracing and plan are kept under in `art/plans/`: "pennsylvania-1943". */
  name: string
  from?: number
  until?: number
  record: ShipRecord
}

/** Records of a class at other dates than her own record, each class's in date order. */
export const FITS: Readonly<Record<string, readonly DatedRecord[]>> = {
  // Light guns added through 1943-44; her own record is as in October 1944.
  fuso: [{ name: 'fuso-1942', until: Date.UTC(1944, 0, 1) / 1000, record: fuso1942 }],
  // The fairwater whole and the 3-inch gun abaft it, until cut down and moved forward from late 1942.
  gato: [{ name: 'gato-1942', until: Date.UTC(1943, 0, 1) / 1000, record: gato1942 }],
  // Hiei and Kirishima, lost in November 1942, never had Kongo's and Haruna's refits of 1943-44.
  kongo: [{ name: 'kongo-1942', until: Date.UTC(1944, 0, 1) / 1000, record: kongo1942 }],
  // Mutsu was lost in June 1943; Nagato's light guns were added in 1944.
  nagato: [{ name: 'nagato-1942', until: Date.UTC(1944, 5, 1) / 1000, record: nagato1942 }],
  // Her war fit from her repair at Rosyth (to 20 April 1942); her refits of 1942-45 are classes of their own.
  nelson: [{ name: 'nelson-1942', from: Date.UTC(1942, 3, 20) / 1000, record: nelson1942 }],
  // Radar and more 25 mm guns at Kure in mid-1942 (Shokaku from 16 June; Zuikaku's date is not recorded).
  shokaku: [{ name: 'shokaku-1941', until: Date.UTC(1942, 6, 1) / 1000, record: shokaku1941 }],
  // Her own record is Yamato as in April 1945, after her refit at Kure from November 1944.
  yamato: [
    // As built, with her wing 6.1-inch turrets.
    { name: 'yamato-1942', until: Date.UTC(1944, 1, 1) / 1000, record: yamato1942 },
    // Wing turrets off and light guns added at Kure, Yamato from February 1944 and Musashi from April.
    { name: 'yamato-1944', from: Date.UTC(1944, 1, 1) / 1000, until: Date.UTC(1944, 10, 1) / 1000, record: yamato1944 },
  ],
}

/** The record a class is drawn from at a time: her fit then, or her own record. */
export function tracedAt(classId: string, time: number | undefined): ShipRecord | undefined {
  if (time !== undefined) {
    for (const fit of FITS[classId] ?? []) {
      if ((fit.from === undefined || time >= fit.from) && (fit.until === undefined || time < fit.until)) return fit.record
    }
  }
  return TRACED[classId]
}
