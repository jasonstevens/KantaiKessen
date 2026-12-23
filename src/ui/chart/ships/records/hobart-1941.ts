import type { Part, ShipRecord } from '../record.ts'
import { perth } from './perth.ts'

/**
 * HMAS Hobart as she came into the war with Japan, December 1941 to her refit at Sydney of October 1942. No plan of
 * her own was found; she and Perth were sisters of one design (Apollo and Amphion), so her record is Perth's
 * (`perth.ts`, traced from Portsmouth Dockyard's "as fitted" plans of Amphion, June 1939, National Archives of
 * Australia) with her own differences, each part that is not as that plan draws it `offPlan`:
 *
 * - her catapult and Walrus were landed at Sydney in June 1941 and not put back in the war (the Sea Power Centre's
 *   history of her; Wikipedia, after Cassells and Bastock), so neither is drawn; the seaplane crane is kept as the
 *   plan draws it, no source found saying whether it went with them;
 * - Perth's changes of her Cockatoo refit of 1941 are not Hobart's: her quadruple 0.5-inch machine guns stand where
 *   the plan draws them, abreast the bridge, and she has none of Perth's Oerlikons;
 * - the pom-pom fitted at Colombo in December 1941 (Keith Barry's diary, kept aboard) is drawn, four-barrelled, on the
 *   quarterdeck abaft Y turret, where the Australian War Memorial's photograph of her of 8 June 1943 (C227586) has "a quadruple 2 pounder
 *   AA mounting on the quarterdeck"; its exact place there is estimated.
 *
 * Her third quadruple 0.5-inch mount stood in a place no source found gives, and is not drawn; nor is her radar.
 */
const colombo = 'Keith Barry, diary kept aboard HMAS Hobart (diggerhistory.info): at Colombo, 20 and 21 December 1941, "a Multiple Pom Pom gun" was fitted "onto the Quarter Deck"; drawn quadruple and placed after the Australian War Memorial\'s photograph of 8 June 1943 (C227586), its exact place there estimated'

/** Perth's own changes of 1941 and her aircraft gear, which Hobart didn't have. */
function isPerthOnly(p: Part): boolean {
  if (p.kind === 'aircraft') return true
  if (p.kind === 'block' && 'rect' in p && p.rect !== undefined && p.rect[0] === 48.45) return true // the catapult
  const what = p.offPlan?.what
  return what === 'quadruple 0.5-inch machine guns' || what === '20 mm Oerlikon'
}

/** A quadruple 0.5-inch machine gun mount trained abeam on the platform abreast the bridge, as the plan draws it. */
const bridgeQuad: Part = {
  kind: 'mount',
  rect: [65.75, 66.45, 3.6, 4.15],
  dir: 90,
  barrels: [[65.9, 4.15], [66.03, 4.15], [66.17, 4.15], [66.3, 4.15]],
  length: 0.5,
  z: 37,
  mirror: true,
}

/** The quadruple pom-pom on the centre line of the quarterdeck abaft Y turret, trained aft. */
export const hobartPomPom: Part = {
  kind: 'mount',
  offPlan: { plan: 'added', source: colombo, what: 'four-barrelled pom-pom' },
  rect: [11.2, 12.4, -0.6, 0.6],
  dir: 180,
  barrels: [[11.2, -0.36], [11.2, -0.12], [11.2, 0.12], [11.2, 0.36]],
  length: 0.5,
  z: 20,
}

export const hobart1941: ShipRecord = {
  ...perth,
  name: 'Modified Leander (Hobart, 1941) class',
  asOf: 'December 1941 to October 1942 (Hobart)',
  parts: [...perth.parts.filter((p) => !isPerthOnly(p)), bridgeQuad, hobartPomPom],
  leftOut: [],
}
