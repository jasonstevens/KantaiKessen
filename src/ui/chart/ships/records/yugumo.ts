import type { OffPlan } from '../record.ts'
import { kageroClass } from './kageroClass.ts'

const WRITTEN = 'Wikipedia, "Yūgumo-class destroyer", and the works it cites (as her class data does)'

/**
 * The Yugumo class, built from what she shares with the Kagero class (`kageroClass.ts`, which says what is the same
 * in the two and what differs). No plan of a Yugumo was found: her record is Kagero's general arrangement at her own
 * length, 119.17 metres overall (391 feet; the class data), every part marked so. Her own difference seen from above
 * is the bridge: her compass bridge's face raked back where Kagero's is upright (the written record), drawn here with
 * its front set back half a unit at the level's foot, where the raked face starts, and marked. Her Type D mounts,
 * elevating to 75 degrees for high-angle fire, are the Type C's houses at this scale. As completed, 1941-43, and as the
 * class data has her (8 December 1941, three twin mounts, two twin 25 mm); as with the Kagero class, No. 2 mount gave way
 * to 25 mm in most of the class from 1943-44, a dated fit not built.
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
