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
  profile?: { file: string; heights: number[]; clear: [number, number]; deck: number } | { file: string; waterlineLengthFt: number; deck: number; waterline?: number }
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
  /**
   * The plan as faces as well as patches (`Face`): every stretch of one flat tone bounded by an edge the plan draws,
   * whatever its tone, so that decks a few shades apart come apart along their own edges; with the grids of a
   * funnel's grating (`Grating`). Set when a ship's record is written as a full tracing (`art/plans/README.md`).
   */
  faces?: FaceSettings
  /**
   * For a drawing in flat colours rather than a printed sheet's tones: each colour (red, green, blue), and pixels
   * within 10 of it, read as the tone given, so that colours of one brightness are kept apart. The rest are read by
   * their brightness, as a sheet's are.
   */
  colours?: [[number, number, number], number][]
  /**
   * For a drawing that prints her centre line (a flight deck's middle line): its row, in the drawing's pixels. The
   * drawing is taken as level and her centre line as that row, rather than fitted through her hull, which a
   * drawing's folded masts and sponsons, all to one side, would tilt.
   */
  centre?: number
}

interface FaceSettings {
  /** The halftone is smoothed over this many pixels each way, three times over, before faces are grown. */
  blur: number
  /** A pixel joins a face while it is this near the face's mean tone, and a third of this near its neighbour. */
  tolerance: number
  /** Two touching faces nearer in mean tone than this are one. */
  merge: number
  /**
   * Two touching faces are one if the tone a few pixels either side of their shared border differs by less than
   * this on average: the print's tone drifting across a deck, not an edge it draws.
   */
  sharp: number
  /** Faces smaller than this many pixels are given to the neighbour nearest them in tone. */
  minArea: number
}

