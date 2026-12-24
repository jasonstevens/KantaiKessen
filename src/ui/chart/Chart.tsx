import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'
import { FunctionIcon } from '../symbols/FunctionIcon.tsx'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { MarchView, RoadView } from '../../sim/marchView.ts'
import type { BaseView, BattleView, ContactView, FlightView, FlotillaView, RaidView, SearchView, SideView, SquadronView, TaskForceView, WeatherChart } from '../../sim/view.ts'
import type { ChartLayer } from '../shell/ChartLayers.tsx'
import { RULER_KNOTS, clearingGrowth, enemyAirRings, fuelRing, gunRing, rulerReading, selectionRings } from './layers.ts'
import { lightAt } from '../../sim/world/sky.ts'
import { BATTLE_SCALE, shipsShown } from './battle.ts'
import { inChart } from '../../sim/world/extent.ts'
import type { Position } from '../../sim/world/geometry.ts'
import { formatPosition } from '../format.ts'
import { drawChart } from './draw.ts'
import { strikesMoving } from './strikes.ts'
import { THEATRE_TICK_SECONDS, gameTime } from './glide.ts'
import { type GlideStore, glideStatus, glided, retrackView } from './glideView.ts'
import { type LandMask, segmentIsClear } from '../../sim/world/landMask.ts'
import { baseMarker, markerDistance } from './baseMarker.ts'
import { type FineLand, type LandPiece, loadCoarseLand, loadFineLand } from './land.ts'
import { onWebglRestored, webglMissing } from './globeGl.ts'
import { type Relief, loadRelief } from './relief.ts'
import { formatZoom, scaleBar } from './scaleBar.ts'
import { clearPart, coversOver, inSight, middleOf } from './clearPart.ts'
import { type Camera, type ChartView, type Size, cameraPlacing, clampCamera, initialCamera, morphCamera, panBy, project, unproject, zoomAbout } from './projection.ts'
import { type WheelGesture, wheelKind, zoomFactor } from './wheel.ts'
import { tip } from '../help/tip.ts'
import type { ChartPlace } from '../../worker/saves.ts'

interface ChartProps {
  taskForces: readonly TaskForceView[]
  battle: BattleView
  selectedShipId: string | undefined
  bases: readonly BaseView[]
  /** Where the staff places the enemy's heavy ships. */
  placed: SideView['enemyFleet']['places']
  contacts: readonly ContactView[]
  flights: readonly FlightView[]
  raids: readonly RaidView[]
  /** The side's armies on the road and the enemy's in sight, and the roads. */
  marches: readonly MarchView[]
  roads: readonly RoadView[]
  selectedMarchId: number | undefined
  /** A click on an army of the side's on the road. */
  onMarch: (marchId: number) => void
  /** The small craft to draw: none when their layer is off. */
  flotillas: readonly FlotillaView[]
  /** The layers switched on. */
  layers: ReadonlySet<ChartLayer>
  /** How far round the pointer the cloud is cleared, in CSS pixels, while its layer is on. */
  clearRadius: number
  squadrons: readonly SquadronView[]
  searches: readonly SearchView[]
  enemyAir: SideView['enemyAir']
  weather: WeatherChart
  /** The weather an hour on, for the cloud to change smoothly to it. */
  weatherNext: WeatherChart
  /** A drag measures with the ruler instead of moving the chart. */
  measuring: boolean
  /** The next click on the chart is where the selected task force is to go. */
  aiming: boolean
  /** Controls set over the chart's corner. */
  children?: ReactNode
  /** The war's time. */
  time: number
  /**
   * The clock as the view left it: when the view arrived by the page's clock, and how many seconds of the war pass in
   * one of the page's (0 while paused). What moves is glided with it between views (`glide.ts`).
   */
  clock?: { at: number; rate: number }
  /** The land mask: what is glided between views is never carried over land (`glide.ts`). */
  mask?: LandMask | undefined
  /** The side looking at the chart. */
  side: Side
  selectedId: number | undefined
  selectedContactId: number | undefined
  selectedBaseId: string | undefined
  /**
   * The place the chart is to show, each time its key changes: put in the middle of what the panels leave clear, and
   * only where it could not be seen as the chart is. `follow` keeps it in the middle, for what is being watched; `asIs`
   * keeps the zoom, for what was on the chart already and has a panel over it now.
   */
  focus: { position: Position; key: number; scale?: number; follow?: boolean; asIs?: boolean } | undefined
  /** Another war was opened, each time its key changes: the chart goes where that one was left, or to its opening. */
  opened: { key: number; place?: ChartPlace | undefined }
  /** Where the chart has come to rest, for a save to keep. */
  onRest: (place: ChartPlace) => void
  /** The player has moved the chart by hand: what was being followed is let go. */
  onMoved?: (() => void) | undefined
  /** A click on one of the side's ships in action. */
  onShip: (shipId: string, taskForceId: number) => void
  /** A click on an enemy ship in sight: its mark, and the contact it belongs to. */
  onMark: (mark: number, contactId: number | undefined) => void
  /** A click on the chart: the task force under it, else the contact, else the base, else none of them. */
  onSelect: (taskForceId: number | undefined, baseId: string | undefined, contactId: number | undefined) => void
  /** A right-click on the chart, or a click while a destination is being chosen: where the selected task force is to go, and the base there if it was on one. */
  onDestination: (position: Position, baseId: string | undefined) => void
}

