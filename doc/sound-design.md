# Sound: design and build brief

23 December 2026. Sound is on the agreed list of work (`doc/build-order.md`, "The work order of 22 December 2026",
last group) and the game has none. **Nothing in this document is approved for building.** It is written so that someone
with only the repository and this file can build it, in steps that each stand alone.

Code read at `5df2087f` (`main`, and this worktree). Sibling branches read, and nothing in them changed: `staff-build`
at `dea11b77`, `bases-build` at `ae3f6437`, `damage-build` at `dbc527b8`, `carrier-results` at `7a87f68a`.

**How figures are marked.** *Sourced*: the page was opened on 23 December 2026 and the figure seen there; the letter in
square brackets is in section 13. *In the code*: read in the repository, with the file. *Worked*: arithmetic on those,
shown. *Judgement*: Claude's, with no source, to be tuned by ear. *From memory*: not opened, and to be checked by
whoever builds before anything depends on it.

**Words used.** A *signal* is the short sound an alert makes. A *mark* is one sound for one event in the world (a salvo,
a hit). A *bed* is a sound that goes on and changes level (the sea, a distant cannonade). The *ear* is the place the
world is heard from. *Earshot* is how far off a kind of sound can still be heard. A *bus* is a group of sounds with one
volume. The clock's speeds are named as the top bar names them: "1 s a second" is 1×, "8 hr a second" is 28,800×.

## 1. The calls that need the user

1. **What is on at first?** A browser plays nothing until the player has clicked or pressed a key [W1][W2], and in this
   design the war itself is silent until it gives cause: the clock opens stopped, the theatre chart makes no sound, and
   the first thing heard is the first alert.
   - **Recommended: sound on, at moderate levels** (alerts 70%, battle 60%, sea and weather 35%), with a button in the
     top bar and the key M to turn it off in one press. The other choice is off until switched on, which most players
     would never find.
2. **Made in code, or recordings?** Section 5 goes through both and lists the recordings opened.
   - **Recommended: all twenty sounds of the first version made in code with Web Audio.** No file to download, no
     licence, the same sound on every machine, and every sound can be shaped to its distance and calibre. No free
     recording was found of the two things most wanted (a heavy naval gun on its own; a formation of radial-engined
     aircraft), and a gun heard from miles off is a low thud that code makes well.
   - Recordings come second, for whichever sounds disappoint your ear on the sound board (step 1 builds it). Twelve
     usable candidates are listed. Most are on Freesound, which gives nothing without an account: **downloading them
     needs your account**, so that step waits for you.
3. **Music?**
   - **Recommended: none, anywhere, in the first version.** The reasons are in section 6. If you ever want it, the
     front page is the only place it would not fight the clock, and two public-domain records are noted there.
4. **Where is the ear?**
   - **Recommended: at the centre of the chart, on the sea.** What you look at is what you hear. The other choice is
     aboard the ship you have the conn of, which is truer to a captain but breaks when the chart is somewhere else.
5. **What happens to sound as the clock runs faster?** Section 4.6 has the table.
   - **Recommended: the world is heard at 1 s, 10 s and 1 min a second, and is silent at 10 min a second and faster.
     Alerts sound at every speed. Nothing is ever played fast or pitched up.** At 1 s a second every gun is heard when
     its sound would reach you; at 10 s each event is heard once and the delay is a tenth; at 1 min a battle is a
     distant cannonade.
6. **Alerts: eight signals, told apart by rhythm, tone and pitch** (section 4.2), and an alert that leaves the clock
   running makes only the first beat of its signal, quieter.
   - **Recommended as listed.** One of the eight is a single stroke of a deep bell for a ship lost, a submarine overdue
     or a base fallen, and nothing else: say if that is more ceremony than you want, and losses go under "Damage".
7. **One set of signals for both sides, or each navy's own alarms and calls?**
   - **Recommended: one set, made for this game, for now.** Each navy's own needs recordings or careful copies of
     calls not yet sourced (the American ones are on record [R1] but not free to use; Japan's were not looked up), and
     can come later without changing anything else.
8. **Does the game make sound while its tab is in the background?**
   - **Recommended: alerts yes, the world no.** A sighting that stops the clock while you read something else is
     exactly when a sound earns its place.
9. **A library, or the browser's own Web Audio?** Your rule elsewhere is to take the standard dependency and not
   hand-roll. Here the standard is the browser's: Web Audio is the platform's own interface. Howler plays files and
   makes no sound of its own [W9]; Tone.js is "a Web Audio framework for making interactive music" [W10], far more than
   twenty short sounds need.
   - **Recommended: no dependency.** If recordings are taken up later, the browser's own decoder plays them.
10. **The button's picture.** The bar's icons are solid silhouettes of the period, and the ship's bell is taken by
    "Alert settings".
    - **Recommended: a hand megaphone (a speaking trumpet), struck through when sound is off**, drawn for your
      approval with step 1.
11. **Who builds.** By `CLAUDE.md`, builds go to Opus on a written brief and the split is approved before work starts:
    all five steps of section 10 would be Opus builds from this document; the tuning of levels and pitches by ear is
    quick back-and-forth, best done by you in a fresh Opus session with the sound board open.

## 2. What sound is for here

- **To call the player.** The theatre is the whole Pacific and the clock runs to eight hours a second. An alert seen
  late is a battle fought without orders. A signal heard while the eyes are on a panel, or on another window, is the
  one thing sound does that the screen cannot.
- **To give battle its weight and its distances.** A flash, then the shells, then the guns that fired them: the order
  the men heard it in, which the chart alone cannot give.
- **To say where you are:** the sea running, the wind, rain; and nothing at all from the height of the theatre chart.
- **Not for** mood, reward or drama. No sting for a sinking, no fanfare for a victory, no voices. The kamikaze design's
  rule holds for every sound: nothing "that makes a show of it" (`doc/kamikaze-design.md`, section 10).

**The whole of it in plain words.** You start a war: silence. You run the clock at four hours a second across the
Pacific: silence. Two rising notes of a pipe: a sighting, and the clock has stopped. You go in close and set it to one
second a second: the sea, a little wind. Your cruisers open fire two miles off: the flashes at once, the guns eleven
seconds later, each salvo a heavy thud with its tail; splashes hiss near you. A strike comes in: the drone of engines
growing, the rattle of anti-aircraft fire as thick as it is drawn, a hit. You stop the clock: everything is still and
silent. You go back out to the theatre and run on: silence, until two strokes of a light bell say a convoy is in.

## 3. What the code has, and lacks

**Has** (all at `5df2087f` unless a branch is named):

- **Alerts, end to end.** The worker posts `{ type: 'alerts', alerts: { message, action }[] }` on the tick an event
  happens, with the action its kind is set to (`src/worker/alerts.ts`): `pause`, `slow` or `show`; a kind set to `log`
  is never posted (`run` in `src/worker/simWorker.ts`). `useSim` keeps the last 30 (`src/ui/sim/useSim.ts`). There are
  54 kinds (`MESSAGE_KINDS`, `src/sim/detect/messages.ts`); `bases-build` adds `bombardment` and `shoreFire`,
  `staff-build` `bombardment`, `damage-build` and `carrier-results` `damageReport`. Each kind has a group and a weight
  (`GROUP_OF`, `WEIGHT_OF`, `src/ui/intel/describe.ts`).
- **The battle as the side sees it** (`BattleView`, `src/sim/view.ts`): every salvo in flight it may see, with where
  and when it was fired, when it lands and its calibre (`ShellView`); splashes, hits and torpedo hits with time,
  place and calibre (`BattleEffect`, `src/sim/state.ts`); enemy ships in sight with `firing`, `burning`, `byRadar`;
  torpedoes; star shell; smoke. Salvoes are in the view only while the side has ships in action: its own at an enemy
  still in sight, the enemy's at its ships from a firer in sight (`battleLight`). Star shell and smoke are there within
  20 nautical miles of those ships (`LIGHT_SHOWN_NMI`).
- **Air attacks as the side sees them** (`AttackView` and its `SectionView`s, `src/sim/air/strikeView.ts`): each
  section's kind, moment, place, hits, near misses and the anti-aircraft fire it flew through; flights and raids with
  position, count and height. The chart turns these into figures (`strikeFigures`, `src/ui/chart/strikes.ts`).
- **The weather over the whole chart**, a grid a degree apart for this hour and the next: wind, rain or fog, cloud,
  storms (`WeatherChart`, `src/sim/chartView.ts`, in the view as `weather` and `weatherNext`).
- **A clock for between views**: the war's time at any moment of the page's (`gameTime`, `src/ui/chart/glide.ts`),
  which the chart already draws shells and splashes by.
- **The patterns to copy:** a setting kept in the browser for every war (`src/ui/save/autosaveSetting.ts`), the one
  kind of switch (`src/ui/symbols/Switch.tsx`), tooltips with a "why" (`src/ui/help/tip.ts`), the list every key must
  be in (`src/ui/help/keys.ts`), the Field Manual's credits (`src/ui/help/manual/Credits.tsx`).
- **In the docs:** "Desktop browsers, English only, no sound" among Claude's calls and "Sound" among the suggestions
  (`doc/README.md`); "No sound in this plan" (`doc/interface.md`, "Chart art"); sound listed as not yet built under
  "The night action".

**Lacks:**

- Any audio code, any audio file, any setting for it.
- The chart's camera outside `Chart.tsx` (it is that component's own state): the ear needs its centre and scale.
- `NIGHT_SCALE` (300 pixels to a degree, where the chart becomes one place and is darkened for its night) is a
  constant private to `Chart.tsx`; sound needs the same number, so it is to be exported, not copied.
