'use strict'
/*
 * Draws a traced ship (ships.js) from overhead as a finished picture: each part has a height, so it throws a shadow
 * on whatever lies below it and its edges catch or lose the sun; decks carry their surface (planking, a stained
 * flight deck, steel); the hull sits in water with a wake.
 *
 * A ship is drawn in her own space: x from the stern (0) to the bow (100), y to starboard, a unit being one
 * hundredth of her length.
 */

function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Shapes, all as lists of points.

function rectOf([x0, x1, y0, y1]) {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
}

function circleOf([cx, cy, r], sides = 22) {
  const points = []
  for (let i = 0; i < sides; i++) points.push([cx + r * Math.cos((2 * Math.PI * i) / sides), cy + r * Math.sin((2 * Math.PI * i) / sides)])
  return points
}

function capsuleOf([x0, x1, y0, y1], sides = 9) {
  const r = (y1 - y0) / 2
  const cy = (y0 + y1) / 2
  const points = []
  for (let i = 0; i <= sides; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / sides
    points.push([x1 - r + r * Math.cos(a), cy + r * Math.sin(a)])
  }
  for (let i = 0; i <= sides; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / sides
    points.push([x0 + r + r * Math.cos(a), cy + r * Math.sin(a)])
  }
  return points
}

const mirrored = (poly) => poly.map(([x, y]) => [x, -y]).reverse()
/** A shape that is the same on both sides, from its starboard half: points from one end to the other, y at or over 0. */
const bothSides = (half) => [...half, ...half.filter(([, y]) => y > 0).map(([x, y]) => [x, -y]).reverse()]
const inset = (poly, by) => {
  const [cx, cy] = centre(poly)
  return poly.map(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy) || 1
    return [x - ((x - cx) / d) * by, y - ((y - cy) / d) * by]
  })
}

function centre(poly) {
  let x = 0
  let y = 0
  for (const point of poly) {
    x += point[0]
    y += point[1]
  }
  return [x / poly.length, y / poly.length]
}

/** A hull's half breadth at x, through its traced points. */
function halfBreadth(points, x) {
  if (x <= points[0][0] || x >= points[points.length - 1][0]) return 0
  let i = 0
  while (points[i + 1][0] < x) i++
  const [x0, y0] = points[i]
  const [x1, y1] = points[i + 1]
  const before = points[i - 1] ?? points[i]
  const after = points[i + 2] ?? points[i + 1]
  const m0 = (y1 - before[1]) / (x1 - before[0] || 1)
  const m1 = (after[1] - y0) / (after[0] - x0 || 1)
  const h = x1 - x0
  const t = (x - x0) / h
  const t2 = t * t
  const t3 = t2 * t
  return Math.max(0, (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1)
}

/** A hull's outline between two stations, drawn in from its side by `by`. */
function hullOutline(points, from = 0, to = 100, by = 0) {
  const side = []
  for (let x = from; x < to; x += 0.5) side.push([x, Math.max(0, halfBreadth(points, x) - by)])
  side.push([to, Math.max(0, halfBreadth(points, to) - by)])
  return [...side.map(([x, y]) => [x, -y]), ...side.reverse()]
}

// Colour.

function shade(hex, by) {
  const n = parseInt(hex.slice(1), 16)
  const mix = (c) => Math.max(0, Math.min(255, Math.round(by >= 0 ? c + (255 - c) * by : c * (1 + by))))
  return `#${((1 << 24) | (mix(n >> 16) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255)).toString(16).slice(1)}`
}

let noise
function noisePattern(context) {
  if (!noise) {
    noise = document.createElement('canvas')
    noise.width = noise.height = 256
    const g = noise.getContext('2d')
    const image = g.createImageData(256, 256)
    const random = seeded(7)
    for (let i = 0; i < image.data.length; i += 4) {
      const light = random() < 0.5
      image.data[i] = image.data[i + 1] = image.data[i + 2] = light ? 255 : 0
      image.data[i + 3] = random() * 46
    }
    g.putImageData(image, 0, 0)
  }
  return context.createPattern(noise, 'repeat')
}

// Drawing.

function trace(context, poly, dx = 0, dy = 0) {
  context.beginPath()
  context.moveTo(poly[0][0] + dx, poly[0][1] + dy)
  for (let i = 1; i < poly.length; i++) context.lineTo(poly[i][0] + dx, poly[i][1] + dy)
  context.closePath()
}

/** Grain over whatever is clipped, in screen pixels so it doesn't swim with the ship's size. */
function grain(context, alpha) {
  context.save()
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.globalAlpha = alpha
  context.fillStyle = noisePattern(context)
  context.fillRect(0, 0, context.canvas.width, context.canvas.height)
  context.restore()
}

/** A part's edges, lit where they face the sun and dark where they face away. */
function bevel(context, env, poly, strength = 1) {
  const [cx, cy] = centre(poly)
  context.save()
  trace(context, poly)
  context.clip()
  context.lineWidth = Math.max(0.22, 2.4 / env.scale)
  // Square ends: round ones overlap at each corner, and a finely traced outline then prints as a row of dots.
  context.lineCap = 'butt'
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    let nx = b[1] - a[1]
    let ny = a[0] - b[0]
    const length = Math.hypot(nx, ny)
    if (length === 0) continue
    nx /= length
    ny /= length
    if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) {
      nx = -nx
      ny = -ny
    }
    const lit = nx * env.toSun[0] + ny * env.toSun[1]
    context.strokeStyle = lit > 0 ? `rgba(255, 255, 255, ${0.5 * lit * strength})` : `rgba(0, 0, 0, ${-0.55 * lit * strength})`
    context.beginPath()
    context.moveTo(a[0], a[1])
    context.lineTo(b[0], b[1])
    context.stroke()
  }
  context.restore()
}

