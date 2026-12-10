import type { Part, ShipRecord } from '../record.ts'
import { takao } from './takao.ts'

/**
 * Maya as rebuilt at Yokosuka as an anti-aircraft cruiser, December 1943 to April 1944. No drawing of her as rebuilt
 * under a free licence was found (Wikimedia Commons searched 11 December 2026; ONI 41-42 and ONI 222-J have no sheet
 * of her after the rebuild), so her record is the Takao class's (`takao.ts`, a full tracing of ONI 41-42's Atago
 * class sheet of October 1942) with the rebuild's changes, each part that is not as that sheet draws it `offPlan`:
 *
 * - her third turret landed, and two triple 25 mm mounts on a platform in its place;
 * - six twin 12.7 cm high-angle mounts, three a side, for the four single 12 cm guns; the third pair's station
 *   between the others is estimated;
 * - thirteen triple 25 mm mounts in all; the places of all but the two on the third turret's site are estimated,
 *   along the shelter deck's edges and on the quarterdeck.
 *
 * Her hull and bridge stay the sheet's, which draws Takao and Atago as modernised in 1938-39: Maya was never given
 * their bulges (her beam 19 metres to their 20.4) or their reduced bridge, so she is drawn about 7 per cent too broad
 * and her bridge too small. Her nine single 25 mm guns stood in places no source found gives, and are not drawn.
 */
const rebuild = 'her written record: rebuilt as an anti-aircraft cruiser at Yokosuka, December 1943 to April 1944, her No. 3 turret and her old anti-aircraft guns replaced by six twin 12.7 cm mounts and thirteen triple 25 mm mounts (Wikipedia, "Japanese cruiser Maya" and "Takao-class cruiser")'
const placed = `${rebuild}; its place on her is estimated, no plan of her after the rebuild being found`

/** A triple 25 mm mount, its body's middle at x, y, trained abeam to the side it stands on (or ahead, on the centre line). */
function triple(x: number, y: number, z: number, source: string): Part {
  const out = y >= 0 ? 1 : -1
  const edge = y + out * 0.22
  return {
    kind: 'mount',
    offPlan: { plan: 'added', source, what: 'triple 25 mm mount' },
    rect: [x - 0.35, x + 0.35, y - 0.22, y + 0.22],
    dir: out === 1 ? 90 : -90,
    barrels: [[x - 0.13, edge], [x, edge], [x + 0.13, edge]],
    length: 0.45,
    z,
  }
}

/** A twin 12.7 cm mount in its shield, trained abeam, at x on the starboard side, mirrored to port. */
function twin(x: number, source: string): Part[] {
  return [
    { kind: 'tub', offPlan: { plan: 'added', source, what: 'twin 12.7 cm mount\'s tub' }, x, y: 3.4, r: 1.3, z0: 24.6, z: 28, mirror: true },
    {
      kind: 'mount',
      offPlan: { plan: 'added', source, what: 'twin 12.7 cm mount' },
      rect: [x - 0.65, x + 0.65, 2.7, 3.85],
      dir: 90,
      barrels: [[x - 0.25, 3.85], [x + 0.25, 3.85]],
      length: 1.25,
      z: 31,
      mirror: true,
    },
  ]
}

/** The third turret, which the rebuild landed: the one with its house's front at station 70.4. */
function isThirdTurret(p: Part): boolean {
  return p.kind === 'turret' && p.half.some(([x]) => x === 70.4)
}

/** The single 12 cm guns and their tubs, which the twin 12.7 cm mounts replaced. */
function isOldHighAngleGun(p: Part): boolean {
  if (p.kind === 'tub') return p.x === 46.1 || p.x === 55.4
  if (p.kind === 'mount') return p.rect[0] === 45.45 || p.rect[0] === 54.9
  return false
}

/** The searchlights abreast the forward funnel, where the third pair of twin mounts is drawn. */
function isSearchlightAbreastFunnel(p: Part): boolean {
  return p.kind === 'searchlight' && p.x === 50.95
}

export const mayaAntiAircraft: ShipRecord = {
  ...takao,
  name: 'Maya (anti-aircraft cruiser)',
  asOf: 'as rebuilt, April 1944',
  parts: [
    ...takao.parts.filter((p) => !isThirdTurret(p) && !isOldHighAngleGun(p) && !isSearchlightAbreastFunnel(p)),
    // The platform on the third turret's barbette, with its two triple 25 mm mounts.
    { kind: 'block', offPlan: { plan: 'added', source: rebuild, what: 'platform in the third turret\'s place' }, circle: [72, 0, 1.4], z0: 18, z: 24, colour: 'steel', receives: true },
    triple(72, -0.6, 26, rebuild),
    triple(72, 0.6, 26, rebuild),
    // The six twin 12.7 cm mounts.
    ...twin(46.1, rebuild),
    ...twin(50.9, placed),
    ...twin(55.4, rebuild),
    // The other eleven triple 25 mm mounts: five a side along the shelter deck's edges, one on the quarterdeck.
    ...[42.2, 48.6, 53.1, 59.5, 63].flatMap((x) => [triple(x, 4.4, 27, placed), triple(x, -4.4, 27, placed)]),
    triple(18.6, 0, 20, placed),
  ],
  leftOut: [
    { what: 'the third turret', at: [67.3, 73.7, -1.45, 1.45], source: rebuild },
    { what: 'the four single 12 cm guns in their tubs', at: [44.8, 56.7, -5.1, 5.1], source: rebuild },
    { what: 'the searchlights abreast the forward funnel, where the third pair of twin 12.7 cm mounts is drawn', at: [50.3, 51.6, -3.8, 3.8], source: placed },
  ],
}