- In the view, and wanted only later: how many shells a salvo has; anything for an explosion aboard (a magazine, petrol
  vapour); the guns of an enemy never in sight. Section 12 says what each would allow.

## 4. The mechanisms

### 4.0 Rules that hold everywhere

1. **You hear only what your side's view holds.** Every sound is made from the same `SideView` the chart draws from,
   and for strikes from the same sections. An enemy never sighted is never heard; a ship held by radar alone is
   silent, as she is drawn without her flash (`battle.ts`). Sound can give nothing away, because it is given nothing.
2. **Nothing is told by sound alone.** Every sound has something on the screen that says the same thing (section 4.9),
   and a test holds every sound to naming it.
3. **Sound never touches the war.** No command, no message to the worker, nothing in the state or a save
   (section 7).
4. **Nothing starts by itself** (`doc/help.md`): no sound before the first click or key, none on the front page, none
   while the clock is stopped but the alert that stopped it.
5. **Nothing is played fast.** A faster clock thins what is heard and then silences it; it never raises the pitch of
   anything or shortens a signal.
6. **A failure of sound is silence, never an error.** If the browser has no audio, refuses it, or the code throws,
   the game goes on without it and the button says why.

### 4.1 The twenty sounds of the first version

No more than these. `Seen as` is the thing on screen that tells the same; `Made` is how (all in code; section 4.7).

| # | Name in code | Heard when | Seen as | Bus |
| --- | --- | --- | --- | --- |
| 1 | `actionAlarm` | A surface action begins; coast guns open; a submarine attacks your ships; a landing begins | The alert's card | alerts |
| 2 | `airAlarm` | A raid is detected; ships are attacked from the air | The alert's card | alerts |
| 3 | `attention` | Something waits for your order: a captain's decision, a ship disabled or running dry, fuel, stores, a typhoon | The alert's card, with its choices | alerts |
| 4 | `damage` | A ship is hit, crippled or damaged by weather; a base is bombed; aircraft or small craft are lost | The alert's card | alerts |
| 5 | `loss` | A ship is sunk, a submarine is overdue, a base has fallen | The alert's card | alerts |
| 6 | `report` | Routine: arrivals, repairs finished, a contact lost, a strike landed, an action over | The alert's card | alerts |
| 7 | `sighting` | An enemy force or aircraft is sighted, or a contact identified | The alert's card; the contact's diamond | alerts |
| 8 | `signal` | Word from elsewhere: signals intelligence, the staff's orders, an admiral, a strike's report, an enemy ship sunk | The alert's card | alerts |
| 9 | `gunHeavy` | A salvo of 280 mm (11-inch) guns or larger | The firing ship's flash; the salvo's tracer | battle |
| 10 | `gunMedium` | A salvo of 140 mm up to 280 mm (5.5-inch to 8-inch and 9.2-inch) | The same | battle |
| 11 | `gunLight` | A salvo under 140 mm (3-inch to 5.25-inch) | The same | battle |
| 12 | `antiAircraft` | Ships' or a base's fire at aircraft making their runs | The bursts drawn round the section | battle |
| 13 | `shellSplash` | Shells or bombs falling in the sea near the ear | The splash's ring | battle |
| 14 | `shellHit` | A shell or bomb striking a ship or the ground | The hit's flash | battle |
| 15 | `underwaterExplosion` | A torpedo striking; a bomb bursting close alongside | The torpedo hit's burst | battle |
| 16 | `aircraft` | Aircraft in the air near the ear: a formation's drone, and a section passing in its run | The aircraft drawn | battle |
| 17 | `cannonade` | Gunfire too thick, too far or too fast to hear shot by shot | The flashes and tracers | battle |
| 18 | `sea` | The ear is over water, close in | The chart close in, over sea | sea |
| 19 | `wind` | Wind of 4 knots or more where the ear is | "Conditions"; the wind layer | sea |
| 20 | `rain` | Rain where the ear is | The cloud drawn; "Conditions" | sea |

Torpedoes running, searchlights, star shell, smoke and a ship sinking make no sound (section 4.8).

### 4.2 Alerts told apart by ear

**The rule.** An alert sounds if, and only if, it is shown: `pause` and `slow` play the signal in full; `show` plays its
short form at 0.6 of the level; `log` is silent, as it shows nothing. So the ear also learns whether the clock was
stopped. Which signal is the kind's, by one table with a line for every kind (`SIGNAL_OF: Record<MessageKind, Signal>`,
one per line in name order, so a branch that adds a kind must give it a signal or it does not compile).

**Eight signals** (judgement: few enough to learn in an evening; no source was opened for how many a listener can
hold). Each differs from every other in at least two of rhythm, tone and pitch, and each carries its rhythm below
1,000 Hz, so a listener who has lost the high notes still has it.

| Signal | Rhythm | Tone | Pitch | Length | Short form |
| --- | --- | --- | --- | --- | --- |
| `actionAlarm` | Six strokes, even, 0.40 s apart | A low gong | 311 Hz | 2.4 s | The first two strokes |
| `airAlarm` | Three pairs: 0.15 s within a pair, 0.60 s between pairs | The same gong | 415 Hz | 2.1 s | The first pair |
| `attention` | Two long buzzes of 0.50 s, 0.25 s between | A hand-set's buzzer | 140 Hz, steady | 1.25 s | One buzz of 0.30 s |
| `damage` | Three rasps of 0.12 s, 0.10 s between, each lower | A harsh horn | 220, 196, 175 Hz | 0.56 s | The first rasp |
| `loss` | One stroke, left to ring | A deep bell | 196 Hz | 3.5 s | None: always whole |
| `report` | Two strokes 0.28 s apart | A small bright bell | 1,050 Hz, with its hum at 525 | 1.4 s | One stroke |
| `sighting` | Two notes run together, low then high: 0.25 s and 0.35 s | A pipe, with breath in it | 1,400 then 2,100 Hz, and the octave below each, quieter | 0.6 s | The same, quieter |
| `signal` | Morse "· – · – ·" at a dot of 60 ms | A keyed tone | 620 Hz | 0.78 s | "· –" |

