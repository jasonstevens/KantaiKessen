# Help: teaching the game

How the game teaches itself: tooltips, game words that define themselves, the Field Manual, and the pieces still to
come. Code in `src/ui/help/`.

## What the user asked for (12 December 2026)

- The game "has become incredibly complicated", and people who never played that series of games "would find it
  kind of opaque". The user wants "ideas on how we can teach people how to play", and not "a big wall of text".
- Not pushy: "I don't want a lot of games to be too pushy with enabling stuff like that."
- A reference for the user too, while the design grows: "I'd like to be able to just get a quick reference and guide
  on how to do things and how systems work as appropriate."
- "Just want it all to be very natural and easy to figure out how to play."
- Order: "I would actually start with proper tooltips though and maybe a template of the field manual." Also chosen:
  "Why?" lines ("4 is great"), staff officer's notes ("So is six") and the keys card ("And 7"). "Hints and a guide
  are good."

## Rules

- **Nothing starts by itself.** No tour on first launch, no pop-up, and nothing to do with help stops the clock.
- **One switch, "Hints"** (Settings, the gear on the top bar), kept in the browser for every war and never in a save.
  On (the default), tooltips carry a line on what a control does and game words are underlined to define
  themselves; off, tooltips give a control's name and key only, and words are plain. The Field Manual and the
  panels' "?" are there either way, since they come only when asked for. A tooltip's "why" (why a control can't be
  used now) shows either way: it answers what the player just tried.
- **Layered:** a hover gives a line, a click gives a short page, and a walkthrough only if asked for.
- **Figures come from the simulation's constants**, never typed into help text, so help can't drift from the game.
- A switch never moves what is round it (`CLAUDE.md`): the "Show me" note keeps its room when empty.

## As built

- **Tooltips** (`TooltipLayer.tsx`, `tip.ts`): one tooltip for the whole game in place of the browser's `title`.
  A control carries `tip(name, { line, page, keys, why })` as data attributes, so it needs no wrapper and the chart's
  own buttons take it the same way. It shows after 0.45 seconds' rest, at once when moving between controls or on
  reaching one by the keyboard, and goes on a press, Escape, or a scroll that moves the control. No control in
  `src/ui/` uses `title` any more.
- **Game words** (`glossary.ts`, `Term.tsx`): `<Term id="lost" />` in running text, dotted underline while hints are
  on. The glossary is also a page of the manual.
- **The Field Manual** (`manual/`): opened by **?** or **F1** (at the page of the control under the pointer, else the
  panel open, else where it was left), by a panel's or sheet's **?**, or by the top bar's "?" button. It stands over
  the chart without blocking it or stopping the clock; Escape or **?** closes it. It has an index by group, a search of
  titles, summaries, keywords and glossary words, and under "Reference" the glossary, the keys and the credits.
  - **Credits** (`Credits.tsx`, 13 December 2026): every outside source the game is made from, with the credit and
    licence each asks for (`doc/data/sources.md`): OpenStreetMap ("© OpenStreetMap contributors", the Open Database
    License, linked to openstreetmap.org/copyright), GSHHG, NOAA's ETOPO relief, Natural Earth, the two typefaces, the
    front page's photographs and the ships' drawings, and the record's sources. It is the only credit: none is shown
    on the chart (the user: "I'm okay with a source credit. I just don't want to put it on screen").
  - `pages.ts` lists every page the manual will have, each with a one-sentence summary, so the index shows the
    whole manual from the start; a page not yet written shows its summary and says so.
  - `content.tsx` holds the written pages. Every page has the same shape: short points, pictures (`diagrams.tsx`),
    "Figures" read from the simulation, "On screen" ("Show me" buttons), and "See also".
  - "Show me" finds a control by its `data-guide` name, folds the manual to a tab under the top bar, and pulses the
    control three times (a still outline under reduced motion). Where the control isn't on screen it says where to
    find it.
  - Written so far, as the template: **Detection and contacts** and **Air operations**.
- `help.test.ts` checks every "Show me" names a control the interface has, every link is to a page, and every figure
  has a value; `e2e/help.spec.ts` plays it through in the browser.

- **Keys** (`keys.ts`, `KeysTable.tsx`): every key the game answers to is in one list, which the handlers test events
  against; a test fails on any other key compared by hand (Enter in a field excepted). Holding **?** shows the keys
  card until it is let go; tapping it opens the manual. The list is also the manual's "Keys" page.
- **"Why?" lines, on controls:** every disabled control gives its reason through `whyTip` (the first reason that
  holds), shown in amber in its tooltip with hints on or off; a test fails on a `disabled` control without one. A
  browser sends no pointer events to a disabled control, so one with a reason lets them through (`pointer-events:
  none`) and the tooltip finds it by the pointer's place.
- **"Why?" lines, on outcomes:** the reason rides in the message's `detail`, so the save's shape is unchanged.
  - A strike that finds nothing says whether it flew its whole hunt or its fuel cut it short, and how old the
    sighting it was sent on had grown if the contact is no longer held (`whyMissed` in `src/sim/air/flights.ts`).
  - A landing thrown back tells each side what weighed on the fight, in its own words: the garrison dug in, either
    side short of supplies, either side's warships within reach of the beach, each with its factor
    (`factorsOf` in `src/sim/land/invasion.ts`).
  - A carrier's deck held up for want of wind over it says so under "Turn into the wind" in "Air operations", with why
    its force isn't turning: its order to hold its course, an action, fuelling at sea, land to windward, or too little
    speed (`whyNoWind` in `src/sim/air/wind.ts`).
- **Staff officer's notes** (`staffNotes.ts`): twelve notes, each brought by kinds of message (a contact lost, a battle
  begun, a decision for damage control, a raid, a strike that found nothing, a force short of fuel, a ship running dry, a rendezvous for oil...). The first time one of its kinds
  comes in, in any war, the note takes the message strip's place with "Read more" (its page) and a way to dismiss
  it, and follows its message in "All messages". Once ever per note, kept in the browser; none while hints are off;
  messages already there when a war is loaded bring none. Settings has "Show staff notes again".

## Still to come

1. The rest of the manual's pages, once the user has seen the template.
2. More outcome reasons as the user meets outcomes that puzzle (a gunnery duel lost, a convoy late).
3. **Guided orders** (later): short task guides in a side panel, after the PuzzleRecord "Guide me" pattern, with
   "Take me there" and the same `data-guide` pulse.
