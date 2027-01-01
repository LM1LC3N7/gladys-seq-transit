# TODO

## Decisions

- **Version 0.1.0** set by hand in package.json, the lock, the manifest and
  `docker_image` (first release; the Release workflow takes over after). No
  test pins it (`test/release.test.js` only checks that the four agree).
- **Base**: gladys-london-transit (lot 31, wave 1, APPROVED at r2, published),
  itself gladys-mississauga-transit (lot 30, APPROVED, r1 fixes in: monotonic
  age of the readings, line message bounded to 500 characters, headsign cut
  to 200), copied whole: `src/app.js` tested outside `index.js`,
  `src/devices/outage.js` (outage visible after 3 failures and 3 min, never
  frozen values), empty / headerless / stale alerts never "Normal", growing
  pause per source after 429/5xx (`Retry-After` kept), bounded bodies,
  monotonic clock, category `transport`, 30 s floor. The template's dead
  code (camera, light, plug, motion sensor, switch, weather station, scenes,
  widgets, weather and its test) is removed.
- **Access and terms re-checked 2026-12-10**: the Translink open data page
  lists the SEQ GTFS and GTFS-RT feeds, "Authentication is not required to
  use the feed", CC BY 4.0; all four feeds and the GTFS answered 200 from
  the VM without key or account. "Open data terms and conditions" read:
  CC BY; no endorsement may be suggested; no warranty, and the app gives a
  similar disclaimer, release and indemnity benefiting the State (best
  endeavours with its users); the Translink name, logo, brand, network maps
  and images need a prior approval (translink.opendata@tmr.qld.gov.au, three
  business days); the data may change or be removed without notice; terms
  may change without notice. No rate limit or polling rule published.