Every figure in that table is judgement. The Morse length is worked: three dots of 60 ms, two dashes of 180 ms and
four gaps of 60 ms make 780 ms. None of the eight is a copy of a navy's own alarm or call (call 7).

**Which kind makes which signal** (the 54 kinds of `main`, the three of the branches, and those the other designs
plan):

- `actionAlarm`: `battleBegins`, `landingBegun`, `submarineAttacked`; `shoreFire` (bases-build).
- `airAlarm`: `airAttack`, `airRaidDetected`.
- `attention`: `decisionNeeded`, `noDeckLeft`, `outOfFuel`, `rendezvous`, `rotationDue`, `shipDisabled`, `shipRunningDry`,
  `shortOfFuel`, `storesLow`, `typhoon`; `specialAttackProposed` (kamikaze design).
- `damage`: `baseBombed`, `canalShut`, `flightLost`, `flotillaAttacked`, `shipCrippled`, `shipHit`, `stormDamage`;
  `damageReport` (damage-build); `mineStruck` (mines design).
- `loss`: `baseLost`, `shipSunk`, `submarineLost`.
- `report`: `airUnitArrived`, `airfieldBuilt`, `battleEnds`, `canalOpen`, `contactLost`, `convoyArrived`, `fightAshore`,
  `flightOperations`, `landingOver`, `menTakenOff`, `reinforcementArrived`, `shipArrived`, `shipFit`, `shipRebuilt`, `shipRefitted`,
  `shipWithdrawn`, `squadronReequipped`, `strikeReturned`, `submarineOnStation`, `taskForceArrived`.
- `sighting`: `aircraftSighted`, `contactIdentified`, `contactSighted`.
- `signal`: `admiral`, `baseCaptured`, `enemyShipSunk`, `landingFought`, `shipRecalled`, `signalsIntelligence`,
  `staffOrder`, `strikeAttacked`, `strikeMissed`, `submarineAttack`; `bombardment` (staff-build, bases-build);
  `coastwatcherReport` (intelligence design); `fieldFound` (mines design).

**When several come at once** (at eight hours a second a frame can bring a dozen):

- No signal starts within 1.2 s of the last one's start. Of the alerts that arrive in that time one signal sounds, the
  gravest: `loss`, `actionAlarm`, `airAlarm`, `attention`, `damage`, `sighting`, `signal`, `report`, in that order; a
  full form before a short one. The rest are cards only.
- A graver signal may cut in on a lesser one that has been sounding 0.3 s or more (the lesser fades in 80 ms).
- The same signal's short form is not repeated within 4 s.
- While a signal sounds the battle and sea buses drop by 6 dB, so it is told apart in the middle of an action.
- The eight are made equally loud (the same loudness over their sounding parts, within 2 dB: a test), so the "Alerts"
  volume sets them all and none startles.
- "Alerts that leave the clock running also sound" in Settings, on at first: off, only alerts that stop or slow the
  clock are heard.

All of these numbers are judgement.

### 4.3 The ear, and how close it is

- **Where** (call 4): the chart's centre, on the sea, on the globe and the flat chart alike. `Chart.tsx` tells the
  sound module its camera (`lat`, `lon`, `scale`) whenever it changes, through a plain function (`setEar`), not through
  React state, so nothing is drawn again for it.
- **Distance** is always the great circle from a sound's place to the ear (`distanceNmi`), never pixels. Nothing is
  nearer than a quarter of a mile: a sound closer than that is heard as at a quarter of a mile.
- **How close** is the chart's scale, from the chart's own two thresholds: `closeness = clamp(log(scale / 300) /
  log(1500 / 300), 0, 1)`. Below 300 pixels to a degree (`NIGHT_SCALE`: the theatre chart) it is 0; from 1,500
  (`BATTLE_SCALE`: ships drawn one by one) it is 1.
  - The sea, wind, rain and cannonade are played at `closeness` times their level.
  - Marks (guns, hits, splashes, aircraft, anti-aircraft fire) are played only at 1: where ships are drawn.
- **Left and right:** a sound is placed by where its source is on the screen, through `project` like everything drawn:
  `pan = 0.7 × clamp(x from the centre / half the chart's width, -1, 1)`; a source the projection cannot place (behind
  the globe) is in the middle. Nothing depends on it: in one ear the game is the same.
- If the chart jumps more than 5 nautical miles in one step (a "Go to", a selection), sounds on their way to the old
  place are dropped.

### 4.4 The battle view

**Guns, by calibre.** Each salvo in `battle.shells` is one report, at `firedAt`, from `from`, of its `calibreMm`. A
ship of either side drawn with her flash (`firing` coming on) and no salvo in the view from her place, as when one of
the side's own fires at an enemy gone from sight, gives one report by her type: battleships and battlecruisers heavy,
cruisers medium, the rest light. A ship held by radar alone gives none.

| | `gunLight` | `gunMedium` | `gunHeavy` |
| --- | --- | --- | --- |
| Calibre | under 140 mm | 140 to under 280 mm | 280 mm and over |
| Guns in the data (106 in all) | 53 | 31 | 22 |
| Body: a tone falling | 170 to 80 Hz in 0.12 s | 110 to 50 Hz in 0.22 s | 70 to 32 Hz in 0.35 s |
| Blast: noise below | 3,500 Hz, dying in 0.07 s | 1,800 Hz, 0.14 s | 900 Hz, 0.25 s |
| Tail: a rumble below 180 Hz | none | dying in 0.6 s | dying in 1.2 s |
| Whole length | 0.7 s | 1.6 s | 3.0 s |
| Level at a quarter of a mile | 0.30 | 0.55 | 1.00 |
| Earshot | 6 nmi | 12 nmi | 20 nmi |

The count of guns is in the data (`src/data/guns/`, by `calibreMm`); the rest is judgement. Within a class a larger gun
is a little lower and louder: played at `(reference / calibre) ^ 0.25` of its pitch, held between 0.85 and 1.2, and
`(calibre / reference) ^ 0.5` of its level, with references of 127, 203 and 406 mm. Each class has three variants; which
one, and a pitch within 3% either way, is taken from the salvo's own time and place, so the same battle sounds the same
twice (section 7).

**The delay of distance.** Sound travels at 340 m/s (in the code: `Math.sqrt(401.87 × temperature)` in
`src/sim/combat/ballistics.ts`, 340.3 m/s at 15°C and 347.3 at 27°C; worked). A nautical mile is 1,852 m, so sound
takes **5.45 seconds a nautical mile**. A mark is heard at `its time + 5.45 × distance in nautical miles`, in the war's
seconds.

Shells outrun their own sound (worked, from the times of flight in `src/data/rangeTables/`):

| Range | The guns heard after | 5-inch/38 shells land | 8-inch/55 | 16-inch/45 | 46 cm/45 |
| --- | --- | --- | --- | --- | --- |
| 5,000 yards (2.5 nmi) | 13.4 s | 7.7 s | 6.0 s | 6.9 s | 6.1 s |
| 10,000 yards (4.9 nmi) | 26.9 s | 21.4 s | 13.6 s | 14.5 s | 12.9 s |
| 20,000 yards (9.9 nmi) | 53.8 s | out of range | 36.1 s | 32.6 s | 28.5 s |

So with the ear by a ship under fire from five miles: the flash at once, her splashes at 14 seconds, the thud of the
guns at 27. With the ear by the firing ship the guns are at once and the hits come back late. Hits, splashes and
torpedo hits are delayed the same way from their own places.

