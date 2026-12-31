// -----------------------------------------------------------------------------
// The operator's real-time client: departures, the shared feed cache, the
// stop table mapping, the refusals.
// -----------------------------------------------------------------------------

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig } from '../src/config.js';
import {
  clearRealtimeCache,
  fetchFeed,
  getTripUpdates,
  realtimeErrorFor,
  RealtimeApiError,
  redact,
  setPolledStops,
  STALE_FEED_MAX_MS,
  STALE_FEED_SECONDS,
  FEED_REBUILD_MS,
} from '../src/api/realtime.js';
import { GtfsRealtimeDecodeError } from '../src/api/gtfsRealtime.js';
import { NETWORK } from '../src/network.js';
import { encodeFeed } from './helpers/gtfsRealtimeEncoder.js';
import { boardOf, clearBoardMemory, fetchBoard } from '../src/api/board.js';
import { stopTimesPayload } from './helpers/fixtures.js';
import { clearPauses } from '../src/api/http.js';
import { clearTransitousCache } from '../src/api/transitous.js';
import { restoreFetch, stubFetch } from './helpers/stubFetch.js';

const NOW_MS = 1_760_100_000_000;
const NOW = NOW_MS / 1000;
const FEED = new URL(NETWORK.realtime.tripUpdatesUrl).pathname;

// 000010 is Ann Street Stop 11 at King George Square, served by the 17 and the 2; 600017 is
// Central station, platform 2, served by the 3. No key: the feeds
// are open.
const config = normalizeConfig({ stops: '000010, 000010@2, 600017' });

/** The departures the feed alone tells, without a timetable. */
const NO_TIMETABLE = { departures: [], until: -Infinity };
const trackedOf = (read, stop, now) => boardOf(read, NO_TIMETABLE, stop, now).departures;
const fetchDepartures = async (settings, stop, { now, mono }) =>
  trackedOf(await fetchFeed(settings, stop, { now, mono }), stop, Math.floor(now / 1000));

function feed(timestamp = NOW) {
  return encodeFeed({
    timestamp,
    entities: [
      {
        tripUpdate: {
          trip: { tripId: 'late', routeId: '17-4' },
          stopTimeUpdates: [{ stopId: '10', departure: { time: NOW + 600, delay: 400 } }],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'soon', routeId: '02-4' },
          stopTimeUpdates: [
            { stopId: '10', arrival: { time: NOW + 125 } },
            { stopId: '99999', arrival: { time: NOW + 300 } },
          ],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'nine', routeId: '03-4' },
          stopTimeUpdates: [{ stopId: '600017', arrival: { time: NOW + 60 } }],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'cancelled', routeId: '17-4', scheduleRelationship: 3 },
          stopTimeUpdates: [{ stopId: '10', arrival: { time: NOW + 200 } }],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'skips', routeId: '17-4' },
          stopTimeUpdates: [{ stopId: '10', scheduleRelationship: 1, arrival: { time: NOW + 90 } }],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'gone', routeId: '17-4' },
          stopTimeUpdates: [{ stopId: '10', arrival: { time: NOW - 120 } }],
        },
      },
    ],
  });
}

beforeEach(() => {
  clearRealtimeCache();
  clearTransitousCache();
  clearBoardMemory();
});
afterEach(() => restoreFetch());

test('departures are mapped from stop codes, named, sorted and filtered', async () => {
  stubFetch({ [FEED]: feed() });
  const [stop, stopRoute411, other] = config.watched.stops;

  const board = await fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS });
  assert.deepEqual(
    board.map((departure) => [departure.tripId, departure.route, departure.minutes]),
    [
      ['soon', '2', 2],
      ['late', '17', 10],
    ],
  );
  assert.equal(board[1].delaySeconds, 400);
  assert.equal(board[0].realtime, true);

  // The route filter keeps the 2 and drops the 17 calling at the same stop.
  const filtered = await fetchDepartures(config, stopRoute411, { now: NOW_MS, mono: NOW_MS });
  assert.deepEqual(
    filtered.map((departure) => departure.tripId),
    ['soon'],
  );

  // The route label drops the zeros of the route_id.
  const nine = await fetchDepartures(config, other, { now: NOW_MS, mono: NOW_MS });
  assert.deepEqual(
    nine.map((departure) => [departure.route, departure.minutes]),
    [['3', 1]],
  );
});

