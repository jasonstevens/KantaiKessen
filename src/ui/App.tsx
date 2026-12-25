import { type ComponentProps, type ReactNode, Suspense, lazy, useEffect, useRef, useState } from 'react'
import { formatTime } from '../sim/core/clock.ts'
import type { DiaryView } from '../sim/diaryView.ts'
import type { BaseView, FlotillaView, MessageView, ShipView, TaskForceView } from '../sim/view.ts'
import type { Position } from '../sim/world/geometry.ts'
import { alertKindOf } from '../worker/alerts.ts'
import { COMPRESSIONS } from '../worker/protocol.ts'
import type { ChartPlace } from '../worker/saves.ts'
import { BATTLE_SCALE } from './chart/battle.ts'
import { Chart } from './chart/Chart.tsx'
import { ActionReport } from './panels/ActionReport.tsx'
import { AirLine } from './panels/AirLine.tsx'
import { AirOperations } from './panels/AirOperations.tsx'
import { BasePanel } from './panels/BasePanel.tsx'
import { ContactPanel } from './panels/ContactPanel.tsx'
import { LandHere } from './panels/LandHere.tsx'
import { LandingBlock } from './panels/LandingBlock.tsx'
import { type LandingPlace, forceOff, placeOf } from './panels/landingWords.ts'
import { type AdmiralsList, AdmiralsPanel } from './panels/AdmiralsPanel.tsx'
import { LookOrder } from './panels/LookOrder.tsx'
import { forceAir } from './panels/forceAir.ts'
import { lookForPlan, lookers, whyNoLook } from './panels/lookers.ts'
import { MarchPanel } from './panels/MarchPanel.tsx'
import { IntelligencePanel } from './panels/IntelligencePanel.tsx'
import { WarEndDialog } from './war/WarEndDialog.tsx'
import { WarPanel } from './war/WarPanel.tsx'
import { type LoneParts, ShipPanel } from './panels/ShipPanel.tsx'
import { TaskForceLogistics } from './panels/TaskForceLogistics.tsx'
import { DisabledShip, disabledShipChoices } from './panels/DisabledShip.tsx'
import { TaskForceFuel, dryShipChoices } from './panels/TaskForceFuel.tsx'
import { TaskForceMission } from './panels/TaskForceMission.tsx'
import { FUNCTION_HELP, type TaskForceFunction, TaskForcePanel } from './panels/TaskForcePanel.tsx'
import { LoadDialog } from './save/LoadDialog.tsx'
import { SaveDialog } from './save/SaveDialog.tsx'
import type { SavesActions } from './save/SavesList.tsx'
import { keepFile } from './save/keepFile.ts'
import { NewWarDialog } from './setup/NewWarDialog.tsx'
import { SetupScreen } from './setup/SetupScreen.tsx'
import type { WarChosen } from './setup/WarChoice.tsx'
import { AlertSettingsDialog } from './shell/AlertSettingsDialog.tsx'
import { Alerts } from './shell/Alerts.tsx'
import { PROPOSAL, withProposal } from './shell/alertStack.ts'
import { CLEAR_SIZE_START, type ChartLayer, ChartLayers, DEFAULT_LAYERS } from './shell/ChartLayers.tsx'
import { ForcesTree } from './shell/ForcesTree.tsx'
import { MessageLog } from './shell/MessageLog.tsx'
import { StaffPlans } from './panels/StaffPlans.tsx'
import { StaffSettings } from './shell/StaffSettings.tsx'
import { Trouble } from './shell/Trouble.tsx'
import { type AwaitedForce, awaitedForce } from './sim/awaitedForce.ts'
import { TopBar } from './shell/TopBar.tsx'
import { useSim } from './sim/useSim.ts'
import { HelpProvider } from './help/HelpContext.tsx'
import { FieldManual, type ManualPlace } from './help/manual/FieldManual.tsx'
import type { ManualPageId } from './help/manual/pages.ts'
import { pageUnderPointer } from './help/TooltipLayer.tsx'
import { isKey, typing } from './help/keys.ts'
import { KeysCard } from './help/KeysTable.tsx'
import { useStaffNotes } from './help/staffNotes.ts'
import { SettingsDialog } from './shell/SettingsDialog.tsx'
import { StrikeWatch } from './shell/StrikeWatch.tsx'
import { type WatchStage, type Watched, atStage, stageOf, watchedStrike } from './shell/strikeWatch.ts'

const NO_FLOTILLAS: readonly FlotillaView[] = []
const NO_MESSAGES: readonly MessageView[] = []
/** Where the browser keeps "Keep the list open". */
const FORCES_KEY = 'kantai-kessen.forces'
/** "?" held this long shows the keys card; let go sooner, it opens the Field Manual. */
const HOLD_MS = 350
/** The gallery and the data it reads come only when it is opened. */
const ShipGallery = lazy(() => import('./gallery/ShipGallery.tsx').then(module => ({ default: module.ShipGallery })))

