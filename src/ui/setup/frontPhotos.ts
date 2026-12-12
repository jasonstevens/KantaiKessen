/**
 * The front page's photographs, in the war's order: each a public-domain print in `public/front/`, its archive
 * caption, and how it is framed on the screen so its ship stands clear of the menu at the left (`doc/data/sources.md`,
 * "The front page's photographs").
 */
export interface FrontPhoto {
  id: string
  /** What the photo shows, in a few words: the name of its date tick. */
  title: string
  /** The date tick under the caption. */
  tick: string
  /** The archive's caption, the opening sentence set bright. */
  lead: string
  rest: string
  /** CSS background-position. */
  position: string
  /** How far it is enlarged, from the origin: the left edge, so the ship moves right, away from the menu. */
  zoom: number
  origin: string
}

export const FRONT_PHOTOS: readonly FrontPhoto[] = [
  {
    id: 'yamato',
    title: 'Yamato on trials',
    tick: 'Oct 1941',
    lead: 'Battleship Yamato running trials off Bungo Strait, 20 October 1941.',
    rest: 'Photograph by Hasuya Hirohata. Yamato Museum PG061427.',
    position: '100% 60%',
    zoom: 1.06,
    origin: '0% 62%',
  },
  {
    id: 'repulse',
    title: 'Repulse leaves Singapore',
    tick: 'Dec 1941',
    lead: 'HMS Repulse sails from Singapore, 8 December 1941,',
    rest: 'two days before she and Prince of Wales were sunk. Photograph by Capt W. L. G. Adams RN. IWM A 29069.',
    position: '50% 45%',
    zoom: 1,
    origin: '0% 58%',
  },
  {
    id: 'truk',
    title: 'Musashi and Yamato at Truk',
    tick: '1943',
    lead: 'Battleships Musashi and Yamato at anchor, Truk Lagoon, 1943.',
    rest: 'Photograph by Takeo Kanda, Imperial Japanese Navy. Yamato Museum PG061437.',
    position: '100% 50%',
    zoom: 1,
    origin: '0% 50%',
  },
  {
    id: 'majuro-beach',
    title: 'Sailors ashore at Majuro',
    tick: 'May 1944',
    lead: 'Sailors ashore at Majuro Atoll, Marshall Islands, May 1944.',
    rest: 'Carriers of the fast carrier force, among them USS Enterprise, at anchor in the lagoon. U.S. Navy photograph 80-G-373578.',
    position: '40% 78%',
    zoom: 1,
    origin: 'center',
  },
  {
    id: 'majuro-palms',
    title: 'Through the palms, Majuro',
    tick: 'May 1944',
    lead: 'Sailors on the beach at Majuro Atoll, May 1944.',
    rest: 'USS Enterprise and other ships of the fleet beyond; landing craft bring men ashore. U.S. Navy photograph 80-G-373579.',
    position: '40% 62%',
    zoom: 1,
    origin: 'center',
  },
  {
    id: 'lingayen',
    title: 'Line ahead into Lingayen Gulf',
    tick: 'Jan 1945',
    lead: 'USS Pennsylvania leads Colorado, Louisville, Portland and Columbia into Lingayen Gulf, January 1945.',
    rest: 'U.S. Navy photograph 80-G-59522.',
    position: '60% 55%',
    zoom: 1,
    origin: 'center',
  },
]

/** The screen opens on Majuro beach, then turns through the rest in order. */
export const FRONT_OPENING = 3

/** How long each photo is shown, in milliseconds (the crossfade, 1.6 s, is in `app.css`). */
export const FRONT_DWELL = 14_000

export function frontPhotoUrl(photo: FrontPhoto): string {
  return `${import.meta.env.BASE_URL}front/${photo.id}.jpg`
}
