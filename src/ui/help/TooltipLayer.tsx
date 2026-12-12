import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useHints } from './hints.ts'
import { isKey } from './keys.ts'
import { MANUAL_PAGES, type ManualPageId } from './manual/pages.ts'

/** The pointer rests this long on a control before its tooltip shows; moving on to the next within the second, at once. */
const DELAY_MS = 450
const WARM_MS = 900
/** The tooltip stands this far off its control, and this far inside the window's edge. */
const GAP = 8
const MARGIN = 6

interface Shown {
  element: HTMLElement
  name: string
  line: string | undefined
  page: ManualPageId | undefined
  keys: string | undefined
  why: string | undefined
}

let underPointer: HTMLElement | undefined

/** The Field Manual page of the control under the pointer, if it names one: what "?" and F1 open. */
export function pageUnderPointer(): ManualPageId | undefined {
  const page = underPointer?.isConnected ? underPointer.dataset.tipPage : undefined
  return page !== undefined && page in MANUAL_PAGES ? (page as ManualPageId) : undefined
}

function read(element: HTMLElement): Shown | undefined {
  const name = element.dataset.tip
  if (!name) return undefined
  const page = element.dataset.tipPage
  return { element, name, line: element.dataset.tipLine, page: page !== undefined && page in MANUAL_PAGES ? (page as ManualPageId) : undefined, keys: element.dataset.tipKeys, why: element.dataset.tipWhy }
}

const tipped = (target: EventTarget | null): HTMLElement | undefined => (target instanceof Element ? (target.closest<HTMLElement>('[data-tip]') ?? undefined) : undefined)

/**
 * A browser sends no pointer events to a disabled control, so one that says why it is disabled lets them through to
 * what is behind it (`pointer-events: none` in `app.css`) and is found here by where the pointer is.
 */
function disabledAt(x: number, y: number): HTMLElement | undefined {
  for (const element of document.querySelectorAll<HTMLElement>('[data-tip-why]')) {
    const box = element.getBoundingClientRect()
    if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) return element
  }
  return undefined
}

/**
 * The game's one tooltip, in place of the browser's: a control's name and key, and while hints are on a line on
 * what it does and a word that "?" opens its page. It shows after a rest on a control, or at once on reaching one
 * by the keyboard, and goes on a press, Escape, a scroll or leaving it. Controls carry it as data attributes
 * (`tip.ts`), so a control needs no wrapper and the chart's own buttons take it the same way.
 */
export function TooltipLayer() {
  const hints = useHints()
  const [shown, setShown] = useState<Shown>()
  const box = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<{ left: number; top: number }>()

  useEffect(() => {
    let timer: number | undefined
    let warmUntil = 0
    let current: HTMLElement | undefined
    const hide = () => {
      window.clearTimeout(timer)
      if (current) warmUntil = performance.now() + WARM_MS
      current = undefined
      setShown(undefined)
    }
    const show = (element: HTMLElement, now: boolean) => {
      window.clearTimeout(timer)
      current = element
      const open = () => current === element && element.isConnected && setShown(read(element))
      if (now || performance.now() < warmUntil) open()
      else {
        setShown(undefined)
        timer = window.setTimeout(open, DELAY_MS)
      }
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const element = disabledAt(event.clientX, event.clientY) ?? tipped(event.target)
      underPointer = element
      if (element === current) return
      if (element) show(element, false)
      else hide()
    }
    const onFocus = (event: FocusEvent) => {
      const element = tipped(event.target)
      if (element && element.matches(':focus-visible')) show(element, true)
    }
    const onKey = (event: KeyboardEvent) => {
      if (isKey('close', event)) hide()
    }
    // Only a scroll that carries the control away: the message log scrolls by itself as messages come in.
    const onScroll = (event: Event) => {
      const target = event.target === document ? document.documentElement : event.target
      if (current && target instanceof Node && target.contains(current)) hide()
    }
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerdown', hide, true)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('focusout', hide)
    document.addEventListener('keydown', onKey)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', hide)
    window.addEventListener('blur', hide)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerdown', hide, true)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('focusout', hide)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', hide)
      window.removeEventListener('blur', hide)
    }
  }, [])

  // Below the control, or above it where there is no room below; never past the window's sides.
  useLayoutEffect(() => {
    if (!shown || !box.current) {
      setPlace(undefined)
      return
    }
    const target = shown.element.getBoundingClientRect()
    const own = box.current.getBoundingClientRect()
    const below = target.bottom + GAP
    const top = below + own.height + MARGIN <= window.innerHeight ? below : Math.max(MARGIN, target.top - GAP - own.height)
    const left = Math.min(Math.max(MARGIN, target.left + target.width / 2 - own.width / 2), window.innerWidth - own.width - MARGIN)
    setPlace({ left, top })
  }, [shown, hints])

  if (!shown) return null
  const line = hints ? shown.line : undefined
  return createPortal(
    <div ref={box} className="tooltip" role="tooltip" style={place ? { left: place.left, top: place.top } : { visibility: 'hidden', left: 0, top: 0 }}>
      <div className="tooltip-head">
        <b>{shown.name}</b>
        {shown.keys && <kbd>{shown.keys}</kbd>}
      </div>
      {shown.why && <p className="tooltip-why">{shown.why}</p>}
      {line && <p>{line}</p>}
      {hints && shown.page && <p className="tooltip-more"><kbd>?</kbd> More in the Field Manual</p>}
    </div>,
    document.body,
  )
}