test('one read of the open feed serves every stop', async () => {
  const calls = stubFetch({ [FEED]: feed() });
  for (const stop of config.watched.stops) {
    await fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS });
  }
  await fetchDepartures(config, config.watched.stops[0], {
    now: NOW_MS + 30_000,
    mono: NOW_MS + 30_000,
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, NETWORK.realtime.tripUpdatesUrl);
  assert.match(calls[0].headers['User-Agent'], /^gladys-seq-transit\//);

  // A new interval reads again; so does a forced fresh read.
  await fetchDepartures(config, config.watched.stops[0], {
    now: NOW_MS + 60_000,
    mono: NOW_MS + 60_000,
  });
  await getTripUpdates(config, { now: NOW_MS + 61_000, mono: NOW_MS + 61_000, fresh: true });
  assert.equal(calls.length, 3);
});

test('a stop the configuration does not list (a suggestion) is decoded too', async () => {
  stubFetch({ [FEED]: feed() });
  const typedNothing = normalizeConfig();
  const suggested = { id: '000010', routes: [], name: null };
  setPolledStops([suggested]);
  const board = await fetchDepartures(typedNothing, suggested, { now: NOW_MS, mono: NOW_MS });
  assert.equal(board.length, 2);
});

test('a departure just past its time stays on the board for a few seconds', () => {
  const board = trackedOf(
    {
      runs: [],
      stopTimes: [
        {
          stopId: '10',
          routeId: '17',
          tripScheduleRelationship: 0,
          scheduleRelationship: 0,
          arrival: { time: NOW - 20 },
        },
      ],
    },
    { id: '000010', routes: [] },
    NOW,
  );
  assert.equal(board[0].minutes, 0);
});

test('a feed served cut short or empty: the last good read stands in a while', async () => {
  const whole = feed();
  let served = whole;
  stubFetch({ [FEED]: () => served });
  const [stop] = config.watched.stops;
  assert.equal((await fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS })).length, 2);

  // The portal serves the file cut short, then empty, while rewriting it.
  served = { status: 200, body: whole.subarray(0, 40) };
  assert.equal(
    (await fetchDepartures(config, stop, { now: NOW_MS + 60_000, mono: NOW_MS + 60_000 })).length,
    2,
  );
  served = new Uint8Array(0);
  assert.equal(
    (await fetchDepartures(config, stop, { now: NOW_MS + 120_000, mono: NOW_MS + 120_000 })).length,
    2,
  );

  // Too old to stand in: the failure shows.
  await assert.rejects(
    fetchDepartures(config, stop, {
      now: NOW_MS + STALE_FEED_MAX_MS + 1000,
      mono: NOW_MS + STALE_FEED_MAX_MS + 1000,
    }),
    GtfsRealtimeDecodeError,
  );
  // Without a good read before, it shows at once.
  clearRealtimeCache();
  await assert.rejects(
    fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS }),
    GtfsRealtimeDecodeError,
  );
});

test('an open feed failing is not about a key', async () => {
  stubFetch({ [FEED]: { status: 403, body: 'Forbidden: key' } });
  await assert.rejects(
    fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
    (err) => {
      assert.equal(err.status, 403);
      assert.equal(err.userMessage, undefined);
      return true;
    },
  );
  assert.equal(realtimeErrorFor(503, 'Service Unavailable', 'x').userMessage, undefined);
});

