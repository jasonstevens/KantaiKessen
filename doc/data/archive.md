# The source archive

The original ship drawings, recognition manuals and research pages the data and the plans were made from are kept out
of the repo and off the user's disk, in a private S3 bucket (the user, 23 December 2026):

| | |
| --- | --- |
| Bucket | `kantaikessen-source-archive` |
| Region | `eu-west-2` (London) |
| Access | Private: all public access is blocked. The user's own AWS account; no keys are kept in the repo |
| Size | 10.7 GB, 24,633 files: 23,333 checked against their originals by MD5 on 23 December 2026, and 1,300 by size on 24 December |

Nothing in the build, the tests or the game reads it. It is for going back to a source: tracing a plan again from the
full-size drawing, or checking a figure. The plans the ships are traced from stay in the repo (`art/plans/`).

`manifest.tsv` at the top of the bucket lists every file with its MD5 and size. The folders:

| Folder | What it holds |
| --- | --- |
| `ship-drawings-japan/`, `ship-drawings-allied/` | Full-size drawings and recognition manuals for `art/plans/`, with the crops and scripts that made the plans |
| `class-data-allied/`, `class-data-japan/` | Sources for `src/data/classes/` |
| `ship-data/`, `ship-unsure/`, `missing-ships/` | Sources for `src/data/ships/`: records of movement, ships' histories, photographs' captions |
| `base-data/`, `bases-design/` | Sources for `src/data/bases/` and the fighting ashore: official histories, maps, gun and garrison lists |
| `old-facts/` | Sources for the facts that once rested on uboat.net: war diaries, patrol charts, ships' histories (`sources.md`, "Off uboat.net") |
| `unit-data/`, `aircraft-data/`, `fleet-level/` | Sources for ground units, aircraft and fleets |
| `freeboard/` | Hull depths: the American booklets of general plans, and the pages quoting Japan's tables (`doc/damage-design.md`, section 14) |
| `japan-damage-control/`, `damage-design/` | Damage reports and studies behind `doc/damage-design.md` and `doc/japan-damage-control-design.md` |
| `torpedo-damage/`, `patched-ships/`, `early-losses/` | Reports on ships hit, and what became of them: the hits along the hull, ships patched for passage, the first weeks' losses |
| `kamikazes/`, `kamikazes-2/`, `air-war/`, `troopships/`, `submarine-war/` | Sources for the kamikaze attacks, the air war against ships, the troopships and the submarine war |
| `mines-design/`, `overland-design/`, `kamikaze-design/`, `start-1944/` and the like | Sources for the design of that name in `doc/` |
| `experiments/` | Trial code from benches that was never committed |

To look, or to bring a folder back, with the AWS command line signed in to that account:

```sh
aws s3 ls s3://kantaikessen-source-archive/ship-drawings-allied/src/
aws s3 sync s3://kantaikessen-source-archive/ship-drawings-allied/src ~/Downloads/ship-drawings-allied
```

- **Keep it private.** Many of the pages are other people's copyright, saved for reference. Only what `art/plans/README.md`
  lists as public domain or Creative Commons may go in the game.
- **Adding to it.** New source files a job downloads go here when the job is done, not into the repo, and their lines are
  added to `manifest.tsv`. Leave out copies of the repo, installed packages, and pages of sites that bar Claude
  (`sources.md`), uboat.net among them.
- **`dist/`** isn't kept or archived: the game is to be deployed with AWS Amplify, which builds it (the user, 23 December 2026).