**How level and tone fall with distance** (judgement, `d` in nautical miles, never under 0.25):

- Level: `0.25 / d` of the level at a quarter of a mile, and over the last fifth of its earshot down to nothing.
- Tone: a low-pass at `14,000 × (0.25 / d) ^ 0.9` Hz, never under 200: 14,000 Hz at a quarter of a mile, about 4,000
  at 1 mile, 950 at 5, 500 at 10, 270 at 20 (worked). High notes die first in air: the loss rises with the square of
  the frequency [P1]; the curve itself is by ear.
- The tail lengthens: dying over `0.4 + 0.12 × d` seconds, to 2.5 at most.

**Splashes, hits, torpedo hits.** Each new `BattleEffect`: `splash` is `shellSplash` (earshot 1.5 nmi), `hit` is
`shellHit` in the class of its calibre (earshot 0.6 of that class's gun), `torpedoHit` is `underwaterExplosion`
(earshot 15 nmi). A mine, when mines are built, is the same `underwaterExplosion`: the mines design keeps "mine or
torpedo, cause not known", and the sound must not say which.

**How many at once.** In action the war sets a salvo's interval at `60 / (rounds a minute × 0.4)` seconds at its
quickest, longer while ranging and by night (`ACTION_RATE`, `src/sim/combat/engagement.ts`): 10 s for the 5-inch/38,
22 s for the Japanese 12.7 cm, 19 s for the 6-inch/47, 50 s for 8-inch, 75 s for the 16-inch/45, 100 s for the 46 cm
(worked from `src/data/guns/`). Two battleships, four heavy cruisers and eight destroyers a side fire about 1.4
main-battery salvoes a second between them (worked: 0.91 American and 0.47 Japanese), each sounding 1 to 3 seconds:
three to five at once at 1 s a second, fourteen new a second at 10 s a second.

- At most 12 marks sound at once. One more replaces the quietest if it is louder; otherwise it is counted into the
  cannonade.
- **The cannonade** is a low rumble whose level follows the reports not played as marks, each weighed by how loud it
  would have been: `1 - exp(-weight a second / 3)`, smoothed over 0.4 s (judgement). So a great battle is never 40
  separate bangs: the nearest and heaviest are heard as themselves and the rest as weight behind them.
- The battle bus ends in a limiter, so a broadside a quarter of a mile off is loud and never distorted.

**Aircraft.** One drone for each formation in the air within earshot (the side's flights aloft and the raids it holds),
the loudest three. Its level goes with the square root of the count (to 36 aircraft); its distance is the slant one,
with the height the view gives (`altitudeFt`, or 8,000 feet where it gives none; 6,076 feet to the nautical mile);
earshot 5 nmi. A section in its run within 2 nmi is one pass: the same engine rising 12% and falling 10% through its
moment (`SectionView.at`), two at once at most. No dive scream, and no difference for a special attack (section 8).

**Anti-aircraft fire** is one texture, as thick as the chart draws it: its level follows the number of bursts the chart
gives each section in its run (`strikes.ts`: `fire / 5`, between 1 and 24, or 4 before the model has weighed the
run). That rule is moved into a function both the chart and the sound call, so there is one. Earshot 6 nmi.

**Bombs.** At a section's moment: each of its `hits` a `shellHit` (as a medium gun's, a little lower), each of its
`nearMisses` an `underwaterExplosion` at half level with a `shellSplash`. For the side that flew the strike these are
its crews' claims, as they are drawn. Aircraft torpedoes are the war's own and sound when they strike, like any other.

**Damage** is heard as it happens to be seen: the hit, the torpedo's burst, and then the alert (`damage`, `attention`
for a captain's decision, `loss`). Fires, flooding, a list and a ship going down are silent in this version.

### 4.5 The theatre chart, the sea and the weather

**The theatre chart is silent.** Below 300 pixels to a degree nothing of the world is heard: no sea, no weather, no
distant battle, no room. The only sounds there are the eight signals. The chart at that height is a plot, most of the
war is spent on it, and hours of a made-up room would tell nothing and wear.

**Close in, the place is heard**, from the weather where the ear is: the nearest point of the view's weather grid, run
from this hour's to the next's as the cloud is (`weather`, `weatherNext`).

| Bed | Level | Character |
| --- | --- | --- |
| `sea` | `0.25 + 0.75 × (sea state / 9) ^ 0.7`, the sea state from the wind by the war's own `seaStateFor` | Low noise washing: a slow swell on its level, every 6 to 15 seconds, longer in a higher sea; brighter as it rises (a low-pass at 600 Hz and 250 more for each state) |
| `wind` | Nothing under 4 knots; `(knots / 48) ^ 1.3` above, to 1 at storm force (`STORM_KNOTS`) | A band of noise from 300 Hz in a breeze to 900 in a gale, gusting |
| `rain` | 0.5 where the grid has rain; nothing in fog | High hiss, 2,000 to 8,000 Hz |

**By place:**

- **Open sea:** as the table.
- **Sheltered water** (three or more of eight points a mile round the ear are land, by the land mask the page already
  holds: `isLand`, `src/sim/world/landMask.ts`): the sea at 0.4 of its level, lapping quicker and smaller.
- **Over land:** no sea; the wind at 0.6.
- **Inside a typhoon:** the grid's own wind does it; nothing is added.
- Latitude, climate and time of day add nothing of their own. No gulls, no insects, no surf on a reef, no engine room:
  each would be invented, and none tells the player anything.

Every figure here is judgement but the two constants named from the code.

### 4.6 What each speed does

The clock has seven speeds (`COMPRESSIONS`, `src/worker/protocol.ts`) and "Stop". In action the war steps a second at a
time whatever the speed, so at "1 min a second" a salvo a second becomes sixty.

| Clock | Alerts | Guns, hits, aircraft | Sea and weather |
| --- | --- | --- | --- |
| **Stopped** | Ring out in full | Silent within 0.3 s; marks on their way wait, and go on when the clock does | Silent |
| **1 s a second** (1×) | Full | Every mark at its own moment, the delay of distance to the second | Full |
| **10 s a second** (10×) | Full | Every event once, at its true pitch; the delay a tenth (a mile is 0.54 s); tails cut to 0.5 s; six new marks a second at most, the rest into the cannonade; a section's pass 0.6 s | Full |
| **1 min a second** (60×) | Full | The cannonade alone, with one heavy mark (a torpedo's burst, a heavy shell's hit) every 0.75 s at most; no delay | Half, changing no faster than over 2 s |
| **10 min a second** (600×) | Full | None | None |
| **1, 4 and 8 hr a second** | Full | None | None |

- A change of speed crosses over in half a second.
- "Watching a strike" slows the clock to a minute a second on the way and ten seconds a second as it goes in
  (`doc/interface.md`, "Strikes drawn"). So a watched strike is heard at 10×, which is why that row is drawn with care:
  the drone, the fire, each hit once.
- Signals are never shortened, queued or sped up by the clock: at eight hours a second section 4.2's rule of one
  signal in 1.2 seconds is what keeps them apart.
- The six a second, the 0.75 s and the halves are judgement.

### 4.7 Where each sound comes from: made in code

All twenty are made with the browser's own Web Audio: oscillators, noise, filters and gains [W5]. One-shot sounds (the
eight signals, three variants of each gun, the splash, hit and burst) are worked out once into buffers with an
`OfflineAudioContext`, which "doesn't render the audio to the device hardware; instead, it generates it, as fast as it
can, and outputs the result to an `AudioBuffer`" [W4], and then played from those with a filter, a gain and a pan each.
The beds and the aircraft are live nodes that run while they are wanted.