/** One per line, in name order. */
const SOURCES: Record<string, Source> = {
  // Adelaide in FM 30-51 (1941), drawn as Exeter's page is: a solid black plan with its decks and fittings in white
  // lines, enlarged threefold, and a hatched side view at the plan's scale with no ruled heights, drawn in a sea
  // that waves along her waterline: its waterline the waves' mean, its scale her 462 feet over all.
  adelaide: {
    file: 'adelaide-fm-30-51-1941.png',
    profile: { file: 'adelaide-fm-30-51-1941-profile.png', waterlineLengthFt: 462, deck: 14, waterline: 1625 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // Banckert's rigging plan, in three overlapping photographs joined: the whole ship from above, with its side view
  // for the heights.
  admiralen: {
    file: 'admiralen-nlna-1930.png',
    centre: 133,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  agano: {
    // The Imperial Navy's general arrangement of Yahagi, sheet 1/5 (1/100), as the National Diet Library's microfilm
    // has it (CPD-1 reel R04, frames 202 and 204; public domain): its two halves evened out, joined in register and
    // levelled on her centre line, everything outside her hull painted out, at 0.45 of the film's size. A line drawing.
    file: 'agano-ndl-1943.png',
    // Her centre line, midway between her sides amidships.
    centre: 294,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  akashi: {
    // The Navy Technical Department's general arrangement of Akashi (1/400), as the National Diet Library's microfilm
    // has it (pid 14054474, frame 243; public domain): turned dark on white, levelled, the upper plan and the profile
    // cut out in the same columns, everything outside her painted out. A line drawing.
    file: 'akashi-ndl-1940.png',
    // Her centre line, midway between her sides amidships.
    centre: 315,
    profile: { file: 'akashi-ndl-1940-profile.png', waterlineLengthFt: 520, deck: 8, waterline: 910 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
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
  akitsushima: {
    // The Navy Technical Department's general arrangement of ship No. 131, Akitsushima (1/200), as the National Diet
    // Library's microfilm has it (pid 14054474, frame 236; public domain): turned dark on white, levelled, the bow in
    // the film taken out of her centre line, the upper plan and the profile cut out in the same columns, everything
    // outside her painted out. A line drawing.
    file: 'akitsushima-ndl-1940.png',
    // Her centre line, midway between her sides amidships.
    centre: 307,
    profile: { file: 'akitsushima-ndl-1940-profile.png', waterlineLengthFt: 376.6, deck: 8, waterline: 1064 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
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
  'american-tanker': {
    // The US Navy's booklet of general plans of USS Kaweah (AO-15), sheet dated March 1941 and altered since, as the
    // Internet Archive has it (ao15bogp1941): its ground flattened, levelled, and its boat deck, bridges and gun
    // platforms laid on the poop, upper and forecastle decks.
    file: 'american-tanker-archive-1941.png',
    // Her centre line, midway between her sides amidships.
    centre: 281,
    profile: { file: 'american-tanker-archive-1941-profile.png', waterlineLengthFt: 446, deck: 8, waterline: 797 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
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
  // Ark Royal in FM 30-51 (1941), drawn as Exeter's page is: a solid black plan with its decks and fittings in white
  // lines, enlarged threefold, and a hatched side view with no ruled heights, printed about 12 per cent larger than
  // the plan and brought to its scale end to end: its waterline the foot of her hatched side, its scale her 800 feet
  // over all from the point of her after round-down to her bow, 730 feet of it along the waterline. Her ends are found
  // up to her flight deck (`deck`), which overhangs her hull at both ends.
  'argentina-maru': {
    // ONI 208-J's plan of the Argentina Maru class, cut from the Internet Archive's page scan (leaf 72), levelled,
    // enlarged threefold and turned bow right, everything outside her painted out.
    file: 'argentina-maru-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 240,
    profile: { file: 'argentina-maru-oni-208-j-1945-profile.png', waterlineLengthFt: 545, deck: 8, waterline: 823 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'ark-royal': {
    file: 'ark-royal-fm-30-51-1941.png',
    profile: { file: 'ark-royal-fm-30-51-1941-profile.png', waterlineLengthFt: 730, deck: 55, waterline: 765 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 20 },
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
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
  alaska: {
    // The US Navy's recognition drawing of the class of about 1945 (Wikimedia Commons, public domain), a line
    // drawing with the turrets and mounts printed solid, enlarged fivefold.
    file: 'alaska-commons-1945.png',
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // The Bureau of Ships' camouflage design Measure 33a Design 27D for the DD-692 (Allen M. Sumner) class, port sheet
  // (US Navy photo 19-N-104907, public domain): a line plan with its centre line, its paper flattened (each pixel
  // against the brightest paper near it), cut from the sheet, enlarged fourfold and flipped like the side
  // view flipped, the sections and the legend above her painted out, its waterline the sheet's foot line.
  'allen-m-sumner': {
    file: 'allen-m-sumner-nhhc-1944.png',
    profile: { file: 'allen-m-sumner-nhhc-1944-profile.png', waterlineLengthFt: 369, deck: 5, waterline: 1100 },
    centre: 277,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
  // John Brown's "as fitted" bridges and superstructure plan of Australia, 1928 (National Archives of Australia,
  // MP551/1, 114A/11; the Internet Archive's copy): a line drawing in ink and colour on cream paper, its paper made
  // white, each column moved up or down (at most 5 pixels) to take out the scan's bow so her printed centre line is
  // straight and level (row 255), everything outside her hull's line painted out, and enlarged 1.5 times. Her side view (114A/193) is a blueprint with no rule under her: heights are read by hand.
  'attack-transport': {
    // The US Navy's booklet of general plans of USS Gosper (APA-170), January 1944, as the Internet Archive has it
    // (apa170bogp1944): its ground flattened, and the plans of her upper decks laid on the main deck at their frames.
    file: 'attack-transport-archive-1944.png',
    // Her centre line, midway between her sides amidships.
    centre: 412,
    profile: { file: 'attack-transport-archive-1944-profile.png', waterlineLengthFt: 455, deck: 8, waterline: 923 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  australia: {
    file: 'australia-naa-1928.png',
    centre: 255,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 60 },
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 110, side: 'below', minArea: 60 },
    ],
  },
  balao: {
    // The main deck plate of Sand Lance's booklet of general plans (1943), a line drawing on white reduced to 0.3, its
    // bow planes (drawn rigged out) painted out; its centre line printed on row 183. Her outline is her outer hull,
    // the casing drawn inside it.
    file: 'balao-archive-1943.png',
    centre: 183,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 150, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  baltimore: {
    // The plan view of Boston's and Canberra's rigging plan of 1947 (Internet Archive, public domain): a line
    // drawing on white, its red channel reduced to a fifth, each column shifted to bring the printed centre line
    // (bowed by the paper) level at row 330.
    file: 'baltimore-archive-1947.png',
    centre: 330,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // Barnegat's booklet of general plans (1943): the main deck plan's hull, its centre line levelled on row 198, with
  // the superstructure deck plan set in register over it by the frame numbers both print; a line drawing at 0.6 of the
  // scan. The outboard profile at the plan's scale, levelled on its designed waterline, row 1006.
  barnegat: {
    file: 'barnegat-archive-1943.png',
    profile: { file: 'barnegat-archive-1943-profile.png', waterlineLengthFt: 300, deck: 10, waterline: 1006 },
    centre: 198,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // Goulburn's general arrangement as fitted (NAA MP551/1, 157/D1 and D2): the upper deck plan's hull, centre line on
  // row 221, with the forecastle deck plan (and the after house on it) set in register over it by the boiler uptake's
  // frame and her bow; a line drawing, her deck edge drawn over. The profile at the plan's scale, its designed
  // waterline on row 715.
  bathurst: {
    file: 'bathurst-naa-1944.png',
    profile: { file: 'bathurst-naa-1944-profile.png', waterlineLengthFt: 180, deck: 9, waterline: 715 },
    centre: 221,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
  bismarck: {
    // Anynobody's drawing of Bismarck as she left Norway in May 1941 (Wikimedia Commons, CC BY-SA 4.0), a rendering
    // of a model in shaded flat tones: her planking tan, the steel light grey, the turrets and mounts dark grey.
    // Cut, turned bow to the right (starboard at the foot) and enlarged twofold, pixel for pixel.
    file: 'bismarck-commons-1941.png',
    // Its waterline (the boot-topping's foot) along her 241.6 metres on the waterline.
    profile: { file: 'bismarck-commons-1941-profile.png', waterlineLengthFt: 792.6, deck: 30 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 200 },
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'planking', tone: 115, side: 'above', minArea: 100 },
      { name: 'steel', tone: 150, side: 'above', minArea: 200 },
      { name: 'dark', tone: 80, side: 'below', minArea: 60 },
    ],
  },
  bogue: {
    file: 'bogue-fm-30-50-1943.jpg',
    blur: 1,
    paper: 180,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 180, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'british-tanker': {
    // R. & W. Hawthorn, Leslie & Co.'s general arrangement of Daronia (yard number 617, February 1938), as the
    // Internet Archive has it (yn617ga1939): its ground flattened, levelled, and its separate decks laid on the upper
    // deck at their frames.
    file: 'british-tanker-archive-1938.png',
    // Her centre line, midway between her sides amidships.
    centre: 272,
    profile: { file: 'british-tanker-archive-1938-profile.png', waterlineLengthFt: 486, deck: 8, waterline: 448 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'british-troopship': {
    // The Fairfield company's general arrangement of Empress of Russia and Empress of Asia (ships 484 and 485, October
    // 1912), as the City of Vancouver Archives and the Internet Archive have it (yn485ga1912): its ground flattened,
    // levelled, and its separate decks laid together at their stations.
    file: 'british-troopship-archive-1912.png',
    // Her centre line, midway between her sides amidships.
    centre: 274,
    profile: { file: 'british-troopship-archive-1912-profile.png', waterlineLengthFt: 588, deck: 8, waterline: 1011 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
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
  // The Bureau of Ships' camouflage design Measure 32 Design 19D for the DE-51 (Buckley) class, port sheet (US Navy
  // photo 80-G-150623, public domain): a line plan, cut from the sheet, enlarged fourfold and turned end for end so
  // her bow is to the right and her starboard side at the foot; the side view flipped, the sections painted out. The
  // side view's foot is drawn her full 306 feet, and its foot line runs past her ends, so the waterline is given half
  // a foot above it.
  buckley: {
    file: 'buckley-nhhc-1944.png',
    profile: { file: 'buckley-nhhc-1944-profile.png', waterlineLengthFt: 306, deck: 5, waterline: 1305 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // Caledon in FM 30-51 (1941), drawn as Exeter's page is: a solid black plan with its decks and fittings in white
  // lines, enlarged threefold, and a hatched side view at the plan's scale with no ruled heights; its scale is her
  // 450 feet over all, its waterline the foot of her hatched side amidships.
  'c2-cargo-ship': {
    // The US Navy's booklet of general plans of USS Alchiba (AK-23), June 1941, as the Internet Archive has it
    // (ak23bogp1941): its ground flattened, its breadth brought to the scale of its length, and the four decks of the
    // house laid on the main deck.
    file: 'c2-cargo-ship-archive-1941.png',
    // Her centre line, midway between her sides amidships.
    centre: 284,
    profile: { file: 'c2-cargo-ship-archive-1941-profile.png', waterlineLengthFt: 459.1, deck: 8, waterline: 783 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // The Navy Yard, Portsmouth's, weather deck plan of USS Cachalot (C. & R. No. 201631, revised to 1943): a line
  // drawing on white with her deck's planks drawn, everything outside her hull (the guards of her propellers)
  // painted out, her hull's line drawn over. Heights are read by hand off the outboard profile above it on the
  // sheet.
  cachalot: {
    file: 'cachalot-archive-1943.png',
    centre: 133,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  caledon: {
    file: 'caledon-fm-30-51-1941.png',
    profile: { file: 'caledon-fm-30-51-1941-profile.png', waterlineLengthFt: 450, deck: 14, waterline: 1186 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // USS Earl K. Olsen's Booklet of General Plans of 1954: her main deck, with the superstructure deck and bridge
  // laid over it by the frames.
  cannon: {
    file: 'cannon-archive-1954.png',
    centre: 172,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  casablanca: {
    // The hangar deck plan of Thetis Bay's booklet of general plans (a blueprint scan, levelled in tone and halved), a
    // line drawing on white with its centre line printed: her hull at the hangar deck, fantail to stem.
    file: 'casablanca-commons-1945.png',
    centre: 235,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  chidori: {
    // The Navy Technical Department's general arrangement of the Chidori class (1/200), as the National Diet Library's
    // microfilm has it (pid 14054474, frame 270; public domain): turned dark on white, levelled, the upper plan and
    // the profile cut out in the same columns, everything outside her painted out. A line drawing.
    file: 'chidori-ndl-1936.png',
    // Her centre line, midway between her sides amidships.
    centre: 330,
    profile: { file: 'chidori-ndl-1936-profile.png', waterlineLengthFt: 269, deck: 8, waterline: 1077 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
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
  cimarron: {
    // The main deck plate of Cimarron's general arrangement of November 1939 (a blueprint scan, its red channel
    // inverted and levelled, reduced to 0.2, then taken to black and white and everything outside her deck edge
    // painted out): a line drawing of her main deck, the poop's and forecastle's outlines drawn on it.
    file: 'cimarron-archive-1939.png',
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // FM 30-50's "Flush Deck Class" (1941), page 142: a line diagram, cut from the page's full scan, turned bow to the
  // right and enlarged by half; and a solid black silhouette with no ruled heights, its waterline the foot of her
  // black side, its scale her 310 feet on the waterline (the page's figure).
  clemson: {
    file: 'clemson-fm-30-50.png',
    profile: { file: 'clemson-fm-30-50-profile.png', waterlineLengthFt: 310, deck: 8 },
    // The print is bowed (its middle lies lower than its ends), so each column was shifted to bring the middle of her
    // two sides onto one row, fitted as a gentle curve along her: that row is her centre line.
    centre: 232,
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  cleveland: {
    // Miami's booklet of general plans of 1946 (Internet Archive, public domain): the main deck plan with the
    // communication platform laid over it inside its own outline, in register by frame numbers and the centre line,
    // each reduced to 30.1 pixels a frame (about 7.5 to the foot), the paper flattened, outside her deck edge
    // painted out.
    file: 'cleveland-archive-1946.png',
    centre: 450,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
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
  // HMAS Sydney's flight deck, November 1948, of the Majestic class, the same ship by design; her hangar deck sheet,
  // laid over it by the two lifts, gave the sponsons. No side view is with them: heights are judged from
  // photographs.
  colossus: {
    file: 'colossus-archive-1948.png',
    centre: 216,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // USS Kula Gulf's booklet of general plans: the hangar deck (plate 8), with the flight deck (plate 6) laid over
  // it, by the frame numbers both print. Heights are read by hand off the outboard profile (plate 3) and from those
  // the plates write.
  'commencement-bay': {
    file: 'commencement-bay-archive-1946.png',
    centre: 196,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // USS Pine Island's general plans, 1945 corrected to 1962: her main deck, with the upper, superstructure and boat
  // decks, the navigating bridge and the pilot house's top laid over it in register by their frame numbers. Heights
  // are read by hand off her outboard profile. The light guns of 1944 are put back from photographs of USS
  // Currituck.
  currituck: {
    file: 'currituck-archive-1962.png',
    centre: 192,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // The D class in FM 30-51 (1941), drawn as Exeter's page is: a solid black plan with its decks and fittings in
  // white lines, enlarged threefold, and the page's side view of the Danae group (no trawler bow) at the plan's
  // scale, with no ruled heights; its scale is her 472 feet over all.
  danae: {
    file: 'danae-fm-30-51-1941.png',
    profile: { file: 'danae-fm-30-51-1941-profile.png', waterlineLengthFt: 472, deck: 14, waterline: 1173 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'de-ruyter': {
    // The Ingenieurskantoor voor Scheepsbouw's top view of the "Kruiser voor Nederland", 1:100 (drawing S.0203,
    // updated 15 September 1932; Nationaal Archief 4.MST inv. 3240, public domain): its two photographs joined in
    // register, levelled on her centre line, at 0.75 of the 5,000-pixel scans, outside her outline painted out.
    file: 'de-ruyter-nlna-1932.png',
    centre: 315,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // FM 30-50's "Dido Class" sheet (the five-turret ships), cut from the page image (1 bit) and the plan enlarged
  // threefold. The side view has no ruled heights: its waterline is the foot of her dark side (given, as the tracer
  // finds the line printed along her side), its scale her 512 feet overall.
  dido: {
    file: 'dido-fm-30-50-1943.png',
    profile: { file: 'dido-fm-30-50-1943-profile.png', waterlineLengthFt: 512, deck: 18, waterline: 1129 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 20 },
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // USS Yosemite's general plans, after her refit of the 1960s: her upper deck, with the main deck and the
  // superstructure deck laid over it, and the bridge deck and pilot house top of her sister Prairie, 1968. Heights
  // are read by hand off Yosemite's outboard profile. Her fit of 1944 is put back from photographs.
  dixie: {
    file: 'dixie-archive-1970.png',
    centre: 216,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // The Edinburgh class (Edinburgh, Belfast) in FM 30-51 (1941), drawn as Exeter's page is: a solid black plan with
  // its decks and fittings in white lines, enlarged threefold, and a hatched side view at the plan's scale with no
  // ruled heights; its scale is her 613½ feet over all, its waterline the foot of her hatched side.
  edinburgh: {
    file: 'edinburgh-fm-30-51-1941.png',
    profile: { file: 'edinburgh-fm-30-51-1941-profile.png', waterlineLengthFt: 613.5, deck: 17, waterline: 1176 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 20 },
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // USS Stewart's Booklet of General Plans: her main deck, with the superstructure deck and bridge laid over it by
  // the frames.
  edsall: {
    file: 'edsall-archive-1945.png',
    centre: 172,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // The Bureau of Ships' camouflage design Measure 3- Design 22D for the DE 5-50 (Evarts) class, port sheet (US Navy
  // photo 80-G-105508, public domain): a line plan with its centre line, cut from the sheet, enlarged fourfold and
  // turned end for end; the side view flipped, the sections, title and lettering painted out.
  'empire-cargo-ship': {
    // William Doxford & Sons' general arrangement of Empire City (ship 708, December 1942), as the Internet Archive
    // has it (yn708ga1942): white lines on blue turned dark on white, levelled, and its separate decks laid on the
    // shelter deck at their frames.
    file: 'empire-cargo-ship-archive-1942.png',
    // Her centre line, midway between her sides amidships.
    centre: 309,
    profile: { file: 'empire-cargo-ship-archive-1942-profile.png', waterlineLengthFt: 441.5, deck: 8, waterline: 727 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  etorofu: {
    // The Imperial Navy's outboard profile and upper plan of the Etorofu class (ND50-1013.7), as the National Diet
    // Library's microfilm has it (CPD-1 reel R05, frames 446 and 447; public domain): its two halves evened out,
    // joined in register and levelled on her centre line, everything outside her painted out, at half the film's
    // size. A line drawing.
    file: 'etorofu-ndl-1943.png',
    // Her centre line, midway between her sides amidships.
    centre: 409,
    profile: { file: 'etorofu-ndl-1943-profile.png', waterlineLengthFt: 255, deck: 8, waterline: 1516 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  evarts: {
    file: 'evarts-nhhc-1943.png',
    profile: { file: 'evarts-nhhc-1943-profile.png', waterlineLengthFt: 283.5, deck: 5, waterline: 1440 },
    centre: 321,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // Emerald in FM 30-51 (1941), drawn as Exeter's page is: a solid black plan with its decks and fittings in white
  // lines, enlarged threefold, and a hatched side view at the plan's scale with no ruled heights; its scale is her
  // 570 feet over all, its waterline the foot of her hatched side.
  emerald: {
    file: 'emerald-fm-30-51-1941.png',
    profile: { file: 'emerald-fm-30-51-1941-profile.png', waterlineLengthFt: 570, deck: 14, waterline: 1418 },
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
    // The flight deck plan of Bunker Hill's booklet of general plans (a blueprint, its red channel, levelled and
    // reduced to a quarter), a line drawing on white with its centre line printed.
    file: 'essex-archive-1946.png',
    centre: 342,
    blur: 2,
    paper: 200,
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
  // FM 30-50's "Fiji Class (6 units)" sheet, cut from the page image (1 bit) and the plan enlarged threefold. The side
  // view has no ruled heights: its waterline is the foot of her dark side (given, as the tracer finds the line printed
  // along her side), its scale her 550 feet on the waterline.
  fiji: {
    file: 'fiji-fm-30-50-1943.png',
    profile: { file: 'fiji-fm-30-50-1943-profile.png', waterlineLengthFt: 550, deck: 22, waterline: 1044 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 20 },
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  fletcher: {
    // Sigsbee's (DD-502) booklet of general plans of 12 January 1944 (Internet Archive, public domain): the main deck
    // plan with the superstructure deck sheet's plans laid over it inside her deck edge from the after deckhouse to the
    // bridge, in register by frame numbers and the centre line, each reduced to 18 pixels a frame (about 10.2 to the
    // foot), outside her deck edge painted out.
    file: 'fletcher-archive-1944.png',
    centre: 260,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 3,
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
  // USS Orion's general plans, corrected into the 1980s: her upper deck, with the main deck, the superstructure
  // deck, the bridge deck and the pilot house top laid over it. Heights are read by hand off her outboard profile.
  // The fit of the war is put back from photographs.
  fulton: {
    file: 'fulton-archive-1988.png',
    centre: 216,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
    // Alexpl's drawing of her as of October 1944 (Wikimedia Commons, CC BY-SA 3.0): shaded colour, every edge drawn
    // in black, so its tan planking, greys and black lines are read by their brightness.
    file: 'fuso-commons-1944.png',
    // Level, and symmetrical about row 305 (from 62 to 548 at her widest).
    centre: 305.5,
    // Her waterline in the side view as the tracer finds its ends, 3,230 pixels, at the drawing's scale (3,280 pixels
    // to its 213 metres, 4.694 to the foot).
    profile: { file: 'fuso-commons-1944-profile.png', waterlineLengthFt: 688, deck: 40 },
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    blur: 1,
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 150, side: 'above', minArea: 200 },
      { name: 'steel', tone: 60, side: 'above', minArea: 200 },
      { name: 'dark', tone: 40, side: 'below', minArea: 60 },
    ],
  },  'fuso-1942': {
    file: 'fuso-1942-oni-41-42.jpg',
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

  // ONI 204's card "Graf Zeppelin - CV1" of September 1942, as condensed and printed for FM 30-50 (Office of Naval
  // Intelligence, on Wikimedia Commons, public domain): a shaded plan and side view, each enlarged fourfold, the side
  // view cut at the foot of her boot-topping, her waterline, and its scale her 820 feet on the waterline (the card's).
  'graf-zeppelin': {
    file: 'graf-zeppelin-commons-1942.png',
    profile: { file: 'graf-zeppelin-commons-1942-profile.png', waterlineLengthFt: 820, deck: 30 },
    blur: 2,
    paper: 215,
    tolerance: 0.8,
    levels: [
      { name: 'light', tone: 175, side: 'above', minArea: 200 },
      { name: 'dark', tone: 110, side: 'below', minArea: 120 },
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
  // HMAS Yarra as fitted, February 1936: her upper deck, with the forecastle deck, signal deck and bridge laid over
  // it by her ends and the house under them.
  grimsby: {
    file: 'grimsby-naa-1936.png',
    centre: 192,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
  hatsutaka: {
    // The Navy Technical Department's general arrangement of ship No. 102, Wakataka (1/200), as the National Diet
    // Library's microfilm has it (pid 14054474, frame 240; public domain): turned dark on white, levelled, the shelter
    // deck and forecastle, drawn apart on the sheet, laid over the upper deck at their stations, the plan and the
    // profile cut out in the same columns, everything outside her painted out. A line drawing.
    file: 'hatsutaka-ndl-1941.png',
    // Her centre line, midway between her sides amidships.
    centre: 364,
    profile: { file: 'hatsutaka-ndl-1941-profile.png', waterlineLengthFt: 298.6, deck: 8, waterline: 1250 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  hiyo: {
    // ONI 222-J's "Hayataka (Junyo) class" (June 1945), a line plan cut from the Internet Archive's 300 dpi page
    // scan, levelled by 0.12 degrees and enlarged twofold, pixel for pixel.
    file: 'hiyo-oni-222-j-1945.png',
    // Midway between the two lines the plan prints along the flight deck's middle, rows 352-355 and 380-383.
    centre: 367.5,
    // Cut at the drawing's waterline rule (its scale's 0, row 758), 4.94 pixels to the foot by the scale's 15-foot
    // ticks; the rule is 715 feet long, her length between perpendiculars.
    profile: { file: 'hiyo-oni-222-j-1945-profile.png', waterlineLengthFt: 715, deck: 30, waterline: 758 },
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 12,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 60 },
    levels: [
      { name: 'paper', tone: 190, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'hog-islander': {
    // The US Navy's booklet of general plans of USS Regulus (AK-14), corrected to March 1942, as the Internet Archive
    // has it (ak14bogp1942): its ground flattened, and the plans of her upper decks laid on the main deck at their
    // frames.
    file: 'hog-islander-archive-1942.png',
    // Her centre line, midway between her sides amidships.
    centre: 248,
    profile: { file: 'hog-islander-archive-1942-profile.png', waterlineLengthFt: 391.75, deck: 8, waterline: 692 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'hokoku-maru': {
    // ONI 222-J's plan of the Aikoku Maru class (leaf 152 of the Internet Archive's scans), levelled and enlarged,
    // over ONI 208-J's larger side view of the class (leaf 73), mirrored to lie bow right; everything outside her
    // painted out. A small line plan.
    file: 'hokoku-maru-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 232,
    profile: { file: 'hokoku-maru-oni-222-j-1945-profile.png', waterlineLengthFt: 527, deck: 8, waterline: 655 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  hood: {
    // The plan of her shelter, forecastle and upper decks in M. W. Burgess, Warships To-day (1936), fig. 28 (Wikimedia
    // Commons, public domain in the UK): a line drawing, every column moved so her centre line (midway between her
    // traced sides) is straight on row 270, and everything outside her side painted out. Full size, 4.96 pixels to
    // the foot.
    file: 'hood-commons-1936.png',
    centre: 270,
    // Emoscopes' profile of her in 1921 (Wikimedia Commons, CC BY 2.5), cut at the foot of her boot-topping and
    // enlarged twofold: her waterline there is 2,140 of the 2,160 pixels of her 860 feet 7 inches overall.
    profile: { file: 'hood-commons-1936-profile.png', waterlineLengthFt: 852.6, deck: 30 },
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 60 },
    levels: [
      { name: 'paper', tone: 190, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  hosho: {
    // SnowCloudInSummer's drawing of her in 1939 (Wikimedia Commons, CC BY-SA 3.0), in flat colours outlined in
    // black: the planked flight deck's tan and its seams, and the steel's grey, each read as a tone of its own.
    file: 'hosho-commons-1939.png',
    // Midway between her sides' outlines forward, rows 232 and 289 of the drawing, enlarged fivefold.
    centre: 414.5,
    profile: { file: 'hosho-commons-1939-profile.png', waterlineLengthFt: 545.4, deck: 30 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[202, 169, 126], 200],
      [[168, 168, 172], 200],
      [[162, 162, 166], 150],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 185, side: 'above', minArea: 200 },
      { name: 'steel', tone: 130, side: 'above', minArea: 120 },
      { name: 'dark', tone: 115, side: 'below', minArea: 60 },
    ],
  },
  // ONI 201's Illustrious class card, as printed for FM 30-50 (Office of Naval Intelligence, on Wikimedia Commons,
  // public domain): a small line plan, enlarged sixfold, and a shaded side view.
  'i-400': {
    // The US Naval Technical Mission to Japan's deck plan and outboard profile of I-400 (report S-01-7, January 1946):
    // turned bow right, levelled and enlarged twofold, specks taken out and everything outside her painted out. A line
    // drawing.
    file: 'i-400-navtechjap-1946.png',
    // Her centre line, midway between her sides amidships.
    centre: 350,
    profile: { file: 'i-400-navtechjap-1946-profile.png', waterlineLengthFt: 400.3, deck: 8, waterline: 605 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  illustrious: {
    file: 'illustrious-commons-1943.png',
    profile: { file: 'illustrious-commons-1943-profile.png', waterlineLengthFt: 710, deck: 30 },
    blur: 2,
    paper: 200,
    tolerance: 0.8,
    spars: 9,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 200 },
      { name: 'solid', tone: 100, side: 'below', minArea: 200 },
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
    // The US Navy's drawing of the class on Wikimedia Commons (public domain), a line drawing in black on white with
    // the turrets and mounts printed solid, enlarged twofold.
    file: 'iowa-commons-1944.png',
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  ise: {
    file: 'ise-oni-41-42.jpg',
    profile: { file: 'ise-oni-41-42-profile.jpg', heights: [135, 120, 105, 90, 75, 60, 45, 30, 15], clear: [0, 660], deck: 26 },
    blur: 2,
    booms: 9,
    faces: { blur: 2, tolerance: 8, merge: 4, sharp: 10, minArea: 300 },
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
    // Alexpl's drawing of Ise as of 1944 (Wikimedia Commons, CC BY-SA 3.0), shaded in grey and the planking's tan,
    // enlarged fourfold. Its side view's waterline is the drawing's blue line, and its length along it, 904 of the
    // drawing's pixels, is 697 feet by the drawing's 219-metre scale.
    file: 'ise-hybrid-commons-1944.png',
    // Her centre line: the middle of the hull, row 89 of the drawing, at every station.
    centre: 357.5,
    profile: { file: 'ise-hybrid-commons-1944-profile.png', waterlineLengthFt: 697, deck: 20 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 150, side: 'above', minArea: 200 },
      { name: 'steel', tone: 100, side: 'above', minArea: 120 },
      { name: 'dark', tone: 85, side: 'below', minArea: 60 },
    ],
  },
  // A small line drawing, enlarged fourfold so its lines are wide enough to follow.
  'japanese-cargo-liner': {
    // ONI 208-J's plan of the Nagara Maru class, cut from the Internet Archive's page scan (leaf 160), levelled,
    // enlarged threefold and turned bow right, everything outside her painted out.
    file: 'japanese-cargo-liner-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 206,
    profile: { file: 'japanese-cargo-liner-oni-208-j-1945-profile.png', waterlineLengthFt: 470, deck: 8, waterline: 677 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'japanese-freighter': {
    // ONI 208-J's plan of the Bordeaux Maru class, cut from the Internet Archive's page scan (leaf 245), levelled,
    // enlarged threefold and turned bow right, everything outside her painted out.
    file: 'japanese-freighter-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 194,
    profile: { file: 'japanese-freighter-oni-208-j-1945-profile.png', waterlineLengthFt: 424, deck: 8, waterline: 584 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'japanese-small-freighter': {
    // The plan of the type D ship in Supplement 3 of ONI 208-J (1945), cut from the Internet Archive's page scan (leaf
    // 10), levelled, enlarged threefold and turned bow right, everything outside her painted out.
    file: 'japanese-small-freighter-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 190,
    profile: { file: 'japanese-small-freighter-oni-208-j-1945-profile.png', waterlineLengthFt: 295, deck: 8, waterline: 704 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'japanese-tanker': {
    // ONI 208-J's plan of the San Clemente Maru class, cut from the Internet Archive's page scan (leaf 329), levelled,
    // enlarged threefold and turned bow right, everything outside her painted out.
    file: 'japanese-tanker-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 210,
    profile: { file: 'japanese-tanker-oni-208-j-1945-profile.png', waterlineLengthFt: 453, deck: 8, waterline: 561 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'japanese-transport': {
    // ONI 208-J's plan of the Kamogawa Maru class, cut from the Internet Archive's page scan (leaf 148), levelled,
    // enlarged threefold and turned bow right, everything outside her painted out.
    file: 'japanese-transport-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 207,
    profile: { file: 'japanese-transport-oni-208-j-1945-profile.png', waterlineLengthFt: 456, deck: 8, waterline: 646 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  java: {
    // The Navy's "Hr.Ms. Java en Sumatra, Algemeen plan (na verbouwing)", 1:200 (Nationaal Archief 4.MST inv. 3529,
    // public domain): her top view after her refit of the 1930s, cut from the 5,000-pixel scan as it is, level, outside
    // her outline painted out. A line drawing.
    file: 'java-nlna-1937.png',
    centre: 400,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // The class's Booklet of General Plans of 1944: the main deck, with the superstructure deck and bridges laid over
  // it by the frames.
  'john-c-butler': {
    file: 'john-c-butler-archive-1944.png',
    centre: 173,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  junsen: {
    // ONI 222-J's sheet of the I-1 class, in its war loss section (June 1945), a small line plan cut from the Internet
    // Archive's 300 dpi page scan (leaf 150), its paper stretched to white and enlarged threefold, everything outside
    // her painted out.
    file: 'junsen-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 189,
    profile: { file: 'junsen-oni-222-j-1945-profile.png', waterlineLengthFt: 319.9, deck: 8, waterline: 251 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // K X's builder's plan from above, joined from the archive's three photographs by the lines they share, in
  // register by points along its centre line. Heights are read by hand off the outside view.
  'k-viii': {
    file: 'k-viii-nlna-1924.png',
    centre: 135,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // K XIII's builder's plan from above, joined from the archive's three photographs by the lines they share, in
  // register by points along its centre line. Heights are read by hand off the outside view.
  'k-xi': {
    file: 'k-xi-nlna-1925.png',
    centre: 135,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // K XIV, K XV and K XVI's builder's plan from above, joined from the archive's three photographs by the lines they
  // share, in register by four points on its centre line, which bends a little in the scans. Heights are read by
  // hand off the side view.
  'k-xiv': {
    file: 'k-xiv-nlna-1932.png',
    centre: 134,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  kaichu: {
    // ONI 222-J's "RO-35 class" page (printed page 90) (June 1945), a line plan cut from the Internet Archive's 300 dpi page scan, its paper's tone
    // stretched to white, enlarged twofold and turned 0.05 degrees so her centre line lies level. Bow to the right.
    file: 'kaichu-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 137,
    // Cut in the plan's columns; its waterline is the drawing's lower edge (row 237), and she is drawn to the plan's
    // scale, her length over all her class's.
    profile: { file: 'kaichu-oni-222-j-1945-profile.png', waterlineLengthFt: 257, deck: 5, waterline: 237 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  kaidai: {
    // ONI 222-J's "I-161 class" page (printed page 83) (June 1945), a line plan cut from the Internet Archive's 300 dpi page scan, its paper's tone
    // stretched to white, enlarged twofold and turned 0.11 degrees so her centre line lies level. Bow to the right.
    file: 'kaidai-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 136,
    // Cut in the plan's columns; its waterline is the drawing's lower edge (row 210), and she is drawn to the plan's
    // scale, her length over all her class's.
    profile: { file: 'kaidai-oni-222-j-1945-profile.png', waterlineLengthFt: 341.6, deck: 5, waterline: 210 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  kaga: {
    // A photograph, not a drawing: Commons "Kaga Reconstruction overhead.jpg" (public domain), corrected to a true
    // overhead and scaled to her flight deck's recorded 248.55 by 30.48 metres, the sea painted out to paper
    // (art/plans/README.md, her row). The flight deck's middle dashed line is row 360.
    file: 'kaga-photo-1936.png',
    centre: 360,
    blur: 1,
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 170, side: 'above', minArea: 400 },
      { name: 'dark', tone: 130, side: 'below', minArea: 200 },
    ],
  },
  kagero: {
    // The Imperial Navy's general arrangement of Kagero (1/100, ND-50-1010.2, NavTechJap Encl. 216), as the National
    // Diet Library's microfilm has it (CPD-1 reel R05, frame 274; public domain): its forecastle deck plan laid on its
    // upper deck plan in register (forward of the forecastle's break the forecastle deck plan alone, aft of it both,
    // the upper deck plan's lines lighter), levelled on her centre line, everything outside her hull painted out, at
    // half the film's size. A line drawing.
    file: 'kagero-ndl-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 190,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'kamikawa-maru': {
    // ONI 208-J's plan of the Hirokawa Maru class, cut from the Internet Archive's page scan (leaf 108), levelled,
    // enlarged threefold and turned bow right, everything outside her painted out.
    file: 'kamikawa-maru-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 230,
    profile: { file: 'kamikawa-maru-oni-208-j-1945-profile.png', waterlineLengthFt: 508, deck: 8, waterline: 676 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  kamikaze: {
    // The Navy Technical Department's general arrangement of the Kamikaze class (1/192), as the National Diet
    // Library's microfilm has it (pid 14054474, frame 263; public domain): turned dark on white, levelled, the upper
    // plan and the profile cut out in the same columns, everything outside her painted out. A line drawing.
    file: 'kamikaze-ndl-1935.png',
    // Her centre line, midway between her sides amidships.
    centre: 367,
    profile: { file: 'kamikaze-ndl-1935-profile.png', waterlineLengthFt: 336.5, deck: 8, waterline: 1088 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // USS Cuyama's general plans, corrected to suit the ship in 1944: her main deck (sheet 5), with the poop and
  // forecastle, the top of the superstructure, the bridges and the gun platforms (sheet 4) laid over it. Heights are
  // read by hand off the outboard profile (sheet 2).
  kanawha: {
    file: 'kanawha-archive-1944.png',
    centre: 192,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // HMAS Manoora's conversion to an armed merchant cruiser: her shelter deck, with the decks above it laid over one
  // another by her ends and the houses and hatches they share.
  kanimbla: {
    file: 'kanimbla-naa-1938.png',
    centre: 216,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  katori: {
    file: 'katori-oni-41-42.jpg',
    profile: { file: 'katori-oni-41-42-profile.jpg', heights: [90, 75, 60, 45, 30], clear: [150, 900], deck: 26 },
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
  'kawasaki-tanker': {
    // ONI 208-J's plan of the Genyo Maru class, cut from the Internet Archive's page scan (leaf 322), levelled,
    // enlarged threefold and turned bow right, everything outside her painted out. The page prints the plan as a
    // mirror image, by its own photographs, and it is turned back.
    file: 'kawasaki-tanker-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 229,
    profile: { file: 'kawasaki-tanker-oni-208-j-1945-profile.png', waterlineLengthFt: 525, deck: 8, waterline: 564 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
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
    // The side view has no ruled heights: its waterline is the foot of her dark side, and its scale her 740 feet
    // on the waterline.
    profile: { file: 'king-george-v-fm-30-50-1943-profile.jpg', waterlineLengthFt: 740, deck: 22 },
    // Her centre line, halfway between her paired guns and fittings: the plan is printed a little askew, the line
    // running from row 191 at the stern to 196 at the stem, and its port edge is cut off amidships, which would
    // throw a fit through the hull to port.
    centre: 193.6,
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  kiraisen: {
    // ONI 222-J's sheet of the I-121 class (June 1945), a small line plan cut from the Internet Archive's 300 dpi page
    // scan (leaf 118), its paper stretched to white and enlarged twofold, everything outside her painted out.
    file: 'kiraisen-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 190,
    profile: { file: 'kiraisen-oni-222-j-1945-profile.png', waterlineLengthFt: 279.5, deck: 8, waterline: 289 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  kongo: {
    // Alexpl's drawing of Kongo as of 1944 (Wikimedia Commons, CC BY 3.0): a shaded plan and side view at 15.19
    // pixels to the metre, her decks' planking tan, the steel grey.
    file: 'kongo-commons-1944.png',
    profile: { file: 'kongo-commons-1944-profile.png', waterlineLengthFt: 714, deck: 30 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 200 },
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'planking', tone: 140, side: 'above', minArea: 100 },
      { name: 'steel', tone: 90, side: 'above', minArea: 200 },
      { name: 'black', tone: 60, side: 'below', minArea: 60 },
    ],
  },  'kongo-1942': {
    file: 'kongo-1942-oni-41-42.jpg',
    profile: { file: 'kongo-1942-oni-41-42-profile.jpg', heights: [135, 120, 105, 90, 75, 60, 45, 30], clear: [150, 900], deck: 26 },
    blur: 2,
    booms: 9,
    faces: { blur: 2, tolerance: 8, merge: 4, sharp: 10, minArea: 300 },
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  'kongo-maru': {
    // ONI 208-J's plan of the Kasii Maru class, cut from the Internet Archive's page scan (leaf 111), levelled,
    // enlarged threefold and turned bow right, everything outside her painted out.
    file: 'kongo-maru-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 212,
    profile: { file: 'kongo-maru-oni-208-j-1945-profile.png', waterlineLengthFt: 477, deck: 8, waterline: 678 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  kuma: {
    file: 'kuma-oni-41-42.jpg',
    profile: { file: 'kuma-oni-41-42-profile.jpg', heights: [120, 105, 90, 75, 60, 45, 30], clear: [150, 900], deck: 26 },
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

  // Three blueprints of USS Sandpiper's booklet laid together: her main deck, the superstructure deck over it and
  // the pilot house over that, turned to dark lines on white. Heights are read by hand off the outboard profile.
  lapwing: {
    file: 'lapwing-archive-1937.png',
    centre: 242,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
  // The "Devonshire class — Norfolk class" sheet of the 1943 FM 30-50: a line plan enlarged threefold, and a solid
  // side view at the sheet's own scale with no ruled heights, cut with the heavy rule under her left in; its scale
  // is her 624 feet on the waterline, which the sheet gives.
  // The Maritime Commission's capacity plan of the EC2-S-C1 design (David F. Barry, Oregon Shipbuilding, 1941): its
  // upper deck plan, a line drawing in faint pencil, cut from the sheet, its tones stretched and the paper flattened,
  // at half the scan's size (about 7.2 pixels to the foot), outside her deck edge painted out. Bow to the right.
  'liberty-ship': {
    file: 'liberty-ship-archive-1941.png',
    // Her centre line, which the plan draws, lies level.
    centre: 214,
    blur: 1,
    paper: 240,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  london: {
    file: 'london-fm-30-50-1943.png',
    profile: { file: 'london-fm-30-50-1943-profile.png', waterlineLengthFt: 624, deck: 22 },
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
  matsu: {
    // SnowCloudInSummer's drawing of Take as of June 1944 (Wikimedia Commons, CC BY-SA 3.0), in flat colours outlined
    // in black: the steel's grey, the brown linoleum, the light tan of rafts and gun tops, the dark grey fittings.
    file: 'matsu-commons-1944.png',
    // Midway between her sides' outlines amidships, enlarged eightfold.
    centre: 195.5,
    profile: { file: 'matsu-commons-1944-profile.png', waterlineLengthFt: 324.0, deck: 20 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[220, 171, 131], 210],
      [[168, 168, 172], 170],
      [[136, 89, 50], 120],
      [[46, 46, 47], 60],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'light', tone: 190, side: 'above', minArea: 120 },
      { name: 'steel', tone: 150, side: 'above', minArea: 120 },
      { name: 'dark', tone: 130, side: 'below', minArea: 60 },
    ],
  },
  maya: {
    // ONI 41-42's sheet of Chokai and Maya (page 125), unmodernised, cut and read as Takao's.
    file: 'maya-oni-41-42.jpg',
    // The side view cut to the plan's columns (her stern at column 49 of both), the sheet's figures painted out.
    profile: { file: 'maya-oni-41-42-profile.jpg', heights: [120, 105, 90, 75, 60, 45, 30], clear: [150, 900], deck: 26 },
    blur: 2,
    booms: 9,
    faces: { blur: 2, tolerance: 8, merge: 4, sharp: 10, minArea: 300 },
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  minekaze: {
    // The Navy Technical Department's general arrangement of the Minekaze class (1/192), as the National Diet
    // Library's microfilm has it (pid 14054474, frame 265; public domain): turned dark on white, levelled, the upper
    // plan and the profile cut out in the same columns, everything outside her painted out. A line drawing.
    file: 'minekaze-ndl-1935.png',
    // Her centre line, midway between her sides amidships.
    centre: 357,
    profile: { file: 'minekaze-ndl-1935-profile.png', waterlineLengthFt: 336.5, deck: 8, waterline: 1060 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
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
    booms: 9,
    faces: { blur: 2, tolerance: 8, merge: 4, sharp: 10, minArea: 300 },
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  'mogami-aircraft-cruiser': {
    // Alexpl's drawing of her sister Suzuya in 1944 (Wikimedia Commons, CC BY-SA 3.0), enlarged fourfold: shaded
    // colour with its edges drawn in black. The planked deck's browns are read as a tone of their own above the
    // steel's greys, which are as bright.
    file: 'mogami-aircraft-cruiser-commons-1944.png',
    // Level, and symmetrical about row 65 of the drawing (row 262 enlarged).
    centre: 262,
    // Her waterline in the side view as the tracer finds its ends, 3,124 pixels, at the drawing's scale (794 pixels
    // to its 201 metres before enlarging, 4.816 to the foot after).
    profile: { file: 'mogami-aircraft-cruiser-commons-1944-profile.png', waterlineLengthFt: 648.7, deck: 30 },
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    blur: 1,
    booms: 6,
    colours: [
      [[147, 117, 108], 200],
      [[160, 130, 121], 200],
      [[137, 110, 102], 200],
      [[128, 102, 96], 200],
      // The seams between its planks.
      [[120, 96, 90], 200],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 185, side: 'above', minArea: 200 },
      { name: 'steel', tone: 110, side: 'above', minArea: 120 },
      { name: 'dark', tone: 80, side: 'below', minArea: 60 },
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
    // ONI 41-42's "Nachi class" sheet (page 113), cut and read as Takao's.
    file: 'myoko-oni-41-42.jpg',
    // The side view cut to the plan's columns (her stern at column 51 of both), the sheet's figures painted out.
    profile: { file: 'myoko-oni-41-42-profile.jpg', heights: [120, 105, 90, 75, 60, 45, 30], clear: [150, 900], deck: 26 },
    blur: 2,
    booms: 9,
    faces: { blur: 2, tolerance: 8, merge: 4, sharp: 10, minArea: 300 },
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  // HMAS Nepal as fitted, 1942: her upper deck, with her forecastle deck, signal deck, bridge and gun platforms laid
  // over it by the guns' centres and the break of the forecastle.
  'n-class': {
    file: 'n-class-naa-1942.png',
    centre: 168,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
    // The Second Demobilization Bureau's "Japanese Naval Vessels at the End of War" (1947), page 1 (NDL, Public
    // Domain Mark): a pen line drawing, its mounts drawn as symbols, the page turned 1.58 degrees to lie level and
    // its tones stretched. Her casemate guns poke out over her side, which `spars` takes off the hull.
    file: 'nagato-ndl-1947.png',
    // Level, her ends both on row 347.
    centre: 347,
    // Her waterline in the side view as the tracer finds its ends, at the plan's scale (3,330 pixels to her 738 feet
    // overall, 4.51 to the foot); the sheet gives 221.07 metres (725 feet) on the waterline.
    profile: { file: 'nagato-ndl-1947-profile.png', waterlineLengthFt: 727, deck: 20 },
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'nagato-1942': {
    // The same sheet and settings as Nagato's (above): her fit before the light guns of 1943-44.
    file: 'nagato-1942-ndl-1947.png',
    centre: 347,
    profile: { file: 'nagato-1942-ndl-1947-profile.png', waterlineLengthFt: 727, deck: 20 },
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  nelson: {
    // Emoscopes' (Andrew Arthur's) drawing of her as in 1931 (Wikimedia Commons, CC BY 2.5), in flat colours with
    // black outlines: the planked decks' yellow and the steel's grey each read as a tone of their own, the grey
    // set near the yellow so that the round grey ventilators in rows on her decks are not read as a funnel's grating.
    file: 'nelson-commons-1931.png',
    // Halfway between her sides at their widest, rows 12 and 601 of the cut plan.
    centre: 306,
    // Its waterline (the boot-topping's foot) is 1,948 of the plan's 1,960 pixels for her 710 feet 3 inches overall.
    profile: { file: 'nelson-commons-1931-profile.png', waterlineLengthFt: 706, deck: 30 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[255, 204, 102], 200],
      [[150, 160, 165], 184],
      [[147, 147, 147], 184],
      [[0, 0, 0], 40],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 192, side: 'above', minArea: 200 },
      { name: 'steel', tone: 130, side: 'above', minArea: 120 },
      { name: 'dark', tone: 115, side: 'below', minArea: 60 },
    ],
  },
  // Nelson in 1942: the same drawing and settings as hers (above), copied under the fit's name; her wartime
  // additions are placed in her record from ONI 201's sheet and photographs, each marked as a departure.
  'nelson-1942': {
    // Emoscopes' (Andrew Arthur's) drawing of her as in 1931 (Wikimedia Commons, CC BY 2.5), in flat colours with
    // black outlines: the planked decks' yellow and the steel's grey each read as a tone of their own, the grey
    // set near the yellow so that the round grey ventilators in rows on her decks are not read as a funnel's grating.
    file: 'nelson-1942-commons-1931.png',
    // Halfway between her sides at their widest, rows 12 and 601 of the cut plan.
    centre: 306,
    // Its waterline (the boot-topping's foot) is 1,948 of the plan's 1,960 pixels for her 710 feet 3 inches overall.
    profile: { file: 'nelson-1942-commons-1931-profile.png', waterlineLengthFt: 706, deck: 30 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[255, 204, 102], 200],
      [[150, 160, 165], 184],
      [[147, 147, 147], 184],
      [[0, 0, 0], 40],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 192, side: 'above', minArea: 200 },
      { name: 'steel', tone: 130, side: 'above', minArea: 120 },
      { name: 'dark', tone: 115, side: 'below', minArea: 60 },
    ],
  },
  // Nelson in 1945: the same drawing and settings as hers (above), copied under the fit's name; her refit of
  // 1944-45 is placed in her record from her written record and photographs, each marked as a departure.
  'nelson-1945': {
    // Emoscopes' (Andrew Arthur's) drawing of her as in 1931 (Wikimedia Commons, CC BY 2.5), in flat colours with
    // black outlines: the planked decks' yellow and the steel's grey each read as a tone of their own, the grey
    // set near the yellow so that the round grey ventilators in rows on her decks are not read as a funnel's grating.
    file: 'nelson-1945-commons-1931.png',
    // Halfway between her sides at their widest, rows 12 and 601 of the cut plan.
    centre: 306,
    // Its waterline (the boot-topping's foot) is 1,948 of the plan's 1,960 pixels for her 710 feet 3 inches overall.
    profile: { file: 'nelson-1945-commons-1931-profile.png', waterlineLengthFt: 706, deck: 30 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[255, 204, 102], 200],
      [[150, 160, 165], 184],
      [[147, 147, 147], 184],
      [[0, 0, 0], 40],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 192, side: 'above', minArea: 200 },
      { name: 'steel', tone: 130, side: 'above', minArea: 120 },
      { name: 'dark', tone: 115, side: 'below', minArea: 60 },
    ],
  },
  nevada: {
    file: 'nevada-commons-1941.png',
    // The centre line the plans print, level across the sheet.
    centre: 420,
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // The Bureau of Ships' camouflage design for Nevada as rebuilt, Measure 31a Design 6B (1944; photo 19-N-73630, on
  // Wikimedia Commons, public domain): a clean line plan, and a side view in dazzle, each enlarged fourfold.
  'nevada-rebuilt': {
    file: 'nevada-rebuilt-commons-1944.png',
    profile: { file: 'nevada-rebuilt-commons-1944-profile.png', waterlineLengthFt: 575, deck: 20, waterline: 840 },
    centre: 402,
    blur: 2,
    paper: 200,
    tolerance: 0.8,
    spars: 8,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 200 },
      { name: 'solid', tone: 110, side: 'below', minArea: 200 },
    ],
  },
  'new-mexico': {
    file: 'new-mexico-fm-30-50.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 60 },
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'new-orleans': {
    // Vincennes's upper deck plan of her booklet of general plans (1942), with Tuscaloosa's main deck aft of the
    // hangar set in register by frame numbers (`art/plans/README.md`); the centre line the plans print.
    file: 'new-orleans-archive-1942.png',
    centre: 380,
    blur: 1,
    paper: 180,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 60 },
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
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 20 },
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
  // O 20's plan from above by the design office, joined from the archive's three photographs by the lines they
  // share, in register by points along its centre line. Heights are read by hand off the outside view.
  'o-19': {
    file: 'o-19-nlna-1937.png',
    centre: 139,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  okinoshima: {
    // ONI 41-42's Okinoshima sheet (June 1943; public domain), page 246 of the Internet Archive's 600 dpi scans: the
    // plan and the side view cut out in the same columns, the side view levelled, everything outside her painted out.
    // A shaded plan.
    file: 'okinoshima-oni-41-42-1943.png',
    // Her centre line, midway between her sides amidships.
    centre: 238,
    profile: { file: 'okinoshima-oni-41-42-1943-profile.png', waterlineLengthFt: 405, deck: 8, waterline: 860 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  omaha: {
    // Omaha's booklet of general plans of 1943 (Internet Archive, public domain): the upper deck plan, with the
    // main deck plan's stern aft of the after gun platform, in register by the bows and the stacks, each inverted
    // from the blueprint, reduced to 0.45 (about 8.4 pixels to the foot), the paper flattened.
    file: 'omaha-archive-1943.png',
    centre: 400,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  otori: {
    // The Navy Technical Department's general arrangement of the Otori class (1/200), as the National Diet Library's
    // microfilm has it (pid 14054474, frame 271; public domain): turned dark on white, levelled, the upper plan and
    // the profile cut out in the same columns, everything outside her painted out. A line drawing.
    file: 'otori-ndl-1937.png',
    // Her centre line, midway between her sides amidships.
    centre: 356,
    profile: { file: 'otori-ndl-1937-profile.png', waterlineLengthFt: 290.4, deck: 8, waterline: 1078 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'oyodo-1944': {
    // NH 86298 (Naval History and Heritage Command, on Wikimedia Commons; public domain): a line drawing of her plan
    // and profile in her fit of 1944 (the short catapult, twelve triple 25 mm). The photograph turned 0.33 degrees level, the plan and the profile cut to the same
    // columns, the bow-on view drawn over her stern in the profile painted out. Full size.
    file: 'oyodo-1944-commons-1944.png',
    // Her centre line, midway between her sides along her length.
    centre: 263,
    blur: 1,
    paper: 150,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 150, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // USS Rapidan's booklet of general plans, 1945: her main deck, with the poop, cargo, upper and forecastle decks
  // (sheet 6), the boat deck, the bridges and the gun platforms (sheet 5) laid over it. Heights are read by hand off
  // the outboard profile (sheet 3).
  patoka: {
    file: 'patoka-archive-1945.png',
    centre: 192,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // Arizona's booklet of general plans, after her 1929-31 modernisation (NARA, public domain): the main, upper and
  // superstructure deck plans laid over one another in register, a line drawing at about 7.3 pixels to a foot. Its
  // side view draws her below the waterline too, with no rule under her, so heights are read from it by hand.
  pennsylvania: {
    file: 'pennsylvania-commons-1941.png',
    // The centre line the plans print, level across the sheet.
    centre: 503,
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'pennsylvania-1943': {
    // The Bureau of Ships' camouflage base drawing of her of about 1943 (Wikimedia Commons, public domain), a line
    // drawing in black on white, enlarged fourfold: her fit from 1943 (`FITS`).
    file: 'pennsylvania-1943-commons-1943.png',
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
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
  // Perth's general arrangement as fitted, June 1939 (National Archives of Australia, MP551/1, 137/3P and 137/4P; the
  // Internet Archive's copy, d29ga1939): the forecastle deck sheet forward of the forecastle's break and over the
  // after superstructure, the upper deck sheet (enlarged 1.2 into register) aft of the break; paper made white, each
  // sheet's centre line set on row 250, everything outside her hull's line painted out and the line drawn over. Her
  // profile (137/1P) draws her below the waterline too: heights are read by hand.
  perth: {
    file: 'perth-naa-1939.png',
    centre: 250,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 60 },
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 110, side: 'below', minArea: 60 },
    ],
  },
  // The main deck of USS Porpoise's booklet of general plans as corrected to 9 August 1944 (sheet 5): a line drawing
  // on tracing cloth, everything outside her hull (the guards of her propellers) painted out, her hull's line drawn
  // over. Heights are read by hand off the outboard profile (sheet 3).
  porpoise: {
    file: 'porpoise-archive-1944.png',
    centre: 123,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
    // The main deck plan of Indianapolis's booklet of general plans (1945), a line drawing on white, reduced to 0.4:
    // her deck edge from stern to stem.
    file: 'portland-archive-1945.png',
    // The centre line the plan prints.
    centre: 400,
    blur: 2,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'prinz-eugen': {
    // ONI 204, "German Naval Vessels" (Division of Naval Intelligence, August 1942), her sheet as Wikimedia Commons
    // scans it (public domain): a shaded plan, lit from above, and a shaded side view at the plan's scale with its
    // heights ruled every 15 feet, cut from the page as printed and doubled pixel for pixel (about 4.8 pixels to the
    // foot), so the ruled lines lie far enough apart for the tracer to find.
    file: 'prinz-eugen-oni-204-1942.png',
    profile: { file: 'prinz-eugen-oni-204-1942-profile.png', heights: [150, 135, 120, 105, 90, 75, 60, 45, 30], clear: [2800, 3280], deck: 26 },
    blur: 1,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 40 },
    paper: 245,
    tolerance: 0.6,
    levels: [
      { name: 'bright', tone: 200, side: 'above', minArea: 30 },
      { name: 'lit', tone: 150, side: 'above', minArea: 60 },
      { name: 'shadow', tone: 80, side: 'below', minArea: 30 },
    ],
  },
  ranger: {
    // Ranger's booklet of general plans (Norfolk Navy Yard, 24 July 1944; the Internet Archive, public domain): the
    // flight deck plate, with the gallery deck's plate outboard of it, the forecastle's at the bow and the main deck's
    // at the stern, laid in register by their frame ticks and reduced to a quarter. A line drawing in black on white.
    file: 'ranger-archive-1944.png',
    // The centre line the plates print.
    centre: 288,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 60 },
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  renown: {
    file: 'renown-fm-30-50-1943.jpg',
    // No ruled heights: the waterline is the foot of her dark side, the scale her 787 feet 9 inches along it.
    profile: { file: 'renown-fm-30-50-1943-profile.jpg', waterlineLengthFt: 787.75, deck: 22 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  revenge: {
    // Emoscopes' (Andrew Arthur's) drawing of Revenge as in 1918 (Wikimedia Commons, CC BY 2.5), in flat colours with
    // black outlines, read as Nelson's is.
    file: 'revenge-commons-1918.png',
    // Halfway between her sides at their widest, rows 12 and 477 of the cut plan.
    centre: 244,
    // Its waterline (the boot-topping's foot) is 1,570 pixels against the plan's 1,564 for her 620 feet 7 inches
    // overall, the stem raking forward under the forecastle's edge.
    profile: { file: 'revenge-commons-1918-profile.png', waterlineLengthFt: 623, deck: 20 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[255, 204, 102], 200],
      [[150, 160, 165], 184],
      [[0, 0, 0], 40],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 192, side: 'above', minArea: 200 },
      { name: 'steel', tone: 130, side: 'above', minArea: 120 },
      { name: 'dark', tone: 115, side: 'below', minArea: 60 },
    ],
  },
  'ro-100': {
    // ONI 222-J's sheet of the RO-100 class (June 1945), a small line plan cut from the Internet Archive's 300 dpi
    // page scan (leaf 114), its paper stretched to white and enlarged twofold, everything outside her painted out.
    file: 'ro-100-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 190,
    profile: { file: 'ro-100-oni-222-j-1945-profile.png', waterlineLengthFt: 199.8, deck: 8, waterline: 405 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // USS Rudderow's Booklet of General Plans: her main deck, with the superstructure deck and navigating bridge laid
  // over it by the frames.
  rudderow: {
    file: 'rudderow-archive-1943.png',
    centre: 172,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  ryuho: {
    // Plate VII of the Naval Technical Mission to Japan's report S-06-1 (December 1945): a line drawing of her
    // flight deck's outline, her lifts and two sponsons, its two scanned halves joined on the drawing's own lines and
    // the damage plotted on it painted out. The middle of the deck's parallel edges, level, and the plate's centre
    // line marks at either end.
    file: 'ryuho-navtechjap-1945.png',
    centre: 265,
    // Her length overall of 707.5 feet is 2,663 pixels of the side view, and her waterline (the plate's marks, row
    // 331) 2,616 of them: 695 feet, given as 699.5 so that the tracer's ends, taken a few rows above it, make her 707.5.
    profile: { file: 'ryuho-navtechjap-1945-profile.png', waterlineLengthFt: 699.5, deck: 40, waterline: 331 },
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
    // ONI 41-42's sheet of November 1942 at 600 dots to the inch. The side view is turned a third of a degree level
    // (the scan is askew, its rules lower at the bow) and its height figures and frame painted out; its rules are
    // read in the margin ahead of her, where they are evenly spaced. The plan is turned half a degree level by its
    // three painted deck stripes, which run straight along her.
    file: 'ryujo-oni-41-42.jpg',
    // The middle of the flight deck's middle stripe, midway between the outer two.
    centre: 512.7,
    profile: { file: 'ryujo-oni-41-42-profile.jpg', heights: [90, 75, 60, 45, 30, 15], clear: [5200, 5390], deck: 26 },
    blur: 2,
    faces: { blur: 2, tolerance: 8, merge: 4, sharp: 10, minArea: 300 },
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  // The superstructure deck of USS S-21's booklet of general plans of 1941 (sheet 4): a blue line drawing on stained
  // cloth, everything outside her hull (the stern planes and propellers) painted out and her hull's line, broken and
  // faint on the sheet, drawn over. Heights are read by hand off the outboard profile (sheet 2).
  's-class-submarine': {
    file: 's-class-submarine-archive-1941.png',
    centre: 134,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // The main deck of USS Snapper's booklet of general plans of 1945 (sheet 5): a line drawing on white, everything
  // outside her hull (the guard round her stern planes, which her record draws, and the bridge deck drawn apart)
  // painted out, her hull's line drawn over. Heights are read by hand off the outboard profile (sheet 3).
  salmon: {
    file: 'salmon-archive-1945.png',
    centre: 130,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // The main deck of USS Spearfish's booklet of general plans as corrected in 1944 (sheet 3), the bridge deck drawn
  // over it: a line drawing on white, everything outside her hull (her bow planes, drawn rigged out, and her screws)
  // painted out, her hull's line drawn over. Heights are read by hand off the outboard profile (sheet 4).
  sargo: {
    file: 'sargo-archive-1944.png',
    centre: 133,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  'scharnhorst-battleship': {
    // Alexpl's drawing of Scharnhorst as of 1943 (Wikimedia Commons, CC BY 2.5): shaded colour, every edge drawn in
    // black, her planking olive and her steel grey, at 15.05 pixels to the metre; read by brightness, as Fuso's is.
    file: 'scharnhorst-battleship-commons-1943.png',
    // Level, and symmetrical about row 257 of the cut plan (from 192 to 322 at 100 pixels from her stern).
    centre: 257,
    // Her side view cut at the foot of her black boot-topping (row 828), in the plan's columns.
    profile: { file: 'scharnhorst-battleship-commons-1943-profile.png', waterlineLengthFt: 738, deck: 20, waterline: 828 },
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    blur: 1,
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 150, side: 'above', minArea: 200 },
      { name: 'steel', tone: 60, side: 'above', minArea: 200 },
      { name: 'dark', tone: 40, side: 'below', minArea: 60 },
    ],
  },
  // HMS Stuart as fitted: her upper deck, with the forecastle deck, both bridges and the after gun platform laid
  // over it by the guns' supports, her ends and the side view. Heights are read by hand off the profile, floated at
  // 12 feet.
  'scott-class': {
    file: 'scott-class-naa-1928.png',
    centre: 142,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
  shimakaze: {
    // The Navy Technical Department's general arrangement of ship No. 125, Shimakaze (1/200), as the National Diet
    // Library's microfilm has it (pid 14054474, frame 251; public domain): turned dark on white, levelled, the
    // forecastle deck and the upper works, drawn in their own row on the sheet, laid over the upper deck at the same
    // stations, the plan and the profile cut out in the same columns, everything outside her painted out. A line
    // drawing.
    file: 'shimakaze-ndl-1941.png',
    // Her centre line, midway between her sides amidships.
    centre: 348,
    profile: { file: 'shimakaze-ndl-1941-profile.png', waterlineLengthFt: 423.3, deck: 8, waterline: 812 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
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
  shinano: {
    // The Imperial Navy's general arrangement of her, sheet 1/4 (1/200), as the National Diet Library's microfilm
    // has it (CPD-1 reel R03, frame 62; public domain): white lines on grey, levelled by 2.86 degrees on its centre
    // line, its background flattened and its tones turned black on white, the folds painted out, halved. A line
    // drawing of the flight deck's outline, the lifts, wires and barricades, and the island's footprint.
    file: 'shinano-ndl-1944.png',
    // The centre line the sheet draws through the lifts, row 2,181 of the levelled frame.
    centre: 320.5,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  shokaku: {
    // SnowCloudInSummer's drawing of her as of October 1942 (Wikimedia Commons, CC BY-SA 3.0), in flat colours:
    // the planked flight deck's tan, the steel's greys and the fittings' darker grey each read as a tone of its own.
    file: 'shokaku-commons-1942.png',
    // The middle of the flight deck's middle white line, rows 488 to 499.
    centre: 494,
    profile: { file: 'shokaku-commons-1942-profile.png', waterlineLengthFt: 820.2, deck: 60 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[202, 169, 126], 200],
      [[155, 155, 155], 140],
      [[165, 165, 169], 160],
      [[168, 168, 172], 160],
      [[98, 100, 105], 100],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 185, side: 'above', minArea: 200 },
      { name: 'steel', tone: 130, side: 'above', minArea: 120 },
      { name: 'dark', tone: 115, side: 'below', minArea: 60 },
    ],
  },
  'shokaku-1941': {
    // SnowCloudInSummer's drawing of Zuikaku as of December 1941 (Wikimedia Commons, CC BY-SA 3.0), the same series
    // and palette as Shokaku's of October 1942, so read with the same settings.
    file: 'shokaku-1941-commons-1941.png',
    // The middle of the flight deck's middle white line, rows 488 to 499.
    centre: 494,
    profile: { file: 'shokaku-1941-commons-1941-profile.png', waterlineLengthFt: 820.2, deck: 60 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[202, 169, 126], 200],
      [[155, 155, 155], 140],
      [[165, 165, 169], 160],
      [[168, 168, 172], 160],
      [[98, 100, 105], 100],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 185, side: 'above', minArea: 200 },
      { name: 'steel', tone: 130, side: 'above', minArea: 120 },
      { name: 'dark', tone: 115, side: 'below', minArea: 60 },
    ],
  },
  soryu: {
    // A photograph, not a drawing: the B-17 print NARA 342-FH-3A40543 (USAF A57576AC) of 4 June 1942, turned into a
    // true overhead by a homography through six points named on her deck (residual 0.3 m), 16 pixels to the metre,
    // the sea painted out round her deck and her tones pressed into 30-200 (art/plans/README.md, her row).
    file: 'soryu-nara-1942.png',
    // Her deck's middle in the rectified photo, the row the homography put her centre line on.
    centre: 352,
    blur: 2,
    paper: 240,
    tolerance: 1,
    levels: [{ name: 'deck', tone: 220, side: 'below', minArea: 4000 }],
  },
  'south-dakota': {
    file: 'south-dakota-fm-30-50-1943.jpg',
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 20 },
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // FM 30-50's "Southampton Class (5 units)" sheet, cut from the page image (1 bit) and the plan enlarged threefold.
  // The side view has no ruled heights: its waterline is the foot of her dark side, its scale her 584 feet on the
  // waterline.
  southampton: {
    file: 'southampton-fm-30-50-1943.png',
    profile: { file: 'southampton-fm-30-50-1943-profile.png', waterlineLengthFt: 584, deck: 22 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 20 },
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'standard-cargo-ship-2a': {
    // The plan of the Type A (Modified) in Supplement 3 of ONI 208-J (1945), cut from the Internet Archive's page scan
    // (leaf 7), levelled, enlarged threefold and turned bow right, everything outside her painted out.
    file: 'standard-cargo-ship-2a-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 294,
    profile: { file: 'standard-cargo-ship-2a-oni-208-j-1945-profile.png', waterlineLengthFt: 449, deck: 8, waterline: 577 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'standard-tanker-2tl': {
    // The plan of the Type TL (Modified) in Supplement 3 of ONI 208-J (1945), cut from the Internet Archive's page
    // scan (leaf 14), levelled, enlarged threefold and turned bow right, everything outside her painted out.
    file: 'standard-tanker-2tl-oni-208-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 274,
    profile: { file: 'standard-tanker-2tl-oni-208-j-1945-profile.png', waterlineLengthFt: 517, deck: 8, waterline: 437 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // HM Submarines Turpin and Thermopylae's as-fitted plan of the outer hull, superstructure and bridge (Chatham, 3
  // November 1944), her casing and bridge, drawn above her hull on the same stations, laid on it: a tinted line
  // drawing, everything outside her hull (the forward hydroplanes, the stern planes' guards) painted out and her
  // hull's line drawn over. Heights are read by hand off the starboard profile.
  't-class-submarine': {
    file: 't-class-submarine-archive-1944.png',
    centre: 145,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  't2-tanker': {
    // The Marinship Corporation's general arrangement of the T2-SE-A2 tankers M.C. hulls 1822 to 1829 (July 1944), as
    // the Internet Archive has it (mc1822ga1944): levelled, its height brought to its length's scale, and its separate
    // deck plans laid on the upper deck at their frames.
    file: 't2-tanker-archive-1944.png',
    // Her centre line, midway between her sides amidships.
    centre: 309,
    profile: { file: 't2-tanker-archive-1944-profile.png', waterlineLengthFt: 523.5, deck: 8, waterline: 744 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  tachibana: {
    // SnowCloudInSummer's drawing of Tachibana as of January 1945 (Wikimedia Commons, CC BY-SA 3.0), in flat colours
    // outlined in black: the steel's grey, the brown linoleum, the light tan of rafts and gun tops, the dark grey fittings.
    file: 'tachibana-commons-1945.png',
    // Midway between her sides' outlines amidships, enlarged eightfold.
    centre: 195.5,
    profile: { file: 'tachibana-commons-1945-profile.png', waterlineLengthFt: 324.0, deck: 20 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[220, 171, 131], 210],
      [[168, 168, 172], 170],
      [[136, 89, 50], 120],
      [[46, 46, 47], 60],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'light', tone: 190, side: 'above', minArea: 120 },
      { name: 'steel', tone: 150, side: 'above', minArea: 120 },
      { name: 'dark', tone: 130, side: 'below', minArea: 60 },
    ],
  },
  // ONI 41-42's weekly insert of 1944 (Naval History and Heritage Command, NH 111667; public domain), a shaded
  // plan and side view: the flight deck printed dark, the hull's ends beyond it light.
  taiho: {
    file: 'taiho-commons-1944.png',
    // The middle of the black bars across her ends (the plan levelled by 0.16 degrees when it was cut).
    centre: 446.3,
    profile: { file: 'taiho-commons-1944-profile.png', waterlineLengthFt: 827, deck: 50 },
    blur: 2,
    paper: 217,
    tolerance: 0.8,
    levels: [
      { name: 'light', tone: 150, side: 'above', minArea: 200 },
      { name: 'lit', tone: 90, side: 'above', minArea: 200 },
      { name: 'dark', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  taiyo: {
    // ONI 222-J's line plan and side view of the Otaka (Taiyo) class, cut from the Internet Archive's page scan (leaf
    // 149), each levelled and enlarged, everything outside her painted out. A small line plan.
    file: 'taiyo-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 458,
    profile: { file: 'taiyo-oni-222-j-1945-profile.png', waterlineLengthFt: 590, deck: 8, waterline: 414 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  takao: {
    file: 'takao-oni-41-42.jpg',
    // The side view cut to the plan's columns (her stern at column 33 of both), the sheet's figures painted out.
    profile: { file: 'takao-oni-41-42-profile.jpg', heights: [120, 105, 90, 75, 60, 45, 30], clear: [150, 900], deck: 26 },
    blur: 2,
    booms: 9,
    faces: { blur: 2, tolerance: 8, merge: 4, sharp: 10, minArea: 300 },
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  // Pocatello's booklet of general plans (a blueprint scan, its red channel taken and levelled so the paper reads
  // white, a quarter size): plate 6 (forecastle deck) forward of the 40 mm sponsons and over the after deckhouse,
  // plate 7 (upper deck) for the quarterdeck aft, registered by their frame numbers; a line drawing with its centre
  // line printed. The side view is plate 3 (outboard profile) at the plan's scale, cut to the plan's columns;
  // it draws her down to the keel, so its waterline is given: her designed mean draught of 12 feet 6 inches above
  // the keel's foot (row 996), and its scale her 297 feet along that row at the booklet's 1/8 inch to the foot.
  tacoma: {
    file: 'tacoma-archive-1944.png',
    profile: { file: 'tacoma-archive-1944-profile.png', waterlineLengthFt: 297, deck: 20, waterline: 880 },
    centre: 249,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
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
  // ONI 54-B's Tennessee class card of November 1943 (Office of Naval Intelligence, on Wikimedia Commons, public
  // domain), the ship as rebuilt: a small line plan and a shaded side view, each enlarged sixfold.
  'tennessee-rebuilt': {
    file: 'tennessee-rebuilt-commons-1943.png',
    profile: { file: 'tennessee-rebuilt-commons-1943-profile.png', waterlineLengthFt: 600, deck: 20 },
    blur: 2,
    paper: 200,
    tolerance: 0.8,
    spars: 9,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 200 },
      { name: 'solid', tone: 100, side: 'below', minArea: 200 },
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
    profile: { file: 'tone-oni-41-42-profile.jpg', heights: [120, 105, 90, 75, 60, 45, 30], clear: [150, 900], deck: 26 },
    blur: 2,
    booms: 9,
    faces: { blur: 2, tolerance: 8, merge: 4, sharp: 10, minArea: 300 },
    paper: 196,
    tolerance: 0.8,
    levels: [
      { name: 'bright', tone: 208, side: 'above', minArea: 60 },
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  tirpitz: {
    // ONI's drawing of Tirpitz of August 1942 (Wikimedia Commons, public domain), a shaded plan and side view,
    // enlarged fourfold. Her record is Bismarck's with her own differences; this tracing is for checking it.
    file: 'tirpitz-oni-1942.png',
    profile: { file: 'tirpitz-oni-1942-profile.png', waterlineLengthFt: 792.6, deck: 30 },
    blur: 2,
    booms: 9,
    paper: 200,
    tolerance: 0.8,
    levels: [
      { name: 'light', tone: 174, side: 'above', minArea: 120 },
      { name: 'lit', tone: 137, side: 'above', minArea: 400 },
      { name: 'shadow', tone: 104, side: 'below', minArea: 200 },
    ],
  },
  // HMCS Haida as fitted, October 1943: her upper deck, with her forecastle deck, after deckhouse top, signal deck,
  // bridge and light guns' platforms laid over it by the guns' centres and the break of the forecastle. Her profile
  // draws no waterline: she is floated at eleven and a half feet.
  'tribal-class': {
    file: 'tribal-class-archive-1943.png',
    centre: 168,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  tromp: {
    // The Nederlandsche Vereenigde Scheepsbouw-Bureaux's "Bak- en tentdek en hooger gelegen dekken", 1:50 (drawing
    // Z116, August 1939; Nationaal Archief 4.MST inv. 3577, public domain), its two photographs joined in register,
    // with the quarterdeck and the waist laid in from the upper deck plan (inv. 3575) in register by her frames; each
    // photograph's centre line straightened, the paper flattened, at 0.44 of the 1:50 sheet, outside her hull
    // painted out. A line drawing.
    file: 'tromp-nlna-1939.png',
    centre: 330,
    blur: 1,
    paper: 240,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'type-c-escort': {
    // ONI 222-J's "Kaibokan No. 1 Class" (June 1945), a line plan cut from the Internet Archive's 300 dpi page scan,
    // levelled by 0.3 degrees and enlarged twofold, pixel for pixel.
    file: 'type-c-escort-oni-222-j-1945.png',
    // Cut at the drawing's waterline (its scale's 0, the foot of her hull, row 680), 10.6 pixels to the foot by the
    // scale's 15-foot ticks; her waterline length is 66 metres.
    profile: { file: 'type-c-escort-oni-222-j-1945-profile.png', waterlineLengthFt: 216.5, deck: 8, waterline: 680 },
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 190, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'type-d-escort': {
    // ONI 222-J's "Kaibokan No. 2 Class" (June 1945), a line plan cut from the Internet Archive's 300 dpi page scan,
    // level as printed, and enlarged twofold, pixel for pixel.
    file: 'type-d-escort-oni-222-j-1945.png',
    // Cut at the drawing's waterline (its scale's 0, the foot of her hull, row 578). The manual took her for 260 feet
    // over all and ruled its heights to that; she was 69.5 metres (228 feet), so her heights are read at the scale of
    // her waterline length of 68 metres, as the drawing's proportions give them.
    profile: { file: 'type-d-escort-oni-222-j-1945-profile.png', waterlineLengthFt: 223, deck: 8, waterline: 578 },
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 190, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'type-b': {
    // ONI 222-J's "I-15 class" page (printed page 79) (June 1945), a line plan cut from the Internet Archive's 300 dpi page scan, its paper's tone
    // stretched to white, enlarged twofold and turned 0.13 degrees so her centre line lies level. Bow to the right.
    file: 'type-b-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 148,
    // Cut in the plan's columns; its waterline is the drawing's lower edge (row 225), and she is drawn to the plan's
    // scale, her length over all her class's.
    profile: { file: 'type-b-oni-222-j-1945-profile.png', waterlineLengthFt: 353.2, deck: 5, waterline: 225 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'type-ixc': {
    // Deschimag's plates 7 and 8 of the Type IXC/40-41 sketchbook ("Bootsplan für Leckwehrdienst", about 1942; the
    // U-boat Archive's photographs, public domain): their horizontal sections, the outer hull at its widest, joined at
    // the bulkhead between the diesel room and the control room, each plate's centre line straightened, the paper's
    // tone stretched to white, outside her hull painted out (the hydroplanes, under water, with it), and her outline
    // drawn over in dark grey where the photograph's line was faint. A line drawing.
    file: 'type-ixc-uba-1942.png',
    centre: 160,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 2,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  'type-l': {
    // ONI 222-J's sheet of the RO-60 class (June 1945), a small line plan cut from the Internet Archive's 300 dpi page
    // scan (leaf 110), its paper stretched to white and enlarged twofold, everything outside her painted out.
    file: 'type-l-oni-222-j-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 190,
    profile: { file: 'type-l-oni-222-j-1945-profile.png', waterlineLengthFt: 257.2, deck: 8, waterline: 316 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  ukuru: {
    // The Imperial Navy's completion drawing of Uku, outboard profile and upper plan (1/50), as the National Diet
    // Library's microfilm has it (CPD-1 reel R05, frames 365 and 367; public domain): its two halves evened out,
    // joined in register and levelled on her centre line, everything outside her painted out, at 0.225 of the film's
    // size. A line drawing.
    file: 'ukuru-ndl-1945.png',
    // Her centre line, midway between her sides amidships.
    centre: 190,
    profile: { file: 'ukuru-ndl-1945-profile.png', waterlineLengthFt: 258.5, deck: 8, waterline: 627 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  unryu: {
    // Katsuragi's plate in the US Naval Technical Mission to Japan's report S-06-1 (December 1945; public domain): a
    // line drawing in black on white, scanned at 300 dpi in two halves joined on the drawing's own lines, with the
    // damage survey's marks painted out. Marked "not to scale", but its plan and side view are one length, 2,975
    // pixels for her 745 feet 11 inches overall, and her flight deck's length and breadth agree with her record.
    file: 'unryu-navtechjap-1945.png',
    // The row midway between the flight deck's edges, which lie level.
    centre: 281,
    // The waterline as the plate marks it at her ends (row 390); along it she is 2,930 pixels, at the plan's scale
    // (4.0 pixels to the foot) 732.7 feet.
    profile: { file: 'unryu-navtechjap-1945-profile.png', waterlineLengthFt: 732.7, deck: 30, waterline: 390 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // HMS Vampire as fitted: her upper deck, with the forecastle deck, both bridges and the gun and searchlight
  // platforms laid over it by the guns' supports, her ends and the side view.
  'v-and-w-class': {
    file: 'v-and-w-class-naa-1917.png',
    centre: 144,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // USS Vestal's Booklet of General Plans of 1936: her main deck, with the upper and forecastle decks, the bridges
  // and the top of the after deck house laid over it by the frames.
  vestal: {
    file: 'vestal-archive-1936.png',
    centre: 183,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  // The Historic American Engineering Record's USS Vulcan of 1941: her main deck, with the upper deck,
  // superstructure deck, bridge and top of house laid over it by her ends, the deck's joints and the side view.
  vulcan: {
    file: 'vulcan-archive-1941.png',
    centre: 216,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
    ],
  },
  wakatake: {
    // The Navy Technical Department's general arrangement of the Wakatake class (1/192), as the National Diet
    // Library's microfilm has it (pid 14054474, frame 266; public domain): turned dark on white, levelled, the upper
    // plan and the profile cut out in the same columns, everything outside her painted out. A line drawing.
    file: 'wakatake-ndl-1937.png',
    // Her centre line, midway between her sides amidships.
    centre: 316,
    profile: { file: 'wakatake-ndl-1937-profile.png', waterlineLengthFt: 290, deck: 8, waterline: 1088 },
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  // HMS Quality's general arrangement as fitted (NAA MP611/1, 199/D2): the upper deck plan's hull, with the
  // forecastle deck, signal deck, bridge and gun platforms, drawn apart on the same sheet, laid over it by their
  // guns' centres; everything outside her side painted out, her side drawn over. Heights are read by hand off the
  // profile (199/D1).
  'war-emergency-destroyer': {
    file: 'war-emergency-destroyer-naa-1944.png',
    centre: 146,
    blur: 1,
    paper: 190,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 160, side: 'above', minArea: 200 },
      { name: 'solid', tone: 90, side: 'below', minArea: 200 },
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
  // The Bureau of Ships' camouflage design for West Virginia as rebuilt, Measure 32 Design 7D (1944; Naval History
  // and Heritage Command photo 80-G-109734, on Wikimedia Commons, public domain): a line plan under the dazzle's
  // tones, cut from the sheet and enlarged fourfold. Only the hull is traced; the rest is read off it by hand.
  'west-virginia-rebuilt': {
    file: 'west-virginia-rebuilt-commons-1944.png',
    profile: { file: 'west-virginia-rebuilt-commons-1944-profile.png', waterlineLengthFt: 600, deck: 20, waterline: 1080 },
    blur: 2,
    paper: 235,
    tolerance: 0.8,
    levels: [
      { name: 'hull', tone: 235, side: 'below', minArea: 2000 },
    ],
  },
  yamato: {
    // Alexpl's drawing of her as of 7 April 1945 (Wikimedia Commons, CC BY-SA 3.0), shaded in greys over flat
    // colours: the planked deck's tan read as a tone of its own above the steel's greys.
    file: 'yamato-commons-1945.png',
    // She is drawn level and mirrored about row 352, where her hull's edges meet at every station.
    centre: 352,
    profile: { file: 'yamato-commons-1945-profile.png', waterlineLengthFt: 839.9, deck: 40 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 200 },
    colours: [
      [[165, 157, 132], 200],
      [[172, 164, 137], 200],
      [[166, 157, 127], 200],
      [[161, 151, 128], 200],
      [[180, 171, 143], 200],
      // The seams between its planks.
      [[126, 116, 95], 200],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 185, side: 'above', minArea: 300 },
      { name: 'steel', tone: 120, side: 'above', minArea: 200 },
      { name: 'dark', tone: 100, side: 'below', minArea: 80 },
    ],
  },
  'yamato-1942': {
    // Alexpl's drawing of Musashi as completed in 1942 (Wikimedia Commons, CC BY-SA 4.0), on the same sheet as his
    // Yamato of 1945 with her hull at the same pixels, and cut the same way: so the same settings.
    file: 'yamato-1942-commons-1942.png',
    centre: 352,
    profile: { file: 'yamato-1942-commons-1942-profile.png', waterlineLengthFt: 839.9, deck: 40 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 200 },
    colours: [
      [[165, 157, 132], 200],
      [[172, 164, 137], 200],
      [[166, 157, 127], 200],
      [[161, 151, 128], 200],
      [[180, 171, 143], 200],
      // The seams between its planks.
      [[126, 116, 95], 200],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 185, side: 'above', minArea: 300 },
      { name: 'steel', tone: 120, side: 'above', minArea: 200 },
      { name: 'dark', tone: 100, side: 'below', minArea: 80 },
    ],
  },
  'yamato-1944': {
    // Alexpl's drawing of Musashi as of 24 October 1944 (Wikimedia Commons, CC BY-SA 3.0), the same hand, scale and
    // colours as his Yamato of 1945, and cut at the same place on her, so it is read with the same settings.
    file: 'yamato-1944-commons-1944.png',
    centre: 352,
    profile: { file: 'yamato-1944-commons-1944-profile.png', waterlineLengthFt: 839.9, deck: 40 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 200 },
    colours: [
      [[165, 157, 132], 200],
      [[172, 164, 137], 200],
      [[166, 157, 127], 200],
      [[161, 151, 128], 200],
      [[180, 171, 143], 200],
      // The seams between its planks.
      [[126, 116, 95], 200],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 185, side: 'above', minArea: 300 },
      { name: 'steel', tone: 120, side: 'above', minArea: 200 },
      { name: 'dark', tone: 100, side: 'below', minArea: 80 },
    ],
  },
  // Exeter in FM 30-51 (1941): a solid black plan with its decks and fittings in white lines, enlarged threefold,
  // and a hatched side view at the plan's scale, with no ruled heights. The ends the tracer finds in it are her
  // ends at the deck, 4,823 pixels against the plan's 4,824 for her 575 feet over all, so that is its length.
  york: {
    file: 'york-fm-30-51-1941.png',
    profile: { file: 'york-fm-30-51-1941-profile.png', waterlineLengthFt: 575, deck: 15 },
    blur: 1,
    paper: 120,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 120, side: 'above', minArea: 30 },
      { name: 'solid', tone: 90, side: 'below', minArea: 60 },
    ],
  },
  yorktown: {
    // Yorktown's booklet of general plans (Newport News, 1937; the National Archives, public domain): the plate of
    // her forecastle deck and the platforms above the main deck, which draws the flight deck, the gallery walkways
    // and the gun platforms over it dashed. A line drawing in black on white, levelled and reduced to 0.3.
    file: 'yorktown-commons-1937.png',
    // The centre line the plate prints, level once the sheet was turned 0.285 degrees.
    centre: 349,
    blur: 1,
    paper: 200,
    tolerance: 0.6,
    spars: 6,
    levels: [
      { name: 'paper', tone: 200, side: 'above', minArea: 30 },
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
    // SnowCloudInSummer's drawing of Shoho in 1942 (Wikimedia Commons, CC BY-SA 3.0), in flat colours like
    // Shokaku's: the planked flight deck's tan, the steel's grey and the fittings' dark grey each a tone of its own.
    file: 'zuiho-commons-1942.png',
    // The middle of the flight deck's middle white line, row 275 of the drawing.
    centre: 481.5,
    profile: { file: 'zuiho-commons-1942-profile.png', waterlineLengthFt: 663.6, deck: 40 },
    blur: 1,
    booms: 6,
    faces: { blur: 1, tolerance: 8, merge: 4, sharp: 10, minArea: 120 },
    colours: [
      [[202, 169, 126], 200],
      [[168, 168, 172], 160],
      [[55, 55, 55], 60],
    ],
    paper: 240,
    tolerance: 0.8,
    levels: [
      { name: 'deck', tone: 185, side: 'above', minArea: 200 },
      { name: 'steel', tone: 130, side: 'above', minArea: 120 },
      { name: 'dark', tone: 115, side: 'below', minArea: 60 },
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

/** A stretch of the plan in one flat tone, bounded by edges the plan draws (`FaceSettings`). */
interface Face {
  /** F and a number, counted from the stern. */
  id: string
  /** Its mean tone, 0 black to 255 white. */
  tone: number
  area: number
  seed: Point
  box: [number, number, number, number]
  outline: Point[]
  holes: Point[][]
  /** For a round face (a gun's shield, a tub, a searchlight): its centre and radius. */
  circle?: [number, number, number]
}

/** A grid of dark cells, as a funnel's grating is printed: its columns and rows of cells, and the face round it. */
interface Grating {
  id: string
  /** Each column of cells, from x to x, stern first. */
  columns: [number, number][]
  /** Each row of cells, from y to y, port first. */
  rows: [number, number][]
  box: [number, number, number, number]
  /** Where rays out from its middle found the edge of the funnel's mouth (the inside of its light rim). */
  edges: Point[]
  /** The mouth as an oval fitted to those edges, [x0, x1, y0, y1]: the grating fills it, cut off by its edge. */
  mouth?: [number, number, number, number]
  /** The casing, the mouth with its rim all round, [x0, x1, y0, y1]: the funnel's size as the plan draws it. */
  casing?: [number, number, number, number]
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
  /**
   * What `spars` or `booms` took off the hull, each as its box [x0, x1, y0, y1]: on a shaded plan the guns and booms
   * drawn out over her side, so a casemate gun's length can be read from its barrel (`scripts/planCheck.ts`).
   */
  booms?: [number, number, number, number][]
  faces?: Face[]
  gratings?: Grating[]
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
    for (let i = 0; i < tones.length; i++) {
      const r = pixels[i * 4]!
      const g = pixels[i * 4 + 1]!
      const b = pixels[i * 4 + 2]!
      tones[i] = 0.299 * r + 0.587 * g + 0.114 * b
      // A flat-coloured drawing's colours, each read as the tone it is given, so that two colours of one brightness
      // (a planked deck's tan and the grey of the steel beside it) are not read as one.
      for (const [[cr, cg, cb], tone] of source.colours ?? []) {
        if ((r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2 <= 100) {
          tones[i] = tone
          break
        }
      }
    }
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
    // A side view in dazzle paint, its side light and dark in patches, has no band dark right across her: its
    // waterline is given instead, as a row of the side view.
    const waterline = source.profile.waterline ?? best[1]!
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

  const plain = await tonesOf(dataUrl)
  const tone = smoothed(plain)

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
  const boomBoxes = new Map<number, [number, number, number, number]>()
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
    const before = hull.slice()
    hull.set(pass(pass(hull, 1), 0))
    // What was taken off, kept: each piece of it a spar or a boom, or a gun's barrel.
    const off = new Uint8Array(hull.length)
    for (let i = 0; i < hull.length; i++) off[i] = before[i] && !hull[i] ? 1 : 0
    const pieces = label(off)
    for (let i = 0; i < off.length; i++) {
      const id = pieces.labels[i]!
      if (!id || pieces.sizes[id]! < 20) continue
      const x = i % width
      const y = (i - x) / width
      const box = boomBoxes.get(id)
      if (box) {
        box[0] = Math.min(box[0], x)
        box[1] = Math.max(box[1], x + 1)
        box[2] = Math.min(box[2], y)
        box[3] = Math.max(box[3], y + 1)
      } else boomBoxes.set(id, [x, x + 1, y, y + 1])
    }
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
  // A drawing that prints her centre line is drawn level, and its line is hers.
  const slope = source.centre !== undefined ? 0 : (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
  const intercept = source.centre ?? (sumY - slope * sumX) / n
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

  /** Three passes of a running mean over `r` pixels each way. */
  const blurred = (from: Float32Array, r: number): Float32Array => {
    let out = from
    for (let pass = 0; pass < 3; pass++) {
      const across = new Float32Array(out.length)
      const down = new Float32Array(out.length)
      for (let y = 0; y < height; y++) {
        let sum = 0
        for (let x = -r; x <= r; x++) sum += out[y * width + Math.min(width - 1, Math.max(0, x))]!
        for (let x = 0; x < width; x++) {
          across[y * width + x] = sum / (2 * r + 1)
          sum += out[y * width + Math.min(width - 1, x + r + 1)]! - out[y * width + Math.max(0, x - r)]!
        }
      }
      for (let x = 0; x < width; x++) {
        let sum = 0
        for (let y = -r; y <= r; y++) sum += across[Math.min(height - 1, Math.max(0, y)) * width + x]!
        for (let y = 0; y < height; y++) {
          down[y * width + x] = sum / (2 * r + 1)
          sum += across[Math.min(height - 1, y + r + 1) * width + x]! - across[Math.max(0, y - r) * width + x]!
        }
      }
      out = down
    }
    return out
  }

  let faces: Face[] | undefined
  let gratings: Grating[] | undefined
  if (source.faces) {
    const settings = source.faces
    const flat = blurred(plain, settings.blur)
    const n = width * height
    // Faces grown from every pixel inside the hull in turn: a pixel joins while it is near the face's running mean
    // and nearer still to the pixel it is reached from, so a face can't creep through a gradual edge.
    const labels = new Int32Array(n)
    const sums: number[] = [0]
    const counts: number[] = [0]
    const queue = new Int32Array(n)
    let next = 1
    for (let start = 0; start < n; start++) {
      if (labels[start] || !within[start]) continue
      const id = next++
      labels[start] = id
      let sum = flat[start]!
      let count = 1
      let head = 0
      let tail = 0
      queue[tail++] = start
      while (head < tail) {
        const p = queue[head++]!
        const px = p % width
        for (const q of [p - 1, p + 1, p - width, p + width]) {
          if (q < 0 || q >= n || labels[q] || !within[q] || Math.abs((q % width) - px) > 1) continue
          if (Math.abs(flat[q]! - sum / count) > settings.tolerance || Math.abs(flat[q]! - flat[p]!) > settings.tolerance / 3) continue
          labels[q] = id
          sum += flat[q]!
          count++
          queue[tail++] = q
        }
      }
      sums.push(sum)
      counts.push(count)
    }
    const parent = Array.from({ length: next }, (_, i) => i)
    const find = (i: number): number => {
      while (parent[i] !== i) {
        parent[i] = parent[parent[i]!]!
        i = parent[i]!
      }
      return i
    }
    const join = (a: number, b: number): boolean => {
      const A = find(a)
      const B = find(b)
      if (A === B) return false
      parent[B] = A
      sums[A]! += sums[B]!
      counts[A]! += counts[B]!
      return true
    }
    const relabel = (): void => {
      for (let p = 0; p < n; p++) if (labels[p]) labels[p] = find(labels[p]!)
    }
    // The smallest faces are edges and specks: each pixel of one goes to the neighbour nearest it in tone.
    const absorb = (): void => {
      for (let pass = 0; pass < 4; pass++) {
        for (let p = 0; p < n; p++) {
          const id = labels[p]!
          if (!id || counts[id]! >= settings.minArea) continue
          const px = p % width
          let best = 0
          let bestDiff = Infinity
          for (const q of [p - 1, p + 1, p - width, p + width]) {
            if (q < 0 || q >= n || Math.abs((q % width) - px) > 1) continue
            const other = labels[q]!
            if (!other || other === id || counts[other]! < settings.minArea) continue
            const diff = Math.abs(sums[other]! / counts[other]! - flat[p]!)
            if (diff < bestDiff) [best, bestDiff] = [other, diff]
          }
          if (best) {
            labels[p] = best
            counts[id]!--
            sums[id]! -= flat[p]!
            counts[best]!++
            sums[best]! += flat[p]!
          }
        }
      }
    }
    absorb()
    // Touching faces nearly the same tone are one.
    for (let round = 0; round < 6; round++) {
      let joined = 0
      for (let p = 0; p < n; p++) {
        if (!labels[p]) continue
        for (const q of [p + 1, p + width]) {
          if (q >= n || !labels[q] || (q === p + 1 && q % width === 0)) continue
          const A = find(labels[p]!)
          const B = find(labels[q]!)
          if (A !== B && Math.abs(sums[A]! / counts[A]! - sums[B]! / counts[B]!) < settings.merge && join(A, B)) joined++
        }
      }
      relabel()
      if (!joined) break
    }
    // Touching faces with no step across their border are one: the print's tone drifting, not a drawn edge.
    const reach = 4
    for (let round = 0; round < 4; round++) {
      const pairs = new Map<number, { sum: number; count: number }>()
      for (let p = 0; p < n; p++) {
        const A = labels[p]!
        if (!A) continue
        const px = p % width
        const py = (p - px) / width
        for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
          const qx = px + dx
          const qy = py + dy
          if (qx >= width || qy >= height) continue
          const B = labels[qy * width + qx]!
          if (!B || A === B) continue
          const before = flat[Math.max(0, py - dy * reach) * width + Math.max(0, px - dx * reach)]!
          const after = flat[Math.min(height - 1, qy + dy * reach) * width + Math.min(width - 1, qx + dx * reach)]!
          const key = A < B ? A * 1048576 + B : B * 1048576 + A
          const pair = pairs.get(key)
          if (pair) {
            pair.sum += Math.abs(after - before)
            pair.count++
          } else pairs.set(key, { sum: Math.abs(after - before), count: 1 })
        }
      }
      let joined = 0
      for (const [key, pair] of pairs) if (pair.sum / pair.count < settings.sharp && join(Math.floor(key / 1048576), key % 1048576)) joined++
      relabel()
      if (!joined) break
    }
    absorb()

    // Each face's seed (the middle of its longest run along a row), its centre and its pixel count.
    const seeds = new Map<number, { x: number; y: number; run: number }>()
    const centres = new Map<number, { x: number; y: number; count: number }>()
    for (let y = 0; y < height; y++) {
      let x = 0
      while (x < width) {
        const id = labels[y * width + x]!
        let end = x + 1
        while (end < width && labels[y * width + end] === id) end++
        if (id) {
          if (end - x > (seeds.get(id)?.run ?? 0)) seeds.set(id, { x: (x + end) / 2, y: y + 0.5, run: end - x })
          const centre = centres.get(id) ?? { x: 0, y: 0, count: 0 }
          centre.x += ((x + end) / 2) * (end - x)
          centre.y += (y + 0.5) * (end - x)
          centre.count += end - x
          centres.set(id, centre)
        }
        x = end
      }
    }
    faces = []
    for (const [id, list] of loopsOf(labels)) {
      const centre = centres.get(id)
      if (!centre || centre.count < settings.minArea) continue
      const sorted = list.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)))
      const outline = inShip(outlineOf(sorted[0]!))
      const holes = sorted.slice(1).filter(loop => Math.abs(signedArea(loop)) >= settings.minArea / 2).map(loop => inShip(outlineOf(loop)))
      const xs = outline.map(point => point[0])
      const ys = outline.map(point => point[1])
      const seed = seeds.get(id)!
      const box: Face['box'] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const face: Face = { id: '', tone: Math.round(sums[id]! / counts[id]!), area: round(centre.count * k * k), seed: ship(seed.x, seed.y).map(round) as Point, box, outline, holes }
      // Round: it fills the circle its box would hold, and its box is square.
      const across = box[1] - box[0]
      const along = box[3] - box[2]
      const fill = (centre.count * k * k) / ((Math.PI * across * along) / 4)
      if (holes.length === 0 && fill > 0.85 && fill < 1.12 && across / along > 0.8 && across / along < 1.25) {
        const [cx, cy] = ship(centre.x / centre.count, centre.y / centre.count)
        face.circle = [round(cx), round(cy), round(Math.sqrt((centre.count * k * k) / Math.PI))]
      }
      faces.push(face)
    }
    faces.sort((a, b) => a.seed[0] - b.seed[0])
    faces.forEach((face, i) => {
      face.id = `F${i + 1}`
    })

    // Gratings: dark cells, near square and much of a size, lying in rows and columns close together. Looked for in
    // the plan smoothed just enough to take out the halftone, as heavier smoothing fills the cells in.
    const sharp = blurred(plain, 1)
    const local = blurred(plain, 12)
    const dark = new Uint8Array(n)
    for (let p = 0; p < n; p++) dark[p] = within[p] && sharp[p]! < local[p]! - 18 ? 1 : 0
    const cells = label(dark)
    const boxes = new Map<number, { x0: number; x1: number; y0: number; y1: number }>()
    for (let p = 0; p < n; p++) {
      const id = cells.labels[p]!
      if (!id) continue
      const x = p % width
      const y = (p - x) / width
      const b = boxes.get(id)
      if (b) {
        b.x0 = Math.min(b.x0, x)
        b.x1 = Math.max(b.x1, x + 1)
        b.y0 = Math.min(b.y0, y)
        b.y1 = Math.max(b.y1, y + 1)
      } else boxes.set(id, { x0: x, x1: x + 1, y0: y, y1: y + 1 })
    }
    const candidates = [...boxes].map(([id, b]) => ({ id, ...b, w: b.x1 - b.x0, h: b.y1 - b.y0, size: cells.sizes[id]! }))
      .filter(c => c.size >= 20 && c.w <= 80 && c.h <= 80 && c.w / c.h < 2.2 && c.h / c.w < 2.2 && c.size / (c.w * c.h) > 0.55)
    // Cells a cell's width or less apart are of one grating.
    const group = candidates.map((_, i) => i)
    const top = (i: number): number => (group[i] === i ? i : (group[i] = top(group[i]!)))
    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const a = candidates[i]!
        const b = candidates[j]!
        const gap = Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1)
        const size = Math.max(a.w, a.h, b.w, b.h)
        if (gap <= size && Math.abs(a.w - b.w) < 0.6 * size && Math.abs(a.h - b.h) < 0.6 * size) group[top(j)] = top(i)
      }
    }
    const clusters = new Map<number, typeof candidates>()
    candidates.forEach((cell, i) => {
      const list = clusters.get(top(i)) ?? []
      list.push(cell)
      clusters.set(top(i), list)
    })
    /** Cells whose middles lie within half a cell of one another along an axis are one column, or one row. */
    const lines = (list: typeof candidates, from: 'x0' | 'y0', to: 'x1' | 'y1'): [number, number][] => {
      const sorted = list.map(cell => [cell[from], cell[to]] as [number, number]).sort((a, b) => a[0] + a[1] - b[0] - b[1])
      const out: [number, number][] = []
      for (const [a, b] of sorted) {
        const last = out[out.length - 1]
        if (last && (a + b) / 2 - (last[0] + last[1]) / 2 < (b - a) / 2 + 1) {
          last[0] = Math.min(last[0], a)
          last[1] = Math.max(last[1], b)
        } else out.push([a, b])
      }
      return out
    }
    gratings = []
    for (const list of clusters.values()) {
      if (list.length < 6) continue
      const columns = lines(list, 'x0', 'x1')
      const rows = lines(list, 'y0', 'y1')
      if (columns.length < 2 || rows.length < 2 || list.length < 0.6 * columns.length * rows.length) continue
      const midX = (Math.min(...list.map(c => c.x0)) + Math.max(...list.map(c => c.x1))) / 2
      const midY = (Math.min(...list.map(c => c.y0)) + Math.max(...list.map(c => c.y1))) / 2
      const shipColumns = columns.map(([a, b]) => [round(ship(a, midY)[0]), round(ship(b, midY)[0])].sort((p, q) => p - q) as [number, number]).sort((p, q) => p[0] - q[0])
      const shipRows = rows.map(([a, b]) => [round(ship(midX, a)[1]), round(ship(midX, b)[1])].sort((p, q) => p - q) as [number, number]).sort((p, q) => p[0] - q[0])
      const box: Grating['box'] = [shipColumns[0]![0], shipColumns[shipColumns.length - 1]![1], shipRows[0]![0], shipRows[shipRows.length - 1]![1]]
      gratings.push({ id: '', columns: shipColumns, rows: shipRows, box, edges: [] })
    }
    gratings.sort((a, b) => a.box[0] - b.box[0])
    gratings.forEach((grating, i) => {
      grating.id = `G${i + 1}`
    })
    // Each funnel's mouth and casing, by rays out from its grating's middle. The grating fills the mouth, its
    // outer cells cut off by it, and round the mouth the plan prints the casing's rim as a light ring: the mouth
    // ends where the ring begins, and the casing where the ring falls away again. A ray that finds no ring (the
    // mouth's side in a printed shadow) or no fall within half a unit of it (the ring running on into a light deck
    // or a tub beside the funnel) is dropped.
    const det = toShip[0] * toShip[3] - toShip[1] * toShip[2]
    const toPx = (x: number, y: number): Point => [(toShip[3] * (x - toShip[4]) - toShip[2] * (y - toShip[5])) / det, (-toShip[1] * (x - toShip[4]) + toShip[0] * (y - toShip[5])) / det]
    const unit = 1 / k
    const median = (values: number[]): number | undefined => {
      if (values.length === 0) return undefined
      const sorted = [...values].sort((p, q) => p - q)
      return sorted[Math.floor(sorted.length / 2)]
    }
    for (const grating of gratings) {
      const [x0, x1, y0, y1] = grating.box
      const middle: Point = [(x0 + x1) / 2, (y0 + y1) / 2]
      const [cx, cy] = toPx(...middle)
      const mouths: Point[] = []
      const rims: number[] = []
      for (let ray = 0; ray < 48; ray++) {
        const angle = (ray / 48) * 2 * Math.PI
        const [ex, ey] = toPx(middle[0] + Math.cos(angle), middle[1] + Math.sin(angle))
        const dx = (ex - cx) / unit
        const dy = (ey - cy) / unit
        // From just inside the grating's outer cells, so a cell cut off by the mouth is passed through.
        const reachX = (((x1 - x0) / 2) * unit) / Math.max(1e-6, Math.abs(Math.cos(angle)))
        const reachY = (((y1 - y0) / 2) * unit) / Math.max(1e-6, Math.abs(Math.sin(angle)))
        const start = Math.min(reachX, reachY) - 4
        let ring = -1
        let peak = 0
        for (let r = start; r < start + unit * 1.2; r++) {
          const px = Math.round(cx + dx * r)
          const py = Math.round(cy + dy * r)
          if (px < 0 || py < 0 || px >= width || py >= height) break
          const value = flat[py * width + px]!
          if (ring < 0) {
            // The rim, not one of the grating's bars: light for a run, where a bar is light for a pixel or two.
            const held = (): boolean => {
              for (let ahead = 1; ahead <= 6; ahead++) {
                const qx = Math.round(cx + dx * (r + ahead))
                const qy = Math.round(cy + dy * (r + ahead))
                if (qx < 0 || qy < 0 || qx >= width || qy >= height || flat[qy * width + qx]! < 150) return false
              }
              return true
            }
            if (value >= 160 && held()) {
              ;[ring, peak] = [r, value]
              mouths.push(ship(cx + dx * r, cy + dy * r).map(round) as Point)
            } else if (r - start > unit * 0.6) break
          } else {
            peak = Math.max(peak, value)
            if (value < peak - 45) {
              if (r - ring >= 3) rims.push((r - ring) / unit)
              break
            }
            if (r - ring > unit * 0.5) break
          }
        }
      }
      grating.edges = mouths
      // The mouth as an oval: its ends from the rays most nearly fore and aft, its half-breadth from those most
      // nearly abeam, each the median of what was found; an end or a side no ray found is the other's mirror
      // about the grating's middle. The casing is the mouth with the rim's median width all round.
      const along = (point: Point): number => Math.atan2(point[1] - middle[1], point[0] - middle[0])
      const near = (point: Point, to: number): boolean => Math.abs(Math.atan2(Math.sin(along(point) - to), Math.cos(along(point) - to))) < Math.PI / 8
      const fore = median(mouths.filter(point => near(point, 0)).map(point => point[0] - middle[0]))
      const aft = median(mouths.filter(point => near(point, Math.PI)).map(point => middle[0] - point[0]))
      const starboard = median(mouths.filter(point => near(point, Math.PI / 2)).map(point => point[1] - middle[1]))
      const port = median(mouths.filter(point => near(point, -Math.PI / 2)).map(point => middle[1] - point[1]))
      const reachFore = fore ?? aft
      const reachAft = aft ?? fore
      const reachStarboard = starboard ?? port
      const reachPort = port ?? starboard
      const rim = median(rims)
      if (reachFore !== undefined && reachAft !== undefined && reachStarboard !== undefined && reachPort !== undefined) {
        grating.mouth = [round(middle[0] - reachAft), round(middle[0] + reachFore), round(middle[1] - reachPort), round(middle[1] + reachStarboard)]
        if (rim !== undefined) {
          const [m0, m1, m2, m3] = grating.mouth
          grating.casing = [round(m0 - rim), round(m1 + rim), round(m2 - rim), round(m3 + rim)]
        }
      }
    }
  }

  return {
    toShip: toShip.map(value => Math.round(value * 1e7) / 1e7) as Traced['toShip'],
    width,
    height,
    skew: (Math.atan(slope) * 180) / Math.PI,
    length,
    hull: inShip(outlineOf(hullLoop)),
    regions,
    ...(boomBoxes.size > 0
      ? {
          booms: [...boomBoxes.values()].map(([x0, x1, y0, y1]) => {
            const corners = [ship(x0, y0), ship(x1, y0), ship(x0, y1), ship(x1, y1)]
            const xs = corners.map(point => point[0])
            const ys = corners.map(point => point[1])
            return [round(Math.min(...xs)), round(Math.max(...xs)), round(Math.min(...ys)), round(Math.max(...ys))] as [number, number, number, number]
          }).sort((a, b) => a[0] - b[0]),
        }
      : {}),
    ...(faces ? { faces, gratings } : {}),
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
  for (const face of traced.faces ?? []) {
    move(face.outline)
    for (const hole of face.holes) move(hole)
    move([face.seed])
    face.box = [face.box[0], face.box[1], face.box[2] - by, face.box[3] - by]
    if (face.circle) face.circle[1] = Math.round((face.circle[1] - by) * 1000) / 1000
  }
  for (const boom of traced.booms ?? []) {
    boom[2] = Math.round((boom[2] - by) * 1000) / 1000
    boom[3] = Math.round((boom[3] - by) * 1000) / 1000
  }
  for (const grating of traced.gratings ?? []) {
    for (const row of grating.rows) {
      row[0] = Math.round((row[0] - by) * 1000) / 1000
      row[1] = Math.round((row[1] - by) * 1000) / 1000
    }
    grating.box = [grating.box[0], grating.box[1], grating.box[2] - by, grating.box[3] - by]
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
