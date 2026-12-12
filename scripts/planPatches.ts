/**
 * Draws what `scripts/tracePlan.ts` traced from a plan over the plan itself, as pictures to write a ship's record
 * from (`art/plans/README.md`, "Writing a full tracing"):
 *
 *   node scripts/planPatches.ts <name> [from] [to] [--levels a,b] [--scale n] [--beam n] [--record] [--profile] [--faces]
 *
 * Writes `art/plans/patches/<name>-<from>-<to>.png`: the plan between `from` and `to` (percent of her length from
 * the stern, default all of her), enlarged `scale` times (default 2), ruled every 1 per cent of her length and every
 * unit either side of the centre line out to `beam` units (default 9), with every patch outlined in its level's colour and labelled with its id at
 * its seed point. `--levels` keeps only those levels. `--record` draws the ship's record over it too, its parts'
 * outlines in black, to check the record against the plan stretch by stretch. `--profile` draws the sheet's side
 * view instead, ruled at the same stations and every 5 feet above the waterline the tracer found, to read heights
 * from. `--faces` draws the plan's faces instead of its patches (its stretches of one flat tone, bounded by the edges
 * the plan draws: the decks and houses a record is written from), red, each labelled with its id and its tone, round
 * ones yellow; and the cells of each funnel's grating cyan, with the grating's id. The folder is not committed.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

interface Region {
  id: string
  level: string
  seed: [number, number]
  box: [number, number, number, number]
  outline: [number, number][]
  holes: [number, number][][]
}

interface Face {
  id: string
  tone: number
  seed: [number, number]
  box: [number, number, number, number]
  outline: [number, number][]
  holes: [number, number][][]
  circle?: [number, number, number]
}

interface Grating {
  id: string
  columns: [number, number][]
  rows: [number, number][]
  box: [number, number, number, number]
  edges: [number, number][]
  mouth?: [number, number, number, number]
  casing?: [number, number, number, number]
}

interface Fit {
  faces?: Face[]
  gratings?: Grating[]
  file: string
  profileFile?: string
  profile?: { waterline: number; pixelsPerFoot: number }
  toShip: [number, number, number, number, number, number]
  regions: Region[]
}

const root = join(import.meta.dirname, '..')
const args = process.argv.slice(2)
const flag = (name: string): string | undefined => {
  const at = args.indexOf(name)
  return at < 0 ? undefined : args.splice(at, 2)[1]
}
const levels = flag('--levels')?.split(',')
const scale = Number(flag('--scale') ?? 2)
const beam = Number(flag('--beam') ?? 9)
const withRecord = args.includes('--record')
const withProfile = args.includes('--profile')
const withFaces = args.includes('--faces')
const [name, from = '0', to = '100'] = args.filter((arg) => !['--record', '--profile', '--faces'].includes(arg))
if (!name) throw new Error('usage: node scripts/planPatches.ts <name> [from] [to] [--levels a,b] [--scale n] [--record]')

const text = readFileSync(join(root, 'art/plans/traced', `${name}.js`), 'utf8')
const fit = JSON.parse(text.slice(text.indexOf('] = ') + 4).trim()) as Fit
if (withFaces) {
  if (!fit.faces) throw new Error(`${name} has no faces traced: give her source \`faces\` settings in scripts/tracePlan.ts`)
  // Drawn as patches of their own levels, so the drawing below needs no second way of drawing them.
  fit.regions = [
    ...fit.faces.map((face) => ({ id: `${face.id} ${face.tone}`, level: face.circle ? 'round' : 'face', seed: face.seed, box: face.box, outline: face.outline, holes: face.holes })),
    ...(fit.gratings ?? []).flatMap((grating) => grating.columns.flatMap(([x0, x1], i) => grating.rows.map(([y0, y1], j) => ({
      id: i === 0 && j === 0 ? grating.id : '',
      level: 'grating',
      seed: [x0, y0 - 0.25] as [number, number],
      box: [x0, x1, y0, y1] as [number, number, number, number],
      outline: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as [number, number][],
      holes: [],
    })))),
    // Each funnel's casing as the tracer fitted it, and the edge points it was fitted to, as small squares.
    ...(fit.gratings ?? []).flatMap((grating) => [
      ...(grating.casing ? [capsule(grating.casing, `${grating.id} casing`)] : []),
      ...(grating.mouth ? [capsule(grating.mouth, `${grating.id} mouth`)] : []),
      ...grating.edges.map(([x, y]) => ({ id: '', level: 'grating', seed: [x, y] as [number, number], box: [x - 0.04, x + 0.04, y - 0.04, y + 0.04] as [number, number, number, number], outline: [[x - 0.04, y - 0.04], [x + 0.04, y - 0.04], [x + 0.04, y + 0.04], [x - 0.04, y + 0.04]] as [number, number][], holes: [] })),
    ]),
  ]
}
const imageFile = withProfile ? fit.profileFile : fit.file
if (!imageFile || (withProfile && !fit.profile)) throw new Error(`${name} has no side view traced`)
const bytes = readFileSync(join(root, 'art/plans', imageFile))
const plan = `data:image/${imageFile.endsWith('.png') ? 'png' : 'jpeg'};base64,${bytes.toString('base64')}`

/** A capsule [x0, x1, y0, y1] drawn as a patch of the casing level: its ends half-rounds the breadth of it. */
function capsule([x0, x1, y0, y1]: [number, number, number, number], id: string): Region {
  const r = (y1 - y0) / 2
  const y = (y0 + y1) / 2
  const outline: [number, number][] = []
  for (let i = 0; i <= 12; i++) outline.push([x1 - r + r * Math.sin((i / 12) * Math.PI), y - r * Math.cos((i / 12) * Math.PI)])
  for (let i = 0; i <= 12; i++) outline.push([x0 + r - r * Math.sin((i / 12) * Math.PI), y + r * Math.cos((i / 12) * Math.PI)])
  return { id, level: 'casing', seed: [x0, y1 + 0.3], box: [x0, x1, y0, y1], outline, holes: [] }
}

