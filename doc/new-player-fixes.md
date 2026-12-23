# Four small fixes for a new player: build note

Written 24 December 2026 by Claude Fable in the `new-player` worktree, for an Opus builder who knows only the
repository and this note. Line numbers are of main at `0d9b520e`.

**Not approved for building.** The user approved mocking these up on 24 December 2026, and said of the aim: "Just
want it all to be very natural and easy to figure out how to play" and "I don't want a lot of games to be too
pushy". The mockups are `mockups/new-player/index.html`, which opens from disk. Build only what the user approves
from that page, and put their words here when they do. Every call below is Claude's unless it says it is the user's.

The four are mends 1 to 4 of `doc/guided-orders-design.md`, section 7, as corrected against the running game (the
last section here says what that design had wrong). Each is its own small job. Build 2 before 4: 4's words on a
card sit in 2's row.

## How to read the mockups

Each screen in `mockups/new-player/frames/` is the game's own markup and stylesheet, frozen from the running game,
with the chart as a picture. `mock.js` adds the proposed parts using the game's classes; `proposed.css` holds the
few new rules, each of which is to become a rule of `src/ui/app.css`. A class beginning `np-` is the mockup's own
name: choose the real name when building. The mockup draws a route and its figures itself after a click; the game
already does that, and nothing of that drawing is to be built.

## What does not change

- The staff's switches open as they do now (`createState`, `src/sim/state.ts:615`): `airMoves: false`,
  `convoys: true`, `looks: false`, `operations: false`, `submarines: true`, `troopMoves: false`. Only a player who
  chooses "The staff runs it" gets `operations: true`, and nothing else differs.
- The right-click that sets a destination (`Chart.tsx:530`, `App.tsx:532`) stays as it is.
- No change to the simulation's state, so `STATE_FORMAT` stays, unless the user picks option B of fix 4.
- "Left to the staff" (`StaffSettings.tsx`) keeps its six switches and "The staff's plans" where they are.
- Nothing is added to the top bar: it is already wider than the window (see the last section).
- No Field Manual page is written or changed.

## 1. Who runs the fleet

**As a war begins.** `WarChoice` (`src/ui/setup/WarChoice.tsx`) gains a third `fieldset.war-keys` after "Side",
built as the two above it: legend "Fleet", two `label.war-key` radios, each a `<b>` over a `<small>`. Both forms
use `WarChoice` (`SetupScreen.tsx:98`, `NewWarDialog.tsx:34`), so both get it.

- `WarChosen` gains `fleet: 'you' | 'staff'`, `'you'` to start with in both forms (`SetupScreen.tsx:44`,
  `NewWarDialog.tsx:20`).
- The front page's plate is one row taller for every tab: `.front-slot { height: 214px }` (`app.css:1102`) becomes
  268px.
- `startWar` (`App.tsx:360`) passes it on; `newWar` (`useSim.ts:226`) puts `staffFleet: boolean` in the `new`
  message (`protocol.ts:45`); the worker's `case 'new'` (`simWorker.ts:270`), after `state.human = side`, applies
  `{ type: 'SetStaff', what: 'operations', on: true }` through `applyCommand` when it is set. It is a field of the
  message and not a second message, because a command sent after a `new` that failed would switch the war still
  open.

**During the war.** A small block, "Who runs the fleet", with two keys and a line under them:

- Full list: the last child of `nav.forces`, after `{footer}` (`ForcesTree.tsx:197`), pinned with
  `position: sticky; bottom: 0` so the rows scroll under it. The line under the keys keeps two lines' room
  (`min-height: 2lh`), so the keys are in one place whichever is chosen.
- Folded rail (`ForcesTree.tsx:102`): the label "Fleet" and two small keys at the rail's foot.
- It shows `view.staff.operations` and sends `SetStaff` for `operations`, as "Fleet operations" does
  (`App.tsx:469`), so the two cannot disagree. The staff's key wears `StaffMark`.
- Give the block `data-guide="who-runs-fleet"`.

**Words.** New war: "Fleet"; "You run it" over "Ships wait in port"; "The staff runs it" over "Sends the fleet
out". In the war: "Who runs the fleet"; keys "You" and "The staff"; under them "Warships in port wait for your
orders." or "The staff sends the fleet out. You can take command of any force." Rail: "Fleet", "You", "Staff", each
with a tooltip titled "Who runs the fleet: you" or "Who runs the fleet: the staff" over the same sentence.

