/**
 * Checks a ship's record against what `scripts/tracePlan.ts` traced of her plan, and lists where they disagree
 * (`art/plans/README.md`, "Writing a full tracing"):
 *
 *   node scripts/planCheck.ts <name>
 *
 * Each check is one the record of a full tracing has been found wrong on before:
 *
 * - every funnel grating the plan prints has a funnel over it, with the grating as traced (its mouth and cells, not
 *   a ruled pattern), and the funnel the size of the casing traced round it;
 * - every casemate gun stands where the plan's round shield is, and is as long as its barrel is drawn out over the
 *   side (the `booms` the tracer took off the hull);
 * - every round fitting the plan draws (a shield, tub, searchlight or round house) has a part of the record centred
 *   on it, within 0.2, or lies inside one; one with nothing there is listed to confirm, as a printed shadow or a
 *   curved rail is traced round as well;
 * - no deck above the main decks is planked, without a reason: the levels above them are steel as a rule, so each
 *   planked deck raised above the lowest and running less than a quarter of her length (not a forecastle or
 *   quarterdeck) is listed to be confirmed against the plan.
 *
 * It also lists every departure the record marks from the plan (`offPlan`, `leftOut`) with its source, so each
 * is seen to be meant. Prints each disagreement, and exits with 1 if there are any but the last kind, which are only to be confirmed.
 * What the plan was not traced for (faces, gratings, booms) is not checked, and is said so.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Part, ShipRecord } from '../src/ui/chart/ships/record.ts'

type Point = [number, number]
type Box = [number, number, number, number]

interface Fit {
  faces?: { id: string; tone: number; circle?: [number, number, number] }[]
  gratings?: { id: string; box: Box; mouth?: Box; casing?: Box }[]
  booms?: Box[]
}

const root = join(import.meta.dirname, '..')
const name = process.argv[2]
if (!name) throw new Error('usage: node scripts/planCheck.ts <name>')
const text = readFileSync(join(root, 'art/plans/traced', `${name}.js`), 'utf8')
const fit = JSON.parse(text.slice(text.indexOf('] = ') + 4).trim()) as Fit
const { FITS, TRACED } = (await import('../src/ui/chart/ships/records/index.ts')) as {
  FITS: Record<string, readonly { name: string; record: ShipRecord }[]>
  TRACED: Record<string, ShipRecord>
}
// A record of a class at another date (`FITS`) is checked by its own tracing's name.
const record = TRACED[name] ?? Object.values(FITS).flat().find(each => each.name === name)?.record
if (!record) throw new Error(`no record ${name} in src/ui/chart/ships/records/index.ts`)

const round = (value: number): number => Math.round(value * 100) / 100
const problems: string[] = []
const confirm: string[] = []
const notes: string[] = []

/** A part's shape as its box, for the shapes a funnel or block can have. */
function boxOf(part: { half?: Point[]; poly?: Point[]; rect?: Box; circle?: [number, number, number]; capsule?: Box; oval?: Box }): Box | undefined {
  if (part.rect) return part.rect
  if (part.capsule) return part.capsule
  if (part.oval) return part.oval
  if (part.circle) return [part.circle[0] - part.circle[2], part.circle[0] + part.circle[2], part.circle[1] - part.circle[2], part.circle[1] + part.circle[2]]
  const points = part.poly ?? (part.half ? [...part.half, ...part.half.map(([x, y]): Point => [x, -y])] : undefined)
  if (!points) return undefined
  const xs = points.map(point => point[0])
  const ys = points.map(point => point[1])
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
}
const differ = (a: Box, b: Box): number => Math.max(...a.map((value, i) => Math.abs(value - b[i]!)))
const show = (box: Box): string => `[${box.map(round).join(', ')}]`

/** Each part, and a mirrored part again on the port side. */
const parts: Part[] = record.parts.flatMap((part): Part[] => {
  if (!('mirror' in part) || !part.mirror) return [part]
  const flip = (p: Point): Point => [p[0], -p[1]]
  const port = { ...part, mirror: false } as Record<string, unknown>
  if ('y' in part) port.y = -part.y
  if ('dir' in part) port.dir = -part.dir
  if ('rect' in part && part.rect) port.rect = [part.rect[0], part.rect[1], -part.rect[3], -part.rect[2]]
  if ('circle' in part && part.circle) port.circle = [part.circle[0], -part.circle[1], part.circle[2]]
  if ('poly' in part && part.poly) port.poly = part.poly.map(flip)
  if ('barrels' in part && part.kind === 'mount') port.barrels = part.barrels.map(flip)
  return [part, port as unknown as Part]
})

