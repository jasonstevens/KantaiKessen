import type { OffPlan } from '../record.ts'
import { kageroClass, withLightFit } from './kageroClass.ts'

const WRITTEN = 'Wikipedia, "Yūgumo-class destroyer", and the works it cites (as her class data does)'

/**
 * The Yugumo class, built from what she shares with the Kagero class (`kageroClass.ts`, which says what is the same
 * in the two and what differs). No plan of a Yugumo was found: her record is Kagero's general arrangement at her own
 * length, 119.17 metres overall (391 feet; the class data), every part marked so. Her own difference seen from above
 * is the bridge: her compass bridge's face raked back where Kagero's is upright (the written record), drawn here with
 * its front set back half a unit at the level's foot, where the raked face starts, and marked. Her Type D mounts,
 * elevating to 75 degrees for high-angle fire, are the Type C's houses at this scale. As completed, 1941-43, and as the
 * class data has her (8 December 1941, three twin mounts, two twin 25 mm). Unlike the Kagero class she kept No. 2 mount
 * (Wikipedia (Japanese), "夕雲型駆逐艦", after photographs of late 1944; Navypedia says otherwise). The fits of the
 * ships completed later, at the end of this file, are this record with their light guns, each marked.
 */
const MARK: OffPlan = { plan: 'added', source: `Kagero's general arrangement (\`kagero-ndl-1945.png\`), the Yugumo class being her design repeated (${WRITTEN}), at Yugumo's 119.17 m` }

export const yugumo = kageroClass({
  name: 'Yugumo class',
  lengthFt: 391,
  asOf: 'as completed, 1941-43, drawn from Kagero\'s general arrangement',
  compassBridge: [[67.4, 0], [67.4, 0.15], [69.7, 1.5], [70, 1.73], [74.2, 1.73], [74.7, 1.3], [74.8, 0.6], [74.8, 0]],
  bridgeOffPlan: { plan: 'differs', drawn: "Kagero's compass bridge, its face upright to 75.3", source: `her compass bridge's face raked back, the Yugumo class's change to the bridge (${WRITTEN})` },
  mark: MARK,
})

const JA = 'Wikipedia (Japanese), "夕雲型駆逐艦", after 写真日本の軍艦11, p. 121, and 日本海軍全艦艇史, p. 630: Kiyoshimo\'s fit, May 1944'
const BRIDGE_TWIN: OffPlan = { plan: 'added', what: 'twin 25 mm mount on a bandstand before the bridge', source: `the third twin 25 mm of the ships completed in 1943 (Navypedia, "YUGUMO destroyers"), before the bridge as in Kiyoshimo (${JA}); its station estimated` }

/** Tamanami and the ships completed after her in 1943: three twin 25 mm. */
export const yugumo1943 = withLightFit(yugumo, {
  name: 'Yugumo class (1943)',
  asOf: 'Tamanami and the ships completed after her in 1943: three twin 25 mm',
  bridgeTwin: BRIDGE_TWIN,
})

/** Asashimo and the ships completed after her: four triple and one twin 25 mm. */
export const yugumo1944 = withLightFit(yugumo, {
  name: 'Yugumo class (1944)',
  asOf: 'Asashimo, Hayashimo, Akishimo and Kiyoshimo as completed, 1943-44: four triple and one twin 25 mm',
  bridgeTwin: BRIDGE_TWIN,
  funnelTriples: { plan: 'differs', drawn: 'a twin 25 mm mount', what: 'triple 25 mm mount', source: `two triples on the after funnel's platform, enlarged, where two twins were planned (${JA})` },
  foreFunnelTriples: { plan: 'added', what: 'platform abaft the fore funnel with two triple 25 mm mounts', source: `"a gun platform abaft the fore funnel too", with two triples (${JA}); its size and stations estimated` },
})