/** A flat top in one paint, brighter toward the sun, with grain and lit edges. */
function flat(context, env, poly, colour, options = {}) {
  const [cx, cy] = centre(poly)
  const reach = 6
  const gradient = context.createLinearGradient(cx - env.toSun[0] * reach, cy - env.toSun[1] * reach, cx + env.toSun[0] * reach, cy + env.toSun[1] * reach)
  gradient.addColorStop(0, shade(colour, -0.1))
  gradient.addColorStop(1, shade(colour, 0.1))
  trace(context, poly)
  context.fillStyle = gradient
  context.fill()
  context.save()
  context.clip()
  options.surface?.()
  if (options.wall) {
    // A screen round the edge shades the floor inside it on the sun's side: all of the floor that the same
    // outline, moved down-sun by the screen's shadow, doesn't cover.
    const reach = options.wall * env.perUnit
    context.beginPath()
    for (const [dx, dy] of [[0, 0], [env.cast[0] * reach, env.cast[1] * reach]]) {
      context.moveTo(poly[0][0] + dx, poly[0][1] + dy)
      for (let i = 1; i < poly.length; i++) context.lineTo(poly[i][0] + dx, poly[i][1] + dy)
      context.closePath()
    }
    context.fillStyle = 'rgba(0, 0, 0, 0.4)'
    context.fill('evenodd')
  }
  grain(context, options.grain ?? 0.5)
  context.restore()
  bevel(context, env, poly, options.bevel ?? 1)
}

/** Lines across whatever is clipped, never closer than a couple of pixels. */
function ruled(context, env, box, pitch, along, style, width) {
  const step = Math.max(pitch, 2.2 / env.scale)
  context.strokeStyle = style
  context.lineWidth = Math.max(width, 0.7 / env.scale)
  context.beginPath()
  if (along) {
    for (let y = box.y0; y <= box.y1; y += step) {
      context.moveTo(box.x0, y)
      context.lineTo(box.x1, y)
    }
  } else {
    for (let x = box.x0; x <= box.x1; x += step) {
      context.moveTo(x, box.y0)
      context.lineTo(x, box.y1)
    }
  }
  context.stroke()
}

function boxOf(poly) {
  const xs = poly.map((point) => point[0])
  const ys = poly.map((point) => point[1])
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}