// Funnels and their gratings.
const funnels = parts.filter((part): part is Extract<Part, { kind: 'funnel' }> => part.kind === 'funnel')
if (!fit.gratings) notes.push('no faces traced, so no gratings or round fittings: give her source `faces` settings in scripts/tracePlan.ts')
for (const grating of fit.gratings ?? []) {
  const middle: Point = [(grating.box[0] + grating.box[1]) / 2, (grating.box[2] + grating.box[3]) / 2]
  // A grid of small fittings the tracer took for a grating, which the record leaves out on purpose.
  if ((record.leftOut ?? []).some(({ at }) => at[0] <= middle[0] && middle[0] <= at[1] && at[2] <= middle[1] && middle[1] <= at[3])) continue
  const funnel = funnels.find(each => {
    const box = boxOf(each)
    return box && box[0] <= middle[0] && middle[0] <= box[1] && box[2] <= middle[1] && middle[1] <= box[3]
  })
  if (!funnel) {
    problems.push(`${grating.id}: the plan prints a grating about ${round(middle[0])}, and no funnel of the record is over it`)
    continue
  }
  if (typeof funnel.grating !== 'object') {
    problems.push(`${grating.id}: the funnel about ${round(middle[0])} has ${funnel.grating ? 'a ruled grating' : 'no grating'}; the plan's is traced (planOutline.ts --fittings)`)
  } else if (grating.mouth && differ(funnel.grating.mouth, grating.mouth) > 0.1) {
    problems.push(`${grating.id}: the funnel's mouth is ${show(funnel.grating.mouth)}, the plan's ${show(grating.mouth)}`)
  }
  const box = boxOf(funnel)
  if (grating.casing && box && differ(box, grating.casing) > 0.15) problems.push(`${grating.id}: the funnel is ${show(box)}, its casing in the plan ${show(grating.casing)}`)
}
if (fit.gratings) {
  for (const funnel of funnels) {
    const box = boxOf(funnel)
    if (!box || !funnel.grating) continue
    const traced = fit.gratings.some(grating => grating.box[0] < box[1] && grating.box[1] > box[0])
    if (!traced) confirm.push(`the funnel about ${round((box[0] + box[1]) / 2)} has a grating, and none was found in the plan there: check it close up`)
  }
}

// Casemates: where the shields are, and how long the barrels.
const rounds = (fit.faces ?? []).flatMap(face => (face.circle ? [{ id: face.id, circle: face.circle }] : []))
const casemates = parts.filter((part): part is Extract<Part, { kind: 'casemate' }> => part.kind === 'casemate')
if (!fit.booms) notes.push('no booms traced, so casemate lengths are not checked: `booms` in her source takes guns drawn out over the side off the hull, and keeps them')
for (const gun of casemates) {
  const at = `the casemate at (${round(gun.x)}, ${round(gun.y)})`
  if (rounds.length > 0) {
    const nearest = rounds.map(each => ({ ...each, off: Math.hypot(each.circle[0] - gun.x, each.circle[1] - gun.y) })).sort((a, b) => a.off - b.off)[0]
    if (!nearest || nearest.off > 0.6) confirm.push(`${at}: no round shield traced near it (a printed shadow can hide one): check it close up`)
    else if (nearest.off > 0.15) problems.push(`${at}: its shield in the plan (${nearest.id}) is at (${round(nearest.circle[0])}, ${round(nearest.circle[1])})`)
  }
  const along: Point = [Math.cos((gun.dir * Math.PI) / 180), Math.sin((gun.dir * Math.PI) / 180)]
  const reach = (fit.booms ?? []).flatMap(([x0, x1, y0, y1]) => {
    // A barrel drawn out over the side: a boom starting about the gun's station, on its side, running the way it points.
    if (x1 < gun.x - 0.4 || x0 > gun.x + 0.4 || Math.sign(y0 + y1) !== Math.sign(gun.y)) return []
    const corners: Point[] = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]
    const out = Math.max(...corners.map(([x, y]) => (x - gun.x) * along[0] + (y - gun.y) * along[1]))
    return out > 0.5 ? [out] : []
  })
  if (reach.length > 0) {
    const drawn = Math.max(...reach)
    if (Math.abs(drawn - gun.length) > 0.25) problems.push(`${at}: its barrel is ${round(gun.length)} long, drawn ${round(drawn)} out from its shield's centre in the plan`)
  }
}

