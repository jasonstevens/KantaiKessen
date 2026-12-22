# Guided orders: design and build brief

Written 23 December 2026 by the guided-orders designer (Claude Fable) in the overnight design worktree, for an Opus
builder who will know only the repository and this document. A design, not a build: nothing in `src/` is changed,
and nothing here is approved for building. Line numbers are of main at `5df2087f` unless a branch is named.

What it covers: the short task guides that `doc/help.md` lists as item 3 of the help still to build ("Your first
sortie" and the like): which guides, in what order, every step of three of them, how the game knows a step is done,
how a guide points at a control and at the chart without moving anything, where its panel sits, how it is left and
taken up again, how guides are kept so that a changed control breaks a test, and what in the interface should be
mended so that less guiding is needed.

How to read it. Section 1 has the calls that need the user. Section 2 is what the code has and lacks. Section 3 is
the record: here, what a new player meets in the first hour of each war on each side. Section 4 is the mechanism,
with its data, rules and constants. Section 5 is the interface. Section 6 is the guides, three of them in full.
Section 7 is the mends, ranked. Sections 8 to 12 are the seams, the build steps, the tests, what to measure and
what stays unbuilt. Section 13 lists what was read.

Words used. **A guide** is one short task, done in the player's own war with a panel saying what to do next. **A
step** is one thing to do. **A subject** is the task force, base, contact or flight a guide is about, chosen by the
player in one of its steps. **A control** is a button, field, tab or switch in the page. **Judgement** is Claude's
own figure, with its reason. **Sourced** is used here only of the code: the constant is named with its file. No page
outside the two repositories was opened for this document, and it uses no figure from the historical record beyond
what the scenario files already hold. Every call in this document is Claude's unless it says it is the user's.

Nothing was run for this document: no war, bench, test, browser or dev server (the night's rule). What a screen
shows is read from the code and from other jobs' test pictures (3.1), so every word quoted from a screen is to be
checked against the screen when it is built.

## 1. The calls that need the user

Six. Each has a recommendation and what happens with no answer.

**1. Does a guide run in the player's own war, or in a small practice war made for teaching?** In the real war a
guide cannot name a ship ("select Enterprise"), must wait for what the war has not yet given it (a report of the
enemy, a battle), and the war can bite: in the war after Pearl Harbor a new task force off Oahu sails among Japanese
submarines. A practice war would be calm and exact. Against it: the user's rule in `doc/README.md` is "Just a full
war mode", with no standalone scenarios; a practice war is a second set of forces to keep true to every change of
the state's shape and to the rule that data is historical; and what is learned on three ships in an empty sea has to
be learned again among seventy forces. *Recommendation: the real war, any war, either side (4.1). With no answer
that is what is built.*

**2. Where does the guide's panel sit?** There is no free side: the forces list is at the left, the card at the top
right, sheets across the foot, alerts at the bottom left. The proposal (5.1) is the foot of the card's own column at
the right: 380 pixels wide and 260 high, above the chart's scale. It is beside the card and the sheet, where nearly
every control a guide points at lives; it never covers an alert or the middle of the chart; and it does not shift
when the forces list folds. Its cost: while a guide is in hand the card can be no taller than about 440 pixels on a
900-pixel window and scrolls sooner. The other place is over the chart's left edge under the chart's buttons, which
costs the card nothing but moves sideways whenever the forces list folds, which in a guide is at every selection.
*Recommendation: the right column's foot, shown to the user as a mockup before anything is built. With no answer the
mockup is made and waits.*

**3. Does the game see for itself that a step is done, or does the player press "Done, next"?** PuzzleRecord's
"Guide me", the pattern named, has the player say so. Here the game can tell (a task force was formed, a route was
set, a search took off), so the panel can tick the step itself and tell the player when a step can no longer be done
(the ship was sunk). The cost is the checking code and its tests (4.3, 10). *Recommendation: the game sees it, and
every step but the ones that choose a subject also has "Skip step", so no guide can trap a player. With no answer
that is what is built.*

**4. Which guides, and in what order?** `doc/help.md` names five: "Your first sortie", "Fly a search", "Strike a
carrier", "Fight at the conn", "Land troops". The proposal adds one, "Leave it to the staff", second in the order,
because the first hour (3.2) shows that what a new player most lacks is knowing which forces move without them; and
lets "Strike a carrier" take any report of ships, since a new player may wait days for a carrier. *Recommendation:
those six, in the order of section 6. With no answer the five named are built in help.md's order and the sixth is
left out.*

**5. How is a guide offered?** `doc/help.md`: "Nothing starts by itself", and guides are "opt-in only, from the
manual or the New War dialog". The proposal (5.6): a "Guides" key beside "What if" in the New War form, off every
time; a "Guides" button at the head of the Field Manual's window and in Settings; and, with "Hints" on, the words
"Guide me" beside "Read more" on the three staff notes that have a guide (a battle begun, a contact sighted, an order
of the staff's). The last is the only one that comes to the player. It opens nothing unless pressed, but it is an
offer made unasked, and the user's words in help.md are "I don't want a lot of games to be too pushy".
*Recommendation: all four. With no answer the staff notes' "Guide me" is left out and the other three are built.*

**6. Mend first, or guide first?** Section 7 ranks eleven mends to the interface. The first four (who runs the
fleet, asked as the war begins; a "Set destination" button; a first line saying the clock is stopped and how to
start it; idle forces marked "awaiting orders") would each take steps out of the guides or make a guide's point
before it is opened, and the user's words are "Just want it all to be very natural and easy to figure out how to
play". Guided orders are in the work order's last group in any case. *Recommendation: the first four mends are put
to the user as their own small jobs ahead of the guides, and the guides are then written against the mended
screens. With no answer nothing is mended and the guides are built as written here.*

Also for the user, though not a call about the design: **which model builds it**. Section 9 gives the split
(every build step on Opus from this brief; the mockup, the words of the three outlined guides and the checking on
Fable). `CLAUDE.md` asks that the split be approved before any work starts; nothing in this document is that
approval.

## 2. What the code has and lacks

Read on main at `5df2087f` (22 December 2026), with the staff's and the bases' work read on `bases-build` at
`ae3f6437`, which holds `staff-build`'s screens; `staff-build` at `dea11b77`, `damage-build` at `dbc527b8` and
`carrier-results` at `7a87f68a` were looked over for what they change on the screens a guide points at.

### 2.1 What there is to build on

- **The help's rules** (`doc/help.md`): nothing starts by itself; nothing to do with help stops the clock; one
  switch, "Hints" (`kantai-kessen.hints`, kept in the browser, never in a save); figures in help come from the
  simulation's constants and are never typed; "a walkthrough only if asked for".
- **Pointing at a control.** `src/ui/help/showMe.ts` finds `[data-guide="name"]`, scrolls it into view and sets
  `data-guide-highlight` on it for `PULSE_MS` (3,600 ms); `src/ui/app.css:4202-4217` pulses a brass ring of
  box-shadow three times, or shows a steady one where motion is reduced. A box-shadow takes no room, so nothing
  moves. `src/ui/help/help.test.ts` reads every `data-guide=` and `guide=` in `src/ui/**/*.tsx` and fails where a
  Field Manual "Show me" names one that is not there.
- **Names already on controls:** `layer-weather`; the bar's `admirals`, `intelligence` and `manual`; the card's
  `function-orders`, `function-airOperations`, `function-flightDeck`, `function-ships`, `function-supply` and
  `function-conditions`; `air-staff` and `air-into-wind`. Nothing else has one.
- **The Field Manual's window** (`src/ui/help/manual/FieldManual.tsx`) folds to a tab under the top bar while
  "Show me" points. Its pages are parked by the user (22 December 2026: "keep skipping the field manual"): three are
  written (`admirals`, `air`, `detection`), fourteen say "This page is still to be written."
- **Staff notes** (`src/ui/help/staffNotes.ts`): thirteen, each shown once ever in the message strip with "Read
  more", which opens a manual page; nine of the thirteen open a page not yet written.
- **Why not** (`whyTip`): a disabled control says why on hover ("Tick the ships to sail first.").
- **Refusals:** an order the simulation refuses comes back with its reason and is shown as an alert headed "Order
  refused" (`src/ui/shell/Alerts.tsx:174`), in the simulation's own words (`src/sim/command.ts`,
  `src/sim/air/flights.ts:192-229`).
- **Everything a guide needs to know is already in the side's view** (`src/sim/view.ts`): task forces with their
  routes, speed, `atBase`, `staff` and `engaged`; bases with their ships; contacts; squadrons with `ready`, `role`,
  `radiusNmi` and `cannot`; flights with `mission`, `phase`, `aloft`, `staff` and `target`; searches with how far out
  they have got (`reachedNmi`); and the staff's three switches. What is selected, which sheet is open, the clock's
  state and speed all live in `src/ui/App.tsx`.
- **Ids only climb.** Task forces and flights take their ids from one counter (`state.nextId++`,
  `src/sim/logistics/convoy.ts:41`, `src/sim/air/flights.ts:231`), so "made since this step began" is "its id is
  greater than any seen then".
- **The strike form's own judgement** of what is in reach (`src/ui/panels/strikeTargets.ts`: `strikeTargets`,
  `strikeSquadrons`, `judgeTarget`) can be used by a guide as it stands, so guide and form cannot disagree.
- **A browser test can open any state** (`e2e/support/loadWar.ts`), and the air benches give states with a carrier
  battle about to happen (`src/sim/air/airBench.ts`).
- **PuzzleRecord's "Guide me"** (the user's own repository, read at `296c70030`, 22 December 2026:
  `doc/console/help.md`, `src/component/help/GuidePanel.tsx`, `guideProgress.ts`, `guideTargets.ts`,
  `organiserGuides.test.ts`): a panel 340 pixels wide docked beside the screens, or a tab on the window's edge when
  hidden ("Guide, step 3 of 7"); the steps as a numbered list with the current one open; "Take me there", which goes
  to the step's screen; "Done, next"; "Hide", "Stop guide", "All guides"; progress in the browser; the control found
  by its visible label and marked `data-guide-highlight`; and a test that every step has a target and every label is
  found. Its steps are said done by the user. This design keeps its shape and words and goes one further: the game
  checks.

### 2.2 What is lacking

- **No guide, no guide panel, no place for one.** Every edge of the chart is spoken for (5.1).
- **Almost nothing a guide must point at has a name:** the clock's keys, the forces list's groups and rows, a base's
  ticks and "Form task force", "Speed (knots)", "Enter port", everything in the search and strike forms, the staff's
  switches. About forty names are needed (4.5).
- **The chart cannot be pointed at.** Task forces, bases and contacts are drawn on one canvas (`Chart.tsx`), so a
  DOM highlight cannot reach them, and the first thing a new player must do with a task force is right-click the
  chart.