const SURFACES = {
  // Planks run fore and aft, with butts scattered along them.
  planking(context, env, poly) {
    const box = boxOf(poly)
    ruled(context, env, box, 0.2, true, 'rgba(52, 38, 18, 0.26)', 0.035)
    if (env.scale < 6) return
    const random = seeded(11)
    context.strokeStyle = 'rgba(52, 38, 18, 0.3)'
    context.lineWidth = Math.max(0.035, 0.7 / env.scale)
    context.beginPath()
    for (let i = 0; i < 900; i++) {
      const x = box.x0 + random() * (box.x1 - box.x0)
      const y = box.y0 + Math.floor((random() * (box.y1 - box.y0)) / 0.2) * 0.2
      context.moveTo(x, y)
      context.lineTo(x, y + 0.2)
    }
    context.stroke()
  },
  // A carrier's planks run across her, with the steel tie-down strips between them.
  flight(context, env, poly) {
    const box = boxOf(poly)
    ruled(context, env, box, 0.3, false, 'rgba(8, 14, 20, 0.2)', 0.04)
    ruled(context, env, box, 1.8, false, 'rgba(190, 205, 215, 0.13)', 0.07)
    // Wear down the middle, where aircraft land and are run forward.
    const wear = context.createLinearGradient(0, box.y0, 0, box.y1)
    wear.addColorStop(0, 'rgba(0, 0, 0, 0.1)')
    wear.addColorStop(0.5, 'rgba(210, 215, 215, 0.09)')
    wear.addColorStop(1, 'rgba(0, 0, 0, 0.1)')
    context.fillStyle = wear
    context.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0)
  },
  steel() {},
}

const DECOR = {
  chain(context, env, part) {
    context.strokeStyle = 'rgba(30, 28, 26, 0.75)'
    context.lineWidth = 0.16
    context.setLineDash([0.22, 0.14])
    context.beginPath()
    context.moveTo(...part.points[0])
    context.lineTo(...part.points[1])
    context.stroke()
    context.setLineDash([])
  },
  dots(context, env, part) {
    context.fillStyle = part.light ? 'rgba(206, 208, 204, 0.9)' : 'rgba(48, 50, 52, 0.85)'
    for (const [x, y] of part.at) {
      context.beginPath()
      context.arc(x, y, part.r, 0, 2 * Math.PI)
      context.fill()
    }
  },
  hatch(context, env, part) {
    const [x0, x1, y0, y1] = part.rect
    context.fillStyle = 'rgba(196, 198, 194, 0.9)'
    context.fillRect(x0, y0, x1 - x0, y1 - y0)
    context.strokeStyle = 'rgba(30, 30, 30, 0.6)'
    context.lineWidth = 0.06
    context.strokeRect(x0, y0, x1 - x0, y1 - y0)
  },
  lift(context, env, part) {
    const x = part.x - part.length / 2
    const y = part.y - part.width / 2
    context.fillStyle = 'rgba(0, 0, 0, 0.1)'
    context.fillRect(x, y, part.length, part.width)
    context.lineWidth = 0.12
    context.strokeStyle = 'rgba(6, 10, 14, 0.7)'
    context.strokeRect(x, y, part.length, part.width)
    context.lineWidth = 0.05
    context.strokeStyle = 'rgba(210, 220, 228, 0.3)'
    context.strokeRect(x + 0.12, y + 0.12, part.length - 0.24, part.width - 0.24)
  },
  stripes(context, env, part) {
    context.strokeStyle = 'rgba(214, 205, 160, 0.42)'
    context.lineWidth = 0.14
    context.setLineDash([1.5, 1.5])
    context.beginPath()
    for (const y of part.y) {
      context.moveTo(part.from, y)
      context.lineTo(part.to, y)
    }
    context.stroke()
    context.setLineDash([])
  },
  track(context, env, part) {
    context.strokeStyle = 'rgba(8, 12, 16, 0.6)'
    context.lineWidth = 0.2
    context.beginPath()
    context.moveTo(part.from, part.y)
    context.lineTo(part.to, part.y)
    context.stroke()
    context.strokeStyle = 'rgba(200, 210, 218, 0.35)'
    context.lineWidth = 0.05
    context.stroke()
  },
  wires(context, env, part) {
    context.strokeStyle = 'rgba(205, 212, 218, 0.5)'
    context.lineWidth = Math.max(0.05, 0.8 / env.scale)
    context.beginPath()
    for (let i = 0; i < part.count; i++) {
      const x = part.from + ((part.to - part.from) * i) / (part.count - 1)
      context.moveTo(x, -part.halfWidth)
      context.lineTo(x, part.halfWidth)
    }
    context.stroke()
  },
}

/** A gun barrel as a tapering shape from its mount. */
function barrelOf(x, y, dir, length, width) {
  const cos = Math.cos((dir * Math.PI) / 180)
  const sin = Math.sin((dir * Math.PI) / 180)
  const at = (along, across) => [x + along * cos - across * sin, y + along * sin + across * cos]
  return [at(0, -width / 2), at(length, -width * 0.32), at(length, width * 0.32), at(0, width / 2)]
}

