# The war: beside history, and its ending

- The war runs to 15 August 1945 unless one side reaches a decisive result first (the enemy's carrier and
  battleship strength destroyed and its key bases taken or cut off).
- The player's war is set beside the historical one on each date: bases held, ships and shipping lost and sunk, men taken
  prisoner.
- **There is no score for the player** (the user's decision, 23 December 2026: "I don't think it's a player element I
  really want", and "I don't think points actually add anything. You've still got the comparative"). The game had shown
  points against history and one of five results from decisive victory to decisive defeat, which was Claude's call, never the
  user's. No rating, medal or grade takes its place.

## As built

`src/sim/war/comparison.ts` sets the war beside history and `src/sim/war/ending.ts` ends it. Neither judges it.

- **Bases** are counted by their port, each side's now and on the same date in history (each base's `owners`). "War" shows
  how many in all.
- **Ships.** Named ships lost are counted by type. History's losses are the ships
  whose `fate` is sunk, scuttled or a constructive loss, from the day the war opened to the date. A ship lost after
  she had left the theatre (`leaves`) is not one of them, as Laforey, sunk off Italy in 1944. A converted ship
  counts as what she was when she was lost, in history and in the war alike: Chitose sunk in October 1944 is a light
  carrier, not a seaplane carrier.
- **Merchant ships and transports** are unnamed, so history has no count of them here: "War" shows each side's
  losses with "Not on record" beside them.
- **Prisoners** (23 December 2026). History's are in `src/data/prisoners/`, one file a surrender or battle, only where a page
  opened gives a figure and a day (`doc/data/sources.md`). Those since the war opened are added up to the date; before a side's
  first, "War" says "Not on record". The sum is less than all who were taken: smaller surrenders have no figure, and
  "War" says so. Malaya's 50,000 come all at once on 31 January 1942, since no page gives them by date.
- **What a side knows.** While the war goes on, a side counts only the enemy ships it saw go down (it
  had her force in sight), and history's column has all he lost, so the side's own count can look low. "War" heads them "Enemy ships seen to
  sink" and says this under them. Once the war is over it counts them all.
- **The ending.** Checked once a day. The war ends at 00:00 GMT on 15 August 1945. It ends sooner when a side
  has no carrier, battleship or battlecruiser afloat or still to arrive, and has lost half its harbours and
  fleet bases of those it held when the war opened, a fleet base counting as three harbours (`PORT_WORTH`). Once ended
  the clock stays stopped; a save keeps the ending. The dialog says which ending it was, with a short summary beside history.

## The score, a tool for measuring wars

`src/sim/war/scoreTool.ts` gives one figure for how far a war has gone from history, for the scripts that measure wars. It is not part
of the game: nothing but a script or a test may import it, and `scoreTool.test.ts` holds that. The figures are the
builder's, not the user's, and are there to be tuned.

- **Bases.** A fleet base counts 15, a harbour 5, an anchorage 2 (`PORT_WORTH`). A side's score for bases
  is what it holds less what it held on the same date in history.
- **Ships.** A named ship counts by her type, as a submarine weighs her as a target (`WARSHIP_VALUE`: a fleet
  carrier 10, a battleship 6, a heavy cruiser 3, a destroyer 0.5). A side's score for ships is history's losses
  of its own less its losses, plus the enemy's losses less history's of his. Merchant ships and prisoners don't count.
- **The result** is read from the score: 150 or more ahead of history is a decisive victory, 40 a victory,
  within 40 a draw, and the same behind a defeat and a decisive defeat. Both sides open level, at a draw. A side beaten outright
  has a decisive defeat, and its enemy a decisive victory, whatever the score.
- **Headless wars** (`scripts/headless.ts`, `scripts/staffWatch.ts`) print Japan's score each 30 days on all losses, and
  beside it on those it saw, and the ending if one comes; `scripts/fallsWatch.ts` prints it for bases and for ships. What a side saw leaves out the ships sunk out of its sight, while
  history's losses of the enemy's are counted whole: a score made on it is too low for the side, and no measure of a war.