/** How near the pointer must be to a task force or contact to pick it, in pixels. */
const PICK_RADIUS = 14
/** A press that moves further than this is a drag, not a click. */
const DRAG_THRESHOLD = 4
/** The scale bar is the longest round length of arc no wider than this. */
const SCALE_BAR_PIXELS = 160
/** The chart comes in at least this close, in pixels to a degree, when asked to centre on something. */
const FOCUS_SCALE = 30
/** The chart has come to rest once it has been still this long. */
const REST_MS = 200
/** How many places "Back" can go back to. */
const BACK_KEPT = 20
/** The chart is darkened at night from this many pixels to a degree. */
const NIGHT_SCALE = 300
/** How long the chart takes to morph between its projections. */
const MORPH_MS = 900
/** Strikes in the air are drawn this often at least, for their aircraft circling and the flak about them. */
const ANIMATE_MS = 50
/** Things glided between views are drawn again once they have moved this many pixels. */
const GLIDE_PIXELS = 0.5
/** Waiting longer than this between frames, the chart waits by a timer rather than the browser's frames. */
const TIMER_MS = 100
/** And never longer than this, so it sees when a thing stops being carried on. */
const LONGEST_WAIT_MS = 1000
/** Where the browser keeps which projection the chart was last in. */
const PROJECTION_KEY = 'kantai-kessen.projection'

/** The chart opens on the globe (the user, 13 December 2026: "let's do the globe by default") unless the flat chart was last chosen. */
function storedGlobe(): boolean {
  try {
    return localStorage.getItem(PROJECTION_KEY) !== 'mercator'
  } catch {
    return true
  }
}

/** Safari's gesture event, which no other browser has and TypeScript's DOM doesn't know. */
interface SafariGestureEvent extends UIEvent {
  scale: number
  clientX: number
  clientY: number
}

