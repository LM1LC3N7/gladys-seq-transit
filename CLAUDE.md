# CLAUDE.md

Guidance for Claude Code (and any other contributor) working in this repository.

## What this project is

An **external Gladys Assistant integration** for the public transport of
South East Queensland (Brisbane, the Gold Coast, the Sunshine Coast,
Ipswich…): buses, trains, ferries and the Gold Coast light rail. It runs as a
Docker container next to a Gladys instance, talks to Gladys through the
official SDK (`@gladysassistant/integration-sdk`, v0.16), and publishes
**read-only** devices: one per watched stop, one for the status of the 12
suburban train lines and of the light rail.

Unofficial: not affiliated with nor endorsed by Translink or the State of
Queensland. Data: the SEQ static GTFS (shipped as a stop table in `gtfs/`),
the SEQ GTFS-Realtime TripUpdates and service alerts (keyless), © State of
Queensland, CC BY 4.0 and its Open data terms and conditions, and Transitous
(timetable, directions, stop descriptions). **No key anywhere. No Translink name or
logo in anything displayed** (devices "Brisbane – …", manifest, widgets,
messages): the terms reserve them to a prior approval, not asked for
(`test/manifest.test.js` fails on the brand in a displayed text). The brand
stays only in the attribution and the trademark notice of the docs, and in
the feed URLs. The terms also ask apps to pass a disclaimer of warranty and a
release on to their users: it heads docs/en.md and docs/fr.md; the status
line names the source and the licence (`NETWORK.attribution`).

**Inactive shared code.** No docked bike share (`NETWORK.bike` is null):
`src/api/bikes.js` and `src/devices/bikeStation.js` stay, unused, to keep
the code identical to the sister repositories, and so do the `stopFeed` and
`lineAlerts` paths of the TTC, the JSON alerts (`decodeAlertsJson`) and the
`stopAlertsAsNotices` path of LTC, the `scheduleOnly` timetable path and the
`tidyAlerts` / `tidyHeadsign` hooks. `NETWORK.realtime.keyless` hides every
key setting, button and message.

**Design goal: usable by somebody who is not technical.** Nothing to type to
start: the house location (`location: true`) gives the suggested stops, there
is no key, and the connection status line (`src/status.js`) says what to do
next. Keep it that way: every new setting needs a default that works, and
every failure a message that says what to do.

**Sister integrations.** `gladys-translink` (Vancouver), `gladys-octranspo`
(Ottawa), `gladys-rtc-quebec` (Québec), `gladys-ttc` (Toronto),
`gladys-calgary-transit`, `gladys-edmonton-transit`,
`gladys-york-region-transit`, `gladys-mississauga-transit`,
`gladys-london-transit` and this one share this code base, derived from
`gladys-stm` (Montréal). Everything that names the network lives in
`src/network.js`, its data in `gtfs/`, its texts in the manifest and the
docs. Added here, for the sisters too: `NETWORK.routeKey` (a versioned
route_id, "BRSH-5", compared and labelled by its short name), a route on
several lines (`parseAlerts`), `lineRows` (more lines than the 10 rows of a
widget status list: the lines in trouble first, the rest summed up),
`NETWORK.attribution` on the status line, and the 404/410 "feed withdrawn"
message of an open feed (`realtimeErrorFor`).

## Commands

```bash
npm ci
npm test               # node --test --test-timeout=60000, no network access
npm run lint           # eslint
npm run format         # prettier --write .
npm run format:check   # what CI checks
npm run update-stops   # regenerate gtfs/ from the SEQ static GTFS (network, 90 MB, two archives)
node scripts/mutants.mjs   # mutants of scripts/mutants.json: each must fail the suite
npx github:GladysAssistant/integration-store .   # store admission checks
```

Run `npm test`, `npm run lint` and `npm run format:check` before every commit:
CI (`.github/workflows/ci.yml`) runs the three. The CI minutes are counted:
batch the pushes (one push a day at most, unless asked otherwise).

## Layout

