import type { Part, Point, ShipRecord } from '../record.ts'
import { allenMSumner } from './allen-m-sumner.ts'

/**
 * The Gearing class: the Allen M. Sumner design lengthened 14 feet amidships, 390 feet 6 inches over all against
 * 376 feet 6 inches, the added length in her machinery spaces between the funnels, with the same armament and
 * superstructure. No plan of the class was found in the round of sources looked at (the Bureau of Ships' camouflage
 * design 28D for the DD-710 class is listed by the Naval History and Heritage Command without a reproduction of its
 * drawings), so her record is the Sumners' (`allen-m-sumner.ts`, traced from Design 27D for the DD-692 class)
 * lengthened: everything abaft the after funnel's forward end stays, everything forward of it is moved 14 feet
 * forward, and her hull, main deck and deckhouse are stretched over the gap, at the same breadths. The deckhouse's
 * stretch is marked as a departure from that plan.
 */

const SUMNER_FT = 376.5
const GEARING_FT = 390.5
/** Where the 14 feet go in, in the Sumners' hundredths: between the after funnel and the forward tube mount. */
const CUT = 46.6
const GAP = (14 / SUMNER_FT) * 100
/** The Sumners' hundredths to the Gearings'. */
const K = SUMNER_FT / GEARING_FT

const round = (v: number): number => Math.round(v * 100) / 100
/** A station of the Sumners' plan in the Gearings' hundredths, the stretch moving what lies forward of the cut. */
const at = (x: number): number => round((x >= CUT ? x + GAP : x) * K)
const across = (y: number): number => round(y * K)
const point = ([x, y]: Point): Point => [at(x), across(y)]
/** A point moved with its part, by `shift` of the Sumners' hundredths. */
const moved = (shift: number) => ([x, y]: Point): Point => [round((x + shift) * K), across(y)]

const source = 'the class\'s written record (src/data/classes/gearing.json: Wikipedia, "Gearing-class destroyer", and Conway\'s, as remembered): the Allen M. Sumner design lengthened 14 feet amidships, between the funnels'

/** Her hull: the Sumners' half breadths, the breadth at the cut held over the added 14 feet. */
function hull(sumner: readonly Point[]): Point[] {
  const out: Point[] = []
  for (let i = 0; i < sumner.length; i++) {
    const [x, y] = sumner[i]!
    const next = sumner[i + 1]
    out.push(point([x, y]))
    if (next && x < CUT && next[0] >= CUT) {
      const yCut = y + ((next[1] - y) * (CUT - x)) / (next[0] - x)
      out.push([round(CUT * K), across(yCut)], [round((CUT + GAP) * K), across(yCut)])
    }
  }
  return out
}

/** Her deckhouse, drawn out across the cut. */
const STRETCHED = new Set(['afterHouse', 'foreHouse'])

/** A part of the Sumners' record placed on the Gearings' hull. */
function lengthened(p: Part): Part {
  if (p.kind === 'deck') {
    return { ...p, ...(p.half && { half: p.half.map(point) }), ...(p.poly && { poly: p.poly.map(point) }), ...(p.hull && { hull: { ...p.hull, from: at(p.hull.from), to: at(p.hull.to) } }) }
  }
  if (p.kind === 'block' && p.id !== undefined && STRETCHED.has(p.id)) {
    const half = p.half!.map(point)
    const crosses = p.half!.some(([x]) => x < CUT) && p.half!.some(([x]) => x >= CUT)
    return { ...p, half, ...(crosses && { offPlan: { plan: 'differs', source, drawn: 'the Allen M. Sumner class\'s deckhouse, 14 feet shorter', what: 'deckhouse lengthened' } }) }
  }
  // Everything else moves whole, by where it starts.
  const xs = stationsOf(p)
  const shift = Math.min(...xs) >= CUT ? GAP : 0
  const m = moved(shift)
  const x = (v: number): number => round((v + shift) * K)
  switch (p.kind) {
    case 'block':
    case 'funnel':
      return {
        ...p,
        ...(p.half && { half: p.half.map(m) }),
        ...(p.poly && { poly: p.poly.map(m) }),
        ...(p.rect && { rect: [x(p.rect[0]), x(p.rect[1]), across(p.rect[2]), across(p.rect[3])] }),
        ...(p.circle && { circle: [x(p.circle[0]), across(p.circle[1]), across(p.circle[2])] }),
        ...(p.oval && { oval: [x(p.oval[0]), x(p.oval[1]), across(p.oval[2]), across(p.oval[3])] }),
        ...(p.capsule && { capsule: [x(p.capsule[0]), x(p.capsule[1]), across(p.capsule[2]), across(p.capsule[3])] }),
      } as Part
    case 'gun':
      return { ...p, x: x(p.x), y: across(p.y), length: across(p.length), ...(p.r !== undefined && { r: across(p.r) }) }
    case 'mast':
      return { ...p, x: x(p.x), legs: p.legs.map(m), platform: across(p.platform) }
    case 'mount':
      return { ...p, rect: [x(p.rect[0]), x(p.rect[1]), across(p.rect[2]), across(p.rect[3])], barrels: p.barrels.map(m), length: across(p.length) }
    case 'tub':
      return { ...p, x: x(p.x), y: across(p.y), r: across(p.r) }
    case 'turret':
      return { ...p, half: p.half.map(m), barbette: [x(p.barbette[0]), across(p.barbette[1])], barrels: p.barrels.map(across), muzzle: x(p.muzzle) }
    default:
      throw new Error(`gearing: no way to lengthen a ${p.kind}`)
  }
}

/** The stations a part reaches, in the Sumners' hundredths. */
function stationsOf(p: Part): number[] {
  switch (p.kind) {
    case 'block':
    case 'funnel':
      if (p.half) return p.half.map(([x]) => x)
      if (p.poly) return p.poly.map(([x]) => x)
      if (p.rect) return [p.rect[0], p.rect[1]]
      if (p.circle) return [p.circle[0] - p.circle[2]]
      if (p.oval) return [p.oval[0], p.oval[1]]
      if (p.capsule) return [p.capsule[0], p.capsule[1]]
      return [0]
    case 'gun':
    case 'mast':
    case 'tub':
      return [p.x]
    case 'mount':
      return [p.rect[0], p.rect[1]]
    case 'turret':
      return p.half.map(([x]) => x)
    default:
      return [0]
  }
}

export const gearing: ShipRecord = {
  name: 'Gearing class',
  asOf: 'as completed in 1945: the Allen M. Sumner class\'s camouflage design of October 1944, lengthened',
  planLengthFt: GEARING_FT,
  hull: hull(allenMSumner.hull),
  hullZ: allenMSumner.hullZ,
  parts: allenMSumner.parts.map(lengthened),
  leftOut: allenMSumner.leftOut?.map((l) => ({ ...l, at: [at(l.at[0]), at(l.at[1]), across(l.at[2]), across(l.at[3])] })),
}
