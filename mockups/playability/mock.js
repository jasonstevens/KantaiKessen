/*
 * mockups/playability: the proposed parts of each group of fixes, added to a frozen screen of the game.
 *
 * Each page in `frames/` is the game's own screen as it stood (its markup, its stylesheet, the chart as a picture).
 * With nothing asked for it is shown untouched: that is "now". Asked for a fix (`?fix=dest&v=a`, or a message from
 * the page that holds it in a frame), this file adds what the fix would add, in the game's own classes, and makes
 * work the buttons whose behaviour is the point. It is a mockup's script and nothing of the game's.
 */
(() => {
  const html = document.documentElement
  const root = document.getElementById('root')
  const frame = html.dataset.frame ?? ''
  /** The screen this is: front, newwar, open, tf1 and kb (a task force's card), lone (a lone ship's card), and so on: `frames/`. */
  const kind = frame.replace(/-(big|small)$/, '').replace(/-flat$/, '')
  const [width, height] = (html.dataset.size ?? '1440x900').split('x').map(Number)
  const data = JSON.parse(document.getElementById('frame-data')?.textContent || '{}')
  const pristine = root.innerHTML

  // Opened by itself in a window of another size, the screen keeps the size it was taken at.
  if (innerWidth !== width || innerHeight !== height) {
    html.classList.add('np-locked')
    root.style.width = `${width}px`
    root.style.height = `${height}px`
    document.body.style.background = '#14181b'
  }

  /** The Allies' staff mark, as `src/ui/symbols/StaffMark.tsx` draws it. */
  const staffMark = size => `<span class="staff-mark"><svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><rect x="0.5" y="0.5" width="23" height="23" rx="3" fill="#232a35" stroke="#d9a441"></rect><path d="M12 0.8L13.3 4.2L17 4.3L14.1 6.6L15.1 10.2L12 8.1L8.9 10.2L9.9 6.6L7 4.3L10.7 4.2Z" fill="#f3d089"></path><path d="M1 12.8H23V15.4H1ZM1 16.6H23V19.2H1ZM1 20.4H23V22.5H1Z" fill="#d9a441"></path></svg></span>`

  const $ = (selector, within = root) => within.querySelector(selector)
  const $$ = (selector, within = root) => [...within.querySelectorAll(selector)]
  const make = markup => {
    const holder = document.createElement('template')
    holder.innerHTML = markup.trim()
    return holder.content.firstElementChild
  }

  // ---- The words on screen, in one place: `doc/playability-fixes.md` lists the same. ---------------------------
  const WORDS = {
    fleetLabel: 'Fleet',
    fleetYou: 'You run it',
    fleetYouLine: 'Ships wait in port',
    fleetStaff: 'The staff runs it',
    fleetStaffLine: 'Sails the fleet, flies its aircraft',
    fleetAsked: 'Who runs the fleet',
    fleetKeyYou: 'You',
    fleetKeyStaff: 'The staff',
    fleetMeansYou: 'Warships wait in port for your orders, and carriers fly nothing until you say.',
    fleetMeansStaff: 'The staff sails the fleet and flies its aircraft. Any force is yours when you order it.',
    fleetMore: 'Left to the staff',
    railLabel: 'Fleet',
    railYou: 'You',
    railStaff: 'Staff',
    setDestination: 'Set destination',
    setDestinationTip: it => `Then click the chart where ${it} is to go, or a base. A right-click on the chart does the same.`,
    noDestination: 'No destination yet.',
    choosing: it => `Click the chart where ${it} is to go, or a base on it. Esc cancels.`,
    clockStopped: 'The clock is stopped. Choose a speed in the top bar, or press Space, to start it.',
    resume: 'Resume',
    awaiting: 'Awaiting orders',
    railAwaiting: 'waiting',
    stay: 'Stay here',
    stayTip: it => `${it === 'she' ? 'She lies where she' : 'It lies where it'} is and is no longer counted as awaiting orders. Press again, or give ${it === 'she' ? 'her' : 'it'} a destination, to end it.`,
    staying: 'Staying here, as ordered.',
  }

  // ---- Tooltips for the new controls, in the game's own tooltip. ----------------------------------------------
  let tipTimer
  let tipBox
  function hideTip() {
    clearTimeout(tipTimer)
    tipBox?.remove()
    tipBox = undefined
  }
  root.addEventListener('pointerover', event => {
    const control = event.target.closest?.('[data-np-tip]')
    hideTip()
    if (!control) return
    tipTimer = setTimeout(() => {
      tipBox = make(`<div class="tooltip" role="tooltip"><div class="tooltip-head"><b>${control.dataset.npTip}</b></div>${control.dataset.npTipLine ? `<p>${control.dataset.npTipLine}</p>` : ''}</div>`)
      document.body.append(tipBox)
      const at = control.getBoundingClientRect()
      const box = tipBox.getBoundingClientRect()
      tipBox.style.left = `${Math.max(8, Math.min(at.left, width - box.width - 8))}px`
      tipBox.style.top = `${at.bottom + 8 + box.height > height ? at.top - box.height - 8 : at.bottom + 8}px`
    }, 450)
  })
  root.addEventListener('pointerdown', hideTip)

  // ---- The clock's strip in the top bar, made to work where a fix is about it. --------------------------------
  const clock = {
    stop: () => $('.telegraph-stop'),
    speeds: () => $$('.telegraph button:not(.telegraph-stop)'),
    stopped: () => $('.telegraph-stop')?.getAttribute('aria-pressed') === 'true',
    /** Sets it going at a speed's key, or at the speed last in force. */
    go(key) {
      const speed = key ?? this.speeds().find(each => each.getAttribute('aria-current') === 'true') ?? this.speeds()[2]
      for (const each of this.speeds()) {
        each.setAttribute('aria-pressed', String(each === speed))
        if (each === speed) each.setAttribute('aria-current', 'true')
        else each.removeAttribute('aria-current')
      }
      this.stop()?.setAttribute('aria-pressed', 'false')
      this.changed?.()
    },
    halt() {
      for (const each of this.speeds()) each.setAttribute('aria-pressed', 'false')
      this.stop()?.setAttribute('aria-pressed', 'true')
      this.changed?.()
    },
    /** What the fix on screen does when the clock stops or starts. */
    changed: undefined,
    wire() {
      this.stop()?.addEventListener('click', () => this.halt())
      for (const each of this.speeds()) each.addEventListener('click', () => this.go(each))
    },
  }

  // ---- The chart: where things are on its picture, and back. ---------------------------------------------------
  const canvas = () => $('canvas.chart-canvas')
  /** A drawing laid over the chart's picture, the canvas's own size. */
  function overlay() {
    const chart = canvas()
    if (!chart) return undefined
    let svg = $('.np-chart-overlay')
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('class', 'np-chart-overlay')
      svg.setAttribute('width', chart.clientWidth)
      svg.setAttribute('height', chart.clientHeight)
      chart.after(svg)
    }
    return svg
  }
  const within = at => at && at.x >= 0 && at.y >= 0 && at.x <= (canvas()?.clientWidth ?? 0) && at.y <= (canvas()?.clientHeight ?? 0)

  /** A task force's diamond as `drawTaskForce` in `src/ui/chart/draw.ts` draws it, with the fill asked for. */
  function diamond(at, { fill = '#1f5a80', selected = false } = {}) {
    const r = 7
    const stroke = selected ? '#ffdc5e' : '#ffffff'
    return `<path d="M${at.x} ${at.y - r}L${at.x + r} ${at.y}L${at.x} ${at.y + r}L${at.x - r} ${at.y}Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
  }
  const AMBER = '#e3b64a'

  /** The position under a point of the canvas, from the readings taken of the real chart; undefined off the globe. */
  function positionAt(x, y) {
    const grid = data.grid
    if (!grid) return undefined
    const box = canvasBox
    const xs = grid.xs.map(each => each - box.left)
    const ys = grid.ys.map(each => each - box.top)
    let i = xs.findIndex((each, index) => x <= (xs[index + 1] ?? Infinity) && x >= each)
    let j = ys.findIndex((each, index) => y <= (ys[index + 1] ?? Infinity) && y >= each)
    if (x < xs[0]) i = 0
    if (y < ys[0]) j = 0
    if (i < 0 || j < 0) return undefined
    i = Math.min(i, xs.length - 2)
    j = Math.min(j, ys.length - 2)
    const [a, b, c, d] = [grid.rows[j][i], grid.rows[j][i + 1], grid.rows[j + 1][i], grid.rows[j + 1][i + 1]]
    if (!a || !b || !c || !d) return undefined
    const u = (x - xs[i]) / (xs[i + 1] - xs[i])
    const v = (y - ys[j]) / (ys[j + 1] - ys[j])
    const mix = k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (c[k] * (1 - u) + d[k] * u) * v
    return { lat: mix(0), lon: mix(1) }
  }
  /** Where a position is on the canvas, by stepping towards it on the readings. */
  function pixelOf(position, from) {
    let { x, y } = from
    for (let step = 0; step < 12; step++) {
      const [p, px, py] = [positionAt(x, y), positionAt(x + 6, y), positionAt(x, y + 6)]
      if (!p || !px || !py) return undefined
      const a = (px.lon - p.lon) / 6, b = (py.lon - p.lon) / 6, c = (px.lat - p.lat) / 6, e = (py.lat - p.lat) / 6
      const det = a * e - b * c
      if (Math.abs(det) < 1e-9) return undefined
      const dl = position.lon - p.lon, dp = position.lat - p.lat
      x += (dl * e - b * dp) / det
      y += (a * dp - c * dl) / det
    }
    return { x, y }
  }
  let canvasBox = { left: 0, top: 0 }

  const RAD = Math.PI / 180
  const east = lon => (lon < 0 ? lon + 360 : lon)
  /** Nautical miles along the great circle, and the course to start out on. */
  function passage(from, to) {
    const [p1, p2, dl] = [from.lat * RAD, to.lat * RAD, (east(to.lon) - east(from.lon)) * RAD]
    const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2
    const nmi = 2 * 3440.065 * Math.asin(Math.sqrt(h))
    const bearing = (Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) / RAD + 360) % 360
    return { nmi, bearing }
  }
  /** Points along the great circle between two positions. */
  function alongGreatCircle(from, to, count) {
    const vector = p => [Math.cos(p.lat * RAD) * Math.cos(east(p.lon) * RAD), Math.cos(p.lat * RAD) * Math.sin(east(p.lon) * RAD), Math.sin(p.lat * RAD)]
    const [a, b] = [vector(from), vector(to)]
    const angle = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))
    const points = []
    for (let n = 0; n <= count; n++) {
      const t = n / count
      const [ka, kb] = angle < 1e-9 ? [1 - t, t] : [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)]
      const v = [0, 1, 2].map(k => ka * a[k] + kb * b[k])
      points.push({ lat: Math.asin(v[2] / Math.hypot(...v)) / RAD, lon: (Math.atan2(v[1], v[0]) / RAD + 360) % 360 })
    }
    return points
  }
  /** As the game writes them (`src/ui/format.ts`, `src/sim/core/clock.ts`). */
  function formatPosition({ lat, lon }) {
    const part = (value, positive, negative) => {
      const minutes = Math.round(Math.abs(value) * 60)
      return `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′${value >= 0 ? positive : negative}`
    }
    const signed = lon > 180 ? lon - 360 : lon
    return `${part(lat, 'N', 'S')} ${part(signed, 'E', 'W')}`
  }
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  function parseTime(text) {
    const m = /(\d+) (\w+) (\d{4}), (\d\d):(\d\d)/.exec(text ?? '')
    return m ? Date.UTC(Number(m[3]), MONTHS.indexOf(m[2]), Number(m[1]), Number(m[4]), Number(m[5])) : Date.UTC(1941, 11, 8)
  }
  function formatTime(ms) {
    const day = new Date(ms)
    return `${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]} ${day.getUTCFullYear()}, ${String(day.getUTCHours()).padStart(2, '0')}:${String(day.getUTCMinutes()).padStart(2, '0')}`
  }

  // ---- 1. Who runs the fleet -----------------------------------------------------------------------------------
  /** Whether the staff has the fleet: "Fleet operations", off as a war opens. */
  let staffHasFleet = false
  /** What else on screen follows the fleet's keys. */
  let fleetChanged
  const fleetSwitch = () => $('.staff-toggle[aria-label="Fleet operations"]')
  function showFleet() {
    const more = $('.np-fleet-more b')
    if (more) more.textContent = $$('.staff-settings .staff-toggle').filter(each => (each === fleetSwitch() ? staffHasFleet : each.getAttribute('aria-checked') === 'true')).length
    fleetChanged?.()
    for (const input of $$('.np-fleet input, .np-fleet-rail input')) input.checked = (input.value === 'staff') === staffHasFleet
    const line = $('.np-fleet-line')
    if (line) line.textContent = staffHasFleet ? WORDS.fleetMeansStaff : WORDS.fleetMeansYou
    fleetSwitch()?.setAttribute('aria-checked', String(staffHasFleet))
  }
  function wireFleet() {
    for (const input of $$('.np-fleet input, .np-fleet-rail input')) {
      input.addEventListener('change', () => {
        staffHasFleet = input.value === 'staff'
        showFleet()
      })
    }
    // "Fleet operations" in "Left to the staff" is the same setting, and stays.
    $('.staff-toggle[aria-label="Fleet operations"]')?.addEventListener('click', () => {
      staffHasFleet = !staffHasFleet
      showFleet()
    })
    showFleet()
  }
  /** The form's third row, in the form's own keys. */
  const fleetRow = name => make(`
    <fieldset class="war-keys np-fleet-keys">
      <legend>${WORDS.fleetLabel}</legend>
      <div class="war-keys-row">
        <label class="war-key"><input type="radio" class="war-key-input" name="${name}" value="you" checked><span><b>${WORDS.fleetYou}</b><small>${WORDS.fleetYouLine}</small></span></label>
        <label class="war-key"><input type="radio" class="war-key-input" name="${name}" value="staff"><span><b>${WORDS.fleetStaff}</b><small>${WORDS.fleetStaffLine}</small></span></label>
      </div>
    </fieldset>`)
  /** The two keys at the foot of the forces list. */
  const fleetPinned = () => make(`
    <div class="np-fleet" role="radiogroup" aria-label="${WORDS.fleetAsked}">
      <span class="np-fleet-legend">${WORDS.fleetAsked}</span>
      <div class="war-keys-row">
        <label class="war-key"><input type="radio" class="war-key-input" name="np-fleet" value="you"><b>${WORDS.fleetKeyYou}</b></label>
        <label class="war-key"><input type="radio" class="war-key-input" name="np-fleet" value="staff">${staffMark(16)}<b>${WORDS.fleetKeyStaff}</b></label>
      </div>
      <p class="np-fleet-line"></p>
      <button type="button" class="link np-fleet-more" data-np-tip="${WORDS.fleetMore}" data-np-tip-line="The six kinds of work the staff can do for you, at the foot of this list. Press to go to them.">${WORDS.fleetMore}: <b></b> of 6</button>
    </div>`)
  /** And at the foot of the rail, when the list is folded. */
  const fleetRail = () => make(`
    <div class="np-fleet-rail" role="radiogroup" aria-label="${WORDS.fleetAsked}">
      <span>${WORDS.railLabel}</span>
      <label class="war-key" data-np-tip="${WORDS.fleetAsked}: you" data-np-tip-line="${WORDS.fleetMeansYou}"><input type="radio" class="war-key-input" name="np-fleet-rail" value="you"><b>${WORDS.railYou}</b></label>
      <label class="war-key" data-np-tip="${WORDS.fleetAsked}: the staff" data-np-tip-line="${WORDS.fleetMeansStaff}"><input type="radio" class="war-key-input" name="np-fleet-rail" value="staff"><b>${WORDS.railStaff}</b></label>
    </div>`)

  function fleet(state) {
    const proposed = state.v !== 'now'
    if (kind === 'front' && proposed) $('.front-new-choice')?.append(fleetRow('np-front-fleet'))
    if (kind === 'newwar' && proposed) $('.new-war-dialog .war-keys:last-of-type')?.after(fleetRow('np-dialog-fleet'))
    const list = $('nav.forces:not(.rail)')
    if (list && proposed) {
      list.append(fleetPinned())
      $('.np-fleet-more', list).addEventListener('click', () => { list.scrollTop = list.scrollHeight })
    }
    if (state.view === 'foot' && list) list.scrollTop = list.scrollHeight
    if (proposed) $('nav.forces.rail')?.append(fleetRail())
    if (proposed) wireFleet()
  }

  // ---- 2. "Set destination" ------------------------------------------------------------------------------------
  /** The card that is open in this frame: a task force's, or a ship's that is a task force by herself. */
  const CARD = kind === 'tf1' ? { name: 'Task Force 1', mark: 'tf1', it: 'it' } : kind === 'lone' ? { name: 'USS Indianapolis', mark: 'indy', it: 'she', lone: true } : kind === 'kb' ? { name: 'Carrier Striking Force (Kido Butai)', mark: 'kb', it: 'it', side: 'japan', carriers: true } : undefined
  /** The bases a click can fall on in these screens, and whose they are as the war opens. */
  const BASES = { pearl: { name: 'Pearl Harbor', side: 'allies', at: { lat: 21.3576, lon: -157.9555 } }, hilo: { name: 'Hilo', side: 'allies' }, wake: { name: 'Wake Island', side: 'allies' }, midway: { name: 'Midway', side: 'allies' } }
  /** How far off an enemy's base a force with carriers stops unless told to go right in: the staff's own raiding distance. */
  const STAND_OFF = 170
  /** How far the enemy's bombers reach, as the chart already draws it for Japan on 8 December 1941 (`enemyAir.radiusNmi`). */
  const REACH = 650
  /**
   * The card's row for it, always there: on a task force's card under the lines about its admiral and fleet, on a
   * lone ship's over her function buttons. Both are where the game puts "Enter port at ..." and "Join ..." today.
   */
  function ordersRow(withStay) {
    const row = make(`<div class="panel-buttons np-orders-row"><button type="button" class="np-set-destination" aria-pressed="false" data-np-tip="${WORDS.setDestination}" data-np-tip-line="${WORDS.setDestinationTip(CARD.it)}">${WORDS.setDestination}</button>${withStay ? `<button type="button" class="np-stay" aria-pressed="false" data-np-tip="${WORDS.stay}" data-np-tip-line="${WORDS.stayTip(CARD.it)}">${WORDS.stay}</button>` : ''}</div>`)
    if (CARD.lone) $('.function-panel .panel-lone')?.prepend(row)
    else $$('.function-panel .flag-line').at(-1)?.after(row)
    return row
  }
  /** "Awaiting orders" beside the button that ends it: its room is the row's own, so nothing moves as it comes and goes. */
  function awaitingLabel(row) {
    const label = make(`<span class="np-await-label"><i class="np-await"></i>${WORDS.awaiting}</span>`)
    row.append(label)
    return label
  }
  /**
   * The line that says where the force is bound. On a task force's card it is the line under its name. A lone ship's
   * card has her class there, and says where she is bound in her orders, the tab that is open: there the line is the
   * hint that reads "Right-click the chart ..." today, and a destination is the game's own list with "Clear route".
   */
  function boundLine() {
    if (!CARD.lone) {
      const sub = $('.function-panel .panel-sub')
      sub?.classList.add('np-two-lines')
      return sub && { words: sub, set: text => { sub.textContent = text } }
    }
    const hint = $$('.function-panel .panel-orders p.hint').find(line => line.textContent.startsWith('Right-click the chart'))
    if (!hint) return undefined
    hint.classList.add('np-two-lines')
    const slot = make('<div class="np-bound" style="display: contents"></div>')
    hint.replaceWith(slot)
    slot.append(hint)
    return {
      words: hint,
      set: (text, bound, clear) => {
        if (!bound) return slot.replaceChildren(hint)
        slot.innerHTML = `<dl><dt>Destination</dt><dd>${bound.where}</dd><dt>Distance to run</dt><dd>${nmi(bound.nmi)}</dd><dt>Arrives</dt><dd>${arrives(bound)} GMT, in ${formatDuration((bound.nmi / data.speed) * 3600)}</dd></dl><button type="button">Clear route</button>`
        $('button', slot).addEventListener('click', clear)
      },
    }
  }
  const nmi = miles => `${Math.round(miles).toLocaleString('en-GB')} nmi`
  const arrives = bound => formatTime(parseTime(data.time) + (bound.nmi / data.speed) * 3600000)
  /** A length of time, as the game words it (`src/ui/format.ts`). */
  function formatDuration(seconds) {
    const minutes = Math.round(seconds / 60)
    if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
    const hours = Math.round(minutes / 60)
    const days = Math.floor(hours / 24)
    const rest = hours % 24
    const hoursText = `${rest} ${rest === 1 ? 'hour' : 'hours'}`
    if (days === 0) return hoursText
    const daysText = `${days} ${days === 1 ? 'day' : 'days'}`
    return rest === 0 ? daysText : `${daysText} ${hoursText}`
  }
  /**
   * The card and the chart for a force that is given a destination by the button: lit, the pointer a cross, the next
   * click on the chart the destination. `card` says what the line under the name reads in each state.
   */
  function destination(card) {
    const button = $('.np-set-destination')
    const chart = canvas()
    const line = boundLine()
    if (!chart || !line) return
    const proposed = Boolean(button)
    const note = $('.np-route-note')
    let rightIn = false
    let intoPort = false
    // The tile that changes as she gets under way: a task force's speed, a lone ship's course.
    const tile = $$('.function-panel .panel-tile').find(each => each.querySelector('dt')?.textContent === (CARD.lone ? 'Course' : 'Speed'))
    const tileBefore = tile?.innerHTML
    const bearing = () => `${String(Math.round(bound.bearing) % 360).padStart(3, '0')}°`
    let choosing = false
    let bound

    function show() {
      button?.setAttribute('aria-pressed', String(choosing))
      chart.classList.toggle('np-aiming', choosing)
      line.set('', undefined)
      if (choosing) line.words.textContent = WORDS.choosing(CARD.it)
      else if (bound && CARD.lone) line.set('', bound, () => { bound = undefined; show() })
      else if (bound) line.set(`To ${bound.where}, ${nmi(bound.nmi)}, arrives ${arrives(bound)} GMT`)
      else card.idle(line.words)
      if (tile) tile.innerHTML = !bound ? tileBefore : CARD.lone ? `<dt>Course</dt><dd>${bearing()}</dd>` : `<dt>Speed</dt><dd>${data.speed} knots</dd><dd class="panel-tile-note">on ${bearing()}</dd>`
      drawRoute()
      showNote()
      card.changed?.(Boolean(bound))
    }
    function drawRoute() {
      $('.np-route')?.remove()
      if (!bound) return
      const from = data.marks[CARD.mark]
      const path = alongGreatCircle(data.from, bound.to, 24).map(point => pixelOf(point, from)).filter(Boolean)
      const line = path.length > 2 ? path : [from, bound.at]
      const end = line.at(-1)
      // The heading's stub ahead of the diamond, as the chart draws it for a force under way.
      const ahead = line[1] ?? end
      const length = Math.hypot(ahead.x - from.x, ahead.y - from.y) || 1
      const [dx, dy] = [(ahead.x - from.x) / length, (ahead.y - from.y) / length]
      overlay().insertAdjacentHTML('afterbegin', `<g class="np-route">
        <path d="M${line.map(point => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join('L')}" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="1.5" stroke-dasharray="6 5"/>
        <rect x="${end.x - 2.5}" y="${end.y - 2.5}" width="5" height="5" fill="rgba(255,255,255,0.9)"/>
        <path d="M${from.x + dx * 7} ${from.y + dy * 7}L${from.x + dx * 19} ${from.y + dy * 19}" stroke="#ffdc5e" stroke-width="2"/>
      </g>`)
    }
    /** What the card says under its buttons of the route just set: a stand-off, the enemy's reach, going into port. */
    function showNote() {
      if (!note) return
      const base = bound?.base
      const lines = []
      if (base?.enemy && CARD.carriers) lines.push(rightIn ? `Goes right in to ${base.name}. <button type="button" class="link np-right-in">Stop ${STAND_OFF} nmi off</button>` : `Stops ${STAND_OFF} nmi off ${base.name}. <button type="button" class="link np-right-in" data-np-tip="Go right in" data-np-tip-line="${STAND_OFF} nautical miles is striking distance for its aircraft and clear of the base's guns. Go right in to bombard or to anchor there.">Go right in</button>`)
      if (bound?.inReach) lines.push(`<span class="np-warn">Within reach of bombers from ${BASES.pearl.name} (${REACH} nmi) for the first ${formatDuration(bound.inReach * 3600)} at ${data.speed} knots.</span>`)
      if (base && !base.enemy && current.v === 'b') lines.push(`<label class="check"><input type="checkbox" ${intoPort ? 'checked' : ''}><span>Go into port on arrival</span></label>`)
      note.innerHTML = lines.join('<br>')
      $('.np-right-in', note)?.addEventListener('click', () => { rightIn = !rightIn; route(base) })
      $('input', note)?.addEventListener('change', event => { intoPort = event.target.checked })
    }
    /** Routes the force to a base, or short of it. */
    function route(base, at) {
      const from = data.marks[CARD.mark]
      let to = at ? positionAt(at.x, at.y) : base.to
      if (!to) return
      const whole = passage(data.from, to)
      let short = 0
      if (proposed && base?.enemy && CARD.carriers && !rightIn) short = STAND_OFF
      const path = alongGreatCircle(data.from, to, 400)
      const end = short ? path.find(point => passage(point, to).nmi <= short) ?? to : to
      const run = whole.nmi - short
      // How long of it lies within the reach of the enemy's bombers the chart draws.
      const within = CARD.side === 'japan' ? path.filter(point => passage(data.from, point).nmi <= run && passage(point, BASES.pearl.at).nmi <= REACH).length / 400 * whole.nmi / data.speed : 0
      const where = !base ? formatPosition(to) : !proposed ? formatPosition(to) : short ? `a point ${short} nmi off ${base.name}` : base.name
      bound = { at: pixelOf(end, at ?? from) ?? at, to: end, nmi: run, bearing: whole.bearing, base: base && { ...base, to }, where, inReach: proposed && within >= 1 ? within : 0 }
      choosing = false
      show()
    }
    function setAt(event) {
      const box = chart.getBoundingClientRect()
      let at = { x: event.clientX - box.left, y: event.clientY - box.top }
      // On a base's marker the destination is the base itself.
      const id = Object.keys(BASES).find(name => data.marks[name] && Math.hypot(data.marks[name].x - at.x, data.marks[name].y - at.y) <= 14)
      if (id) at = data.marks[id]
      rightIn = false
      intoPort = false
      route(id ? { ...BASES[id], enemy: BASES[id].side !== (CARD.side ?? 'allies'), to: positionAt(at.x, at.y) } : undefined, at)
    }
    button?.addEventListener('click', () => {
      choosing = !choosing
      show()
    })
    chart.addEventListener('click', event => {
      if (choosing) setAt(event)
    })
    // The right-click stays as it is.
    chart.addEventListener('contextmenu', event => {
      event.preventDefault()
      setAt(event)
    })
    escape = () => {
      if (!choosing) return
      choosing = false
      show()
    }
    show()
    return { clear() { bound = undefined; choosing = false; show() }, bound: () => bound }
  }
  let escape

  function dest(state) {
    if (!CARD) return
    // As the game is built a right-click sets a route, and that is all: it works in "now" too.
    if (state.v === 'now') {
      const was = boundWords()
      return destination({ idle: line => { line.textContent = was } })
    }
    routeNote(ordersRow(false))
    const named = boundWords().replace('34°00′N 132°24′E', 'Hashirajima')
    destination({ idle: line => { line.textContent = named.startsWith('To ') ? named : WORDS.noDestination } })
  }
  /** The words the card has now for where the force is bound, before anything is changed. */
  const boundWords = () => (CARD.lone ? $$('.function-panel .panel-orders p.hint').find(line => line.textContent.startsWith('Right-click the chart')) : $('.function-panel .panel-sub'))?.textContent ?? ''
  /** Room under the card's buttons for what is said of a route: three lines kept, so nothing moves as it comes and goes. */
  function routeNote(row) {
    const note = make('<p class="np-route-note"></p>')
    row.after(note)
    return note
  }

  // ---- 3. The clock -------------------------------------------------------------------------------------------
  function clockFix(state) {
    if (state.v === 'now') return
    clock.wire()
    spaceKey = () => (clock.stopped() ? clock.go() : clock.halt())
    if (kind === 'open') {
      // Until the clock first runs, the strip says it is stopped and how to start it; then the latest message is back.
      const strip = $('.log-strip')
      const first = strip?.firstElementChild
      if (!strip || !first) return
      const note = make(`<div class="log-note np-clock-note" role="note"><span>${WORDS.clockStopped}</span></div>`)
      first.hidden = true
      first.style.display = 'none'
      strip.prepend(note)
      clock.changed = () => {
        if (clock.stopped()) return
        note.remove()
        first.hidden = false
        first.style.display = ''
        clock.changed = undefined
      }
    }
  }
  addEventListener('keydown', event => {
    if (event.key === 'Escape') escape?.()
    if (event.key === ' ' && spaceKey && !event.target.closest?.('input, button, select')) {
      event.preventDefault()
      spaceKey()
    }
  })

  // ---- 4. Awaiting orders --------------------------------------------------------------------------------------
  /** The forces of the player's that open this war at sea with no orders: found in the real war, 24 December 2026. */
  const IDLE = kind === 'strays'
    // 26 April 1942 in a player's own war, every switch the staff's: the six forces the game had left in the player's hands.
    ? ['Astoria, disabled', 'HMS Emerald', 'Sepulga, disabled', 'Ships from Cebu', 'Ships from Singapore', 'USS Mahan'].map(name => ({ name }))
    : kind === 'kb' || kind === 'arrive' ? []
    : [{ name: 'Task Force 1', mark: 'tf1' }, { name: 'USS Indianapolis', mark: 'indy' }]
  function awaiting(state) {
    if (state.v === 'now') return
    const withStay = state.v === 'b'
    /** Those told to stay where they are, in option B. */
    const staying = new Set()
    let destinationSet = false
    // With the fleet the staff's, what the game leaves without orders is the staff's to pick up, and is not the player's to mind.
    const idle = () => (kind === 'strays' && staffHasFleet ? [] : IDLE.filter(force => !staying.has(force.name) && !(force.name === CARD?.name && destinationSet)))

    const list = $('nav.forces:not(.rail)')
    const rail = $('nav.forces.rail')
    let key
    let railCount
    if (list) {
      key = make(`<button type="button" class="np-await-key" aria-pressed="false" data-np-tip="${WORDS.awaiting}" data-np-tip-line="Your task forces at sea with no destination, mission or patrol. Press to show only these."><i class="np-await"></i><span>${WORDS.awaiting}</span><span class="count"></span></button>`)
      $('.forces-bar', list)?.after(key)
      key.addEventListener('click', () => {
        const on = key.getAttribute('aria-pressed') !== 'true'
        key.setAttribute('aria-pressed', String(on))
        list.classList.toggle('np-filtered', on)
        list.scrollTop = 0
      })
    }
    if (rail) {
      railCount = make(`<span class="rail-count np-await-count" data-np-tip="${WORDS.awaiting}"><i class="np-await"></i><b></b>${WORDS.railAwaiting}</span>`)
      $$('.rail-count', rail).at(-1)?.after(railCount)
    }

    const card = $('.function-panel')
    const selected = card ? $('h2', card)?.textContent?.trim() : undefined
    let route
    if (card && CARD) {
      const row = ordersRow(withStay)
      routeNote(row)
      const stay = $('.np-stay', row)
      const label = awaitingLabel(row)
      route = destination({
        idle: line => {
          line.textContent = staying.has(CARD.name) ? WORDS.staying : WORDS.noDestination
        },
        changed: bound => {
          destinationSet = bound
          label.classList.toggle('off', bound || staying.has(CARD.name))
          if (bound && staying.delete(CARD.name)) stay?.setAttribute('aria-pressed', 'false')
          show()
        },
      })
      stay?.addEventListener('click', () => {
        const on = stay.getAttribute('aria-pressed') !== 'true'
        stay.setAttribute('aria-pressed', String(on))
        if (on) staying.add(CARD.name)
        else staying.delete(CARD.name)
        route?.clear()
      })
    }

    function show() {
      const names = new Set(idle().map(force => force.name))
      // The list: the mark in its room at the right of the name, and the rows the count narrows to.
      for (const row of $$('nav.forces li')) {
        const name = $('.forces-name', row)?.textContent?.trim()
        const on = names.has(name)
        row.classList.toggle('np-idle', on)
        // In the staff's hands they wear the staff's mark, as its other forces do.
        const taken = kind === 'strays' && staffHasFleet && IDLE.some(force => force.name === name)
        const badge = $('.np-taken', row)
        if (taken && !badge) $('.forces-name', row)?.insertAdjacentHTML('beforeend', staffMark(14).replace('class="staff-mark"', 'class="staff-mark np-taken"'))
        if (!taken) badge?.remove()
        const button = $('button', row)
        const mark = $('.np-await', row)
        if (on && !mark) button?.append(make(`<i class="np-await" role="img" aria-label="${WORDS.awaiting}"></i>`))
        if (!on) mark?.remove()
      }
      if (key) {
        $('.count', key).textContent = names.size
        key.classList.toggle('none', names.size === 0)
      }
      if (railCount) {
        $('b', railCount).textContent = names.size
        railCount.classList.toggle('none', names.size === 0)
        railCount.dataset.npTipLine = names.size === 1 ? '1 task force of yours has no orders.' : `${names.size} task forces of yours have no orders.`
      }
      // The chart: the force's own diamond, filled amber.
      $('.np-await-marks')?.remove()
      const marks = idle().map(force => ({ force, at: data.marks?.[force.mark] })).filter(({ at }) => within(at))
      overlay()?.insertAdjacentHTML('beforeend', `<g class="np-await-marks">${marks.map(({ force, at }) => diamond(at, { fill: AMBER, selected: force.name === selected })).join('')}</g>`)
    }
    fleetChanged = show
    show()
  }

  // ---- The alert stack, as `src/ui/shell/Alerts.tsx` draws it ---------------------------------------------------
  const BELL = '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M12 2.3a1.6 1.6 0 0 1 1.6 1.8A6.2 6.2 0 0 1 18.2 10v5.2l2.3 3.3H3.5l2.3-3.3V10A6.2 6.2 0 0 1 10.4 4.1 1.6 1.6 0 0 1 12 2.3ZM9.7 19.7h4.6a2.3 2.3 0 0 1-4.6 0Z"></path></svg>'
  const CROSS = '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"></path></svg>'
  /** One card of the stack. `buttons` is markup for its row; `clock` the words of its pill, if it touched the clock. */
  const alertCard = ({ weight = 'notable', kind, time, lines, stopping = false, staff = false, clock: pill = '', buttons = '<button type="button">Go to</button>' }) => make(`
    <div class="alert${stopping ? ' stopping' : ''}" role="alert"><div class="alert-head"><i class="log-mark ${weight}"></i><strong>${kind}</strong><time>${time}</time>${staff ? staffMark(14) : ''}<button type="button" class="alert-icon" aria-label="What these do">${BELL}</button><button type="button" class="alert-icon" aria-label="Dismiss">${CROSS}</button></div>${lines.map(line => `<p>${line}</p>`).join('')}<div class="alert-buttons">${pill ? `<span class="alert-clock">${pill}</span>` : ''}${buttons}</div></div>`)
  /** The stack itself, at the chart's bottom left, where the game puts it. */
  function alertStack() {
    let stack = $('section.alerts')
    if (!stack) {
      stack = make('<section class="alerts" aria-label="Alerts"></section>')
      $('main.main')?.append(stack)
    }
    return stack
  }
  /** Tells the page that holds this frame what to write under it. */
  const tell = text => parent?.postMessage({ npTally: text, frame }, '*')
  /** What the page's own buttons ask of the fix on screen. */
  let command
  /** What Space does in the fix on screen. */
  let spaceKey

  // ---- The clock and alerts: one recorded day of war, played with the alerts as installed and as proposed --------
  /** Game minutes a real second for each speed of the strip, in its order. */
  const SPEED_MINUTES = [1 / 60, 1 / 6, 1, 10, 60, 240, 480]
  const hhmm = minutes => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.floor(minutes) % 60).padStart(2, '0')}`
  function day(state) {
    const DAY = window.NP_DAYS?.[state.view || 'dec']
    if (!DAY || !$('main.main')) return
    const mode = state.v
    const proposed = mode !== 'now'
    const stack = alertStack()
    const speeds = clock.speeds()
    const stop = clock.stop()
    // The strip's one line: a war that opens on "Nothing yet." is given the line its first message will have.
    let strip = $('.log-strip .log-line')
    const nothing = $('.log-strip > .hint')
    const timeText = $('.clock')
    /** The speed the player chose, and the speed in force: the game as built keeps only the second. */
    let chosen = speeds[4]
    let inForce = chosen
    let t = 0
    let next = 0
    let running = false
    let over = false
    let auto = false
    let autoAt = 0
    let last = performance.now()
    /** Each card: what it is about, its lines, whether it stopped the clock, and when it was shown. */
    let cards = []
    const count = { stops: 0, slows: 0, cards: 0, presses: 0 }
    const speedName = button => `${button.firstChild.textContent} a second`

    const words = m => {
      if (!proposed || !m.near) return m.x
      if (m.k === 'Contact lost') return `Enemy force ${m.near}, now made out: ${m.e}.`
      if (m.k === 'Enemy force sighted') return `Enemy force ${m.near}: ${m.e}.`
      return m.x
    }
    const kindOf = m => (proposed && m.major ? (m.k === 'Contact lost' ? 'Large enemy force made out' : 'Large enemy force sighted') : m.k)

    function draw() {
      const held = cards.some(card => card.holds)
      for (const each of speeds) {
        each.setAttribute('aria-pressed', String(running && each === inForce))
        if (each === (proposed ? chosen : inForce)) each.setAttribute('aria-current', 'true')
        else each.removeAttribute('aria-current')
      }
      stop.setAttribute('aria-pressed', String(!running))
      timeText.textContent = `${formatTime(DAY.begun + Math.floor(t) * 60000)} GMT`
      // The stack: the latest lowest, four at most, as the game has it.
      const shown = cards.slice(-4)
      stack.replaceChildren()
      if (cards.length) {
        const more = cards.length - shown.length
        const head = make(`<div class="alert-all">${more > 0 ? (proposed ? `<button type="button" class="link np-more" data-np-tip="Opens Messages at these">${more} more</button>` : `<span>${more} more</span>`) : ''}<button type="button">Dismiss all</button></div>`)
        head.lastElementChild.addEventListener('click', () => { cards = []; draw() })
        stack.append(head)
      }
      for (const card of shown) {
        const m = card.m
        const now = !proposed
        // As built, every sighting that paused keeps "Resume" and "Clock paused" after the clock is running again.
        const resume = now ? card.did === 'pause' && m.k === 'Enemy force sighted' : card.holds
        const el = alertCard({
          weight: m.w, kind: card.kind, time: hhmm(m.t), lines: card.lines.length > 3 ? [...card.lines.slice(0, 3), `And ${card.lines.length - 3} more.`] : card.lines, stopping: card.edge, staff: Boolean(m.s),
          // As proposed the card that stopped the clock says so with its one button, "Resume at ...", and needs no second label.
          clock: now ? (card.did === 'pause' ? 'Clock paused' : card.did === 'slow' ? 'Clock slowed to 1×' : '') : '',
          buttons: `<button type="button">Go to</button>${now && m.k === 'Air raid detected' ? '<button type="button" aria-pressed="false">Watch</button>' : ''}${resume ? `<button type="button" class="primary np-resume" aria-label="Dismiss and resume">${proposed ? `Resume at ${speedName(chosen)}` : 'Resume'}</button>` : ''}`,
        })
        $('[aria-label="Dismiss"]', el).addEventListener('click', () => { cards = cards.filter(each => each !== card); draw() })
        $('.np-resume', el)?.addEventListener('click', () => { cards = cards.filter(each => each !== card); go() })
        stack.append(el)
      }
      tell(`<b>${hhmm(t)}${over ? ', the day is over' : ''}</b> · the clock was stopped <b>${count.stops}</b> ${count.stops === 1 ? 'time' : 'times'}${count.slows ? ` and slowed to 1× <b>${count.slows}</b> ${count.slows === 1 ? 'time' : 'times'}` : ''} · <b>${count.cards}</b> ${count.cards === 1 ? 'card' : 'cards'} shown${count.presses ? ` · <b>${count.presses}</b> ${count.presses === 1 ? 'press' : 'presses'} to keep it going` : ''}${held && !running ? ' · <b>waiting for you</b>' : ''}`)
    }
    /** Sets the clock going: at the speed in force as the game is built, at the speed chosen as proposed. */
    function go(speed) {
      if (over) return
      if (speed) chosen = inForce = speed
      if (proposed) inForce = chosen
      for (const card of cards) card.holds = false
      running = true
      last = performance.now()
      draw()
    }
    function halt() {
      running = false
      draw()
    }
    function deliver(batch) {
      let paused = false
      let slowed = false
      for (const m of batch) {
        const action = proposed ? m[mode] : m.now
        if (!strip && nothing) {
          strip = make('<button type="button" class="log-line"><i class="log-mark"></i><time></time><span></span></button>')
          nothing.replaceWith(strip)
        }
        if (strip) {
          strip.className = `log-line ${m.w}`
          $('time', strip).textContent = `${formatTime(DAY.begun).replace(/,.*/, '')}, ${hhmm(m.t)}`
          $('span', strip).textContent = words(m)
        }
        if (action === 'log') continue
        const stops = action === 'pause'
        paused ||= stops
        slowed ||= action === 'slow'
        // As proposed one event is one card: a later word of the same raid, ship or base takes the card's place.
        const old = proposed ? cards.find(card => card.key === m.j) : undefined
        if (old) {
          if (old.m.t === m.t && old.m.k === m.k) old.lines.push(words(m))
          else old.lines = [words(m)]
          Object.assign(old, { m, kind: kindOf(m), holds: old.holds || stops, edge: old.edge || stops, shown: performance.now() })
          if (stops) cards = [...cards.filter(card => card !== old), old]
        } else {
          count.cards++
          cards.push({ key: m.j, m, kind: kindOf(m), lines: [words(m)], holds: stops, edge: action === 'pause' || action === 'slow', did: action, shown: performance.now() })
        }
      }
      // The game keeps thirty and drops the oldest.
      cards = cards.slice(-30)
      // As proposed, the cards that stopped the clock are the lowest, always in view.
      if (proposed) cards = [...cards.filter(card => !card.holds), ...cards.filter(card => card.holds)]
      if (paused) {
        count.stops++
        running = false
      } else if (slowed) {
        count.slows++
        inForce = speeds[0]
      }
      autoAt = performance.now() + 650
      return paused
    }
    function tick(now) {
      if (html.dataset.npFix !== 'day') return
      if (running) {
        t = Math.min(1440, t + SPEED_MINUTES[speeds.indexOf(inForce)] * Math.min(0.1, (now - last) / 1000))
        while (next < DAY.m.length && DAY.m[next].t <= t) {
          const at = DAY.m[next].t
          const batch = []
          while (next < DAY.m.length && DAY.m[next].t === at) batch.push(DAY.m[next++])
          if (deliver(batch)) {
            t = at
            break
          }
        }
        // As proposed a card of news goes by itself, twenty seconds after it came.
        if (proposed) cards = cards.filter(card => card.holds || now - card.shown < 20000)
        if (t >= 1440) {
          over = true
          running = false
        }
        draw()
      }
      // The page's "keep it going for me": what a person would press, a moment after each stop.
      if (auto && !over && now > autoAt) {
        if (!running) {
          const resume = $('.np-resume', stack)
          if (!resume && cards.length > 4) { cards = []; count.presses++ }
          count.presses++
          if (resume) resume.click()
          else go(proposed ? undefined : speeds[4])
        } else if (!proposed && inForce !== speeds[4]) {
          count.presses++
          go(speeds[4])
        }
      }
      last = now
      requestAnimationFrame(tick)
    }
    stop.addEventListener('click', halt)
    for (const each of speeds) each.addEventListener('click', () => go(each))
    spaceKey = () => (running ? halt() : go())
    command = name => {
      if (name === 'auto') {
        auto = !auto
        if (auto && !running && !cards.some(card => card.holds)) go()
      }
      return auto
    }
    draw()
    requestAnimationFrame(tick)
  }

  // ---- Your bases together: a section of the forces list, and a search that finds any place ------------------------
  function bases(state) {
    const list = $('nav.forces:not(.rail)')
    const rows = window.NP_BASES
    if (!list || !rows) return
    const search = $('.forces-search', list)
    /** The list's search, as the game's narrows every section. */
    function filter(text) {
      const query = text.trim().toLowerCase()
      for (const item of $$('li', list)) item.classList.toggle('np-unfound', Boolean(query) && !$('.forces-name', item)?.textContent.toLowerCase().includes(query))
      const enemy = $('.np-enemy-bases', list)
      if (enemy) enemy.hidden = !query
      for (const each of $$('details', list)) {
        const found = $$('li:not(.np-unfound):not(.np-out)', each).length
        each.classList.toggle('np-empty', Boolean(query) && found === 0)
        if (each === enemy) $('.count', each).textContent = found
      }
    }
    search.addEventListener('input', () => filter(search.value))
    if (state.v === 'now') {
      // As built: a base with no ship and no squadron is in no section, so its name finds nothing.
      if (state.view) {
        search.value = state.view
        filter(state.view)
      }
      return
    }
    const number = value => value.toLocaleString('en-GB')
    const lowest = row => Math.min(...[row[1], row[2]].filter(n => n >= 0))
    const short = row => (row[1] >= 0 && row[1] < 25) || (row[2] >= 0 && row[2] < 30)
    const KEYS = [['all', 'All', () => true], ['short', 'Running short', short], ['men', 'Troops', row => row[3] > 0], ['lift', 'Transports', row => row[4] > 0]]
    const section = make(`<details open aria-label="Bases" class="np-bases"><summary>Bases <span class="count">${rows.length}</span></summary>
      <div class="np-bases-keys" role="group" aria-label="Show">${KEYS.map(([id, label, test]) => `<button type="button" value="${id}" aria-pressed="${id === 'all'}">${label} <b>${rows.filter(test).length}</b></button>`).join('')}</div>
      <ul>${rows.map((row, index) => {
        const [name, oil, days, men, lift, aircraft] = row
        const parts = []
        // Each figure keeps to one line, as an air group's count of a role does.
        const part = (text, warn) => parts.push(`<span class="forces-air-role${warn ? ' np-warn' : ''}">${text}</span>`)
        if (oil >= 0) part(`Oil ${oil}%`, oil < 25)
        if (days >= 0) part(`Supplies ${days > 365 ? 'over a year' : `${days} days`}`, days < 30)
        if (men) part(`${number(men)} men`)
        if (lift) part(`transports for ${number(lift)}`)
        if (aircraft) part(`${aircraft} aircraft`)
        return `<li data-row="${index}"><button type="button" aria-pressed="false"><span class="forces-name">${name}</span><span class="forces-note forces-air">${parts.join(' · ') || 'Nothing here'}</span></button></li>`
      }).join('')}</ul></details>`)
    const enemy = make(`<details open aria-label="Enemy bases" class="np-enemy-bases" hidden><summary>Enemy bases <span class="count"></span></summary><ul>${(window.NP_ENEMY_BASES ?? []).map(name => `<li><button type="button" aria-pressed="false"><span class="forces-name">${name}</span><span class="forces-note forces-air">Held by the enemy</span></button></li>`).join('')}</ul></details>`)
    const after = $('details[aria-label="Ships in port"]', list) ?? $$('details', list).at(-1)
    after.after(section, enemy)
    let key = 'all'
    function show() {
      const test = KEYS.find(([id]) => id === key)[2]
      const items = $$('li', section)
      // Those running short come shortest first; otherwise by name, as the list's other sections are.
      const order = items.slice().sort((a, b) => (key === 'short' ? lowest(rows[Number(a.dataset.row)]) - lowest(rows[Number(b.dataset.row)]) : Number(a.dataset.row) - Number(b.dataset.row)))
      $('ul', section).append(...order)
      for (const item of items) item.classList.toggle('np-out', !test(rows[Number(item.dataset.row)]))
      for (const button of $$('.np-bases-keys button', section)) button.setAttribute('aria-pressed', String(button.value === key))
      // The rows keep at least the list's own height, so the keys stay where they are when a key leaves few rows.
      const at = list.scrollTop
      $('ul', section).style.minHeight = `${list.clientHeight}px`
      filter(search.value)
      list.scrollTop = at
    }
    section.addEventListener('click', event => {
      const button = event.target.closest('.np-bases-keys button')
      if (!button) return
      key = button.value
      show()
    })
    show()
    if (state.view) {
      search.value = state.view
      filter(state.view)
    } else list.scrollTop = section.offsetTop - 44
  }

  // ---- Being told what happened: the lasting news kept apart from the routine --------------------------------------
  function diary(state) {
    const head = $('.log-head .log-groups')
    const list = $('.log-scroll .log-list')
    const entries = window.NP_DIARY
    if (!head || !list || !entries || state.v === 'now') return
    const routine = list.innerHTML
    const all = $('button', head)
    const key = make(`<button type="button" class="np-diary-key" aria-pressed="false" data-np-tip="War diary" data-np-tip-line="Kept for the whole war: ships lost and crippled, bases taken and lost, landings, and each action's report. The other lists hold the latest 200 reports.">War diary <b>${entries.length}</b></button>`)
    head.prepend(key)
    const days = new Map()
    for (const [time, words, major] of entries) {
      const stamp = formatTime(time)
      const [day, clockTime] = [stamp.replace(/,.*/, ''), stamp.replace(/.*, /, '')]
      if (!days.has(day)) days.set(day, [])
      days.get(day).push(`<button type="button" class="log-line ${major ? 'urgent' : 'notable'}"><i class="log-mark"></i><time>${clockTime}</time><span>${words}</span></button>`)
    }
    const kept = [...days].map(([day, lines]) => lines.map((line, index) => `<li>${index === 0 ? `<h3 class="log-day">${day}</h3>` : ''}${line}</li>`).join('')).join('')
    function show(diaryOn) {
      key.setAttribute('aria-pressed', String(diaryOn))
      all.setAttribute('aria-pressed', String(!diaryOn))
      list.innerHTML = diaryOn ? kept : routine
      const scroll = $('.log-scroll')
      scroll.scrollTop = diaryOn ? 0 : scroll.scrollHeight
    }
    key.addEventListener('click', () => show(true))
    all.addEventListener('click', () => show(false))
    show(state.view !== 'all')
  }

  // ---- Carrier battles: a time on everything that has one -----------------------------------------------------------
  function times(state) {
    // The times here, and the raid, are made up for the picture: the game holds the real ones and shows none of them.
    if (kind === 'tf8') {
      // A raid's warning, as the game words it now and as proposed.
      const now = state.v === 'now'
      alertStack().append(alertCard({
        weight: 'urgent', kind: 'Air raid detected', time: '00:20', stopping: true,
        lines: [now ? 'Task Force 8: air raid coming in by radar, about 30 aircraft, 42 miles off, bearing 250°.' : 'About 30 aircraft, 42 nmi off, bearing 250°, seen by Task Force 8\'s radar. <b>Overhead about 00:32.</b> No fighters aloft to meet them.'],
        clock: now ? 'Clock paused' : '',
        buttons: `<button type="button">Go to</button><button type="button" aria-pressed="false">Watch</button>${now ? '' : '<button type="button" class="primary">Resume at 1 min a second</button>'}`,
      }))
      return
    }
    if (state.v === 'now') return
    const flight = $('.air-flights li span')
    if (flight) flight.insertAdjacentHTML('beforeend', '<span class="np-when">ready about 00:35 · away by 00:45 · back about 05:20</span>')
    const wind = $('.air-wind-line')
    if (wind) wind.insertAdjacentHTML('afterend', '<p class="hint np-deck-line">Flight deck clear. With this search spotted, fighters can next go up at about 00:45.</p>')
  }

  // ---- Landings: the force off its beach. Told it has arrived, the landing offered there, the men ashore in one place --
  /** From the player's own save, 18 June 1942: the troops aboard Watchtower and what the side believes of the island. */
  const LANDING = { base: 'Guadalcanal (Lunga Point)', men: 1713, units: 2, believed: 'no garrison known there (the record of 8 June, 10 days old)' }
  function land(state) {
    const card = $('.function-panel .panel-body')
    if (!card || state.v === 'now' || $('section.sheet')) return
    const men = LANDING.men.toLocaleString('en-GB')
    const landAt = `Land troops at ${LANDING.base}`
    const block = make(`<div class="np-landing">
      <p><b>${men} men aboard</b>, in ${LANDING.units} units. The enemy at ${LANDING.base}: ${LANDING.believed}.</p>
      <div class="panel-buttons"><button type="button" class="primary np-land">${landAt}</button><button type="button" class="np-off" disabled data-np-tip="Take the men off" data-np-tip-line="Brings your men ashore here back aboard, 600 an hour.">Take the men off</button></div>
      <div class="np-landing-keys" role="group" aria-label="Orders ashore"><span>Ashore</span><button type="button" value="attack" disabled>Attack</button><button type="button" value="hold" disabled>Hold</button><button type="button" value="staff" disabled>Leave to the staff</button></div>
      <p class="np-ashore"></p>
    </div>`)
    $$('.flag-line', card).at(-1)?.after(block) ?? card.prepend(block)
    const sub = $('.function-panel .panel-sub')
    if (sub) sub.textContent = `Lying off ${LANDING.base} since 16 June, 14:37 GMT.`
    const arrived = alertCard({ weight: 'notable', kind: 'Task force arrived', time: '14:37', lines: [`Watchtower has reached ${LANDING.base} with ${men} men aboard.`], buttons: `<button type="button">Go to</button><button type="button" class="primary np-land">${landAt}</button>` })
    alertStack().append(arrived)
    let ashore = 'none'
    let order = 'attack'
    function show() {
      for (const button of $$('.np-land')) {
        button.disabled = ashore !== 'none'
        button.classList.toggle('primary', ashore === 'none')
      }
      $('.np-off', block).disabled = ashore !== 'landed'
      for (const key of $$('.np-landing-keys button', block)) {
        key.disabled = ashore !== 'landed'
        key.setAttribute('aria-pressed', String(ashore === 'landed' && key.value === order))
      }
      const orders = { attack: 'ordered to attack', hold: 'ordered to hold', staff: 'left to the staff' }
      $('.np-ashore', block).textContent = ashore === 'none' ? 'None of your men are ashore here.' : ashore === 'off' ? `Taking the men off, 600 an hour: all aboard in about 3 hours.` : `${men} men ashore, ${orders[order]}. The fight is reckoned each day at 00:00 GMT, and a line in Messages says how it went.`
    }
    for (const button of [$('.np-land', block), $('.np-land', arrived)]) {
      button.addEventListener('click', () => {
        ashore = 'landed'
        arrived.remove()
        show()
      })
    }
    $('.np-off', block).addEventListener('click', () => {
      ashore = 'off'
      show()
    })
    block.addEventListener('click', event => {
      const key = event.target.closest('.np-landing-keys button')
      if (!key) return
      order = key.value
      show()
    })
    $('[aria-label="Dismiss"]', arrived).addEventListener('click', () => arrived.remove())
    show()
  }

  // ---- Landings: loading troops at a base. Will they fit, said before the order and not by refusing it --------------
  /** Men a ship carries, from the side's own view of Sydney on 8 June 1942 (`shipping[].troops`), and what the form's own note gives warships. */
  const MEN_A_SHIP = { 'Attack transport': 1070, 'KPM steamer': 860 }
  const MEN_A_WARSHIP = { Destroyer: 150, 'Light cruiser': 300 }
  function load(state) {
    const panel = $('.panel.framed')
    const form = panel && $('fieldset.loading', panel)
    const submit = panel && $('.panel-foot button[type=submit]', panel)
    if (!form || !submit) return
    const proposed = state.v !== 'now'
    const number = value => value.toLocaleString('en-GB')
    const merchants = $$('label.field', form).map(label => ({ name: $('span', label).textContent.replace(/ \(of \d+\)$/, ''), input: $('input', label) }))
    const troops = $$('label.check', form).map(label => ({ input: $('input', label), men: Number(/\(([\d,]+) men\)/.exec(label.textContent)?.[1].replace(/,/g, '') ?? 0) }))
    const ships = $$('.ship-group', panel).flatMap(group => $$('input[type=checkbox]', group).map(input => ({ input, men: MEN_A_WARSHIP[$('h3', group).textContent.trim()] ?? 0 })))
    const carriers = () => merchants.reduce((sum, each) => sum + (MEN_A_SHIP[each.name] ?? 0) * (Number(each.input.value) || 0), 0)
    // Destroyers and light cruisers carry men only when no transport sails with them, as the form's own note says.
    const room = () => carriers() || ships.reduce((sum, each) => sum + (each.input.checked ? each.men : 0), 0)
    const men = () => troops.reduce((sum, each) => sum + (each.input.checked ? each.men : 0), 0)
    const any = () => ships.some(each => each.input.checked) || merchants.some(each => Number(each.input.value) > 0)
    const line = make('<p class="np-room"></p>')
    if (proposed) troops.at(-1)?.input.closest('label').after(line)
    function show() {
      const [has, wants] = [room(), men()]
      const over = wants - has
      if (proposed) {
        // What more of the ships lying here would carry the men left over.
        const more = merchants.filter(each => MEN_A_SHIP[each.name]).map(each => ({ name: each.name, need: Math.ceil(over / MEN_A_SHIP[each.name]), spare: Number(each.input.max) - (Number(each.input.value) || 0) })).filter(each => each.need <= each.spare)
        const all = merchants.reduce((sum, each) => sum + (MEN_A_SHIP[each.name] ?? 0) * Number(each.input.max), 0)
        const way = more.length ? `${more.map(each => `${each.need} more ${each.name}${each.need === 1 ? '' : 's'}`).join(', or ')} would carry them.` : `Every transport here together has room for ${number(all)}.`
        line.innerHTML = !wants ? `Room for ${number(has)} men in the ships chosen.` : over > 0 ? `<span class="np-warn">Room for ${number(has)} men in the ships chosen; ${number(wants)} ticked. ${number(over)} too many: ${way}</span>` : `Room for ${number(has)} men in the ships chosen; ${number(wants)} ticked. They fit.`
        submit.disabled = !any() || over > 0
        submit.dataset.npTip = 'Form task force'
        submit.dataset.npTipLine = over > 0 ? 'The troops ticked do not fit in the ships chosen.' : 'Sails the ships ticked, with what is loaded.'
      } else submit.disabled = !any()
    }
    panel.addEventListener('input', show)
    submit.closest('form').addEventListener('submit', event => {
      event.preventDefault()
      const [has, wants] = [room(), men()]
      if (!proposed && wants > has) {
        // As built: the order is refused, and the form comes back empty.
        alertStack().append(alertCard({ weight: 'urgent', kind: 'Order refused', time: '00:00', lines: [`There is room for ${has} men, and those troops are ${wants}.`], buttons: '' }))
        for (const each of [...ships, ...troops]) each.input.checked = false
        for (const each of merchants) each.input.value = ''
        for (const input of $$('fieldset.loading input[type=number]', panel)) input.value = ''
      }
      show()
    })
    show()
  }

  // ---- Being told what happened: one card when an action ends, and its report -----------------------------------------
  /**
   * The second night of Guadalcanal as Japan, as a player fought it. What the game told: six cards claiming every ship of
   * the contact sunk. What the side could know: its own losses, what its ships fired at and how the enemy looked when
   * lost to sight. The hits and the times of last sight are for the picture; the losses are the played war's.
   */
  const ACTION = {
    title: 'Night action off Guadalcanal',
    span: '12:20 to 13:35 GMT, 75 minutes',
    enemy: 'Contact 7, made out as 2 battleships and 4 destroyers.',
    claims: [
      ['Battleship', 'About 50 shell hits, from six of your ships', '13:30, burning, still under way', 'Claimed sunk'],
      ['Battleship', '4 shell hits', '13:20, under way', 'Damaged'],
      ['Destroyer', '1 shell hit', '13:05, under way', 'Damaged'],
      ['3 destroyers', 'None claimed', '13:35', 'Not hit'],
    ],
    lost: ['Kirishima, battleship: sunk', 'Sendai, light cruiser: sunk', 'Shikinami, destroyer: sunk'],
  }
  function report(state) {
    const stack = alertStack()
    stack.replaceChildren()
    if (state.v === 'now') {
      // As the player's pictures recorded it: six cards in one minute, four of them in view.
      const claims = ['battleship', 'battleship', 'destroyer', 'destroyer', 'destroyer', 'destroyer']
      stack.append(make('<div class="alert-all"><span>2 more</span><button type="button">Dismiss all</button></div>'))
      for (const type of claims.slice(0, 4)) stack.append(alertCard({ weight: 'notable', kind: 'Enemy ship sunk', time: '13:35', lines: [`A ${type} of contact 7 is claimed sunk.`], clock: 'Clock slowed to 1×', buttons: '<button type="button">Go to</button>' }))
      return
    }
    const card = alertCard({ weight: 'urgent', kind: 'Action ended', time: '13:35', lines: [`${ACTION.title}, 75 minutes. Claimed: 1 battleship sunk; 1 battleship and 1 destroyer damaged. Lost: Kirishima, Sendai and Shikinami.`], buttons: '<button type="button">Go to</button><button type="button" class="primary np-report-open">Report</button>' })
    stack.append(card)
    const sheet = make(`<section class="sheet np-report-sheet" aria-label="Action report" hidden><header><h3>Action report <span class="sheet-of">· ${ACTION.title}, ${ACTION.span}</span></h3><button type="button" class="panel-close" aria-label="Close">${CROSS}</button></header><div class="sheet-body"><div class="np-report">
      <div><h4>The enemy, as your ships made him out</h4><p>${ACTION.enemy} No ship was identified by name. Lost to sight at 13:35.</p>
        <table><tr><th>Ship attacked</th><th>Hits claimed</th><th>When last seen</th><th>Claim</th></tr>${ACTION.claims.map(([ship, hits, seen, claim]) => `<tr><td>${ship}</td><td>${hits}</td><td>${seen}</td><td class="np-claim">${claim}</td></tr>`).join('')}</table></div>
      <div><h4>Your own ships</h4><ul>${ACTION.lost.map(each => `<li>${each}</li>`).join('')}</ul></div>
      <p class="np-report-foot">A claim is what your ships believe, and a ship claimed sunk was not seen to sink. Intelligence counts her as claimed until she is sighted again. Kept in the War diary.</p>
    </div></div></section>`)
    $('main.main').append(sheet)
    if (!$('.function-panel')) sheet.style.right = '12px'
    const show = open => {
      sheet.hidden = !open
      stack.style.display = open ? 'none' : ''
    }
    $('.np-report-open', card).addEventListener('click', () => show(true))
    $('.panel-close', sheet).addEventListener('click', () => show(false))
    $('[aria-label="Dismiss"]', card)?.addEventListener('click', () => card.remove())
  }

  // ---- Who runs what: the fleet's question, forces with no orders, and a carrier's aircraft ------------------------
  function who(state) {
    if (kind !== 'front' && kind !== 'newwar') awaiting(state)
    fleet(state)
    if (kind === 'tf8' && state.v !== 'now') airLine()
  }
  /**
   * A force with aircraft says on its card whether any fighters are up and who is flying its aircraft, in room it
   * always keeps. As a war opens nobody is: the staff flies a player's carriers only when told to.
   */
  function airLine() {
    const line = make(`<p class="np-air-line"><span class="np-warn">No fighters aloft.</span> <span class="np-air-who"></span> <button type="button" class="link"></button></p>`)
    $$('.function-panel .flag-line').at(-1)?.after(line)
    const note = $$('.function-panel .panel-tile').find(each => $('dt', each)?.textContent === 'Aircraft')?.querySelector('.panel-tile-note')
    if (note) note.textContent = 'ready, none aloft'
    let staff = false
    const show = () => {
      $('.np-air-who', line).innerHTML = staff ? `${staffMark(14)} The staff flies its aircraft.` : 'Nobody is flying its aircraft.'
      $('button', line).textContent = staff ? 'Fly them yourself' : 'Leave them to the staff'
    }
    $('button', line).addEventListener('click', () => {
      staff = !staff
      show()
    })
    show()
  }

  // ---- Which fix is shown ---------------------------------------------------------------------------------------
  const FIXES = { who, dest, clock: clockFix, day, bases, load, land, report, diary, times, bar: () => undefined }
  let current = { fix: '', v: 'now', view: '' }
  function render(state) {
    current = state
    hideTip()
    escape = undefined
    command = undefined
    spaceKey = undefined
    clock.changed = undefined
    fleetChanged = undefined
    root.innerHTML = pristine
    staffHasFleet = fleetSwitch()?.getAttribute('aria-checked') === 'true'
    for (const element of $$('[data-snap-scroll]')) {
      const [left, top] = element.dataset.snapScroll.split(',').map(Number)
      element.scrollLeft = left
      element.scrollTop = top
    }
    html.dataset.npFix = state.fix
    html.dataset.npV = state.v
    const box = canvas()?.getBoundingClientRect()
    if (box) canvasBox = { left: box.left + scrollX, top: box.top + scrollY }
    FIXES[state.fix]?.(state)
  }
  const asked = new URLSearchParams(location.search)
  addEventListener('message', event => {
    if (event.data?.np) render({ fix: '', v: 'now', view: '', ...event.data.np })
    if (event.data?.npCmd) parent?.postMessage({ npDid: event.data.npCmd, on: command?.(event.data.npCmd), frame }, '*')
  })
  render({ fix: asked.get('fix') ?? '', v: asked.get('v') ?? 'now', view: asked.get('view') ?? '' })
  // The page that holds this frame is told it is ready, so it can ask for a fix without waiting on a timer.
  parent?.postMessage({ npReady: frame }, '*')
})()