```
index.js                      builds the SDK object, starts src/app.js
src/app.js                    SDK wiring: handlers, lifecycle, status (tested on a fake Gladys)
src/network.js                the network: operator, feeds, key, lines, bike share
src/config.js                 defaults, type coercion, watch-list mini-syntax, request estimate
src/configLoader.js           getConfig() on `connected`, tried again until it answers
src/api/http.js               fetch with timeout, User-Agent, pause per source (/data), bounded bodies
src/api/stops.js              the stop table (gtfs/): code → stop_ids, search, nearby, route labels
src/api/gtfsRealtime.js       minimal GTFS-Realtime decoder (watched stops only; alerts)
src/api/board.js              the board of a stop: the feed completed with the timetable
src/api/realtime.js           operator feeds (key or open): reads, caches, dead feeds, errors
src/api/lines.js              line status from the service alerts (GTFS-RT or translated JSON)
src/api/bikes.js              bike share GBFS client, per-cycle cache, station search
src/api/transitous.js         Transitous: timetable of a stop code (30 min cache), descriptions
src/status.js                 the connection status line: what the user must do next
src/devices/index.js          device registry (typed + suggested + created) + manifest actions
src/devices/suggestions.js    the stops and bike stations closest to the house
src/devices/stop.js           one device per watched stop
src/devices/lineStatus.js     the line status device
src/devices/bikeStation.js    one device per watched bike station
src/devices/pollSchedule.js   drops the poll ticks inside the configured interval
src/devices/stateCache.js     drops the states that did not move since the last read
src/devices/publish.js        publishes only to the features the created device has
src/devices/readings.js       last reading per device, shared with the widgets
src/devices/refreshLoop.js    the container's own ticker over the created devices
src/devices/outage.js         reads failing in a row, for 3 min: unknown states, status line
src/scenes/triggers.js        scene events, computed between two polls of a device
src/scenes/actions.js         scene actions: a fresh read handed to the scene
src/widgets/index.js          dashboard widgets
scripts/update-stops.mjs      generates gtfs/ from the static GTFS (ZIP + CSV, no dependency)
gtfs/                         the stop table, shipped with the image
test/                         node:test suites; helpers: fake SDK, fetch stub, GTFS-RT encoder, fixtures
docs/en.md, docs/fr.md        user documentation (re-hosted by Gladys)
gladys-assistant-integration.json   the store manifest
```

Keep the separation: `index.js` holds no transit logic, `src/api/` only reads
the sources, `src/devices/` only turns a reading into features, `src/scenes/`
and `src/widgets/` only turn a blueprint's `read` into events, outputs and
cards.

## Data sources: what is known and how

- **Terms** (read 2026-12-10): `translink.com.au/about-translink/open-data`
  ("Authentication is not required to use the feed", CC BY 4.0) and its
  Open data terms and conditions: no endorsement may be suggested; no
  warranty, and apps pass a similar disclaimer, release and indemnity on to
  their users; Translink name, logo, brand, network maps and images only
  with a prior approval (translink.opendata@tmr.qld.gov.au, not asked); the
  data may change or go without notice. No rate limit published.
- **Static GTFS**: `gtfsrt.api.translink.com.au/GTFS/SEQ_GTFS.zip` (53 MB,
  `stop_times.txt` 306 MB: never scanned, `scheduleOnlyRoutes: null`).
  Feed of 2026-12-10 (valid to 2027-02-08): 13,136 stops, 12,866 with a
  6-digit `stop_code` equal to the stop_id padded with zeros ("10" →
  "000010"); the 270 others are stations (`place_albsta`, location_type 1,
  no code), whose platforms have codes ("Central station, platform 3",
  600016). Names in mixed case, kept. 572 routes: 474 bus, 78 rail, 9
  ferry, 1 light rail.
- **Stops gone from the GTFS**: `update-stops` keeps every key in place. One whose
  stop_ids the GTFS has no more goes in `retired` of `gtfs/stops.json`: never
  proposed, still read, "Stop no longer served" while the real time has nothing for it
  (2026-12-31: 12,871 codes, 12 of them retired). Merely suspended stops, still in the GTFS, are not retired.
  `npm run update-stops -- <file.zip> <school.zip>` reads local archives.
- **School buses** have their own archive (`gtfs.schoolUrl`, `SEQ_SCH_GTFS.zip`). A stop is
  retired only when both archives miss it: 12 stops of the table are in the school one alone
  (calls from 2027-01-27 to 2027-03-02). The other school stops are not added to the table.