/** The outlines of a record's parts in ship units, each as a closed or open line. */
let outlines: [number, number][][] = []
if (withRecord) {
  const { TRACED, FITS } = (await import('../src/ui/chart/ships/records/index.ts')) as {
    TRACED: Record<string, unknown>
    FITS: Record<string, readonly { name: string; record: unknown }[]>
  }
  // A fit's record is found by its tracing's name, as planCheck.ts finds it.
  const fitRecord = Object.values(FITS).flat().find(each => each.name === name)?.record
  const record = (TRACED[name] ?? fitRecord) as { hull: [number, number][]; parts: Record<string, unknown>[] } | undefined
  if (!record) throw new Error(`no record ${name} in src/ui/chart/ships/records/index.ts`)
  outlines = outlinesOf(record)
}

function outlinesOf(record: { hull: [number, number][]; parts: Record<string, unknown>[] }): [number, number][][] {
  const out: [number, number][][] = []
  const whole = (half: [number, number][]): [number, number][] => [...half, ...half.slice().reverse().map(([x, y]): [number, number] => [x, -y])]
  out.push(whole(record.hull))
  for (const part of record.parts) {
    const mirror = part.mirror === true
    const add = (line: [number, number][]) => {
      out.push(line)
      if (mirror) out.push(line.map(([x, y]) => [x, -y]))
    }
    const rect = part.rect as [number, number, number, number] | undefined
    if (part.half) add(whole(part.half as [number, number][]))
    if (part.poly) add(part.poly as [number, number][])
    if (rect && part.kind !== 'hatch') add([[rect[0], rect[2]], [rect[1], rect[2]], [rect[1], rect[3]], [rect[0], rect[3]]])
    const circle = (part.circle as [number, number, number] | undefined) ?? (part.kind === 'tub' || part.kind === 'searchlight' ? [part.x, part.y, part.r] as [number, number, number] : undefined)
    if (circle) add(Array.from({ length: 24 }, (_, i): [number, number] => [circle[0] + circle[2] * Math.cos((i * Math.PI) / 12), circle[1] + circle[2] * Math.sin((i * Math.PI) / 12)]))
    const capsule = part.capsule as [number, number, number, number] | undefined
    if (capsule) add([[capsule[0], capsule[2]], [capsule[1], capsule[2]], [capsule[1], capsule[3]], [capsule[0], capsule[3]]])
    // An oval as the renderer draws it (`ovalOf` in src/ui/chart/ships/render.ts): a superellipse, squarer than an
    // ellipse.
    const oval = part.oval as [number, number, number, number] | undefined
    if (oval) {
      const [x0, x1, y0, y1] = oval
      add(Array.from({ length: 28 }, (_, i): [number, number] => {
        const c = Math.cos((2 * Math.PI * i) / 28)
        const s = Math.sin((2 * Math.PI * i) / 28)
        return [(x0 + x1) / 2 + ((x1 - x0) / 2) * Math.sign(c) * Math.abs(c) ** 0.7, (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sign(s) * Math.abs(s) ** 0.7]
      }))
    }
    if (part.kind === 'turret') add(whole(part.half as [number, number][]).map(([x, y]): [number, number] => [x, y + Number(part.y ?? 0)]))
    // A casemate's barrel: dir is degrees from the bow towards starboard, as the renderer takes it.
    if (part.kind === 'casemate') add([[Number(part.x), Number(part.y)], [Number(part.x) + Number(part.length) * Math.cos((Number(part.dir) * Math.PI) / 180), Number(part.y) + Number(part.length) * Math.sin((Number(part.dir) * Math.PI) / 180)]])
  }
  return out
}

function draw(plan: string, fit: Fit, from: number, to: number, scale: number, levels: string[] | undefined, outlines: [number, number][][], beam: number): Promise<string> {
  const [a, b, c, d, e, f] = fit.toShip
  const det = a * d - b * c
  const toPx = (x: number, y: number): [number, number] => [(d * (x - e) - c * (y - f)) / det, (-b * (x - e) + a * (y - f)) / det]
  const colours: Record<string, string> = { bright: '#00a0ff', light: '#00b43c', lit: '#ff7800', shadow: '#e600c8', paper: '#00a0ff', solid: '#e600c8', face: '#ff2020', round: '#ffd000', grating: '#00e0e0', casing: '#00ff60' }
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const corners = [toPx(from, -beam), toPx(to, -beam), toPx(from, beam), toPx(to, beam)]
      const left = Math.min(...corners.map((p) => p[0]))
      const top = Math.min(...corners.map((p) => p[1]))
      const width = Math.max(...corners.map((p) => p[0])) - left
      const height = Math.max(...corners.map((p) => p[1])) - top
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, left, top, width, height, 0, 0, canvas.width, canvas.height)
      const at = (x: number, y: number): [number, number] => {
        const [px, py] = toPx(x, y)
        return [(px - left) * scale, (py - top) * scale]
      }
      const line = (points: [number, number][], close: boolean) => {
        ctx.beginPath()
        points.forEach(([x, y], i) => (i ? ctx.lineTo(...at(x, y)) : ctx.moveTo(...at(x, y))))
        if (close) ctx.closePath()
        ctx.stroke()
      }
      ctx.font = '13px sans-serif'
      ctx.lineWidth = 1
      for (let x = Math.ceil(from); x <= to; x++) {
        ctx.strokeStyle = x % 5 ? 'rgba(150,150,150,0.35)' : 'rgba(90,90,90,0.6)'
        line([[x, -beam], [x, beam]], false)
        if (x % 5 === 0) {
          ctx.fillStyle = '#444'
          ctx.fillText(String(x), ...at(x + 0.08, 0.3 - beam))
        }
      }
      for (let y = -Math.floor(beam); y <= beam; y++) {
        ctx.strokeStyle = y ? 'rgba(150,150,150,0.25)' : 'rgba(90,90,90,0.6)'
        line([[from, y], [to, y]], false)
      }
      ctx.lineWidth = 2
      for (const region of fit.regions) {
        if (levels && !levels.includes(region.level)) continue
        if (region.box[1] < from || region.box[0] > to) continue
        ctx.strokeStyle = colours[region.level] ?? '#f00'
        line(region.outline, true)
        for (const hole of region.holes) line(hole, true)
      }
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#000'
      for (const outline of outlines) line(outline, true)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#fff'
      for (const region of fit.regions) {
        if (levels && !levels.includes(region.level)) continue
        if (region.box[1] < from || region.box[0] > to) continue
        const [x, y] = at(...region.seed)
        ctx.strokeText(region.id, x - 8, y + 4)
        ctx.fillStyle = colours[region.level] ?? '#f00'
        ctx.fillText(region.id, x - 8, y + 4)
      }
      resolve(canvas.toDataURL('image/png'))
    }
    image.src = plan
  })
}

