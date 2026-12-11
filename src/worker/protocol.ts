import type { Command } from '../sim/command.ts'
import type { SimTime } from '../sim/core/clock.ts'
import type { SimState } from '../sim/state.ts'
import type { Side } from '../sim/unit/taskForce.ts'
import type { MessageView, SideView } from '../sim/view.ts'
import type { AlertAction, AlertSettings } from './alerts.ts'

/** How many times faster than real time the war can run; the last is eight hours a second. */
export const COMPRESSIONS: readonly number[] = [1, 10, 60, 600, 3600, 14400, 28800]

/** A scenario a war can open from. */
export interface ScenarioChoice {
  id: string
  name: string
  startTime: SimTime
}

/** One member per line, in name order. */
export type ToWorker =
  | { type: 'alertSettings'; settings: AlertSettings }
  | { type: 'command'; command: Command }
  | { type: 'init'; mask: ArrayBuffer }
  | { type: 'load'; state: SimState; side: Side }
  | { type: 'new'; seed: number; side: Side; scenario: string }
  | { type: 'save'; requestId: number }
  | { type: 'time'; paused?: boolean; compression?: number }
  | { type: 'watch'; shipId: string | undefined }

/** One member per line, in name order. */
export type FromWorker =
  | { type: 'alerts'; alerts: { message: MessageView; action: AlertAction }[] }
  | { type: 'refused'; reason: string }
  | { type: 'saved'; requestId: number; state: SimState; side: Side }
  | { type: 'scenarios'; scenarios: ScenarioChoice[] }
  | { type: 'view'; view: SideView; paused: boolean; compression: number }
