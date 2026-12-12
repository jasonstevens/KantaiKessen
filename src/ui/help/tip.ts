import type { ManualPageId } from './manual/pages.ts'

/** What a control's tooltip says beyond its name. */
export interface TipMore {
  /** What it does, in one line: shown while hints are on. */
  line?: string | undefined
  /** The Field Manual page that explains it, opened by "?" or F1 while the pointer is on it. */
  page?: ManualPageId | undefined
  /** Its key, shown at the tooltip's corner. */
  keys?: string | undefined
  /** Why it can't be used now: shown whether hints are on or off, since it answers what the player just tried. */
  why?: string | undefined
}

/**
 * The attributes that give an element its tooltip, drawn by `TooltipLayer` in place of the browser's own `title`.
 * Spread them onto the element: `<button {...tip('Ruler', { line: 'Drag on the chart to measure.' })}>`.
 */
export function tip(name: string, more: TipMore = {}): Record<string, string> {
  const attributes: Record<string, string> = { 'data-tip': name }
  if (more.line) attributes['data-tip-line'] = more.line
  if (more.page) attributes['data-tip-page'] = more.page
  if (more.keys) attributes['data-tip-keys'] = more.keys
  if (more.why) attributes['data-tip-why'] = more.why
  return attributes
}

/**
 * A disabled control's tooltip: its name and the first reason that holds, or nothing while none does. Give the
 * reasons in the order the player meets them: `whyTip('Detach', picked.length === 0 && 'Tick the ships to detach.')`.
 */
export function whyTip(name: string, ...reasons: readonly (string | false | undefined)[]): Record<string, string> {
  const why = reasons.find(reason => typeof reason === 'string')
  return why ? tip(name, { why }) : {}
}

/** A tooltip only where there is something to say. */
export function tipIf(name: string | undefined, more?: TipMore): Record<string, string> {
  return name ? tip(name, more) : {}
}