| Sound | Recipe (judgement throughout; a starting point for the ear) |
| --- | --- |
| Gong (`actionAlarm`, `airAlarm`) | A struck tone: the pitch, and partials at 2.0, 2.76, 4.07 and 5.4 times it, each dying faster than the last (0.9 s for the lowest), with 5 ms of noise at the strike |
| Buzzer (`attention`) | A square wave at 140 Hz through a band from 300 to 1,800 Hz, on and off in 8 ms |
| Horn (`damage`) | A sawtooth at the pitch with another 1.5% sharp, through a band at 700 Hz, each rasp falling 6% over its length |
| Bells (`loss`, `report`) | Added partials at 0.56, 0.92, 1.19, 1.71, 2.0, 2.74, 3.0, 3.76 and 4.07 times the pitch, the low ones ringing longest (from memory: Risset's bell; tune by ear) |
| Pipe (`sighting`) | A sine at the pitch with a slow waver of 6 Hz and 1% depth, breath as noise in a narrow band on it, and the octave below at a quarter |
| Key (`signal`) | A sine at 620 Hz, on and off in 5 ms |
| Guns | Section 4.4's table: body, blast and tail added |
| `shellSplash` | Noise through a band falling from 1,200 to 400 Hz over 0.8 s, slow to rise (30 ms) |
| `shellHit` | 4 ms of full noise, then a band at 500 Hz ringing 0.3 s, over a short body (90 to 45 Hz) |
| `underwaterExplosion` | A tone falling 55 to 30 Hz over 0.6 s, noise below 300 Hz, then 1.5 s of falling water (the splash, lower and longer) |
| `aircraft` | Three sawtooth waves a little apart (78, 79.3 and 80.9 Hz) beating together, noise in a band at 260 Hz, the whole wavering at 11 Hz; one wave alone for a single aircraft |
| `antiAircraft` | Light guns' reports at uneven moments (a fixed pattern, as below), from 2 to 20 a second by the level, over a faster rattle of clicks in a band at 1,500 Hz |
| `cannonade` | Noise below 220 Hz, its level wandering slowly |
| `sea`, `wind`, `rain` | Section 4.5's table, from one two-second buffer of noise, looped |

Noise is one buffer filled once from a seeded generator (the chart's `scatter` in `strikes.ts` is the pattern: the same
for the same seed, "never for the war"), and the uneven moments of anti-aircraft fire and of gusts come from the same,
never from `Math.random()`: so a sound worked out twice is the same samples, which is what lets a test measure it.

Why code first: section 5 has the candidates that would replace any of these.

### 4.8 Silence

Silence is designed, not left over:

- **The theatre chart**, and **every speed from ten minutes a second up**.
- **The clock stopped.** The picture is still, so the world is silent; only the signal that stopped it rings.
- **The front page.** Six photographs, no sound.
- **Torpedoes.** A torpedo running is heard by nobody on the surface. Its track is seen, if it is; the first sound is
  the burst. The most dangerous thing in a night action makes none.
- **A ship lost.** Her alert's one stroke of the bell, and nothing else: no sinking, no music.
- **Radar.** A ship held by radar alone, and a raid on the plot beyond earshot, are silent.
- **Searchlights, star shell, smoke.** Light and dark, not sound.
- **The tab in the background:** the world is silent; alerts still sound (call 8).
- **Before the first click**, and whenever the browser refuses: silent, with the reason on the button.

### 4.9 Nothing told by sound alone

- "Ensure no essential information is conveyed by sounds alone" [A2]. The fourth column of section 4.1 is the rule:
  every sound names what is on the screen with it, and `SOUNDS` in the code carries that as a field a test reads. A
  sound with nothing to see is not added.
- The game is whole with the sound off: every alert is a card and a line in the log, every mark is drawn, the weather
  is in "Conditions" and on the chart.
- Nothing is told by left and right alone, nor by pitch alone (the signals differ in rhythm too), nor by high notes
  alone (each signal has its rhythm below 1,000 Hz).
- Volume is the player's: a mute and three separate volumes. "If any audio on a web page plays automatically for more
  than 3 seconds, either a mechanism is available to pause or stop the audio, or a mechanism is available to control
  audio volume independently from the overall system volume level" [A1]; that page's reason is that screen-reader
  users "can find it hard to hear the speech output if there is other audio playing at the same time". Separate
  volumes because "loss of hearing can affect certain frequencies more than others" [A3].
- The controls are a `<button role="switch">` and three `<input type="range">`, as [W5] advises, so they work from the
  keyboard and are named to a screen reader. M turns sound on and off from anywhere but a field being typed in.
- Nothing sudden beyond the alerts' own level: the limiter on the battle bus, and the signals made equally loud.
- Captions for sounds ("heavy gunfire, 6 miles, north-east") are not built: by the rules above they would repeat the
  screen.

## 5. Recordings: what "free to use" allows, and the candidates opened

**The rule** (the coordinator's, as for the front page's photographs): public domain by the law of the United Kingdom
and of the country of origin, or CC0 or CC BY with the author and licence named. Never "non-commercial".

**What the law gives** (sourced):

- United Kingdom: a recording made before 1 June 1957 keeps the term of the 1956 Act [L2], which for a recording
  made before that Act was "fifty years from the end of the calendar year in which the recording was made" [L3]. So
  every wartime recording is out of copyright in the United Kingdom as a recording. Later ones: 50 years from making,
  or 70 from publication [L1].
- United States: a work of the United States government is public domain there (as the front page's Navy photographs
  are taken, `doc/data/sources.md`). But a recording made by anyone else before 1972 is protected until 2021 at the
  earliest and for most until well after: published 1923 to 1946, 100 years from publication; 1947 to 1956, 110 years;
  all the rest until 15 February 2067 [L4]. So an American studio's or broadcaster's wartime recording is not public
  domain in its country of origin, whatever its British term.

**Opened and usable by the rule** (page, licence as the page shows it, what it is):

| For | Recording | Author | Licence | Length, size | Page |
| --- | --- | --- | --- | --- | --- |
| A gun, close | "Howitzer Artillery Gun Shot Sound Effect 01" ("Extracted from a video by the US Army, thus public domain") | qubodup | CC0 | 0.8 s, 90 kB | freesound.org/people/qubodup/sounds/161343/ |
| Guns, far | "S20-12 Distant cannon fire.wav" | craigsmith | CC0 | 35.7 s, 4.9 MB | freesound.org/people/craigsmith/sounds/675613/ |
| Shell bursts | "R12-14-Artillery Explosions.wav" ("Medium distance") | craigsmith | CC0 | 11.9 s, 4.3 MB | freesound.org/people/craigsmith/sounds/486022/ |
| Anti-aircraft | "Flak_Shot.wav" ("Anti Aircraft gun firing into the sky") | kantouth | CC BY 4.0 | 0.25 s, 27 kB | freesound.org/people/kantouth/sounds/104399/ |
| Torpedo's burst | "G45-35-Distant Explosions Underwater.wav" (26 of them) | craigsmith | CC0 | 1 min 43 s, 17.0 MB | freesound.org/people/craigsmith/sounds/438737/ |
| Aircraft, one | "P-47 Flyby" (a Pratt & Whitney R-2800, low overhead) | Fight2FlyPhoto | CC BY 3.0 | 11.6 s, 1.9 MB | freesound.org/people/Fight2FlyPhoto/sounds/143560/ |
| Aircraft, twin radial | "G06-21_C-47 2 Engine Prop Takeoff.wav" | craigsmith | CC0 | 42.8 s, 8.9 MB | freesound.org/people/craigsmith/sounds/437841/ |
| The sea | "Ocean Waves Sounds Of The Foam.wav" (the Atlantic) | davidgtr1 | CC0 | 36.0 s, 9.1 MB | freesound.org/people/davidgtr1/sounds/581487/ |
| The sea at a bow | "Ocean waves hitting bow of moving boat." (the Pacific off San Francisco) | byjoshberry | CC BY 4.0 | 48.7 s, 13.4 MB | freesound.org/people/byjoshberry/sounds/435668/ |
| A bell | "Ship Bell Single Ring" ("a small bell used on ships") | Sojan | CC0 | 4.3 s, 374 kB | freesound.org/people/Sojan/sounds/353233/ |
| Bells in pairs | "Six Bells,Ship Time.wav" | Benboncan | CC BY 4.0 | 10.4 s, 1.7 MB | freesound.org/people/Benboncan/sounds/77697/ |
| A pipe | "Pipegeneralcall.ogg" ("General Call played with the Boatswain's Pipe") | Seloloving | CC0 | 5.0 s, 105 kB | commons.wikimedia.org/wiki/File:Pipegeneralcall.ogg |

Also opened and usable, for sounds not in the first version: "S28-19 Engine room; high whine from turbines.wav"
(craigsmith, CC0, 24.8 s, 3.4 MB, freesound.org/people/craigsmith/sounds/675727/) and "WWII submarine dive
klaxon.ogg" (United States Navy, public domain as a work of the Navy, 3.8 s, 20 kB,
commons.wikimedia.org/wiki/File:WWII_submarine_dive_klaxon.ogg; its source link is dead).