test('a feed withdrawn (404, 410) is said so, never shown as no departure', async () => {
  for (const status of [404, 410]) {
    clearRealtimeCache();
    stubFetch({ [FEED]: { status, body: '<html>Not Found</html>' } });
    await assert.rejects(
      fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
      (err) => {
        assert.ok(err instanceof RealtimeApiError);
        assert.equal(err.status, status);
        assert.match(err.userMessage.en, /no longer published at its address/);
        assert.match(err.userMessage.fr, /n’est plus publié à son adresse/);
        // The body of the server is never echoed.
        assert.doesNotMatch(err.userMessage.en + err.message, /html/i);
        return true;
      },
    );
    restoreFetch();
  }
  // The alerts feed too.
  const { fetchLineStatus } = await import('../src/api/lines.js');
  stubFetch({ [new URL(NETWORK.realtime.alertsUrl).pathname]: { status: 410, body: '' } });
  await assert.rejects(fetchLineStatus(config, { now: NOW_MS }), (err) => {
    assert.match(err.userMessage.en, /Alerts feed is no longer published/);
    return true;
  });
  // Any other failure of an open feed keeps the generic path.
  assert.equal(realtimeErrorFor(500, '', 'TripUpdates').userMessage, undefined);
});

test('a network error is reported, and a key would be redacted', async () => {
  globalThis.fetch = async (url, options) => {
    throw new Error(`connect ECONNREFUSED ${url} ${JSON.stringify(options.headers)}`);
  };
  await assert.rejects(
    fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
    (err) => err instanceof RealtimeApiError && /unreachable/.test(err.message),
  );
  assert.equal(redact('a k3y b k3y', 'k3y'), 'a *** b ***');
  assert.equal(redact('text', ''), 'text');
});

test('a trip on a detour, listed twice, is one departure with its route', async () => {
  stubFetch({
    [FEED]: encodeFeed({
      timestamp: NOW,
      entities: [
        {
          // The detour first: named by the trip it modifies, without a route.
          tripUpdate: {
            trip: { affectedTripId: 'T9' },
            stopTimeUpdates: [{ stopId: '10', arrival: { time: NOW + 300 } }],
          },
        },
        {
          tripUpdate: {
            trip: { tripId: 'T9', routeId: '17-4' },
            stopTimeUpdates: [{ stopId: '10', arrival: { time: NOW + 300 } }],
          },
        },
      ],
    }),
  });
  const board = await fetchDepartures(config, config.watched.stops[0], {
    now: NOW_MS,
    mono: NOW_MS,
  });
  assert.deepEqual(
    board.map((departure) => [departure.tripId, departure.route]),
    [['T9', '17']],
  );
});

test('a wall clock set back an hour neither keeps the feed fresh nor reads it early', async () => {
  const calls = stubFetch({ [FEED]: feed() });
  const stop = config.watched.stops[0];
  await fetchDepartures(config, stop, { now: NOW_MS, mono: 1_000 });
  // An hour back on the wall clock, a minute later on the monotonic one: read.
  await fetchDepartures(config, stop, { now: NOW_MS - 3_600_000, mono: 61_000 });
  assert.equal(calls.length, 2);
  // An hour forward on the wall clock, 10 s later: not read again (the header
  // is then an hour old by that clock: unknown, review r1 M3).
  await assert.rejects(
    fetchDepartures(config, stop, { now: NOW_MS + 3_600_000, mono: 71_000 }),
    RealtimeApiError,
  );
  assert.equal(calls.length, 2);
});

test('the feed is never read again under 30 s, the minimum interval included', async () => {
  const fast = normalizeConfig({ stops: '000010', departures_poll_frequency: 30 });
  const calls = stubFetch({ [FEED]: feed() });
  await getTripUpdates(fast, { now: NOW_MS, mono: 0 });
  // 28 s later: within the tick tolerance of a 30 s interval, but the operator
  // has not rebuilt its feed yet.
  await getTripUpdates(fast, { now: NOW_MS + 28_000, mono: 28_000 });
  assert.equal(calls.length, 1);
  assert.equal(FEED_REBUILD_MS, 30_000);
  await getTripUpdates(fast, { now: NOW_MS + 30_000, mono: 30_000 });
  assert.equal(calls.length, 2);
});

