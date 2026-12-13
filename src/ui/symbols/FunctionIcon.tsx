import { ICON_SILHOUETTES, type Silhouette } from './shipSilhouettes.ts'

/** A part of an icon: a path filled, or drawn as a line `stroke` wide in the icon's own units. */
interface IconShape {
  d: string
  /** Paths inside the outline are cut out of it. */
  evenOdd?: boolean
  stroke?: number
  /** Where a path drawn in units of its own sits in the icon. */
  transform?: string
}

/** A traced silhouette set in an icon `width` wide, her keel on the line `keel`. */
function placed(silhouette: Silhouette, x: number, keel: number, width: number): IconShape {
  const scale = width / silhouette.width
  return { d: silhouette.path, transform: `translate(${x} ${keel - silhouette.height * scale}) scale(${scale})` }
}

interface Icon {
  viewBox: string
  width: number
  height: number
  shapes: readonly IconShape[]
}

function ship(silhouette: Silhouette): Icon {
  return { viewBox: `0 0 ${silhouette.width} ${silhouette.height}`, width: silhouette.width, height: silhouette.height, shapes: [{ d: silhouette.path }] }
}

/** Three aircraft ranged aft on Enterprise's flight deck, which her profile doesn't show: a fuselage, a fin and her wheels each. */
const DECK_AIRCRAFT = [14, 25, 36].map(x => `M${x} 8.2h7M${x} 8.2l-0.8-2.6M${x + 5} 8.2v2M${x + 0.8} 8.2v1.2`).join('')

/**
 * The interface's solid icons, for a function or a chart control. The ships are silhouettes traced from wartime
 * recognition manuals (`shipSilhouettes.ts`); the aircraft is a Douglas SBD Dauntless from above, her outline traced
 * from the Bureau of Aeronautics' drawing and mirrored about her centre line, with her canopy, insignia and propeller
 * drawn in (`art/silhouettes/README.md`). The rest are drawn for the game, the top bar's among them: a rear admiral's flag of two stars on its staff, binoculars, scales, a ship's bell, a pennant and a log; the chart's "Small craft", a motor torpedo boat from her side, its "Weather", a cloud with rain falling from it, "Layers", three sheets stacked, and "Ruler", a rule with its marks; "Field Manual", a question mark in a ring, and "Settings", a gear wheel. One per line, in name order.
 */
