import type { Part, ShipRecord } from '../record.ts'
import { nelson1942, oerlikon } from './nelson-1942.ts'

/**
 * Rodney as she left her refit at Liverpool on 5 May 1942, the fit she would have taken east in the what-if
 * nelson-and-rodney-go-east. No drawing of her own under a free licence was found (Wikimedia Commons, December
 * 2026), and she and Nelson were built to one design, so her record is Nelson's of 1942 (`nelson-1942.ts`, on
 * Emoscopes' drawing of Nelson in 1931 with her wartime additions placed from ONI 201's sheet) with her own
 * differences, each part that is not as that drawing draws it `offPlan`. ONI 201's sheet draws the class as one,
 * noting only that Nelson's "forward director tower differs from that of Rodney" (its photograph of Nelson, 1942).
 *
 * Her differences, by her written record (Wikipedia, "HMS Rodney (29)", after Raven and Roberts, p. 264, Burt,
 * pp. 362-364, and "Brown & Brown" as it cites them, p. 100), checked against the photograph of her of 4 May 1942
 * (Lt H. W. Tomlin, Royal Navy official photographer, "HMS Rodney after refitting at Liverpool", IWM, Wikimedia
 * Commons, public domain), her starboard quarter:
 *
 * - the catapult on X turret's roof (by 1937) with her Walrus, which she kept until 1943 or 1944;
 * - a four-barrelled pom-pom on B turret's roof (Boston, 1941) where Nelson had an eight-barrelled one;
 * - her five eight-barrelled pom-poms where Nelson's stand: beside the funnel (1932 and later), on the quarterdeck
 *   (October 1938; the photograph shows it) and in the place of the after 6-inch directors (Boston, 1941);
 * - no quadruple 0.5-inch machine guns: replaced by pom-pom directors in her refit of February to May 1942;
 * - Oerlikons on X turret's roof (Royal Marines manning them there when a bomb struck it on 12 August 1942), two drawn
 *   either side of the catapult forward of the rangefinder hoods, their number and places not recorded.
 *
 * Not drawn: her other Oerlikons (seventeen were added in the refit, "to turret roofs, the superstructure and the
 * decks", none placed by a source found); her radar (the Type 273 lantern on her mainmast, which the photograph
 * shows, and the Types 281, 291, 284, 285, 282 and 283), too small to draw at the scales the chart shows her; and
 * whatever made her bridge tower's top differ from Nelson's, which no source found draws from overhead. Her crane
 * is drawn where Nelson's stands, to port of the bridge (her collapsible crane of 1937 stood abreast the bridge; the
 * photograph, from starboard, doesn't show which side). Her mainmast, searchlights and the towers about her funnel
 * are as Nelson's: the photograph shows them alike.
 */

const RODNEY = 'her written record (Wikipedia, "HMS Rodney (29)", after Raven and Roberts, p. 264, Burt, pp. 362-364, and "Brown & Brown" as it cites them, p. 100)'

/** Nelson's eight-barrelled pom-pom on B turret, and its tub. */
function isBTurretPomPom(p: Part): boolean {
  return p.offPlan?.what === 'eight-barrelled pom-pom (1942)' || p.offPlan?.what === 'pom-pom\'s tub (1942)'
}

/** Nelson's quadruple 0.5-inch guns and her Oerlikons on C turret. */
function isNelsonOnly(p: Part): boolean {
  if (p.kind === 'mount' && p.offPlan?.what === 'quadruple 0.5-inch machine guns') return true
  return (p.kind === 'gun' || p.kind === 'tub') && p.x === 48.6
}

const RODNEY_PARTS: Part[] = [
  // The four-barrelled pom-pom on B turret's roof, in a tub, trained ahead (Boston, 1941).
  { kind: 'tub', offPlan: { plan: 'added', source: `${RODNEY}: a quadruple 2-pounder on B turret in place of its two Oerlikons, at Boston, June to August 1941`, what: 'pom-pom\'s tub (1941)' }, x: 61.2, y: 0, r: 0.85, z0: 49.5, z: 52 },
  {
    kind: 'mount',
    offPlan: { plan: 'added', source: `${RODNEY}: a quadruple 2-pounder on B turret in place of its two Oerlikons, at Boston, June to August 1941`, what: 'four-barrelled pom-pom (1941)' },
    rect: [60.75, 61.65, -0.45, 0.45],
    dir: 0,
    barrels: [[61.65, -0.3], [61.65, -0.1], [61.65, 0.1], [61.65, 0.3]],
    length: 0.4,
    z: 54,
  },
  // The catapult on X turret's roof, along the turret's axis and out over its back, and her Walrus on it.
  { kind: 'catapult', offPlan: { plan: 'added', source: `${RODNEY}: a catapult on the roof of X turret by 1937, removed in May 1943 or early 1944`, what: 'catapult on X turret' }, x0: 45.6, x1: 53.6, y: 0, width: 0.5, z: 43 },
  { kind: 'aircraft', offPlan: { plan: 'added', source: `${RODNEY}: her Swordfish floatplane "soon replaced by a Supermarine Walrus"`, what: 'Walrus' }, spanM: 13.97, at: [[48.6, 0]], z: 47 },
  // Oerlikons on X turret's roof, either side of the catapult forward of the rangefinder hoods.
  ...oerlikon(51.2, 1.9, 40.7, 0, true, `${RODNEY}: Oerlikons on X turret's roof by August 1942 (Greene and Massignani, p. 251, as the article cites them); their number and places not recorded`, '1942'),
]

export const rodney: ShipRecord = {
  ...nelson1942,
  name: 'Nelson class (Rodney)',
  asOf: 'May 1942, after her refit at Liverpool',
  parts: [...nelson1942.parts.filter((p) => !isBTurretPomPom(p) && !isNelsonOnly(p)), ...RODNEY_PARTS],
}
