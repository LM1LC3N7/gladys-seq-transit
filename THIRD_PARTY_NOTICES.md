# Third-party notices

Brisbane & SEQ Transit for Gladys (gladys-seq-transit)
Copyright 2026 the gladys-seq-transit contributors, Apache License 2.0
(see LICENSE).

## Code

This product includes software adapted from:

- gladys-transport-commun-lyonnais
  (https://github.com/prohand/gladys-transport-commun-lyonnais), licensed
  under the Apache License 2.0: src/devices/pollSchedule.js, stateCache.js,
  readings.js, featureRange.js, publish.js, refreshLoop.js, and the
  structure of index.js, src/devices/index.js, src/scenes/ and src/widgets/.
- integration-template-js
  (https://github.com/GladysAssistant/integration-template-js), licensed
  under the Apache License 2.0: the GitHub workflows, the release script, the
  Dockerfile and the lint configuration.
- gladys-london-transit (https://github.com/LM1LC3N7/gladys-london-transit),
  gladys-mississauga-transit
  (https://github.com/LM1LC3N7/gladys-mississauga-transit),
  gladys-york-region-transit, gladys-stm and their sister integrations,
  licensed under the Apache License 2.0: the rest of the code.

The only runtime dependency, @gladysassistant/integration-sdk, is licensed
under the Apache License 2.0.

## Data

This product includes data derived from the South East Queensland static
GTFS (gtfs/stops.json, gtfs/routes.json: stop numbers, names and positions,
route short names), © State of Queensland (Department of Transport and Main
Roads), published by Translink under the Creative Commons Attribution 4.0
International licence (CC BY 4.0,
https://creativecommons.org/licenses/by/4.0/) and its Open data terms and
conditions:
https://www.translink.com.au/about-translink/open-data/terms-and-conditions

Changes: the stop table keeps, for each stop with a stop_code, its code,
name, position and stop_id; the route table maps each route_id and short
name to its short name. Nothing else of the archive is redistributed.

Disclaimer: the State of Queensland gives no warranty in relation to the
data (including accuracy, reliability, completeness, currency, suitability
or continuity of service), and neither do the authors of this software. To
the extent permitted by law, users of this software release the State of
Queensland and the authors from all claims, and indemnify the State of
Queensland against claims, relating to their use of the data. The State
does not endorse this software.

Data sources (not distributed with this software), listed on
https://www.translink.com.au/about-translink/open-data:

- SEQ static GTFS (https://gtfsrt.api.translink.com.au/GTFS/SEQ_GTFS.zip);
- SEQ GTFS-Realtime trip updates and service alerts
  (https://gtfsrt.api.translink.com.au/api/realtime/SEQ/TripUpdates,
  https://gtfsrt.api.translink.com.au/api/realtime/SEQ/Alerts), under the
  same licence and terms;
- Transitous (https://transitous.org/sources/), community routing service
  built on the same timetables and OpenStreetMap (© OpenStreetMap
  contributors, ODbL).

## Trademarks

The Translink name, network, logo and images are the State of Queensland’s,
used in public material only with its prior approval (not asked for); this
integration is unofficial, not affiliated with nor endorsed by Translink or
the State of Queensland. No Translink name, logo, brand, network map or image
is used beyond naming the source of the data.
