import type { OffPlan } from '../record.ts'
import { KAGERO_BRIDGE, kageroClass, withLightFit } from './kageroClass.ts'

/**
 * The Kagero class, from the Imperial Navy's own general arrangement of Kagero as built (`kageroClass.ts` says how,
 * and what she shares with the Yugumo class). As completed, 1939-41, and as the class data has her at 8 December 1941:
 * three twin 12.7 cm mounts, two twin 25 mm, no radar. Her later fits, at the end of this file, are this record
 * with their light guns, each marked: the twins by the after funnel made triples and a twin before the bridge (1943),
 * and No. 2 mount (the after superfiring one) landed for two triples (late 1943). The singles of 1944 are not placed
 * (no source found gives their stations), nor the radars, the chart drawing none.
 */
export const kagero = kageroClass({
  name: 'Kagero class',
  lengthFt: 389,
  asOf: 'Kagero as completed, November 1939, from her general arrangement',
  compassBridge: KAGERO_BRIDGE,
})

const RECORDS = "combinedfleet.com's tabular records of movement of the class (Yukikaze's, yukika_t.htm, and the others'); Navypedia, \"KAGERO destroyers\"; Wikipedia (Japanese), \"陽炎型駆逐艦\", after 写真日本の軍艦11, p. 120"
const BRIDGE_TWIN: OffPlan = { plan: 'added', what: 'twin 25 mm mount on a bandstand before the bridge', source: `Yukikaze's refit of May 1943, "twin 25mm machine guns added on bandstand forward of bridge" (${RECORDS}); its station estimated` }
const FUNNEL_TRIPLES: OffPlan = { plan: 'differs', drawn: 'a twin 25 mm mount', what: 'triple 25 mm mount', source: `the after funnel's twins "replaced by triple mountings", Yukikaze's refit of May 1943 (${RECORDS})` }

/** From 1943 (Yukikaze, May 1943): two triple and one twin 25 mm. */
export const kagero1943 = withLightFit(kagero, {
  name: 'Kagero class (1943)',
  asOf: 'Yukikaze from June 1943: the general arrangement with her light guns of May 1943',
  bridgeTwin: BRIDGE_TWIN,
  funnelTriples: FUNNEL_TRIPLES,
})

/** From late 1943: No. 2 mount landed for two triples; four triple and one twin 25 mm. */
export const kagero1944 = withLightFit(kagero, {
  name: 'Kagero class (1944)',
  asOf: 'the class from its refits of late 1943: the general arrangement with No. 2 mount landed for 25 mm (the singles of 1944 not placed: no source found gives their stations)',
  bridgeTwin: BRIDGE_TWIN,
  funnelTriples: FUNNEL_TRIPLES,
  mountTriples: { plan: 'differs', drawn: 'No. 2 twin 12.7 cm mount', what: 'triple 25 mm mount', source: `"X" turret removed and replaced by two triple 25 mm mounts, on its platform (${RECORDS}); their stations estimated` },
})
