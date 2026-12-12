import type { SimTime } from '../core/clock.ts'
import { northernSummer } from './climate.ts'
import { hash } from './noise.ts'

/**
 * The moving weather systems of the middle latitudes (`doc/simulation/weather.md`): lows that form off the coasts and
 * over the warm currents, deepen for two or three days as they run east and poleward with their fronts, then fill and
 * slow; and the highs that move east between them. Each is born in a region at a rate that goes with the season, at a
 * time and place hashed from the war's seed, so the whole is a function of the seed and the time.
 */

/** A region where systems are born, and at what rate, each a day: one for the northern winter and one for the summer. */
interface Genesis {
  id: number
  kind: 'high' | 'low'
  south: number
  north: number
  west: number
  east: number
  winterRate: number
  summerRate: number
  /** Which hemisphere's winter `winterRate` belongs to. */
  hemisphere: 1 | -1
  /** How long its systems last, in days, at least and at most. */
  days: [number, number]
}

/**
 * Where lows and highs are born. Read from the storm-track climatologies: lows form most off East Asia and over the
 * Kuroshio in winter, through the central North Pacific, and all round the Southern Ocean; migratory highs follow
 * the cold outbreaks off China in winter and ride between the southern lows all the year (`doc/data/sources.md`).
 * One per line, by id.
 */
const GENESES: readonly Genesis[] = [
  { id: 1, kind: 'low', south: 28, north: 40, west: 120, east: 146, winterRate: 0.45, summerRate: 0.2, hemisphere: 1, days: [4, 7] },
  { id: 2, kind: 'low', south: 30, north: 42, west: 150, east: 200, winterRate: 0.3, summerRate: 0.12, hemisphere: 1, days: [4, 8] },
  { id: 3, kind: 'low', south: 40, north: 50, west: 196, east: 225, winterRate: 0.14, summerRate: 0.07, hemisphere: 1, days: [3, 5] },
  { id: 4, kind: 'low', south: -48, north: -38, west: 18, east: 110, winterRate: 0.45, summerRate: 0.32, hemisphere: -1, days: [4, 7] },
  { id: 5, kind: 'low', south: -50, north: -38, west: 110, east: 290, winterRate: 0.75, summerRate: 0.55, hemisphere: -1, days: [4, 7] },
  { id: 6, kind: 'low', south: -40, north: -30, west: 148, east: 168, winterRate: 0.12, summerRate: 0.05, hemisphere: -1, days: [3, 5] },
  { id: 7, kind: 'high', south: 32, north: 44, west: 108, east: 130, winterRate: 0.28, summerRate: 0.06, hemisphere: 1, days: [4, 6] },
  { id: 8, kind: 'high', south: -40, north: -30, west: 18, east: 290, winterRate: 0.7, summerRate: 0.6, hemisphere: -1, days: [4, 6] },
]

/** A system as it is at a time. */
export interface System {
  id: string
  kind: 'high' | 'low'
  lat: number
  lon: number
  /** Its depth or height in hectopascals, at full strength. */
  strength: number
  /** How far it is through its life, 0 to 1, and how strong it is now, 0 to 1. */
  age: number
  envelope: number
  /** Its spread, in degrees of latitude. */
  size: number
  /** 1 in the north, -1 in the south. */
  hemisphere: 1 | -1
}

const SLOT_SECONDS = 6 * 3600
const STEP_SECONDS = 3 * 3600

interface Track {
  born: SimTime
  dies: SimTime
  strength: number
  hemisphere: 1 | -1
  kind: 'high' | 'low'
  /** Its centre every three hours from its birth. */
  points: { lat: number; lon: number }[]
}

const tracks = new Map<string, Track | null>()