- **Some of what a guide must see is shut inside a component:** which tab of a base's card is open
  (`BasePanel.tsx`), which of "Search", "Strike" and "Transfer" is showing (`AirOperations.tsx`), which ships are
  ticked. The order forms are all laid out at once, one over another, the hidden ones `inert`
  (`AirOperations.tsx:309`), so "it is in the page" does not mean "it is showing".
- **The words on controls are typed where they are drawn**, so a guide that quotes "Form task force" would go stale
  when the button is renamed, and no test would say so.
- **A task force of one ship has a different card** (the ship's own panel, with "Orders" as a tab and not a sheet:
  `doc/interface.md`, "A task force of one ship"). A guide that says "press Orders" must be right for both.
- **Nothing says why a flight is waiting.** A carrier's deck launches by day only (`src/sim/air/flights.ts:583-584`);
  a search or strike ordered at dusk sits at "fuelling and arming" until dawn and the screen does not say why.
- **One typed figure** found in passing: the hint "within 10 nautical miles of an enemy base"
  (`TaskForceLogistics.tsx:34`) types what `OFF_BASE_NMI` holds (`src/sim/logistics/supply.ts:404`).

## 3. The record: a new player's first hour

### 3.1 What this is read from

The brief asked for the screenshots under `doc/` or `art/`. There are none: `art/` holds ship plans and silhouettes,
`mockups/` holds two studies. What was looked at instead: the code of every screen named below; the four scenario
files of each start date (`src/data/scenarios/1941-12-08/` and `1942-06-08/`, counted with a script that only read
them); and eight pictures other jobs' browser tests had left in the night's temp folder, outside the repository and
not kept (`flat-main.png` and `th-flat-main.png`: the Allies' war of 8 December 1941 as it opens, flat chart, 1,440
by 900; `close-globe.png`; `th-help-tooltip.png`: Task Force 16's card with a tooltip; `bf-shots/saves-front.png`:
the front page; `bf-shots/saves-settings.png`: a war eight days in; `bf-shots/help-why.png`;
`bf-shots/help-note.png`).
Nobody was watched playing. Where this section says a player "would be lost" it is a reading of the screen, to be
tested on a person (11).

### 3.2 What every war opens on

**The way in.** The front page has "Continue", "New war", "Saved games" and "Ship gallery". "New war" asks a start
date ("After Pearl Harbor", 8 December 1941; "After Midway", 8 June 1942), a side ("Allies" or "Japan"), "What if"
and "Start". Nothing there says which is the gentler war or what the player will be asked to do.

**What is seen.** The whole theatre, the clock stopped (`src/worker/simWorker.ts`, `case 'new'`: `paused = true`),
"Stop paused" lit in red on the telegraph strip, the speed "1 min a second" outlined. At the left the forces list,
open, running off the foot of the window: in the Allies' December war "Carrier forces 2", "Surface forces 12",
"Convoys and escorts 3" fill the 900-pixel window and the submarines, air groups, ships in port and the staff's
switches are below the fold. On the chart: every base's badge and name, weather, each force's marker and name, and
red rings marked "Singora bombers 690 nmi" and the like round the enemy's bomber fields. At the foot: "Nothing yet."
and "All messages". No card is open. Ten buttons at the bar's right are icons alone, named on hover (the user's
call of 5 December 2026, which stands).

**What can be done.** Choose a speed or press Space, and the war runs. Click a force in the list or on the chart:
its card opens at the top right with "Speed", "Fuel" and "Aircraft", and six buttons that are icons alone ("Orders",
"Air operations", "Flight deck", "Ships", "Supply", "Conditions", named on hover). Right-click the chart: the
selected force goes there. Click a base: its card lists the ships in it, with ticks, "Name" and "Form task force".
Scroll the list to its foot: "Left to the staff", with "Convoys" and "Submarine patrols" on and "Fleet operations"
off (`src/sim/state.ts`; on `bases-build` there is also "The staff's plans").

**Where a new player would be lost**, in the order they would meet it:

1. *What am I to do?* Nothing on the screen says. The strip says "Nothing yet." There are between 24 and 74 forces
   at sea and no mark on any of them saying it wants an order.
2. *Who is running what?* The answer is at the foot of a list of fifty rows and more, and is the most
   important fact of the war: with "Fleet operations" off, as it opens, every warship in port stays there until the
   player forms a task force by hand. Convoys and submarines go by themselves. A base's aircraft are flown by the
   staff; a carrier's are not (`staffRuns`, `src/sim/air/squadrons.ts:202-205`). A new player who runs the clock sees
   some things move and others never, with nothing to say which is which.
3. *How do I make a ship go somewhere?* By right-clicking the chart, which on a laptop's trackpad is a two-finger
   click. The only words for it are a grey line on the card of a force that has no destination ("No destination:
   right-click the chart, or a base on it, to set one.") and a hint in the "Orders" sheet. The forces at sea as a
   war opens are bound somewhere already, so the line on the card is not shown for them.
4. *Why did it stop?* Seven kinds of report stop the clock as installed (`src/worker/alerts.ts`: an air raid
   detected, a battle begun, a contact sighted, a decision needed, a landing begun, a ship disabled, a ship running
   dry) and eight more slow it to 1×. Only "contact sighted" has a "Resume" button on its alert
   (`Alerts.tsx:140`); after the others the player must find the telegraph or Space again.
5. *What have I broken?* A right-click with a force selected takes it off whatever it was doing and there is no
   way back: `SetRoute` deletes its mission, landing, patrol and convoy (`src/sim/command.ts:513-520`). On
   `bases-build` five Japanese landings open with their orders on record and carry them out "until the player takes
   command" (`doc/ai.md`, "The first day"): one stray right-click ends one.
6. *It got there. Now what?* A force sent to a base of its own lies off it; "Enter port at …" must be pressed, and
   only ships in port take on fuel from it. ("Return to base", under "Orders", does both, if it is found.)
7. *I ordered a search and nothing happened.* The form takes two bearings as numbers, with nothing drawn until the
   order is given; aircraft take time to fuel, come up and leave (ten minutes of warming up alone,
   `WARM_UP_SECONDS`, `src/sim/air/flights.ts:22`); and a carrier flies nothing off at night, without saying so.
8. *"Read more"* on nine of the thirteen staff notes opens "This page is still to be written."

### 3.3 Each war, each side

Counts are of the scenario files on main unless `bases-build` is named; "some fifty" and "some thirty" submarines
are my count of the forces' names, not a field of the files. Distances and the hours of daylight are my arithmetic
on the files' positions, not figures from the game: they are to be checked in the game before anyone relies on
them.

**The Allies after Pearl Harbor (8 December 1941, 00:00 GMT: early afternoon of the 7th at Oahu).**
- *Meets:* 24 forces at sea (17 American, 5 British single ships, 2 Dutch): two carrier forces, Task Force 8
  (Enterprise, 13 ships, west of Oahu, bound for Pearl Harbor at 15 knots) and Task Force 12 (Lexington, 9 ships,
  further west); Task Force 1, 27 ships off Oahu; seven submarine forces; three oilers. 138 ships lie in port
  (19 at Pearl Harbor, 15 at Singapore between three navies, 16 at San Diego with Saratoga), 34 more are laid up,
  and others are outside the theatre.
- *Can do at once:* fly Enterprise's aircraft (16 F4F-3, 29 SBD-3, 18 TBD-1 in the file); route the two carrier
  forces; form forces at Pearl Harbor, Manila, Singapore, Surabaya.
- *What matters in the first day:* the Japanese carrier force is, by my arithmetic, 213 nautical miles north of
  Pearl Harbor and 266 from Task Force 8 on about 028°, steaming away at 13 knots. The SBD's radius in the data is
  260, and a search may go a fifth further. There are about four hours of daylight left at Oahu. So the first day
  holds a real and hard search-and-strike question, which the view does not tell the player exists. Japanese
  submarines lie round Oahu: another night job's log of the first six hours (read, not run by me; its commit is not
  recorded) has ships of Task Force 1 torpedoed between 02:00 and 05:00 GMT in both wars it printed. In the west the
  landings in Malaya and the Philippines are coming ashore, and Singapore's and Manila's ships do nothing unless
  ordered.
- *Lost:* the first reports to stop the clock are likely to be a torpedoed cruiser and "A ship lies disabled", with
  a decision to make about a ship the player has never looked at, before they have moved anything.

**Japan after Pearl Harbor.**
- *Meets:* 73 forces at sea (74 on `bases-build`), some fifty of them submarines the staff runs. The Carrier
  Striking Force (six carriers, 18 ships) is steaming for Hashirajima at 13 knots, and its file's fuel notes say it
  must meet the 1st and 2nd Supply Groups on the way. The Malaya, Philippine, Guam and Gilbert Islands forces are at
  sea. 70 ships lie in port.
- *Can do at once:* everything the Allies can, with more of it; send the carriers back at Oahu or after Enterprise.
- *What matters in the first day:* on `bases-build` the landings at Aparri, Vigan, Legaspi, Guam and Makin and the
  men ashore at Kota Bharu go on by themselves (their forces carry `mission` and `troops` in the scenario file); the
  carriers' oil; and that nothing follows the opening landings unless the player orders it or turns "Fleet
  operations" on.
- *Lost:* the longest list of the four, most of it submarines; the one force that needs the player soon (the
  carriers, for oil) looks like every other row; and a stray right-click on a landing force ends its landing.

**The Allies after Midway (8 June 1942).**
- *Meets:* 43 American forces at sea, some thirty of them submarines. Task Force 16 (Enterprise, Hornet, 17
  ships) is north-west of Hawaii bound for Pearl Harbor at 15 knots; its card in another job's picture shows "Fuel
  23% lowest ship" and "Aircraft 178 ready". Task Force 17, Task Force 1 (Long Island), Task Force 8 off Alaska.
  Saratoga is in Pearl Harbor; Illustrious and Formidable are at Colombo. 146 ships lie in port, 46 of them at
  Pearl Harbor.
- *What matters in the first day:* little. Bring the carriers home to oil. The enemy is steaming away.
- *Lost:* less than in December: the opening is quiet, so the first hour can be spent learning. But nothing says so
  on the New War form.

**Japan after Midway.**
- *Meets:* 51 forces at sea, some thirty of them submarines: the Main Body (35 ships, with Hosho) and the Midway
  Invasion Force going home, the Second Carrier Striking Force (Ryujo, Junyo) and the Aleutian forces in the north,
  the Attu and Kiska invasion forces. Zuikaku is at Kure. 83 ships lie in port; 21 more are laid up.
- *What matters in the first day:* little at sea. In the files as read on `bases-build`, no force of this start date
  carries a mission or troops, so nothing lands anywhere unless the player or the staff's "Fleet operations" does it.
