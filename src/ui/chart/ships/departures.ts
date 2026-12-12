/**
 * Where a ship's record departs from her plan (`record.ts`, `OffPlan` and `LeftOut`), gathered for the gallery to
 * mark on her picture and list: each part not as the plan draws it, with its source, and each thing the plan draws
 * that the record leaves out. Like parts from one source (a carrier's lifts, a pair of mounts) are one entry.
 */
import type { LeftOut, OffPlan, Part, ShipRecord } from './record.ts'

type Box = [number, number, number, number]

export interface Departure {
  /** What it is, as the list names it: "Funnel", "Lifts". */
  what: string
  /** 'added', 'differs', or 'leftOut' for what the plan draws and the record doesn't. */
  plan: OffPlan['plan'] | 'leftOut'
  source: string
  /** For 'differs': what the plan draws. */
  drawn?: string
  /** Where each of them lies, in the record's units. */
  boxes: Box[]
}

/** One per line, in name order. */
const NAMES: Record<Part['kind'], string> = {
  aircraft: 'Aircraft',
  block: 'Structure',
  casemate: 'Casemate gun',
  catapult: 'Catapult',
  chain: 'Anchor chain',
  deck: 'Deck',
  dots: 'Fittings',
  funnel: 'Funnel',
  gun: 'Gun',
  hatch: 'Hatch',
  jib: 'Boom',
  lift: 'Lift',
  line: 'Painted line',
  mast: 'Mast',
  mount: 'Gun mount',
  ring: 'Painted ring',
  searchlight: 'Searchlight',
  stripes: 'Painted lines',
  track: 'Catapult track',
  tub: 'Tub',
  turret: 'Turret',
  wires: 'Arrester wires',
}

const around = (x: number, y: number, r: number): Box => [x - r, x + r, y - r, y + r]
const span = (points: readonly (readonly [number, number])[]): Box => {
  const xs = points.map(point => point[0])
  const ys = points.map(point => point[1])
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
}

/** Where a part lies, as a box in the record's units: on the side it is given, before any mirroring. */
export function footprintOf(part: Part, record: ShipRecord): Box | undefined {
  switch (part.kind) {
    case 'aircraft':
      return span(part.at)
    case 'casemate':
      return around(part.x, part.y, part.r ?? 0.45)
    case 'catapult':
      return [part.x0, part.x1, part.y - part.width, part.y + part.width]
    case 'chain':
      return span(part.points)
    case 'dots':
      return span(part.at)
    case 'gun':
      return around(part.x, part.y, part.r ?? 0.3)
    case 'hatch':
      return part.rect
    case 'jib':
      return span([part.from, part.to])
    case 'lift':
      return [part.x - part.length / 2, part.x + part.length / 2, part.y - part.width / 2, part.y + part.width / 2]
    case 'line':
      return span(part.points)
    case 'mast':
      return around(part.x, part.y, Math.max(part.platform, 0.3))
    case 'mount':
      return part.rect
    case 'ring':
      return around(part.circle[0], part.circle[1], part.circle[2])
    case 'searchlight':
    case 'tub':
      return around(part.x, part.y, part.r)
    case 'stripes':
      return [part.from, part.to, Math.min(...part.y) - 0.2, Math.max(...part.y) + 0.2]
    case 'track':
      return [part.from, part.to, part.y - 0.2, part.y + 0.2]
    case 'turret': {
      const [x0, x1, , y1] = span(part.half)
      const y = part.y ?? 0
      return [x0, x1, y - y1, y + y1]
    }
    case 'wires':
      return [part.from, part.to, -part.halfWidth, part.halfWidth]
    case 'block':
    case 'deck':
    case 'funnel': {
      if ('rect' in part && part.rect) return part.rect
      if ('oval' in part && part.oval) return part.oval
      if ('capsule' in part && part.capsule) return part.capsule
      if ('circle' in part && part.circle) return around(part.circle[0], part.circle[1], part.circle[2])
      if (part.poly) return span(part.poly)
      if (part.half) {
        const [x0, x1, , y1] = span(part.half)
        return [x0, x1, -y1, y1]
      }
      if (part.kind === 'deck' && part.hull) {
        const wide = Math.max(...record.hull.map(point => point[1]))
        return [part.hull.from, part.hull.to, -wide, wide]
      }
      return undefined
    }
  }
}

/** Every departure from her plan, in the order her record gives them, like ones together. */
export function departuresOf(record: ShipRecord): Departure[] {
  const out: Departure[] = []
  const add = (what: string, plan: Departure['plan'], source: string, drawn: string | undefined, boxes: Box[]): void => {
    const same = out.find(each => each.what === what && each.plan === plan && each.source === source && each.drawn === drawn)
    if (same) same.boxes.push(...boxes)
    else out.push({ what, plan, source, ...(drawn !== undefined && { drawn }), boxes })
  }
  for (const part of record.parts) {
    if (!part.offPlan) continue
    const box = footprintOf(part, record)
    const mirrored = 'mirror' in part && part.mirror
    const boxes: Box[] = !box ? [] : mirrored ? [box, [box[0], box[1], -box[3], -box[2]]] : [box]
    const name = part.offPlan.what ?? (part.kind === 'block' && part.id === 'island' ? 'Island' : NAMES[part.kind])
    add(name, part.offPlan.plan, part.offPlan.source, part.offPlan.plan === 'differs' ? part.offPlan.drawn : undefined, boxes)
  }
  for (const each of record.leftOut ?? ([] as LeftOut[])) add(each.what[0]!.toUpperCase() + each.what.slice(1), 'leftOut', each.source, undefined, [each.at])
  return out
}