// Round fittings the plan draws, each with something of the record there: a part centred on it, or one it lies
// inside (a tub crossed by its gun's barrel is traced as two round halves, and a gun house's shaded side as a round
// face of its own). A dark round face with nothing there may be a printed shadow, or a curved rail at a platform's
// corner, as well as a fitting missed, so it is listed to confirm close up rather than called wrong.
interface Fitting {
  at: Point
  r: number
  box?: Box
}
const fittings: Fitting[] = parts.flatMap((part): Fitting[] => {
  switch (part.kind) {
    case 'casemate':
      return [{ at: [part.x, part.y], r: part.r ?? 0.45 }]
    case 'gun':
    case 'mast':
      return [{ at: [part.x, part.y], r: 0.4 }]
    case 'searchlight':
    case 'tub':
      return [{ at: [part.x, part.y], r: part.r }]
    case 'turret':
      return [{ at: [part.barbette[0], part.y ?? 0], r: part.barbette[1] }]
    case 'mount':
      return [{ at: [(part.rect[0] + part.rect[1]) / 2, (part.rect[2] + part.rect[3]) / 2], r: 0, box: part.rect }]
    case 'block':
    case 'funnel': {
      const box = boxOf(part)
      // Only what is small enough to be a fitting: a house or a deck holds whatever stands on it.
      if (!box || Math.max(box[1] - box[0], box[3] - box[2]) > 3) return []
      if ('circle' in part && part.circle) return [{ at: [part.circle[0], part.circle[1]], r: part.circle[2] }]
      return [{ at: [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2], r: 0, box }]
    }
    default:
      return []
  }
})
for (const { id, circle } of rounds) {
  const [x, y, r] = circle
  if (r < 0.2) continue
  const held = fittings.some(each => {
    const off = Math.hypot(each.at[0] - x, each.at[1] - y)
    if (off <= 0.2 || off <= each.r) return true
    return each.box !== undefined && each.box[0] <= x && x <= each.box[1] && each.box[2] <= y && y <= each.box[3]
  })
  if (held) continue
  // What the record leaves out on purpose, and says why.
  if ((record.leftOut ?? []).some(({ at }) => at[0] <= x && x <= at[1] && at[2] <= y && y <= at[3])) continue
  const nearest = fittings.map(each => ({ ...each, off: Math.hypot(each.at[0] - x, each.at[1] - y) })).sort((a, b) => a.off - b.off)[0]
  const near = nearest && nearest.off < 1.5 ? `; the nearest fitting of the record is at (${round(nearest.at[0])}, ${round(nearest.at[1])})` : ''
  confirm.push(`${id}: the plan draws something round at (${round(x)}, ${round(y)}), radius ${round(r)}, and the record has nothing there${near}: a fitting missed, or a printed shadow or curved rail? Check it close up`)
}

// Planked decks above the main decks.
const planked = parts.filter((part): part is Extract<Part, { kind: 'deck' }> => part.kind === 'deck' && part.surface === 'planking')
const lowest = Math.min(...planked.map(deck => deck.z))
/** How much of her length a deck runs: a main deck (her upper deck, forecastle or quarterdeck) runs much of it. */
const span = (deck: Extract<Part, { kind: 'deck' }>): number => (deck.hull ? deck.hull.to - deck.hull.from : (() => {
  const box = boxOf(deck)
  return box ? box[1] - box[0] : 100
})())
for (const deck of planked) {
  if (deck.z - lowest > 6 && span(deck) < 25) confirm.push(`the deck ${deck.id} is planked ${round(deck.z - lowest)} feet above the lowest planked deck: the levels above the main decks are steel as a rule; confirm it on the plan`)
}

// Where the record departs from the plan, each with its source: listed, not judged, so that every departure is
// seen to be meant (`art/plans/README.md`, "Where the record departs from the plan").
const { departuresOf } = await import('../src/ui/chart/ships/departures.ts')
for (const departure of departuresOf(record)) {
  const how = departure.plan === 'added' ? 'added' : departure.plan === 'differs' ? `differs (the plan draws ${departure.drawn})` : 'left out'
  console.log(`departs: ${departure.what}${departure.boxes.length > 1 ? ` (${departure.boxes.length})` : ''}, ${how}: ${departure.source}`)
}
for (const note of notes) console.log(`note: ${note}`)
for (const problem of problems) console.log(`wrong: ${problem}`)
for (const each of confirm) console.log(`confirm: ${each}`)
if (problems.length === 0) console.log(`${name}: nothing found wrong${confirm.length ? `, ${confirm.length} to confirm` : ''}`)
process.exitCode = problems.length > 0 ? 1 : 0
