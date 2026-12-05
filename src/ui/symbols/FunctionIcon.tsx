import { ICON_SILHOUETTES, type Silhouette } from './shipSilhouettes.ts'

/** A part of an icon: a path filled, or drawn as a line `stroke` wide in the icon's own units. */
interface IconShape {
  d: string
  /** Paths inside the outline are cut out of it. */
  evenOdd?: boolean
  stroke?: number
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
 * drawn in (`art/silhouettes/README.md`). The rest are drawn for the game. One per line, in name order.
 */
export const FUNCTION_ICONS = {
  airOperations: { viewBox: '0 8 100 80', width: 100, height: 80, shapes: [{ d: 'M50 14.8L55.7 24.6L65.5 26.1L70.3 26.5L71.7 26.2L72.1 26.7L74.4 27L91.7 28.6L95.9 30.6L97.8 33.5L98 38.7L97.7 39L97.2 38.6L95.6 40.7L93 42.2L63.5 48.5L57.4 48.7L55.4 49.9L54.2 53.9L53.2 69.1L57.7 70.2L58.4 69.6L58.6 70.3L64.3 71.5L64.6 71.2L68.8 72.6L70.8 74.8L50 81.2L50 81.2L29.2 74.8L31.2 72.6L35.4 71.2L35.7 71.5L41.4 70.3L41.6 69.6L42.3 70.2L46.8 69.1L45.8 53.9L44.6 49.9L42.6 48.7L36.5 48.5L7 42.2L4.4 40.7L2.8 38.6L2.3 39L2 38.7L2.2 33.5L4.1 30.6L8.3 28.6L25.6 27L27.9 26.7L28.3 26.2L29.7 26.5L34.5 26.1L44.3 24.6L50 14.8ZM47.6 29.6h4.8v5.8h-4.8ZM47.6 36.4h4.8v5.8h-4.8ZM47.6 43.2h4.8v5.8h-4.8ZM81.4 38.4a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0ZM12.2 38.4a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0Z', evenOdd: true }, { d: 'M83.3 38.4a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0ZM14.1 38.4a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0ZM39.3 12.2a10.7 1.1 0 1 0 21.4 0a10.7 1.1 0 1 0 -21.4 0ZM48.4 14.9V11.6Q50 9.4 51.6 11.6V14.9Z' }] },
  conditions: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M5 9.3a3.2 3.2 0 1 1 5.3-3.4ZM8 15h9.5a3 3 0 0 0 .3-6a4.5 4.5 0 0 0-8.6-.9A3.5 3.5 0 0 0 8 15Z' }, { d: 'M7 0.8v1.3M1.8 6.7h1.3M3.2 2.9l.9.9M11.1 2.700l-.8.9', stroke: 1.1 }, { d: 'M3 18.8q2.25-2 4.5 0t4.5 0t4.5 0t4.5 0M3 22q2.25-2 4.5 0t4.5 0t4.5 0t4.5 0', stroke: 1.5 }] },
  flightDeck: { ...ship(ICON_SILHOUETTES.enterprise), shapes: [{ d: ICON_SILHOUETTES.enterprise.path }, { d: DECK_AIRCRAFT, stroke: 0.9 }] },
  globe: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M2.5 12a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0 -19 0ZM7 12a5 9.5 0 1 0 10 0a5 9.5 0 1 0 -10 0ZM7.9 12a4.1 9.5 0 1 0 8.2 0a4.1 9.5 0 1 0 -8.2 0ZM2.5 11.5h19v1h-19ZM3.8 7h16.4v.9H3.8ZM3.8 16.1h16.4v.9H3.8Z', evenOdd: true }] },
  mercator: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M3.5 4.5h17q1 0 1 1v13q0 1-1 1h-17q-1 0-1-1v-13q0-1 1-1ZM8.3 4.5h.9v15h-.9ZM14.8 4.5h.9v15h-.9ZM2.5 9h19v.9h-19ZM2.5 14.1h19v.9h-19Z', evenOdd: true }] },
  orders: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M10 4.2a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM10.6 5.2l1.7 0.5L7.3 22.5h-1.2ZM13.4 5.2l-1.7 0.5L16.7 22.5h1.2Z' }, { d: 'M12 0.8v1.5M8.3 16.3q3.7 2 7.4 0', stroke: 1.4 }] },
  ships: ship(ICON_SILHOUETTES.nagato),
  smallCraft: ship(ICON_SILHOUETTES.landingCraft),
  supply: { viewBox: '0 0 24 24', width: 24, height: 24, shapes: [{ d: 'M2.2 22V9q0-3.8 2.1-6q2.1 2.2 2.1 6V22ZM2.2 19.4h4.2v.8h-4.2ZM7.6 22V12.5q0-3.8 2.1-6q2.1 2.2 2.1 6V22ZM7.6 19.4h4.2v.8h-4.2ZM13.5 12.4a4.2 1.4 0 0 0 8.4 0v8a4.2 1.4 0 0 1-8.4 0ZM13.5 15.2a4.2 1.4 0 0 0 8.4 0v.8a4.2 1.4 0 0 1-8.4 0Z', evenOdd: true }, { d: 'M13.5 11.2a4.2 1.4 0 1 0 8.4 0a4.2 1.4 0 1 0 -8.4 0Z' }] },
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
          <path key={shape.d} d={shape.d} fill="currentColor" fillRule={shape.evenOdd ? 'evenodd' : undefined} />
        ) : (
          <path key={shape.d} d={shape.d} fill="none" stroke="currentColor" strokeWidth={shape.stroke} strokeLinecap="round" strokeLinejoin="round" />
        ),
      )}
    </svg>
  )
}
