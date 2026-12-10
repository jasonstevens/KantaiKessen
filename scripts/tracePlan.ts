/**
 * Traces a ship's plan (her view from overhead) from its source drawing and writes `art/plans/traced/<name>.js`:
 *
 *   node scripts/tracePlan.ts [name ...]
 *
 * A recognition manual's plan is printed in a few flat tones, a tone to a level of the ship: paper, the decks, the
 * lit tops of what stands on them, the shadows those throw. The print's halftone dots are smoothed away, the hull is
 * found as the one large shape darker than the paper, its centre line is fitted through it, and every patch of each
 * tone asked for (`levels`) is outlined. Each outline is given in the ship's own terms: x a percentage of her length
 * from the stern (0) to the bow (100), y the same unit from the centre line, positive to starboard.
 *
 * A plan printed as a line drawing (`spars` set) is taken the other way round: the patches are the paper its lines
 * enclose and whatever it prints solid, and every stroke of any size counts as the ship's when the hull is found.
 *
 * Nothing here decides what a patch is. A ship's record (`src/ui/chart/ships/records/`) names the patches it takes as
 * parts, each by a point inside it, and gives them their heights; `art/plans/trace.html` shows the plan,
 * the patches and the record over one another to check them. Sources and their origins: `art/plans/README.md`.
 * Runs in a browser (Playwright's) for its image decoding.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

interface Level {
  name: string
  /** The patches traced are those at or above this tone (0 black to 255 white), or below it. */
  tone: number
  side: 'above' | 'below'
  /** Patches smaller than this many pixels are dropped. */
  minArea: number
}

interface Source {
  file: string
  /** The drawing has its bow to the left. */
  flip?: boolean
  /** The halftone is smoothed over this many pixels each way, three times over. */
  blur: number
  /** Tones at or above this are paper. */
  paper: number
  /** An outline keeps no point nearer than this many pixels to the line between its neighbours. */
  tolerance: number
  levels: Level[]
  /**
   * The same sheet's side view, from which heights are read. The sheet rules a dotted line across it at each of
   * `heights` (feet above the waterline, highest first), found in the columns `clear` of the ship; the waterline
   * and the scale are fitted through them, and her ends are the ends of what is darker than the paper below `deck`.
   */
  profile?: { file: string; heights: number[]; clear: [number, number]; deck: number } | { file: string; waterlineLengthFt: number; deck: number }
  /**
   * For a line drawing: spars drawn out over the ship's side are taken off the hull, which keeps nothing narrower
   * than twice this many pixels.
   */
  spars?: number
  /**
   * For a shaded plan: booms drawn out over the ship's side are taken off the hull in the same way as a line
   * drawing's spars, keeping nothing narrower than twice this many pixels.
   */
  booms?: number
}