- *Lost:* as the Allies in June, with the added puzzle of invasion forces that are not invading.

### 3.4 What follows for the design

1. **The first lesson is the same in all four:** take ships out of a port, send them somewhere, run the clock, bring
   them home. Every opening has a port with ships and nothing in the way of doing it. That is "Your first sortie",
   and it can be written without naming a ship.
2. **The second is the staff.** It decides what the war does without the player, and it is the hardest thing to
   find. It should be asked as the war begins (mend 1); until it is, it is a guide.
3. **Searching can be taught at once in all four** (each side has a carrier force at sea as each war opens).
   **Striking, fighting at the conn and landing cannot:** they wait for the war to offer a report, a battle, or
   troops and a place to land them. A guide for them must be able to stand by.
4. **A guide must not know more than the player's side does.** The carriers north of Oahu are a fine first search,
   and the guide may not say they are there: it sees the war only through the side's view, like the rest of the
   interface (`CLAUDE.md`).
5. **The December wars interrupt.** A guide has to live with the clock stopping for reports it did not expect, and
   with its own task force being torpedoed.
6. **Several of the eight places a player is lost are better mended than taught** (section 7).

## 4. The mechanism

Nothing in this section touches `src/sim/` or `src/worker/`. A guide gives no order and reads only the side's view
and the page. The state's shape does not change, so `STATE_FORMAT` does not move.

### 4.1 The real war, and what that costs

Guides run in whatever war the player is in: either start date, either side, the first hour or the third year
(call 1). Four things follow, and the rest of this section is built on them.

- **A guide names nothing.** Its words say "a base with ships" and, once the player has chosen one, "Pearl Harbor":
  the name comes from the subject the player chose (4.3), never from the guide's file.
- **A guide waits for what the war has not given it.** A step may be "this waits": the panel says what it waits
  for, can be hidden, and ticks the step when the war provides (a report within reach, a battle).
- **A guide knows only what the side's view knows** (3.4, item 4). It may say "fly a search toward where you think
  the enemy is"; it may not say where that is.
- **The war may spoil a guide**, and the guide says so plainly and steps back (4.4): the task force it was about is
  sunk, or taken by the staff, or the report it was striking has gone stale.

One kindness the real war allows: where a guide asks for "a port", "Take me there" offers the **quiet port**, the
base of the player's with a ship fit to sail that lies furthest from any enemy base or contact in the view (ties by
name). In the Allies' December war that should be a port on the American coast and not Pearl Harbor; it was not
worked out. It is offered, not chosen: the player clicks it or another.

What a practice war would need, were the user to choose it in call 1: a scenario file of its own with a handful of
ships on each side, kept valid through every change of the state; a place in the New War form; an answer to
"historical data" (it could only be an exercise, such as a fleet problem); and the guides written twice or the
real war left untaught. It is not designed here.

### 4.2 What a guide is made of

Guides are typed data in `src/ui/help/guides/`, one guide to a file, the registry `index.ts` listing them one to a
line in name order. They are interface words, like `staffNotes.ts` and `manual/content.tsx`, so they live under
`src/ui/help/` and not in `src/data/`, which is the war's data.

```ts
/** One guide: a short task done in the player's own war. */
export interface Guide {
  id: GuideId
  /** Its name in the list: "Your first sortie". */
  title: string
  /** One line saying what is done in it. */
  what: string
  /** What the list says it waits for, where its first step can't yet be begun. */
  waitsFor?: string
  steps: Step[]
  /** Said when the last step is done. */
  after: string
  /** The guide offered next. */
  next?: GuideId
  /** A Field Manual page to read on, only if that page is written. */
  more?: ManualPageId
}

export interface Step {
  /** Stable within its guide: the player's place is kept by it. */
  id: string
  title: string
  /** What to do, with tokens (4.6). */
  words: string
  /** What to ring: of the controls, the last that is showing; and of the things on the chart, the last (5.3, 5.4). */
  point: Point[]
  /** What "Take me there" does (5.5). Never an order. */
  reach: Reach[]
  /** What must hold for the step to be doable, each with the line shown while it does not. Checked all the time. */
  needs: Need[]
  /** What finishes it. */
  done: Condition
  /** The subject its `done` chooses. A step that binds can't be skipped. */
  binds?: SubjectName
  /** A line from the view while the step waits ("Out 120 of 250 nautical miles."). */
  live?: LiveLine
}
```

`Point` is a control by name, the forces list's row of a subject, or a subject or place on the chart; it may carry
a condition, and then counts only while that holds (the clock's key is ringed only while the clock is stopped).
`Reach` is one of: open the forces list at a group; select a subject and centre the chart on it; open a function's
sheet; open a tab; centre the chart on a place. `SubjectName` is `base`, `contact`, `flight`, `force` or `home` (a
task force or a base, as the place aircraft fly from), and `ship` once "Fight at the conn" is built. `Condition`,
`Need`, `Point`, `Reach` and `LiveLine` are unions with one member to a line in name order, so a guide can only say
what the engine knows how to check.

### 4.3 How the game knows a step is done

**Two kinds of condition.**

- *A war condition* is a pure function of the side's view, what App holds (what is selected, the clock), the
  guide's subjects and the step's baseline. It can be tested without a browser.
- *A screen condition* reads the page by a control's name: `controlShown` (it is in the page, has size, and neither
  it nor anything round it is `hidden` or `inert`), `controlEnabled` (shown and not disabled) and `controlFilled`
  (shown and carrying `data-filled`, which a control sets while it holds a choice), and `controlInView` (shown and
  inside the visible part of whatever scrolls it). These stand in for what is shut inside a component (2.2): "the
  ships are ticked" is "Form task force is enabled". They are tested in the browser.
- Two more that are neither: `all`, which holds when each of several conditions does; and `said`, which holds when
  the player presses "Next", for the rare step that only tells. A guide may have one `said` step at most.

**The baseline.** When a step becomes the current one the engine notes the highest id among the side's task forces
and flights, the war's time, and the bound task force's speed and position. "Since the step began" is measured
against it. Ids only climb (2.1), so "a new task force" is "one of mine with an id above the baseline".

**Binding.** Some steps choose a subject: the base the player clicked, the task force they formed, the search they
ordered. The subject's id is kept with the guide's place, and with it what will tell it apart if a save is loaded:
a task force's name, a contact's `firstSeen`, a flight's home.

**The war conditions**, one per line in name order. Each is a line or two of code over the view.