export const FUNCTION_ICONS = {
  admirals: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M3 2.5h1.6v19.5H3ZM5.6 3.5h15.4v10H5.6ZM10.1 6.1L10.72 7.85L12.57 7.9L11.1 9.02L11.63 10.8L10.1 9.75L8.57 10.8L9.1 9.02L7.63 7.9L9.48 7.85ZM16.5 6.1L17.12 7.85L18.97 7.9L17.5 9.02L18.03 10.8L16.5 9.75L14.97 10.8L15.5 9.02L14.03 7.9L15.88 7.85Z', evenOdd: true }] },
  airOperations: { viewBox: '0 8 100 80', width: 100, height: 80, shapes: [{ d: 'M50 14.8L55.7 24.6L65.5 26.1L70.3 26.5L71.7 26.2L72.1 26.7L74.4 27L91.7 28.6L95.9 30.6L97.8 33.5L98 38.7L97.7 39L97.2 38.6L95.6 40.7L93 42.2L63.5 48.5L57.4 48.7L55.4 49.9L54.2 53.9L53.2 69.1L57.7 70.2L58.4 69.6L58.6 70.3L64.3 71.5L64.6 71.2L68.8 72.6L70.8 74.8L50 81.2L50 81.2L29.2 74.8L31.2 72.6L35.4 71.2L35.7 71.5L41.4 70.3L41.6 69.6L42.3 70.2L46.8 69.1L45.8 53.9L44.6 49.9L42.6 48.7L36.5 48.5L7 42.2L4.4 40.7L2.8 38.6L2.3 39L2 38.7L2.2 33.5L4.1 30.6L8.3 28.6L25.6 27L27.9 26.7L28.3 26.2L29.7 26.5L34.5 26.1L44.3 24.6L50 14.8ZM47.6 29.6h4.8v5.8h-4.8ZM47.6 36.4h4.8v5.8h-4.8ZM47.6 43.2h4.8v5.8h-4.8ZM81.4 38.4a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0ZM12.2 38.4a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0Z', evenOdd: true }, { d: 'M83.3 38.4a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0ZM14.1 38.4a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0ZM39.3 12.2a10.7 1.1 0 1 0 21.4 0a10.7 1.1 0 1 0 -21.4 0ZM48.4 14.9V11.6Q50 9.4 51.6 11.6V14.9Z' }] },
  bell: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M12 2.3a1.6 1.6 0 0 1 1.6 1.8A6.2 6.2 0 0 1 18.2 10v5.2l2.3 3.3H3.5l2.3-3.3V10A6.2 6.2 0 0 1 10.4 4.1 1.6 1.6 0 0 1 12 2.3ZM9.7 19.7h4.6a2.3 2.3 0 0 1-4.6 0Z' }] },
  binoculars: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M4.2 4.5h4.2l1.2 6.2h4.8l1.2-6.2h4.2l2.6 11.3a4.3 4.3 0 1 1-8.5 1V14h-3.8v2.8a4.3 4.3 0 1 1-8.5-1ZM3.7 16.6a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM15.9 16.6a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z', evenOdd: true }] },
  conditions: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M5 9.3a3.2 3.2 0 1 1 5.3-3.4ZM8 15h9.5a3 3 0 0 0 .3-6a4.5 4.5 0 0 0-8.6-.9A3.5 3.5 0 0 0 8 15Z' }, { d: 'M7 0.8v1.3M1.8 6.7h1.3M3.2 2.9l.9.9M11.1 2.700l-.8.9', stroke: 1.1 }, { d: 'M3 18.8q2.25-2 4.5 0t4.5 0t4.5 0t4.5 0M3 22q2.25-2 4.5 0t4.5 0t4.5 0t4.5 0', stroke: 1.5 }] },
  flightDeck: { ...ship(ICON_SILHOUETTES.enterprise), shapes: [{ d: ICON_SILHOUETTES.enterprise.path }, { d: DECK_AIRCRAFT, stroke: 0.9 }] },
  gallery: { viewBox: '0 0 34 24', width: 34, height: 24, shapes: [{ d: 'M1 2h32v20H1ZM2.5 3.5v17h29v-17Z', evenOdd: true }, placed(ICON_SILHOUETTES.nagato, 4, 11, 26), placed(ICON_SILHOUETTES.enterprise, 4, 18.6, 26), { d: 'M4 12.4h26', stroke: 0.5 }] },
  globe: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M2.5 12a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0 -19 0ZM7 12a5 9.5 0 1 0 10 0a5 9.5 0 1 0 -10 0ZM7.9 12a4.1 9.5 0 1 0 8.2 0a4.1 9.5 0 1 0 -8.2 0ZM2.5 11.5h19v1h-19ZM3.8 7h16.4v.9H3.8ZM3.8 16.1h16.4v.9H3.8Z', evenOdd: true }] },
  help: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M2.8 12a9.2 9.2 0 1 0 18.4 0a9.2 9.2 0 1 0 -18.4 0', stroke: 1.7 }, { d: 'M9.1 9.3a2.9 2.9 0 1 1 4.1 2.6c-.8.4-1.2 1-1.2 1.9v.7', stroke: 2 }, { d: 'M10.7 16.4h2.6v2.6h-2.6Z' }] },
  layers: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M12 4l9 4.5-9 4.5-9-4.5ZM3 12.5l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5', stroke: 1.7 }] },
  logLoad: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M11.3 6.4C9.3 5.2 6.6 4.8 3 4.9v12.6c3.4-0.1 6.1 0.3 8.3 1.5ZM12.7 6.4c2-1.2 4.7-1.6 8.3-1.5v12.6c-3.4-0.1-6.1 0.3-8.3 1.5ZM5 8h4.5v1.2H5ZM5 10.8h4.5V12H5ZM14.5 8H19v1.2h-4.5ZM14.5 10.8H19V12h-4.5Z', evenOdd: true }] },
  logSave: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M5 2.5h12.5a1.5 1.5 0 0 1 1.5 1.5v17.5H6.5A1.5 1.5 0 0 1 5 20ZM8 5.5h8v2.8H8ZM11.1 10.5h1.8v4.7l1.7-1.7 1.2 1.2L12 18.5l-3.8-3.8 1.2-1.2 1.7 1.7Z', evenOdd: true }] },
  mercator: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M3.5 4.5h17q1 0 1 1v13q0 1-1 1h-17q-1 0-1-1v-13q0-1 1-1ZM8.3 4.5h.9v15h-.9ZM14.8 4.5h.9v15h-.9ZM2.5 9h19v.9h-19ZM2.5 14.1h19v.9h-19Z', evenOdd: true }] },
  orders: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M10 4.2a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM10.6 5.2l1.7 0.5L7.3 22.5h-1.2ZM13.4 5.2l-1.7 0.5L16.7 22.5h1.2Z' }, { d: 'M12 0.8v1.5M8.3 16.3q3.7 2 7.4 0', stroke: 1.4 }] },
  pennant: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M4 2.5h1.7v19.5H4ZM6.7 3.3l12.8 4.2-12.8 4.2ZM16.5 13.5h2.2v3h3v2.2h-3v3h-2.2v-3h-3v-2.2h3Z' }] },
  ruler: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M3 15L15 3L21 9L9 21ZM5.4 12.6l1.3 1.3M7.2 10.8l2.1 2.1M9 9l1.3 1.3M10.8 7.2l2.1 2.1M12.6 5.4l1.3 1.3', stroke: 1.5 }] },
  scales: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M11.2 2.5h1.6v16.3h3.4v2H7.8v-2h3.4ZM3.5 5.8h17v1.5h-17ZM1.8 13.5h7a3.5 3.5 0 0 1-7 0ZM15.2 13.5h7a3.5 3.5 0 0 1-7 0Z' }, { d: 'M5.3 7.3L2.6 13.5M5.3 7.3L8 13.5M18.7 7.3L16 13.5M18.7 7.3l2.7 6.2', stroke: 0.9 }] },
  settings: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M9.47 4.84L9.77 2.05L14.23 2.05L14.53 4.84L15.27 5.14L17.46 3.39L20.61 6.54L18.86 8.73L19.16 9.47L21.95 9.77L21.95 14.23L19.16 14.53L18.86 15.27L20.61 17.46L17.46 20.61L15.27 18.86L14.53 19.16L14.23 21.95L9.77 21.95L9.47 19.16L8.73 18.86L6.54 20.61L3.39 17.46L5.14 15.27L4.84 14.53L2.05 14.23L2.05 9.77L4.84 9.47L5.14 8.73L3.39 6.54L6.54 3.39L8.73 5.14ZM8.6 12a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0Z', evenOdd: true }] },
  ships: ship(ICON_SILHOUETTES.nagato),
  smallCraft: { viewBox: '0 0 46 15', width: 46, height: 15, shapes: [{ d: 'M0.8 9.2L33 8.4L41 7.6L45.4 6.2L45 7.4L41.5 11.6Q40.8 12.6 39 12.6H3.5Q1.6 12.6 1.3 11ZM15 8.8V5.6H17.2V4.2H24.5L26 5.6H29.5L31 8.5ZM20.3 4.2V0.4H21.1V4.2ZM18.8 1.4H22.6V2H18.8ZM4.5 9V7.4H12.5L13.2 8.9ZM2.2 9.1V7.9H3.6V9.1ZM32 8.3V7L38 6.6L38.4 7.8ZM26.5 5.6V4.6H28.6V5.6Z' }] },
  supply: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M2.2 22V9q0-3.8 2.1-6q2.1 2.2 2.1 6V22ZM2.2 19.4h4.2v.8h-4.2ZM7.6 22V12.5q0-3.8 2.1-6q2.1 2.2 2.1 6V22ZM7.6 19.4h4.2v.8h-4.2ZM13.5 12.4a4.2 1.4 0 0 0 8.4 0v8a4.2 1.4 0 0 1-8.4 0ZM13.5 15.2a4.2 1.4 0 0 0 8.4 0v.8a4.2 1.4 0 0 1-8.4 0Z', evenOdd: true }, { d: 'M13.5 11.2a4.2 1.4 0 1 0 8.4 0a4.2 1.4 0 1 0 -8.4 0Z' }] },
  weather: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M7 14.5h10.5a3.6 3.6 0 0 0 .4-7.2a5.2 5.2 0 0 0-9.9-1A4.1 4.1 0 0 0 7 14.5Z' }, { d: 'M8.3 17.3l-1.4 3.4M12.3 17.3l-1.4 3.4M16.3 17.3l-1.4 3.4', stroke: 1.6 }] },
  /** The weather's cloud with a clearing cut in it, and the pointer it is cleared round. */
  weatherClear: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M5.5 16h12.5a4.3 4.3 0 0 0 .5-8.6a6.2 6.2 0 0 0-11.8-1.2A4.9 4.9 0 0 0 5.5 16ZM9.4 10.4a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0Z', evenOdd: true }, { d: 'M12.5 10.4l0 10.2 2.5-2.4 1.8 3.8 1.6-.7-1.8-3.8 3.4-.2Z' }] },
} satisfies Record<string, Icon>

export type FunctionIconName = keyof typeof FUNCTION_ICONS

interface FunctionIconProps {
  name: FunctionIconName
  /** Its height in pixels; its width follows from its shape. */
  height?: number
}

/** One of the interface's solid icons, in the text's colour. It says nothing to a screen reader: the control it is on names itself. */
export function FunctionIcon({ name, height = 24 }: FunctionIconProps) {
  const icon: Icon = FUNCTION_ICONS[name]
  return (
    <svg className="function-icon" viewBox={icon.viewBox} width={(height * icon.width) / icon.height} height={height} aria-hidden>
      {icon.shapes.map(shape =>
        shape.stroke === undefined ? (
          <path key={shape.d} d={shape.d} transform={shape.transform} fill="currentColor" fillRule={shape.evenOdd ? 'evenodd' : undefined} />
        ) : (
          <path key={shape.d} d={shape.d} fill="none" stroke="currentColor" strokeWidth={shape.stroke} strokeLinecap="round" strokeLinejoin="round" />
        ),
      )}
    </svg>
  )
}