**Tests.** Unit: a war begun with `staffFleet` false opens with the six defaults above; with it true only
`operations` differs. Browser: the row is on both forms with "You run it" chosen; the keys and "Fleet operations"
follow each other; the keys stay in sight with the list scrolled to its top and its foot; nothing on the form or in
the list moves when either key is pressed (compare boxes before and after), at 1440 by 900 and 1100 by 680.

## 2. "Set destination"

**What the player sees.** A button, "Set destination", on the card of a task force of theirs, always there. Pressed
it stays lit (`aria-pressed`), the pointer over the chart is a cross, and the line that says where the force is
bound says what to do. The next click on the chart is the destination, or the base when the click is on a base's
marker, and the button goes out. Esc, or the button again, gives it up.

**Files.**
- `App.tsx`: one state, whether a destination is being chosen for the selected force. It ends when one is set, on
  Esc, on the button again, when the selection changes, and when the ruler is taken up; taking it up puts the ruler
  down. `onDestination` (`App.tsx:532`) is the one place a destination is sent from, for the click as for the
  right-click, so a refusal ("There is no way there by sea.") shows as it does now.
- `TaskForcePanel.tsx`: `actions` (line 143) always renders its `.panel-buttons`, with "Set destination" first and
  "Enter port at ..." and "Join ..." after it as now. That row comes and goes today; it no longer does. A lone
  ship's card gets the button from the same `actions` (`ShipPanel.tsx:106`, in `.panel-lone`).
- The line that says where it is bound: on a task force's card the `sub` (lines 211 to 213), on a lone ship's card
  the hint in her orders (line 197, the tab that is open). Both read from one function of three states: none set,
  choosing, set (as now). `.panel-sub` on a task force's card and that hint both keep two lines' room.
- `Chart.tsx`: a prop for it; the canvas takes a class beside `measuring` (line 472) with the same cross; the
  click that would select (lines 505 to 527) calls `onDestination(position, baseAt(event))` and returns when it is
  on and the pointer was not dragged. Check it on the globe first, then the flat chart.
- `help/keys.ts`: `GAME_KEYS.close.what` gains the destination being chosen, and Esc gives that up before it
  closes anything else.
- `data-guide="set-destination"` on the button.

**Words.** "Set destination". Tooltip: "Then click the chart where it is to go, or a base. A right-click on the
chart does the same." Line: "No destination yet." (in place of "No destination: right-click the chart, or a base on
it, to set one." and of the orders' "Right-click the chart, or a base on it, to set a destination."); while
choosing, "Click the chart where it is to go, or a base on it. Esc cancels." On a lone ship's card "she" for "it",
as her card speaks of her now.

**Tests.** Browser, on a task force's card and a lone ship's, globe and flat chart: the button lights and the
canvas has the class; Esc and a second press put it out with no route given; a click on open sea gives a route
there and a click on a base's marker a route to the base's position; a right-click still gives one with the button
out; the card's box is the same in all three states; a drag of the chart while choosing sets nothing.

## 3. The clock

**Until the clock first runs.** In a war just begun or just loaded (the worker opens both stopped:
`simWorker.ts:287` for a new war, `170` for a load), the strip's one line is a `div.log-note` with no staff mark and no buttons:
"The clock is stopped. Choose a speed in the top bar, or press Space, to start it.", "Space" from
`GAME_KEYS.pause.shown`. It takes the strip's place whatever is there (a staff note, the latest message, or
"Nothing yet."). It goes the first time the clock runs and does not come back until another war is begun or loaded.
`App.tsx` holds that as one state and passes it to `MessageLog` (`App.tsx:786`).

**Every alert that stopped the clock.** `Alerts.tsx:146` shows "Resume" when
`action === 'pause' && message.kind === 'contactSighted'`. Drop the kind: every alert whose action was `pause` has
it, last in its row, doing what it does now (`onResume`, `App.tsx:732`: that alert is dismissed and the clock
starts). Where the row already has a primary button ("Enter port at ...") "Resume" is not primary. Measured in the
mockup: "Clock paused", "Go to", "Watch" and "Resume" take 320 of the card's 340 pixels on one line.

**Words.** The sentence above; "Resume" (its `aria-label` stays "Dismiss and resume").

**Tests.** Unit or browser: a new war and a loaded war show the sentence; any speed, or Space, takes it away and
"Stop" does not bring it back; each kind whose installed action is `pause` (`src/worker/alerts.ts:21`) shows
"Resume" and a kind that slows does not.

**Open, for the user (choice 3 on the page):** an alert that slowed the clock to 1× could offer the speed it had
back, in the same place. Not drawn, not approved. It needs the worker to say what the speed was
(`simWorker.ts:87`).

## 4. "Awaiting orders"

