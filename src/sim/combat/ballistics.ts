/**
 * Exterior ballistics for generating a gun's range table from its published figures (`scripts/ballistics.ts`).
 * Generated data, used only for what no published table gives: a point mass under gravity and air drag in a
 * standard atmosphere, with the shell's drag fitted so its greatest range comes out as published.
 */

const YARD_M = 0.9144
const GRAVITY = 9.80665
const RADIANS = Math.PI / 180

/**
 * The drag coefficient of a long, boat-tailed, pointed projectile by Mach number (the G7 standard projectile),
 * which a capped naval shell follows closely enough once scaled by its own form factor.
 */
const DRAG_CURVE: readonly (readonly [number, number])[] = [
  [0, 0.1198], [0.5, 0.1194], [0.7, 0.1194], [0.8, 0.1242], [0.875, 0.1344], [0.925, 0.1660], [0.975, 0.2901],
  [1, 0.3803], [1.05, 0.4043], [1.1, 0.4014], [1.2, 0.3884], [1.35, 0.3688], [1.5, 0.3440], [1.75, 0.3197],
  [2, 0.2980], [2.25, 0.2830], [2.5, 0.2697], [3, 0.2424], [3.5, 0.2200], [4, 0.2010],
]

function dragCoefficient(mach: number): number {
  for (let index = 1; index < DRAG_CURVE.length; index++) {
    const [m1, c1] = DRAG_CURVE[index] as readonly [number, number]
    if (mach <= m1) {
      const [m0, c0] = DRAG_CURVE[index - 1] as readonly [number, number]
      return c0 + ((c1 - c0) * (mach - m0)) / (m1 - m0)
    }
  }
  return (DRAG_CURVE.at(-1) as readonly [number, number])[1]
}

/** The standard atmosphere: air density (kg/m³) and the speed of sound (m/s) at a height in metres. */
function atmosphere(height: number): { density: number; sound: number } {
  const h = Math.max(0, height)
  if (h < 11000) {
    const temperature = 288.15 - 0.0065 * h
    return { density: 1.225 * (temperature / 288.15) ** 4.2559, sound: Math.sqrt(401.87 * temperature) }
  }
  return { density: 0.36392 * Math.exp(-(h - 11000) / 6341.6), sound: 295.07 }
}

export interface Shell {
  calibreMm: number
  weightKg: number
  muzzleVelocityMps: number
  /** The shell's drag against the standard curve; below 1 is a better shape. */
  formFactor: number
}

export interface Fall {
  rangeYards: number
  timeOfFlightSeconds: number
  angleOfFallDegrees: number
  strikingVelocityMps: number
}

/** Where a shell fired at an elevation comes back to the level it left. */
export function fire(shell: Shell, elevationDegrees: number): Fall {
  const area = (Math.PI * (shell.calibreMm / 1000) ** 2) / 4
  const k = (shell.formFactor * area) / (2 * shell.weightKg)
  let x = 0
  let y = 0
  let vx = shell.muzzleVelocityMps * Math.cos(elevationDegrees * RADIANS)
  let vy = shell.muzzleVelocityMps * Math.sin(elevationDegrees * RADIANS)
  let time = 0
  const step = 0.02
  const accelerate = (height: number, ux: number, uy: number): [number, number] => {
    const { density, sound } = atmosphere(height)
    const speed = Math.hypot(ux, uy)
    const drag = k * density * dragCoefficient(speed / sound) * speed
    return [-drag * ux, -GRAVITY - drag * uy]
  }
  for (;;) {
    // Midpoint steps: second order, plenty at a fiftieth of a second.
    const [ax1, ay1] = accelerate(y, vx, vy)
    const mx = vx + (ax1 * step) / 2
    const my = vy + (ay1 * step) / 2
    const [ax2, ay2] = accelerate(y + (vy * step) / 2, mx, my)
    const nextY = y + my * step
    if (nextY < 0 && my < 0) {
      // The part of this step that brings it down to the level it left.
      const part = y / (y - nextY)
      x += mx * step * part
      time += step * part
      vx += ax2 * step * part
      vy += ay2 * step * part
      break
    }
    x += mx * step
    y = nextY
    vx += ax2 * step
    vy += ay2 * step
    time += step
  }
  return {
    rangeYards: x / YARD_M,
    timeOfFlightSeconds: time,
    angleOfFallDegrees: Math.atan2(-vy, vx) / RADIANS,
    strikingVelocityMps: Math.hypot(vx, vy),
  }
}

/** The form factor at which a shell reaches its published greatest range at the published elevation. */
export function fitFormFactor(shell: Omit<Shell, 'formFactor'>, maxRange: { yards: number; elevationDegrees: number }): number {
  let low = 0.2
  let high = 4
  for (let pass = 0; pass < 40; pass++) {
    const middle = (low + high) / 2
    // More drag, less range.
    if (fire({ ...shell, formFactor: middle }, maxRange.elevationDegrees).rangeYards > maxRange.yards) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** The elevation that lands a shell at a range, on the flatter of its two trajectories, up to a greatest elevation. */
export function elevationFor(shell: Shell, rangeYards: number, maxElevationDegrees: number): number | undefined {
  if (fire(shell, maxElevationDegrees).rangeYards < rangeYards) return undefined
  let low = 0
  let high = maxElevationDegrees
  for (let pass = 0; pass < 40; pass++) {
    const middle = (low + high) / 2
    if (fire(shell, middle).rangeYards < rangeYards) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/**
 * Armour penetration by a de Marre-style rule, thickness over calibre as a power of the shell's sectional mass and
 * of the part of its striking velocity square to the plate: `coefficient × (kg / dm³)^0.6 × (km/s)^exponent`.
 * The coefficient and exponent are fitted to the published penetration figures in the gun files.
 */
export interface PenetrationRule {
  coefficient: number
  exponent: number
}

const MASS_EXPONENT = 0.6

/** What the rule's power law multiplies: for fitting and for use. */
export function penetrationTerms(calibreMm: number, weightKg: number, normalVelocityMps: number): { mass: number; velocity: number } {
  const calibreDm = calibreMm / 100
  return { mass: (weightKg / calibreDm ** 3) ** MASS_EXPONENT, velocity: normalVelocityMps / 1000 }
}

export function penetrationMm(rule: PenetrationRule, calibreMm: number, weightKg: number, normalVelocityMps: number): number {
  if (normalVelocityMps <= 0) return 0
  const { mass, velocity } = penetrationTerms(calibreMm, weightKg, normalVelocityMps)
  return calibreMm * rule.coefficient * mass * velocity ** rule.exponent
}

/** The velocity square to a vertical plate (the side) and to a level one (the deck), from the angle of fall. */
export function normalVelocities(fall: Fall): { side: number; deck: number } {
  return {
    side: fall.strikingVelocityMps * Math.cos(fall.angleOfFallDegrees * RADIANS),
    deck: fall.strikingVelocityMps * Math.sin(fall.angleOfFallDegrees * RADIANS),
  }
}