export function App() {
  const sim = useSim()
  const { view, clock, setPaused, setCompression, setLimit } = sim
  const { paused } = clock
  /** Counts the wars opened, each with where its chart was left, if it is a save that kept it. */
  const [opened, setOpened] = useState<{ key: number; place?: ChartPlace | undefined }>({ key: 0 })
  const staffNotes = useStaffNotes(view?.messages ?? NO_MESSAGES, opened.key)
  const [selectedId, setSelectedId] = useState<number>()
  const [selectedBaseId, setSelectedBaseId] = useState<string>()
  /** A base chosen from "Air groups" opens on its air operations; counted, so choosing it again opens them again. */
  const [baseOnAir, setBaseOnAir] = useState<{ id: string; times: number }>()
  const [selectedContactId, setSelectedContactId] = useState<number>()
  /** An army of the side's on the road, picked on the chart. */
  const [selectedMarchId, setSelectedMarchId] = useState<number>()
  const [selectedShipId, setSelectedShipId] = useState<string>()
  const [admirals, setAdmirals] = useState(false)
  /** The admiral open in the Admirals panel, if one is. */
  const [admiralId, setAdmiralId] = useState<string>()
  /** The fleet open there, if one is, and which of the panel's lists is behind them. */
  const [openFleetId, setOpenFleetId] = useState<number>()
  const [admiralsList, setAdmiralsList] = useState<AdmiralsList>('officers')
  const [intelligence, setIntelligence] = useState(false)
  const [plans, setPlans] = useState(false)
  const [war, setWar] = useState(false)
  /** The sheet open on a task force's card. It outlasts the selection, so it is still open on the next task force. */
  const [sheet, setSheet] = useState<TaskForceFunction>()
  /** The ending the player has closed the dialog on, by its time. */
  const [endSeen, setEndSeen] = useState<number>()
  const [layers, setLayers] = useState<ReadonlySet<ChartLayer>>(new Set(DEFAULT_LAYERS))
  const [clearRadius, setClearRadius] = useState(CLEAR_SIZE_START)
  /** "Ruler": a drag on the chart measures instead of moving it. */
  const [measuring, setMeasuring] = useState(false)
  /** "Set destination": the task force the next click on the chart is the destination of. */
  const [aimingFor, setAimingFor] = useState<number>()
  /** The name the war in progress was last saved or loaded under. */
  const [savedAs, setSavedAs] = useState<string>()
  const [dialog, setDialog] = useState<'alerts' | 'gallery' | 'save' | 'load' | 'newWar' | 'settings'>()
  /** The Field Manual, while it is open: the page it is at, and whether it is folded to a tab. */
  const [manual, setManual] = useState<{ place: ManualPlace; folded: boolean }>()
  /** The page it was last at, where it opens again when nothing on screen names one. */
  const [lastPlace, setLastPlace] = useState<ManualPlace>('clock')
  /** The keys card, up while "?" is held. */
  const [keysCard, setKeysCard] = useState(false)
  /** The task force just ordered formed or detached, so it can be selected when it appears. */
  const [awaited, setAwaited] = useState<AwaitedForce>()
  /** Where the chart was last asked to centre, with a count so the same place can be asked for again. */
  const [focus, setFocus] = useState<{ position: Position; key: number; scale?: number; follow?: boolean }>()
  /** The task force the chart stays with in its battle, by "Battle view". */
  const [battleViewId, setBattleViewId] = useState<number>()
  /** The refusal the player has dismissed, by its count. */
  const [dismissed, setDismissed] = useState(0)
  /** The warning on an order the player has dismissed, by its count. */
  const [dismissedWarning, setDismissedWarning] = useState(0)
  const [dismissedAutosave, setDismissedAutosave] = useState(0)
  const [gallery, setGallery] = useState(false)
  /** The forces list: kept open by the player, or open until the next thing is chosen on the chart. */
  const [forcesPinned, setForcesPinned] = useState(() => localStorage.getItem(FORCES_KEY) === 'pinned')
  const [forcesOpen, setForcesOpen] = useState(true)
  /** Folded by "Hide forces": it stays a rail, pinned or not and whatever is selected, until "Show forces". */
  const [forcesHidden, setForcesHidden] = useState(false)
  /** The strike being watched (`doc/interface.md`, "Watching a strike"). */
  const [watching, setWatching] = useState<Watched>()
  /** How many times the message log has been asked for, by "N more" over the alerts or a report's "War diary", and which part of it. */
  const [logAsked, setLogAsked] = useState<{ times: number; for: 'all' | 'diary' }>({ times: 0, for: 'all' })
  /** The report open, as it was when it was opened. */
  const [reading, setReading] = useState<DiaryView>()
  /** The staff's proposal of special attack has been answered, though the view does not show it yet. */
  const [answered, setAnswered] = useState(false)
  /** How far the watched strike had got at the last view, to set the clock again only as it reaches the next stage. */
  const watchStage = useRef<WatchStage>(undefined)

  // A task force of one ship is that ship: the simulation sends everything about her while her force is selected.
  const selectedForce = view?.taskForces.find(taskForce => taskForce.id === selectedId)
  const loneId = selectedForce?.ships.length === 1 ? selectedForce.ships[0]?.id : undefined
  useEffect(() => {
    if (loneId === undefined) return
    sim.watch(loneId)
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [loneId])

  // Esc gives up choosing a destination, before anything else it would close.
  useEffect(() => {
    if (aimingFor === undefined) return
    const onKey = (event: KeyboardEvent) => {
      if (!isKey('close', event) || typing(event)) return
      event.stopImmediatePropagation()
      setAimingFor(undefined)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [aimingFor])

  // Space pauses; plus and minus change compression. Not while typing in a field or a dialog.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (typing(event) || dialog || !view) return
      // From the speed it goes at, or would. Where an alert has slowed it, faster is back to the speed chosen.
      const slowed = clock.slowed && !paused
      const index = COMPRESSIONS.indexOf(slowed ? clock.speed : clock.resumesAt)
      if (isKey('pause', event)) {
        event.preventDefault()
        setPaused(!paused)
      } else if (isKey('faster', event) && index < COMPRESSIONS.length - 1) {
        setCompression(slowed ? clock.chosen : COMPRESSIONS[index + 1]!)
      } else if (isKey('slower', event) && index > 0) {
        setCompression(COMPRESSIONS[index - 1]!)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paused, clock, dialog, view, setPaused, setCompression])

  // A watched strike is followed view by view, and the clock held to its rate as it reaches each stage; once it has landed or
  // gone from the plot the clock is let go, at the speed the player chose.
  const viewTime = view?.time
  useEffect(() => {
    if (!view || !watching) return
    const strike = watchedStrike(view, watching)
    if (!strike) {
      stopWatching()
      return
    }
    const stage = stageOf(strike)
    if (stage === watchStage.current) {
      goTo(strike.position, undefined, true)
      return
    }
    watchStage.current = stage
    const next = atStage(stage)
    setLimit(next.limit)
    goTo(strike.position, next.scale, true)
    // Only as the war moves on, not as the player changes the clock.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [viewTime])

  // And a force in its battle view, until its action is over or it is no longer the one selected.
  const inBattleView = battleViewId === selectedId && selectedForce?.engaged ? selectedForce : undefined
  if (battleViewId !== undefined && !inBattleView) setBattleViewId(undefined)
  useEffect(() => {
    if (inBattleView && !watching) goTo(inBattleView.position, undefined, true)
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [viewTime])

  // F1, or "?" tapped, opens the Field Manual at the page of what is under the pointer, or of the panel open, or where
  // it was left; "?" tapped with the manual open closes it. "?" held shows the keys card until it is let go. Not
  // while typing in a field.
  const held = useRef<{ timer: number; shown: boolean }>(undefined)
  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      if (typing(event) || dialog) return
      if (isKey('manual', event) && !isKey('keysCard', event)) {
        event.preventDefault()
        openManual(pageUnderPointer() ?? contextPage())
      } else if (isKey('keysCard', event)) {
        event.preventDefault()
        if (event.repeat || held.current) return
        const press = { timer: window.setTimeout(() => {
          press.shown = true
          setKeysCard(true)
        }, HOLD_MS), shown: false }
        held.current = press
      }
    }
    // Shift may be let go before the "?" key, which then comes up as "/".
    const onUp = (event: KeyboardEvent) => {
      const press = held.current
      if (!press || !['?', '/', 'Shift'].includes(event.key)) return
      held.current = undefined
      window.clearTimeout(press.timer)
      if (press.shown) setKeysCard(false)
      else if (manual && !manual.folded) setManual(undefined)
      else openManual(pageUnderPointer() ?? contextPage())
    }
    const onBlur = () => {
      if (held.current) window.clearTimeout(held.current.timer)
      held.current = undefined
      setKeysCard(false)
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  })

  // A task force just formed is selected as soon as the simulation shows it, and forgotten if its order is refused.
  const formed = awaited && view && awaitedForce(awaited, view.taskForces.map(taskForce => taskForce.id), sim.refusal?.count ?? 0)
  if (formed !== undefined) {
    setAwaited(undefined)
    if (formed !== 'refused') {
      setSelectedId(formed)
      setSelectedBaseId(undefined)
    }
  }
  // Another war has its own ending to tell of, though most end at the same time.
  if (endSeen !== undefined && view && !view.ended) setEndSeen(undefined)

  function select(taskForceId: number | undefined, baseId: string | undefined, contactId?: number, marchId?: number): void {
    setSelectedMarchId(marchId)
    setSelectedId(taskForceId)
    setSelectedBaseId(baseId)
    setSelectedContactId(contactId)
    setBaseOnAir(undefined)
    setAimingFor(undefined)
    selectShip(undefined)
    if (taskForceId !== undefined || baseId !== undefined || contactId !== undefined || marchId !== undefined) {
      setAdmirals(false)
      setIntelligence(false)
      setPlans(false)
      setWar(false)
      // Something chosen gives the chart the list's room; choosing from the list itself keeps it open.
      setForcesOpen(false)
    }
  }

  /** Opens a ship's own panel, and has the simulation send everything about her. */
  function selectShip(shipId: string | undefined): void {
    if (shipId === selectedShipId) return
    setAimingFor(undefined)
    setSelectedShipId(shipId)
    sim.watch(shipId)
  }

  function shipPanel(taskForce: TaskForceView, ship: ShipView, lone?: LoneParts): ReactNode {
    const current = view
    if (!current) return null
    return (
            <ShipPanel
              key={ship.id}
              ship={ship}
              taskForce={taskForce}
              detail={current.detail?.shipId === ship.id ? current.detail : undefined}
              marks={current.battle.marks}
              time={current.time}
              onBack={() => selectShip(undefined)}
              onClose={() => select(undefined, undefined)}
              onTakeConn={() => sim.send({ type: 'TakeConn', shipId: ship.id })}
              onReleaseConn={() => sim.send({ type: 'ReleaseConn', shipId: ship.id })}
              onHelm={(heading, speedKnots) => sim.send({ type: 'SetHelm', shipId: ship.id, heading, speedKnots })}
              onTarget={mark => sim.send({ type: 'SetTarget', shipId: ship.id, mark })}
              onFireTorpedoes={() => sim.send({ type: 'FireTorpedoes', shipId: ship.id })}
              onDecide={(decisionId, accept) => sim.send({ type: 'Decide', shipId: ship.id, decisionId, accept })}
              onDeferRefit={defer => sim.send({ type: 'DeferRefit', shipId: ship.id, defer })}
              onKeepShip={keep => sim.send({ type: 'KeepShip', shipId: ship.id, keep })}
              lone={lone}
            />
    )
  }

  /** Opens a fleet in the Admirals panel, or, with none given, the list of them. */
  function openFleet(id: number | undefined): void {
    select(undefined, undefined)
    setAdmiralId(undefined)
    setOpenFleetId(id)
    setAdmiralsList('fleets')
    setAdmirals(true)
    setIntelligence(false)
    setPlans(false)
    setWar(false)
  }

  function openPlans(): void {
    select(undefined, undefined)
    setAdmirals(false)
    setIntelligence(false)
    setWar(false)
    setPlans(!plans)
  }

  /** An enemy base's panel, where a look at it is ordered, with the chart on it. */
  function lookAt(baseId: string): void {
    select(undefined, baseId)
    const base = view?.bases.find(candidate => candidate.id === baseId)
    if (base) goTo(base.marker)
  }

  /** The Field Manual page about the panel open now. */
  function contextPage(): ManualPageId | undefined {
    if (!view) return undefined
    if (view.contacts.some(contact => contact.id === selectedContactId)) return 'detection'
    if (view.taskForces.some(taskForce => taskForce.id === selectedId)) return sheet ? FUNCTION_HELP[sheet].page : 'taskForces'
    if (selectedBaseId !== undefined) return 'supply'
    if (admirals) return 'admirals'
    if (intelligence) return 'intelligence'
    if (war) return 'score'
    return undefined
  }

  function openManual(page?: ManualPageId): void {
    const place = page ?? lastPlace
    setLastPlace(place)
    setManual({ place, folded: false })
  }

  /** Shows a place on the chart, moving it only where that could not be seen; `follow` keeps it in the middle. */
  function goTo(position: Position, scale?: number, follow?: boolean): void {
    setFocus({ position, key: (focus?.key ?? 0) + 1, ...(scale !== undefined && { scale }), ...(follow && { follow }) })
  }

  /** "Battle view": the chart closes in on a force in action and stays with it. Pressed again, it is let go. */
  function battleView(taskForce: TaskForceView): void {
    if (battleViewId === taskForce.id) {
      setBattleViewId(undefined)
      return
    }
    setBattleViewId(taskForce.id)
    goTo(taskForce.position, BATTLE_SCALE * 4)
  }

  /** "Watch": the chart goes to the strike and follows it, and the clock is slowed to see it. Pressed again, it stops. */
  function watch(watched: Watched): void {
    if (!view) return
    if (watching?.kind === watched.kind && watching.id === watched.id) {
      stopWatching()
      return
    }
    const strike = watchedStrike(view, watched)
    if (!strike) return
    const stage = stageOf(strike)
    const next = atStage(stage)
    setLimit(next.limit)
    goTo(strike.position, next.scale)
    watchStage.current = stage
    setWatching(watched)
  }

  /** "Stop watching", or the strike home or gone: the chart stays where it is, and the clock goes back to what it was. */
  function stopWatching(): void {
    if (!watching) return
    setLimit(undefined)
    setWatching(undefined)
  }

  /** Another war takes the last one's place: nothing said of that one, or set for it, is left over. */
  function warOpened(place?: ChartPlace, name?: string): void {
    setSavedAs(name)
    setOpened({ key: opened.key + 1, place })
    setDismissed(sim.refusal?.count ?? 0)
    setDismissedWarning(sim.warning?.count ?? 0)
    setDismissedAutosave(sim.autosaveFailure?.count ?? 0)
    stopWatching()
    setBattleViewId(undefined)
    setMeasuring(false)
    setAimingFor(undefined)
    setSheet(undefined)
    setReading(undefined)
  }

  /** What the saved games can do, on the front page and in "Load game". */
  const saves: SavesActions = {
    onLoad: async save => {
      select(undefined, undefined)
      setAwaited(undefined)
      await sim.load(save)
      warOpened(save.asLeft?.chart, save.autosave ? save.autosave.of : save.name)
      setEndSeen(undefined)
    },
    onToFile: async save => keepFile(await sim.saveFile({ save })),
    onFromFile: sim.loadFile,
  }

  function startWar(chosen: WarChosen): void {
    select(undefined, undefined)
    setAwaited(undefined)
    warOpened()
    sim.newWar(chosen.scenario, chosen.side, chosen.whatIfs, chosen.fleet === 'staff')
  }

  if (sim.notReady) return <Trouble title="The game could not be loaded" text="Part of it did not arrive, or could not be read. Check the connection, then try again. Your saved games are untouched." action="Try again" onAction={sim.tryAgain} />
  if (!view && sim.newWarFailed) return <Trouble title="The war could not be opened" text="Something went wrong in the game as it was set up. Try another start date, or load a saved game." action="Back" onAction={sim.dismissNewWarFailed} />
  if (!sim.ready) return <p className="loading">Loading the chart…</p>
  if (!view && gallery) {
    return (
      <Suspense fallback={<p className="loading">Opening the ship gallery…</p>}>
        <ShipGallery onClose={() => setGallery(false)} />
      </Suspense>
    )
  }
  // Until the view has the answer, the proposal is not shown again; from then, another may be.
  const proposed = view?.specialAttack?.standing === 'proposed'
  if (answered && !proposed) setAnswered(false)

  if (!view) return <SetupScreen scenarios={sim.scenarios} whatIfs={sim.whatIfs} onStart={startWar} {...saves} onGallery={() => setGallery(true)} />

  const current = view
  /** The chart goes to a message's place, and what it speaks of is selected. */
  function goToMessage(message: MessageView): void {
    const owner = message.shipId === undefined ? undefined : current.taskForces.find(taskForce => taskForce.shipIds.includes(message.shipId as string))
    if (owner && message.shipId !== undefined) {
      // A message about one of the side's ships at sea opens her panel.
      select(owner.id, undefined)
      selectShip(message.shipId)
    } else if (message.contactId !== undefined && current.contacts.some(contact => contact.id === message.contactId)) select(undefined, undefined, message.contactId)
    else if (message.taskForceId !== undefined && current.taskForces.some(taskForce => taskForce.id === message.taskForceId)) select(message.taskForceId, undefined)
    else if (message.baseId !== undefined) select(undefined, message.baseId)
    if (message.position) goTo(message.position)
  }
  /** The report of what a message tells of: by its entry in the diary, or for the claims made as an action ended by the action. */
  const reportFor = (message: MessageView): DiaryView | undefined => message.kind === 'battleBegins' ? undefined : current.diary.latest.find(entry => entry.report && (message.report === undefined ? message.engagementId !== undefined && entry.report.engagementId === message.engagementId : entry.id === message.report))
  /** An entry of the war diary opens its report, or its ship, base and place. */
  function goToEntry(entry: DiaryView): void {
    if (entry.report) {
      setReading(entry)
      return
    }
    if (!goToShip(entry.shipId) && entry.baseId !== undefined) select(undefined, entry.baseId)
    const at = entry.position ?? current.bases.find(base => base.id === entry.baseId)?.marker
    if (at) goTo(at)
  }
  const portOfShip = (shipId: string): BaseView | undefined => current.bases.find(base => base.ships.some(ship => ship.id === shipId))
  /** Opens the panel of one of the side's ships, at sea or by the base she lies at; false where she is gone. */
  function goToShip(shipId: string | undefined): boolean {
    if (shipId === undefined) return false
    const owner = current.taskForces.find(taskForce => taskForce.shipIds.includes(shipId))
    const port = owner ? undefined : portOfShip(shipId)
    if (port) {
      select(undefined, port.id)
      goTo(port.marker)
    }
    if (!owner) return port !== undefined
    select(owner.id, undefined)
    selectShip(shipId)
    goTo(owner.position)
    return true
  }

  const selected = view.taskForces.find(taskForce => taskForce.id === selectedId)
  const ownSquadrons = selected ? view.squadrons.filter(squadron => squadron.taskForceId === selected.id) : []
  const aiming = selected !== undefined && aimingFor === selected.id
  const air = selected && forceAir(ownSquadrons, view.flights, view.airOrders)
  const selectedBase = selected ? undefined : view.bases.find(base => base.id === selectedBaseId)
  const selectedContact = view.contacts.find(contact => contact.id === selectedContactId)
  const selectedMarch = view.marches.find(march => march.own && march.id === selectedMarchId)
  const baseSquadrons = selectedBase ? view.squadrons.filter(squadron => 'baseId' in squadron.home && squadron.home.baseId === selectedBase.id) : []
  /** A task force of one ship is commanded as that ship: her panel is the force's. */
  const loneShip = selected?.ships.length === 1 ? selected.ships[0] : undefined
  const selectedShip = loneShip ?? selected?.ships.find(ship => ship.id === selectedShipId)
  const foldForces = forcesHidden || (!forcesPinned && !forcesOpen && (selected !== undefined || selectedBase !== undefined || selectedContact !== undefined || selectedMarch !== undefined))
  const refusal = sim.refusal && sim.refusal.count > dismissed ? sim.refusal : undefined
  const warning = sim.warning && sim.warning.count > dismissedWarning ? sim.warning : undefined
  const autosaveFailure = sim.autosaveFailure && sim.autosaveFailure.count > dismissedAutosave ? sim.autosaveFailure : undefined
  // The next number not yet used by a "Task force N" of the side's, or by one of the war's own "Task Force N".
  const numbers = view.taskForces.map(taskForce => /^Task force (\d+)$/i.exec(taskForce.name)?.[1]).filter(number => number !== undefined).map(Number)
  const suggestedName = `Task force ${Math.max(0, ...numbers) + 1}`
  const landingBlock = (force: TaskForceView | undefined, place: LandingPlace | undefined, more: Pick<ComponentProps<typeof LandingBlock>, 'force' | 'onBase'>): ReactNode => (
    <LandingBlock
      party={force?.landingParty}
      place={place}
      time={current.time}
      onLand={base => force && sim.send({ type: 'Land', taskForceId: force.id, base })}
      onTakeOff={stop => force && sim.send({ type: 'TakeMenOff', taskForceId: force.id, ...(stop && { stop }) })}
      onLandOrders={(base, attack) => sim.send({ type: 'SetLandOrders', base, attack })}
      {...more}
    />
  )
  /** The landing at a base, on its own panel: where the side's men are fighting there, or a force that has or could take men lies off. */
  const landingAt = (base: BaseView): ReactNode => {
    const force = forceOff(base.id, current.taskForces)
    if (!force && !(base.ashore && (base.side === current.side || base.ashore.side === current.side))) return undefined
    return landingBlock(force, placeOf(base, current.side), { force: force && { name: force.name, onOpen: () => select(force.id, undefined) } })
  }
  const awaitForce = (): void => setAwaited({ among: view.taskForces.map(taskForce => taskForce.id), refusals: sim.refusal?.count ?? 0 })
  const watched = watching && watchedStrike(view, watching)
  // What has happened since it was opened is in it: another strike, a ship gone down.
  const report = reading && (view.diary.latest.find(entry => entry.id === reading.id) ?? reading)
  const watchingFlight = watching?.kind === 'flight' ? watching.id : undefined

  const waiting = proposed && !answered
  const alerts = withProposal(sim.alerts, waiting, view.messages)
  const answerSpecial = (authorised: boolean): void => {
    setAnswered(true)
    sim.send({ type: 'SetSpecialAttack', authorised })
  }
  /** Authorised or withdrawn under Air operations: where the proposal still waits, that is its answer, and a clock it was holding goes on. */
  const orderSpecial = (authorised: boolean): void => {
    if (!waiting) {
      sim.send({ type: 'SetSpecialAttack', authorised })
      return
    }
    answerSpecial(authorised)
    sim.dismissAlerts([PROPOSAL])
    if (alerts.some(alert => alert.key === PROPOSAL && alert.holding) && !alerts.some(alert => alert.key !== PROPOSAL && alert.holding)) setPaused(false)
  }

  return (
    <HelpProvider value={{ openManual }}>
    <div className={foldForces ? 'app forces-folded' : 'app'}>
      <TopBar
        side={view.side}
        time={view.time}
        paused={paused}
        stopped={sim.stopped}
        compression={clock.chosen}
        speed={clock.speed}
        onPaused={setPaused}
        onCompression={setCompression}
        contactsHeld={view.contacts.filter(contact => contact.held).length}
        onAdmirals={() => {
          select(undefined, undefined)
          setAdmirals(!admirals)
          setIntelligence(false)
          setPlans(false)
          setWar(false)
        }}
        onIntelligence={() => {
          select(undefined, undefined)
          setAdmirals(false)
          setIntelligence(!intelligence)
          setPlans(false)
          setWar(false)
        }}
        onWar={() => {
          select(undefined, undefined)
          setAdmirals(false)
          setPlans(false)
          setWar(!war)
          setIntelligence(false)
        }}
        onAlertSettings={() => setDialog('alerts')}
        onGallery={() => setDialog('gallery')}
        onNewWar={() => setDialog('newWar')}
        onSave={() => setDialog('save')}
        onLoad={() => setDialog('load')}
        onManual={() => (manual && !manual.folded ? setManual(undefined) : openManual(contextPage()))}
        onSettings={() => setDialog('settings')}
      />
      <div className="body">
        <ForcesTree
          view={view}
          selectedId={selected?.id}
          selectedBaseId={selectedBase?.id}
          folded={foldForces}
          pinned={forcesPinned}
          onFold={folded => {
            setForcesHidden(folded)
            setForcesOpen(!folded)
          }}
          onPin={pinned => {
            setForcesPinned(pinned)
            if (pinned) localStorage.setItem(FORCES_KEY, 'pinned')
            else localStorage.removeItem(FORCES_KEY)
          }}
          onStaffFleet={on => sim.send({ type: 'SetStaff', what: 'operations', on })}
          footer={<StaffSettings side={view.side} staff={view.staff} onStaff={(what, on) => sim.send({ type: 'SetStaff', what, on })} plans={view.plans.length} plansOpen={plans} onPlans={openPlans} />}
          onTaskForce={id => {
            select(id, undefined)
            setForcesOpen(true)
            const taskForce = view.taskForces.find(candidate => candidate.id === id)
            if (taskForce) goTo(taskForce.position)
          }}
          onBase={id => {
            select(undefined, id)
            setForcesOpen(true)
            const base = view.bases.find(candidate => candidate.id === id)
            if (base) goTo(base.marker)
          }}
          onAirGroup={id => {
            select(undefined, id)
            setBaseOnAir({ id, times: (baseOnAir?.times ?? 0) + 1 })
            setForcesOpen(true)
            const base = view.bases.find(candidate => candidate.id === id)
            if (base) goTo(base.marker)
          }}
        />
        <div className="centre">
        <main className="main">
          <Chart
            taskForces={view.taskForces}
            bases={view.bases}
            contacts={view.contacts}
            flights={view.flights}
            raids={view.raids}
            flotillas={layers.has('smallCraft') ? view.flotillas : NO_FLOTILLAS}
            layers={layers}
            clearRadius={clearRadius}
            squadrons={view.squadrons}
            searches={view.searches}
            enemyAir={view.enemyAir}
            placed={view.enemyFleet.places}
            weather={view.weather}
            weatherNext={view.weatherNext}
            measuring={measuring}
            aiming={aiming}
            battle={view.battle}
            selectedShipId={selectedShip?.id}
            onShip={(shipId, taskForceId) => {
              select(taskForceId, undefined)
              selectShip(shipId)
            }}
            onMark={(mark, contactId) => {
              // With the conn of a ship, a click on an enemy gives her that target; otherwise it opens the contact.
              if (selectedShip?.conned) sim.send({ type: 'SetTarget', shipId: selectedShip.id, mark })
              else if (contactId !== undefined) select(undefined, undefined, contactId)
            }}
            time={view.time}
            clock={{ at: sim.viewAt, rate: paused ? 0 : clock.speed }}
            mask={sim.mask}
            side={view.side}
            selectedId={selectedId}
            selectedContactId={selectedContact?.id}
            selectedBaseId={selectedBase?.id}
            focus={focus}
            onMoved={() => setBattleViewId(undefined)}
            opened={opened}
            onRest={sim.chartAt}
            marches={view.marches}
            roads={view.roads}
            selectedMarchId={selectedMarch?.id}
            onMarch={id => select(undefined, undefined, undefined, id)}
            onSelect={(taskForceId, baseId, contactId) => select(taskForceId, baseId, contactId)}
            onDestination={(position, baseId) => {
              // A click on a base sends the task force to the base itself, close enough to enter port, or off an enemy's.
              const base = view.bases.find(candidate => candidate.id === baseId)
              if (selected) sim.send({ type: 'SetRoute', taskForceId: selected.id, destination: base?.position ?? position, ...(base && { base: base.id }) })
              setAimingFor(undefined)
            }}
          >
            <ChartLayers
              shown={layers}
              onShow={(layer, on) => {
                const next = new Set(layers)
                if (on) next.add(layer)
                else next.delete(layer)
                setLayers(next)
              }}
              measuring={measuring}
              onMeasuring={on => {
                setMeasuring(on)
                if (on) setAimingFor(undefined)
              }}
              clearRadius={clearRadius}
              onClearRadius={setClearRadius}
            />
            {watched && <StrikeWatch strike={watched} onStop={stopWatching} />}
          </Chart>
          {selected && selectedShip && !loneShip && shipPanel(selected, selectedShip)}
          {selected && (!selectedShip || loneShip) && (
            <TaskForcePanel
              key={selected.id}
              lone={loneShip && (parts => shipPanel(selected, loneShip, parts))}
              taskForce={selected}
              taskForces={view.taskForces}
              bases={view.bases}
              contacts={view.contacts}
              time={view.time}
              suggestedName={suggestedName}
              enemyAir={view.enemyAir}
              aiming={aiming}
              onAim={on => {
                setAimingFor(on ? selected.id : undefined)
                if (on) setMeasuring(false)
              }}
              onRightIn={(base, rightIn) => sim.send({ type: 'SetRoute', taskForceId: selected.id, destination: base.position, base: base.id, ...(rightIn && { rightIn }) })}
              sheet={report ? undefined : sheet}
              onSheet={next => {
                setSheet(next)
                setReading(undefined)
              }}
              onClose={() => select(undefined, undefined)}
              underAirAttack={view.airActions.find(action => action.taskForceId === selected.id)?.began}
              aircraftReady={ownSquadrons.length > 0 ? ownSquadrons.reduce((sum, squadron) => sum + squadron.ready, 0) : undefined}
              aircraftAloft={ownSquadrons.reduce((sum, squadron) => sum + squadron.aloft, 0)}
              {...(air && {
                airLine: <AirLine air={air} side={view.side} lone={loneShip !== undefined} onStaff={on => {
                  for (const home of air.homes) sim.send({ type: 'SetAirOrders', home, staff: on })
                }} />,
              })}
              air={<AirOperations squadrons={ownSquadrons} flights={view.flights} orders={view.airOrders} contacts={view.contacts} bases={view.bases} side={view.side} at={selected.position} name={selected.name} time={view.time} onCommand={sim.send} watching={watchingFlight} onWatch={id => watch({ kind: 'flight', id })} taskForce={selected} special={view.specialAttack} onSpecial={orderSpecial} />}
              fuel={<><DisabledShip taskForce={selected} onCommand={sim.send} /><TaskForceFuel part="card" taskForce={selected} taskForces={view.taskForces} onCommand={sim.send} /></>}
              fuelOrders={<TaskForceFuel part="orders" taskForce={selected} taskForces={view.taskForces} onCommand={sim.send} />}
              landing={selected.landingParty && landingBlock(selected, selected.landingParty.at, { onBase: id => select(undefined, id) })}
              mission={<TaskForceMission taskForce={selected} bases={view.bases} contacts={view.contacts} taskForces={view.taskForces} onMission={mission => sim.send({ type: 'SetMission', taskForceId: selected.id, mission })} />}
              logistics={
                <TaskForceLogistics
                  part="carried"
                  taskForce={selected}
                  side={view.side}
                  bases={view.bases}
                  flotillas={view.flotillas.filter(flotilla => flotilla.own && flotilla.taskForceId === selected.id)}
                  onBombard={(baseId, what, stop) => sim.send({ type: 'OrderBombardment', taskForceId: selected.id, baseId, what, ...(stop && { stop }) })}
                  onPatrol={patrol => sim.send({ type: 'SetPatrol', taskForceId: selected.id, patrol })}
                />
              }
              logisticsOrders={
                <TaskForceLogistics
                  part="orders"
                  taskForce={selected}
                  side={view.side}
                  bases={view.bases}
                  flotillas={view.flotillas.filter(flotilla => flotilla.own && flotilla.taskForceId === selected.id)}
                  onBombard={(baseId, what, stop) => sim.send({ type: 'OrderBombardment', taskForceId: selected.id, baseId, what, ...(stop && { stop }) })}
                  onPatrol={patrol => sim.send({ type: 'SetPatrol', taskForceId: selected.id, patrol })}
                />
              }
              onShip={selectShip}
              onAdmiral={id => {
                select(undefined, undefined)
                setAdmiralId(id)
                setOpenFleetId(undefined)
                setAdmirals(true)
              }}
              onFleet={openFleet}
              onOrders={orders => sim.send({ type: 'SetBattleOrders', taskForceId: selected.id, orders })}
              onLaunchTorpedoes={() => sim.send({ type: 'LaunchTorpedoes', taskForceId: selected.id })}
              onBattleView={() => battleView(selected)}
              battleView={battleViewId === selected.id}
              onSpeed={knots => sim.send({ type: 'SetSpeed', taskForceId: selected.id, knots })}
              onClearRoute={() => sim.send({ type: 'ClearRoute', taskForceId: selected.id })}
              onDetach={(shipIds, name) => {
                sim.send({ type: 'DetachShips', taskForceId: selected.id, shipIds, name })
                awaitForce()
              }}
              onEnterPort={baseId => {
                sim.send({ type: 'EnterPort', taskForceId: selected.id, base: baseId })
                // With cargo aboard it lies off until that is ashore, so it is still there to look at.
                if (!selected.cargo) select(undefined, baseId)
              }}
              onJoin={intoId => {
                sim.send({ type: 'JoinTaskForce', taskForceId: selected.id, intoId })
                select(intoId, undefined)
              }}
            />
          )}
          {selectedBase && (
            <BasePanel
              key={baseOnAir?.id === selectedBase.id ? `${selectedBase.id} air ${baseOnAir.times}` : selectedBase.id}
              base={selectedBase}
              {...(baseOnAir?.id === selectedBase.id && { openOn: 'air' as const })}
              side={view.side}
              suggestedName={suggestedName}
              time={view.time}
              aircraftReady={baseSquadrons.length > 0 ? baseSquadrons.reduce((sum, squadron) => sum + squadron.ready, 0) : undefined}
              onClose={() => select(undefined, undefined)}
              air={<AirOperations squadrons={baseSquadrons} flights={view.flights} orders={view.airOrders} contacts={view.contacts} bases={view.bases} side={view.side} at={selectedBase.position} name={selectedBase.name} time={view.time} onCommand={sim.send} watching={watchingFlight} onWatch={id => watch({ kind: 'flight', id })} special={view.specialAttack} onSpecial={orderSpecial} />}
              {...(selectedBase.side !== view.side && {
                look: <LookOrder base={selectedBase} places={view.enemyFleet.places.filter(place => place.baseId === selectedBase.id)} lookers={lookers(view, selectedBase)} why={whyNoLook(view, selectedBase)} time={view.time} onCommand={sim.send} />,
              })}
              flotillas={view.flotillas.filter(flotilla => flotilla.own && flotilla.base === selectedBase.id)}
              bases={view.bases}
              landing={landingAt(selectedBase)}
              {...(selectedBase.side !== view.side && {
                landHere: <LandHere base={selectedBase} side={view.side} bases={view.bases} taskForces={view.taskForces} onBase={id => select(undefined, id)} onTaskForce={id => select(id, undefined)} onSend={id => sim.send({ type: 'SetRoute', taskForceId: id, destination: selectedBase.position, base: selectedBase.id })} />,
              })}
              onMarch={(to, units) => sim.send({ type: 'March', base: selectedBase.id, to, ...(units.length > 0 && { units }) })}
              onMoveFlotilla={(flotillaId, baseId, suppliesTons, men) => sim.send({ type: 'MoveFlotilla', flotillaId, base: baseId, suppliesTons, men })}
              onRebuild={(shipId, classId) => sim.send({ type: 'Rebuild', shipId, class: classId })}
              onDeferRefit={(shipId, defer) => sim.send({ type: 'DeferRefit', shipId, defer })}
              onKeepShip={(shipId, keep) => sim.send({ type: 'KeepShip', shipId, keep })}
              onPatchShip={(shipId, patch) => sim.send({ type: 'PatchShip', shipId, patch })}
              forming={awaited !== undefined}
              onForm={(shipIds, name, loading) => {
                sim.send({ type: 'FormTaskForce', base: selectedBase.id, shipIds, name, loading })
                awaitForce()
              }}
            />
          )}
          {selectedMarch && (
            <MarchPanel
              key={selectedMarch.id}
              march={selectedMarch}
              time={view.time}
              onTurn={order => sim.send({ type: 'TurnMarch', marchId: selectedMarch.id, order })}
              onLandOrders={attack => sim.send({ type: 'SetLandOrders', base: selectedMarch.to, attack })}
              onBase={id => select(undefined, id)}
              onClose={() => select(undefined, undefined)}
            />
          )}
          {selectedContact && <ContactPanel contact={selectedContact} time={view.time} onClose={() => select(undefined, undefined)} />}
          {admirals && !selected && !selectedBase && !selectedContact && !selectedMarch && (
            <AdmiralsPanel
              side={view.side}
              admirals={view.admirals}
              taskForces={view.taskForces}
              bases={view.bases.filter(base => base.side === view.side && base.port !== 'anchorage' && (!base.ashore || base.ashore.heldOut)).map(base => ({ id: base.id, name: base.name.replace(/ \(.*/, '') })).sort((a, b) => a.name.localeCompare(b.name))}
              openId={admiralId}
              onOpen={id => {
                setAdmiralId(id)
                setOpenFleetId(undefined)
              }}
              fleets={view.fleets}
              openFleetId={openFleetId}
              onOpenFleet={openFleet}
              list={admiralsList}
              onList={setAdmiralsList}
              time={view.time}
              onTaskForce={id => {
                select(id, undefined)
                const taskForce = view.taskForces.find(candidate => candidate.id === id)
                if (taskForce) goTo(taskForce.position)
              }}
              onCommand={sim.send}
              onClose={() => setAdmirals(false)}
            />
          )}
          {intelligence && !selected && !selectedBase && !selectedContact && !selectedMarch && (
            <IntelligencePanel
              enemy={view.side === 'japan' ? 'allies' : 'japan'}
              contacts={view.contacts}
              fleet={view.enemyFleet}
              onJudge={(claimId, believed) => sim.send({ type: 'JudgeClaim', claimId, believed })}
              whyNoLook={baseId => whyNoLook(view, view.bases.find(base => base.id === baseId))}
              onLook={lookAt}
              lost={view.lost}
              time={view.time}
              onContact={id => {
                select(undefined, undefined, id)
                const contact = view.contacts.find(candidate => candidate.id === id)
                if (contact) goTo(contact.position)
              }}
              onClose={() => setIntelligence(false)}
            />
          )}
          {plans && !selected && !selectedBase && !selectedContact && !selectedMarch && (
            <StaffPlans
              side={view.side}
              plans={view.plans}
              onRule={(planId, ruling) => sim.send({ type: 'RulePlan', planId, ruling })}
              lookFor={plan => lookForPlan(view, plan)}
              onLook={lookAt}
              onBase={id => {
                const base = view.bases.find(candidate => candidate.id === id)
                if (base) goTo(base.marker)
              }}
              onClose={() => setPlans(false)}
            />
          )}
          {war && !selected && !selectedBase && !selectedContact && !selectedMarch && <WarPanel side={view.side} war={view.war} startTime={view.startTime} time={view.time} over={view.ended !== undefined} onClose={() => setWar(false)} />}
          {report && (
            <ActionReport
              entry={report}
              onClose={() => setReading(undefined)}
              onGoTo={() => report.position && goTo(report.position)}
              onDiary={() => {
                setReading(undefined)
                setLogAsked({ times: logAsked.times + 1, for: 'diary' })
              }}
              canOpen={shipId => view.taskForces.some(taskForce => taskForce.shipIds.includes(shipId)) || portOfShip(shipId) !== undefined}
              onShip={goToShip}
            />
          )}
          <Alerts
            alerts={alerts}
            reportFor={reportFor}
            onReport={setReading}
            side={view.side}
            onGoTo={goToMessage}
            onDismiss={sim.dismissAlerts}
            watchable={message => message.kind === 'airRaidDetected' && message.flightId !== undefined && view.raids.some(raid => raid.id === message.flightId)}
            watching={watching?.kind === 'raid' ? watching.id : undefined}
            onWatch={message => message.flightId !== undefined && watch({ kind: 'raid', id: message.flightId })}
            resumesAt={clock.resumesAt}
            onResume={() => setPaused(false)}
            onMore={() => setLogAsked({ times: logAsked.times + 1, for: 'all' })}
            settings={sim.alertSettings}
            onSet={(message, action) => {
              const forces = message.staff ? 'staff' : 'own'
              sim.setAlertSettings({ ...sim.alertSettings, [forces]: { ...sim.alertSettings[forces], [alertKindOf(message)]: action } })
            }}
            portFor={message => {
              const taskForce = view.taskForces.find(each => each.id === message.taskForceId)
              const base = view.bases.find(candidate => candidate.id === taskForce?.atBase)
              const repairs = base && taskForce?.repairs?.[base.id]
              return base && { id: base.id, name: base.name, ...(repairs !== undefined && { repairs }) }
            }}
            unansweredFor={message => {
              if (message.kind === 'specialAttackProposed') return `It is yours to decide. Refusing costs nothing, and either answer can be changed later under Air operations.${alerts.some(alert => alert.key === PROPOSAL && alert.holding) ? ' The clock goes on when you have answered.' : ''}`
              const disabled = message.kind === 'shipDisabled' ? view.taskForces.find(each => each.id === message.taskForceId)?.disabled : undefined
              if (!disabled?.told || disabled.shipId !== message.shipId || disabled.choice !== undefined || disabled.left !== undefined) return undefined
              return `The staff decides at ${formatTime(disabled.deadline).split(', ')[1]} GMT if you don't.`
            }}
            landingFor={message => {
              const at = view.taskForces.find(taskForce => taskForce.id === message.taskForceId)?.landingParty
              return at?.at?.off && at.aboard > 0 && !at.doing && at.at.landRefused === undefined ? { id: at.at.base, name: at.at.name } : undefined
            }}
            onLand={(message, base) => message.taskForceId !== undefined && sim.send({ type: 'Land', taskForceId: message.taskForceId, base })}
            onEnterPort={(message, baseId) => {
              if (message.taskForceId !== undefined) sim.send({ type: 'EnterPort', taskForceId: message.taskForceId, base: baseId })
              if (selected?.id === message.taskForceId && !selected?.cargo) select(undefined, baseId)
            }}
            refusal={refusal && { reason: refusal.reason, onDismiss: () => setDismissed(refusal.count) }}
            warning={warning && { reason: warning.reason, about: warning.about, onDismiss: () => setDismissedWarning(warning.count) }}
            autosaveFailure={autosaveFailure && { reason: autosaveFailure.reason, onDismiss: () => setDismissedAutosave(autosaveFailure.count) }}
            stopped={sim.stopped ? { onLoad: () => setDialog('load') } : undefined}
            newWarFailed={sim.newWarFailed ? { onDismiss: sim.dismissNewWarFailed } : undefined}
            choicesFor={message => {
              if (message.kind === 'specialAttackProposed') return waiting ? [{ label: 'Refuse', onChoose: () => answerSpecial(false) }, { label: 'Authorise', onChoose: () => answerSpecial(true) }] : []
              const due = message.kind === 'rotationDue' ? view.fleets.find(fleet => fleet.id === message.fleetId) : undefined
              if (due) return [{ label: `Open ${due.name}`, opens: true, onChoose: () => openFleet(due.id) }]
              const leaving = message.kind === 'leavingAdvised' ? view.plans.find(plan => plan.id === message.planId) : undefined
              if (leaving) {
                const rule = (ruling: 'go' | 'hold') => () => sim.send({ type: 'RulePlan', planId: leaving.id, ruling })
                return leaving.standing === 'intended' ? [{ label: 'Go', onChoose: rule('go') }, { label: 'Hold', onChoose: rule('hold') }] : []
              }
              const taskForce = view.taskForces.find(each => each.id === message.taskForceId)
              if (!taskForce) return []
              const decision = taskForce.dryShip
              if (message.kind === 'shipRunningDry' && decision && decision.shipId === message.shipId) {
                const decisionId = decision.id
                return dryShipChoices(taskForce).map(({ choice, label }) => ({ label, onChoose: () => sim.send({ type: 'DecideDryShip', taskForceId: taskForce.id, decisionId, choice }) }))
              }
              const disabled = taskForce.disabled
              if (message.kind === 'shipDisabled' && disabled && disabled.shipId === message.shipId) {
                return disabledShipChoices(taskForce).filter(({ refused }) => refused === undefined).map(({ choice, label, cost }) => ({ label: cost ? `${label}: ${cost}` : label, onChoose: () => sim.send({ type: 'DecideDisabledShip', taskForceId: taskForce.id, decisionId: disabled.id, choice }) }))
              }
              const proposal = message.proposal
              if (message.kind === 'shortOfFuel' && proposal && !taskForce.rendezvous && !taskForce.staff) {
                return [{ label: proposal.withId !== undefined ? `Meet ${proposal.name}` : `Send ${proposal.name}`, onChoose: () => sim.send({ type: 'Rendezvous', taskForceId: taskForce.id, ...(proposal.withId !== undefined && { withId: proposal.withId }), ...(proposal.fromBase !== undefined && { fromBase: proposal.fromBase }) }) }]
              }
              return []
            }}
          />
        </main>
        <MessageLog
          messages={view.messages}
          side={view.side}
          notStarted={!clock.hasRun && !sim.stopped && !view.ended}
          asked={logAsked}
          onMessage={message => {
            const entry = message.kind === 'battleEnds' ? reportFor(message) : undefined
            goToMessage(message)
            if (entry) setReading(entry)
          }}
          diary={view.diary}
          fetched={sim.diary}
          onAskDiary={sim.askDiary}
          onEntry={goToEntry}
          notes={staffNotes.notes}
          onDismissNote={staffNotes.dismiss}
        />
        </div>
      </div>
      {dialog === 'save' && (
        <SaveDialog
          onClose={() => setDialog(undefined)}
          offered={savedAs}
          onSave={async name => {
            await sim.save(name)
            setSavedAs(name)
          }}
          onToFile={async name => {
            keepFile(await sim.saveFile({ name }))
            setSavedAs(name)
          }}
        />
      )}
      {view.ended && endSeen !== view.ended.time && !dialog && (
        <WarEndDialog
          war={view.war}
          ended={view.ended}
          onClose={() => {
            setEndSeen(view.ended?.time)
            select(undefined, undefined)
            setIntelligence(false)
            setPlans(false)
            setWar(true)
          }}
          onNewWar={() => {
            setEndSeen(view.ended?.time)
            setDialog('newWar')
          }}
        />
      )}
      {dialog === 'gallery' && (
        <div className="gallery-popup" role="dialog" aria-modal="true" aria-label="Ship gallery" onClick={event => event.target === event.currentTarget && setDialog(undefined)}>
          <div className="gallery-window">
            <Suspense fallback={<p className="loading">Opening the ship gallery…</p>}>
              <ShipGallery onClose={() => setDialog(undefined)} />
            </Suspense>
          </div>
        </div>
      )}
      {manual && (
        <FieldManual
          place={manual.place}
          onPlace={place => {
            setLastPlace(place)
            setManual({ place, folded: false })
          }}
          folded={manual.folded}
          onFold={folded => setManual({ ...manual, folded })}
          onClose={() => setManual(undefined)}
        />
      )}
      {keysCard && <KeysCard />}
      {dialog === 'settings' && <SettingsDialog onClose={() => setDialog(undefined)} />}
      {dialog === 'alerts' && <AlertSettingsDialog settings={sim.alertSettings} onChange={sim.setAlertSettings} onClose={() => setDialog(undefined)} />}
      {dialog === 'newWar' && <NewWarDialog stopped={sim.stopped} scenarios={sim.scenarios} whatIfs={sim.whatIfs} onClose={() => setDialog(undefined)} onStart={startWar} />}
      {dialog === 'load' && <LoadDialog stopped={sim.stopped} onClose={() => setDialog(undefined)} {...saves} />}
    </div>
    </HelpProvider>
  )
}
