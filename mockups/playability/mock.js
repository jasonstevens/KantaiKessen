/*
 * mockups/playability: the proposed parts of the four fixes, added to a frozen screen of the game.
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
  /** The screen this is: front, newwar, open, tf1 (a task force's card), lone (a lone ship's card) or alert. */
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
    fleetStaffLine: 'Sends the fleet out',
    fleetAsked: 'Who runs the fleet',
    fleetKeyYou: 'You',
    fleetKeyStaff: 'The staff',
    fleetMeansYou: 'Warships in port wait for your orders.',
    fleetMeansStaff: 'The staff sends the fleet out. You can take command of any force.',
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
  function showFleet() {
    for (const input of $$('.np-fleet input, .np-fleet-rail input')) input.checked = (input.value === 'staff') === staffHasFleet
    const line = $('.np-fleet-line')
    if (line) line.textContent = staffHasFleet ? WORDS.fleetMeansStaff : WORDS.fleetMeansYou
    $('.staff-toggle[aria-label="Fleet operations"]')?.setAttribute('aria-checked', String(staffHasFleet))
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
    if (kind === 'open' || kind === 'alert') {
      const list = $('nav.forces:not(.rail)')
      if (proposed) list?.append(fleetPinned())
      if (state.view === 'foot' && list) list.scrollTop = list.scrollHeight
    }
    if (kind === 'tf1' && proposed) $('nav.forces.rail')?.append(fleetRail())
    if (proposed) wireFleet()
  }

  // ---- 2. "Set destination" ------------------------------------------------------------------------------------
  /** The card that is open in this frame: a task force's, or a ship's that is a task force by herself. */
  const CARD = kind === 'tf1' ? { name: 'Task Force 1', mark: 'tf1', it: 'it' } : kind === 'lone' ? { name: 'USS Indianapolis', mark: 'indy', it: 'she', lone: true } : undefined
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
        slot.innerHTML = `<dl><dt>Destination</dt><dd>${formatPosition(bound.to)}</dd><dt>Distance to run</dt><dd>${nmi(bound.nmi)}</dd><dt>Arrives</dt><dd>${arrives(bound)} GMT, in ${formatDuration((bound.nmi / data.speed) * 3600)}</dd></dl><button type="button">Clear route</button>`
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
    if (!button || !chart || !line) return
    // The tile that changes as she gets under way: a task force's speed, a lone ship's course.
    const tile = $$('.function-panel .panel-tile').find(each => each.querySelector('dt')?.textContent === (CARD.lone ? 'Course' : 'Speed'))
    const tileBefore = tile?.innerHTML
    const bearing = () => `${String(Math.round(bound.bearing) % 360).padStart(3, '0')}°`
    let choosing = false
    let bound

    function show() {
      button.setAttribute('aria-pressed', String(choosing))
      chart.classList.toggle('np-aiming', choosing)
      line.set('', undefined)
      if (choosing) line.words.textContent = WORDS.choosing(CARD.it)
      else if (bound && CARD.lone) line.set('', bound, () => { bound = undefined; show() })
      else if (bound) line.set(`To ${formatPosition(bound.to)}, ${nmi(bound.nmi)}, arrives ${arrives(bound)} GMT`)
      else card.idle(line.words)
      if (tile) tile.innerHTML = !bound ? tileBefore : CARD.lone ? `<dt>Course</dt><dd>${bearing()}</dd>` : `<dt>Speed</dt><dd>${data.speed} knots</dd><dd class="panel-tile-note">on ${bearing()}</dd>`
      drawRoute()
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
    function setAt(event) {
      const box = chart.getBoundingClientRect()
      let at = { x: event.clientX - box.left, y: event.clientY - box.top }
      // On a base's marker the destination is the base itself.
      const base = ['pearl', 'hilo'].map(name => data.marks[name]).find(mark => mark && Math.hypot(mark.x - at.x, mark.y - at.y) <= 14)
      if (base) at = base
      const to = positionAt(at.x, at.y)
      if (!to) return
      bound = { at, to, ...passage(data.from, to) }
      choosing = false
      show()
    }
    button.addEventListener('click', () => {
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
    if (!CARD || state.v === 'now') return
    ordersRow(false)
    destination({ idle: line => { line.textContent = WORDS.noDestination } })
  }

  // ---- 3. The clock -------------------------------------------------------------------------------------------
  function clockFix(state) {
    if (state.v === 'now') return
    clock.wire()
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
    if (kind === 'alert') {
      for (const alert of $$('.alert')) {
        const buttons = $$('.alert-buttons', alert).find(row => row.querySelector('.alert-clock')?.textContent === 'Clock paused')
        if (buttons && !buttons.querySelector('[aria-label="Dismiss and resume"]')) {
          const resume = make(`<button type="button" class="primary np-resume" aria-label="Dismiss and resume">${WORDS.resume}</button>`)
          buttons.append(resume)
          resume.addEventListener('click', () => {
            alert.remove()
            clock.go()
          })
        }
        $('[aria-label="Dismiss"]', alert)?.addEventListener('click', () => alert.remove())
      }
    }
  }
  addEventListener('keydown', event => {
    if (event.key === 'Escape') escape?.()
    if (event.key === ' ' && current.fix === 'clock' && current.v !== 'now' && !event.target.closest?.('input, button')) {
      event.preventDefault()
      if (clock.stopped()) clock.go()
      else clock.halt()
    }
  })

  // ---- 4. Awaiting orders --------------------------------------------------------------------------------------
  /** The forces of the player's that open this war at sea with no orders: found in the real war, 24 December 2026. */
  const IDLE = [
    { name: 'Task Force 1', mark: 'tf1' },
    { name: 'USS Indianapolis', mark: 'indy' },
  ]
  function awaiting(state) {
    if (state.v === 'now') return
    const withStay = state.v === 'b'
    /** Those told to stay where they are, in option B. */
    const staying = new Set()
    let destinationSet = false
    const idle = () => IDLE.filter(force => !staying.has(force.name) && !(force.name === CARD?.name && destinationSet))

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
    show()
  }

  // ---- Which fix is shown ---------------------------------------------------------------------------------------
  const FIXES = { fleet, dest, clock: clockFix, await: awaiting }
  let current = { fix: '', v: 'now', view: '' }
  function render(state) {
    current = state
    hideTip()
    escape = undefined
    clock.changed = undefined
    staffHasFleet = false
    root.innerHTML = pristine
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
  })
  render({ fix: asked.get('fix') ?? '', v: asked.get('v') ?? 'now', view: asked.get('view') ?? '' })
  // The page that holds this frame is told it is ready, so it can ask for a fix without waiting on a timer.
  parent?.postMessage({ npReady: frame }, '*')
})()
