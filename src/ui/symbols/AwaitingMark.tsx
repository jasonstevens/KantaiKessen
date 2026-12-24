/** The mark of a force awaiting orders: its own diamond from the chart, filled amber (`chart/draw.ts`). */
export function AwaitingMark({ label }: { label?: string }) {
  return <i className="awaiting-mark" {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })} />
}