/** One per line, in name order. */
const SOURCES: Record<string, Source> = {
  akatsuki: {
    file: 'akatsuki-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  akizuki: {
    file: 'akizuki-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  aoba: {
    file: 'aoba-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  asashio: {
    file: 'asashio-oni-41-42.jpg',
    profile: { file: 'asashio-oni-41-42-profile.jpg', heights: [75, 60, 45, 30], clear: [150, 900], deck: 26 },
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  atlanta: {
    file: 'atlanta-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  benson: {
    file: 'benson-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  brooklyn: {
    file: 'brooklyn-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  chitose: {
    file: 'chitose-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  cleveland: {
    file: 'cleveland-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // A small line drawing, enlarged fourfold so its lines are wide enough to follow.
  // A small line drawing, enlarged fourfold so its lines are wide enough to follow.
  // A small line drawing, enlarged fourfold so its lines are wide enough to follow.
  // A small line drawing, enlarged fourfold so its lines are wide enough to follow.
  // A small line drawing, enlarged fourfold so its lines are wide enough to follow.
  // A small line drawing, enlarged fourfold so its lines are wide enough to follow.
  colorado: {
    file: 'colorado-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  essex: {
    file: 'essex-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  farragut: {
    file: 'farragut-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  fletcher: {
    file: 'fletcher-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  fubuki: {
    file: 'fubuki-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  furutaka: {
    file: 'furutaka-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  fuso: {
    file: 'fuso-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  gridley: {
    file: 'gridley-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  hatsuharu: {
    file: 'hatsuharu-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  hiyo: {
    file: 'hiyo-oni-222-j.jpg',
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 190, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  hosho: {
    file: 'hosho-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  independence: {
    file: 'independence-fm-30-50-1943.jpg',
    blur: 1,
    paper: 180,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 180, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  iowa: {
    file: 'iowa-fm-30-50-1943.jpg',
    blur: 1,
    paper: 180,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 180, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  ise: {
    file: 'ise-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  'ise-hybrid': {
    file: 'ise-hybrid-oni-222-j.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // A small line drawing, enlarged fourfold so its lines are wide enough to follow.
  kent: {
    file: 'kent-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'king-george-v': {
    file: 'king-george-v-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  kongo: {
    file: 'kongo-oni-41-42.jpg',
    profile: { file: 'kongo-oni-41-42-profile.jpg', heights: [135, 120, 105, 90, 75, 60, 45, 30], clear: [150, 900], deck: 26 },
    blur: 2,
    booms: 9,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  leander: {
    file: 'leander-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // A line drawing, scanned in black and white. Her side view shows her below the waterline too and has no rule
  // under her, so heights are read from it by hand (`art/plans/README.md`).
  lexington: {
    file: 'lexington-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  mahan: {
    file: 'mahan-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  mizuho: {
    file: 'mizuho-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  mogami: {
    file: 'mogami-oni-41-42.jpg',
    profile: { file: 'mogami-oni-41-42-profile.jpg', heights: [150, 135, 120, 105, 90, 75, 60], clear: [150, 900], deck: 26 },
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  mutsuki: {
    file: 'mutsuki-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  myoko: {
    file: 'myoko-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  nagara: {
    file: 'nagara-oni-41-42.jpg',
    profile: { file: 'nagara-oni-41-42-profile.jpg', heights: [105, 90, 75, 60, 45], clear: [150, 900], deck: 26 },
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  nagato: {
    file: 'nagato-oni-41-42.jpg',
    profile: { file: 'nagato-oni-41-42-profile.jpg', heights: [135, 120, 105, 90, 75, 60, 45], clear: [200, 1000], deck: 26 },
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  nevada: {
    file: 'nevada-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'new-mexico': {
    file: 'new-mexico-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'new-orleans': {
    file: 'new-orleans-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'north-carolina': {
    file: 'north-carolina-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  northampton: {
    file: 'northampton-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  pennsylvania: {
    file: 'pennsylvania-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  pensacola: {
    file: 'pensacola-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  porter: {
    file: 'porter-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  portland: {
    file: 'portland-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  renown: {
    file: 'renown-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  ryuho: {
    file: 'ryuho-oni-222-j.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  ryujo: {
    file: 'ryujo-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  sendai: {
    file: 'sendai-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  shiratsuyu: {
    file: 'shiratsuyu-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  shokaku: {
    file: 'shokaku-oni-41-42.jpg',
    profile: { file: 'shokaku-oni-41-42-profile.jpg', heights: [120, 105, 90, 75], clear: [200, 2800], deck: 26 },
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  'south-dakota': {
    file: 'south-dakota-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  takao: {
    file: 'takao-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  tennessee: {
    file: 'tennessee-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  tenryu: {
    file: 'tenryu-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  // A line drawing: the patches are the paper the lines enclose, and what is printed solid.
  tone: {
    file: 'tone-oni-41-42.jpg',
    profile: { file: 'tone-oni-41-42-profile.jpg', heights: [120, 105, 90, 75, 60, 45], clear: [150, 900], deck: 26 },
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  unryu: {
    file: 'unryu-oni-222-j.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  warspite: {
    file: 'warspite-fm-30-50.jpg',
    profile: { file: 'warspite-fm-30-50-profile.jpg', waterlineLengthFt: 634.5, deck: 22 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  wasp: {
    file: 'wasp-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  yubari: {
    file: 'yubari-oni-41-42.jpg',
    blur: 2,
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  zuiho: {
    file: 'zuiho-oni-222-j.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
}

type Point = [number, number]

interface Region {
  id: string
  level: string
  /** In hundredths of the ship's length, squared. */
  area: number
  /** A point well inside the patch, by which a record names it. */
  seed: Point
  box: [number, number, number, number]
  outline: Point[]
  holes: Point[][]
}

interface Traced {
  /** Places an image pixel in the ship's terms: x = a·px + c·py + e, y = b·px + d·py + f. */
  toShip: [number, number, number, number, number, number]
  width: number
  height: number
  /** How far the drawing's centre line is from level on its sheet, in degrees. */
  skew: number
  /** The hull's length on the sheet, in pixels. */
  length: number
  hull: Point[]
  regions: Region[]
  /** Where the ship lies in her side view, in its pixels: her stern, her bow and her waterline. */
  profile?: { width: number; height: number; stern: number; bow: number; waterline: number; pixelsPerFoot: number }
}

/** Runs in the browser: the image smoothed, the hull found and every patch of each tone outlined. */
async function trace(dataUrl: string, profileUrl: string | undefined, source: Source): Promise<Traced> {
  let width = 0
  let height = 0
  /** An image's tones, 0 black to 255 white, which sets the size everything after works to. */
  const tonesOf = async (url: string): Promise<Float32Array> => {
    const image = new Image()
    image.src = url
    await image.decode()
    width = image.naturalWidth
    height = image.naturalHeight
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    if (source.flip) {
      context.translate(width, 0)
      context.scale(-1, 1)
    }
    context.drawImage(image, 0, 0)
    const pixels = context.getImageData(0, 0, width, height).data
    const tones = new Float32Array(width * height)
    for (let i = 0; i < tones.length; i++) tones[i] = 0.299 * pixels[i * 4]! + 0.587 * pixels[i * 4 + 1]! + 0.114 * pixels[i * 4 + 2]!
    return tones
  }

  // Three passes of a running mean are near enough a Gaussian, and take the halftone's dots out.
  const radius = source.blur
  const smooth = (from: Float32Array): Float32Array => {
    const across = new Float32Array(from.length)
    for (let y = 0; y < height; y++) {
      let sum = 0
      let count = 0
      for (let x = -radius; x < width; x++) {
        if (x + radius < width) {
          sum += from[y * width + x + radius]!
          count++
        }
        if (x - radius - 1 >= 0) {
          sum -= from[y * width + x - radius - 1]!
          count--
        }
        if (x >= 0) across[y * width + x] = sum / count
      }
    }
    const down = new Float32Array(from.length)
    for (let x = 0; x < width; x++) {
      let sum = 0
      let count = 0
      for (let y = -radius; y < height; y++) {
        if (y + radius < height) {
          sum += across[(y + radius) * width + x]!
          count++
        }
        if (y - radius - 1 >= 0) {
          sum -= across[(y - radius - 1) * width + x]!
          count--
        }
        if (y >= 0) down[y * width + x] = sum / count
      }
    }
    return down
  }
  const smoothed = (tones: Float32Array): Float32Array => (radius > 0 ? smooth(smooth(smooth(tones))) : tones)

  /** Each patch of a mask numbered from 1, joined along pixels' sides, with the patches' sizes. */
  const label = (mask: Uint8Array): { labels: Int32Array; sizes: number[] } => {
    const labels = new Int32Array(mask.length)
    const sizes = [0]
    const stack: number[] = []
    for (let start = 0; start < mask.length; start++) {
      if (!mask[start] || labels[start]) continue
      const id = sizes.length
      let size = 0
      labels[start] = id
      stack.push(start)
      while (stack.length > 0) {
        const i = stack.pop()!
        size++
        const x = i % width
        if (x > 0 && mask[i - 1] && !labels[i - 1]) {
          labels[i - 1] = id
          stack.push(i - 1)
        }
        if (x < width - 1 && mask[i + 1] && !labels[i + 1]) {
          labels[i + 1] = id
          stack.push(i + 1)
        }
        if (i >= width && mask[i - width] && !labels[i - width]) {
          labels[i - width] = id
          stack.push(i - width)
        }
        if (i < mask.length - width && mask[i + width] && !labels[i + width]) {
          labels[i + width] = id
          stack.push(i + width)
        }
      }
      sizes.push(size)
    }
    return { labels, sizes }
  }

  // The side view first, while the size is its own.
  let profile: Traced['profile']
  if (profileUrl && source.profile && 'waterlineLengthFt' in source.profile) {
    // A side view with no ruled heights: the hull is the deepest band of rows dark right across her middle, the
    // waterline its lower edge, and the scale her stated length along it.
    const tones = smoothed(await tonesOf(profileUrl))
    const paperTone = [...tones.subarray(0, width * 8)].sort((p, q) => p - q)[width * 4]!
    // Her side is printed lightest along the waterline, so the band is looked for at a tone little under the paper's.
    const dark = (x: number, y: number, under = 12): boolean => tones[y * width + x]! < paperTone - under
    const from = Math.round(width / 3)
    const to = Math.round((2 * width) / 3)
    let best = [0, 0]
    let start = -1
    for (let y = 0; y <= height; y++) {
      let count = 0
      if (y < height) for (let x = from; x < to; x++) if (dark(x, y)) count++
      const full = count > 0.9 * (to - from)
      if (full && start < 0) start = y
      if (!full && start >= 0) {
        if (y - start > best[1]! - best[0]!) best = [start, y]
        start = -1
      }
    }
    const waterline = best[1]!
    const ends = (top: number, bottom: number, under?: number): [number, number] => {
      let stern = width
      let bow = 0
      for (let y = Math.max(0, top); y < bottom; y++) {
        for (let x = 0; x < width; x++) {
          if (!dark(x, y, under)) continue
          stern = Math.min(stern, x)
          bow = Math.max(bow, x + 1)
        }
      }
      return [stern, bow]
    }
    const [aft, fore] = ends(waterline - 8, waterline - 2)
    const pixelsPerFoot = (fore - aft) / source.profile.waterlineLengthFt
    const [stern, bow] = ends(Math.round(waterline - source.profile.deck * pixelsPerFoot), Math.round(waterline - 3 * pixelsPerFoot), 40)
    profile = { width, height, stern, bow, waterline, pixelsPerFoot }
  } else if (profileUrl && source.profile && 'heights' in source.profile) {
    const raw = await tonesOf(profileUrl)
    // The ruled lines: the darkest rows of the columns clear of the ship, a line's spacing apart.
    const [from, to] = source.profile.clear
    const rows = new Float32Array(height)
    for (let y = 0; y < height; y++) {
      let sum = 0
      for (let x = from; x < to; x++) sum += raw[y * width + x]!
      rows[y] = sum / (to - from)
    }
    const paperTone = [...rows].sort((p, q) => p - q)[Math.floor(height / 2)]!
    const lines: number[] = []
    for (let y = 3; y < height - 3; y++) {
      const here = rows[y]!
      if (here > paperTone - 4) continue
      let lowest = true
      for (let d = -8; d <= 8; d++) if (d !== 0 && y + d >= 0 && y + d < height && rows[y + d]! < here) lowest = false
      if (lowest && (lines.length === 0 || y - lines[lines.length - 1]! > 8)) lines.push(y)
    }
    // The run of lines evenly spaced, as many as the heights asked for, nearest the top.
    const wanted = source.profile.heights
    let found: number[] | undefined
    for (let i = 0; i + 1 < lines.length && !found; i++) {
      for (let j = i + 1; j < lines.length && !found; j++) {
        const gap = lines[j]! - lines[i]!
        if (gap < 40) continue
        const run = [lines[i]!, lines[j]!]
        // Each next line is looked for a mean spacing on from the last, so a print's slightly uneven lines don't
        // drift out of reach.
        while (run.length < wanted.length) {
          const spacing = (run[run.length - 1]! - run[0]!) / (run.length - 1)
          const next = lines.find(row => Math.abs(row - (run[run.length - 1]! + spacing)) <= 6)
          if (next === undefined) break
          run.push(next)
        }
        if (run.length === wanted.length) found = run
      }
    }
    if (!found) throw new Error(`The side view's ruled lines were not found among rows ${lines.join(', ')}`)
    // Least squares: row = waterline - pixelsPerFoot * height.
    const n = wanted.length
    const meanH = wanted.reduce((sum, h) => sum + h, 0) / n
    const meanRow = found.reduce((sum, row) => sum + row, 0) / n
    let top = 0
    let bottom = 0
    for (let i = 0; i < n; i++) {
      top += (wanted[i]! - meanH) * (found[i]! - meanRow)
      bottom += (wanted[i]! - meanH) ** 2
    }
    const pixelsPerFoot = -top / bottom
    const waterline = meanRow + pixelsPerFoot * meanH
    const tones = smoothed(raw)
    let stern = width
    let bow = 0
    for (let y = Math.round(waterline - source.profile.deck * pixelsPerFoot); y < Math.round(waterline - 3 * pixelsPerFoot); y++) {
      if (lines.some(row => Math.abs(row - y) <= 8)) continue
      for (let x = 0; x < width; x++) {
        if (tones[y * width + x]! >= paperTone - 25) continue
        stern = Math.min(stern, x)
        bow = Math.max(bow, x + 1)
      }
    }
    profile = { width, height, stern, bow, waterline, pixelsPerFoot }
  }

  const tone = smoothed(await tonesOf(dataUrl))

  // The hull: the largest shape darker than the paper, with everything it encloses.
  const ink = new Uint8Array(tone.length)
  for (let i = 0; i < tone.length; i++) ink[i] = tone[i]! < source.paper ? 1 : 0
  const inked = label(ink)
  const largest = inked.sizes.indexOf(Math.max(...inked.sizes))
  // A line drawing's outline is in stretches that don't all join: every stroke of any size is the ship's.
  const ofHull = (id: number): boolean => (source.spars ? id > 0 && inked.sizes[id]! >= 200 : id === largest)
  const hull = new Uint8Array(tone.length)
  for (let y = 0; y < height; y++) {
    let first = -1
    let last = -1
    for (let x = 0; x < width; x++) {
      if (!ofHull(inked.labels[y * width + x]!)) continue
      if (first < 0) first = x
      last = x
    }
    for (let x = first; first >= 0 && x <= last; x++) hull[y * width + x] = 1
  }
  if (source.spars || source.booms) {
    // Between two spars the rows are filled out to their ends: only what a column's strokes span as well is hull.
    for (let x = 0; x < width; x++) {
      let first = -1
      let last = -1
      for (let y = 0; y < height; y++) {
        if (!ofHull(inked.labels[y * width + x]!)) continue
        if (first < 0) first = y
        last = y
      }
      for (let y = 0; y < height; y++) if (first < 0 || y < first || y > last) hull[y * width + x] = 0
    }
    // Worn back by so many pixels and grown again by as many: what is narrower than that is gone.
    const reach = (source.spars ?? source.booms)!
    const pass = (from: Uint8Array, keep: 0 | 1): Uint8Array => {
      const to = new Uint8Array(from.length)
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let all = true
          for (let dy = -reach; dy <= reach && all; dy++) {
            for (let dx = -reach; dx <= reach && all; dx++) {
              if (dx * dx + dy * dy > reach * reach) continue
              const px = x + dx
              const py = y + dy
              const value = px < 0 || py < 0 || px >= width || py >= height ? 0 : from[py * width + px]!
              if (value !== keep) all = false
            }
          }
          to[y * width + x] = all ? keep : keep ? 0 : 1
        }
      }
      return to
    }
    hull.set(pass(pass(hull, 1), 0))
  }

  // Her centre line: fitted through the middle of the hull at each station of its middle two thirds.
  let minX = width
  let maxX = 0
  const top = new Int32Array(width).fill(-1)
  const bottom = new Int32Array(width).fill(-1)
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (!hull[y * width + x]) continue
      if (top[x]! < 0) top[x] = y
      bottom[x] = y + 1
    }
    if (top[x]! >= 0) {
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x + 1)
    }
  }
  let n = 0
  let sumX = 0
  let sumY = 0
  let sumXX = 0
  let sumXY = 0
  for (let x = Math.round(minX + (maxX - minX) / 6); x < maxX - (maxX - minX) / 6; x++) {
    const middle = (top[x]! + bottom[x]!) / 2
    n++
    sumX += x
    sumY += middle
    sumXX += x * x
    sumXY += x * middle
  }
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
  const intercept = (sumY - slope * sumX) / n
  const norm = Math.hypot(1, slope)
  const along: Point = [1 / norm, slope / norm]
  const across: Point = [-slope / norm, 1 / norm]
  let stern = Infinity
  let bow = -Infinity
  for (let x = minX; x < maxX; x++) {
    for (const y of [top[x]!, bottom[x]!]) {
      const u = x * along[0] + y * along[1]
      stern = Math.min(stern, u)
      bow = Math.max(bow, u)
    }
  }
  const length = bow - stern
  const k = 100 / length
  const toShip: Traced['toShip'] = [k * along[0], k * across[0], k * along[1], k * across[1], -k * stern, -k * intercept * across[1]]
  const ship = (x: number, y: number): Point => [toShip[0] * x + toShip[2] * y + toShip[4], toShip[1] * x + toShip[3] * y + toShip[5]]

  /** The edges of every patch in a numbered mask, as loops along the pixels' sides with the patch on the right. */
  const loopsOf = (labels: Int32Array): Map<number, Point[][]> => {
    const next = new Map<number, number[]>()
    const owner = new Map<number, number>()
    const key = (x: number, y: number): number => y * (width + 1) + x
    const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= width || y >= height ? 0 : labels[y * width + x]!)
    const edge = (id: number, x1: number, y1: number, x2: number, y2: number): void => {
      // A corner two patches' edges pass through is kept apart by patch.
      const from = key(x1, y1) * 4096 + (id % 4096)
      const list = next.get(from)
      if (list) list.push(key(x2, y2))
      else next.set(from, [key(x2, y2)])
      owner.set(from, id)
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const id = labels[y * width + x]!
        if (!id) continue
        if (at(x, y - 1) !== id) edge(id, x, y, x + 1, y)
        if (at(x + 1, y) !== id) edge(id, x + 1, y, x + 1, y + 1)
        if (at(x, y + 1) !== id) edge(id, x + 1, y + 1, x, y + 1)
        if (at(x - 1, y) !== id) edge(id, x, y + 1, x, y)
      }
    }
    const loops = new Map<number, Point[][]>()
    for (const [start, list] of next) {
      const id = owner.get(start)!
      while (list.length > 0) {
        const loop: Point[] = []
        let current = Math.floor(start / 4096)
        for (;;) {
          loop.push([current % (width + 1), Math.floor(current / (width + 1))])
          const options = next.get(current * 4096 + (id % 4096))
          if (!options || options.length === 0) break
          current = options.pop()!
          if (current === Math.floor(start / 4096)) break
        }
        const list2 = loops.get(id)
        if (list2) list2.push(loop)
        else loops.set(id, [loop])
      }
    }
    return loops
  }

  const signedArea = (points: Point[]): number => {
    let sum = 0
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i]!
      const [bx, by] = points[(i + 1) % points.length]!
      sum += ax * by - bx * ay
    }
    return sum / 2
  }

  /** A loop of pixel sides as an outline: its stairs taken out, then every point the outline can do without. */
  const outlineOf = (loop: Point[]): Point[] => {
    const eased: Point[] = loop.map((point, i) => {
      const [bx, by] = loop[(i + 1) % loop.length]!
      return [(point[0] + bx) / 2, (point[1] + by) / 2]
    })
    const simplify = (points: Point[]): Point[] => {
      const keep = new Uint8Array(points.length)
      keep[0] = 1
      keep[points.length - 1] = 1
      const stack: Point[] = [[0, points.length - 1]]
      while (stack.length > 0) {
        const [first, last] = stack.pop()!
        const [ax, ay] = points[first]!
        const [bx, by] = points[last]!
        const span = Math.hypot(bx - ax, by - ay)
        let worst = 0
        let index = -1
        for (let i = first + 1; i < last; i++) {
          const [px, py] = points[i]!
          const distance = span === 0 ? Math.hypot(px - ax, py - ay) : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / span
          if (distance > worst) {
            worst = distance
            index = i
          }
        }
        if (worst > source.tolerance && index > 0) {
          keep[index] = 1
          stack.push([first, index], [index, last])
        }
      }
      return points.filter((_, i) => keep[i])
    }
    // Split at the point furthest from the first, so each half simplifies as an open line.
    let far = 0
    let farDistance = 0
    for (let i = 1; i < eased.length; i++) {
      const distance = Math.hypot(eased[i]![0] - eased[0]![0], eased[i]![1] - eased[0]![1])
      if (distance > farDistance) {
        farDistance = distance
        far = i
      }
    }
    return [...simplify(eased.slice(0, far + 1)), ...simplify([...eased.slice(far), eased[0]!]).slice(1, -1)]
  }

  const round = (value: number): number => Math.round(value * 1000) / 1000
  const inShip = (points: Point[]): Point[] => points.map(([x, y]) => {
    const [sx, sy] = ship(x, y)
    return [round(sx), round(sy)]
  })

  const hullLabels = new Int32Array(hull.length)
  for (let i = 0; i < hull.length; i++) hullLabels[i] = hull[i]!
  const hullLoop = loopsOf(hullLabels).get(1)!.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)))[0]!

  // Patches are looked for a little inside the hull's edge: smoothing fades the hull into the paper there, through
  // every tone between them.
  const margin = radius * 3 + 1
  const within = new Uint8Array(hull.length)
  for (let y = margin; y < height - margin; y++) {
    for (let x = margin; x < width - margin; x++) {
      const i = y * width + x
      within[i] = hull[i] && hull[i - margin] && hull[i + margin] && hull[i - margin * width] && hull[i + margin * width] && hull[i - margin * width - margin] && hull[i - margin * width + margin] && hull[i + margin * width - margin] && hull[i + margin * width + margin] ? 1 : 0
    }
  }

  const regions: Region[] = []
  for (const level of source.levels) {
    const mask = new Uint8Array(tone.length)
    for (let i = 0; i < tone.length; i++) mask[i] = within[i] && (level.side === 'above' ? tone[i]! >= level.tone : tone[i]! < level.tone) ? 1 : 0
    const { labels, sizes } = label(mask)
    // A point well inside each patch: the middle of its longest run of pixels along a row.
    const seeds = new Map<number, { x: number; y: number; run: number }>()
    for (let y = 0; y < height; y++) {
      let x = 0
      while (x < width) {
        const id = labels[y * width + x]!
        let end = x + 1
        while (end < width && labels[y * width + end] === id) end++
        if (id && sizes[id]! >= level.minArea && end - x > (seeds.get(id)?.run ?? 0)) seeds.set(id, { x: (x + end) / 2, y: y + 0.5, run: end - x })
        x = end
      }
    }
    const loops = loopsOf(labels)
    const found: Region[] = []
    for (const [id, list] of loops) {
      if (sizes[id]! < level.minArea) continue
      const sorted = list.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)))
      const outline = inShip(outlineOf(sorted[0]!))
      const holes = sorted.slice(1).filter(loop => Math.abs(signedArea(loop)) >= level.minArea / 2).map(loop => inShip(outlineOf(loop)))
      const xs = outline.map(point => point[0])
      const ys = outline.map(point => point[1])
      const seed = seeds.get(id)!
      found.push({
        id: '',
        level: level.name,
        area: round(sizes[id]! * k * k),
        seed: ship(seed.x, seed.y).map(round) as Point,
        box: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
        outline,
        holes,
      })
    }
    // Numbered from the stern, so a patch keeps its number while the settings stand.
    found.sort((a, b) => a.seed[0] - b.seed[0])
    found.forEach((region, i) => {
      region.id = `${level.name[0]!.toUpperCase()}${level.name === 'light' ? 'i' : ''}${i + 1}`
    })
    regions.push(...found)
  }

  return {
    toShip: toShip.map(value => Math.round(value * 1e7) / 1e7) as Traced['toShip'],
    width,
    height,
    skew: (Math.atan(slope) * 180) / Math.PI,
    length,
    hull: inShip(outlineOf(hullLoop)),
    regions,
    profile,
  }
}

/** A closed outline's area, the middle of that area, and how nearly round it is (1 for a circle). */
function shapeOf(outline: Point[]): { area: number; x: number; y: number; roundness: number } {
  let twice = 0
  let x = 0
  let y = 0
  let around = 0
  for (let i = 0; i < outline.length; i++) {
    const [x0, y0] = outline[i]!
    const [x1, y1] = outline[(i + 1) % outline.length]!
    const cross = x0 * y1 - x1 * y0
    twice += cross
    x += (x0 + x1) * cross
    y += (y0 + y1) * cross
    around += Math.hypot(x1 - x0, y1 - y0)
  }
  const area = Math.abs(twice / 2)
  return { area, x: x / (3 * twice), y: y / (3 * twice), roundness: (4 * Math.PI * area) / (around * around) }
}

/**
 * How far the hull's fitted centre line lies from the ship's own. The hull's two edges aren't printed alike (one is
 * lit, one in shadow), so the line through its middle is off by a pixel or two; her round fittings come in pairs,
 * one each side, and the true centre line is midway between each pair. Zero where no pairs are found.
 */
function centreShift(traced: Traced): number {
  const round = traced.regions.map(region => shapeOf(region.outline)).filter(shape => shape.roundness > 0.9 && Math.abs(shape.y) > 1)
  const middles: number[] = []
  for (const port of round) {
    if (port.y > 0) continue
    const starboard = round.find(other => other.y > 0 && Math.abs(other.x - port.x) < 0.15 && Math.abs(other.y + port.y) < 0.3 && Math.abs(other.area - port.area) < 0.3 * port.area)
    if (starboard) middles.push((port.y + starboard.y) / 2)
  }
  if (middles.length < 3) return 0
  middles.sort((a, b) => a - b)
  return middles[Math.floor(middles.length / 2)]!
}

/** Moves the centre line `by` to starboard: everything traced then lies that much less to starboard. */
function moveAcross(traced: Traced, by: number): void {
  const move = (points: Point[]): void => {
    for (const point of points) point[1] = Math.round((point[1] - by) * 1000) / 1000
  }
  move(traced.hull)
  for (const region of traced.regions) {
    move(region.outline)
    for (const hole of region.holes) move(hole)
    move([region.seed])
    region.box = [region.box[0], region.box[1], region.box[2] - by, region.box[3] - by]
  }
  traced.toShip[5] -= by
}

const root = join(import.meta.dirname, '..')
const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SOURCES)
const browser = await chromium.launch()
const page = await browser.newPage()
for (const name of names) {
  const source = SOURCES[name]
  if (!source) throw new Error(`No plan called ${name}: there are ${Object.keys(SOURCES).join(', ')}`)
  const bytes = readFileSync(join(root, 'art/plans', source.file))
  const dataUrl = `data:image/${source.file.endsWith('.png') ? 'png' : 'jpeg'};base64,${bytes.toString('base64')}`
  const profileUrl = source.profile && `data:image/jpeg;base64,${readFileSync(join(root, 'art/plans', source.profile.file)).toString('base64')}`
  const traced = await page.evaluate(`(${trace.toString()})(${JSON.stringify(dataUrl)}, ${JSON.stringify(profileUrl)}, ${JSON.stringify(source)})`) as Traced
  const shift = centreShift(traced)
  moveAcross(traced, shift)
  const counts = source.levels.map(level => `${traced.regions.filter(region => region.level === level.name).length} ${level.name}`)
  console.log(`${name}: ${Math.round(traced.length)} pixels long, ${traced.skew.toFixed(3)} degrees off level, hull of ${traced.hull.length} points; ${counts.join(', ')}`)
  console.log(`  centre line moved ${shift.toFixed(3)} to starboard, to lie midway between her paired round fittings`)
  if (traced.profile) console.log(`  side view: stern at ${traced.profile.stern}, bow at ${traced.profile.bow}, waterline at row ${traced.profile.waterline.toFixed(1)}, ${traced.profile.pixelsPerFoot.toFixed(3)} pixels to a foot (${((traced.profile.bow - traced.profile.stern) / traced.profile.pixelsPerFoot).toFixed(0)} feet long)`)
  const body = JSON.stringify({ file: source.file, profileFile: source.profile && source.profile.file, flip: source.flip === true, ...traced })
  writeFileSync(
    join(root, 'art/plans/traced', `${name}.js`),
    `// Written by scripts/tracePlan.ts from art/plans/${source.file}. Don't edit by hand.\n;(globalThis.TRACED ??= {})[${JSON.stringify(name)}] = ${body}\n`,
  )
}
await browser.close()