**Three cautions.**

- Freesound's sizes are of the originals; none would be shipped at that size (below). Freesound says "To download a
  sound, first make sure you are logged into your registered account" [F1]: the builder cannot fetch these. Wikimedia
  Commons needs no account.
- craigsmith's are "high-quality copies of Hollywood original optical and mag effects from the 1930s through the
  '60s, transferred to full-track tape by USC Cinema". The page gives CC0; it does not show that the uploader held the
  rights to give. By the American terms above, a studio's recording of those years would still be protected at home.
  They meet the rule on their face (CC0, author named) and are the weakest of the list in fact: your call if any is
  wanted.
- None is of a naval gun. The howitzer is a field gun from a modern film; the "distant cannon" is a film effect.

**Opened and refused:**

- "ShipsBell.wav", the bell of HMS Chepstow, a minesweeper of the First World War (acclivity,
  freesound.org/people/acclivity/sounds/32304/): Attribution NonCommercial 4.0.
- "B-25 Mitchell Low Pass Overhead" (Fight2FlyPhoto, freesound.org/people/Fight2FlyPhoto/sounds/161114/):
  Attribution NonCommercial 3.0.
- The recordings aboard USS Pampanito, a wartime submarine, made in 1995 (dive klaxon, collision alarm, general
  quarters alarm, main engine): "Copyright (C) San Francisco Maritime National Park Association", "may be used only
  for non-commercial purposes" [R1].
- The United States Navy's own "Emergency Calls" training records of 11 May 1950 (general quarters, air defense,
  flight quarters, fire, torpedo defense, collision, abandon ship), on the same page [R1]: made for the Bureau of Naval
  Personnel but "recorded by Empire Broadcasting Corp., New York", and the page gives no terms. Whether they are the
  government's work is not shown. **Worth listening to** as the reference for what each navy call was, if call 7 is
  ever taken up; not to be used as files.
- The Marine Corps Combat Recordings at the Library of Congress, made in the Pacific from late 1943 to 1945, "over
  fifteen hundred discs" [R2]: the page states no rights and offers them for listening in its reading room. Not
  obtainable now.

**Looked for and not found** (searches of Wikimedia Commons and Freesound, 23 December 2026): a free recording, on its
own, of a naval gun of any size; of a 40 mm or 20 mm gun; of a formation of radial-engined aircraft; of wind over open
sea without rigging, birds or a harbour. Not opened: the Imperial War Museum's sound archive, which a search result
describes as under a non-commercial licence.

**If a recording is taken up** (step 5): it goes in `public/sound/`, one file a sound, as MP3 (played by every browser
in the table at [W6], and "the patents behind MP3 have expired"), one channel, 96 kbit/s, which is 12 kB a second
(worked); no file over 150 kB and no more than 1.5 MB in all (judgement); fetched only once sound is on and has been
started. Each has a line in `doc/data/sources.md` under a new "Sounds" (page, author, licence, how it was cut) and in
the Field Manual's credits, and a test holds every file there to a credit whose licence is one of CC0, CC BY or
public domain. Opus is not used: Safari's support for it is still marked partial on the desktop [W7].

## 6. Music

**Recommended: none.**

- The game is sober. Music tells the player what to feel; this design leaves that to what happens.
- The clock. A piece of music means nothing at eight hours a second and cannot follow a war that jumps from a week of
  nothing to a night action. Nothing here is pitched or timed to the clock but alerts.
- The hours. A war is played for many hours at the theatre chart. Any loop would be turned off in the first of them.
- The front page is six photographs presented as prints. They are better silent, and a browser would refuse to play
  to a visitor who has not yet clicked [W1].
- What is free is thin. Opened: "Gunkan kōshinkyoku (1913).ogg", the Warship March sung by Fumiko Nōsho in 1913
  (2 min 49 s, 1.7 MB; composer Tokichi Setoguchi, died 1941; marked public domain in Japan and the United States;
  taken from YouTube; commons.wikimedia.org/wiki/File:Gunkan_k%C5%8Dshinkyoku_(1913).ogg), and "Anchors Aweigh.ogg",
  the United States Navy Band in 1992 (37 s, 734 kB; public domain as a work of the Navy;
  commons.wikimedia.org/wiki/File:Anchors_Aweigh.ogg). One march a navy is a slogan, not a score.

If you want it all the same: the front page only, off until asked for, one record, and never in a war.

## 7. How it stays out of the simulation

- **Where it lives:** `src/ui/sound/` and nowhere else. `src/sim/` and `src/worker/` never import it (the existing
  rule that `src/sim/` imports nothing from `src/ui/`, and a test for both folders, section 11).
- **What it reads:** the `SideView` the page already has, the `alerts` messages the page already gets, the page's own
  clock for the war's time between views (`gameTime`), the chart's camera, the land mask the page holds.
- **What it writes:** nothing to the worker. No `Command`, no member of `ToWorker`, no field of the state, nothing in a
  save; `STATE_FORMAT` is untouched. Its settings are in the browser under `kantai-kessen.sound`, for every war, like
  the alert settings.
- **It never holds the clock.** No alert waits for its sound, nothing waits for a sound to end, and the worker does not
  know sound exists.
- **It is repeatable.** The plan of what to play is a pure function of the views and the ear: no `Math.random()`, no
  `Date.now()`. Where a sound varies (which of three reports, a few percent of pitch) the choice is taken from the
  event's own time and place. The war's random streams are out of its reach in any case.
- **It cannot slow the war.** The plan is made once a view (ten a second at most), never once a frame, and costs in
  proportion to the salvoes, effects and flights in that view. The engine is loaded only after the first click, by a
  dynamic import, so the front page and the first view are no heavier.
- **Headless wars** never load it: `scripts/headless.ts` touches nothing under `src/ui/`.

## 8. Seams with the other designs, and which rule wins

