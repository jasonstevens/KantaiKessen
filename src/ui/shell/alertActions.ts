import type { AlertAction } from '../../worker/alerts.ts'

/** One per line, in name order. */
export const ACTION_LABELS: Record<AlertAction, string> = {
  log: 'Log only',
  pause: 'Pause',
  show: 'Show only',
  slow: 'Slow to 1×',
}

/** The order the choices are offered in: the most interrupting first. */
export const ACTION_ORDER: readonly AlertAction[] = ['pause', 'slow', 'show', 'log']