function drawBarrel(context, env, poly, colour) {
  trace(context, poly)
  context.fillStyle = shade(colour, -0.18)
  context.fill()
  bevel(context, env, poly, 1.3)
}

/**
 * Every part of a ship as something to draw: its outline, the heights of its foot and its top (in units), whether
 * it throws a shadow and takes one, and how it is painted.
 */
function build(ship, options) {
  const feet = ship.planLengthFt / 100
  const paint = ship.paint
  const colours = { ...paint, upperLight: shade(paint.upper, 0.14), boat: '#8d8f8b' }
  const items = []
  const decks = new Map()
  const add = (poly, z0, z, draw, more = {}) => {
    const item = { poly, z0: z0 / feet, z1: z / feet, casts: true, receives: false, draw, ...more }
    items.push(item)
    return item
  }

  const hull = hullOutline(ship.hull)
  add(hull, 0, ship.hullZ, (context, env) => {
    trace(context, hull)
    context.fillStyle = shade(paint.side, -0.12)
    context.fill()
    bevel(context, env, hull, 1.6)
  })

  for (const part of ship.parts) {
    if (part.fromPlan === false && !options.extras && part.kind !== 'aircraft') continue
    if (part.kind === 'aircraft' && !options.aircraft) continue
    if (part.on) {
      decks.get(part.on).decor.push(part)
      continue
    }
    const sides = part.mirror ? [1, -1] : [1]
    for (const side of sides) {
      const flip = (poly) => (side === 1 ? poly : mirrored(poly))
      const shape = () => flip(part.half ? bothSides(part.half) : (part.poly ?? (part.rect ? rectOf(part.rect) : part.circle ? circleOf(part.circle) : capsuleOf(part.capsule))))
      switch (part.kind) {
        case 'aircraft': {
          const m = (ship.planLengthFt * 0.3048) / 100
          const span = part.spanM / m / 2
          for (const [x, y] of part.at) {
            const wing = [[x + 0.95, y - 0.2], [x + 0.75, y - span], [x + 0.3, y - span], [x + 0.05, y - 0.2], [x + 0.05, y + 0.2], [x + 0.3, y + span], [x + 0.75, y + span], [x + 0.95, y + 0.2]]
            const body = [[x + 1.75, y - 0.2], [x + 1.95, y], [x + 1.75, y + 0.2], [x - 0.4, y + 0.22], [x - 1.85, y + 0.07], [x - 1.85, y - 0.07], [x - 0.4, y - 0.22]]
            const tail = [[x - 1.3, y - 0.85], [x - 1.7, y - 0.85], [x - 1.8, y], [x - 1.7, y + 0.85], [x - 1.3, y + 0.85], [x - 1.15, y]]
            for (const poly of [tail, wing, body]) {
              add(poly, part.z - 3, part.z, (context, env) => {
                trace(context, poly)
                context.fillStyle = poly === body ? shade(colours.aircraft, 0.08) : colours.aircraft
                context.fill()
                bevel(context, env, poly, 0.7)
              })
            }
          }
          break
        }
        case 'block': {
          const poly = shape()
          const colour = colours[part.colour]
          add(poly, part.z0 ?? 0, part.z, (context, env) => flat(context, env, poly, colour, { wall: part.wall && part.wall / feet }), { receives: part.receives === true })
          break
        }
        case 'casemate': {
          // A gun in the ship's side, a deck down: its rounded shield stands in a recess cut into the deck above,
          // flush with it, and its barrel lies along the recess's floor.
          const y = part.y * side
          const barrel = barrelOf(part.x, y, part.dir * side, part.length, 0.17)
          const shield = circleOf([part.x, y, part.r ?? 0.4], 18)
          add(barrel, part.z0 + 2, part.z0 + 3.5, (context, env) => drawBarrel(context, env, barrel, colours.upperLight))
          add(shield, part.z0, part.z, (context, env) => flat(context, env, shield, shade(colours.upperLight, 0.12), { grain: 0.3 }))
          break
        }
        case 'catapult': {
          const poly = rectOf([part.x0, part.x1, part.y - part.width / 2, part.y + part.width / 2])
          add(poly, part.z - 3, part.z, (context, env) => {
            trace(context, poly)
            context.fillStyle = shade(colours.upper, -0.25)
            context.fill()
            context.strokeStyle = shade(colours.upper, 0.3)
            context.lineWidth = Math.max(0.06, 0.8 / env.scale)
            context.stroke()
            context.beginPath()
            for (let x = part.x0 + 0.6; x < part.x1; x += 0.6) {
              context.moveTo(x, part.y - part.width / 2)
              context.lineTo(x, part.y + part.width / 2)
            }
            context.stroke()
          })
          break
        }
        case 'deck': {
          const body = part.hull ? hullOutline(ship.hull, part.hull.from, part.hull.to, part.hull.inset) : part.half ? bothSides(part.half) : part.poly
          // A deck that ends in a point: its after end is replaced by the points given.
          const poly = part.tail ? [...body.slice(0, body.length / 2), ...body.slice(body.length / 2, -1), ...part.tail] : body
          const colour = part.surface === 'flight' ? paint.flight : part.surface === 'planking' ? paint.deck : paint.steel
          const item = add(poly, part.z0, part.z, (context, env) => {
            flat(context, env, poly, colour, {
              bevel: 0.7,
              grain: 0.75,
              surface: () => {
                SURFACES[part.surface](context, env, poly)
                for (const decor of item.decor) DECOR[decor.kind](context, env, decor)
              },
            })
          }, { receives: true, decor: [] })
          decks.set(part.id, item)
          break
        }
        case 'funnel': {
          const poly = shape()
          const mouth = inset(poly, 0.27)
          add(poly, 0, part.z, (context, env) => {
            flat(context, env, poly, part.blackTop ? '#232527' : colours.upper)
            trace(context, mouth)
            const [cx, cy] = centre(mouth)
            const dark = context.createRadialGradient(cx, cy, 0, cx, cy, 3)
            dark.addColorStop(0, '#050506')
            dark.addColorStop(1, '#17181a')
            context.fillStyle = dark
            context.fill()
            const box = boxOf(mouth)
            context.save()
            context.clip()
            if (part.grating) ruled(context, env, box, 0.34, false, 'rgba(120, 124, 128, 0.75)', 0.07)
            context.strokeStyle = shade(colours.upper, -0.25)
            context.lineWidth = 0.14
            context.beginPath()
            for (let i = 1; i < (part.uptakes ?? 1); i++) {
              const x = box.x0 + ((box.x1 - box.x0) * i) / part.uptakes
              context.moveTo(x, box.y0)
              context.lineTo(x, box.y1)
            }
            context.stroke()
            context.restore()
          })
          break
        }
        case 'gun': {
          const barrel = barrelOf(part.x, part.y * side, part.dir * side, part.length, part.r ? part.r * 0.5 : 0.22)
          const mount = circleOf([part.x, part.y * side, part.r ?? 0.42], 14)
          add(barrel, part.z - 2, part.z, (context, env) => drawBarrel(context, env, barrel, colours.upper))
          add(mount, part.z - 6, part.z, (context, env) => flat(context, env, mount, colours.upperLight, { grain: 0.3 }))
          break
        }
        case 'jib': {
          const [x0, y0] = part.from
          const [x1, y1] = part.to
          const length = Math.hypot(x1 - x0, y1 - y0)
          const poly = barrelOf(x0, y0, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, length, part.width ?? 0.36)
          add(poly, part.z - 2, part.z, (context, env) => drawBarrel(context, env, poly, part.light ? shade(colours.upperLight, 0.35) : colours.upper), { casts: part.casts !== false })
          break
        }
        case 'mast': {
          const pole = circleOf([part.x, part.y, 0.13], 8)
          const platform = circleOf([part.x, part.y, part.platform], 14)
          for (const leg of part.legs) {
            const poly = barrelOf(leg[0], leg[1], (Math.atan2(part.y - leg[1], part.x - leg[0]) * 180) / Math.PI, Math.hypot(part.x - leg[0], part.y - leg[1]), 0.2)
            add(poly, part.platformZ - 30, part.platformZ, (context, env) => drawBarrel(context, env, poly, colours.upper))
          }
          add(platform, part.platformZ - 3, part.platformZ, (context, env) => flat(context, env, platform, colours.upperLight, { grain: 0.3 }))
          add(pole, 0, part.z, (context) => {
            trace(context, pole)
            context.fillStyle = '#2c2f32'
            context.fill()
          })
          break
        }
        case 'mount': {
          // A shielded twin mount: its gun house, and its barrels out of one face of it.
          const house = flip(rectOf(part.rect))
          const dir = part.dir * side
          const along = [Math.cos((dir * Math.PI) / 180), Math.sin((dir * Math.PI) / 180)]
          for (const [bx, by] of part.barrels) {
            const barrel = barrelOf(bx, by * side, dir, part.length, 0.15)
            add(barrel, part.z - 4, part.z - 2.5, (context, env) => drawBarrel(context, env, barrel, colours.upperLight))
          }
          add(house, part.z - 7, part.z, (context, env) => {
            flat(context, env, house, colours.upperLight, { grain: 0.3 })
            // The roof's ridges, running the way the guns point.
            const box = boxOf(house)
            context.strokeStyle = 'rgba(20, 22, 24, 0.3)'
            context.lineWidth = Math.max(0.05, 0.7 / env.scale)
            context.beginPath()
            for (const t of [0.3, 0.5, 0.7]) {
              if (Math.abs(along[1]) > 0.5) {
                context.moveTo(box.x0 + (box.x1 - box.x0) * t, box.y0 + 0.15)
                context.lineTo(box.x0 + (box.x1 - box.x0) * t, box.y1 - 0.15)
              } else {
                context.moveTo(box.x0 + 0.15, box.y0 + (box.y1 - box.y0) * t)
                context.lineTo(box.x1 - 0.15, box.y0 + (box.y1 - box.y0) * t)
              }
            }
            context.stroke()
          })
          break
        }
        case 'searchlight': {
          // A round platform with its searchlight on it.
          const y = part.y * side
          const platform = circleOf([part.x, y, part.r], 22)
          const drum = circleOf([part.x + 0.05, y, part.r * 0.42], 14)
          add(platform, part.z - 3, part.z, (context, env) => flat(context, env, platform, shade(colours.upperLight, 0.18), { grain: 0.3, wall: 2.5 / feet }), { receives: true })
          add(drum, part.z, part.z + 5, (context, env) => {
            flat(context, env, drum, '#3a3d40', { grain: 0.2 })
            const lens = circleOf([part.x + 0.05, y, part.r * 0.2], 10)
            trace(context, lens)
            context.fillStyle = 'rgba(205, 215, 222, 0.75)'
            context.fill()
          })
          break
        }
        case 'tub': {
          // A round screen with a floor inside it, which the screen shades on the sun's side.
          const y = part.y * side
          const wall = circleOf([part.x, y, part.r], 26)
          const floor = circleOf([part.x, y, part.r - 0.13], 26)
          add(wall, part.z0, part.z, (context, env) => {
            flat(context, env, wall, colours.upperLight, { grain: 0.3 })
            trace(context, floor)
            context.fillStyle = shade(colours.steel, -0.05)
            context.fill()
            context.save()
            context.clip()
            const reach = ((part.z - part.z0) / feet) * env.perUnit
            context.beginPath()
            for (const [dx, dy] of [[0, 0], [env.cast[0] * reach, env.cast[1] * reach]]) {
              context.moveTo(floor[0][0] + dx, floor[0][1] + dy)
              for (let i = 1; i < floor.length; i++) context.lineTo(floor[i][0] + dx, floor[i][1] + dy)
              context.closePath()
            }
            context.fillStyle = 'rgba(0, 0, 0, 0.42)'
            context.fill('evenodd')
            context.restore()
          })
          break
        }
        case 'turret': {
          // The gun house from its traced half outline (x rising, half its width at each), on its barbette, with
          // its guns out of the end it faces.
          const house = bothSides(part.half)
          const forward = part.dir === 0
          const face = forward ? part.half[part.half.length - 1][0] : part.half[0][0]
          const back = forward ? part.half[0][0] : part.half[part.half.length - 1][0]
          const toFace = forward ? 1 : -1
          const length = Math.abs(face - back)
          const widest = Math.max(...part.half.map((point) => point[1]))
          const barbette = circleOf([part.barbette[0], 0, part.barbette[1]], 30)
          add(barbette, part.z0 ?? 0, part.barbetteZ, (context, env) => flat(context, env, barbette, shade(colours.upper, -0.12)), { receives: true })
          for (const y of part.barrels) {
            const barrel = barrelOf(face - toFace * 0.3, y, part.dir, Math.abs(part.muzzle - face) + 0.3, 0.36)
            const bag = capsuleOf(forward ? [face - 0.45, face + 1.15, y - 0.27, y + 0.27] : [face - 1.15, face + 0.45, y - 0.27, y + 0.27], 5)
            add(barrel, part.barrelZ - 1.5, part.barrelZ + 1, (context, env) => drawBarrel(context, env, barrel, colours.upper))
            add(bag, part.barrelZ - 2, part.barrelZ + 1.5, (context, env) => {
              trace(context, bag)
              context.fillStyle = colours.bag ?? colours.upperLight
              context.fill()
              bevel(context, env, bag, 0.9)
            })
          }
          add(house, part.barbetteZ, part.z, (context, env) => {
            flat(context, env, house, colours.upperLight, { bevel: 1.2 })
            // The roof's plates, and the rangefinder's hoods at its sides.
            context.strokeStyle = 'rgba(20, 22, 24, 0.26)'
            context.lineWidth = Math.max(0.05, 0.7 / env.scale)
            context.beginPath()
            for (const t of [0.34, 0.66]) {
              context.moveTo(back + toFace * length * t, -widest * 0.9)
              context.lineTo(back + toFace * length * t, widest * 0.9)
            }
            context.stroke()
            for (const y of [-widest * 0.82, widest * 0.82]) {
              const hood = rectOf([back + toFace * length * 0.2 - 0.22, back + toFace * length * 0.2 + 0.22, y - 0.2, y + 0.2])
              trace(context, hood)
              context.fillStyle = shade(colours.upperLight, 0.1)
              context.fill()
              bevel(context, env, hood, 0.8)
            }
          }, { receives: true })
          break
        }
        default:
          throw new Error(`No drawing for a ${part.kind}`)
      }
    }
  }
  return items.sort((a, b) => a.z1 - b.z1)
}