function trackOf(seed: number, genesis: Genesis, slot: number): Track | undefined {
  const key = `${seed}:${genesis.id}:${slot}`
  const kept = tracks.get(key)
  if (kept !== undefined) return kept ?? undefined
  const born = slot * SLOT_SECONDS + hash(seed, slot, genesis.id, 1, 11) * SLOT_SECONDS
  const summer = northernSummer(born)
  const winter = genesis.hemisphere === 1 ? 1 - summer : summer
  const rate = genesis.summerRate + (genesis.winterRate - genesis.summerRate) * winter
  if (tracks.size > 6000) tracks.clear()
  if (hash(seed, slot, genesis.id, 2, 11) >= rate * (SLOT_SECONDS / 86400)) {
    tracks.set(key, null)
    return undefined
  }
  const u = (n: number): number => hash(seed, slot, genesis.id, n, 12)
  const days = genesis.days[0] + (genesis.days[1] - genesis.days[0]) * u(1)
  const dies = born + days * 86400
  const strength = genesis.kind === 'low'
    ? genesis.hemisphere === 1 ? 12 + 26 * winter * u(2) + 8 * u(3) : 16 + 16 * u(2) + 6 * winter
    : 6 + 8 * u(2) + 4 * winter
  // Lows run east at 18 to 32 knots in the winter and slower in the summer, edging poleward, and slow as they fill.
  const east = genesis.kind === 'low' ? 16 + 10 * winter + 8 * u(4) : 14 + 6 * u(4)
  const poleward = genesis.kind === 'low' ? 4 + 5 * u(5) : -1 + 2 * u(5)
  const points = [{ lat: genesis.south + (genesis.north - genesis.south) * u(6), lon: genesis.west + (genesis.east - genesis.west) * u(7) }]
  for (let time = born; time < dies; time += STEP_SECONDS) {
    const last = points[points.length - 1] as { lat: number; lon: number }
    const age = (time - born) / (dies - born)
    const slowing = genesis.kind === 'low' ? 1 - 0.6 * Math.max(0, (age - 0.55) / 0.45) : 1
    const hours = STEP_SECONDS / 3600
    const lat = last.lat + (genesis.hemisphere * poleward * (genesis.kind === 'low' ? 1 + age : 1) * slowing * hours) / 60
    const lon = last.lon + (east * slowing * hours) / (60 * Math.cos((last.lat * Math.PI) / 180))
    points.push({ lat: Math.max(-68, Math.min(68, lat)), lon })
  }
  const track: Track = { born, dies, strength, hemisphere: genesis.hemisphere, kind: genesis.kind, points }
  tracks.set(key, track)
  return track
}

/** How strong a system is through its life: growing over its first third, at full strength, then dying away. */
function envelopeAt(kind: 'high' | 'low', age: number): number {
  const grow = Math.min(1, age / (kind === 'low' ? 0.35 : 0.25))
  const fade = Math.min(1, (1 - age) / 0.4)
  const g = grow * grow * (3 - 2 * grow)
  const f = fade * fade * (3 - 2 * fade)
  return g * f
}

let kept: { seed: number; time: SimTime; systems: System[] } | undefined

/** Every low and high there is at a time. */
export function systemsAt(seed: number, time: SimTime): System[] {
  if (kept && kept.seed === seed && kept.time === time) return kept.systems
  const systems: System[] = []
  for (const genesis of GENESES) {
    const longest = genesis.days[1] * 86400
    for (let slot = Math.floor((time - longest) / SLOT_SECONDS) - 1; slot <= Math.floor(time / SLOT_SECONDS); slot++) {
      const track = trackOf(seed, genesis, slot)
      if (!track || time < track.born || time >= track.dies) continue
      const along = (time - track.born) / STEP_SECONDS
      const index = Math.min(track.points.length - 2, Math.floor(along))
      const t = along - index
      const a = track.points[index] as { lat: number; lon: number }
      const b = track.points[index + 1] ?? a
      const age = (time - track.born) / (track.dies - track.born)
      systems.push({
        id: `${genesis.kind}-${genesis.id}-${slot}`,
        kind: track.kind,
        lat: a.lat + (b.lat - a.lat) * t,
        lon: a.lon + (b.lon - a.lon) * t,
        strength: track.strength,
        age,
        envelope: envelopeAt(track.kind, age),
        size: (track.kind === 'low' ? 5 : 9) + (track.kind === 'low' ? 5 : 3) * age,
        hemisphere: track.hemisphere,
      })
    }
  }
  kept = { seed, time, systems }
  return systems
}