export function Chart(props: ChartProps) {
  const { taskForces: viewTaskForces, battle: viewBattle, selectedShipId, bases, contacts, flights: viewFlights, raids: viewRaids, flotillas: viewFlotillas, time, side, selectedId, selectedContactId, selectedBaseId, focus, onSelect, onDestination, onShip, onMark, layers, measuring, aiming } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  /** How much of the canvas's left edge the open forces list lies over, read once: the globe's opening is framed beside it. */
  const [covered, setCovered] = useState<number>()
  const [camera, setCamera] = useState<Camera>()
  /**
   * The camera as the last wheel or drag event left it. Several events can arrive between two paints, and each must
   * build on the one before, not on the camera last painted: otherwise only the last of them counts, and with a
   * trackpad's uneven steps the chart jitters.
   */
  const latestCamera = useRef<Camera | undefined>(undefined)
  const [globe, setGlobe] = useState(storedGlobe)
  /** 0 in Mercator, 1 on the globe, between while morphing. */
  const [blend, setBlend] = useState(globe ? 1 : 0)
  /** The blend as the morph last left it, which the next frame steps on from. */
  const blendNow = useRef(blend)
  const [coarse, setCoarse] = useState<LandPiece>()
  const [fine, setFine] = useState<FineLand>()
  const [relief, setRelief] = useState<Relief>()
  /** Counts the relief's pictures as they arrive, each a reason to draw again. */
  const [, setReliefArrived] = useState(0)
  /** WebGL draws the globe's terrain; without it the chart says so in its place. */
  const [noWebgl] = useState(webglMissing)
  /** Tells the readout where the pointer is; the readout keeps it, so a move doesn't draw the chart again. */
  const showPointerRef = useRef<(at: Position | undefined) => void>(() => undefined)
  /** Where the pointer is on the canvas, in CSS pixels, kept only while the cloud is cleared round it: then a move must draw the chart again. */
  const [clearAt, setClearAt] = useState<{ x: number; y: number }>()
  const clearing = layers.has('weather') && layers.has('weatherClear') && props.weather !== undefined
  // The clearing follows the pointer over the panels and buttons on the chart too, where it is as if the pointer were
  // on the chart (the user, 13 December 2026: "The effect shouldn't go away when we're over UI as well, just because it
  // looks weird jittering off and on"), so it is watched on the whole window, and only while there is a clearing.
  // The chart is drawn for it at most once a frame, however many moves the pointer sends between two.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!clearing || !canvas) return
    let latest: { x: number; y: number } | undefined
    let frame = 0
    const onMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect()
      latest = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
      if (frame === 0) {
        frame = requestAnimationFrame(() => {
          frame = 0
          setClearAt(latest)
        })
      }
    }
    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
    }
  }, [clearing])
  const drag = useRef<{ x: number; y: number; moved: boolean; from?: Position | undefined } | undefined>(undefined)
  const clockAt = props.clock?.at ?? 0
  const clockRate = props.clock?.rate ?? 0
  // Ships, task forces, aircraft and torpedoes are glided between views by the clock (`glide.ts`): each view's
  // tracks are made from the last's as it arrives, and what is drawn is worked out from them at each frame.
  const { mask } = props
  const glideInputs: readonly unknown[] = [viewTaskForces, viewBattle, viewFlights, viewRaids, viewFlotillas, time, clockAt, clockRate, mask]
  const [glideKept, setGlideKept] = useState<{ inputs: readonly unknown[]; store: GlideStore }>()
  let glide = glideKept?.store
  if (!glide || glideInputs.some((input, index) => input !== glideKept?.inputs[index])) {
    glide = retrackView(glide, { taskForces: viewTaskForces, battle: viewBattle, flights: viewFlights, raids: viewRaids, flotillas: viewFlotillas }, { time, at: clockAt, rate: clockRate }, mask && ((from, to) => segmentIsClear(mask, from, to)))
    setGlideKept({ inputs: glideInputs, store: glide })
  }
  /** The page's time of the frame last drawn, while things are glided. */
  const [frame, setFrame] = useState(0)
  const page = Math.max(frame, clockAt)
  const { taskForces, battle, flights, raids, flotillas } = glided({ taskForces: viewTaskForces, battle: viewBattle, flights: viewFlights, raids: viewRaids, flotillas: viewFlotillas }, glide, page)
  /** The war's time drawn: the view's carried on by the clock, no further than a step. */
  const drawnNow = Math.min(gameTime(glide.clock, page), time + THEATRE_TICK_SECONDS)
  const strikesFlying = layers.has('flights') && clockRate > 0 && strikesMoving(viewFlights, viewRaids)
  /** The line last measured: it stays until another is drawn or the ruler is put away. */
  const [ruler, setRuler] = useState<{ from: Position; to: Position }>()
  if (!measuring && ruler) setRuler(undefined)

  useEffect(() => {
    let cancelled = false
    // The whole chart at low resolution first, so there is land to see while the finer tiles load.
    void loadCoarseLand().then(piece => {
      if (!cancelled) setCoarse(piece)
    })
    // The finer levels' tiles load as they are looked at, each a reason to draw again, as the relief's pictures are.
    void loadFineLand(() => setReliefArrived(count => count + 1)).then(tiles => {
      if (!cancelled) setFine(tiles)
    })
    // A chart with no relief to be had is drawn in flat colour.
    // The count is raised whether or not this run of the effect is still the current one: a picture asked for before
    // a hot reload must still get the chart drawn again when it comes.
    loadRelief(() => setReliefArrived(count => count + 1)).then(loaded => {
      if (!cancelled) setRelief(loaded)
    }, () => undefined)
    // WebGL lost and given back has lost its pictures too, which are sent again as the chart is drawn.
    const stop = onWebglRestored(() => setReliefArrived(count => count + 1))
    return () => {
      cancelled = true
      stop()
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new ResizeObserver(() => {
      setSize({ width: canvas.clientWidth, height: canvas.clientHeight })
      setCovered(was => was ?? (Number.parseFloat(getComputedStyle(canvas).getPropertyValue('--forces-over')) || 0))
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  // The morph: the blend eases to the projection chosen, from wherever it has got to.
  useEffect(() => {
    const target = globe ? 1 : 0
    let frame = 0
    let last: number | undefined
    const step = (now: number) => {
      const elapsed = last === undefined ? 0 : now - last
      last = now
      const previous = blendNow.current
      const next = target > previous ? Math.min(target, previous + elapsed / MORPH_MS) : Math.max(target, previous - elapsed / MORPH_MS)
      blendNow.current = next
      setBlend(next)
      if (next !== target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [globe])

  // The camera opens on the waters the war opens in, and is kept within the chart as the window or the projection changes.
  const settled = blend <= 0 || blend >= 1
  // Eased, so the morph starts and ends gently.
  const eased = blend * blend * (3 - 2 * blend)
  const view: ChartView | undefined = size.width === 0 ? undefined : {
    camera: settled ? clampCamera(camera ?? initialCamera(size, globe, covered), size, globe) : morphCamera(camera ?? initialCamera(size, globe, covered), size, eased),
    size,
    blend: eased,
  }

  // Drawn again by the browser's frames while what is glided moves half a pixel or more between them, or strikes are
  // in the air; less often by a timer while it moves slower on the screen (far out, at a slow clock); and not at all
  // once everything is where its view puts it, or as far as a step carries it on, or the clock is stopped.
  const pixelsPerNmi = view ? view.camera.scale / 60 : 0
  useEffect(() => {
    let handle = 0
    let timer = 0
    // The view was drawn as it arrived.
    let last = glide.clock.at
    let skipped = false
    const step = (): void => {
      handle = 0
      timer = 0
      const now = performance.now()
      const status = glideStatus(glide, now)
      const strikes = strikesFlying && gameTime(glide.clock, now) < glide.clock.time + THEATRE_TICK_SECONDS
      if (!status.changing && !strikes) {
        // Where they stop, if a frame was let go by on the way.
        if (skipped) setFrame(now)
        return
      }
      let wait = LONGEST_WAIT_MS
      if (strikes) wait = Math.min(wait, ANIMATE_MS)
      const pixelsPerSecond = (status.carryingKnots / 3600) * glide.clock.rate * pixelsPerNmi
      if (pixelsPerSecond > 0) wait = Math.min(wait, (1000 * GLIDE_PIXELS) / pixelsPerSecond)
      if (status.easingNmi * pixelsPerNmi > GLIDE_PIXELS) wait = 0
      if (now - last >= wait) {
        last = now
        skipped = false
        setFrame(now)
      } else {
        skipped = true
      }
      const next = Math.max(0, wait - (now - last))
      if (next < TIMER_MS) handle = requestAnimationFrame(step)
      else timer = window.setTimeout(step, next)
    }
    handle = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(handle)
      window.clearTimeout(timer)
    }
  }, [glide, strikesFlying, pixelsPerNmi])

  // The rings of what is selected, the guns' close in, and the enemy's airfields'.
  const selectedForce = taskForces.find(taskForce => taskForce.id === selectedId)
  const selectedBase = selectedForce ? undefined : bases.find(base => base.id === selectedBaseId)
  const guns = view && view.camera.scale >= BATTLE_SCALE ? gunRing(selectedForce, selectedShipId) : undefined
  const fuel = fuelRing(selectedForce)
  const rings = [
    ...enemyAirRings(bases, props.enemyAir),
    ...selectionRings({ ...(selectedForce && { taskForce: selectedForce }), ...(selectedBase && { base: selectedBase }) }, props.squadrons),
    ...(guns ? [guns] : []),
    ...(fuel ? [fuel] : []),
  ]
  /** The ruler times a passage at the selected task force's speed. */
  const rulerKnots = selectedForce && selectedForce.speedKnots > 0 ? selectedForce.speedKnots : RULER_KNOTS
  const reading = ruler && rulerReading(ruler.from, ruler.to, rulerKnots)
  const readingAt = reading && view ? project(view, reading.middle) : undefined

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || !view) return
    const pixelRatio = window.devicePixelRatio || 1
    if (canvas.width !== Math.round(size.width * pixelRatio) || canvas.height !== Math.round(size.height * pixelRatio)) {
      canvas.width = Math.round(size.width * pixelRatio)
      canvas.height = Math.round(size.height * pixelRatio)
    }
    // The chart goes dark for a night action only close in, where it is one place's night.
    const close = view.camera.scale >= NIGHT_SCALE
    const night = close ? 1 - lightAt(time - (time % 300), { lat: view.camera.lat, lon: view.camera.lon }).daylight : 0
    drawChart(context, { view, land: { coarse, fine }, relief, taskForces, battle, selectedShipId, night, bases, placed: props.placed, contacts, flights, raids, flotillas, marches: props.marches, roads: props.roads, selectedMarchId: props.selectedMarchId, nightSide: !close, time, now: drawnNow, side, selectedId, selectedContactId, selectedBaseId, layers, searches: props.searches, rings, weather: props.weather, weatherNext: props.weatherNext, ruler: ruler && reading && { ...ruler, reading }, clearAround: clearing && clearAt ? { ...clearAt, radius: props.clearRadius * clearingGrowth(view.camera.scale) } : undefined }, pixelRatio)
  })


  /** The scale at the centre of the view, where it is true in both projections. */
  const bar = view && scaleBar(view.camera.scale, SCALE_BAR_PIXELS)

  function moveCamera(next: Camera): void {
    latestCamera.current = next
    setCamera(next)
  }

  /** Where the chart was before each time it was sent somewhere: "Back" goes to the last of them. */
  const [before, setBefore] = useState<readonly Camera[]>([])

  function openAt(place: ChartPlace | undefined): void {
    const round = place?.globe ?? globe
    latestCamera.current = place && { lat: place.lat, lon: place.lon, scale: place.scale }
    setCamera(latestCamera.current)
    setBefore([])
    setRuler(undefined)
    // At once: a morph is for a change of projection the player asked for.
    blendNow.current = round ? 1 : 0
    setBlend(blendNow.current)
    setGlobe(round)
  }
  const openedKey = props.opened.key
  useEffect(() => {
    if (openedKey > 0) openAt(props.opened.place)
    // Only as another war is opened.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [openedKey])

  // Told once it is still, and not at each step of a drag.
  const { onRest } = props
  const restLat = settled ? view?.camera.lat : undefined
  const restLon = view?.camera.lon
  const restScale = view?.camera.scale
  useEffect(() => {
    if (restLat === undefined || restLon === undefined || restScale === undefined) return
    const timer = window.setTimeout(() => onRest({ lat: restLat, lon: restLon, scale: restScale, globe }), REST_MS)
    return () => window.clearTimeout(timer)
  }, [restLat, restLon, restScale, globe, onRest])

  // Shows what was asked for, at the zoom the chart is at.
  const focusKey = focus?.key
  useEffect(() => {
    const canvas = canvasRef.current
    if (!focus || !canvas || size.width === 0) return
    const from = latestCamera.current ?? camera ?? initialCamera(size, globe, covered)
    // The panel of what was chosen is on the page by now, so what it covers is known.
    const covers = coversOver(canvas)
    const seen = settled && (focus.asIs || from.scale >= FOCUS_SCALE) && inSight(project({ camera: clampCamera(from, size, globe), size, blend: globe ? 1 : 0 }, focus.position), size, covers)
    if (seen && focus.scale === undefined && !focus.follow) return
    const { x, y } = middleOf(clearPart(size, covers))
    if (!focus.follow) setBefore(was => [...was.slice(1 - BACK_KEPT), from])
    // Close enough to see what was asked for, if the chart was further out than that.
    moveCamera(cameraPlacing({ ...from, scale: focus.asIs ? from.scale : Math.max(from.scale, focus.scale ?? FOCUS_SCALE) }, size, globe, focus.position, x, y))
    // Only when another place is asked for, not as the thing there moves.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey])

  // A trackpad's swipe pans and its pinch zooms; a mouse wheel zooms (`wheel.ts`). Wheel listeners that prevent the
  // page scrolling can't be passive, which React's are.
  const wheel = useRef<(event: WheelEvent) => void>(undefined)
  const gesture = useRef<WheelGesture | undefined>(undefined)
  /** Safari's pinch, which comes as gesture events with a scale rather than as wheels, and the scale it was last at. */
  const pinch = useRef<((event: SafariGestureEvent, phase: 'start' | 'change') => void) | undefined>(undefined)
  const pinchScale = useRef(1)
  useEffect(() => {
    wheel.current = (event: WheelEvent) => {
      event.preventDefault()
      if (!view || !settled) return
      const kind = wheelKind(event as WheelEvent & { wheelDeltaY?: number }, gesture.current)
      gesture.current = { kind, at: event.timeStamp }
      const from = latestCamera.current ?? view.camera
      if (kind === 'pan') {
        moveCamera(panBy(from, size, globe, -event.deltaX, -event.deltaY))
        props.onMoved?.()
        return
      }
      const bounds = (event.currentTarget as HTMLCanvasElement).getBoundingClientRect()
      moveCamera(zoomAbout(from, size, globe, event.clientX - bounds.left, event.clientY - bounds.top, zoomFactor(kind, event.deltaY, event.deltaMode)))
    }
    pinch.current = (event: SafariGestureEvent, phase: 'start' | 'change') => {
      event.preventDefault()
      if (phase === 'start') pinchScale.current = 1
      if (!view || !settled || phase === 'start' || !(event.scale > 0)) return
      const bounds = (event.currentTarget as HTMLCanvasElement).getBoundingClientRect()
      const factor = event.scale / pinchScale.current
      pinchScale.current = event.scale
      moveCamera(zoomAbout(latestCamera.current ?? view.camera, size, globe, event.clientX - bounds.left, event.clientY - bounds.top, factor))
    }
  })
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (event: WheelEvent) => wheel.current?.(event)
    const onGestureStart = (event: Event) => pinch.current?.(event as SafariGestureEvent, 'start')
    const onGestureChange = (event: Event) => pinch.current?.(event as SafariGestureEvent, 'change')
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('gesturestart', onGestureStart, { passive: false })
    canvas.addEventListener('gesturechange', onGestureChange, { passive: false })
    return () => {
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('gesturestart', onGestureStart)
      canvas.removeEventListener('gesturechange', onGestureChange)
    }
  }, [])

  function positionAt(event: React.MouseEvent): Position | undefined {
    if (!view) return undefined
    const bounds = event.currentTarget.getBoundingClientRect()
    const position = unproject(view, event.clientX - bounds.left, event.clientY - bounds.top)
    return position && inChart(position.lat, position.lon) ? position : undefined
  }

  /** The nearest of some task forces or contacts within reach of the pointer. */
  function markAt(event: React.MouseEvent, marks: readonly { id: number; position: Position }[]): number | undefined {
    if (!view) return undefined
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top
    let best: number | undefined
    let bestDistance = PICK_RADIUS
    for (const mark of marks) {
      const at = project(view, mark.position)
      if (!at) continue
      const distance = Math.hypot(at.x - x, at.y - y)
      if (distance <= bestDistance) {
        best = mark.id
        bestDistance = distance
      }
    }
    return best
  }

  function baseAt(event: React.MouseEvent): string | undefined {
    if (!view || !layers.has('bases')) return undefined
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top
    let best: string | undefined
    let bestDistance = Infinity
    // A click picks the base whose marker it is on, the one whose centre is nearest where markers overlap.
    for (const base of bases) {
      const at = project(view, base.marker)
      if (!at) continue
      const distance = markerDistance(baseMarker(view, base), at.x, at.y, x, y)
      if (distance !== undefined && distance < bestDistance) {
        best = base.id
        bestDistance = distance
      }
    }
    return best
  }

  function choose(nextGlobe: boolean): void {
    // The morph starts from the camera as it is shown, so it doesn't jump on the first frame.
    if (view) moveCamera(view.camera)
    setGlobe(nextGlobe)
    try {
      localStorage.setItem(PROJECTION_KEY, nextGlobe ? 'globe' : 'mercator')
    } catch {
      // Without storage the chart just opens on the globe next time.
    }
  }

  return (
    <div className="chart">
      <canvas
        ref={canvasRef}
        aria-label="Chart of the Pacific"
        className={`chart-canvas${measuring ? ' measuring' : ''}${aiming ? ' aiming' : ''}`}
        onPointerDown={event => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { x: event.clientX, y: event.clientY, moved: false, ...(measuring && { from: positionAt(event) }) }
        }}
        onPointerMove={event => {
          const at = positionAt(event)
          showPointerRef.current(at)
          const dragging = drag.current
          if (!dragging || !view || !settled) return
          const deltaX = event.clientX - dragging.x
          const deltaY = event.clientY - dragging.y
          if (!dragging.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return
          // Measuring, a drag draws the ruler from where it began; otherwise it moves the chart.
          if (dragging.from) {
            drag.current = { ...dragging, moved: true }
            if (at) setRuler({ from: dragging.from, to: at })
            return
          }
          drag.current = { x: event.clientX, y: event.clientY, moved: true }
          moveCamera(panBy(latestCamera.current ?? view.camera, size, globe, deltaX, deltaY))
          props.onMoved?.()
        }}
        onPointerUp={event => {
          const dragging = drag.current
          drag.current = undefined
          if (!dragging || dragging.moved) return
          if (aiming) {
            const position = positionAt(event)
            if (position) onDestination(position, baseAt(event))
            return
          }
          // Close in, a click picks a ship: one of the side's own first, then an enemy in sight.
          if (view && view.camera.scale >= BATTLE_SCALE) {
            const ships = shipsShown(taskForces, bases, { coarse, fine }, view, flotillas)
            const own = markAt(event, ships.map(({ position }, index) => ({ id: index, position })))
            const picked = own === undefined ? undefined : ships[own]
            if (picked?.taskForce) {
              onShip(picked.ship.id, picked.taskForce.id)
              return
            }
            // A ship in port opens her base.
            if (picked?.baseId !== undefined) {
              onSelect(undefined, picked.baseId, undefined)
              return
            }
            const enemy = markAt(event, battle.marks.map(mark => ({ id: mark.mark, position: mark.position })))
            if (enemy !== undefined) {
              onMark(enemy, battle.marks.find(mark => mark.mark === enemy)?.contactId)
              return
            }
          }
          // What a layer that is off doesn't show can't be picked.
          const taskForceId = layers.has('forces') ? markAt(event, taskForces) : undefined
          const marchId = taskForceId === undefined && layers.has('forces') ? markAt(event, props.marches.filter(march => march.own)) : undefined
          if (marchId !== undefined) {
            props.onMarch(marchId)
            return
          }
          const contactId = taskForceId === undefined && layers.has('contacts') ? markAt(event, contacts) : undefined
          onSelect(taskForceId, taskForceId === undefined && contactId === undefined ? baseAt(event) : undefined, contactId)
        }}
        onPointerLeave={() => showPointerRef.current(undefined)}
        onContextMenu={event => {
          event.preventDefault()
          const position = positionAt(event)
          if (position) onDestination(position, baseAt(event))
        }}
      />
      {props.children}
      {noWebgl && <p className="chart-no-webgl" role="alert">The chart's land and sea can't be drawn: this browser has no WebGL 2, which Kantai Kessen needs. Turn on hardware acceleration in its settings, or use another browser.</p>}
      <div className="chart-projection" role="group" aria-label="Projection">
        <button type="button" {...tip("Globe")} aria-label="Globe" aria-pressed={globe} onClick={() => choose(true)}><FunctionIcon name="globe" height={20} /></button>
        <button type="button" {...tip("Mercator")} aria-label="Mercator" aria-pressed={!globe} onClick={() => choose(false)}><FunctionIcon name="mercator" height={20} /></button>
      </div>
      <div className="chart-back">
        <button
          type="button"
          aria-label="Back to where the chart was"
          disabled={before.length === 0} {...tip('Back to where the chart was', { line: '"Go to" and the forces list send the chart to a place: this brings it back.', why: before.length === 0 ? 'The chart has not been sent anywhere.' : undefined })}
          onClick={() => {
            const last = before.at(-1)
            if (last) moveCamera(last)
            setBefore(before.slice(0, -1))
            props.onMoved?.()
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M10 5L4 11L10 17M4 11H14.5A5 5 0 0 1 14.5 21H12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
      {bar && (
        <div className="chart-scale" aria-label={`Scale: ${bar.arc} is ${bar.nauticalMiles}, or ${bar.distance}`}>
          <span className="chart-zoom" {...tip("Pixels to a degree of latitude at the centre of the chart")}>Zoom {formatZoom(view.camera.scale)}</span>
          <span>{bar.arc} · {bar.nauticalMiles} · {bar.distance}</span>
          <span className="chart-scale-bar" style={{ width: bar.pixels }}>
            {bar.kilometrePixels !== undefined && <span className="chart-scale-mark" style={{ left: bar.kilometrePixels }}>1 km</span>}
          </span>
        </div>
      )}
      <PointerReadout showRef={showPointerRef} />
      {reading && readingAt && <div className="chart-ruler" role="status" aria-label="Ruler" style={{ left: readingAt.x, top: readingAt.y + 14 }}>{reading.text}</div>}
    </div>
  )
}

/**
 * Where the pointer is on the chart, in the corner. It keeps the position itself: held by the chart, each move of the
 * pointer would draw the whole chart again for a line of text.
 */
function PointerReadout({ showRef }: { showRef: RefObject<(at: Position | undefined) => void> }) {
  const [at, setAt] = useState<Position>()
  useEffect(() => {
    showRef.current = setAt
    return () => {
      showRef.current = () => undefined
    }
  }, [showRef])
  return at && <div className="chart-readout">{formatPosition(at)}</div>
}
