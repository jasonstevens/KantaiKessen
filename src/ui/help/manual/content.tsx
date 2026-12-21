import type { ReactNode } from 'react'
import { STRIKE_ORDER_REPORT_SECONDS } from '../../../sim/air/aim.ts'
import { CAP_COVER_NMI, SURPRISED_SHARE } from '../../../sim/air/attack.ts'
import { FORM_UP_SECONDS, HUNT_LEG_NMI, SERVICE_SECONDS, SHADOW_SECONDS, WARM_UP_SECONDS } from '../../../sim/air/flights.ts'
import { DECK_WIND_KNOTS, DECK_WIND_SLOW_SHARE } from '../../../sim/air/wind.ts'
import { DETECT_EVERY_SECONDS, FORGOTTEN_AFTER_SECONDS, FURTHEST_DEGREES, LOST_AFTER_SECONDS } from '../../../sim/detect/contacts.ts'
import { MOONLIGHT_GAIN, NIGHT_CLASSIFIED, NIGHT_CRUISER_NMI, NIGHT_IDENTIFIED, NIGHT_LOOKOUT } from '../../../sim/detect/sighting.ts'
import { RELIEVED_SECONDS, REST_SECONDS } from '../../../sim/unit/admiral.ts'
import { formatDuration, formatNmi } from '../../format.ts'
import { Term } from '../Term.tsx'
import { ContactLife, SearchFan, SightingRings, StrikeHunt } from './diagrams.tsx'
import type { ManualPageId } from './pages.ts'

/** One of a page's key figures. */
export interface ManualNumber {
  label: string
  value: string
  note?: string
}

/** A control the page can point to on screen, by its `data-guide` name, and where to find it when it isn't there. */
export interface ManualShowMe {
  label: string
  guide: string
  where: string
}

/**
 * A written page. Every page has the same shape, so the manual reads the same throughout (`doc/help.md`): what it
 * is in short points, a picture where one says it better, the figures that matter, the controls it is about, and the
 * pages that go with it. Figures are read from the simulation's own constants, so they can't drift from the game.
 */
export interface ManualContent {
  points: () => ReactNode
  diagrams?: () => ReactNode
  numbers?: () => readonly ManualNumber[]
  showMe?: readonly ManualShowMe[]
  related?: readonly ManualPageId[]
}

const percent = (share: number) => `${Math.round(share * 100)}%`

