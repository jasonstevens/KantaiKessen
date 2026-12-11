import { KAGERO_BRIDGE, kageroClass } from './kageroClass.ts'

/**
 * The Kagero class, from the Imperial Navy's own general arrangement of Kagero as built (`kageroClass.ts` says how,
 * and what she shares with the Yugumo class). As completed, 1939-41, and as the class data has her at 8 December 1941:
 * three twin 12.7 cm mounts, two twin 25 mm, no radar. From 1943 most of the class had No. 2 mount (the after
 * superfiring one) landed for two triple 25 mm mounts, and later more 25 mm and a Type 22 radar on the foremast: a
 * dated fit would draw that, and isn't built.
 */
export const kagero = kageroClass({
  name: 'Kagero class',
  lengthFt: 389,
  asOf: 'Kagero as completed, November 1939, from her general arrangement',
  compassBridge: KAGERO_BRIDGE,
})
