// -----------------------------------------------------------------------------
// Payloads shared by the suites. The Transitous ones follow
// api.transitous.org (trimmed to the fields the integration reads); the
// alerts are GTFS-Realtime, encoded by the test encoder, as the SEQ feed
// serves them (protobuf). `alertsJsonFeed` writes the JSON form a sister
// (LTC) reads, for the shared JSON decoder.
//
// Stops are network landmarks of the stop table (gtfs/stops.json). The stop
// code (on the sign, six digits) is the stop_id (in the feeds) padded with
// zeros:
//   000010   Ann Street Stop 11 at King George Square   10
//   600017   Central station, platform 2                600017
//   600016   Central station, platform 3                600016
//   600018   Central station, platform 1                600018
//   011501   UQ Lakes stop A (St Lucia)                 11501
// The routes the tests make call there (17, 2, 3, 34, 90, 93…) are synthetic.
// The lines of the lines device are the suburban train lines and the light
// rail; their routes are route_short_name values, the feeds write them
// versioned ("BRSH-5").
// -----------------------------------------------------------------------------

import { NETWORK } from '../../src/network.js';
import { encodeFeed } from './gtfsRealtimeEncoder.js';

// --- Service alerts ------------------------------------------------------------

/** The route_id of a line of NETWORK.lines, versioned as the feeds write it. */
export const routeOf = (lineId) =>
  `${NETWORK.lines.find((line) => line.id === lineId).routeIds[0]}-5`;

/** An alert about a whole route (no stop named). */
export function lineAlert(
  lineId,
  text = 'Shorncliffe line: no trains between Northgate and Shorncliffe.',
  extra = {},
) {
  return {
    effect: 1, // NO_SERVICE
    severity: 3,
    informedEntities: [{ routeId: routeOf(lineId) }],
    headerText: [{ text, language: 'en-AU' }],
    ...extra,
  };
}

/**
 * An alerts feed, encoded. Dated now by default: a feed older than 10 minutes
 * makes every line unknown (src/api/lines.js).
 */
export function alertsFeed(alerts = [], timestamp = Math.floor(Date.now() / 1000)) {
  return encodeFeed({
    timestamp,
    entities: alerts.map((alert, index) => ({ id: `alert-${index}`, alert })),
  });
}

/** A TranslatedString in JSON. */
const translated = (list = []) => ({
  translation: list.map(({ text, language }) => ({ text, language: language ?? null })),
});

/**
 * An alerts feed as the JSON text a sister (LTC) serves, for the shared JSON
 * decoder. The alerts are given in the decoded shape (camelCase), written
 * snake_case.
 */
export function alertsJsonFeed(alerts = [], timestamp = Math.floor(Date.now() / 1000)) {
  return JSON.stringify({
    header: { gtfs_realtime_version: '2.0', incrementality: 0, timestamp },
    entity: alerts.map((alert, index) => ({
      id: `alert-${index}`,
      is_deleted: false,
      trip_update: null,
      vehicle: null,
      alert: {
        active_period: (alert.activePeriods ?? []).map(({ start, end }) => ({ start, end })),
        informed_entity: (alert.informedEntities ?? []).map((entity) => ({
          agency_id: entity.agencyId ?? '',
          route_id: entity.routeId ?? '',
          route_type: 0,
          trip: null,
          stop_id: entity.stopId ?? '',
          direction_id: 0,
        })),
        cause: alert.cause ?? 1,
        effect: alert.effect ?? 8,
        url: null,
        header_text: translated(alert.headerText),
        description_text: translated(alert.descriptionText),
        severity_level: alert.severity ?? 1,
      },
    })),
  });
}

// --- Transitous ---------------------------------------------------------------

/**
 * /v5/stoptimes for one stop: departures `minutes` from `now` (ms). The
 * default route is the 17, leaving from Ann Street Stop 11 at King George Square.
 */
export function stopTimesPayload(now, entries) {
  const iso = (ms) => new Date(ms).toISOString();
  const prefix = NETWORK.transitousPrefix;
  return {
    stopTimes: entries.map(
      (
        {
          minutes,
          routeId = '17',
          shortName = '17',
          headsign = 'Downtown',
          stopId = '10',
          delayMinutes = 0,
          cancelled = false,
          realTime = false,
          pickupType = 'NORMAL',
          tripId,
          agencyName,
          date = '20261011',
          startTime = '04:31',
        },
        index,
      ) => ({
        place: {
          name: 'Ann Street Stop 11 at King George Square',
          stopId: `${prefix}${stopId}`,
          departure: iso(now + (minutes + delayMinutes) * 60_000),
          scheduledDeparture: iso(now + minutes * 60_000),
          pickupType,
        },
        realTime,
        headsign,
        tripId: `${date}_${startTime}_${prefix}${tripId ?? `T${index}`}`,
        routeId: `${prefix}${routeId}`,
        routeShortName: shortName,
        agencyName,
        cancelled,
        tripCancelled: false,
      }),
    ),
  };
}
