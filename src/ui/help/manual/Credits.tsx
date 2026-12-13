import type { ReactNode } from 'react'

/**
 * The game's credits: every outside source it uses, with the credit and licence each asks for (`doc/data/sources.md`).
 * None is shown on the chart (the user's call, 13 December 2026: "I'm okay with a source credit. I just don't want to
 * put it on screen"); OpenStreetMap's attribution guidelines allow a game's credits page for it.
 */

interface Credit {
  /** What in the game it is. */
  what: string
  body: () => ReactNode
}

const BASE = import.meta.env.BASE_URL

function Link({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}</a>
}

/** By what they are, in the order the page lists them. */
export const CREDITS: readonly { heading: string; credits: readonly Credit[] }[] = [
  {
    heading: 'The chart',
    credits: [
      {
        what: 'The coast in the confined waters and main harbours',
        body: () => (
          <>
            <p>
              © <Link href="https://www.openstreetmap.org/copyright">OpenStreetMap</Link> contributors. Map data from
              OpenStreetMap, made available under the <Link href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</Link> (ODbL),
              as processed into land polygons by osmdata.openstreetmap.de: at Pearl Harbor and Oahu, Tokyo Bay and Yokosuka,
              Kure and the Inland Sea, Sasebo, Maizuru, Truk, Rabaul, the Solomons, Singapore, Manila Bay, Leyte Gulf, the
              straits of the Dutch East Indies and the other harbours the game traces a channel into.
            </p>
            <p>
              The game&apos;s copy of that data, under the same licence, is in its files with its notice
              (<Link href={`${BASE}world/osm/README.TXT`}>README.TXT</Link>, <Link href={`${BASE}world/osm/LICENCE.TXT`}>LICENCE.TXT</Link>).
            </p>
          </>
        ),
      },
      {
        what: 'The coast at Kure and Yokosuka as it was in the war',
        body: () => (
          <p>
            Traced from maps of the US Army Map Service, public domain: at Yokosuka, its Japan City Plans 1:12,500 (AMS
            1902), Tokyo and Environs sheets 20, Yokosuka, and 21, Uraga (1946, compiled in 1945 from aerial
            photographs); at Kure, its Japan 1:50,000 (AMS L775) sheet 4649 IV, Kure (1946, compiled in 1945 from aerial
            photographs). Scanned images: <Link href="https://maps.lib.utexas.edu/maps/">University of Texas Libraries</Link>.
            Notes in the game&apos;s files (<Link href={`${BASE}world/wartime/README.TXT`}>README.TXT</Link>).
          </p>
        ),
      },
      {
        what: 'The coast and the land elsewhere, and where ships can sail',
        body: () => (
          <p>
            GSHHG 2.3.7, the Global Self-consistent, Hierarchical, High-resolution Geography database, by Paul Wessel and
            Walter H. F. Smith (University of Hawaii and NOAA), under the GNU Lesser General Public License, version 3 or
            later. The game&apos;s modified copy is in its files with its licence and notice
            (<Link href={`${BASE}world/coast/README.TXT`}>README.TXT</Link>, <Link href={`${BASE}world/coast/LICENSE.TXT`}>LICENSE.TXT</Link>).
          </p>
        ),
      },
      {
        what: 'The sea floor and the heights of the land',
        body: () => <p>NOAA&apos;s ETOPO1 and ETOPO 2022 global relief models, from the National Centers for Environmental Information; public domain.</p>,
      },
      {
        what: 'The land at the poles of the globe',
        body: () => <p>Made with <Link href="https://www.naturalearthdata.com">Natural Earth</Link>: its 1:50m land; public domain.</p>,
      },
    ],
  },
  {
    heading: 'Type',
    credits: [
      {
        what: 'The game\'s name',
        body: () => <p>Saira Extra Condensed, by Omnibus-Type, under the SIL Open Font License 1.1.</p>,
      },
      {
        what: 'The seal in the logo',
        body: () => (
          <p>
            Chongxi Small Seal (崇羲篆體), by the Chongxi seal script project of the Institute of Information Science,
            Academia Sinica, under Creative Commons Attribution-NoDerivatives 3.0 Taiwan.
          </p>
        ),
      },
    ],
  },
  {
    heading: 'Pictures',
    credits: [
      {
        what: 'The front page\'s photographs',
        body: () => (
          <p>
            By Hasuya Hirohata and Takeo Kanda (Yamato Museum), Capt W. L. G. Adams RN (Imperial War Museum) and the
            United States Navy (Naval History and Heritage Command); public domain. Each is credited in its caption.
          </p>
        ),
      },
      {
        what: 'The ships\' drawings',
        body: () => (
          <p>
            Traced from public-domain wartime recognition manuals and plans, and from drawings under Creative Commons
            licences, each credited in the Ship gallery beside its drawing.
          </p>
        ),
      },
    ],
  },
  {
    heading: 'The record',
    credits: [
      {
        what: 'Ships, aircraft, bases and where they were',
        body: () => <p>From the published histories and references named in each of the game&apos;s data files.</p>,
      },
    ],
  },
]

/** The Field Manual's page of credits. */
export function Credits() {
  return (
    <article>
      <p className="manual-group">Reference</p>
      <h2>Credits</h2>
      <p className="manual-summary">The sources the game is made from, and the terms each is used under.</p>
      {CREDITS.map(group => (
        <section key={group.heading}>
          <h3>{group.heading}</h3>
          <dl className="manual-glossary">
            {group.credits.map(credit => (
              <div key={credit.what}>
                <dt>{credit.what}</dt>
                <dd>{credit.body()}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </article>
  )
}
