# Brisbane & SEQ Transit for Gladys

External integration for [Gladys Assistant](https://gladysassistant.com) that
brings the public transport of South East Queensland (Brisbane, the Gold
Coast, the Sunshine Coast, Ipswich…) into your smart home:

- **next departures in real time** of every bus stop, train platform, ferry
  terminal and light rail stop;
- **status of the 12 suburban train lines and of the Gold Coast light rail**,
  from the service alerts.

**Nothing to configure, no key, no account:** the integration reads the
location of the house from Gladys and offers the closest stops in the
Discover tab, named the way people know them ("Brisbane – UQ Lakes stop A
(route → direction)").

**Unofficial**: not affiliated with, nor endorsed by, Translink or the State
of Queensland. The Translink name, network, logo and images are the State
of Queensland’s, used in public material only with its prior approval (not
asked for): none of them is displayed in Gladys. Data © State of Queensland (Department of Transport and Main
Roads), published by Translink under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and its
[Open data terms and conditions](https://www.translink.com.au/about-translink/open-data/terms-and-conditions)
([Translink open data](https://www.translink.com.au/about-translink/open-data)).

**Disclaimer**: the State of Queensland gives no warranty about the data
(accuracy, reliability, completeness, currency, suitability, continuity of
service), and neither does this integration: check the times before you
travel. By using it, you release the State of Queensland and the authors
from all claims, and indemnify the State of Queensland against claims,
relating to your use of the data. The full text is at the top of the user documentation.

User documentation: [français](docs/fr.md) · [English](docs/en.md).

## What you get in Gladys

| Kind                  | Content                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| Devices               | one per stop (minutes to wait, route, summary), one for the rail lines (status + message)            |
| Dashboard widgets     | departures board, rail line status                                                                   |
| Scene triggers        | departure approaching (1–15 min), tracked live or also scheduled, line disrupted / restored / notice |
| Scene actions         | read the next departures of a stop, read the status of a line                                        |
| Configuration buttons | find a stop by name                                                                                  |

Requires Gladys **5.3.0** or later.

## How it works

- **The stop table** (`gtfs/stops.json`, `gtfs/routes.json`) is generated
  from the SEQ static GTFS (`gtfsrt.api.translink.com.au/GTFS/SEQ_GTFS.zip`)
  by `npm run update-stops` and ships with the image. It answers the stop
  search and the "near my home" suggestions without any request. The stop
  code (on the sign, 6 digits, "000010") is the stop_id of the feeds ("10")
  padded with zeros; a code typed without its zeros is padded. The 270
  stations (`place_…`) have no code: their platforms do.
- **Departures**: the GTFS-Realtime TripUpdates
  (`gtfsrt.api.translink.com.au/api/realtime/SEQ/TripUpdates`, open,
  "Authentication is not required", HTTPS, 2.2 MB, 0.6 MB gzipped, every mode: about 0.8 GB a day at one read a minute), read once a
  minute for every watched stop at once (never under 30 s; rebuilt about
  every 10 s). Same stop_ids as the static GTFS; the route_ids are versioned
  ("333-4", "BRSH-5"): labels and lines key on the short name before the
  dash, so a new version does not break them.
- **Line status**: the GTFS-Realtime service alerts
  (`…/api/realtime/SEQ/Alerts`, protobuf) every 2 minutes. A train route is
  named by its two termini (`BRSH`, Brisbane City – Shorncliffe): a line is
  every route with one of its termini, a through route (`BNFG`) counts for
  its two lines. Alerts naming only stations or stops leave the lines alone.
  A header older than 10 minutes makes every line `Unknown`.
- **Timetable, directions and stop descriptions**: [Transitous](https://transitous.org/sources/)
  (`au-qld-Translink-SEQ_<stop_id>`): the timetable of a stop is asked for once every half
  hour and completes the real time (`src/api/board.js`).
- **Politeness**: a User-Agent naming the integration, one read of each feed
  per interval whatever the number of stops, bodies bounded (8 MB), and a
  pause per source after a 429, a 5xx or no answer (1 minute doubling up to
  6 hours, `Retry-After` kept), saved in `/data/pauses.json`. A feed answering
  404 or 410 (withdrawn: the terms allow it without notice) is said as such
  on the status line; after 3 failed reads (or 5 minutes) the devices go
  unknown rather than keep old values.

## Development

```bash
npm install
npm test               # node --test, no network access
npm run lint           # ESLint
npm run format:check   # Prettier, as the CI runs it
npm run update-stops   # regenerate gtfs/ from the SEQ static GTFS
node scripts/mutants.mjs   # the mutants of scripts/mutants.json, each must fail a test
npx github:GladysAssistant/integration-store .   # store admission checks
```

The project follows the official
[integration template](https://github.com/GladysAssistant/integration-template-js):
Node 22+, ES modules, the Gladys SDK as the only runtime dependency, a Docker
image published to GHCR by the Release workflow. It shares its code with
[gladys-london-transit](https://github.com/LM1LC3N7/gladys-london-transit),
[gladys-mississauga-transit](https://github.com/LM1LC3N7/gladys-mississauga-transit),
[gladys-york-region-transit](https://github.com/LM1LC3N7/gladys-york-region-transit),
[gladys-stm](https://github.com/LM1LC3N7/gladys-stm),
[gladys-ttc](https://github.com/LM1LC3N7/gladys-ttc) and the other
networks: the network lives in `src/network.js`. See [CLAUDE.md](CLAUDE.md)
for the architecture and the conventions.

### Publishing a version

1. In GitHub: **Actions → Release → Run workflow**. It bumps the version
   everywhere, rolls the changelog, tags, builds the multi-arch image
   (`linux/amd64`, `linux/arm64`) and creates the GitHub Release.
2. The first time only: make the GHCR package **public**
   (`github.com/LM1LC3N7/gladys-seq-transit/pkgs/container/gladys-seq-transit`
   → Package settings → Change visibility). The store refuses an image it
   cannot pull.
3. Add the topic `gladys-assistant-integration` to the repository: the store
   indexer picks the integration up within the hour.

## Data and licences

- Stop list, real time and alerts: © State of Queensland (Department of
  Transport and Main Roads), published by Translink under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and its
  [Open data terms and conditions](https://www.translink.com.au/about-translink/open-data/terms-and-conditions)
  (no endorsement implied; no warranty; a similar disclaimer passed on to the
  users, see the user documentation; the Translink name, logo, brand,
  network maps and images only with a prior approval, not asked for). The
  stop list (`gtfs/`) is derived from the static GTFS (stop numbers, names,
  positions, route short names).
- Timetable, directions and stop descriptions: [Transitous](https://transitous.org/sources/)
  (free community service; the integration sends a User-Agent naming it, asks for the
  timetable of a stop every half hour, and caches every description for a day).
- Code: Apache License 2.0. Parts of `src/devices/` are adapted from
  [prohand/gladys-transport-commun-lyonnais](https://github.com/prohand/gladys-transport-commun-lyonnais)
  (Apache-2.0), see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
