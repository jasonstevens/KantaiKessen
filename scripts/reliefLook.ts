/**
 * How the relief is painted (`buildRelief.ts`): kept apart so that any other picture of the terrain is painted the
 * same and meets the chart's with no change of colour.
 */

export type Colour = [number, number, number]

const RADIANS = Math.PI / 180
/** The light comes from the north-west, 45 degrees up, as on a printed map. */
const LIGHT_BEARING = 315 * RADIANS
const LIGHT_X = Math.sin(LIGHT_BEARING)
const LIGHT_Y = -Math.cos(LIGHT_BEARING)

/** A colour from stops of [metres, '#rrggbb'] in rising order. */
export function ramp(stops: [number, string][]): (value: number) => Colour {
  const colours = stops.map(([at, text]): [number, Colour] => [at, [parseInt(text.slice(1, 3), 16), parseInt(text.slice(3, 5), 16), parseInt(text.slice(5, 7), 16)]])
  return value => {
    const first = colours[0] as [number, Colour]
    if (value <= first[0]) return first[1]
    for (let index = 1; index < colours.length; index++) {
      const [at, colour] = colours[index] as [number, Colour]
      if (value <= at) {
        const [from, below] = colours[index - 1] as [number, Colour]
        const share = (value - from) / (at - from)
        return [below[0] + (colour[0] - below[0]) * share, below[1] + (colour[1] - below[1]) * share, below[2] + (colour[2] - below[2]) * share]
      }
    }
    return (colours[colours.length - 1] as [number, Colour])[1]
  }
}

export interface Look {
  colour: (metres: number) => Colour
  /** How strongly the light models it, 0 to 1. */
  relief: number
}

/** The looks chosen from `mockups/chart-study` (5 December 2026): its option 2's land over its option 3's sea. */
export const SEA: Look = { colour: ramp([[-9000, '#27496b'], [-5000, '#31597e'], [-3000, '#3b688f'], [-1000, '#47789f'], [-200, '#5d8fb3'], [0, '#7ba9c6']]), relief: 0.12 }
export const LAND: Look = { colour: ramp([[0, '#9fb07a'], [150, '#b3bb84'], [600, '#cdbf8c'], [1500, '#bfa079'], [2500, '#a48a70'], [4000, '#d9d5cf']]), relief: 0.55 }

/** How far the relief is stood up: more the further out the picture is, as the chart study's two views were. */
export const exaggeration = (pixelsPerDegree: number): number => Math.max(1, 1.2 * (81 / pixelsPerDegree) ** 0.75)

/**
 * A pixel's colour: its look's colour for its height, lit by its slope. `east` and `south` are the rise in height
 * per the same distance east and south, already stood up.
 */
export function lit(look: Look, metres: number, east: number, south: number): Colour {
  const light = Math.max(0, Math.min(1, 0.5 + (-(east * LIGHT_X + south * LIGHT_Y) * 0.7) / Math.sqrt(1 + east * east + south * south)))
  const shade = 1 + (light - 0.5) * 2 * look.relief
  const colour = look.colour(metres)
  return [colour[0] * shade, colour[1] * shade, colour[2] * shade]
}
