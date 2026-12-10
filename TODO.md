# TODO

## Decisions

- **Version 0.1.0** set by hand in package.json, the lock, the manifest and
  `docker_image` (first release; the Release workflow takes over after). No
  test pins it (`test/release.test.js` only checks that the four agree).
- **Base**: gladys-london-transit (lot 31, wave 1, APPROVED at r2, published),
  itself gladys-mississauga-transit (lot 30, APPROVED, r1 fixes in: monotonic
  age of the readings, line message bounded to 500 characters, headsign cut
  to 200), copied whole: `src/app.js` tested outside `index.js`,
  `src/devices/outage.js` (outage visible after 3 failures or 5 min, never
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
- **Disclaimer passed on**: a "Data disclaimer" section heads docs/en.md and
  docs/fr.md (no warranty, check before you travel, release of the State and
  the authors); the README and THIRD_PARTY_NOTICES.md carry it too; the
  manifest intro says "without any warranty: check the times before you
  travel".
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
  trademark notice and the attribution of the docs ("Translink and its logo
  are trademarks of the State of Queensland; unofficial…").
- **Name**: "Brisbane" in the prefix, as the lot brief asks, for the whole
  of South East Queensland (a Gold Coast stop reads "Brisbane – …"): one
  word that every user of the network knows; "SEQ" is in the store name.
  Repository `gladys-seq-transit` (our gladys-translink is Vancouver).
- **Stop codes**: 6 digits, equal to the stop_id padded with zeros
  (`stopCodeDigits: 6`: "10" is typed for 000010). Stations (`place_…`) have
  no code and are left out of the table; their platforms are in it. Checked
  that every stop_id of the live TripUpdates (11,220 distinct) is a stop of
  the table, none a station.
- **Versioned route_ids** ("333-4", "BRSH-5"): `NETWORK.routeKey` strips the
  version; the labels (`routeLabel`, with a fallback to the short name when
  the image's table does not know a new version) and the lines compare the
  short name. Checked 2026-12-10: every route_id of the live TripUpdates and
  Alerts is in the table.
- **Lines device**: the 12 suburban train lines, by terminus code (a rail
  short name is two codes; a line is every route with one of its codes; a
  through route such as BNFG belongs to its two lines, which needed
  `parseAlerts` to map a route to several lines), and the Gold Coast light
  rail (`L1`). Ipswich/Rosewood = IP + RW; Sunshine Coast = NA + GY. BR
  (Brisbane City) makes no line: an alert on BRBR changes nothing. Ids
  `airport`… `light_rail` are forever. An alert naming only stations or stops
  leaves the lines Normal (the sisters' rule, `stopAlertsAsNotices: false`):
  the SEQ alerts never name a route and a stop in one entity. Bus and ferry
  routes have no line device (hundreds of them).
- **Widget**: 13 lines and a status list capped at 10 rows by the core:
  `lineRows` lists the lines in trouble first and sums the others up in the
  last row with the worst status among them (never "Normal" over a line in
  trouble).
- **Feed withdrawn**: the terms allow removal without notice; a 404 or 410
  of an open feed gives a bilingual "no longer published at its address"
  message; the devices go unknown through `outage.js` (3 failures or 5 min),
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

- None blocking. Optional: ask Translink for the logo approval (three
  business days) if a logo on the cover is wanted.

## Next

- Mutants: see `scripts/mutants.json` (the LTC-only ones replaced by SEQ
  ones: versioned route_ids, through routes, label fallback, padding, brand,
  HTTPS, withdrawn feed, attribution, widget rows). The LTC "stop alert as a
  notice" path is inactive here (`stopAlertsAsNotices: false`): its mutant
  was dropped, the opposite one kept.
- A station as one stop (all its platforms), if users ask.
- Check a line alert of the light rail when one comes: none on 2026-12-10.