test('a TripUpdates feed with a stale header is not used, and says so', async () => {
  const stop = { id: '000010', routes: [] };
  stubFetch({ [FEED]: feed() });
  // Fresh: served.
  assert.ok((await fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS })).length > 0);
  // The clock moves on, the operator serves the same header (27 minutes old).
  for (const minutes of [11, 27, 4347]) {
    const later = NOW_MS + minutes * 60_000;
    await assert.rejects(
      fetchDepartures(config, stop, { now: later, mono: later }),
      (err) => err instanceof RealtimeApiError && /it is not used/.test(err.userMessage.en),
      String(minutes),
    );
  }
  // Just within the limit: still served.
  clearRealtimeCache();
  const edge = NOW_MS + (STALE_FEED_SECONDS - 60) * 1000;
  assert.ok((await fetchDepartures(config, stop, { now: edge, mono: edge })).length > 0);
});

// --- With the timetable (src/api/board.js) ----------------------------------------

test('a night without any trip is "no departure", never an error', async () => {
  // The real feed from about 3:00 to 4:20: its header, no entity. The
  // timetable, which answers, has the first bus of the morning.
  stubFetch({
    [FEED]: encodeFeed({ timestamp: NOW - 20, entities: [] }),
    '/v5/stoptimes': stopTimesPayload(NOW_MS, [
      { minutes: 200, stopId: '10', routeId: '17', shortName: '17' },
    ]),
  });
  const night = await fetchBoard(config, config.watched.stops[0], { now: NOW_MS, mono: 0 });
  assert.equal(night.incomplete, null);
  assert.deepEqual(
    night.departures.map(({ route, minutes, realtime }) => [route, minutes, realtime]),
    [['17', 200, false]],
  );
});

test('a trip cancelled in one of its twin updates is not shown, whichever comes first', async () => {
  const cancelled = {
    tripUpdate: {
      trip: { tripId: 'C1', routeId: '17', scheduleRelationship: 3 },
      stopTimeUpdates: [],
    },
  };
  const twin = {
    tripUpdate: {
      // The twin: modified_trip only, no relationship, the same stop times.
      trip: { affectedTripId: 'C1' },
      tripProperties: { tripId: 'C1', tripHeadsign: '8 SACKVILLE TERMINAL' },
      stopTimeUpdates: [{ stopId: '10', departure: { time: NOW + 300 } }],
    },
  };
  const kept = {
    tripUpdate: {
      trip: { tripId: 'K1', routeId: '17' },
      stopTimeUpdates: [{ stopId: '10', departure: { time: NOW + 400 } }],
    },
  };
  for (const entities of [
    [cancelled, twin, kept],
    [twin, kept, cancelled],
  ]) {
    clearRealtimeCache();
    stubFetch({ [FEED]: encodeFeed({ timestamp: NOW, entities }) });
    const board = await fetchDepartures(config, config.watched.stops[0], {
      now: NOW_MS,
      mono: 0,
    });
    assert.deepEqual(
      board.map((departure) => departure.tripId),
      ['K1'],
    );
  }
  // Cancelled by the update that names it as `affected_trip_id` only.
  clearRealtimeCache();
  const byModified = {
    tripUpdate: {
      trip: { affectedTripId: 'C1', scheduleRelationship: 3 },
      stopTimeUpdates: [],
    },
  };
  const itself = {
    tripUpdate: { ...twin.tripUpdate, trip: { tripId: 'C1', routeId: '17' } },
  };
  stubFetch({ [FEED]: encodeFeed({ timestamp: NOW, entities: [itself, byModified, kept] }) });
  const left = await fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: 0 });
  assert.deepEqual(
    left.map((departure) => departure.tripId),
    ['K1'],
  );
  // DELETED (7) is a trip that does not run either.
  clearRealtimeCache();
  const deleted = {
    tripUpdate: {
      trip: { tripId: 'D1', routeId: '17', scheduleRelationship: 7 },
      stopTimeUpdates: [{ stopId: '10', departure: { time: NOW + 200 } }],
    },
  };
  stubFetch({ [FEED]: encodeFeed({ timestamp: NOW, entities: [deleted, kept] }) });
  const board = await fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: 0 });
  assert.deepEqual(
    board.map((departure) => departure.tripId),
    ['K1'],
  );
});