| Condition | Holds when | Binds |
| --- | --- | --- |
| `baseChosen` | the base selected is the side's and has a ship not laid up | base |
| `clockRunning` | the clock is not stopped | |
| `clockStopped` | the clock is stopped | |
| `contactInReach` | `strikeTargets` and `judgeTarget` pass a contact for some home of the side that has `strikeSquadrons` | contact |
| `flightAloft` | the bound flight is `aloft` | |
| `flightGone` | no flight of the bound flight's wave is left in the view | |
| `forceAway` | the bound force's `atBase` is undefined: it is further than `ALONGSIDE_NMI` from every base of the side | |
| `forceFormed` | a task force of the side has an id above the baseline | force |
| `forceHomeward` | the bound force's route ends within `ALONGSIDE_NMI` of a base of the side, or its `atBase` is set | |
| `forceInPort` | the bound force is gone from the view and one of its ships is among a base's `ships` | |
| `homeChosen` | the task force or base selected has aircraft that can search (the form's own filter, `AirOperations.tsx:118`, moved to a function both use) or strike (`strikeSquadrons`, and where a contact is bound, `judgeTarget` passes it) | home |
| `routeSet` | the bound force's `route` is not empty | |
| `searchOrdered` | `view.searches` has one above the baseline, not the staff's, from the bound home | flight |
| `searchReported` | the bound search is gone from `view.searches`, or a contact `by: 'aircraft'` was first seen after the baseline | |
| `speedChanged` | the bound force's `speedKnots` is not the baseline's | |
| `strikeOrdered` | a flight on `strike` or `baseAttack` above the baseline, not the staff's, from the bound home | flight |
| `strikeStruck` | a flight of the bound wave has an `attack`, or all of it is `returning` or gone | |

The three guides written in full need no more. The three outlined in 6.5 need fourteen more (the staff's
switches, `engaged`, `conned`, troops aboard, a landing begun) and one more kind of subject, a ship; they are named
there.

**The rules of the engine.**

1. *Steps are taken in order.* The current step is the first not done. Later steps are not looked at.
2. *Done stays done.* A step ticked stays ticked whatever happens to its condition afterwards. What a later step
   still depends on is that step's own need (rule 4).
3. *A beat.* When a step's condition comes true the step is ticked and the next becomes current `STEP_BEAT_MS`
   later, so the tick is seen.
4. *Needs are live.* While any need of the current step fails, the step's state line says that need's line
   ("Task Force 2 is not selected.") and, for a need the screen can meet, "Take me there" meets it. A need only the
   player's orders can meet has a line that says what to do ("Task Force 2 has no destination now: right-click the
   sea to give it one.").
5. *Already so.* If a step's condition holds at the moment it becomes current, the panel does not hurry past: the
   state line says "Already so." and "Next" takes the player on. (An alert had stopped the clock before the step
   that says how to stop it.)
6. *A subject lost.* Before each check the engine looks for each subject the current step uses. If it is gone and
   that is not the step's own ending (a force that entered port, a flight that landed), the guide goes back to the
   step that bound it, unticks what came after, and says why in the state line (4.4).
7. *A save loaded.* If the war's time is earlier than the baseline's, or the war's key (4.7) has changed, every
   subject is checked against what was kept to tell it apart; one that fails is lost (rule 6); the baseline is taken
   again.
8. *Hidden is not stopped.* With the panel folded to its tab the checks go on and the tab's count moves; nothing
   is ringed.
9. *Skip.* "Skip step" ticks a step by hand. A step that binds can't be skipped, and says why on hover.
10. *The end.* When `view.ended` is set the guide stops where it is and the panel says "The war is over."

The engine is one hook in `App.tsx` (`useGuide(view, ui)`), run on each view (at most ten a second) and each change
of selection, sheet or clock; the screen conditions are checked again whenever the page under `.app` changes (a
`MutationObserver`, as PuzzleRecord does it). The cost is a pass over the side's task forces and flights.

### 4.4 When the player does something else, or the war moves on

| What happens | What the guide does |
| --- | --- |
| The player does the step another way ("Return to base" in place of a right-click) | Conditions look at the result in the view, never at which control was pressed: the step is done. |
| The player does a later step first | Nothing yet; when that step comes it is "Already so". |
| The player does something else altogether | Nothing. The ring stays where it was; the step waits. |
| The card or sheet the step needs is closed, or something else is selected | The state line names the need; "Take me there" opens it again. |
| An order is refused | The game's own "Order refused" alert says why, in the simulation's words. The guide adds nothing. |
| The player undoes a step already ticked (clears the route) | It stays ticked; the step that needs it says so in its need's line. |
| An alert stops or slows the clock | A step that is waiting on the clock says "The clock is stopped. If a report stopped it, read it, then choose a speed again." |
| The subject is in action (`engaged`) | "{force} is in action. The guide waits." Steps go on being checked. |
| The staff takes the subject (`staff` set) | "The staff has taken {force} for a plan of its own. "Take command" on its card gives it back." |
| The subject is sunk, joined to another force, or otherwise gone | Back to the step that chose it: "{force} is no longer a task force of yours. Choose again." |
| A bound contact grows too old, or is lost | Back to the step that waits for one: "The report of {contact} is now too old to send a strike on." |
| A bound flight is cancelled or lost before its step | Back to the step that ordered it: "That flight was cancelled. Order another." |
| Night at a carrier with a flight waiting | "It is night at {home}: a carrier flies off at first light. The flight waits, armed." (`lightAt`, `src/sim/world/`) |
| The player starts another guide | The first is set aside at its step; one guide is in hand at a time. |
| Another war is begun or loaded | The guide in hand is set aside; the list says "Begun in another war." and offers "Start again". |
| The war ends | The guide stops. |

A guide never stops the clock, never starts it, never gives an order and never selects anything unless "Take me
there" is pressed. Alerts, battles and decisions come as they would without it.

### 4.5 The controls a guide can name

One registry, `src/ui/help/controls.ts`, one control to a line in name order:

```ts
export const CONTROLS = {
  'air-order-search': { label: 'Order search', where: 'Air operations, under "Orders"' },
  'base-form': { label: 'Form task force', where: 'the foot of a base\'s card' },
  // ...
} as const satisfies Record<string, ControlInfo>
export type ControlName = keyof typeof CONTROLS
/** The attribute a control carries so that help can find it. */
export const control = (name: ControlName) => ({ 'data-guide': name })
```

- **The name** goes on the control as `data-guide`, as the twelve names in use do today. The `guide` props of
  `BarButton`, `Switch` and `StaffToggle` become `ControlName`, so a name not in the registry does not compile.
- **The label** is the words on the control. The control draws them from the registry (`{CONTROLS['base-form'].label}
  ({count})`), and a guide's words name the control by token (4.6), so the words are written once and cannot drift.
  An icon's label is the name it is given on hover.
- **`where`** is for the state line: "It is on Air operations, under "Orders"."

The names wanted (labels as read in the code; 44 new, 12 in use):

- The top bar: `alert-settings`; `clock-stop`; `clock-speed-{value}` for each of the seven speeds, labelled from
  `SPEED_LABELS`; in use: `admirals`, `intelligence`, `manual`.
- The forces list: `forces-group-{group}` for each key of `FORCE_GROUP_LABELS`; `forces-air`; `forces-ports`;
  `forces-staff`; `staff-convoys`, `staff-operations`, `staff-submarines`; on `bases-build`, `staff-plans`. Rows carry
  `data-force={id}` or `data-base={id}`, which are not names in the registry: a `Point` of a subject's row finds
  them.
- A base's card: `base-form`, `base-name`, `base-ships` (the list with its ticks), `base-tab-air`, `base-tab-ships`.
- A task force's card and a lone ship's: `force-enter-port`, `ship-tab-orders`; in use: the six `function-` names.
- "Orders": `orders-clear-route`, `orders-return`, `orders-speed`, `orders-take-command`.
- "Air operations": `air-flights`, `air-order-search`, `air-roster`, `air-search-fan` (the four fields),
  `air-tab-search`, `air-tab-strike`; in use: `air-into-wind`, `air-staff`.
- The strike: `strike-choose-target`, `strike-fill`, `strike-hold`, `strike-order`, `strike-send`, `strike-target`
  (which sets `data-filled` while a target is chosen); `plot-targets` in the target plot.
- In use on the chart's buttons: `layer-weather`.

### 4.6 A guide's words

- **Short.** A step's title is at most `STEP_TITLE_MOST` characters and its words `STEP_WORDS_MOST`, so the panel
  never scrolls and never changes size. A test holds every step to them.
- **Tokens.** `{base}`, `{contact}`, `{force}`, `{home}`: the subject's name as the view has it now, cut with an
  ellipsis past `NAME_MOST` characters ("Malaya Invasion Force, Kota …"). `{speed}`: the bound force's speed.
  `{control:name}`: that control's label from the registry, set in quotes. `{key:name}`: the key's name from
  `GAME_KEYS` (`src/ui/help/keys.ts`). `{figure:name}`: a figure worked from a constant of the simulation, the list
  of them in one file (`alongsideNmi` from `ALONGSIDE_NMI`; `reportHours` from `STRIKE_ORDER_REPORT_SECONDS`).
  Other words in braces in section 6 (`{n}`, `{name}`, `{reached}`, `{range}`, `{squadron}`) are figures and names
  the engine fills from the view in a state line or a live line.
- **No typed figures.** A test fails on a digit in a guide's words outside a token (help.md's rule: "never typed").
  A number in words ("two or three ships") is not a figure of the game and is allowed.
- **Plain.** Imperative, one thing at a time, the control named as it is on the screen. No "simply", no praise.
- **Nothing about the manual's unwritten pages.** A guide's `more` may name only a page with content
  (`MANUAL_CONTENT`); a test fails otherwise. Today that allows `admirals`, `air` and `detection`.

### 4.7 Leaving, taking up again, repeating

Kept in the browser under `kantai-kessen.guides`, beside `kantai-kessen.hints` and `kantai-kessen.notes`, read
through a zod schema (a bad value is treated as none), and never in a save:

```ts
interface GuidesKept {
  /** Guides finished, ever, in any war. */
  done: GuideId[]
  /** The guide in hand. */
  active?: GuideId
  /** Whether the panel is open, or folded to its tab. */
  shown: boolean
  /** Where each guide begun was left. */
  places: Partial<Record<GuideId, Place>>
}
interface Place {
  /** The war it was begun in: scenario, side and start time, which the view has. */
  war: string
  /** The current step's id, and the ids of steps ticked or skipped. */
  step: string
  ticked: string[]
  /** Each subject bound: its id and what tells it apart. */
  bound: Partial<Record<SubjectName, { id: number | string; tell: string }>>
  baseline: { maxId: number; time: number; speed?: number; at?: Position }
}
```

- **Hide** folds the panel to its tab. The guide is still in hand (4.3, rule 8).
- **Stop guide** puts it down: the panel goes to the list, the guide's row says "Step 4 of 9" with "Go on".
- **Go on** takes it up at the first step not ticked, after the subjects are checked (rule 7).
- **Start again** clears its place. A finished guide keeps its "Done" mark when started again.
- **Closing the list** with no guide in hand removes the panel and gives the card its height back.
- The place is kept by step `id`, so a guide that gains or loses a step between versions takes up at the first of
  its present steps not in `ticked`; a place naming a step that no longer exists is cleared.

### 4.8 Constants

All of the interface; none in `src/sim/`. In `src/ui/help/guides/constants.ts`.

| Constant | Value | Kind |
| --- | --- | --- |
| `GUIDE_WIDTH_PX` | 380 | the card's width (`.panel.framed`, `app.css:3292`) |
| `GUIDE_HEIGHT_PX` | 260 | judgement: head, pips, three rows, the state line and the foot (5.2); to be fitted in the mockup |
| `GUIDE_TAB_PX` | 30 | judgement |
| `MARK_RADIUS_PX` | 20 | judgement: clear of a force's marker and inside its name |
| `EDGE_INSET_PX` | 24 | judgement |
| `PULSE_MS` | 3,600 | in use (`showMe.ts`): three pulses of 1.2 s |
| `NAME_MOST` | 28 | judgement: a subject's name in a step's words, so a long one can't push the words past their room |
| `STEP_BEAT_MS` | 900 | judgement: long enough to see a tick, short enough not to wait on |
| `STEP_TITLE_MOST` | 32 | judgement: one line at the panel's width |
| `STEP_WORDS_MOST` | 260 | judgement: four lines at the panel's width; to be fitted in the mockup |

