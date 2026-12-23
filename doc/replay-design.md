# Replays of a battle and of a war: design and build brief

23 December 2026. A replay is on the work order of 22 December 2026 (`build-order.md`, item 4: "a battle replay") and
among the README's suggestions ("A replay of a finished battle or war on the chart"). The user asked for this design.
**Nothing in it is approved for building.** It is written so that someone with only the repository and this file can
build it, in stages that stand alone.

File and line references are to main at `5df2087f` unless a branch is named. The branches being finished were read,
and not changed, at: staff-build `dea11b77`, bases-build `ae3f6437`, damage-build `dbc527b8`, carrier-results
`df450969`.

**Nothing was run for this design.** It was written overnight on a low battery: no war, bench, test or browser. Every
size and time below is arithmetic on figures that others measured, or on assumptions that are stated. Section 10 lists
what the first build step has to measure before the rest is trusted.

**How figures are marked.** *Sourced*: the page was opened overnight, 22 to 23 December 2026, and the figure or words
seen there; the letters in square brackets are in section 14. *Measured*: by someone else, in the repository's
documents or in another job's output of 22 December 2026, which is named. *Worked*: arithmetic, shown. *Fitted*:
chosen so that a rule gives a recorded result, which is named. *Judgement*: Claude's, with no source. *Not found*:
looked for and not seen.

**Words used.** A *replay* is a past stretch of the war shown again on the chart, with a clock you can move. To
*re-simulate* is to get it by running the simulation again from a saved state and the commands given. A *recording*
is the other way: what happened, written down as it happened. A *blow* is one side doing harm to the other: a salvo, a
torpedo, an air attack, a submarine's attack, shore guns, a bombardment. A *battle* is the blows that belong together.
A *moment* is a point in a battle worth stopping at. A *cut* of a recording is the part of it one side is entitled to
see. The *war record* is the thin recording of the whole war. *Eyes* is whose knowledge a replay shows: yours then,
the truth, or the enemy's then.

## 1. The calls that need the user

1. **Recorded, not run again.** The game could replay a battle by running the simulation again, since it is
   deterministic, or by writing down what happens as it happens. `architecture.md` says a war "can be replayed from
   its seed and command log". Section 4.1 works both out.
   - **Recommended: recorded, for a battle and for a war.** A battle is recorded closely (every ship's track, every
     salvo), a war thinly (where forces went, what was sunk, who held what). Running it again is too slow for a war
     (20 minutes to two hours, against the 44 seconds a month a second needs), needs a whole saved war for each
     battle, cannot step backwards, and dies whenever the rules or the save format change, which this month has been
     more than once a day. A recording does not care what the rules are now.
2. **What is shown of the enemy.** A replay can show what you knew at the time, or what was really there.
   - **Recommended: while the war is being fought, only what your side knew then. Once the war is over, the truth
     and the enemy's own picture open, by a switch.** This is the rule the score already keeps: "Enemy ships count
     only where your forces saw them go down, until the war is over" (`WarPanel.tsx:96`). Showing the truth of a
     battle the morning after would tell you which carriers you really sank, and the fog would be gone for the rest of
     the war.
3. **A way to end a war early, to see its truth.** With call 2, the truth of a war abandoned in 1943 is never seen.
   A "Close the war" button would end it there and open everything. A player could save first, close, look, and load
   the save again; the only person cheated is the player.
   - **Recommended: not in the first stages. Add it with stage 3 if you want it.** It is a small thing to build and a
     real change to how a war can end, so it is yours to call.
4. **How much is kept.** Every battle that mattered gets a report (a page of what happened). The close recording
   behind a replay is 60 to 250 KB for a battle (worked, section 4.5).
   - **Recommended: keep the recordings of the 40 weightiest battles of a war, and any you mark "Keep".** The
     ones you commanded count double towards the 40. That is 2 to 10 MB a war, stored once however many saves the war
     has. Reports are kept for all.
5. **The war's replay, and its speeds.** At a month a second the whole war is 44 seconds (38 from the June 1942
   start). That speed is a time-lapse: the front moving, the lanes, the sinkings mounting, the war beside
   history's. It cannot show a battle, which lasts less than one frame.
   - **Recommended: six speeds, by what a second covers: 8 hours, 1 day, 3 days, 1 week, 2 weeks, 1 month.** Stop
     anywhere and step from battle to battle; open any battle's own replay from there and come back.
   - **While a war is still being fought its replay shows your own side only**, with the battles as you knew them.
     The enemy's movements appear when the war is over (call 2).
6. **History beside it.** Three things can be set beside history. Each ship's fate in history is already in the data,
   and so is who held each base on each date. What decided each historical battle is not.
   - **Recommended: ships' fates and bases' holders from the first stage that can show them; then a new, sourced data
     entry for each of the eleven battles the test benches already hold**, one file each, more added one at a time
     as you want them. A battle fought in the same waters is told so; one fought there in the same month by the same
     principal ships is called this war's version of it, and set beside the record line by line.
7. **Sharing a replay as a file.** Section 4.14 weighs it.
   - **Recommended: yes, but last and small.** It is worth it less for sending to a friend, who needs the game, than
     for two other things: keeping a battle after its war's saves are gone, and looking at a battle from a war run
     without the interface (the full wars come next on the work order, and today they print text). A file written
     during a war holds only what its maker knew.
8. **What a save file carries.** A war saved to a file could carry its replay with it.
   - **Recommended: the war record, yes; the battles' close recordings, no.** The file grows by perhaps a megabyte
     before packing. On the other machine the battles are there as reports, and the war's replay is whole.
9. **Which stages are wanted** (section 8):

   | Stage | What you get | Size beside the others |
   | --- | --- | --- |
   | 1. Battles found and reported | A list of this war's battles and a report for each: forces, losses, shells and torpedoes, the moments. No replay yet | small |
   | 2. A battle replayed | The battle again on the chart as you knew it: tracks, salvos, a timeline with the moments marked | the largest |
   | 3. The truth, once the war is over | The switch of call 2; what decided the battle; what you claimed against what was so | middling |
   | 4. The war's replay | The time-lapse of call 5, from the War panel, the saves list and the war's end | middling |
   | 5. History beside it | The eleven battles' entries, the matching, history's front and losses in the war's replay | middling, mostly research |
   | 6. Files | A battle or a war's replay to a file and back; battles out of wars run without the interface | small |

   - **Recommended: 1 and 2, then look at it before going on.** Stage 1 is of use alone: after a fight that passed at
     8 hours a second you can read what happened.
10. **Who builds.** `CLAUDE.md` has Fable design and Opus build, each split to be approved by you. Every stage here
    is building.

Claude's own smaller calls, all of them judgement, are listed in section 13.

## 2. What the present code has, and what it lacks

**The simulation.**

- `tick` (`step.ts:112`) carries the whole war forward by one step: 60 seconds (`THEATRE_TICK_SECONDS`, `step.ts:35`),
  or 1 second (`ENGAGEMENT_TICK_SECONDS`, `step.ts:37`) for as long as `state.hot` is set (`step.ts:43`). The war is
  hot while any salvo or torpedo is in flight, a raid is going in on ships with places of their own, a ship has a
  target, or an engagement fired within the last ten minutes (`engagement.ts:182`, `:243`, `:246`;
  `HOT_AFTER_FIRE_SECONDS`, `:32`). **The whole Pacific steps by the second while one battle is hot.** There is no
  way to run one battle alone.
- The state is plain data. `STATE_FORMAT` is 34 (`state.ts:36`); it is 35 on staff-build, 36 on damage-build, 37 on
  bases-build and 38 on carrier-results. On main, git has 36 commits changing that line between 3 and 22 December
  2026, on nine of those twenty days. A save of another format is refused, never converted
  (`simWorker.ts:167`).
- Random numbers come from seeded streams kept in the state (`core/random.ts`). The seed of a new war is the clock of
  the player's machine (`useSim.ts:229`).

**The command log.**

- `applyCommand` (`command.ts:119`) pushes each accepted command and its time onto `state.log`, unless the staff
  gave it (`command.ts:123`). Only three places give commands as the staff (`ai/theatre.ts:221`, `:727`, `:766`); the
  rest of the staff's work changes the state directly inside the ticks.
- The log holds no side. The side is `state.human`, which the worker sets when the war is made (`simWorker.ts:270`).
- **Nothing reads the log** but one test (`sim.test.ts:171`). It grows without limit and is written into every save.
- `architecture.md:39` says the worker "applies it at the next tick". As built, the worker applies a command when
  the message arrives, between ticks (`simWorker.ts:236`). This design does not depend on the log and leaves it as
  it is; the sentence in `architecture.md` wants correcting by whoever next edits it.

**What happens in a battle, and where it is kept.**

- Opposing forces within 50 nmi with one aware of the other are an `Engagement` (`state.ts:311`; `ENGAGE_NMI`,
  `engagement.ts:29`). It ends when they are 60 nmi apart or 30 minutes quiet (`RELEASE_NMI`, `QUIET_SECONDS`), and
  each side is told `battleEnds` (`endBattle`, `engagement.ts:253`). Carrier battles have no engagement: they are
  flights, their meetings with fighters (`StrikeMeeting`) and their attacks (`StrikeAttack`, with each section's
  `SectionRun`: hits, near misses, aircraft lost, hits claimed; `air/types.ts`).
- A salvo is in the state only while it flies (`Salvo`, `state.ts:244`). When it lands its hits go into the target's
  damage and it is gone. **Who hit whom is kept nowhere.** A ship keeps counts of hits taken and rounds left, and a
  log of what happened to her in words (`ShipDamage.log`).
- There is no list of events. `architecture.md` names `core/events.ts`; the file does not exist. The nearest thing is
  each side's messages (`tell`, `messages.ts:110`): limited in rate (one "ship hit" for a ship in five minutes,
  `engagement.ts`, `report`), and only the last 400 are kept (`LOG_LENGTH`, `messages.ts:108`).
- Each admiral's record keeps the actions fought, by engagement (`unit/admiral.ts`).
- On staff-build a side's claims of ships sunk are kept, right or wrong (`detect/claims.ts`, `Claim`).

**What a side sees.**

- The interface gets a side's view and never the state (`buildView`, `view.ts:1068`). In a battle an enemy ship is
  drawn where she truly is, but only while her `battle.seen` is set (`view.ts:1072`); shells, star shells and smoke by
  the rules of `battleLight` (`view.ts:1046`). Elsewhere the enemy is a contact, reported a little off the truth
  (`detect/contacts.ts`).
- `standing` (`war/score.ts:141`) counts enemy losses a side did not see only once `state.ended` is set (`:143`).
  That is the one place the truth is opened today, and the precedent for call 2.
- `historyAt` (`war/score.ts:80`) gives history's ledger at any date from the ships' recorded fates and the bases'
  recorded holders.

