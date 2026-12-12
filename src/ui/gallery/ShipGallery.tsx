/**
 * The ship gallery (`doc/interface.md`, "Ship gallery"): every class and kind of small craft in the game, each with
 * her figures, her ships and their fates, her notes and sources, and the plan her overhead was traced from beside
 * the overhead the chart draws of her. Opened from the setup screen, outside any war.
 */
import { useEffect, useMemo, useState } from 'react'
import { Flag, NAVY_FLAGS } from '../symbols/Flag.tsx'
import type { GameData, Navy, ShipType } from '../../sim/data/schema.ts'
import readme from '../../../art/plans/README.md?raw'
import { CRAFT_KIND_LABELS, FATE_LABELS, NAVY_LABELS, SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { departuresOf } from '../chart/ships/departures.ts'
import { Overhead, recordFor, type Underlay } from './Overhead.tsx'
import { type ClassEntry, type CraftEntry, type Entry, type Plan, formatDay, plansOf, registerOf, searchFor, shipsOf, titleOf } from './register.ts'
import { isKey } from '../help/keys.ts'
import { tip } from '../help/tip.ts'

const PLANS = plansOf(readme)
/** The plans' pictures and the tracer's fits of them, each fetched when it is first shown. */
const PLAN_URLS = import.meta.glob<string>(['/art/plans/*.jpg', '/art/plans/*.png', '/art/plans/sheets/*-plan.png', '!/art/plans/*-profile.jpg'], { query: '?url', import: 'default' })
const FITS = import.meta.glob<string>('/art/plans/traced/*.js', { query: '?raw', import: 'default' })

/** Armour bars run to the thickest plate in the data, so one ship's can be read against another's. */
function thickest(data: GameData): number {
  return Math.max(...Object.values(data.classes).flatMap(each => Object.values(each.armour)))
}

const key = (entry: Entry) => `${entry.kind}:${entry.id}`
const sentenceOf = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const number = (value: number) => value.toLocaleString('en-GB')
type TypeChoice = ShipType | 'craft'

interface ShipGalleryProps {
  onClose: () => void
}


/** Whose she is. */
const navyOf = (entry: Entry): Navy => (entry.kind === 'class' ? entry.shipClass.navy : entry.craft.navy)
export function ShipGallery({ onClose }: ShipGalleryProps) {
  const [data, setData] = useState<GameData>()
  const [navy, setNavy] = useState<Navy>()
  const [type, setType] = useState<TypeChoice>()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string>()

  // The data comes as its own piece of the app, only when the gallery opens.
  useEffect(() => {
    let live = true
    void import('../../data/bundle.ts').then(module => live && setData(module.bundledData()))
    return () => {
      live = false
    }
  }, [])
  // Escape closes it, as it does a dialog.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (isKey('close', event)) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const register = useMemo(() => (data ? registerOf(data, PLANS) : []), [data])
  const navies = useMemo(() => [...new Set(register.map(entry => (entry.kind === 'class' ? entry.shipClass.navy : entry.craft.navy)))].sort(), [register])

  const shown = register.flatMap(entry => {
    const entryNavy = entry.kind === 'class' ? entry.shipClass.navy : entry.craft.navy
    const entryType: TypeChoice = entry.kind === 'class' ? entry.shipClass.type : 'craft'
    if ((navy && entryNavy !== navy) || (type && entryType !== type)) return []
    const found = searchFor(entry, query)
    return found ? [{ entry, ship: found.ship, group: entryType }] : []
  })
  const groups = [...SHIP_TYPE_ORDER, 'craft' as const].filter(group => shown.some(each => each.group === group))
  const current = register.find(entry => key(entry) === selected) ?? shown[0]?.entry
  const classCount = shown.filter(each => each.entry.kind === 'class').length
  const craftCount = shown.length - classCount
  const ships = shown.reduce((sum, { entry }) => sum + (entry.kind === 'class' ? entry.ships.length : 0), 0)

  return (
    <div className="gallery">
      <header className="gallery-bar">
        <h1>Ship gallery</h1>
        <div className="gallery-segments" role="group" aria-label="Navy">
          <button type="button" aria-pressed={!navy} onClick={() => setNavy(undefined)}>All navies</button>
          {navies.map(each => (
            <button key={each} type="button" aria-pressed={navy === each} onClick={() => setNavy(each)}><Flag name={NAVY_FLAGS[each]} height={12} decorative />{NAVY_LABELS[each]}</button>
          ))}
        </div>
        <select className="gallery-select" aria-label="Type" value={type ?? ''} onChange={event => setType((event.target.value || undefined) as TypeChoice | undefined)}>
          <option value="">Every type</option>
          {SHIP_TYPE_ORDER.filter(each => register.some(entry => entry.kind === 'class' && entry.shipClass.type === each)).map(each => (
            <option key={each} value={each}>{SHIP_TYPE_LABELS[each].many}</option>
          ))}
          <option value="craft">Small craft</option>
        </select>
        <span className="gallery-count" aria-live="polite">
          {data && (
            <>
              {classCount > 0 || craftCount === 0 ? (
                <>
                  <b>{number(classCount)}</b> {classCount === 1 ? 'class' : 'classes'} · <b>{number(ships)}</b> {ships === 1 ? 'ship' : 'ships'}
                </>
              ) : (
                <>
                  <b>{number(craftCount)}</b> {craftCount === 1 ? 'kind' : 'kinds'} of small craft
                </>
              )}
            </>
          )}
        </span>
        <button type="button" onClick={onClose}>Close</button>
      </header>
      <div className="gallery-body">
        <nav className="gallery-index" aria-label="Classes">
          <input type="search" placeholder="Search classes and ships" aria-label="Search classes and ships" value={query} onChange={event => setQuery(event.target.value)} />
          {!data && <p className="gallery-empty">Loading the register…</p>}
          {data && shown.length === 0 && <p className="gallery-empty">No class or ship by that name.</p>}
          {data && groups.map(group => (
            <section key={group}>
              <h2>
                {group !== 'craft' && <ShipTypeSymbol type={group} scale={0.55} />}
                {group === 'craft' ? 'Small craft' : SHIP_TYPE_LABELS[group].many}
              </h2>
              {shown.filter(each => each.group === group).map(({ entry, ship }) => (
                <button key={key(entry)} type="button" className="gallery-row" aria-current={entry === current} onClick={() => setSelected(key(entry))}>
                  {entry.kind === 'class' ? <Overhead data={data} classId={entry.id} lazy label="" /> : <span className="overhead" />}
                  <Flag name={NAVY_FLAGS[navyOf(entry)]} height={12} decorative />
                  <b {...tip(titleOf(entry))}>{titleOf(entry)}</b>
                  {entry.kind === 'class' && entry.ships.length > 1 && <span className="gallery-ships" aria-label={shipsOf(entry)}>×{entry.ships.length}</span>}
                  {ship && <small className="gallery-hit">includes {ship}</small>}
                </button>
              ))}
            </section>
          ))}
        </nav>
        <main className="gallery-entry">
          {data && current?.kind === 'class' && <ClassView key={current.id} data={data} entry={current} />}
          {data && current?.kind === 'craft' && <CraftView key={current.id} data={data} entry={current} />}
        </main>
      </div>
    </div>
  )
}

/** A plan's picture and, where the tracer fitted it, its fit, fetched when first shown. */
function usePlan(plan: Plan | undefined): { url?: string; fit?: Omit<Underlay, 'wipe' | 'image'> & { image: HTMLImageElement }; fitted: boolean } {
  const [url, setUrl] = useState<string>()
  const [fit, setFit] = useState<Omit<Underlay, 'wipe'>>()
  const load = plan && PLAN_URLS[`/art/plans/${plan.file}`]
  const fitted = Boolean(plan && FITS[`/art/plans/traced/${plan.name}.js`])
  useEffect(() => {
    let live = true
    void load?.().then(found => live && setUrl(found))
    return () => {
      live = false
    }
  }, [load])
  useEffect(() => {
    if (!url || !plan || !fitted) return
    let live = true
    const image = new Image()
    image.src = url
    void Promise.all([image.decode(), FITS[`/art/plans/traced/${plan.name}.js`]!()]).then(([, text]) => {
      // A tracing is a script that keeps its fit in a global: its object is everything after the "=".
      const traced = JSON.parse(text.slice(text.indexOf('] = ') + 4).trim()) as { toShip: Underlay['toShip']; flip: boolean; width: number }
      if (live) setFit({ image, toShip: traced.toShip, flip: traced.flip, width: traced.width })
    })
    return () => {
      live = false
    }
  }, [url, plan, fitted])
  return { ...(url && { url }), ...(fit && { fit }), fitted }
}

function ClassView({ data, entry }: { data: GameData; entry: ClassEntry }) {
  const { shipClass: c } = entry
  // One of her fits at other dates, by name, or her own record.
  const [chosen, setChosen] = useState<string>()
  const dated = entry.fits.find(each => each.name === chosen)
  const plan = dated ? dated.plan : entry.plan
  const [mode, setMode] = useState<'both' | 'wipe'>('both')
  const [wipe, setWipe] = useState(0.5)
  const [marked, setMarked] = useState(false)
  const departures = useMemo(() => {
    const record = recordFor(data, entry.id, chosen)
    return record ? departuresOf(record) : []
  }, [data, entry.id, chosen])
  const { url, fit, fitted } = usePlan(plan)
  const underlay = useMemo(() => (mode === 'wipe' && fit ? { ...fit, wipe } : undefined), [mode, fit, wipe])
  const title = titleOf(entry)
  const lost = entry.ships.filter(each => ['sunk', 'scuttled', 'constructiveLoss'].includes(each.ship.fate.kind)).length
  const picture = entry.picture === 'plan' ? 'Traced from the plan' : entry.picture === 'record' ? 'Drawn from the written record' : 'Generated likeness'

  return (
    <article aria-label={title}>
      <h2 className="gallery-title">
        <ShipTypeSymbol type={c.type} scale={1.4} />
        <span>{title}</span>
      </h2>
      <p className="gallery-facts">
        <b>{NAVY_LABELS[c.navy]}</b>
        <b>{SHIP_TYPE_LABELS[c.type].one}</b>
        <span>As of <b>{formatDay(c.asOf)}</b></span>
        <span>{sentenceOf(shipsOf(entry))}</span>
        <span><b>{c.dimensions.lengthM} m</b>, <b>{c.machinery.maxSpeedKnots} kn</b></span>
      </p>
      <div className="gallery-views">
        <div role="group" aria-label="View">
          <button type="button" aria-pressed="true">Overhead</button>
          <button type="button" disabled {...tip("Not yet")}>Profile</button>
        </div>
        {entry.fits.length > 0 && (
          <div role="group" aria-label="Fit">
            <button type="button" aria-pressed={dated === undefined} onClick={() => setChosen(undefined)}>As of {formatDay(c.asOf)}</button>
            {entry.fits.map(each => (
              <button key={each.name} type="button" aria-pressed={dated === each} {...tip(each.asOf)} onClick={() => setChosen(each.name)}>
                {sentenceOf(each.asOf.split(',')[0]!)}
              </button>
            ))}
          </div>
        )}
        <div role="group" aria-label="Pictures">
          <button type="button" aria-pressed={mode === 'both'} onClick={() => setMode('both')}>Plan and render</button>
          <button type="button" aria-pressed={mode === 'wipe'} disabled={!fitted} {...tip('Wipe', { why: fitted ? undefined : 'No tracing of a plan to lay her on' })} onClick={() => setMode('wipe')}>Wipe</button>
        </div>
        <div role="group" aria-label="Sources">
          <button type="button" aria-pressed={marked} disabled={departures.length === 0} {...tip('Departures', { why: departures.length ? undefined : 'Drawn as her plan draws her throughout' })} onClick={() => setMarked(!marked)}>
            Departures from the plan{departures.length > 0 && ` (${departures.length})`}
          </button>
        </div>
      </div>
      {mode === 'wipe' && fitted ? (
        <figure className="gallery-picture">
          <div className="gallery-wipe">
            <Overhead data={data} classId={entry.id} fit={dated?.name} underlay={underlay} marked={marked} label={`${title} from overhead, laid on the plan`} />
            <input type="range" min={0} max={100} value={Math.round(wipe * 100)} aria-label="Wipe between the plan and the render" onChange={event => setWipe(Number(event.target.value) / 100)} />
          </div>
          <figcaption>Drag across to wipe between the plan and the game's drawing of her. The plan lies where the tracer fitted it, so her turrets and funnels lie on the plan's.</figcaption>
        </figure>
      ) : (
        <div className="gallery-pictures">
          <figure className="gallery-picture plan">
            {plan ? (url ? <img src={url} alt={plan.manual === 'Photograph' ? `${title} from overhead, from a corrected photograph` : `${title} from overhead, as ${plan.manual === 'Wikimedia Commons' ? 'drawn in' : plan.manual === 'Internet Archive' ? 'scanned in the' : plan.manual === 'NavTechJap' ? 'surveyed by' : plan.manual === 'National Diet Library' || plan.manual === 'National Archives' || plan.manual === 'National Archives of Australia' || plan.manual === 'Nationaal Archief' ? 'held by the' : 'printed in'} ${plan.manual}`} /> : <div className="gallery-none">Loading the plan…</div>) : (
              <div className="gallery-none">
                <b>No reference plan.</b>{' '}
                {entry.picture === 'record' ? 'No plan of her good enough to trace was found, so she is drawn from her written record.' : 'None of the manuals in the game has a plan of her yet, so the chart draws her as a likeness of her type from her layout.'}
              </div>
            )}
            <figcaption><b>Reference plan</b> <span className="badge">{plan ? plan.manual : 'None'}</span> {plan && <span>{plan.source.split(':')[0]}</span>}</figcaption>
          </figure>
          <figure className="gallery-picture render">
            <Overhead data={data} classId={entry.id} fit={dated?.name} marked={marked} label={`${title} from overhead, as the game draws her`} />
            <figcaption><b>In the game, overhead</b> <span className="badge">{picture}</span> <span>{dated ? sentenceOf(dated.asOf) : `In her paint of ${formatDay(c.asOf)}`}</span></figcaption>
          </figure>
        </div>
      )}
      {marked && departures.length > 0 && (
        <section aria-label="Departures from the plan">
          <h3>Where she departs from her plan</h3>
          <p className="gallery-note">Each is marked on her picture by its number. A plan is one source among others, and a recognition manual's is not always right.</p>
          <ol className="gallery-departures">
            {departures.map((departure, i) => (
              <li key={i}>
                <b>{departure.what}{departure.boxes.length > 1 ? ` (${departure.boxes.length})` : ''}</b>{' '}
                <span className="badge">{departure.plan === 'added' ? 'Not in the plan' : departure.plan === 'differs' ? 'Differs from the plan' : 'Left out'}</span>{' '}
                {departure.plan === 'differs' && <span>The plan draws {departure.drawn}. </span>}
                <span>{departure.plan === 'leftOut' ? 'The plan draws it; left out on ' : 'From '}{departure.source}.</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      <Figures data={data} entry={entry} />
      <Armament data={data} entry={entry} />
      {entry.ships.length > 0 && (
        <section>
          <h3>Ships of the class</h3>
          <p className="gallery-note">{entry.ships.length} in the game · {lost} lost · {entry.ships.length - lost} came through</p>
          <div className="gallery-table tall">
            <table>
              <thead><tr><th>Ship</th><th className="number">Commissioned</th><th>Fate</th><th className="number">Date</th></tr></thead>
              <tbody>
                {entry.ships.map(({ id, ship }) => (
                  <tr key={id}>
                    <td><b>{ship.name}</b></td>
                    <td className="number">{formatDay(ship.commissioned)}</td>
                    <td><span className={`fate-${ship.fate.kind}`}>{FATE_LABELS[ship.fate.kind]}</span>{ship.fate.how && ` · ${ship.fate.how}`}</td>
                    <td className="number">{ship.fate.date ? formatDay(ship.fate.date) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {entry.rebuiltFrom.length > 0 && (
        <section>
          <h3>{entry.rebuiltFrom.every(each => each.refit) ? 'Refitted as this class' : 'Rebuilt as this class'}</h3>
          <div className="gallery-table">
            <table>
              <thead><tr><th>Ship</th><th>As</th><th className="number">Open from</th><th className="number">Days</th></tr></thead>
              <tbody>
                {entry.rebuiltFrom.map(each => (
                  <tr key={`${each.id}-${each.from}`}><td><b>{each.ship.name}</b></td><td>{each.name ?? each.ship.name}</td><td className="number">{formatDay(each.from)}</td><td className="number">{each.days}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {entry.merchant && entry.ships.length === 0 && <p className="gallery-note">Ships of this class sail as merchant shipping, counted in groups and not by name.</p>}
      <section className="gallery-history">
        <h3>History and notes</h3>
        {c.notes ? <p>{c.notes}</p> : <p className="gallery-note">No notes on this class yet.</p>}
        {plan && <p><b>The plan.</b> {plan.source}</p>}
      </section>
      <Sources sources={c.sources} />
    </article>
  )
}

function Figures({ data, entry }: { data: GameData; entry: ClassEntry }) {
  const { displacement: d, dimensions: size, machinery: m, fuel: f, armour: a, aircraft: air, layout: l, submerged, carries } = entry.shipClass
  const most = thickest(data)
  const plates = ([['Belt', a.belt], ['Deck', a.deck], ['Flight deck', a.flightDeck ?? 0], ['Turret face', a.turretFace], ['Barbette', a.barbette], ['Conning tower', a.conningTower]] as const).filter(([, mm]) => mm > 0)
  return (
    <section>
      <h3>Figures</h3>
      <div className="gallery-cards">
        <Card title="Size" rows={[['Standard', `${number(d.standardTons)} t`], ['Full load', `${number(d.fullLoadTons)} t`], ['Length', `${size.lengthM} m (${number(Math.round(size.lengthM * 3.2808))} ft)`], ['Beam', `${size.beamM} m`], ['Draught', `${size.draughtM} m`], ['Crew', number(entry.shipClass.crew)]]} />
        <Card title="Speed and endurance" rows={[['Top speed', `${m.maxSpeedKnots} kn`], ['Power', `${number(m.shaftHorsepower)} ${m.diesel ? 'bhp' : 'shp'}`], ['Shafts', m.shafts], [m.diesel ? 'Main engines' : 'Boilers', m.boilers], ['Fuel', `${number(f.tons)} t`], ['Range', `${number(f.enduranceNmi)} nmi at ${f.atKnots} kn`]]} />
        <Card title="Below decks" rows={[[m.diesel ? 'Engine rooms, main' : 'Boiler rooms', l.boilerRooms], ['Engine rooms', l.engineRooms], ['Unit machinery', l.unitMachinery ? 'Yes' : 'No'], ['Torpedo defence', l.torpedoDefenceDepthM ? `${l.torpedoDefenceDepthM} m deep` : 'None'], ['Centreline bulkhead', l.centrelineBulkhead ? 'Yes' : 'No']]} />
        {(air.carried > 0 || air.catapults > 0) && (
          <Card title="Aircraft" rows={[['Carried', air.carried], ['Catapults', air.catapults], ...(air.floatplane ? [['Floatplane', data.aircraft[air.floatplane]?.name ?? air.floatplane] as const] : []), ...(air.flightDeck ? [['Flight deck', `${air.flightDeck.lengthM} × ${air.flightDeck.widthM} m`], ['Lifts', air.flightDeck.lifts], ['Hangar decks', air.flightDeck.hangarDecks]] as const : [])]} />
        )}
        {submerged && <Card title="Submerged" rows={[['Top speed', `${submerged.maxSpeedKnots} kn`], ['Range', `${number(submerged.enduranceNmi)} nmi at ${submerged.atKnots} kn`], ['Test depth', `${submerged.testDepthM} m`]]} />}
        {carries && <Card title="Carries" rows={[...(carries.cargoTons ? [['Cargo', `${number(carries.cargoTons)} t`] as const] : []), ...(carries.oilTons ? [['Oil for other ships', `${number(carries.oilTons)} t`] as const] : []), ...(carries.troops ? [['Troops', number(carries.troops)] as const] : []), ...(carries.aircraft ? [['Aircraft as cargo', carries.aircraft] as const] : [])]} />}
      </div>
      <div className="gallery-card gallery-armour">
        <h4>Armour</h4>
        {plates.length ? plates.map(([name, mm]) => (
          <div key={name} className="gallery-plate"><span>{name}</span><i><u style={{ width: `${(mm / most) * 100}%` }} /></i><span>{mm} mm</span></div>
        )) : <p className="gallery-note">None.</p>}
        {plates.length > 0 && <p className="gallery-note">Each bar runs to the thickest plate in the game, {most} mm.</p>}
      </div>
    </section>
  )
}

function Card({ title, rows }: { title: string; rows: readonly (readonly [string, string | number])[] }) {
  return (
    <div className="gallery-card">
      <h4>{title}</h4>
      <dl>
        {rows.map(([name, value]) => [<dt key={`${name}-t`}>{name}</dt>, <dd key={`${name}-d`}>{value}</dd>])}
      </dl>
    </div>
  )
}

function Armament({ data, entry }: { data: GameData; entry: ClassEntry }) {
  const { main, batteries, torpedoes } = entry.shipClass
  const gun = (id: string) => data.guns[id]?.name ?? id
  const rows: [string, string, number, string][] = []
  // The main battery by gun, each with its turrets.
  for (const id of [...new Set(main.map(turret => turret.gun))]) {
    const turrets = main.filter(turret => turret.gun === id)
    const rounds = turrets[0]?.roundsPerGun
    const details = [turrets.map(turret => `${turret.name}${turret.superfiring ? ' (superfiring)' : ''}${turret.side === 'centre' ? '' : `, ${turret.side}`}`).join(', '), `${turrets[0]!.maxElevationDegrees}°`, ...(rounds ? [`${rounds} rounds a gun`] : [])]
    rows.push(['Main', `${turrets.length} × ${[...new Set(turrets.map(turret => turret.barrels))].join(' or ')} ${gun(id)}`, turrets.reduce((sum, turret) => sum + turret.barrels, 0), details.join(' · ')])
  }
  for (const battery of batteries) rows.push([battery.antiAircraft ? 'Anti-aircraft' : 'Secondary', `${battery.mounts} × ${battery.barrels} ${gun(battery.gun)}`, battery.mounts * battery.barrels, battery.placing === 'sides' ? 'On the sides' : 'On the centreline'])
  for (const tubes of torpedoes) rows.push(['Torpedoes', `${tubes.mounts} × ${tubes.tubes} ${data.torpedoes[tubes.torpedo]?.name ?? tubes.torpedo}`, tubes.mounts * tubes.tubes, `${tubes.placing === 'sides' ? 'On the sides' : tubes.placing === 'submerged' ? 'Submerged' : 'On the centreline'} · ${tubes.reloads ? `${tubes.reloads} reloads` : 'no reloads'}`])
  if (!rows.length) return null
  return (
    <section>
      <h3>Armament</h3>
      <div className="gallery-table">
        <table>
          <thead><tr><th>Battery</th><th>Mounts and gun</th><th className="number">Barrels</th><th>Details</th></tr></thead>
          <tbody>{rows.map((row, index) => <tr key={index}><td>{row[0]}</td><td>{row[1]}</td><td className="number">{row[2]}</td><td>{row[3]}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  )
}

function CraftView({ data, entry }: { data: GameData; entry: CraftEntry }) {
  const c = entry.craft
  const gun = (id: string) => data.guns[id]?.name ?? id
  return (
    <article aria-label={c.name}>
      <h2 className="gallery-title">{c.name}</h2>
      <p className="gallery-facts"><b>{NAVY_LABELS[c.navy]}</b><b>{CRAFT_KIND_LABELS[c.kind].one}</b><span><b>{number(c.tons)} t</b>, <b>{c.speedKnots} kn</b></span></p>
      <p className="gallery-note">Small craft are drawn on the chart as a flotilla, not one by one, so there is no overhead of them.</p>
      <section>
        <h3>Figures</h3>
        <div className="gallery-cards">
          <Card title="Size and speed" rows={[['Displacement', `${number(c.tons)} t`], ['Top speed', `${c.speedKnots} kn`], ['Range', `${number(c.enduranceNmi)} nmi`], ['Crew', number(c.crew)]]} />
          <Card title="Armament" rows={[...c.guns.map(each => [gun(each.gun), `${each.barrels} ${each.barrels === 1 ? 'barrel' : 'barrels'}`] as const), ...(c.torpedoes ? [[data.torpedoes[c.torpedoes.torpedo]?.name ?? c.torpedoes.torpedo, `${c.torpedoes.tubes} tubes`] as const] : []), ...(c.depthCharges ? [['Depth charges', c.depthCharges] as const] : []), ['Sonar', c.sonar ? 'Yes' : 'No']]} />
          {c.carries && <Card title="Carries" rows={[...(c.carries.troops ? [['Troops', number(c.carries.troops)] as const] : []), ...(c.carries.cargoTons ? [['Cargo', `${number(c.carries.cargoTons)} t`] as const] : [])]} />}
        </div>
      </section>
      <section className="gallery-history">
        <h3>History and notes</h3>
        {c.notes ? <p>{c.notes}</p> : <p className="gallery-note">No notes on this craft yet.</p>}
      </section>
      <Sources sources={c.sources} />
    </article>
  )
}

function Sources({ sources }: { sources: readonly string[] }) {
  return (
    <section>
      <h3>Sources</h3>
      <ol className="gallery-sources">{sources.map(source => <li key={source}>{source}</li>)}</ol>
    </section>
  )
}