Read from the simulation, not set here: `ALONGSIDE_NMI` (3, `src/sim/logistics/convoy.ts:26`);
`STRIKE_ORDER_REPORT_SECONDS` (six hours, the user's call of 12 December 2026, `src/sim/air/aim.ts:20`);
`OFF_BASE_NMI` (10, `src/sim/logistics/supply.ts:404`).

## 5. The interface

The panel and the rings on controls are the page's, the same on the globe and the flat chart. The mark on the chart
(5.4) is the only thing the chart draws, and it is built and checked on the globe first.

### 5.1 Where the panel sits

- At the foot of the card's column: `right: 12px`, its bottom edge 12 pixels above the chart's scale (the scale is
  `.chart-scale`, `bottom: 44px`; about 88 pixels from the chart's foot, to be measured), `GUIDE_WIDTH_PX` wide,
  `GUIDE_HEIGHT_PX` high. The sheets end at `right: 404px`, so no sheet is ever under it; the alerts are at the
  other corner; the scale and the pointer's readout stay in sight below it.
- **Its room is kept from the moment the panel is opened until it is closed.** While it is open or folded to its
  tab, `.app` has the class `guiding` and the card's greatest height is shorter by the panel's height and its
  margins (`max-height: calc(100% - 372px)` in place of `calc(100% - 24px)`); the card's body scrolls as it does
  today. "Hide" and "Show" therefore change nothing about the card: a switch never moves what is round it
  (`CLAUDE.md`). Opening and closing the panel does change the card's greatest height, as opening a sheet changes
  what is at the chart's foot.
- **The tab** is the bottom `GUIDE_TAB_PX` of the panel's own box: "Guide · Your first sortie · step 3 of 9" and
  "Show". The panel grows upward from it into room already kept.
- **Nothing in the panel changes size.** Every row has its height whether it has words or not (5.2).
- **Order of layers.** Above the card and the sheets, level with the alerts (`z-index: 3`), under a dialog's
  backdrop. The target plot is placed from its button (`TargetPlot.tsx`) and must keep clear of the panel: a test
  checks their boxes do not meet at 1,440 by 900.
- **A short window.** Where the chart is under 700 pixels high the panel drops its "before" and "after" rows and
  is 220 high. Judgement; the game is for desktops.
- The chart is never resized, the forces list is untouched, and no button is added to the top bar (the bar's
  buttons are the user's call of 5 December 2026).

### 5.2 What the panel shows

**The list** ("Guides"). Head: "Guides" and "Close". One row a guide, two short lines: its title, with its state at
the right ("Done", "Step 4 of 9", "Waits for a report of ships", "Begun in another war", or nothing); under it its
`what`. One button a row, always in the same place: "Start", "Go on" or "Start again". Six guides fill the panel.

**A step.** Seven rows, each of fixed height:

1. Head: the guide's title; "Step 3 of 9"; "All guides"; "Hide".
2. Pips: one a step, brass when ticked.
3. Before: the last step ticked, on one line, dimmed, with a tick. Empty on the first step.
4. Now: the step's title in bold and its words, up to four lines.
5. The state line, two lines of room: a need's line, the live line, "Already so.", or nothing.
6. After: the next step's title, dimmed. Empty on the last step.
7. Foot: "Take me there" at the left; beside it the place for "Next", which is there only when the step is "Already
   so" and whose room is kept; "Skip step" and "Stop guide" at the right.

**The end.** In the "Now" row: the guide's `after` words. In the foot: "Start: {the next guide's title}" in the
place of "Take me there", and "All guides". No fanfare.

**Said aloud.** The panel is `aside aria-label="Guide"`. The "Now" row and the state line are a polite live region,
so a screen reader hears each new step. The panel never takes the keyboard's focus when a step changes: the player
may be typing in the field it points at.

### 5.3 Pointing at a control

- The current step's control carries `data-guide-highlight` for as long as the step is current and the panel is
  open: it pulses three times as today (`guide-pulse`), then holds a steady brass ring 2 pixels wide, drawn as
  box-shadow outside the control. With motion reduced it is steady from the start. The ring takes no room and
  changes no size.
- The control is found by `[data-guide="name"]` each time the page changes, so a control that appears later (the
  sheet is opened) is ringed when it appears. Of the controls in a step's `point` list the last one showing is
  ringed, so one control is ringed at a time, beside at most one mark on the chart: "press "Orders", then type in
  "Speed (knots)"" rings the function's button until the sheet is open, and the field after.
- **Nothing scrolls, opens or moves by itself.** If the control is not showing, the state line says where it is
  (`where`), and "Take me there" brings it into sight (5.5). A list is scrolled only when the player presses that.
- A ring is never the only sign: the step's words name the control as it is labelled.
- `showMe()` stays for the Field Manual's "Show me" and is not changed in what it does.

### 5.4 Pointing at the chart

The chart takes one more prop, `guideMark`: a task force's id, a base's id, a contact's id, or a position. It draws
the mark itself, in the pass that draws the rings of what is selected (`Chart.tsx:301-308`), through the same
projection and the same glided positions as the markers, so the mark rides with a moving force and is hidden with
it behind the globe's limb.

- **The mark:** a brass ring of `MARK_RADIUS_PX` on the screen at every zoom, 2 pixels wide, with four short ticks
  outside it at the compass points, so it is not mistaken for a range ring or for the selection. It swells and
  settles three times, then holds; steady from the start with motion reduced.
- **Off the chart or behind the globe:** a brass arrowhead `EDGE_INSET_PX` inside the canvas's edge, on the
  bearing from the middle of the view to the subject (on the globe, the great circle's bearing at the middle of the
  view). The arrow keeps clear of the forces list's rail and the card's column. "Take me there" centres the chart
  on the subject (`goTo`), which puts it in the clear middle of the canvas.
- **Globe first:** checked with the subject near the limb, across the date line, zoomed to the whole theatre and
  to the battle view (1,500 pixels a degree and more, where a force is drawn as its ships and the mark goes round
  the force's own position). Then the same on the flat chart.
- Without WebGL the chart says so in place of its terrain (`CLAUDE.md`); the mark is drawn on the 2D canvas with
  the markers and needs nothing more.

### 5.5 "Take me there"

One button, PuzzleRecord's words, always in the same place and always live. It does the current step's `reach`,
then pulses the ring again. A reach is one of:

- open the forces list, if it is folded, and bring a group into sight;
- select a subject (`select`) and centre the chart on it (`goTo`);
- open a function's sheet (`setSheet`), or for a lone ship her "Orders" tab;
- open a tab that lives inside a component (a base's, the orders', a ship's): the component listens for the
  request through a small context (`GuideUi`); what is showing afterwards is read by the screen conditions, so the
  component reports nothing;
- centre the chart on a place.

It uses App's own setters and never clicks a control, so it cannot give an order. It does not touch the clock.
On the first step of a guide that wants a port it centres the chart on the quiet port (4.1) and rings it.

### 5.6 The ways in

None opens a guide unasked (help.md: "Nothing starts by itself").

- **The New War form:** a key "Guides" beside "What if", made the same way (`WhatIfToggle`): a key with a box,
  ticked in brass when on, the same size either way. Off each time the form opens. On, the war opens as always
  (stopped, whole theatre) with the panel showing its list. The front page's own "New war" has the same key.
- **The Field Manual's window:** a button "Guides" at its head. It folds the manual to its tab and opens the list.
  This is a button on the window, not a page: no page of the manual is written, changed or relied on.
- **Settings:** a button "Guides" under "Hints".
- **Staff notes** (call 5), only with "Hints" on: "Guide me" beside "Read more" on `battle` ("Fight at the conn"),
  `contactSighted` ("Strike a carrier") and `staffOrder` ("Leave it to the staff"). It opens the list with that
  guide's row lit; the player presses "Start" or does not. Each note still comes once ever.
- **When a guide ends:** the next is offered by name in the panel.

No key is added (`GAME_KEYS` is unchanged). Escape closes sheets and dialogs as today and leaves the panel alone.

## 6. The guides

### 6.1 The six, in order

| | Guide | What it says of itself | Steps | Can begin | Here |
| --- | --- | --- | --- | --- | --- |
| 1 | Your first sortie | Take ships out of a port, send them to sea and bring them home. | 9 | at once, in every opening | in full, 6.2 |
| 2 | Leave it to the staff | See what your staff runs, give it the fleet, and take one force back. | 5 | at once | outlined, 6.5 |
| 3 | Fly a search | Send aircraft out to look for the enemy, and read what they report. | 5 | at once, in every opening | in full, 6.3 |
| 4 | Strike a carrier | Send a strike at ships a search has found, and count what comes back. | 8 | when a report is in reach | in full, 6.4 |
| 5 | Fight at the conn | Take a ship's conn in a surface action, and give it back. | 7 | when a force of yours is in action | outlined, 6.5 |
| 6 | Land troops | Carry troops to an enemy base and put them ashore. | 7 | with troops and ships at a base | outlined, 6.5 |

The order is the order a war asks for them: move ships; know what moves without you; find the enemy; strike; fight;
land. Each ends by offering the next. None must be done before another: the list lets any be started.

How the steps below are set out. **Words** are the step's exact words, tokens and all; a quoted control stands for
its label in the registry. **Points at** is what is ringed. **Take me there** is the step's reach. **Needs** is what
must hold, with the line said while it does not. **Done when** is the condition of 4.3. **If not** is what happens
when the player does something else or the war moves on, beyond the table of 4.4, which holds for every step.

### 6.2 Your first sortie (`firstSortie`)

Subjects: `base`, chosen in step 1; `force`, made in step 3. It needs a base of the player's with a ship fit to
sail, which every opening has.

**1. Choose a port** (`port`)
- Words: "Ships in port stay there until you send them out. In the forces list, under {control:forces-ports},
  choose a base with ships in it; or click a base on the chart."
- Points at: `forces-ports`; on the chart, the quiet port (4.1).
- Take me there: opens the forces list at "Ships in port" and centres the chart on the quiet port.
- Needs: nothing.
- Done when: `baseChosen`. Binds `base`.
- State line, until then: "A quiet port is best for this: "Take me there" shows the one furthest from the enemy."
- If not: a base with nothing fit to sail, or an enemy's: "{name} has no ship that can sail: choose another." A
  task force selected: nothing; the step waits.

**2. Tick the ships to sail** (`tick`)
- Words: "On {base}'s card, under {control:base-tab-ships}, tick two or three ships: destroyers or a cruiser will
  do. A ship laid up can't be ticked."
- Points at: `base-ships`.
- Take me there: selects {base} and opens its "Ships" tab.
- Needs: `controlShown` of `base-ships` ("{base}'s card is closed.").
- Done when: `controlEnabled` of `base-form`.
- If not: one ship ticked, or twenty, or a carrier: all one to the guide. One ship makes a task force of one, whose
  card is her own; steps 5 and 9 allow for it.

**3. Form the task force** (`form`)
- Words: "Change its name if you like, then press {control:base-form}. The ships put to sea as a task force, and
  its card opens. It lies stopped off {base} until it is told where to go."
- Points at: `base-form`.
- Take me there: as step 2.
- Needs: `controlShown` of `base-form` ("{base}'s card is closed.").
- Done when: `forceFormed`. Binds `force`.
- If not: refused, the alert says why in the simulation's words ("A ship that is laid up cannot sail."). A force
  formed at another base still counts: the guide is about the force from here on, and {base} is where it will be
  sent home to.

**4. Send it to sea** (`route`)
- Words: "With {force} selected, right-click the open sea a short way off: on a trackpad, click with two fingers.
  The card then says how far it is to go and when it arrives."
- Points at: {force} on the chart.
- Take me there: selects {force} and centres the chart on it.
- Needs: {force} selected ("{force} is not selected.").
- Done when: `routeSet`.
- If not: a right-click on land is refused ("There is no way there by sea."). A left-click on the sea clears the
  selection; the need's line says so.

**5. Set its speed** (`speed`)
- Words: "{force} will go at {speed} knots unless told otherwise. Press {control:function-orders} on the card, type
  another figure in {control:orders-speed} and press Enter. A faster force burns more oil."
- Points at: `function-orders`, or for a lone ship `ship-tab-orders`; then `orders-speed` once it shows.
- Take me there: selects {force} and opens "Orders".
- Needs: {force} selected.
- Done when: `speedChanged`.
- If not: this step can be skipped, and the force goes at the speed it was formed with.

**6. Start the clock** (`clock`)
- Words: "Nothing moves while the clock is stopped. In the top bar press {control:clock-speed-60}, or
  {key:pause}, and watch {force} draw away from {base}."
- Points at: `clock-speed-60`, while the clock is stopped; {force} on the chart otherwise.
- Take me there: centres the chart on {force}.
- Needs: `routeSet` ("{force} has no destination now: right-click the sea to give it one.").
- Done when: `all` of `clockRunning` and `forceAway`.
- Live line: "{force} is {n} nautical miles from {base}."
- If not: a report stops the clock: the line of 4.4. In the December wars this is likely within the hour.

**7. Stop the clock** (`stop`)
- Words: "Stop it whenever you want to think: press {control:clock-stop}, or {key:pause} again. Orders can be given
  while it is stopped. Some reports stop it for you; {control:alert-settings} in the top bar says which."
- Points at: `clock-stop`.
- Take me there: nothing to open; it pulses the ring.
- Needs: nothing.
- Done when: `clockStopped`.
- If not: a report has stopped it already: "Already so.", and "Next".

**8. Turn for home** (`home`)
- Words: "Select {force} and right-click {base} itself on the chart. A right-click on a base of yours sends the
  force to it. Then start the clock again."
- Points at: {base} on the chart.
- Take me there: selects {force} and centres the chart on {base}.
- Needs: {force} selected.
- Done when: `forceHomeward`.
- If not: any base of the player's will do. "Return to base" under "Orders" also counts, and then the staff brings
  the force in and step 9 ticks by itself.

**9. Enter port** (`enter`)
- Words: "Within {figure:alongsideNmi} nautical miles of the base, the card offers {control:force-enter-port}.
  Press it: the ships go to their berths and take on oil, and the task force is no more until you form another."
- Points at: {force} on the chart; then `force-enter-port` once it shows.
- Take me there: selects {force} and centres the chart on it.
- Needs: `forceHomeward` ("{force} is no longer bound for a base of yours: right-click one.").
- Done when: `forceInPort`.
- Live line: "{force} is {n} nautical miles from the base." With the clock stopped, the line of 4.4.
- If not: {force} is sunk or disabled on the way: back to step 1, with the line of 4.4.

After: "That is a sortie: ships formed into a task force, sent out, brought home and oiled.
{control:orders-return}, under "Orders", does the last two steps by itself. Every task force in the list takes the
same orders." Next: "Leave it to the staff".

### 6.3 Fly a search (`flySearch`)

Subjects: `home`, chosen in step 1; `flight`, the search ordered in step 3. It needs a carrier at sea or a base with
aircraft that can search; every opening has a carrier force at sea on each side. In the list, where it can't begin:
"Waits for a carrier at sea, or a base, with aircraft ready that can search."

**1. Choose who searches** (`who`)
- Words: "Aircraft see the enemy long before ships do. Select a carrier task force of yours: the forces list has
  them under {control:forces-group-carrier}. A base with patrol aircraft will do as well."
- Points at: `forces-group-carrier`.
- Take me there: opens the forces list at "Carrier forces".
- Needs: nothing.
- Done when: `homeChosen`, for a search. Binds `home`.
- If not: what is selected can't search: its squadrons' own reason from the view ("She is in port."), or "{name}
  has no aircraft ready that can search."

**2. Open the search order** (`open`)
- Words: "Press {control:function-airOperations} on the card (on a base, the tab of that name). It lists each
  squadron, with how many aircraft are ready and how many are in the air. Under "Orders" choose
  {control:air-tab-search}."
- Points at: `function-airOperations`, or on a base `base-tab-air`; then `air-tab-search` once it shows.
- Take me there: selects {home}, opens "Air operations" and its "Search" order.
- Needs: {home} selected ("{home} is not selected.").
- Done when: `controlShown` of `air-order-search`.

**3. Order the search** (`order`)
- Words: "A search is a fan: one aircraft to a line, out to the range, between two bearings taken clockwise. A few
  aircraft all round leave wide gaps. Send more, or narrow the fan toward where the enemy may be; then press
  {control:air-order-search}."
- Points at: `air-order-search`.
- Take me there: as step 2.
- Needs: `controlShown` of `air-order-search` ("The search order is closed.").
- Done when: `searchOrdered`. Binds `flight`.
- State line, where the staff runs {home}'s air operations: "The staff also flies {home}'s aircraft and may want
  the same ones: {control:air-staff} says who runs them."
- If not: refused, in the simulation's words ("The search is further than they can fly and return."). The guide
  says nothing of where the enemy is (3.4).

**4. See them off** (`off`)
- Words: "Nothing has left yet. The aircraft are fuelled, brought up and warmed up, and a carrier turns into the
  wind to fly them off. Start the clock and watch {control:air-flights} on the sheet, and the fan on the chart."
- Points at: `clock-speed-60`, while the clock is stopped; `air-flights` otherwise.
- Take me there: as step 2.
- Needs: nothing.
- Done when: `flightAloft`.
- Live line: the flight's phase in the screen's own words (`PHASE_LABELS`, `src/ui/panels/airLabels.ts:62`):
  "{squadron}: fuelling and arming."
- If not: it is night at a carrier: the line of 4.4. The search is cancelled: back to step 3.

**5. Read what they report** (`report`)
- Words: "Choose a faster clock: {control:clock-speed-600}. What an aircraft sights comes as an alert and as a
  contact on the chart, with as much as its crew could make out. A search that finds nothing has told you where the
  enemy is not."
- Points at: `clock-speed-600`.
- Take me there: centres the chart on {home}.
- Needs: nothing.
- Done when: `searchReported`.
- Live line: "Out {reached} of {range} nautical miles." from the search in the view; then "Coming home."
- If not: a report stops the clock: the line of 4.4. The aircraft are lost: the step is done all the same, since
  the search is gone from the view; the game's own messages say what became of them.

After: "A search flies once. Order another when you want one, or hand {home}'s aircraft to the staff with
{control:air-staff}: it flies searches and fighter patrols, and strikes what it finds." More: the manual's `air`
page, which is written. Next: "Strike a carrier".

### 6.4 Strike a carrier (`strikeCarrier`)

Subjects: `contact`, found in step 1; `home`, chosen in step 2; `flight`, the strike ordered in step 6. Its first
step waits for the war. In the list until then: "Waits for a report of ships within reach of your aircraft." It
takes any report of ships the strike form would take (call 4); its first step says a carrier is the prize.

**1. Find something to strike** (`report`)
- Words: "A strike goes at a report of ships: one inside your aircraft's radius, and no more than
  {figure:reportHours} hours old unless the ships are still in sight. A carrier is the prize; any ships will teach
  this. With no report, search, and close the range."
- Points at: the contact on the chart, once there is one.
- Take me there: centres the chart on the contact, once there is one.
- Needs: nothing.
- Done when: `contactInReach`. Binds `contact`.
- Live line: "No report within reach of any of your aircraft yet. This step waits; the panel can be hidden."
- If not: nothing to do wrong. The player may fly "Fly a search" meanwhile: this guide is set aside and taken up
  from the list.

**2. Choose who flies it** (`who`)
- Words: "Select the carrier task force, or the base, that will strike {contact}: one with bombers ready and
  {contact} inside their radius."
- Points at: on the chart, the nearest task force or base of the player's that can reach {contact}; and its row.
- Take me there: opens the forces list and centres the chart on that force or base.
- Needs: nothing.
- Done when: `homeChosen`, for a strike on {contact}. Binds `home`.
- If not: what is selected can't: "{name}'s aircraft can't reach {contact}.", or its squadrons' own reason.

**3. Open the strike order** (`open`)
- Words: "Press {control:function-airOperations} on the card (on a base, the tab of that name), and under "Orders"
  choose {control:air-tab-strike}."
- Points at: `function-airOperations`, or on a base `base-tab-air`; then `air-tab-strike` once it shows.
- Take me there: selects {home}, opens "Air operations" and its "Strike" order.
- Needs: {home} selected.
- Done when: `controlShown` of `strike-order`.

**4. Choose the target** (`target`)
- Words: "Press {control:strike-choose-target}. The plot shows every report round {home}; what is inside the ring
  is in reach. Click {contact} or another in reach. The cross on its track is where it should be when the strike
  arrives."
- Points at: `strike-choose-target`; then `plot-targets` once the plot is open.
- Take me there: as step 3.
- Needs: `controlShown` of `strike-choose-target` ("The strike order is closed.").
- Done when: `controlFilled` of `strike-target`.
- If not: another target chosen: the guide goes on with it; {contact} in later words is the one first found, and
  only step 1's and step 2's words use it.

**5. Say how many go** (`send`)
- Words: "Type a number under {control:strike-send} for each squadron that is to go, or press
  {control:strike-fill}. Bombers and torpedo aircraft do the damage. Fighters sent with them hold off the enemy's;
  fighters kept back guard your own deck."
- Points at: `strike-send`.
- Take me there: as step 3.
- Needs: `controlFilled` of `strike-target` ("No target is chosen now.").
- Done when: `controlEnabled` of `strike-order`.

**6. Order the strike** (`order`)
- Words: "Press {control:strike-order}. The aircraft are armed and brought up on deck, and a large strike leaves in
  more than one deckload. To think again, cancel it on its line under {control:air-flights}."
- Points at: `strike-order`.
- Take me there: as step 3.
- Needs: `controlShown` of `strike-order`.
- Done when: `strikeOrdered`. Binds `flight`.
- If not: refused, in the simulation's words ("The last report of them is too old to send a strike on.", "The
  target is beyond their radius."). "Hold armed" pressed in place of the order: the strike waits on deck, and the
  step with it; the state line says "Held armed. "Order strike" sends it."

**7. Watch it go in** (`watch`)
- Words: "Start the clock. The strike takes off, forms up and flies to where the enemy should be by then. An old
  report or a change of course can leave it over empty sea. "Watch", on its line under {control:air-flights},
  follows it."
- Points at: `clock-speed-60`, while the clock is stopped; `air-flights` otherwise.
- Take me there: as step 3.
- Needs: nothing.
- Done when: `strikeStruck`.
- Live line: the flight's phase in the screen's own words, and "{n} nautical miles to run." from its place and its
  target's in the view.
- If not: night at a carrier: the line of 4.4. Cancelled or recalled: back to step 6. The enemy's own strike
  arrives first: the game's alerts say so, and the guide waits.

**8. Count what comes back** (`back`)
- Words: "The attack is reported as an alert: what was hit and what was lost. The aircraft fly home, land, and can
  be armed again. Until they do, {home} has only the aircraft you kept."
- Points at: `air-flights`.
- Take me there: as step 3.
- Needs: nothing.
- Done when: `flightGone`.
- If not: none come back: the step is done all the same.

After: "That is a strike: a report, a target, a deckload and a wait. The enemy does the same to you: fighters in
the air and a clear deck are the defence. With {control:air-staff} on, the staff does all of it." More: the
manual's `air` page. Next: "Fight at the conn".

Step 8's words are to be read again against `carrier-results` when it is merged, since that branch changes what a
strike's report says.

### 6.5 The three outlined

Their steps and conditions are settled here; their exact words are written when what they point at is merged
(step 6 to 8 of section 9), by the same rules and to the same tests.

**Leave it to the staff** (`staff`). Subject: `force`, found in step 3. Written against `bases-build`.
1. *Find the staff's switches.* Points at `forces-staff`, at the foot of the forces list. Done: `controlInView` of
   `staff-operations`.
2. *Give it the fleet.* Says what each switch hands over and what "Fleet operations" off means: warships stay in
   port until sent. Points at `staff-operations`. Done: `staffHas` (`view.staff.operations` is true).
3. *Watch it work.* The clock; "The staff's plans" (`staff-plans`). Done: `staffForce`: a task force of the side
   with `staff` set and an id above the baseline. Binds `force`. This step waits, perhaps a day of the war.
4. *Take one back.* Points at {force}, then `orders-take-command`. Done: `forceMine`: the bound force's `staff` is
   unset.
5. *Choose how you will play.* On, the staff fights the war and the player takes what they like; off, nothing
   sails unasked. The one `said` step.

**Fight at the conn** (`conn`). Subjects: `force`, `ship`. In the list: "Waits for a task force of yours in action."
1. *Go to the action.* Waits. Done: `forceEngaged`: a force of the side is `engaged`. Binds `force`.
2. *Open the battle view.* Points at "Battle view" in the force's battle orders. Done: `battleView`: the chart's
   scale is at or above `BATTLE_SCALE` (`src/ui/chart/battle.ts:16`) over {force}.
3. *Give the force its orders.* Course, battle speed, target; "Fight on its own" off. Done: `battleOrdersGiven`:
   the force's `orders` in the view differ from the baseline's.
4. *Take a ship's conn.* Points at a ship of the force, then "Take the conn" (`ShipPanel.tsx:130`). Done:
   `shipConned`. Binds `ship`.
5. *Steer her.* Done: `helmChanged`: her ordered course or speed differs from the baseline's.
6. *Fire torpedoes when they bear.* Can be skipped. Done: `torpedoesAway`.
7. *Give her back.* "Release the conn" (`ShipPanel.tsx:157`). Done: `connReleased`.
If the action ends first, the guide says "The action is over." and goes back to step 1 to wait for another.

**Land troops** (`landTroops`). Subjects: `base`, `force`, and the enemy base as a second `base`. Written against
`bases-build`, whose landings, unloading and "Bombard" this guide must match. In the list: "Waits for a base of
yours with troops and ships to carry them."
1. *Choose a base with troops and transports.* Done: `baseChosen`, with troops in its garrison and room for them
   in its ships. Binds `base`.
2. *Tick the transports and an escort, and load the troops.* Done: `controlEnabled` of `base-form` with troops
   chosen (`controlFilled` of the loading's troops).
3. *Form the force.* Done: `forceFormed`, with `troops` aboard. Binds `force`.
4. *Send it to the enemy's base.* Done: `routeToEnemy`: its route ends within `OFF_BASE_NMI` of a base not the
   side's. Binds that base.
5. *Run in, and land.* Points at "Land troops at …" (`TaskForceLogistics.tsx`). Done: `landingBegun`.
6. *Stand by the landing.* What the ships can do for the men ashore. Can be skipped.
7. *See it through.* Done: `baseTaken`, or `landingOver` with other closing words.

## 7. What should be mended so that no guide is needed

Eleven mends, ranked by how much each would help a new player: how early it is met, how badly it stops them, and
how many players it stops. Each is Claude's proposal, none is approved, and each is its own small job, apart from
the guides. "Lost" numbers are those of 3.2. The ranking is a reading of the screens, not a measurement (11).

**1. Who runs the fleet is asked as the war begins, and stays in sight.** The New War form shows "Left to the
staff" with its three switches as the war will open (Convoys and Submarine patrols on, Fleet operations off) and a
line under each ("Fleet operations: the staff sends the fleet out on landings, raids and intercepts. Off, warships
stay in port until you send them."). In the war, the same block is pinned to the foot of the forces list's column
and does not scroll away under the rows above it. *Mends lost 2, the largest.* It decides whether a new player's war
moves at all, and today it cannot be seen without scrolling. *Takes out:* most of "Leave it to the staff".
*Touches:* the New War form, `StaffSettings.tsx`, the list's foot; `SetStaff` as it is. It is on the theatre staff's
ground (8). It does not change what the switches open as; whether "Fleet operations" should open on is the staff
design's question.

**2. A "Set destination" button on the card.** Beside the line that says where a force is bound. Pressed, it stays
lit, the pointer over the chart becomes a cross, and the next click sets the destination (the base, if on one);
Escape or a second press gives it up. The right-click stays. *Mends lost 3:* the first thing a player must do with a
ship is today an unlabelled right-click, on a laptop a two-finger click. *Takes out:* the trackpad sentence of the
first sortie's step 4, and lets steps 4 and 8 ring a button. *Touches:* `TaskForcePanel.tsx`, `App.tsx`,
`Chart.tsx`'s click. The button is there whether or not a destination is set, so nothing moves.

**3. The clock says it is stopped, and every report that stops it says how to go on.** Until the first message the
strip reads "The clock is stopped. Choose a speed in the top bar, or press Space, to begin." in place of "Nothing
yet.", the key's name from `GAME_KEYS`. And every alert whose action is to stop the clock carries "Resume" in the
same place, as only "contact sighted" does today. *Mends lost 1 and 4.* *Takes out:* one of the first sortie's two
clock steps. *Touches:* `MessageLog.tsx`, `Alerts.tsx:140`. A small job.

**4. "Awaiting orders".** A task force of the player's that is at sea with no destination, mission or patrol, is
not the staff's and is not in action carries a small mark in the forces list and on the chart, and the list's head has
the count as a filter ("Awaiting orders 3"). The mark's room is kept in every row. *Mends lost 1* for the whole war,
not only the first hour: it answers "what wants me now?". *Takes out:* nothing from the guides; it is what a player
uses when the guides are done. *Touches:* `ForcesTree.tsx`, the chart's markers (globe first), one function of the
view.

**5. Words under the card's six function buttons.** "Orders", "Air", "Deck", "Ships", "Supply", "Conditions", small,
under the icons. The bar's buttons stay icons alone: that is the user's call of 5 December 2026. I did not find the
card's icons marked as the user's call; if they are, this mend falls. *Mends* the first minute of every player: the
six buttons are where every order begins. *Takes out:* "the second of the six buttons" from any guide's words.

**6. A contact's card offers what can be done about it.** Today it only informs (`ContactPanel.tsx`). Add "Strike",
which opens the nearest carrier force or base that can reach it on "Air operations", "Strike", with the target
chosen, and is disabled with its reason where none can; and "Intercept", for the task force that was selected
before. *Takes out:* steps 2 to 4 of "Strike a carrier". *Touches:* `ContactPanel.tsx`, `App.tsx`, the strike
form's state.

**7. A flight that is waiting says why.** In "Flights": "waits for first light", "waits for the deck", in place of
a bare "fuelling and arming" that lasts all night. *Mends lost 7.* *Takes out:* the night line of 4.4. *Touches:*
`FlightView` gains a reason (the view only; the state is unchanged), `AirOperations.tsx`.

**8. A search is drawn as it is typed.** The fan follows the form's four fields on the chart before the order is
given, dashed, and its two edges can be dragged. *Mends lost 7.* *Takes out:* most of the words of "Fly a search",
step 3. *Touches:* the chart (globe first), `AirOperations.tsx`. The largest job here.

**9. A right-click on a base of the player's own means "go in".** It gives the mission "Return to base", which
enters port by itself, and not a bare route that leaves the force lying off. *Mends lost 6.* *Takes out:* the first
sortie's last step. *Touches:* `App.tsx:498-502`. To be agreed with `bases-build`, where entering port with cargo
unloads first, and with the staff's design, since that mission is the staff's to carry out until "Take command".

**10. A force taken off its orders says so, with a way back.** When an order of the player's ends a mission or a
landing that was on record, the strip says "{force} is off its landing at {base}: it is yours." with "Put it back"
while the line shows. *Mends lost 5.* *Touches:* `command.ts` (a way to give such a mission back), the strip. On
`bases-build`'s ground, and the hardest of the small ones.

**11. No "Read more" that leads to an unwritten page.** A staff note's "Read more" and a tooltip's "More in the
Field Manual" show only where `MANUAL_CONTENT` has the page. *Mends lost 8.* It writes no page and changes none.
A few lines and a test.

With mends 1, 2, 3 and 9 made, "Your first sortie" is six steps and "Leave it to the staff" is two. That is the
case for call 6.

## 8. Seams, and which rule wins

- **`doc/help.md`.** Its rules win over everything here: nothing starts by itself, nothing in help stops the clock,
  figures are never typed, "Hints" is the one switch. This design fills in its item 3 and differs from it in two
  things, both for the user (calls 3 and 4): the game checks the steps, and there is a sixth guide. With "Hints"
  off the guides are still reached from the New War form, the manual's window and Settings; only the staff notes'
  "Guide me" goes, with the notes.
- **The Field Manual** (parked). One button on its window; no page written, changed or needed. A guide's `more`
  may name only a written page (a test). `showMe` is kept as it is. If the manual's pages are taken up again, their
  "Show me" names join the same registry.
- **`doc/interface.md`.** The user's calls there stand: the bar's buttons are icons alone and gain none; the chart
  is the same size whatever is open; the card's frame is as it is. The guide's panel is not a `PanelFrame` (it has
  no tiles or tabs) but wears the same theme. The one thing it changes is the card's greatest height while a guide
  is in hand (5.1).
- **`CLAUDE.md`, "A switch never moves what is round it".** It wins over any wish to show more: the panel is one
  size, every row keeps its room, "Hide" and "Show" move nothing, rings are box-shadow, and nothing scrolls unless
  the player presses "Take me there".
- **`CLAUDE.md`, the view.** A guide sees the war only through the side's view and what the page shows, and gives
  no order. It never reads the state, so it can't point at what the side has not seen.
- **The theatre staff** (`staff-build` at `dea11b77`; its screens as merged into `bases-build`). The staff's design
  owns the switches, "The staff's plans", missions and "Take command": their names and what they do. A guide
  follows them, and a rename breaks the guide's test, not the player. Mend 1 and mend 9 are on its ground and are
  its owner's to accept. The scenario's opening orders (`opening`, `bases-build`'s `src/sim/war/scenario.ts`) are
  why a guide never suggests a task force to take over: it asks the player to form a new one.
- **Bases and landings** (`bases-build` at `ae3f6437`). "Enter port" with cargo aboard answers "Order given:
  unloading first" there; the first sortie's force has none, and `forceInPort` looks at the result, so it holds
  either way. "Land troops" is written after that branch is merged, against its screens.
- **Damage and carrier results** (`damage-build` at `dbc527b8`, `carrier-results` at `7a87f68a`). They change what
  becomes of ships and what a strike reports. The guides' words stay general ("what was hit and what was lost");
  step 8 of "Strike a carrier" is read again on merge. A guide's force that is disabled is a subject in trouble
  (4.4), not a special case.
- **Alerts.** Untouched. They sit over the same corner as before and take the eye before the guide does.
- **Keys.** None added; `GAME_KEYS` and its test are as they are.
- **Saves and the worker.** Nothing of a guide is in a save or crosses to the worker.

## 9. Build steps

Nothing here is approved. Each step leaves the game working and its tests passing.

**Before any step: a mockup** of the panel in its place (5.1, 5.2), on the globe at 1,440 by 900 with a task
force's card and a sheet open, and again with a base's tall card, in `mockups/`, for the user's answer to call 2.

1. **"Your first sortie", whole, and nothing else.** The registry with the names that guide needs (under
   twenty, the clock's seven speeds among them) and the controls drawing their labels from it; the engine with the
   dozen conditions it uses; the
   panel (list and step); "Take me there"; the place kept in the browser; the "Guides" key in the New War form and
   the button on the manual's window. The chart is pointed at by "Take me there" alone (it selects and centres, and
   the selection's own ring shows the force); there is no mark yet. Tests 1 to 7 of section 10 and one browser
   spec. *Worth having alone:* it is the guide every new player needs, and it proves every part of the mechanism.
2. **The chart's mark** (5.4), on the globe and then the flat chart, with the arrow at the edge. The first sortie's
   steps 1, 4, 8 and 9 use it.
3. **"Fly a search".** Four more conditions, the live line, the night line, `GuideUi` for the orders' tabs.
4. **"Strike a carrier".** The waiting first step, "Waits for …" in the list, `data-filled` on the target, the
   browser spec on an air bench's state.
5. **The other ways in:** Settings; and, if call 5 allows, "Guide me" on the three staff notes.
6. **"Leave it to the staff"**, after the staff's screens are on main. Fable writes its words first.
7. **"Fight at the conn".** Fable writes its words first.
8. **"Land troops"**, after `bases-build` is on main. Fable writes its words first.

The mends of section 7 are not steps of this build. If call 6 goes as recommended, mends 1 to 4 come before step 1
and the first sortie's words are revised to the mended screens before it is built.

**Which model.** Proposed, for the user's approval before any work (`CLAUDE.md`): the mockup, the words of the
three outlined guides, and the check of each step's result on the globe are Fable's; every build step above, and
each mend, is an Opus sub-session's, from this document and the repository.

## 10. Tests

Unit tests and data checks (Vitest). Each checks a rule every guide or control must follow, never a list of them.

1. **Every name is on a control.** Each `ControlName` is put on something in `src/ui/**/*.tsx` (`control('name')`
   or `guide="name"`), and no `data-guide` in the source names one outside the registry. This is today's
   `help.test.ts` check turned to the registry.
2. **Every label is drawn from the registry.** The file that puts a name on a control also reads that name's
   label from `CONTROLS`. A control renamed in the registry renames the guide's words with it; a control whose
   words are typed beside it fails.
3. **Every guide is well made.** Ids are unique and the registry is in name order; three to ten steps; titles and
   words within `STEP_TITLE_MOST` and `STEP_WORDS_MOST` with every token at its longest (a name at `NAME_MOST`);
   every token is known; no digit outside a token; every control in a token, a `point` or a need is a
   `ControlName`; a step that uses a subject comes after the step that binds it; a step that binds can't be
   skipped; at most one `said` step; `more` is a written page; `next` is a guide.
4. **Each war condition**, on small hand-made views: once holding, once not.
5. **The engine:** order; done stays done; the beat; "Already so"; a need failing and mending; a lost subject
   sends the guide back to its binder and unticks what followed; a loaded save is noticed; skip; hidden goes on
   checking; the war's end.
6. **The walk.** For each guide written in full and each of the four openings, with no browser: make the war,
   take the side's view, and play a scripted player through `src/sim/command.ts` alone (`FormTaskForce`,
   `SetRoute`, `SetSpeed`, run the war on, `SetRoute` to the base, `EnterPort`; `OrderSearch`; `OrderStrike`), the
   page's part (what is selected, the clock) given as plain values and the screen conditions taken as met. Each
   step's condition must be false before its order and true after, in order, and the guide must end. "Strike a
   carrier" is walked on an air bench's state, since no opening promises a report. A change to the simulation or the
   view that breaks a guide fails here, in seconds, with the step named.
7. **The place kept:** its schema; a bad value read as none; a place survives a guide gaining a step and is
   cleared when its step is gone.

Browser tests (Playwright, 1,440 by 900).

8. **One spec a guide**, done by the real controls, each found by its `data-guide`: at every step the ringed
   element is the step's control, is in sight, and carries the registry's label; the panel's box is the same at
   every step; "Hide" and "Show" leave the card's box and the sheet's where they were; the panel meets neither the
   alerts, the sheet nor the target plot. The first sortie is run on the Allies' war after Midway; the search on
   the same; the strike on an air bench's state loaded with `loadWar`.
9. **The chart's mark**, on the globe and on the flat chart: the subject in the middle, near the limb, across the
   date line, off the canvas (the arrow), behind the globe (the arrow), and at the battle view.
10. **"Take me there" gives no order.** Across every press of it in the specs, nothing is sent to the worker but
    what the player's own clicks sent.
11. **Motion reduced:** the ring and the mark are steady.

## 11. What to measure

None of this was measured: nothing was run (the night's rule). Each is for the builder or a later session.

- **Reports that stop the clock in the first day**, for each opening and side, with the staff as it opens: counted
  from a headless war's messages against the alerts as installed. It says how often a guide will be interrupted, and
  whether the New War form should say which war is the quieter. My reading of the files is that both wars after
  Midway are; that is to be shown.
- **How long each guide's waits are.** My arithmetic, to be checked: the first sortie's force draws 3 nautical
  miles clear at 15 knots in 12 minutes of the war, 12 seconds at "1 min a second"; a search of 250 nautical miles
  at an SBD's 132 knots is about four hours out and back, 24 seconds at "10 min a second". If any wait is over a
  minute of the player's time at the speed the step names, the step names a faster one.
- **How often a step is "Already so"** in the walks. It should be the first sortie's step 7 and little else.
- **Whether the quiet port is quiet:** in each opening, how often a small force formed there is attacked within six
  hours of the war, over a handful of seeds.
- **Whether the panel fits:** the longest step at the panel's width; the tallest cards (a base with 46 ships, a lone
  carrier's) at the height left to them.
- **A person.** Whether a new player turns "Guides" on; where they stop; which need lines they meet; whether they
  can then form and move a force in a new war without the panel. The user is the first to try it, and section 3's
  "would be lost" is only a reading until someone does.

## 12. What stays unbuilt

- A practice war, an exercise, or any scenario made for teaching (call 1).
- A tour on first launch, or any guide that opens by itself.
- A guide that gives orders for the player, or a "do it for me" button.
- Anything of a guide in a save, in the worker or in `src/sim/`.
- New pages of the Field Manual, or any change to its pages.
- More guides: oiling at sea and meeting an oiler (which the Japanese carriers need on the first day of the December
  war, and which is the first one to add), submarines, convoys, refits, admirals and fleets, damage control, a raid
  on a base, moving aircraft between fields.
- A mark on one ship in the battle view. "Fight at the conn" points at the ship's panel and the force.
- A hint that fires when the player makes a mistake.
- Sound, speech, other languages, touch.
- Any score, badge or count of guides done beyond the "Done" mark in the list.

## 13. What was read

No page outside the two repositories was opened, so nothing here is sourced from the record. Nothing here is from
memory of the war beyond the plain sense of words like "search" and "strike"; where a guide's words describe what
the simulation does (a carrier flies off by day, a large strike leaves in more than one deckload), the code named
beside it is the authority, and the words are to be checked against the screen when built.

- **Kantai Kessen, main at `5df2087f`** (22 December 2026): `CLAUDE.md`; `doc/README.md`, `doc/help.md`,
  `doc/build-order.md`, `doc/interface.md`, `doc/architecture.md`, `doc/ai.md`; `src/ui/help/` (all of it);
  `src/ui/App.tsx`, `src/ui/app.css`; `src/ui/shell/` (`TopBar`, `ForcesTree`, `MessageLog`, `Alerts`,
  `ChartLayers`, `SettingsDialog`, `StaffSettings`); `src/ui/setup/` (`SetupScreen`, `WarChoice`, `NewWarDialog`);
  `src/ui/panels/` (`TaskForcePanel`, `BasePanel`, `AirOperations`, `TargetPlot`, `strikeTargets.ts`,
  `ContactPanel`, `TaskForceMission`, `TaskForceLogistics`, `BattleOrders`, `PanelFrame`, `ShipList`,
  `airLabels.ts`); `src/ui/symbols/` (`Switch`, `StaffToggle`); `src/ui/chart/Chart.tsx`; `src/sim/command.ts`,
  `src/sim/view.ts`, `src/sim/chartView.ts`, `src/sim/state.ts`; `src/sim/air/` (`flights.ts`, `squadrons.ts`,
  `aim.ts`, `types.ts`); `src/sim/logistics/convoy.ts`; `src/sim/detect/contacts.ts`; `src/worker/`
  (`simWorker.ts`, `alerts.ts`, `protocol.ts`); `src/data/scenarios/`; `e2e/support/loadWar.ts`.
- **`bases-build` at `ae3f6437`** (22 December 2026): `doc/ai.md` ("The first day"), `doc/interface.md` as changed
  there, `src/sim/ai/theatre.ts`, `src/sim/war/scenario.ts`, `src/sim/command.ts`, `src/ui/shell/StaffSettings.tsx`,
  `src/ui/panels/StaffPlans.tsx`, `src/ui/panels/TaskForceMission.tsx`, and its scenario files.
- **`staff-build` at `dea11b77`, `damage-build` at `dbc527b8`, `carrier-results` at `7a87f68a`** (23 December
  2026): their logs and what they change under `src/ui/`.
- **PuzzleRecord at `296c70030`** (22 December 2026), read only: `doc/console/help.md`,
  `src/component/help/GuidePanel.tsx`, `guideProgress.ts`, `guideTargets.ts`, `organiserGuides.test.ts`, and one
  guide's steps under `doc/help/organiser/`.
- **Pictures,** outside the repository and not kept: the eight named in 3.1, left by other jobs' browser tests in
  the night's temp folder, and a log of six-hour runs of the December war left there by another job (its commit
  not recorded), used only for 3.3's remark on submarines off Oahu.

What is uncertain, in one place: every quoted label is read from code, not from a screen; the ranking of the mends
and "would be lost" are readings, not observations; the distances and daylight of 3.3 and the waits of section 11
are arithmetic; whether the card's icons-alone is the user's call (mend 5); whether the staff takes a newly formed
force that has no orders when "Fleet operations" is on (4.4 allows for it); how `carrier-results` words a strike's
report (6.4, step 8); and the panel's place and size, which wait on the mockup.
