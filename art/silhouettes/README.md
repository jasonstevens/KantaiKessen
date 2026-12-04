# Ship type silhouettes: the source drawings

Each ship type's symbol is the side profile of a real ship of that type, traced by `scripts/traceSilhouettes.ts`
from a public-domain drawing kept here. Run `npm run build:silhouettes` after changing a source or its settings;
it rewrites `src/ui/symbols/shipSilhouettes.ts`.

All are works of the United States Navy (its wartime recognition material), in the public domain, as held on
Wikimedia Commons. Nothing is taken from another game's art.

| Type | Ship | File | Source |
| --- | --- | --- | --- |
| Battlecruiser | Kongo class | `kongo.png` | As the battleship's, until a public-domain profile of a Renown-class ship is found. |
| Battleship | Kongo class | `kongo.png` | Commons, "Kongo class battleship drawing.png": a US Navy recognition drawing. |
| Destroyer | Fubuki class | `fubuki.jpg` | Commons, "Fubuki-class.jpg": Division of Naval Intelligence, December 1942. |
| Escort carrier | Sangamon class | `sangamon.png` | Commons, "Sangamon class CVE drawings.png": a US Navy recognition drawing. |
| Fleet carrier | Shokaku class | `shokaku.jpg` | Commons, "NH 111729 World War II Japanese aircraft carriers of SHOKAKU Class": Naval History and Heritage Command. |
| Heavy cruiser | Takao class | `takao.jpg` | Commons, "Takao class recognition drawings.jpg": ONI 41-42, October 1942. |
| Light carrier | Ryujo | `ryujo.jpg` | Commons, "Japanese aircraft carrier Ryujo, diagrams, 1935": US Navy recognition model drawings (Lot-2406-5). |
| Light cruiser | Sendai class | `sendai.jpg` | Commons, "Oni-Sendai.jpg": ONI 41-42, November 1942. |

The types added with the auxiliaries and submarines (armed merchant cruiser, cargo ship, escort, minelayer, oiler,
repair ship, seaplane carrier, seaplane tender, submarine, tender, transport) borrow the nearest of the profiles above
until a public-domain drawing of each is found: the script's `SOURCES` says which.

A type added to the data needs a drawing here and a line in the script's `SOURCES`. Other profiles in the same
series on Commons ("Category:ONI identification images"): Nagato, Ise, Mogami, Nachi, Aoba, Kuma, Natori, Tenryu,
Yubari, Katori, Asashio, Mutsuki, Minekaze, and the US battleship classes.