- 600464 (Petrie, platform 1) is in neither archive, perhaps closed for a while only: look
  again at the next table.
- **Routes**: `route_id` = short name + `-` + a version ("333-4", "BRSH-5",
  "F1-18", "L1-32"); the table keys both. A rail short name is two terminus
  codes (BR Brisbane City, BD Airport, BN Beenleigh, CA Caboolture, CL
  Cleveland, DB Doomben, FG Ferny Grove, GY Gympie North, IP Ipswich, NA
  Nambour, RP Redcliffe Peninsula, RW Rosewood, SH Shorncliffe, SP
  Springfield, VL Varsity Lakes), both ways ("BRSH", "SHBR", "BNFG").
- **Real time**: `gtfsrt.api.translink.com.au/api/realtime/SEQ/TripUpdates`,
  HTTPS, keyless, `application/x-protobuf`, 2.2 MB (0.6 MB gzipped, 2026-12-10), every mode (per-mode
  feeds `/TripUpdates/Bus` etc. exist, unused), `Cache-Control:
max-age=10`, rebuilt about every 10 s. 2026-12-10: 32,115 stop time
  updates, every stop_id a stop of the table (none a station), every
  route_id in the table; trip relationships 0, 1 (ADDED) and 5
  (REPLACEMENT), read as scheduled. VehiclePositions exists, unused.
- **Line status**: `…/api/realtime/SEQ/Alerts` (protobuf, 33 KB, 71 alerts on
  2026-12-10). An informed entity names a route OR a stop, never both (367
  route, 90 stop entities); stop alerts name platforms or stations
  (`place_…`). Titles are plain sentences ("Evening track closures -
  Shorncliffe line"), `en-AU`; no tidy hook.
- **The decoder** (`src/api/gtfsRealtime.js`) is the sisters' one,
  cross-checked against `gtfs-realtime-bindings` 2.2.0. Re-run such a check
  if you touch the wire-format code.
- **Transitous**: ids are `au-qld-Translink-SEQ_<stop_id>`
  (`au-qld-Translink-SEQ_10`), SEQ real time included (`realTime: true`).
  Usage policy: open-source non-commercial, User-Agent with a contact, stay
  light — keep the caches.
- **Politeness** (`src/api/http.js`): every request names the integration;
  a 429, a 5xx or no answer pauses that source (origin + path) for 1 minute
  doubling to 6 hours, never shorter than `Retry-After` (capped at 6 h);
  pauses run on the monotonic clock and are saved in `/data/pauses.json`
  dated on the wall clock; bodies are read up to 8 MB (errors 64 KB).
- Requests in flight together that fail together are one failure
  (`failuresInARow`: only a request sent after the last failure adds to the
  count); a good answer already on its way keeps the pause and puts the count back
  to one.
- "Departure approaching" fires once per run, passage and threshold (`run`, `planned` of a
  departure), scheduled then tracked included; what fired survives an outage and a
  configuration change (`forgetSceneReading`), not a restart.
- A hole in the reads (`src/devices/outage.js`): an outage is 3 failures and 170 s; the thresholds
  not fired yet are forgotten after 5 min only. A line now unknown keeps its last known status
  (`lastKnownLines`), so its change is announced at the first good read. Gladys refusing the
  states (`PublishError`) is not an outage.

## The board of a stop (`src/api/board.js`)

What holds the two sources together (same code as `gladys-rome-transit`):

- **One bus, one departure.** `pairCalls` pairs each call of the feed with a call of the
  timetable: trip_id and day of service, then, for a trip_id the timetable does not have,
  the start time, the planned minute, the nearest one of the route within 10 minutes.
  `run` is the timetable's name of the bus, whichever source shows it, `planned` which of
  its calls: the scenes follow both.
- **A scheduled departure is hidden** when its run is cancelled, skips the stop, is
  followed past it, or was given here a time that is now over (`lastSeen`).
- **A stop the feed does not list** is judged by its planned time: before the first one
  listed, the vehicle has gone by; after the last one, the feed does not say yet; between
  two of them, the trip does not serve it (`realtime.holesNotServed`: the feed lists every
  stop of a trip, but for a train sent to another platform, a trip of its own type).
- **A ferry may be listed with its next trip** under the same trip_id (F1, 2027-01-01: 32
  stops instead of 18, the second loop "in 1 minute" everywhere, delays of four days). An
  update with a delay of more than a day is left out by the decoder (`isOfAnotherTrip`); a
  later call with an earlier time at the same stop, by the board (`isOutOfOrder`). One
  rank apart (route 105), it is the same call, and the sooner time is the live one.
- **The last stop a trip lists** is its terminus only when the timetable is known there and
  has no departure of the trip.
- **What is unknown is said** (`incomplete`, or an error with a `userMessage`), never "no
  departure": timetable down, run out, not covering today (`NETWORK.timetableLandmark`
  tells it from a quiet stop).
