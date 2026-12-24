import type { Command } from '../sim/command.ts'
import type { SimTime } from '../sim/core/clock.ts'
import type { Navy } from '../sim/data/schema.ts'
import type { DiaryView } from '../sim/diaryView.ts'
import type { Side } from '../sim/unit/taskForce.ts'
import type { MessageView, SideView } from '../sim/view.ts'
import type { AlertAction, AlertSettings } from './alerts.ts'
import type { ChartPlace } from './saves.ts'

/** How many times faster than real time the war can run; the last is eight hours a second. */
export const COMPRESSIONS: readonly number[] = [1, 10, 60, 600, 3600, 14400, 28800]

/** The war's clock. */
export interface Clock {
  paused: boolean
  /** The speed the player chose: nothing but the player changes it. */
  chosen: number
  /** The speed it runs at, or would if it weren't stopped: the one chosen, unless an alert has slowed it or a strike is being watched. */
  speed: number
  /** The speed it runs at once it is started again. */
  resumesAt: number
  /** An alert has slowed it to real time, until it is started again or a speed is chosen. */
  slowed: boolean
  /** It has run since this war was begun or loaded. */
  hasRun: boolean
}

/** A scenario a war can open from. */
export interface ScenarioChoice {
  id: string
  name: string
  startTime: SimTime
}

/** A what-if a war can be started with: ships that never came, brought in on its side. */
export interface WhatIfChoice {
  id: string
  name: string
  side: Side
  /** The navy of its ships, whose flag it shows. */
  navy: Navy
  summary: string
  /** The ships it brings, by name, and the day each arrives. */
  ships: { name: string; arrives: SimTime }[]
}

/**
 * One member per line, in name order. Those with a `requestId` are each answered by a `done` or a `failed` with it.
 * Saves are written and read here, not on the page's own thread, so a long war's never holds up the interface.
 */
export type ToWorker =
  | { type: 'alertSettings'; settings: AlertSettings }
  /** Save the war now if it has changed, as the page is hidden or closing. */
  | { type: 'autosave' }
  | { type: 'autosaveSetting'; on: boolean }
  /** Where the player has the chart now, to be kept with a save. */
  | { type: 'chart'; place: ChartPlace }
  | { type: 'command'; command: Command }
  /** The whole of the side's war diary, answered by a `diary`: a view carries only the latest of it. */
  | { type: 'diary' }
  | { type: 'init'; mask: ArrayBuffer; fineMask: ArrayBuffer }
  /** Puts the war back as the save of this name has it. */
  | { type: 'load'; requestId: number; name: string }
  /** Adds the war in a file to the saves, if it passes its checks; answered with the name it was given. */
  | { type: 'loadFile'; requestId: number; file: Blob }
  /** `staffFleet`: the player's staff runs the fleet from the start ("Fleet operations"). */
  | { type: 'new'; seed: number; side: Side; scenario: string; whatIfs: string[]; staffFleet?: boolean }
  | { type: 'save'; requestId: number; name: string }
  /** Makes a file of a save, or of the war as it is now under a name; answered with the file. */
  | { type: 'saveFile'; requestId: number; save: string }
  | { type: 'saveWarFile'; requestId: number; name: string }
  /**
   * The clock: stopped or started, the speed the player has chosen, and the speed it is held to while a strike is watched,
   * none to hold it no longer. Starting it, or choosing a speed, lets go of a slowing.
   */
  | { type: 'time'; paused?: boolean; compression?: number; limit?: number | null }
  | { type: 'watch'; shipId: string | undefined }

/** What a request brought back: a file to be kept, under a name, or the name a save was given. */
export interface Answer {
  name: string
  file?: Blob
}

/** One member per line, in name order. */
export type FromWorker =
  | { type: 'alerts'; alerts: { message: MessageView; action: AlertAction }[] }
  /** An autosave could not be stored: said once, until one is again. */
  | { type: 'autosaveFailed'; reason: string }
  | { type: 'diary'; entries: DiaryView[] }
  | { type: 'done'; requestId: number; answer?: Answer }
  | { type: 'failed'; requestId: number; reason: string }
  /** The new war asked for could not be opened. A war in progress is as it was. */
  | { type: 'newWarFailed' }
  /** The game's data could not be made ready, so no war can be started or loaded. */
  | { type: 'notReady' }
  | { type: 'refused'; reason: string }
  | { type: 'scenarios'; scenarios: ScenarioChoice[]; whatIfs: WhatIfChoice[] }
  /** `stopped`: the war stopped on an error (`warStopped`), and this is the last that can be shown of it. */
  | { type: 'view'; view: SideView; clock: Clock; stopped: boolean }
  | { type: 'warned'; reason: string; about?: 'unloading' }
  /** An error in the simulation has stopped the war in progress, which can't go on or be saved as it is. */
  | { type: 'warStopped' }