/** The swept shape something throws between two heights: its outline at each, and the sides joining them. */
function sweep(context, poly, from, to) {
  trace(context, poly, from[0], from[1])
  context.fill()
  trace(context, poly, to[0], to[1])
  context.fill()
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    context.beginPath()
    context.moveTo(a[0] + from[0], a[1] + from[1])
    context.lineTo(b[0] + from[0], b[1] + from[1])
    context.lineTo(b[0] + to[0], b[1] + to[1])
    context.lineTo(a[0] + to[0], a[1] + to[1])
    context.closePath()
    context.fill()
  }
}

function drawWake(context, env, ship, beam) {
  // Soft-edged throughout: churned water has no outline.
  context.save()
  context.filter = `blur(${Math.max(0.6, env.scale * 0.55)}px)`
  const run = 80
  const lane = context.createLinearGradient(6, 0, -run, 0)
  lane.addColorStop(0, 'rgba(214, 234, 238, 0.5)')
  lane.addColorStop(0.25, 'rgba(170, 208, 218, 0.24)')
  lane.addColorStop(1, 'rgba(150, 195, 208, 0)')
  context.fillStyle = lane
  context.beginPath()
  context.moveTo(10, -beam * 0.5)
  context.lineTo(-run, -beam * 0.95)
  context.lineTo(-run, beam * 0.95)
  context.lineTo(10, beam * 0.5)
  context.closePath()
  context.fill()
  const churn = context.createLinearGradient(3, 0, -run * 0.4, 0)
  churn.addColorStop(0, 'rgba(244, 250, 250, 0.75)')
  churn.addColorStop(1, 'rgba(230, 244, 246, 0)')
  context.fillStyle = churn
  context.beginPath()
  context.moveTo(5, -beam * 0.25)
  context.lineTo(-run * 0.4, -beam * 0.4)
  context.lineTo(-run * 0.4, beam * 0.4)
  context.lineTo(5, beam * 0.25)
  context.closePath()
  context.fill()
  // The bow wave: white where it breaks at the stem, thinning to a faint arm that spreads astern.
  const reach = 70
  for (const side of [-1, 1]) {
    const arm = context.createLinearGradient(99, 0, 99 - reach, 0)
    arm.addColorStop(0, 'rgba(240, 248, 250, 0.55)')
    arm.addColorStop(0.2, 'rgba(225, 240, 244, 0.2)')
    arm.addColorStop(1, 'rgba(225, 240, 244, 0)')
    context.strokeStyle = arm
    context.lineWidth = 0.9
    context.beginPath()
    context.moveTo(99.5, side * 0.3)
    context.quadraticCurveTo(84, side * (beam * 0.75 + 0.6), 99 - reach, side * (beam + 1 + reach * 0.2))
    context.stroke()
  }
  context.restore()
}