- **A feed down** (`timetableBackup`): the last good read stands in for 5 minutes, then the
  timetable alone shows and the board carries `realtimeDown`. Both missing: an error.
- **A wrong stop number, a removed stop, a stop Transitous does not have**
  (`DeparturesUnavailableError`) are no outage: the device says which. A removed stop reads
  the feed only, never Transitous.

## The scenes "departure approaching"

Gladys compares an event only with the fields **stored in the scene**: a field added to a
trigger later matches every value in the scenes made before. So `departure_approaching`
never gets a new field that splits its events: it stays "tracked live", and the choice is on
`departure_approaching_tracking`. `test/approaching.test.js` checks both.

## Conventions

- ES modules, Node >= 22, no runtime dependency besides the SDK. Do not add
  one without a strong reason (the 256 MB sandbox is why the GTFS-RT decoder is
  hand-written).
- Prettier decides formatting; ESLint decides the rest.
- Comments explain **why**, in full sentences, in English.
- Every user-visible string in the manifest, actions and widgets is bilingual
  (`{ en, fr }`); text features follow the `language` setting.
- **External ids, feature keys, manifest keys are forever**: Gladys keys the
  devices, their history, the scenes and the dashboards on them. The line ids
  of `src/network.js` (`airport`, `beenleigh`, `caboolture`, `cleveland`,
  `doomben`, `ferny_grove`, `gold_coast`, `ipswich`, `redcliffe`,
  `shorncliffe`, `springfield`, `sunshine_coast`, `light_rail`) are feature
  keys.
- **Features follow the core model.** Every feature has a numeric `min` and
  `max` (0/0 for text, `src/devices/featureRange.js`), `read_only` and
  `has_feedback`: Gladys answers HTTP 422 otherwise
  (`test/helpers/coreFeature.js` checks every device kind). Every device
  carries `poll_frequency` and `should_poll: true`: Gladys 5.3 polls them,
  and `src/devices/refreshLoop.js` covers the devices created before.
- **Created devices** are rebuilt from their params (`stop_code`, `routes`,
  `station_id`): never rename those params.
- **Versions belong to the Release workflow**: never edit `version` in
  `package.json` / the manifest, nor the `docker_image` tag, by hand.
- **Changelog**: every user-visible change adds a line under
  `## [Unreleased]` in `CHANGELOG.md`.
- **Never commit a personal stop**: use network landmarks in examples and
  tests (Ann Street Stop 11 at King George Square = 000010 / stop_id 10,
  Central station platforms 3, 2, 1 = 600016, 600017, 600018, UQ Lakes stop
  A = 011501 / 11501 at the University of Queensland, the test house).
- Tests never touch the network: `test/helpers/stubFetch.js` routes `fetch`.
  They do read the real `gtfs/` table: a regeneration that drops a landmark
  shows there.

## Roadmap ideas

- A train station as one stop (its platforms gathered under the station),
  if users ask: today each platform has its own number.
- Vehicle positions (`…/api/realtime/SEQ/VehiclePositions`), if a "where is
  my bus" feature is wanted.
- Ask for the prior approval of the Translink name and logo
  (translink.opendata@tmr.qld.gov.au) if Louis wants them on the cover.
- Ask the Transitous team for an explicit OK before the integration gets many
  users (their policy asks to be contacted for heavy use).