**Saves.**

- IndexedDB database `kantai-kessen`, version 1, with a store of summaries and a store of states (`saves.ts:85`).
  Three autosaves are kept for each war (`AUTOSAVES_KEPT`, `saves.ts:27`), keyed by scenario, start, seed and side
  (`warKey`, `saves.ts:30`).
- A save file is the state as JSON, packed by the browser's gzip, ending `.kantai` (`saveFile.ts:21`, `:64`). A file
  may be 64 MB packed and 256 MB unpacked at most, and a loaded one is checked and played for 60 trial ticks before it
  is trusted (`saveFile.ts:24`, `:34`, `:165`).
- Measured (`interface.md`, "Autosave"): a war played to April 1943 is "1.6 MB, 250 KB as a file"; copying it takes
  5 ms; "the state grew from 0.6 MB in its first day to 1.6 MB there"; a war of 1945 "has not been measured".

**The interface.**

- The chart draws from the parts of a view and a clock (`Chart.tsx`). It draws every task force it is given in the
  one colour of your own (`draw.ts`), since a view holds no enemy task force.
- The clock strip is "Stop" and seven speeds named by what a second covers, 1 second to 8 hours (`TopBar.tsx:66`).
- The strike "Watch" bar across the chart's top, with "Stop watching", is a bar that comes with a mode and goes with
  it (`StrikeWatch.tsx`). Stopping gives the clock back as it was (`App.tsx:316`).
- The seven surface battles in `combat/benches.ts` and the carrier battles in `air/airBench.ts` are test fixtures:
  nothing the player can open. There is no `src/data/battles/`.

**What is lacking, in one line each.** No record of who hit whom. No notion of a battle wider than an engagement.
Nothing kept of where forces have been. No way for the interface to show anything but now. No battle in the data.

## 3. The record

### 3.1 What other deterministic games found

- Factorio replays by running the game again from the inputs. Its own wiki [Fa]: "Replays for worlds created in older
  versions cannot be played." "Adding/removing mods to the save will also break the replay." "Scripts that affect the
  game state (e.g. creating entities) will break the replay." Sourced.
- Glenn Fiedler's survey of floating-point determinism [Gf] answers whether the same inputs give the same results
  with "yes, if…", and quotes Shawn Hargreaves on replays of this kind: "they cannot be played back on machines with
  different CPU architectures, compilers, or optimization settings", and Ken Miller: "AMD and Intel processors
  produced slightly different results for trancendental functions". Sourced.
- JavaScript is no better placed. MDN on `Math` [Mm]: "Many Math functions have a precision that's
  implementation-dependent. This means that different browsers can give a different result. Even the same JavaScript
  engine on a different OS or architecture can give different results!" Sourced. `src/sim/` calls such functions
  widely: `Math.cos` in 64 places, `sin` in 49, `exp` in 27, `atan2` in 8, with `cbrt`, `asin`, `tan`, `log`, `log2`,
  `atan` and `acos` besides (counted in the code at `5df2087f`, tests left out). The text of the language standard
  itself was not reached (not found: the page was cut short before its `Math` section).

What this means here: a war re-simulated on the machine and build that played it will come out the same, and the
tests hold it to that. On another browser, or another build, it may not, and nothing would say so.

### 3.2 What the war costs to run

None of this was run for this design.

- Measured (`verification.md`, 5 December 2026): 600 days of war in 553.2 to 753.4 seconds; in one run "0.6 million
  of the war's 52 million seconds had some force in action, and the run took 307 seconds".
- Measured (other jobs' runs of 22 December 2026, on a machine nine jobs were sharing; the files are in the job's
  temporary folder and not in the repository): 600 days in 2,600.1 to 3,170.8 seconds, with 389,760 to 1,087,380
  seconds of it in action; 100 days in 234.0 to 299.1 seconds; 110 to 242 task forces at sea when a run ended; 705 to
  1,191 sorties ordered by the staffs in 600 days; contact numbers reaching 490,000 to 567,000 in 600 days. The
  counter those numbers come from is shared with other things, so they are a ceiling on the contacts made.
- Worked: 389,760 to 1,087,380 seconds in action is 0.75% to 2.1% of 600 days, but each of those seconds is a tick
  and each other minute is a tick, so the seconds in action are 31% to 56% of the ticks.
- Worked: the war from 8 December 1941 to 15 August 1945 (`WAR_ENDS`, `score.ts:17`) is 1,346 days, 116,294,400
  seconds. At the rates above, re-simulating it takes 0.92 to 1.26 seconds a day on the figures of 5 December (21 to
  28 minutes) and 4.33 to 5.28 seconds a day on those of 22 December (97 to 119 minutes).
- Not found: what a hot tick costs beside a theatre tick. Nobody has timed them apart.

### 3.3 How a battle was written up, and what was wrong with what each side thought

- The United States Navy's first accounts were the Combat Narratives of the Office of Naval Intelligence. Admiral
  King's foreword of 8 January 1943 [Cn]: they were "prepared by the Publications Branch of the Office of Naval
  Intelligence" "for the information of the officers of the United States Navy", and "It is hoped that these
  narratives will afford a clear view of what has occurred"; it warns that "the observations of men in battle are
  sometimes at variance". The narrative of Savo Island is carried by three charts: "Disposition of Screening Force",
  "Attack on South Cruiser Force", "Attack on North Cruiser Force". The Naval Historical Center's later foreword says
  later accounts "could be more comprehensive and accurate because of the abundance of American, Allied, and enemy
  source materials". Sourced.
- So the form is old and it works: **a chart with every ship's track on it, in phases, with the times, and a text
  beside it saying who saw whom when.** And the first account is one side's knowledge; the full one waits for the
  enemy's records. Call 2 is that, made a rule.
- What each side claimed was far from what was so. The Joint Army-Navy Assessment Committee was formed in January
  1943 and published in 1947; submarines' wartime claims of about 4,000 ships and 10 million tons were "revised …
  to 1,314 enemy vessels and 5.3 million tons sunk" [Ja]. Sourced. A replay that opens the truth at the war's end has
  the same thing to show: what you claimed, and what was so.
- Savo Island, 9 August 1942, as the worked example of what a battle's moments are [Ws], times by the ships' clocks,
  sourced from the one page except the one line marked:
  - Search aircraft reported the Japanese force the day before; the reports reached the fleet at 18:45 and 21:30 and
    took the cruisers for seaplane tenders.
  - Mikawa's ships sighted the picket destroyer Blue between 00:44 and 00:54. No warning was given until 01:43.
  - 01:31: "Every ship attack". About 01:38: torpedoes fired at the southern group.
  - 01:43: Patterson's warning, "Warning! Warning! Strange ships entering the harbor!", and flares over the southern
    group. Canberra took up to 24 large-calibre hits. 01:47: a torpedo hit Chicago.
  - 01:44: torpedoes fired at the northern group. 01:50: searchlights and gunfire on its cruisers. Astoria fired at
    about 01:52, Vincennes at 01:53; torpedoes hit Vincennes at 01:55 and Quincy at 02:16.
  - 02:20: Mikawa ordered the retirement, believing American carriers near; they had gone. The transports the
    force had come for were not attacked (from memory: this line was not among those noted from the page).
  - Quincy sank at 02:38, Vincennes at 02:50, Astoria at 12:15; Canberra was scuttled.
  - Admiral Turner's words afterwards: "a fatal lethargy of mind which induced a confidence without readiness".
    Most ships were in "Condition II".
- Read as a list, what decided Savo is: the side that saw first, by more than three quarters of an hour; ships fired
  on before they were ready; torpedoes arriving with the first shells; flares and searchlights on one side only. And
  what was left undone: the transports. Section 4.9 is built to find those five things mechanically.
- Not found: the Naval War College's analysis of Savo Island, which would be the fuller source. No page of it was
  opened.

### 3.4 Room in the browser

MDN [Ms], sourced: Firefox gives an origin, without asking, the smaller of 10% of the disk or 10 GiB; in Chrome and
its kin "an origin can store up to 60% of the total disk size"; Safari's browser apps "up to around 60% of total
disk". The budget of this design, some tens of megabytes a war, is far inside all three.

## 4. The mechanisms

### 4.1 Record, or run again

Worked, from the figures of section 3.2 and section 2.

| | Run again (re-simulate) | Recorded |
| --- | --- | --- |
| **A battle: what is stored** | The whole war's state at the battle's opening, 0.6 to 1.6 MB and growing (measured to April 1943), since one battle cannot be run alone; and the commands | 60 to 250 KB (worked, 4.5) |
| **40 battles of a war** | 24 to 64 MB at those sizes, more later in the war | 2 to 10 MB |
| **A battle: time to reach its end** | A two-hour night action with its approach and its quiet half hour is some 10,800 one-second ticks of the whole war. At the overall rates measured (480 to 4,700 ticks a second) that is 2 to 22 seconds | None: a search in a list |
| **Going back ten seconds** | Start again from the opening, or keep whole states along the way | The same search |
| **A war at a month a second** | 1,346 days in 44.2 seconds is wanted. Re-simulating takes 21 to 28 minutes (5 December) or 97 to 119 minutes (22 December): 28 to 161 times too slow. Going backwards would need whole states kept along the way: one a month is 45 of them, 72 to 225 MB at 1.6 to 5 MB each | A thin record of some 1 to 2 MB (worked, 4.6), read at any speed in either direction |
| **`STATE_FORMAT` raised** | The opening state is refused. Every replay made before dies, as every save does | No effect: the recording is not the state (4.2) |
| **A rule or a data figure changed, format not raised** | The replay runs and comes out differently from what happened, and nothing says so, unless the end is checked against a stored sum; then every such build kills every replay. The game has no build number to tell by (`package.json` is at "0.0.0") | No effect |
| **Another browser or machine** | May drift (3.1) | No effect: nothing is computed again |
| **Cost while playing** | None | Under 1% of a tick (worked, 7.3) |
| **Shows what was not recorded** | Yes: anything the state held | No: only what the recorder wrote down |

The last row is the one thing re-simulating does better, and it is why the recorder's list (4.5) is long.

**Which is right:** recorded for a battle, recorded for a war. Closely for a battle and thinly for a war, because
what can be seen differs: at a month a second a frame covers twelve hours.

Re-simulating keeps the one job it has now, as a test that the simulation is deterministic (`sim.test.ts`). It is
also how a fault could be reproduced from a save. Neither is a replay.

### 4.2 What a change of `STATE_FORMAT`, or of the rules, does to old replays

- **To a recording, nothing.** It has its own number, `REPLAY_FORMAT`, starting at 1, and is kept outside the state.
  It holds what happened: positions, times, counts, names.