| Design | Where they meet | Rule |
| --- | --- | --- |
| Alerts (`doc/interface.md`) | Whether an event is an alert at all, and what it does to the clock | **Alert settings win.** Sound follows the action it is given and adds no setting for a kind; the alert settings' shape (`kantai-kessen.alerts`) is unchanged |
| Every design that adds a message kind | `SIGNAL_OF` | The branch adding the kind adds its line; section 4.2 has the signal for each kind planned so far |
| Kamikazes (`doc/kamikaze-design.md`, section 10) | "no sound or picture that makes a show of it" | **Theirs wins.** A special attack's aircraft sound as any aircraft; its hit as any hit; `specialAttackProposed` is `attention` |
| Mines (`doc/mines-design.md`, call 5) | "Mine or torpedo, cause not known" | **Theirs wins.** One `underwaterExplosion` for both; `mineStruck` is `damage` |
| Damage (`doc/damage-design.md`; `damage-build`) | Explosions aboard, fires | Nothing heard until the damage work puts an effect for them in the view (section 12); `damageReport` is `damage` |
| Bases (`doc/bases-design.md`; `bases-build`) | Coast guns, bombardment | Their salvoes sound as any gun's if they are in `battle.shells`; `shoreFire` is `actionAlarm` |
| Submarines (`doc/submarine-design.md`) | Contacts "by sound" | That is the model's word for hydrophones. It makes the `sighting` signal like any contact; no sonar is played |
| Intelligence (`doc/intelligence-design.md`) | Coastwatchers, signals | Both `signal` |
| Strikes drawn; watching a strike | The clock slowed; the bursts drawn | Sound follows the clock as it is, and the bursts through one shared function |
| Ships glided between views | The war's time between views | Sound uses the same clock (`gameTime`), so picture and sound agree; it changes nothing there |
| Help (`doc/help.md`) | "Nothing starts by itself"; tooltips; keys | Kept: section 4.0, rule 4. The button and the sliders carry `tip()`; M goes in `GAME_KEYS`. **The Field Manual's pages are not touched** |
| Credits (`doc/data/sources.md`, `Credits.tsx`) | Recordings | Only if step 5 is taken |

## 9. Interface

Within `CLAUDE.md`: a switch never moves what is round it; the globe first, the flat chart second (sound is the same on
both, section 4.3).

- **The top bar** gains one button, "Sound", at the left of "Settings" in the "Reference" group: the megaphone, struck
  through when off (call 10). It is a switch (`role="switch"`), the same size either way. Its tooltip: "Sound" and M;
  while the browser has not yet let the game make sound, its why-line is "The browser starts sound at your first click
  or key"; where it cannot at all, the button is dimmed in its place with "This browser cannot make sound".
