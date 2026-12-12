# The Panama Canal

Asked for by the user, 12 December 2026, with the chart widened to Cape Horn ("Canal as a target and let's get Cape
Horn included"), and the rules below accepted as put to them ("Yep that's fine"). `src/sim/logistics/canal.ts`.

The canal is a door at the chart's edge, not a passage: the water east of it is drawn but no ship sails there
(`doc/data/sources.md`, "Water no ship may sail"). Its Pacific end is Balboa (`bases/balboa.json`, `canal: true`).

## Ships from the Atlantic

- A ship that came out from the Atlantic through the canal (`canal` in her record) no longer appears at her base on
  her day: she reaches the chart at Balboa and steams on to it. She arrives at Balboa on the day she passed the canal
  where her record has it (`canal.date`), else on a day worked back from her joining, so that at her class's
  cruising speed (`fuel.atKnots`), by the shortest way by sea and unhindered, she reaches her base on her historical
  day. A day on record more than 120 days before her arrival is not hers for that arrival, and is worked back too. A
  day worked back to before the war opens is the war's first hour.
- She sails under the staff (`retire` to her base), in one force with every other ship due there from the same door
  that hour, until the player takes her over. Her carrier's air group comes with her, as at a base.
- Which ships came through the canal: the United States' ships arriving after a war opens, decided as
  `doc/data/sources.md`, "Ships through the Panama Canal", says. Ships of other navies, and American ships built on
  the west coast, arrive as before.

## Ships recalled to the Atlantic

- An American ship recalled from the theatre (`doc/simulation/logistics.md`, "Recalls") goes home by the canal: from
  the first port she lies at after her day she sails to Balboa under the staff, and from Balboa she leaves the chart
  ("Ship withdrawn ... through the Panama Canal"). One laid up waits until she is fit. Ships of other navies leave
  from port as before. No American ship's record has a recall yet, so this waits on the data.

## The locks as a target

- A raid on Balboa may bomb its airfield, the ships in harbour, or the "Panama Canal locks". Over the locks the
  base's anti-aircraft fire is as over any base's field (no count of the canal's guns was found), and each bomber
  that bombs well (as for an airfield: so many bombers, their training and their bombs' weight) has a 15% chance
  of a hit on a gate or a lock's wall.
- Hits shut the canal for 14 days for one, rising evenly to 180 days for twelve, when Gatún Lake is as good as
  drained; more hits while it is shut lengthen the closure, counted from when it first shut. It repairs by itself.
  Japan's planners expected the I-400 class's aircraft to leave it "unusable for at least six months".
- The holder hears of it ("Canal shut": urgent, "The Panama Canal's locks are damaged: the canal is shut until about
  3 March 1943") and of its opening ("Canal open"). Balboa's panel carries a "Panama Canal" tile: "Open", or "Shut"
  with "until about <day>". The enemy knows only what his raid claimed.
- Balboa's defences are its own: its fighters (the 16th Pursuit Group at Albrook Field, in the scenarios' air
  groups) meet a raid as any base's do. Its coast guns are on record (`coastGuns`) but do nothing yet: no ship
  bombards a base.

## While the canal is shut

- A ship due through it waits for it if it opens within 25 days, the extra steaming round Cape Horn (New York to San
  Francisco is about 5,300 nautical miles by the canal and 13,100 by the Strait of Magellan: some 22 days more at 15
  knots, and a few more for the Horn's weather). Otherwise she goes round: she reaches the chart's east edge south of
  Cape Horn (57°S, 66.1°W) 25 days after she would have reached Balboa, and steams on to her base from there.
- A recalled ship at Balboa does the reverse: she waits in port for it to open within 25 days, or else sails under
  the staff to that edge and leaves the chart there (`leave`, "Leaving the theatre round Cape Horn").

## The enemy

- Japan's carrier raids (`doc/ai.md`) weigh the canal's locks among the enemy's airfields: as an airfield four times
  nearer than it is, and from as far as 7,500 nautical miles, where other raids go no further than 2,500. Its
  carriers go with an oiler where they could not get back without one, as on any raid.

## Left out

- Merchant shipping and supply that do not come by way of an arrival through the canal; no passage of the canal at
  the player's order; and no second door at the Cape of Good Hope.