export const MANUAL_CONTENT: Partial<Record<ManualPageId, ManualContent>> = {
  admirals: {
    points: () => (
      <>
        <p>You are Nimitz. Your task forces are commanded by the admirals who commanded them, and you choose who commands what. Open <b>Admirals</b> on the top bar.</p>
        <ul>
          <li><b>Command:</b> an admiral commands the task force his flag flies in. Where two fly in one force the senior commands and the other is second. Give him a force and its commander comes ashore, while he goes out to it by boat or by air: the force has no flag officer until he arrives. He can also fly his flag ashore at one of your harbours, where the staff leaves him until you give him a flagship.</li>
          <li><b>Directive:</b> how he goes about his task (seek battle, hold, or avoid it), how much fuel and aircraft he keeps in hand, and what his ships go for first.</li>
          <li><b>Standing orders:</b> whether he fights at night, when he breaks off, and how much of his force he will see damaged before he takes it home.</li>
          <li><b>Character:</b> his aggression, prudence and nerve bend the directive his way. A bold man fights at longer odds; a prudent one turns for home sooner. An aviator commanding carriers launches sooner and keeps fewer aircraft back. One who seeks night action has the staff time his runs to a base to arrive by night; one who avoids it, by day.</li>
          <li><b>Strain:</b> it grows at sea, in action and with every ship lost, and a strained admiral is more cautious. Rest him and it eases. Lose his flagship and he may go down with her.</li>
        </ul>
        <p>To command a force yourself, select it and give it orders: in action it is yours unless you tick <b>Fight on its own</b>, when its admiral fights it. Left to the <Term id="staff" />, he carries out its mission his way, and the staff gives a force it sends out an admiral of its own choosing.</p>
      </>
    ),
    numbers: () => [
      { label: 'Rest', value: formatDuration(REST_SECONDS) },
      { label: 'No new command after relief for', value: formatDuration(RELIEVED_SECONDS) },
    ],
    showMe: [{ label: 'Admirals', guide: 'admirals', where: 'On the top bar.' }],
    related: ['staff', 'taskForces', 'battle'],
  },
  air: {
    points: () => (
      <>
        <p>Aircraft live at a home, a carrier or an airfield. Select a carrier's task force or a base, then open <b>Air operations</b>.</p>
        <ul>
          <li><b>Search:</b> each aircraft flies its own leg, out, across and back, clockwise from the first bearing to the second. A gap between legs is a real gap. Scouts misreport types and positions, as they did, and shadow what they find for up to {formatDuration(SHADOW_SECONDS)}.</li>
          <li><b>Strike:</b> flies to where the contact should be when it arrives, not where it was. If the sea is empty there it will <Term id="hunt" />, then bring its bombs home. Fighters sent with it go as escort.</li>
          <li><b>Choosing the target:</b> "Choose target" opens a plot round the force with the strike's reach ringed. What it reaches, judged where a contact will be when the strike arrives, can be chosen; what it doesn't is dimmed with the reason. A report more than {formatDuration(STRIKE_ORDER_REPORT_SECONDS)} old can't be struck. Squadrons that fall short of the target can't be sent, so bombers whose fighters can't reach go without them.</li>
          <li><b>Fighter patrol:</b> kept up over its home. A raid seen in time meets all of it; a raid that arrives unseen meets {percent(SURPRISED_SHARE)}. Radar is what gives warning.</li>
        </ul>
        <p>Everything on a flight deck takes time: arming (longest for torpedo and level bombers), warming up, launching one aircraft at a time, forming up. A strike ordered now leaves the deck well over half an hour later. Nothing launches from a deck at night.</p>
        <p>A carrier launches and lands into the wind: her speed and the wind's together make the wind over her deck. Left on <b>Turn into the wind</b>, a task force turns into it while its carriers work, as fast as it needs and its slowest ship can, then takes up its route again. Holding its course, or in action, or fuelling, its carriers work on the wind they have: short of what they want, each aircraft takes twice as long, and well short, none goes or comes down at all.</p>
        <p>Your <Term id="staff" /> flies your bases' searches, patrols and strikes unless you take them back, and your carriers' only when you leave them to it.</p>
      </>
    ),
    diagrams: () => (
      <>
        <SearchFan />
        <StrikeHunt />
      </>
    ),
    numbers: () => [
      { label: 'Engines warmed', value: formatDuration(WARM_UP_SECONDS), note: 'before a launch; less for a patrol' },
      { label: 'Forming up', value: formatDuration(FORM_UP_SECONDS), note: 'once the last aircraft is off' },
      { label: 'Serviced after landing', value: formatDuration(SERVICE_SECONDS) },
      { label: 'Fighter patrol covers', value: formatNmi(CAP_COVER_NMI), note: 'round its home' },
      { label: 'Patrol meeting a raid unseen', value: percent(SURPRISED_SHARE), note: 'all of it with warning' },
      { label: 'Strike hunt legs', value: formatNmi(HUNT_LEG_NMI) },
      { label: 'Scout shadows', value: `up to ${formatDuration(SHADOW_SECONDS)}` },
      { label: 'Wind over the deck to launch', value: `${DECK_WIND_KNOTS.launch} knots`, note: `${DECK_WIND_KNOTS.recover} to land` },
      { label: 'Deck works at half pace', value: `from ${percent(DECK_WIND_SLOW_SHARE)}`, note: 'of the wind it wants; none below' },
    ],
    showMe: [
      { label: 'Air operations', guide: 'function-airOperations', where: 'On the card of a task force with a carrier: select one on the chart or in the forces list.' },
      { label: 'Staff runs air operations', guide: 'air-staff', where: 'At the head of Air operations, for each carrier or base.' },
      { label: 'Turn into the wind', guide: 'air-into-wind', where: 'In Air operations, under "Fighters aloft", for a task force with a carrier.' },
    ],
    related: ['detection', 'staff'],
  },
  detection: {
    points: () => (
      <>
        <p>You never see the enemy's fleet, only what your forces have seen of it. Each sighting becomes a <b>contact</b>.</p>
        <ul>
          <li><b>When:</b> every {formatDuration(DETECT_EVERY_SECONDS)}, each of your forces and bases looks for enemy forces within {formatNmi(FURTHEST_DEGREES * 60)}. Ships in port aren't seen.</li>
          <li><b>By day</b> a ship is seen when her masts clear your lookouts' horizon, so a tall ship sees further, and never beyond the visibility.</li>
          <li><b>At night</b> it is the eye's range, and far shorter. Japanese lookouts were trained and equipped for it; Allied lookouts in 1942 see {percent(NIGHT_LOOKOUT.allies)} as far. Moonlight in a clear sky helps.</li>
          <li><b>Radar</b> sees in any light or weather, but only that something is there.</li>
        </ul>
        <p>A contact is made out by steps as you close: <Term id="detected" />, then <Term id="classified" />, then <Term id="identified" />. Each gets its position more nearly right.</p>
        <p>Out of sight, a contact is <Term id="lost" /> after {formatDuration(LOST_AFTER_SECONDS)}: it stays on the chart where it was last seen while the enemy steams on. After {formatDuration(FORGOTTEN_AFTER_SECONDS)} it is <Term id="forgotten" />.</p>
      </>
    ),
    diagrams: () => (
      <>
        <SightingRings />
        <ContactLife />
      </>
    ),
    numbers: () => [
      { label: 'Sightings checked', value: `every ${formatDuration(DETECT_EVERY_SECONDS)}` },
      { label: 'Furthest sighting', value: formatNmi(FURTHEST_DEGREES * 60) },
      { label: 'At night, cruiser seen', value: `${NIGHT_CRUISER_NMI} nmi`, note: 'by Japanese lookouts, clear and dark' },
      { label: 'Allied lookouts at night, 1942', value: percent(NIGHT_LOOKOUT.allies), note: 'of that range' },
      { label: 'Full moon, clear sky', value: `up to ×${1 + MOONLIGHT_GAIN}` },
      { label: 'Classified at night', value: percent(NIGHT_CLASSIFIED), note: 'of the range she was seen at' },
      { label: 'Identified at night', value: percent(NIGHT_IDENTIFIED), note: 'of the range she was seen at' },
      { label: 'Lost after', value: formatDuration(LOST_AFTER_SECONDS), note: 'out of sight' },
      { label: 'Forgotten after', value: formatDuration(FORGOTTEN_AFTER_SECONDS) },
    ],
    showMe: [
      { label: 'Intelligence', guide: 'intelligence', where: 'On the top bar.' },
      { label: 'Weather layer', guide: 'layer-weather', where: 'On the chart, at its top left.' },
    ],
    related: ['intelligence', 'air', 'battle'],
  },
}