test('a feed without any trip, right after one with trips: the last good read stands in a while', async () => {
  const [stop] = config.watched.stops;
  const empty = encodeFeed({ timestamp: NOW, entities: [] });
  const timetable = stopTimesPayload(NOW_MS, [{ minutes: 60, tripId: 'night' }]);
  let current = feed();
  stubFetch({ [FEED]: () => current, '/v5/stoptimes': timetable });
  const ids = async (mono) =>
    (await fetchBoard(config, stop, { now: NOW_MS, mono })).departures.map(({ tripId }) => tripId);
  assert.deepEqual(await ids(0), ['soon', 'late', 'night']);
  current = empty;
  assert.deepEqual(await ids(60_000), ['soon', 'late', 'night']);
  assert.deepEqual(await ids(STALE_FEED_MAX_MS - 1), ['soon', 'late', 'night']);
  // Trips deleted from the feed are no trips.
  const entity = { isDeleted: true, tripUpdate: { trip: { tripId: 'gone', routeId: '17' } } };
  current = encodeFeed({ timestamp: NOW, entities: [entity] });
  assert.deepEqual(await ids(120_000), ['soon', 'late', 'night']);
  current = empty;
  // Five minutes later it is believed: the timetable alone.
  clearBoardMemory();
  assert.deepEqual(await ids(STALE_FEED_MAX_MS), ['night']);
  assert.deepEqual(await ids(STALE_FEED_MAX_MS + 60_000), ['night']);
  // An empty feed after an empty one is a good read.
  const { mono } = await getTripUpdates(config, { now: NOW_MS, mono: STALE_FEED_MAX_MS + 120_000 });
  assert.equal(mono, STALE_FEED_MAX_MS + 120_000);
});

test('a feed without any trip is a good read for stops never read before', async () => {
  let current = feed();
  stubFetch({ [FEED]: () => current });
  await getTripUpdates(config, { now: NOW_MS, mono: 0 });
  current = encodeFeed({ timestamp: NOW, entities: [] });
  const stops = [{ id: '600016' }];
  assert.equal((await getTripUpdates(config, { now: NOW_MS, mono: 60_000, stops })).tripCount, 0);
});

test('without any trip nor a timetable, the departures are unknown, never "no departure"', async () => {
  stubFetch({ [FEED]: encodeFeed({ timestamp: NOW, entities: [] }) });
  await assert.rejects(
    fetchBoard(config, config.watched.stops[0], { now: NOW_MS, mono: 0 }),
    (err) => /departures unknown/.test(err.userMessage.en),
  );
});

test('a feed that fails in any way: the last good read stands in 5 minutes, then the timetable', async () => {
  const [stop] = config.watched.stops;
  let current = feed();
  stubFetch({
    [FEED]: () => current,
    '/v5/stoptimes': stopTimesPayload(NOW_MS, [{ minutes: 60, tripId: 'T' }]),
  });
  const at = async (mono) => {
    clearPauses();
    const board = await fetchBoard(config, stop, { now: NOW_MS, mono });
    return [board.departures.map(({ tripId }) => tripId).join(), Boolean(board.realtimeDown)];
  };
  await at(0);
  current = { status: 503, body: 'down' };
  assert.deepEqual(await at(STALE_FEED_MAX_MS - 1000), ['soon,late,T', false]);
  clearBoardMemory();
  assert.deepEqual(await at(STALE_FEED_MAX_MS + 1000), ['T', true]);
  // Asked for now, by a scene: the failure, not the read kept.
  clearRealtimeCache();
  current = feed();
  clearPauses();
  await getTripUpdates(config, { now: NOW_MS, mono: 0 });
  current = { status: 503, body: 'down' };
  await assert.rejects(getTripUpdates(config, { now: NOW_MS, mono: 60_000, fresh: true }), {
    status: 503,
  });
});