- **A save whose format is no longer the game's still replays.** "Load" refuses it, as now; "Replay" beside it
  works, because the war record was stored beside the state and not in it. With the format raised more than once a
  day this month, this is most of what a player keeps of a war played last week.
- **A recording carries its own cast.** Each ship in a battle's recording is written with her id, name, class id,
  type, navy, side, length and beam; each base with its id, name and position. If a ship is renamed or taken out of
  the data, the old recording still names and draws her. Only her drawn outline is looked up by class in the present
  data, with the type's plain hull where the class has gone.
- **`REPLAY_FORMAT` is raised only when the meaning of something already in a recording changes, or something is
  taken out.** A recording is a set of named parts. A new kind of part (shore guns, say, when bases-build lands) is
  added without a raise: an old recording has no such part and the replay says so where it matters ("No shore guns
  were recorded in this replay"); an old reader skips a part it does not know.
- **A recording of another `REPLAY_FORMAT` is refused, never converted**, in the same words as a save. This is the
  house rule for saves, kept.
- **A change of rules changes no old replay, and so an old replay may show what the present rules would not
  produce.** That is correct: it is what happened in that war. The report names nothing by a present constant; every
  figure in it was counted then.

### 4.3 The recorder

- **Where.** New folder `src/sim/replay/`, pure TypeScript like the rest of `src/sim/`. It reads the state and never
  writes to it, so it cannot change the war. It draws no random number.
- **Who runs it.** The worker, after each tick (`simWorker.ts:79`, where it already reads the tick's new messages),
  and `scripts/headless.ts` under a new `--record`. Its data is one plain value kept beside the state, never in it.
- **Nothing in the simulation reads it.** No file outside `src/sim/replay/` under `src/sim/` imports from it. The
  staff must never plan on the truth of what it sank (staff-build's `detect/claims.ts`: "the staff plans on its
  claims, never on the truth"), and the record is the truth.
- **What it watches, by looking at the state after each tick:**

  | What | Where it is seen | How often |
  | --- | --- | --- |
  | Each ship in action: position, heading, speed | `ShipBattle` | each hot tick |
  | Each task force at sea: position | `TaskForce.position` | each theatre tick |
  | Salvos fired, torpedoes fired, star shells, smoke | new entries in `state.salvos`, `torpedoes` and the light's lists | each hot tick |
  | What each side sees of the other's ships | `battle.seen`, `seenByRadar`, `lit`, `sees`; the predicates of `view.ts` (4.7) | each hot tick, on change |
  | A ship's condition | the fields of her view the chart draws (7.2) | on change |
  | What happened to a ship, in words | new lines of `ShipDamage.log` | each tick |
  | Flights, their meetings and attacks | `state.flights`, `met`, `attack.sections[].run` | each theatre tick; each hot tick under attack |
  | Sightings | contacts whose `lastSeen` moved | each detection pass (300 s) |
  | Messages told to each side | new entries of `state.messages` | each tick |
  | Ships sunk | `ship.sunk` newly set | each tick |
  | Bases changing hands | each base's holder | each hour |
  | The war beside history (no score: the user took the score out of the game on 23 December 2026 (`doc/simulation/war.md`)) | `ledgersNow`, for the truth and for each side's knowledge | each day |
  | Readiness and surprise | `caughtAt`, `readyAt` (`unit/taskForce.ts:116`) | on change |

- **The one thing it cannot see: who hit whom.** A salvo's hits are worked out and applied inside the tick, and the
  salvo is gone when the tick ends. So the simulation gains a small outbox, the only change this design makes to it:

  ```ts
  /** What was done to a ship in the tick just run, and by whom. Emptied as the next tick starts. One per line. */
  export type Happening =
    | { kind: 'salvo'; firerId: string; targetId: string; gun: string; shells: number; hits: number; rangeYards: number; firedAt: SimTime; radar?: true }
    | { kind: 'submarine'; boatId: string; targetId: string; fired: number; hits: number }
    | { kind: 'torpedo'; firerId: string; targetId: string; torpedo: string; air?: { flightId: number; section: number } }
  ```

  `SimState.happened: Happening[]`, pushed where the caller knows the firer: where a salvo lands in `battleStep`
  (`engagement.ts:547`), where `stepTorpedoes` reports a hit, where a submarine's attack is resolved
  (`combat/submarine.ts`). It is like `state.effects` (`state.ts:409`), which is also there only to be looked at. It
  changes the state's shape, so `STATE_FORMAT` goes up by one. Air attacks need no line: a section's run already
  holds its hits.
  - *Why not work it out from outside.* Hits could be had by comparing the target's count of shell hits before and
    after a tick. Where two ships' salvos land on one target in the same second, which is ordinary when a column
    fires on one ship, the hits cannot be told apart. The outbox is five lines of code and exact.
  - Shore batteries and ships' bombardments (bases-build, staff-build) and a kamikaze's crash (`kamikaze-design.md`)
    each add a member when they are recorded: one line each, in name order.

### 4.4 Blows, and what makes a battle

An engagement is too narrow to be a battle: it ends after thirty quiet minutes, and a carrier battle has none.

- **A blow** is any of: a salvo landing with or without hits; a torpedo fired; a section's attack from the air; a
  meeting of a strike with fighters; a submarine's attack; and, when built, shore guns firing and a bombardment.
  Each blow has a time, a place (where it landed), and the ships and bases on both ends.
- **A battle is the blows that share a ship or a base, each within 18 hours of the one before and within 500 nmi of
  the first.** Ships, not task forces, because task forces are re-formed. A carrier whose aircraft struck is a party
  to the blow; so is a base whose aircraft did. A battle is closed once 18 hours have passed with no blow, or at 96
  hours whatever happens, when the next blow opens a new one.
  - 18 hours, judgement: a night action and the air strikes on its cripples the next morning are one battle; the next
    night's action is another. 500 nmi, judgement: two carrier forces striking each other from 250 nmi apart land
    their blows 250 nmi from each other. 96 hours, judgement: so that a campaign fought night after night in one
    place is several battles and not one.
- **A ship that sinks after her battle has closed is still entered in its report**, by the hit that dated her (4.8),
  for 30 days after (judgement). The report can be added to; the recording cannot.
- **Weight**, in the score's own points (`WARSHIP_VALUE`, `combat/submarine.ts:52`): points of ships sunk on both
  sides, plus half the points of ships crippled, plus one point for each 20 aircraft lost. Crippled is as the
  simulation already tells it: best speed under half, or no main turret working (`engagement.ts`, `report`). The half
  and the 20 are judgement: at 20, a fleet carrier's air group of about 70 is 3.5 points beside her own 10.
- **What is kept of a battle:**

  | Weight, or who commanded | Kept |
  | --- | --- |
  | Under 1, and no force of the player's own took part | Counted in the day's tally by kind. No report |
  | 1 or more, or a force the player commanded fired or was fired on | A report (4.10) |
  | 3 or more, or a force the player commanded | A report, and the recording, while it is among the 40 of the war with the highest keeping score |
  | Marked "Keep" | The recording, always |

  The keeping score is the weight, doubled where a force the player commanded took part. A force the player commands
  is one of the player's side that is not the staff's (`taskForce.staff`). The thresholds 1 and 3 and the 40 are
  judgement, to be set again from the counts of the first build step (10.3).
- Every battle is recorded closely while it is open, since its weight is not known until it is over. Most are then
  dropped to a report or a tally. Few are open at once.
- **Its name** is built from what it was and where: "Night action off Lunga, 9 August 1942"; "Carrier battle 240 nmi
  north-east of Midway, 4 to 6 June 1942"; "Submarine attack off Truk". Night or day is the light at the first shot.
  The place is the nearest base within 60 nmi, else a bearing and distance from the nearest. Where history has a
  battle in those waters the report says so (4.11).

### 4.5 A battle's recording

One battle, closely. Times are whole seconds from its opening. Positions are whole millionths of a degree (0.11 m,
finer than the chart's finest scale of 200,000 pixels a degree needs).

| Part | A row holds | Bytes a row |
| --- | --- | --- |
| Cast | id, name, class id, type, navy, side, length, beam, her force's name | about 60 |
| Ships' tracks | time, latitude, longitude, heading, speed | 16 |
| Ships' condition | time, ship, what changed, its value | 8 |
| What each side saw | ship, from, to, how (eye, radar, gun flash, lit, from the air), how well made out | 12 |
| Salvos | fired at, seconds of flight, firer, target, gun, shells, hits, range, laid by radar, shown to the other side | 14 |
| Torpedoes | fired at, firer, type, course, speed, run, how it ended and on whom, when sighted | 20 |
| Star shells, smoke | as `StarShell` and `SmokePuff` in the state | 20 |
| Flights | cast (side, home, mission, aircraft by type), track at 1 nmi, meeting, each section's run | 12 a point |
| Sightings | time, whose, of which force, where reported, how well made out, by what | 24 |
| Messages | the message as told, for each side | about 100 |
| Damage in words | time, ship, the line | about 60 |
| Light | daylight and moon at the battle's place every ten minutes | 2 |
| Readiness | force, caught at, ready at; each force's orders at the opening and at the close | 16 |

- **The prelude.** Who found whom first is decided before the first shot. The recorder keeps the last 24 hours
  (judgement) of sightings in a ring, some 20 KB (worked: at most 817 to 945 new contacts a day, at 24 bytes).
  When a battle opens it takes from the ring the sightings of the ships in it, and takes their tracks for those
  hours from the war record (4.6). The timeline of a replay starts there.
- **Tracks are thinned as they are recorded.** A point is kept only when the ship has left the straight line from
  the last kept point by 20 yards, or her heading or speed has left the even change between them by 2 degrees or
  1 knot. The method is the opening window: from the last kept point each new position narrows the cone of
  directions that would still pass within 20 yards of every position since; when a position falls outside the cone,
  the one before it is kept. One comparison a ship a tick, and nothing stored for a ship steaming straight.
  - Worked: a ship turns on a circle of radius 2.75 lengths (`TACTICAL_DIAMETER_LENGTHS` 5.5, `kinematics.ts:29`).
    A chord strays from its arc by radius × angle² ÷ 8, so 20 yards (18.3 m) allows 38 degrees of turn between points
    for a destroyer of 120 m and 26 degrees for a battleship of 260 m: five to seven points for a turn of 180 degrees.
  - 20 yards is judgement: a sixth of a destroyer's length. It is one pixel at the scale the chart's battle view
    opens at (6,000 pixels a degree, `App.tsx:571`) and 33 pixels at the closest the chart goes (200,000). It is to
    be tightened if ships in column look ragged up close (10.2).
- **Positions of salvos and torpedoes are not stored.** A salvo is drawn from where its firer was when it was fired
  to where its target was when it landed, both from the tracks. A torpedo runs straight on its course at its speed
  from where its firer was.
- **Size, worked on stated guesses, to be measured (10.2):**
  - Tracks: 50 to 150 points a ship in a two-hour action (judgement: ten to twenty changes of course, and keeping
    station). Seventeen ships, as in the bench of Savo Island: 13 to 40 KB. Forty-one, as in the bench of Surigao
    Strait: 32 to 96 KB.
  - Salvos: a turret fires every 60 ÷ (rounds a minute × 0.4) seconds in action (`ACTION_RATE`, `engagement.ts:45`),
    a fifth slower at night. An 8-inch gun of 3 rounds a minute fires every 50 to 60 seconds; a 5-inch of 15 every
    10 to 12 (rates from `src/data/guns/`). Some 1,500 to 3,000 salvos for a Savo, 3,000 to 6,000 for a Surigao
    (judgement): 21 to 41 KB and 41 to 82 KB.
  - Messages, about 100 to 150 at a hundred bytes: 10 to 20 KB. Damage in words: about 12 KB. The rest: about 5 KB.
  - **A battle like Savo Island: 60 to 120 KB. One like Surigao Strait: 110 to 250 KB. A two-day carrier battle: 50
    to 120 KB**, most of it the ships' tracks under air attack. As a packed file perhaps a third of that (judgement;
    the save's own JSON packs to 16%, but these are already tight numbers).
  - If a measured battle passes 512 KB (judgement), the secondary batteries' salvos that hit nothing are merged into
    runs: first and last time, count, shells.
- A recording is closed when its battle closes and never changes after. It is given a key of the war, the time it
  opened and a sum of its contents, so that the same battle fought two ways from one save is two recordings.

### 4.6 The war record

The whole war, thinly. One value, kept beside the state, saved with it.

| Part | A row holds | Bytes | By the war's end (worked) |
| --- | --- | --- | --- |
| Forces the player commanded, and the staffs' operations | header (side, kind, name, formed, ended, ships) and a track thinned to 2 nmi | 36, and 8 a point | 2,700 sorties at 20 points: 0.53 MB at most |
| The staffs' convoys and submarine patrols | header (side, kind, formed, ended, number of ships) and a track thinned to 10 nmi | 16, and 8 a point | 21,000 at 4 points: 0.96 MB at most |
| Bases changing hands | time, base, new holder | 8 | a few hundred: under 5 KB |
| Sinkings | time, ship, place, how, in which battle, seen by the enemy | 16 | 2,000: 32 KB |
| The score each day | the truth, and what each side knew, in points | 24 | 1,346 days: 32 KB |
| Lesser actions each day | counts by kind | 8 | 11 KB |
| Battle reports | 4.10 | 0.5 to 1.5 KB | 150 to 400 battles (judgement): 0.1 to 0.6 MB |
| Battles still open | their recordings so far | | under 0.5 MB |

- **How many task forces a war forms is not measured.** The staffs' own limits bound it: two convoys a day a side of
  each kind (`CONVOYS_A_DAY`, `logistics/convoy.ts`), four patrols a day (`PATROLS_A_DAY`, `combat/submarine.ts`),
  and the 705 to 1,191 operations measured in 600 days. Taking two kinds of convoy and both sides, that is eight
  convoys, eight patrols and two operations a day at the very most: 18 a day, 24,000 in the war. The table takes
  that ceiling. Half of it is likelier.
- **The budget is 2 MB by August 1945** (judgement). The table's ceilings come to 1.6 MB of tracks and events and
  up to 0.6 MB of reports: just over the budget at the very worst, and likely half of it. If the first build step
  measures more, the staffs' convoys go down to a departure and an arrival on a stored lane, 16 bytes a sailing, and
  a submarine on station to a mark at her area for the days she was there.
- **Positions** are whole hundredths of a degree (0.6 nmi). Tracks are thinned by the same opening window as a
  battle's, across the track by the bound given, along it by five times that.
- **Sightings are not kept for the war.** Contact numbers reach 490,000 to 567,000 in 600 days (measured, a
  ceiling): up to 1.1 to 1.3 million in the war, some 15 MB at 12 bytes each. The war's replay therefore cannot
  show what you thought the enemy was doing between battles; within a battle it can.
- **Ships are named by id only** in the war record, with the name from the present data and the id where she has
  gone from it. A battle's recording carries its cast in full; the war's would be 100 KB of names.
- **A save without a record** (made before this was built, or loaded from an old file) starts one on the day it is
  loaded, and the replay says "Recorded from 14 March 1943".

### 4.7 What a side knew: the cut

`CLAUDE.md`: "The interface never gets the state itself, so it can't show what a side hasn't seen." A recording holds
the truth, so the interface never gets a recording either. **It gets a cut.**

- The worker holds the recordings. The page asks for a battle or the war with eyes: `own`, `truth` or `enemy`. The
  worker builds the cut and sends it. **`truth` and `enemy` are refused unless that war has ended** (`state.ended`
  for the war in progress; a flag in the save's summary for a saved one).
- **The `own` cut of a battle holds:** your ships entirely; an enemy ship's track only inside the times your side
  saw her, with how well she was made out; salvos, star shells, smoke and torpedoes only where they were shown to
  you; the sightings and messages your side was given; your own ships' damage in words, none of the enemy's; your
  claims, not the enemy's losses, except those you saw.
- **No rule of what a side sees is written twice.** The tests of `view.ts` that decide what a view holds (an enemy
  ship's mark, `view.ts:1072`; shells, star shells and smoke, `battleLight`, `view.ts:1046`; a strike's sight of the
  ships it attacks, `buildView`'s `watch`) are drawn out into functions that both `buildView` and the recorder call.
  The recorder calls them at the time, for both sides, and stores the answers. A test holds the two together (9).
- **Both sides are recorded always**, since either may be the player's, and a war run without the interface has no
  player at all.
- **This is a rule of the interface, not a lock.** A save file is the state as JSON and anyone can read the truth
  out of one with a text tool. The cut keeps the game from showing it; that is all the rule has ever done.
- Where a design gives a side a wrong or partial cause, the cut carries what that side was told and the recording
  keeps the truth. `mines-design.md`, call 5: a ship lost on an unknown field is "Mine or torpedo, cause not known"
  in the `own` cut and a mine in the `truth` cut.

### 4.8 The moments, and how they are found

Each is found by a rule from the recording, with no judgement at the time of play. One per line, in name order in
the code.

| Moment | Found from | Whose eyes it needs |
| --- | --- | --- |
| Abandoned | the ship's condition | her side's, or truth |
| Admiral lost | an admiral's `killed` newly set (`unit/admiral.ts:122`) | that side's, or truth |
| Broke off | a force's battle mode turning to `retire` | its side's, or truth |
| Caught unready | `caughtAt` set with `readyAt` later | that side's, or truth |
| Crippled | best speed under half, or no main turret working | her side's, or truth |
| Deck out | a carrier that can no longer fly aircraft | her side's, or truth |
| First fire | each side's first salvo or torpedo | the firer's; the other side's when the shells were shown to it |
| First hit | each side's first salvo with hits, from the outbox | the target's; the firer's as a claim |
| First sight | the first time a side saw any ship of the other, and by what | that side's |
| Found | a side's first sighting of the other's force in the prelude, and by what | that side's |
| Magazine | "Blown up by a magazine explosion" (`sinkShip`) | any that saw her |
| Raid met | a strike's meeting with fighters | either's |
| Raid missed | `strikeMissed` | the striker's |
| Raid struck | a section's run with hits | the target's; the striker's as a claim |
| Strike launched | a flight on a strike leaving its deck or field | the striker's |
| Sunk | `ship.sunk` | her side's; the other's where `sunk.seen` |
| Torpedoes fired | three or more torpedoes from one ship within a minute | the firer's; the other's when sighted |
| Torpedo hit | the outbox | the target's; the firer's as a claim |

- **A moment's weight** is the points of the ship or ships it concerns; the "first" moments and "caught unready"
  always rank above the rest. The timeline marks the 24 weightiest (judgement) and the list has all.
- **The dating hit.** Each ship crippled or lost is dated to the last hit she took before she was first crippled, or
  before she was abandoned or sank if she never was. The hits up to then are "what crippled her", counted by arm:
  shells by calibre, torpedoes, bombs. No hit is weighed against another; they are counted.
- **The decisive interval** is the shortest stretch of the battle that holds the dating hits of ships worth half or
  more of the losing side's points lost. The timeline brackets it. In history's Savo Island it would be roughly 01:43
  to 02:16 by the times of section 3.3; that is an illustration only, since which hit dated Quincy is not something
  the page says.
- **The losing side** is the one that lost more points. If neither lost a point, or the two are within a fifth of
  each other, the battle is "indecisive" and the report says that and names no cause.

### 4.9 What decided it

A replay is worth watching when it ends in an answer. The report gives up to three, each a sentence with its
figures, each found by a rule. None is an opinion: each is a fact about the battle that passes a stated test, and the
sentence is the fact.

| Factor | The test | What the sentence gives | Shown to |
| --- | --- | --- | --- |
| **Surprise** | A quarter or more of the hits the loser took fell before its force was ready (`readyAt`) | When it was fired on, when it saw the enemy, when it was ready; the ships hit before then | the side surprised, at once; the other with the truth |
| **Seen first** | The winner's first sight led the loser's by 5 minutes or more (surface), or its first finding in the prelude by an hour or more (carriers) | Both times, and by what: eye, radar, aircraft, submarine | the truth |
| **Torpedoes** | Ships worth half or more of the loser's lost points had been torpedoed before their dating hit | Fired and hit, the ranges, the ships | the truth; the firer before then as claims |
| **Gunnery** | 20 hits or more, at twice the loser's rate of hits a shell | Both sides' shells, hits and rates; the share laid by radar | the truth |
| **Radar** | The winner's first sight was by radar and the loser had no set that saw | The set's ship, the range | the truth |
| **Light** | The loser's ships were lit (flares, star shell, searchlight, fires) for half or more of the time they were under fire, and the winner's for under a tenth | The ships, the times, what lit them | the truth |
| **Weight** | The winner's ships that fired or were fired on were worth 1.5 times the loser's or more | Ships and points on each side | the truth |
| **Struck first** | Carriers: the winner's first strike with hits landed an hour or more before the loser's, or the loser's never did | The times; the strikes that missed and why (`whyMissed`) | the truth |
| **Decks caught** | Carriers: a carrier lost or with her deck out was hit with armed aircraft aboard | The ship, the aircraft (damage-build's hangar load) | her side, at once; the other with the truth |
| **Fighters** | A tenth or more of the loser's striking aircraft were shot down before they attacked, or the winner's raids met no fighters | Aircraft met, shot down, warned or not | the truth |
| **Damage control** | A ship worth a fifth of the loser's lost points sank more than 6 hours after her last hit, or one that bad was saved | The ship, the hours, the line from her damage in words | her side, at once; the other with the truth |

- **Ranking.** Factors that pass are ordered by the share of the loser's lost points on the ships they touched
  (the ships hit before ready; the ships torpedoed; the ships lit), and those of the whole battle (seen first, weight,
  radar) by how far they pass their test, after any ship-level factor of a half or more. The top three are shown and
  the rest are under "More".
- **In your own eyes during a war** the report can say only what your side knew: that you were fired on before you
  saw anything, what you fired and what you claimed, what you lost and what crippled it. The full answer waits for
  the truth. The report says so in a line: "What decided it will be known when the war is over."
- **What was left undone.** Beside the factors, each force's orders at the opening and whether they stood at the
  close: "Eighth Fleet: to attack the transports off Lunga. Retired at 02:20 with the transports untouched." The
  orders are the force's mission in the state; no new rule.
- **Every threshold in the table is judgement, to be fitted.** The fitting is section 9's test: each historical
  bench, run from its historical setup, must name the factors its record names. Where a threshold has to move to make
  that so, it moves, and the table here is corrected with the bench that moved it.
- **What you claimed against what was so**, with the truth: your claims in the battle (`Claim`, staff-build) beside
  the enemy's real losses, ship by ship. Where claims are not yet in the build, the line is left out.

### 4.10 The report

A battle's report is data, not text: the page builds the sentences, so they follow the interface's wording. It
holds: the name's parts (4.4); opening and close; place; light and weather at the first shot; each side's forces,
their admirals and orders; each ship's line (condition at the close, rounds and torpedoes fired, hits made by arm,
hits taken by arm, crew lost, when sunk and how); aircraft flown and lost; the moments; the dating hits and the
decisive interval; the factors with their figures; the claims; the ids of the engagements it gathered, so an
admiral's record can be joined to it; the recording's key, if one is kept. 0.5 to 1.5 KB (worked from that list).

The report is cut like a recording: the worker sends the page the report as its eyes are entitled to it.

### 4.11 History beside it

In three layers, cheapest first.

1. **Each ship's fate in history**, from the ship's own data (`fate`: kind, date, how). In any report: "Quincy: sunk
   here, 14 November 1942. In history: sunk at Savo Island, 9 August 1942." No new data.
2. **The war beside history's**, from `historyAt` and each base's recorded holders: in the war's replay, the score's
   line beside history's; a base held by other than its historical holder on that date ringed in history's colour;
   losses by type beside history's to that date. No new data.
3. **A battle beside its own in history.** New data, `src/data/battles/`, one sourced entry a file (section 6).
   - *Same waters:* the battle's place is within the entry's radius. The report says "Fought in the waters of the
     Battle of Savo Island (9 August 1942)", whenever it was fought, and shows history's entry beside it.
   - *This war's version:* same waters, within 30 days of the date, and half or more of the entry's principal ships
     (cruisers and larger, both sides) present. The report is headed "This war's Battle of Savo Island" and the two
     are set line by line: date and hour, light, forces, minutes from first sight to first fire, how long it lasted,
     shells and torpedoes, losses, and what decided it.
   - The light on history's night is worked by the game's own sky for that date and place: nothing to source.
   - The 30 days and the half are judgement.
- Where the battle was not fought in history, layer 1 still speaks for every ship in it.

### 4.12 The war's replay: what a frame holds

Worked: at a month a second (2,629,800 times real time) a frame at 60 a second covers 12.2 hours. A convoy's
three-day run lasts 0.1 seconds. A battle is less than one frame. So nothing at this speed is drawn for as long as it
lasted; things are drawn for as long as an eye needs.

| What | How it is drawn | For how long |
| --- | --- | --- |
| A force | Its mark at its place, with its track behind it fading | The trail is the last 0.66 seconds of the player's time, whatever the speed: 20 days of war at a month a second, 16 hours at a day a second |
| A base | Its mark in its holder's colour | A ring when it changes hands, for 0.5 seconds |
| History's holder, where it differs | A second ring in history's colour | While it differs |
| A sinking | A flash, then a small mark that stays | A carrier's or a battleship's name beside it for 1 second: some 40 to 60 in a war, about one a second |
| A battle | A burst sized by its weight, then a mark that stays and can be clicked | The names of the 40 weightiest for 1.5 seconds: about one a second |
| The date | Month and year at a week a second and faster; the day below that | |
| The score | The timeline itself: your points and the enemy's as lines, history's as paler lines | |
| What differs from history | One caption at a time under the date: "Midway fell on 7 June 1942. In history it never fell." | 2 seconds; the weightiest waiting, the rest dropped |

- A caption is made by rule: a base changing hands that never did in history, or more than 60 days from history's
  date; a carrier or battleship sunk that survived, or more than 90 days from her historical fate (judgement).
- Worked: a frame draws the forces at sea (110 to 242 measured) and those whose trails have not faded (at most 18 a
  day for 20 days, 360): some 600 lines of at most 20 points. The chart draws more than that now.
- In your own eyes, during a war: your forces, the bases, your losses, the enemy losses you saw, the battles as you
  knew them, your score as you knew it against history. No enemy force.

### 4.13 Constants

All judgement unless marked; all to be looked at again with the measurements of section 10.

| Constant | Value | Marked |
| --- | --- | --- |
| `REPLAY_FORMAT` | 1 | |
| `BATTLE_GAP_HOURS` | 18 | judgement |
| `BATTLE_REACH_NMI` | 500 | judgement |
| `BATTLE_LONGEST_HOURS` | 96 | judgement |
| `PRELUDE_HOURS` | 24 | judgement |
| `LATE_LOSS_DAYS` | 30 | judgement |
| `REPORT_WEIGHT`, `RECORDING_WEIGHT` | 1, 3 | judgement |
| `RECORDINGS_KEPT` | 40 | judgement; the user's call 4 |
| `CRIPPLED_SHARE`, `AIRCRAFT_A_POINT` | 0.5, 20 | judgement |
| `BATTLE_TRACK_YARDS`, `_DEGREES`, `_KNOTS` | 20, 2, 1 | judgement; worked in 4.5 |
| `FLIGHT_TRACK_NMI` | 1 | judgement |
| `WAR_TRACK_NMI`, `WAR_TRACK_STAFF_NMI` | 2, 10 | judgement |
| `RECORDING_MOST_BYTES` | 512 KB | judgement |
| `WAR_RECORD_BUDGET` | 2 MB | judgement |
| `MOMENTS_MARKED` | 24 | judgement |
| `TRAIL_SECONDS`, `NAME_SECONDS`, `CAPTION_SECONDS` | 0.66, 1.5, 2 | judgement |
| The tests of 4.9 | as its table | judgement, to be fitted to the benches |
| `HISTORY_DAYS`, `HISTORY_SHIPS_SHARE` | 30, 0.5 | judgement |
| Points of a ship | `WARSHIP_VALUE` | the game's own |

### 4.14 Files

- **What a replay file is.** The save file's own make: JSON packed by the browser's gzip (`saveFile.ts:64`), with
  `kind: 'replay'` so the save loader refuses it and the replay loader refuses a save. It holds `REPLAY_FORMAT`, and
  either one battle (its recording and report) or a war (its war record and reports, without the battles'
  recordings unless asked). Ending `.kantai-replay`.
- **It holds the cut its maker was entitled to when it was made.** From a war still being fought, the `own` cut:
  otherwise writing a file and opening it would be a way round call 2. From a war that is over, or a war run without
  the interface, the truth, with both sides' knowledge.
- **It is untrusted when it comes back.** Checked against a schema before anything is drawn; 8 MB packed and 32 MB
  unpacked at most (judgement, an eighth of the save's limits); every index inside it checked to be in range; names
  shown as text only. It holds no code and changes no war. It is listed apart from saves and can only be watched.
- **Is it worth it?** Weighed:
  - *For:* it reuses the save file's writer, reader and limits, so it is small. It keeps a battle after the war's
    saves are deleted or dead. It is the way to look at a battle from a headless war: `scripts/headless.ts
    --replays <folder>` writes the war's record and its weightiest battles, and the game opens them. The full wars
    are next on the work order and today they are read as text. A bench can write its battle the same way, so a
    change to gunnery can be watched and not only counted.
  - *Against:* the game has no server and no player but the user and those given the build, so "sharing" has few
    takers; a file needs the game at a `REPLAY_FORMAT` that still reads it.
  - **Worth it, last, mostly for the developer's use.** Claude's view; the user's call 7.

### 4.15 Which rule wins where designs meet

| Meets | Rule |
| --- | --- |
| `CLAUDE.md`: the interface sees only a side's view | Kept, by the cut (4.7). The page never holds a recording |
| `CLAUDE.md`: a save of another format is refused | Kept for the state. The record beside it has its own format and outlives it (4.2) |
| `theatre-staff-design.md`, claims (staff-build `detect/claims.ts`) | The replay reads claims and never writes them. The staff never reads the record. Claims against truth appear only with the truth |
| `intelligence-design.md` | What intelligence told a side reaches a replay as the messages it sent, which are recorded for the battle. Estimates and plans are not recorded |
| `bases-design.md` (bases-build `combat/shore.ts`, `land/`) | Shore guns and bombardments are blows, each a new member of the outbox when recorded. A base can be a party to a battle. The fighting ashore is not replayed: a base changing hands is |
| `damage-design.md`, `japan-damage-control-design.md` (damage-build, carrier-results) | A ship's condition in a replay is what was recorded, never the damage rules run again. Her damage in words and `damageReport` messages are the source for "Damage control" and "Decks caught" |
| `kamikaze-design.md` | A crash is a blow from the air: one more member of the outbox |
| `submarine-design.md` | A submarine's attack is a blow. A patrol is a thin track, or a mark on station if tracks prove large |
| `mines-design.md`, call 5 | "Mine or torpedo, cause not known" holds in your own eyes; the truth shows the mine (4.7) |
| `admirals.md` | A report lists the admirals and holds its engagements' ids, so each admiral's record of the action can be shown with it. The replay changes no record |
| `sound-design.md` (the same night) | It plans its sounds from the view the page holds and the page's clock, and reads nothing else (its section 7). A replay's scene has the same battle parts, so it can be handed the scene and the replay's clock and its own table of speeds (its 4.6) then governs: full at 1 and 10 seconds a second, the cannonade at a minute, nothing faster. **Theirs wins on what is heard.** One rule from here: a message shown in a replay rings no alert's signal, because nothing is happening now |
| `intelligence-play-design.md` (the same night) | Its looks at bases, its warnings and its radio fakes are things a side came to know or was made to believe. When built, each is a new part of the war record (a look: when, where, by whom, what was counted; a few a week), added without a raise (4.2), and shows in a battle's prelude as a moment. **4.7's rule holds:** in your own eyes a fake is what you believed; with the truth it is shown as the fake it was, which is the best thing a replay could add to that design |
| `guided-orders-design.md` (the same night) | A guide in progress is held while a replay is open, as the war is, and its panel keeps its place. No replay control is a step of any guide it lists. Where its panel sits is theirs to say; the band keeps to the chart's top |
| `start-1944-design.md` (the same night) | The war record starts where the scenario starts, and `historyAt` already takes the start. Everything set beside history is by date, so it holds for any start. Worked: from its 6 June 1944 the war is 435 days, 14 seconds at a month a second |

## 5. What the player sees

Everything here is built and checked on the globe first, zoomed in and out, and on the flat chart second
(`CLAUDE.md`). The chart is one component drawing one scene in either projection, and a replay hands it a scene, so
nothing in this section is different on the flat chart except where it says so.

### 5.1 Opening one

| From | What | Opens |
| --- | --- | --- |
| The "Battle ends" alert, and the alerts of a strike returned and a ship sunk | A "Report" button beside "Go to" (`Alerts.tsx:137`) | The battle's report |
| The same lines in the message log | "Report" | The battle's report |
| The War panel | A "Battles" tab (`PanelFrame.tsx:33`): this war's battles, newest first, each with its name, its losses as you know them, and a mark where a recording is kept | The battle's report |
| The chart | A "Battles" layer among "Show on the chart" (`ChartLayers.tsx:11`), off as the chart first opens: a mark where each reported battle was fought | The battle's report |
| A battle's report | "Replay", the panel's own action at its foot | The battle's replay |
| The War panel | "Replay the war", at its foot | The war's replay to now |
| The saves list | "Replay" on each row, between "Load" and "To file" (`SavesList.tsx:131`) | That save's war, replayed, without loading it |
| The dialog at the war's end | "Watch the war" beside "New war" and "Close" (`WarEndDialog.tsx`) | The war's replay, with the truth |

- A battle still being fought has a report and a replay up to now. Nothing waits for it to close.
- "Replay" on a save's row is disabled in place, with why, where the save has no record: "Saved before replays were
  recorded." It is live where "Load" would refuse the save for its format.
- A report with no recording kept (4.4) has "Replay" disabled in place: "No recording of this battle was kept."

### 5.2 Replay mode

Opening a replay is a mode, like watching a strike. What it does to what is already on screen:

- **The war stops.** The clock is stopped and given back as it was when the replay is closed, as "Stop watching" does
  (`App.tsx:316`). The top bar's clock strip stays where it is, every button the same size, disabled, saying why:
  "The war is stopped while a replay is open."
- **Nothing on the chart moves.** The alerts keep their corner, the scale its corner, the chart's buttons theirs. A
  band comes across the chart's top where the strike's watch bar goes (`StrikeWatch.tsx`), two rows deep, and goes
  when the replay is closed.
- **No orders.** A replay's ships and forces can be pointed at and clicked for what they were, in the report beside
  it. No panel that gives an order opens.
- **The message strip at the window's foot** shows what your side had been told at the replay's clock, the latest
  last, and goes back to the war's when the replay closes.

### 5.3 The band

```
 Replay   Night action off Lunga, 9 August 1942     [ As you knew it | As it was | As the enemy knew it ]  [Tracks] [Stop at moments]   Close replay
 |<   <   Play   >    - 1 min a second +    |=====#==|====|======[==|=|===]=======|=========|     9 Aug 1942 01:43:10
```

- **Row 1.** The word "Replay" and the battle's or war's name. The eyes switch (5.6). Two switches: "Tracks" (on as
  a replay opens) draws each ship's track from the start to the clock; "Stop at moments" (off) stops the replay's
  clock at each marked moment. "Close replay"; Escape does the same.
- **Row 2.** To the start; to the moment before; "Play" or "Pause", one button of one size; to the moment after. The
  speed, with a step down and a step up and the speed between them in a space wide enough for the widest. The
  timeline. The replay's clock, in figures that do not shift as they change.
- **The timeline** runs from the start of the prelude to the close, or to now.
  - Night is shaded, from the recorded light.
  - A tick at each marked moment, taller for weightier, in the colour of the side it happened to. Pointing at one
    gives its sentence; clicking goes to ten seconds before it.
  - Two thin lines rising: the points each side had lost. In your own eyes the enemy's line is what you saw and
    claimed.
  - A bracket over the decisive interval.
  - A handle at the clock, which can be dragged. Clicking anywhere goes there.
- **Speeds of a battle's replay**, by what a second covers, the first five of the war's own (`TopBar.tsx:66`): 1
  second, 10 seconds, 1 minute, 10 minutes, 1 hour. A surface action opens at 1 minute a second, so two hours pass in
  two minutes; a carrier battle at 10 minutes a second, so two days pass in under five.
- Every switch and button in the band keeps its place and size whatever is on or disabled. In a narrow window the
  name is cut short before any control gives way.

### 5.4 The battle on the chart

- **On opening** the chart goes to the battle: all its ships at the first shot, as close as shows them all. After
  that the chart is the player's to move, and the replay never moves it again.
- **Ships** are drawn as the battle view draws them now, from the same fields (7.2), at the positions the tracks give
  for the replay's clock. Between two kept points a ship is placed along the straight line and her heading turned
  evenly, so she moves smoothly at any speed, whatever the simulation's step was.
- **Tracks** are the classic chart of an action: each ship's line from the start to the clock, a tick across it every
  ten minutes, the hour written at each sixth. Your side's in the chart's own colour, the enemy's in the colour
  contacts have. In your own eyes an enemy ship's track is drawn only for the times you saw her, broken where you
  did not.
- **Salvos, splashes, hits, torpedoes, star shells and smoke** are drawn as the battle view draws them. A splash or
  a hit shows for 12 seconds of the battle (`EFFECT_SECONDS`, `engagement.ts:34`) or a quarter of a second of the
  player's time, whichever is longer, so a hit can be seen at 10 minutes a second.
- **A carrier battle** has no ships within sight of each other. The chart shows the forces, the flights out and
  back, and, in your own eyes, the enemy as your sightings reported it: where the report put it, how old the report
  is, what it was taken for. When your strike arrives the enemy's ships appear as your aircraft saw them, for as long
  as they did.
- **Colour.** Today every task force drawn is yours and has your colour. In a replay with the truth a force of the
  other side takes the colour contacts have. Your side keeps its own colour whichever eyes are chosen.
- **On the flat chart** the same. At the scales a battle is watched at, the two projections differ by nothing an eye
  can see; the check is that tracks and ships lie together in both.

### 5.5 The report beside it

In the panel frame at the chart's top right (`PanelFrame.tsx`), open beside a replay and without one. Tabs:

- **Summary.** Name, date and hours, place. Light and weather at the first shot. Each side's forces, with their
  admirals and their orders. The result in a line: what each side lost. **What decided it** (4.9): up to three
  sentences with their figures, and "More". What was left undone. What you claimed against what was so, with the
  truth. Where the battle is fought in history's waters, the line saying so.
- **Moments.** The list, each a button that takes the replay to ten seconds before it.
- **Ships.** Each ship's line: her condition at the close; what she fired and hit; what hit her, by arm, and what
  crippled her; crew lost; and "In history:" her fate. Clicking a ship on the chart goes to her line. In your own
  eyes the enemy's ships are those you made out, as you made them out, with what you claimed on each and no more.
- **History.** Where the battle has a counterpart (4.11), the two side by side.
- **At the foot.** "Replay", or "Close replay" in one. "Keep", a switch, which holds the recording whatever the 40.
  "To file", when files are built.

A worked example, to show what the words come to. This is history's Savo Island written as a report would write it,
from the times of section 3.3; it is not something the game produced:

> **Night action off Lunga, 9 August 1942.** Fought in the waters of the Battle of Savo Island.
> Japan: 5 heavy cruisers, 2 light cruisers, 1 destroyer. Allies: 5 heavy cruisers, 4 destroyers, in two groups.
> Allies lost 4 heavy cruisers. Japan lost none.
> **What decided it.**
> 1. *Seen first.* Japan sighted the Allied picket between 00:44 and 00:54. The Allies' first warning was at 01:43.
> 2. *Surprise.* The southern group was fired on at 01:43 and the northern at 01:50; most ships were in Condition II.
> 3. *Torpedoes.* Torpedoes were in the water at 01:38, before the first shell. Three of the five cruisers hit had
>    been torpedoed.
>
> **Left undone.** Eighth Fleet retired at 02:20.

### 5.6 Whose eyes

One switch of three in the band: "As you knew it", "As it was", "As the enemy knew it".

- While the war is being fought the second and third are disabled in place: "Shown when the war is over."
- Changing it keeps the clock, the chart and the speed where they are. Only what is drawn changes.
- "As the enemy knew it" is the enemy's own cut: its ships entire, yours only where it saw them, its sightings of
  you where they put you, its claims. It costs nothing more to record, since both sides are recorded always, and it
  is the rarest thing a replay has to show: what the enemy thought it had sunk.

### 5.7 The war's replay

- **The same band.** The timeline runs from the war's first day to now or to its end; its two lines are the score,
  with history's paler beside them; its ticks are the battles, by weight, and the bases that changed hands. The
  steps to the moment before and after go from battle to battle.
- **Speeds**, by what a second covers: 8 hours, 1 day, 3 days, 1 week, 2 weeks, 1 month. Worked: the war from
  December 1941 passes in 67 minutes, 22 minutes, 7.5 minutes, 3.2 minutes, 96 seconds and 44 seconds. It opens at
  1 month a second: the whole war first, then slower where it matters.
- **On opening** the chart goes to the whole theatre. On the globe that is the Pacific turned to face the viewer.
- **What is drawn** is section 4.12's table.
- **Stopped**, the chart can be read: point at a force for its name and ships, at a battle's mark for its line.
  Clicking a battle's mark opens its report; "Replay" there opens the battle's replay over the war's, and closing
  that comes back to the war's replay at the same day.
- **The panel beside it** is the war's own: the standing at the replay's clock beside history's at that date; each
  side's losses by type beside history's; the bases that differ from history; the battles, each a button to its day.
- **At a month a second it is a time-lapse and is meant as one.** What it shows is the shape of the war: where the
  front went and how fast, which lanes ran, when the losses came, and where it left history. It is worth watching
  for the captions and the paler lines: the moments the war stopped being the one that was fought.

### 5.8 Keys

Added to the one list (`help/keys.ts`), each with "In a replay" as where it works. In a replay the clock's own keys
go to the replay's clock, since the war's is stopped.

| Key | What |
| --- | --- |
| Space | Play or pause the replay |
| + and − | The replay faster, slower |
| → and ← | To the moment after, before |
| Home | To the start |
| Esc | Close the replay |

Every control in the band carries a tooltip through `tip()` (`help.md`), with its key. No page of the Field Manual
is written here: that is the user's to ask for.

## 6. Data

Only stage 5 adds data: `src/data/battles/`, one battle a file, checked by a schema in `src/sim/data/schema.ts` like
every other kind, each naming its sources (`CLAUDE.md`, the historical data rule). The first eleven are the battles
the benches hold: Cape Esperance, the two night actions of Guadalcanal, the Java Sea, Savo Island, Surigao Strait and
Tassafaronga (`combat/benches.ts`); the Coral Sea, Midway, the Eastern Solomons and Santa Cruz (`air/airBench.ts`).

| Field | Holds |
| --- | --- |
| `id`, `name` | "savo-island", "Battle of Savo Island" |
| `from`, `to` | GMT, with the ships' zone, so both can be shown |
| `position`, `radiusNmi` | The waters |
| `kind` | Surface by night or by day, carriers, a landing |
| `forces` | Each side's ships by id, in their groups |
| `lost` | Each ship lost or crippled: when, how, by what arm |
| `times` | First sight by each side and by what; first fire; first hit; broke off |
| `spent` | Shells and torpedoes fired and hit, where a source gives them |
| `decided` | Factors, by the names of 4.9, each with a sentence and its source |
| `undone` | What the winner came for and left |
| `sources` | The pages, with the date each was opened |

Savo Island, as far as this design's reading goes. Everything in it is sourced to [Ws] except where marked:

- From 14:38 GMT on 8 August 1942, 01:38 by the ships' clocks eleven hours ahead (the bench's own figures,
  `combat/benches.ts`, read on carrier-results). Place about 9.16° S 159.86° E (worked: the middle of the bench's
  three groups); radius 40 nmi (judgement).
- Forces: as the bench has them. Japan: Chokai, Aoba, Kako, Kinugasa, Furutaka, Tenryu, Yubari, Yunagi. Allies,
  southern: Canberra, Chicago, Patterson, Bagley; northern: Vincennes, Quincy, Astoria, Helm, Wilson.
- Lost: Quincy 02:38, Vincennes 02:50, Astoria 12:15, Canberra scuttled. Chicago torpedoed at 01:47.
- Times: Japan's first sight between 00:44 and 00:54; torpedoes fired about 01:38; the Allies' first warning 01:43;
  searchlights and fire on the northern group 01:50; retirement ordered 02:20.
- Decided: seen first; surprise ("a fatal lethargy of mind which induced a confidence without readiness"); torpedoes
  (hits on Chicago, Vincennes and Quincy); light (flares at 01:43, searchlights at 01:50).
- Killed: Allies 1,077 by the page's summary box, whose figure differs from its text; Japan 58.
- Not found: shells and torpedoes fired by each side. The bench's own line has none for this battle.

The other ten have not been read for. Whoever builds stage 5 opens a source for each before its file is written;
the benches' `recorded` lines say what was lost but not when anything was seen.

The benches keep their own setups (headings, tracks, who is surprised). Making them read their ships and dates from
these entries would give one source for both; it is a tidy-up for after, and touches the benches on every branch.

## 7. Seams and files

### 7.1 New

| File | Holds |
| --- | --- |
| `src/sim/replay/types.ts` | `REPLAY_FORMAT`, the war record, a recording, a report, a moment, a factor, a cut |
| `src/sim/replay/recorder.ts` | The recorder's value; `afterTick(recorder, state, world)`; closing a battle |
| `src/sim/replay/blows.ts` | A tick's happenings and changes as blows; grouping into battles; weight |
| `src/sim/replay/tracks.ts` | The opening window; a position and heading at a time |
| `src/sim/replay/report.ts` | Moments, dating hits, the decisive interval, factors |
| `src/sim/replay/history.ts` | Matching a battle to the data's; a ship's fate; captions |
| `src/sim/replay/cut.ts` | `cutBattle`, `cutWar`, by eyes |
| `src/sim/replay/scene.ts` | `battleSceneAt(cut, time)`, `warSceneAt(cut, time)`: the parts the chart draws |
| `src/worker/records.ts` | The stores of records and recordings; the sweep |
| `src/worker/replayFile.ts` | Stage 6 |
| `src/ui/replay/` | The band, the timeline, the report's tabs, the hook that runs a replay's clock |
| `src/data/battles/` | Stage 5 |

`scene.ts` and `cut.ts` are pure and are the only part of the recorder the page runs: the page imports `scene.ts`
as it imports `formatTime` now.

### 7.2 Changed

- `src/sim/state.ts`: `happened: Happening[]`; `STATE_FORMAT` up by one (stage 2).
- `src/sim/step.ts`: `happened` emptied as a tick starts.
- `src/sim/combat/engagement.ts`, `combat/torpedo.ts`, `combat/submarine.ts`: one push each (4.3).
- `src/sim/view.ts`: its tests of what a side sees drawn out into functions, with no change to what a view holds
  (4.7). The existing tests of the view are the guard.
- `src/worker/simWorker.ts`: the recorder beside the state; `afterTick` after each tick; the record made with a new
  war, read with a load, written with a save.
- `src/worker/protocol.ts`: messages to ask for a battle's or a war's cut, for the war in progress or a save by
  name; to mark a battle "Keep"; one member a line in name order.
- `src/worker/saves.ts`: the database goes to version 2 with two more stores. `saveRecords`, keyed like
  `saveStates`: the war record of each save. `battleRecordings`, keyed by a recording's key: each recording once. A
  save's summary gains whether its war has ended and the keys of the recordings it uses. A save and its record are
  written in one transaction. Existing saves are untouched by the upgrade.
- `src/worker/saveFile.ts`: a save file may carry a `record`; one without still loads (call 8).
- `src/ui/chart/Chart.tsx`, `draw.ts`, `battle.ts`: the types of what they are given are narrowed to the fields
  they read, so a replay's scene, which has no more than those, satisfies them. Of a task force: position, id,
  speed, route, ships, heading, submerged, engaged, staff, side, out of fuel. Of a ship: type, name, length, beam,
  berth, battle, id, station, settled, damage, outline, navy, deck, conned, class. `draw.ts` colours a task force of
  the other side as a contact is coloured.
- `src/ui/App.tsx`: replay mode; `Alerts.tsx`, `WarPanel.tsx`, `SavesList.tsx`, `WarEndDialog.tsx`,
  `ChartLayers.tsx`, `help/keys.ts`: the ways in and the keys (5.1, 5.8).
- `scripts/headless.ts`: `--record`, and with stage 6 `--replays <folder>`.

### 7.3 Cost in simulation time

Worked, on guesses of what a comparison costs, to be measured (10.1). No model is simplified for it.

- A hot tick: one cone test and three flags compared for each ship in action, the outbox emptied. Sixty ships at
  some 50 nanoseconds: 3 microseconds.
- A theatre tick: one cone test for each task force at sea. 242 of them: 12 microseconds.
- A detection pass: each contact's time of last sight compared. Some 2,500 held at once (worked: about 880 new a
  day, forgotten after 72 hours): 25 microseconds, once in 300 seconds.
- A tick costs 0.2 to 2 milliseconds overall (worked: 480 to 4,700 ticks a second, section 3.2). **The recorder is
  under 1% of that on the fastest figure.**
- Memory: the war record, at most its 2 MB, and the battles open.

### 7.4 Storage

- A save's record is copied with each save: at most 2 MB beside a state of 1.6 MB and more. Autosave copies the
  state in 5 to 20 ms (measured, `interface.md`); the record is flat arrays of numbers and should copy faster
  (judgement, to be measured).
- Recordings are stored once each. A battle closing is written at once. One that no save names is removed by a
  sweep, run when a save is deleted or an autosave rolls off: it reads every summary's keys and deletes the
  recordings in none.
- A war at its end: four saves' records at 2 MB, and 40 recordings at 60 to 250 KB: 10 to 18 MB, against the browser
  room of section 3.4.
- A simpler and a tighter way were both weighed. Copying the recordings into every save is simpler and costs up to
  10 MB a save. Storing the war record in monthly parts shared between saves is tighter and needs the same sweep
  for a second store. The design above is between them: Claude's call, to be looked at again if 10.6 shows the
  records are most of what a war takes.

## 8. Build steps

Each is a build for Opus on a written brief, the split approved by the user first (`CLAUDE.md`). Each ends with the
tests of section 9 that belong to it, and the globe checked before the flat chart.

1. **Battles found and reported.** The recorder with what it can see without the outbox: blows from salvos fired,
   flights' runs, messages and each ship's counts before and after; battles gathered and weighed; reports without
   "who hit whom"; moments from messages and conditions. The `saveRecords` store. The War panel's "Battles" tab, the
   report's Summary and Ships tabs with each ship's fate in history, "Report" on the alerts. `--record` on the
   headless run, printing what section 10 asks for.
   - The report is cut to what your side knew from this first stage (4.7, 4.10): the enemy's ships as you made them
     out, the enemy's losses as you saw or claimed them.
   - Under `--record` the recorder thins the tracks and counts the rows a close recording would hold, to measure
     them, and keeps none.
   - No change to the simulation and no raise of `STATE_FORMAT`.
   - Worth having alone: the list of what was fought and what it cost, in a war played fast or run headless. And it
     settles the sizes and counts everything after depends on.
2. **A battle replayed, as you knew it.** The outbox. The close recording, the prelude, the `battleRecordings` store
   and its sweep. The `own` cut and the test that holds it to the view. The scene, replay mode, the band, the
   timeline, the keys, tracks. All the moments, the dating hits, the decisive interval. "Keep".
3. **The truth, once the war is over.** The eyes switch, the other two cuts, the enemy's colour. The factors that
   need the truth; claims against truth. "Watch the war" waits for stage 4; until then the dialog at the war's end
   has "Battles".
4. **The war's replay.** Thin tracks, bases, sinkings, the daily score. The war's scene and panel, its speeds, the
   score beside history's and the bases ringed (layer 2 of 4.11). "Replay" in the saves list and at the war's end.
5. **History beside it.** The eleven entries, each from an opened source. Matching, the History tab, the captions.
6. **Files.** A replay to a file and back, with its checks. `--replays` on the headless run; a bench's battle to a
   file.

Stage 4 does not need 2 or 3 and could come first if the war's time-lapse is wanted before the battle's replay.

## 9. Tests

None was run for this design. In `src/sim/replay/*.test.ts` unless said.

- **The recorder changes nothing.** The same seed run with and without it gives the same state, byte for byte.
- **Nothing in the simulation reads it.** No file under `src/sim/` outside `replay/` imports from `replay/`.
- **Tracks.** For a bench's battle recorded, every ship's position from her track at every second is within 20 yards
  of where she was, her heading within 2 degrees.
- **Who hit whom adds up.** For each ship, the hits in the salvo rows aimed at her equal the rise in her count of
  shell hits; torpedoes likewise; the shells in a ship's rows equal the fall in her rounds.
- **The cut is the view.** At sampled seconds of a recorded battle, the enemy ships the `own` cut gives at that
  second are the enemy marks of `buildView` at that second, for each side. And a property: no row of an `own` cut
  places an enemy ship at a time outside what that side saw of her.
- **The truth is refused** while the war has not ended, for the war in progress and for a save.
- **A report is cut too.** A report cut for a side names no enemy ship that side had not made out, and no enemy loss
  it had not seen or claimed.
- **Battles.** Two blows sharing a ship 17 hours apart are one battle; 19 hours, two. Blows sharing no ship are two
  battles however near. A battle past 96 hours closes.
- **Kept.** The table of 4.4 case by case; the 41st recording drops the lowest keeping score and never one marked
  "Keep".
- **Moments.** On the Savo Island bench: Japan's first sight is before the Allies'; "caught unready" is there for
  each force the bench marks surprised; the decisive interval lies inside the firing.
- **What decided it, fitted to the record.** Each bench run from its historical setup names the factors its record
  names. For Savo Island: seen first, surprise, torpedoes (section 6). For the other benches the expected factors
  are written into the test with their source when stage 5 reads for them; until then only Savo Island is held.
- **Formats.** A recording with a part the reader does not know still reads. One of another `REPLAY_FORMAT` is
  refused. One whose ship has gone from the data opens and names her from its cast.
- **A save and its record.** Save in the middle of a battle, load, play on: the battle's replay runs through the
  save with no break in any track. A stored save of another `STATE_FORMAT`: "Load" refuses, "Replay" opens.
- **The sweep** removes a recording no save names and no other.
- **History.** A battle made at Savo Island's place is "in the waters of"; with the date and the ships, "this war's".
- **Files.** There and back unchanged. Too large, the wrong kind, an index out of range: refused. A file written from
  a war in progress passes the cut's property test.
- **The interface** (`e2e/`): on the globe and then the flat chart, open a battle's replay, drag the clock, switch
  eyes at a war's end, close; the war's clock is back as it was. The chart's buttons, the alerts and the clock strip
  have the same boxes before, during and after. Every key is in the keys list (the existing test).

## 10. What to measure

The first build step prints these from headless wars of 100, 300 and 600 days; the later ones as they are built.

1. **The recorder's cost.** The same seed with and without `--record`: the time, and that the states are equal.
   Wanted: under 2% slower.
2. **A recording's size**, part by part, for each battle kept; the points a ship; how often what a side sees of a
   ship changes; how many puffs of smoke. Against 4.5.
3. **Counts.** Blows a day; battles opened, reported, at weight 3 or more; how many the player would have commanded.
   To set the thresholds of 4.4 and the 40.
4. **The war record's size**, part by part; task forces formed, by kind; points a track. Against the 2 MB.
5. **A hot tick beside a theatre tick.** Not measured anywhere this design could find.
6. **Storage.** What a war takes in the browser at its end, and how much of it is records.
7. **Saving.** The autosave's time with the record beside the state. Wanted: no more than 5 ms added.
8. **Drawing.** The time to build and draw a frame of a 40-ship battle's replay and of the war's replay at a month a
   second, on the globe. Wanted: 60 frames a second. The time to cut a war record and hand it to the page.
9. **A file's size** beside its recording's.

## 11. What not to do

- Do not put any of the record in the state. It would die with `STATE_FORMAT` and swell every save file.
- Do not let anything under `src/sim/` outside `replay/` read the record.
- Do not send the page a recording, or the truth "to be hidden by the interface". The worker cuts.
- Do not write a second rule of what a side sees. Draw `view.ts`'s out and call it.
- Do not re-run any model in a replay: not kinematics between points, not damage, not gunnery. A replay shows what
  was written down.
- Do not simplify a model to make recording cheaper (`CLAUDE.md`, modelling before speed).
- Do not convert a recording of an older `REPLAY_FORMAT`.
- Do not weigh one kind of hit against another to say what sank a ship. Count them and say what was counted.
- Do not write a sentence of the report that is not a counted fact.
- Do not move, resize or remove any control on entering or leaving a replay, or on switching eyes.
- Do not generate a historical battle's figures. An entry has a source or the field is left out.

## 12. What stays unbuilt

- **Replays by running the war again**, for the reasons of 4.1.
- **"Fight it again"**: starting a war from a battle's opening. It needs the whole state kept for each battle, 1.6 MB
  and more, and dies with every raise of `STATE_FORMAT`. The autosaves already give the last three points.
- **What you thought the enemy was doing between battles**, in the war's replay: sightings across the war are
  15 MB (4.6).
- **The enemy's movements during a war still being fought**, beyond the battles as you knew them.
- **The fighting ashore**, shown as more than a base changing hands.
- **A ship's full damage card at the replay's clock.** The report has her line and her damage in words.
- **Sound in a replay.** The sound design's to build, by its own table of speeds (4.15).
- **A film of a replay** as a video file. It would be the thing most easily shared, and the browser can record a
  canvas; but the band and the report are not on the canvas, and it is a different piece of work.
- **History's own battles as replays.** The data has where ships were at the first shot, from the benches, and no
  tracks after.
- **Two wars compared**, or replays put anywhere but a file.
- **A page of the Field Manual.**
- **Correcting `architecture.md`** where it says a war "can be replayed from its seed and command log" and that a
  command is applied "at the next tick". This design was allowed to write one file.

## 13. Other calls

Claude's, all judgement, none the user's yet. The user's are in section 1.

- The outbox in the state, against working hits out from outside (4.3).
- A battle as blows sharing a ship, and its three bounds (4.4).
- Weight in the score's points, with crippled ships at a half and aircraft at 20 a point (4.4).
- Every tolerance of the tracks (4.5, 4.6), and the two bounds for the war's.
- No sightings in the war record (4.6).
- The dating hit and the decisive interval, and hits counted, never weighed (4.8).
- The eleven factors and every threshold among them (4.9).
- The report as data, cut like a recording (4.10).
- The record copied with each save and the recordings stored once (7.4).
- `REPLAY_FORMAT` raised only for a change of meaning; new parts added without a raise (4.2).
- The band at the chart's top with its own speeds, the war's clock strip disabled in place and not borrowed (5.2).
- "Tracks" on and "Stop at moments" off as a replay opens; the "Battles" layer off as the chart opens (5.1, 5.3).
- "As the enemy knew it" as a third pair of eyes (5.6).
- The speeds a replay opens at (5.3, 5.7).
- A replay file's ending, limits and what it carries (4.14).
- Stage 4 able to come before 2 and 3 (8).
- This file was written in the worktree `overnight-designs`, as the night's instructions said.

## 14. Sources

Pages, opened overnight, 22 to 23 December 2026. What is quoted from each was seen on it.

- **[Cn]** Office of Naval Intelligence, Combat Narrative, "The Battle of Savo Island, 9 August 1942", with Admiral
  King's foreword of 8 January 1943 and the Naval Historical Center's.
  `https://www.ibiblio.org/hyperwar/USN/USN-CN-Savo/index.html` and `.../USN-CN-Savo-Fwd.html`. The titles of its
  charts and the forewords' words. The narrative itself was not read through.
- **[Fa]** Factorio wiki, "Replay system". `https://wiki.factorio.com/Replay_system`.
- **[Gf]** Glenn Fiedler, "Floating Point Determinism", Gaffer On Games.
  `https://gafferongames.com/post/floating_point_determinism/`.
- **[Ja]** Wikipedia, "Joint Army–Navy Assessment Committee".
  `https://en.wikipedia.org/wiki/Joint_Army%E2%80%93Navy_Assessment_Committee`.
- **[Mm]** MDN, "Math". `https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math`.
- **[Ms]** MDN, "Storage quotas and eviction criteria".
  `https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria`.
- **[Ws]** Wikipedia, "Battle of Savo Island". `https://en.wikipedia.org/wiki/Battle_of_Savo_Island`. The first
  100,000 characters of the page were read. A secondary source: whoever writes the data entry should take the times
  from the narrative of [Cn], or from Morison's history (not opened), and keep this as a check.

Not found, or not opened: the text of the language standard on `Math` (its page was cut off before the section); any
analysis of Savo Island by the Naval War College; a source for the other ten battles' times; any measurement of a
recording's size, of the task forces a war forms, or of a hot tick apart from a theatre tick.

The repository, read and not changed:

- Main, `5df2087f`: `CLAUDE.md`; `doc/README.md`, `architecture.md`, `build-order.md`, `interface.md`,
  `verification.md`, `help.md`, `mines-design.md` (for its form), `simulation/engagements.md`, `simulation/war.md`;
  `src/sim/step.ts`, `state.ts`, `command.ts`, `view.ts`, `core/clock.ts`, `core/random.ts`,
  `combat/engagement.ts`, `combat/kinematics.ts`, `combat/damage.ts`, `combat/submarine.ts`, `detect/messages.ts`,
  `detect/contacts.ts`, `war/score.ts`, `unit/taskForce.ts`, `unit/admiral.ts`, `logistics/convoy.ts`;
  `src/worker/simWorker.ts`, `protocol.ts`, `saves.ts`, `autosave.ts`, `saveFile.ts`; `src/ui/App.tsx`,
  `sim/useSim.ts`, `chart/Chart.tsx`, `chart/draw.ts`, `chart/battle.ts`, `war/WarPanel.tsx`,
  `war/WarEndDialog.tsx`, `save/SavesList.tsx`, `shell/Alerts.tsx`, `shell/TopBar.tsx`, `shell/ChartLayers.tsx`,
  `shell/StrikeWatch.tsx`, `panels/PanelFrame.tsx`, `help/keys.ts`.
- staff-build, `dea11b77`: `src/sim/detect/claims.ts`, and what `state.ts`, `step.ts`, `command.ts` and the
  messages add.
- bases-build, `ae3f6437`: what `state.ts`, `step.ts`, `command.ts` and the messages add (`shoreFire`,
  `bombardment`).
- damage-build, `dbc527b8`: what `state.ts` adds.
- carrier-results, `df450969`: `src/sim/combat/bench.ts`, `benches.ts`, `air/airBench.ts`, `air/types.ts`,
  `combat/damage/` (its files' functions), `damageReport`.

The four other designs of the same night were skimmed after this was drafted, for where they meet it, as they stood
in the worktree early on 23 December: `guided-orders-design.md`, `intelligence-play-design.md`, `sound-design.md`,
`start-1944-design.md`. None of them mentions a replay.

Measurements quoted and not repeated: `doc/verification.md` and `doc/interface.md`, as cited; and the printed
results of other jobs' headless wars of 22 December 2026, read from the job's temporary folder, which is not part of
the repository and will not last.