**Which forces.** `TaskForceView` (`src/sim/view.ts:521`) gains `awaitingOrders: boolean`, worked out in the view
by one function and stored nowhere. True for a task force of the side's that is not the staff's (`staff`), has an
empty `route`, and has none of `mission`, `patrol`, `landing`, `convoy`, `unloading`, `bombarding`, `rendezvous`,
`sheltering`, `disabled`, `awaitingOil`, `battle`. Ships in port are not task forces and are never counted.

**Where it shows.** One mark everywhere: the force's own diamond, filled amber (`#e3b64a`, the chart's amber,
`layerDraw.ts:34`), with a white edge. Make it one symbol beside `symbols/StaffMark.tsx`.

- Chart (`draw.ts:654`): the diamond's fill is amber in place of `ownFill`. Nothing is added round it. Globe
  first, zoomed in and out, then the flat chart.
- List row (`ForcesTree.tsx:56`): the mark at the right of the name's line. Every row's `.forces-name` keeps its
  room (`padding-right: 22px`) and the mark is placed over that, so no row changes size. In the mockup all rows
  measure the same with the marks as without.
- List head: a key under the search row, "Awaiting orders" with the mark and the count. Pressed, the list shows
  only those forces (sections with none are hidden) and the key stays lit; pressed again the list is whole. At
  nought it is dimmed and disabled in its place, and a filter that was on goes off.
- Rail: a third `.rail-count` after "ports": the mark, the count, "waiting". At nought it stays, dimmed.
- Card: the mark and "Awaiting orders" after the buttons in fix 2's row, hidden with `visibility` when the force is
  not waiting, so the row is one size. The same on a lone ship's card.
- `data-guide="awaiting-orders"` on the list's key.

**Words.** "Awaiting orders"; "waiting" on the rail. Tooltip of the key: "Your task forces at sea with no
destination, mission or patrol. Press to show only these." Tooltip of the rail's count: "2 task forces of yours
have no orders." ("1 task force of yours has no orders.").

**Tests.** Unit, on the view's function: a force with no route counts; each field named above takes it out; a
staff force never counts. They check the rule, not a list of forces. Browser: the count equals the rows marked;
giving a marked force a destination unmarks it in the list, on the chart and on its card, and the count drops; the
key narrows the list and gives it back; row boxes are the same with the mark and without.

**The choice (choice 1 on the page).** A force left where it is on purpose stays marked for good.

- **A, recommended, and what the above builds:** leave that be. The interface alone.
- **B, only if the user picks it:** "Stay here" beside "Set destination" (`aria-pressed`). A force told to stay is
  not marked or counted, its line reads "Staying here, as ordered.", and any order that gives it something to do
  ends it. Tooltip: "It lies where it is and is no longer counted as awaiting orders. Press again, or give it a
  destination, to end it." It needs a command of its own in `src/sim/command.ts` (in name order), a field on
  `TaskForce`, `STATE_FORMAT` raised by one, and a rule for the staff: a force told to stay is the player's and the
  staff does not take it (`opening`, `taskForce.ts:164`).

## What the design had wrong

Found by running the game on 24 December 2026 (`doc/guided-orders-design.md` was written with nothing run):

- "Left to the staff" has six switches and a button, not three, and is 265 pixels tall. So only the fleet's
  question is asked and pinned, not the whole block.
- The strip is not empty as the December wars open: it holds "Kota Bharu: the enemy has landed." Only the June wars
  open on "Nothing yet." So the clock's sentence takes the strip's place whatever is in it.
- Forces await orders from the first second: two in the Allies' December war (Task Force 1 and USS Indianapolis),
  four in the Allies' June war, about a dozen in Japan's December war. Hence the choice under fix 4.
- "Set destination" cannot sit beside the line that says where a force is bound: that line is in the card's head,
  and a lone ship's card has no such line there. Nineteen of the twenty-five forces at sea as the Allies' December
  war opens are lone ships.

Found on the way, not among the four, and not to be mended in these jobs:

- The top bar needs 1,477 pixels. At 1440 by 900 "Settings" is off the window's right edge; at 1100 by 680 the
  whole window scrolls sideways.
- At 1100 by 680 the front page stacks (`max-width: 1100px`, `app.css:1020`) and "Start" is below the window.
- A lone ship's card reads "Danae (D) class class light cruiser": `ShipPanel.tsx:95` adds "class" to a class name
  that already ends with it.

## When built

Bring `doc/interface.md` up to date where it describes the New war form, the forces list, the task force's card,
the strip and the alerts, and mark mends 1 to 4 of `doc/guided-orders-design.md`, section 7, as built.