- **Disclaimer passed on** (review r1 I3): a "Data disclaimer" section heads
  docs/en.md and docs/fr.md (no warranty, check before you travel, release of
  the State and the authors, and indemnity of the State against claims
  relating to the use of the data: the terms' "release and indemnify"); the
  README and THIRD_PARTY_NOTICES.md carry it too; the manifest intro (en/fr),
  read at installation, says no warranty, release and indemnity in one
  sentence. Limit: a Gladys integration cannot make its users accept terms
  (no click-through); the terms ask for "best endeavours", which is showing
  it where the user installs and in the docs.
- **Attribution**: source + CC BY 4.0 (with the licence URL) + terms URL in
  README, docs/en.md, docs/fr.md, THIRD_PARTY_NOTICES.md (a test checks the
  four) and in gtfs/*.json; on the status line once everything is added
  (`NETWORK.attribution`: "Data: State of Queensland open data, CC BY 4.0,
  without warranty: check before you travel.").
- **No logo, no brand displayed**: the approval was not asked for, so the
  cover is the generated bus card of the sisters in colours of its own (dusk
  purple, jacaranda stripe); no displayed name carries "Translink": device
  prefix "Brisbane – ", `NETWORK.operator` "Brisbane", store name
  "Brisbane & SEQ Transit" (22 characters), lines device "Brisbane – Rail
  lines", widgets, messages. `test/manifest.test.js` fails on "Translink" or
  "TMR" in the manifest texts, the network names and every non-comment string
  of `src/` (URLs and the Transitous feed id aside). "Translink" stays in the
  brand notice and the attribution of the docs ("The Translink name,
  network, logo and images are the State of Queensland’s, used in public
  material only with its prior approval…": the terms' own wording, review r1
  M7, not a trademark claim they do not make).
- **Name**: "Brisbane" in the prefix, as the lot brief asks, for the whole
  of South East Queensland (a Gold Coast stop reads "Brisbane – …"): one
  word that every user of the network knows; "SEQ" is in the store name.
  Repository `gladys-seq-transit` (our gladys-translink is Vancouver).
- **Stop codes**: 6 digits, equal to the stop_id padded with zeros
  (`stopCodeDigits: 6`: "10" is typed for 000010). Stations (`place_…`) have
  no code and are left out of the table; their platforms are in it. Checked
  the stop_ids of the live TripUpdates (11,804 distinct on 2026-12-10): 11,756
  are stops of the table, none a station; the other 48 are not in the static
  GTFS either (55 predictions out of 42,488, shown without a stop). A code
  typed short is padded without question (`60010` → `060010`): the docs say
  to check the stop name shown at discovery (review r1 M2).
- **Versioned route_ids** ("333-4", "BRSH-5"): `NETWORK.routeKey` strips the
  version; the labels (`routeLabel`, with a fallback to the short name when
  the image's table does not know a new version) and the lines compare the
  short name. Checked 2026-12-10: every route_id of the live TripUpdates and
  Alerts is in the table.
- **Lines device**: the 12 suburban train lines, by terminus code (a rail
  short name is two codes), and the Gold Coast light rail (`L1`). Review r1
  I1: SEQ alerts name every route whose trains use the section concerned (a
  T5/T6 closure names 46 routes, BRSH and BRCL among them), so "a line = any
  route with one of its codes" disrupted 10 lines out of 12. Now a line has
  its own routes (`routeIds`: BRxx, xxBR and between its own ends, IPRW,
  SHSH…) and through routes (`throughRouteIds`: BNFG…). An alert disrupts a
  line only through an own route, and when its English title names lines
  (`places`: "Beenleigh", "Varsity Lakes", "Nambour"…) among those with an
  own route named, only those; every other line named gets a notice.
  Replayed on the 15 live rail alerts of 2026-12-10: the T5/T6 closures
  disrupt Beenleigh and Gold Coast only, the Shorncliffe closure Shorncliffe
  only, "Nambour to Central train delayed" the Sunshine Coast only, the
  others notices. Ipswich/Rosewood = IP + RW; Sunshine Coast = NA + GY. BR
  (Brisbane City) makes no line: an alert on BRBR changes nothing. Ids
  `airport`… `light_rail` are forever. An alert naming only stations or stops
  leaves the lines Normal (the sisters' rule, `stopAlertsAsNotices: false`):
  the SEQ alerts never name a route and a stop in one entity. Review r1 M1:
  a timetable change announced on stations only ("Beenleigh line timetable
  changes – Dutton Park to Salisbury", effect 6, `place_…`) is not on the
  line either; said in the docs. A station → lines table (from
  stop_times.txt, 306 MB) would turn it into a notice: left for later. Bus and ferry
  routes have no line device (hundreds of them).
- **Widget**: 13 lines and a status list capped at 10 rows by the core:
  `lineRows` lists the lines in trouble first and sums the others up in the
  last row with the worst status among them and how many share it ("4 other
  lines: 1 Notice", never "Normal" over a line in trouble); at equal status
  the lines keep their order (review r1 M6). The card title is the localised
  `linesName`, cut per language by `heading` (review r1 I2: it read
  "[object Object]", inherited from london/mississauga/hamilton).
- **Feed withdrawn**: the terms allow removal without notice; a 404 or 410
  of an open feed gives a bilingual "no longer published at its address"
  message; the devices go unknown through `outage.js` (3 failures and 3 min),
  never old values. A 404 does not pause the source (only 429/5xx/no answer
  do): one small request a minute.
- **Rail route labels**: the short names as published ("BRSH"), with the
  Transitous headsign for the direction; filterable in `@`.
- **Tests**: no real response is committed; fixtures are synthetic
  (`test/helpers/gtfsRealtimeEncoder.js`, protobuf alerts; the JSON alerts
  fixture stays for the shared JSON decoder). The live feeds were read from
  the VM once (results in CLAUDE.md "Data sources").
- **Workflows**: the template's `.github/` is kept as created; nothing
  changed by hand.
- **Dockerfile**: the neighbour's (copies `gtfs/`, `LICENSE` and
  `THIRD_PARTY_NOTICES.md`).
- **No `keywords`** in the manifest; `countries: ["AU"]` with
  `gladys_version: ">=5.3.0"`.

## Open questions for Louis

- **To settle before publication (review r1 I4)**: the terms ("Contact
  details") say "You must provide (and keep current) your contact details to
  the State", and using the data is accepting them. Give a contact to
  translink.opendata@tmr.qld.gov.au (and join the Google group the open data
  page cites) before the first release.
- **Inherited I2 bug**: gladys-london-transit, gladys-mississauga-transit and
  gladys-hamilton-transit (published) show "[object Object]" as the lines
  card title (`heading(NETWORK.linesName)`); same fix to carry there.
- Optional: ask Translink for the logo approval (three
  business days) if a logo on the cover is wanted.

## Next

- Stale TripUpdates (review r1 M3): a header over 10 minutes old is a failed read, and the
  timetable says what comes (`src/api/board.js`).

- Mutants: see `scripts/mutants.json` (the LTC-only ones replaced by SEQ
  ones: versioned route_ids, through routes, label fallback, padding, brand,
  HTTPS, withdrawn feed, attribution, widget rows). The LTC "stop alert as a
  notice" path is inactive here (`stopAlertsAsNotices: false`): its mutant
  was dropped, the opposite one kept.
- A station as one stop (all its platforms), if users ask.
- Check a line alert of the light rail when one comes: none on 2026-12-10.

## Next patch

- The memory of a removed stop stays until the restart (`src/scenes/triggers.js`).
- **Known limits of the scheduled departures**: one may be a trip that does not run, when
  the feed says nothing of it. At the first read after a start, a vehicle that went by
  early while the feed no longer lists the stop may show until its scheduled time.

Next patch: a bus listed twice with normal delays (line 665) leaves its stop at « 0 min » for 20 to 40 min (src/api/board.js:248, already so in 0.1.4); outage messages without a number of minutes