- **M** turns sound on and off (`GAME_KEYS.sound`, in name order; shown on the keys card after the clock's keys).
- **Settings** gains a block under "Hints", every row always there, dimmed in place while "Sound" is off:
  - "Sound" (the switch), with the line: "Alerts, the battle close in, the sea and the weather. The theatre chart is
    silent, and so is the clock above a minute a second."
  - "Alerts", "Battle", "Sea and weather": three sliders, 0 to 100 in fives, each with "Test" (the routine bell; a
    medium gun at two miles; three seconds of sea).
  - "Alerts that leave the clock running also sound" (a switch, on at first).
  - "Sound board": opens a dialog listing the twenty by name with "Play", and for each signal its short form, for each
    mark a distance (¼, 1, 5, 10, 20 miles), for each bed its range. It is how the sounds are judged and tuned, and how
    a player learns the eight signals.
- **Kept in the browser** as `{ on, alerts, battle, sea, quiet }` under `kantai-kessen.sound`, read as the alert
  settings are (anything missing or wrong goes to as installed): on, 0.70, 0.60, 0.35, quiet alerts sounding.
- **Starting.** The first trusted `mousedown`, `pointerdown`, `pointerup`, `touchend` or `keydown` anywhere (the
  events that count as the user's [W3]) loads the engine and makes the `AudioContext`, or calls `resume()` on one
  that is suspended [W2][W5]; it is tried again on each such event until the context is running, and again when the tab
  comes back into view. Nothing that happened before is played late.
- **Nothing else changes:** no caption line, no meter, nothing on the chart, nothing in "Alert settings".

## 10. Build steps

Each ends in something that runs. The first is worth having alone.

1. **Alerts heard.** `src/ui/sound/`: `settings.ts` (the kept settings), `signals.ts` (the eight, `SIGNAL_OF`, and the
   pure rule of which sounds when: section 4.2), `recipes.ts` (the numbers of 4.2 and 4.7), `engine.ts` (the only file
   that names `AudioContext`: starting, the alerts bus, the buffers), `useSound.ts` (mounted once in `App.tsx`, fed
   the alerts as they arrive); the button, M, the Settings block with "Alerts" alone live, and the sound board with
   the eight. Docs: a "Sound" section in `doc/interface.md`, the lines in `doc/README.md` and "Chart art" that say
   there is none, `doc/help.md`'s keys, `doc/build-order.md`.
2. **The sea and the weather.** `ear.ts` (`setEar`, closeness; `NIGHT_SCALE` exported from the chart), the three beds,
   the speed table and the silence of the stopped clock, the "Sea and weather" slider.
3. **Guns.** `plan.ts`: salvoes, effects, the delay of distance, the three classes, splash, hit and burst, the twelve
   voices, the cannonade, the rules for 10× and 60×, the limiter, the "Battle" slider.
4. **Air.** The drone and the pass, anti-aircraft fire through the shared function in `strikes.ts`, bombs.
5. **Only if wanted after hearing 1 to 4:** recordings in place of the sounds the user names, by section 5's rule,
   with their credits. Needs the user's Freesound account.

After each step the user listens on the sound board and in a war; levels and pitches are expected to move.

## 11. Tests, and what to measure

**Vitest** (the plan is pure, so all of this runs in Node with no audio):

- Every kind in `MESSAGE_KINDS` has a signal; every signal is used by a kind.
- Every sound in `SOUNDS` names what is seen with it and its bus.
- Any two signals differ in at least two of: their onsets, their tone's family, their pitch by a third or more.
- The rule of 4.2: `log` is silent; `show` gives the short form and `pause` the full; with "quiet" off `show` is
  silent; of several in 1.2 s the gravest alone; `loss` is never short.
- A salvo fired 4.94 nautical miles from the ear is due 26.9 s of the war later (within 0.1); at 10× that is 2.69 s of
  the page's; at 60× there is no mark and no delay; while stopped nothing is due, and it is due once the clock runs.
- Level and the low-pass fall steadily with distance and are nothing beyond earshot; nothing is nearer than a quarter
  of a mile.
- Closeness is 0 at 300 pixels to a degree and 1 at 1,500; no world sound below 300, none at 600× or faster.
- Thirty salvoes in one second at 10× give six marks at most, and the rest are in the cannonade's weight.
- Fog of war: taking a salvo out of a view takes out its mark and nothing else; a ship held by radar alone that is
  firing makes no mark.
- The same views and ear give the same plan, twice.
- Kept settings: rubbish is read as installed.
- By reading the source, as the keys test does: no file under `src/sim/` or `src/worker/` imports `ui/sound`;
  `AudioContext` is named only in `engine.ts`; `Math.random` and `Date.now` are named nowhere under `src/ui/sound/`.

**Playwright** (`e2e/sound.spec.ts`; Chromium, with a script added before the page that counts calls to the audio
nodes' `start`, so the app needs no hook for tests):

- Before any click the button says sound has not started; after "Start" it is running.
- An alert shown makes a sound start; with "Sound" off none starts; M does the same as the button.
- Turning "Sound" on and off moves nothing in the top bar or in Settings (the boxes are equal before and after).
- The setting is kept over a reload.
- Each of the twenty, worked out in the page with an `OfflineAudioContext`: not silent, never over full scale, its
  length within a tenth of its recipe's; the eight signals within 2 dB of each other.

No test listens. Whether it sounds right is the user's ear on the sound board.

**To measure** (none has a figure yet; each is given with what is expected):

- Audio downloaded: 0 bytes through step 4. The size of the sound code in the build, compressed (expected under 15 kB).
- From the first click to able to play: loading the engine and working out the eight signals (expected under 0.2 s).
- The plan's time a view, in the Savo bench's battle and in the largest battle the benches have (expected well under a
  millisecond).
- Memory held in buffers (expected about 6.5 MB: some 34 seconds of sound, by the lengths of 4.2, 4.4 and 4.7, at
  48,000 samples a second and four bytes each; worked).
- Marks sounding at once through a bench battle at 1× (expected three to five, from 4.4's arithmetic), and how many go
  to the cannonade at 10×.
- Signals sounded against alerts shown over a month of a war at eight hours a second: how many were short, how many
  were cards only.
- That the chart is drawn no more often with sound on than off.

## 12. What stays unbuilt, and other calls of Claude's

**Unbuilt:**

- Music (section 6). Voices of any kind: no spoken reports, no radio, no synthetic speech.
- Each navy's own alarms and calls (call 7).
- Clicks for buttons; a telegraph's bell on the clock's strip; a sound for "Order refused" or a failed autosave.
- Fires, a ship's machinery and wake, a ship breaking up or blowing up, a harbour's noise.
- Sonar, hydrophones, depth charges, anything heard aboard a submarine.
- The flight deck: engines warming, launches, landings.
- Hearing gunfire the side cannot see. That would be a new way of detecting, which is the simulation's to decide and
  model, not the interface's to add.
- Echoes off land, surround sound, captions, a choice of sound for each kind of alert.
- Sound on phones: the game is for the desktop.

**What three later sounds would need from the view** (small, read-only, no change of state):

- A salvo's number of shells in `ShellView` (the state's `Salvo.shells` has it): a broadside louder than one turret.
- A `BattleEffect` for an explosion aboard, once the damage work has one: a magazine or petrol vapour going up.
- The calibre of an unseen-fall salvo's firer: today her class is guessed from her type.

**Claude's calls, any of which may be overruled:**

- Every level, pitch, length, earshot and limit marked judgement above; the three calibre classes' bounds.
- That the delay is divided by ten at 10× and dropped at 60×, and that 600× and faster are silent.
- That the world is silent while the clock is stopped, and below 300 pixels to a degree.
- That `shipDisabled` is `attention` (it offers choices) and not `damage`; that `baseLost` and `submarineLost` share
  the bell with `shipSunk`; that `enemyShipSunk` is `signal`, with no sound of triumph.
- That sound follows an alert's action and has no setting for each kind.
- That one-shots are worked out into buffers and not made afresh each time.
- No dependency (call 9).

**Uncertain:**

- Whether Chrome and Safari keep playing a started signal, and let a new one start, while the tab is in the background
  with its timers slowed (from memory, they do for a running context). To be tried in step 1; call 8 depends on it.
- Whether guns made in code will satisfy close in. At a quarter of a mile a heavy gun is a hard thing to make; from a
  mile off it is easy. The sound board will show it, and step 5 is there if not.
- Safari's handling of a context interrupted by the system (from memory); the rule of trying again at each click
  covers it.

## 13. Sources

Opened 23 December 2026 unless marked.

- **[W1]** MDN, "Autoplay guide for media and Web Audio APIs",
  developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay: media may play only if muted, or "the user has
  interacted with the site (by clicking, tapping, pressing keys, etc.)", or the site is allowlisted, or a policy grants
  it.
- **[W2]** Chrome for Developers, "Autoplay policy in Chrome", developer.chrome.com/blog/autoplay: a context "created
  before the document receives a user gesture ... will be created in the 'suspended' state", to be resumed after one.
- **[W3]** MDN, "Features gated by user activation", developer.mozilla.org/en-US/docs/Web/Security/User_activation:
  the events that count (`keydown` but for Esc and some others, `mousedown`, `pointerdown` from a mouse, `pointerup`
  otherwise, `touchend`); sticky activation "persists until the end of the session".
- **[W4]** MDN, "OfflineAudioContext", developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext.
- **[W5]** MDN, "Web Audio API best practices",
  developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices: making sound with oscillators or a buffer of
  one's own; "create or resume context from inside a user gesture"; "you should allow the user control over it";
  `role="switch"` and `<input type="range">`.
- **[W6]** MDN, "Web audio codec guide", developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_codecs: MP3
  in every browser listed; "Patent-free in the EU as of 2012; patent-free in the United States as of April 16, 2017".
- **[W7]** Can I use, "Opus audio format", caniuse.com/opus: Safari on macOS "partial support" from 11 to the current
  version; iOS full from 18.4.
- **[W8]** MDN, "BaseAudioContext: createDelay()": a delay line holds under 180 seconds. Not used: marks are started
  at their time, not delayed in a line.
- **[W9]** Howler.js, github.com/goldfire/howler.js: "Javascript audio library for the modern web", MIT, plays sources
  given as files.
- **[W10]** Tone.js, github.com/Tonejs/Tone.js: "A Web Audio framework for making interactive music in the browser",
  MIT.
- **[A1]** W3C, "Understanding Success Criterion 1.4.2: Audio Control" (Level A),
  w3.org/WAI/WCAG22/Understanding/audio-control.html.
- **[A2]** Game Accessibility Guidelines, "Ensure no essential information is conveyed by sounds alone" (Basic),
  gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-sounds-alone/.
- **[A3]** The same, "Provide separate volume controls or mutes for effects, speech and background / music",
  gameaccessibilityguidelines.com/provide-separate-volume-controls-or-mutes-for-effects-speech-and-background-music/.
- **[P1]** Wikipedia, "Stokes's law of sound attenuation": amplitude falls as `e^(-αd)` with `α = 2ηω² / (3ρV³)`,
  `ω` the sound's angular frequency. Only the direction is used here; the air's true losses are greater and were not
  looked up.
- **[L1]** Copyright, Designs and Patents Act 1988, section 13A, legislation.gov.uk/ukpga/1988/48/section/13A.
- **[L2]** The same, Schedule 1, paragraph 12, legislation.gov.uk/ukpga/1988/48/schedule/1: recordings "made before
  1st June 1957" keep the 1956 Act's term.
- **[L3]** Copyright Act 1956, Seventh Schedule, paragraph 11,
  legislation.gov.uk/ukpga/Eliz2/4-5/74/schedule/SEVENTH/enacted.
- **[L4]** United States Copyright Office, "Pre-1972 Sound Recordings",
  copyright.gov/music-modernization/pre1972-soundrecordings/.
- **[F1]** Freesound, "Frequently Asked Questions", freesound.org/help/faq/: the three licences (Creative Commons 0,
  Attribution, Attribution Noncommercial), how to credit, and the account needed to download.
- **[R1]** Maritime Park Association, "Historic Naval Sound and Video", legacy.maritime.org/sound/index.php.
- **[R2]** Library of Congress, "Earwitness to History: The Marine Corps Combat Recordings", 2014,
  blogs.loc.gov/now-see-hear/2014/11/earwitness-to-history-the-marine-corps-combat-recordings/.
- The recordings of sections 5 and 6: each at the page given beside it, with the licence as that page showed it.
- In the code: `src/sim/combat/ballistics.ts` (the speed of sound), `src/sim/combat/engagement.ts` (`ACTION_RATE`),
  `src/data/guns/` and `src/data/rangeTables/` (calibres, rates, times of flight), `src/sim/world/weather.ts`
  (`seaStateFor`, `STORM_KNOTS`), `src/ui/chart/battle.ts` (`BATTLE_SCALE`), `src/ui/chart/Chart.tsx`
  (`NIGHT_SCALE`), `src/ui/chart/strikes.ts` (the bursts), `src/worker/protocol.ts` (`COMPRESSIONS`).
- From memory, and marked so where used: Risset's bell partials; how browsers treat audio in a background tab; Safari's
  interrupted context.