/**
 * Draws a ship. `view` places her: the centre of her length on the canvas in pixels, pixels to a unit, and her
 * heading in degrees. `light` is where the sun is: its bearing and its height, in degrees.
 */
function drawShip(context, scratch, ship, view, light, options) {
  const turn = ((view.heading - 90) * Math.PI) / 180
  const place = (target) => {
    target.setTransform(1, 0, 0, 1, 0, 0)
    target.translate(view.x, view.y)
    target.rotate(turn)
    target.scale(view.scale, view.scale)
    target.translate(-50, 0)
  }
  // The shadow's direction on the canvas, turned into the ship's own space.
  const away = [-Math.sin((light.bearing * Math.PI) / 180), Math.cos((light.bearing * Math.PI) / 180)]
  const cast = [away[0] * Math.cos(turn) + away[1] * Math.sin(turn), -away[0] * Math.sin(turn) + away[1] * Math.cos(turn)]
  const perUnit = 1 / Math.tan((light.height * Math.PI) / 180)
  const env = { scale: view.scale, toSun: [-cast[0], -cast[1]], cast, perUnit }
  const items = build(ship, options)
  const beam = Math.max(...ship.hull.map((point) => point[1]))

  // Only the patch of canvas the ship and her shadows can reach is worked on.
  const reach = 75 * view.scale
  const patch = { x: Math.max(0, Math.floor(view.x - reach)), y: Math.max(0, Math.floor(view.y - reach)) }
  patch.w = Math.min(context.canvas.width, Math.ceil(view.x + reach)) - patch.x
  patch.h = Math.min(context.canvas.height, Math.ceil(view.y + reach)) - patch.y
  const g = scratch.getContext('2d')

  const shadowOn = (receiver, alpha, blur) => {
    const height = receiver?.z1 ?? 0
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.clearRect(patch.x, patch.y, patch.w, patch.h)
    place(g)
    g.fillStyle = '#000'
    let any = false
    for (const item of items) {
      if (!item.casts || item === receiver || item.z1 <= height + 0.01) continue
      const from = Math.max(item.z0 - height, 0) * perUnit
      const to = (item.z1 - height) * perUnit
      sweep(g, item.poly, [cast[0] * from, cast[1] * from], [cast[0] * to, cast[1] * to])
      any = true
    }
    if (!any) return
    if (receiver) {
      g.globalCompositeOperation = 'destination-in'
      trace(g, receiver.poly)
      g.fill()
    }
    context.save()
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.globalAlpha = alpha
    if (blur) context.filter = `blur(${blur}px)`
    context.drawImage(scratch, patch.x, patch.y, patch.w, patch.h, patch.x, patch.y, patch.w, patch.h)
    context.restore()
  }

  place(context)
  if (options.underWay) drawWake(context, env, ship, beam)
  // Water breaking white along her side.
  trace(context, items[0].poly)
  context.strokeStyle = options.underWay ? 'rgba(226, 240, 244, 0.5)' : 'rgba(200, 222, 230, 0.22)'
  context.lineWidth = options.underWay ? 0.7 : 0.4
  context.lineJoin = 'round'
  context.stroke()
  shadowOn(undefined, 0.42, Math.min(3, view.scale * 0.12))
  for (const item of items) {
    place(context)
    item.draw(context, env)
    if (item.receives) shadowOn(item, 0.45, 0)
  }
  context.setTransform(1, 0, 0, 1, 0, 0)
}

/** Open sea: deep blue, grain, and short streaks of swell. */
function drawSea(context) {
  const { width, height } = context.canvas
  const sea = context.createLinearGradient(0, 0, width, height)
  sea.addColorStop(0, '#1f4059')
  sea.addColorStop(1, '#17334a')
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.fillStyle = sea
  context.fillRect(0, 0, width, height)
  const random = seeded(3)
  context.lineCap = 'round'
  for (let i = 0; i < (width * height) / 2600; i++) {
    const x = random() * width
    const y = random() * height
    const length = 14 + random() * 60
    context.strokeStyle = random() < 0.5 ? 'rgba(170, 205, 225, 0.05)' : 'rgba(4, 16, 30, 0.07)'
    context.lineWidth = 1 + random() * 2.5
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + length, y + length * 0.16)
    context.stroke()
  }
  context.globalAlpha = 0.5
  context.fillStyle = noisePattern(context)
  context.fillRect(0, 0, width, height)
  context.globalAlpha = 1
}