/** The side view, cut to the plan's width, so a column of it is the same station as the plan's column. */
function drawProfile(image: string, fit: Fit, from: number, to: number, scale: number): Promise<string> {
  const [a, b, c, d, e, f] = fit.toShip
  const det = a * d - b * c
  const column = (x: number): number => (d * (x - e) - c * (0 - f)) / det
  const { waterline, pixelsPerFoot } = fit.profile!
  return new Promise((resolve) => {
    const picture = new Image()
    picture.onload = () => {
      const left = Math.max(0, column(from))
      const right = Math.min(picture.width, column(to))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round((right - left) * scale)
      canvas.height = Math.round(picture.height * scale)
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(picture, left, 0, right - left, picture.height, 0, 0, canvas.width, canvas.height)
      ctx.font = '13px sans-serif'
      ctx.lineWidth = 1
      for (let x = Math.ceil(from); x <= to; x++) {
        const px = (column(x) - left) * scale
        ctx.strokeStyle = x % 5 ? 'rgba(0,120,255,0.3)' : 'rgba(0,80,200,0.7)'
        ctx.beginPath()
        ctx.moveTo(px, 0)
        ctx.lineTo(px, canvas.height)
        ctx.stroke()
        if (x % 5 === 0) {
          ctx.fillStyle = '#0050c8'
          ctx.fillText(String(x), px + 2, 14)
        }
      }
      for (let feet = 0; (waterline - feet * pixelsPerFoot) > 0; feet += 5) {
        const py = (waterline - feet * pixelsPerFoot) * scale
        if (py > canvas.height) continue
        ctx.strokeStyle = feet % 10 ? 'rgba(230,0,120,0.25)' : 'rgba(230,0,120,0.6)'
        ctx.beginPath()
        ctx.moveTo(0, py)
        ctx.lineTo(canvas.width, py)
        ctx.stroke()
        if (feet % 10 === 0) {
          ctx.fillStyle = '#c00070'
          ctx.fillText(`${feet}`, 2, py - 2)
        }
      }
      resolve(canvas.toDataURL('image/png'))
    }
    picture.src = image
  })
}

const browser = await chromium.launch()
const page = await browser.newPage()
const png = (withProfile
  ? await page.evaluate(`(${drawProfile.toString()})(${JSON.stringify(plan)}, ${JSON.stringify(fit)}, ${from}, ${to}, ${scale})`)
  : await page.evaluate(`(${draw.toString()})(${JSON.stringify(plan)}, ${JSON.stringify(fit)}, ${from}, ${to}, ${scale}, ${JSON.stringify(levels)}, ${JSON.stringify(outlines)}, ${beam})`)) as string
await browser.close()
mkdirSync(join(root, 'art/plans/patches'), { recursive: true })
const out = join(root, 'art/plans/patches', `${name}-${from}-${to}${levels ? `-${levels.join('-')}` : ''}${withRecord ? '-record' : ''}${withProfile ? '-profile' : ''}${withFaces ? '-faces' : ''}.png`)
writeFileSync(out, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'))
console.log(out)
