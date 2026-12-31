// -----------------------------------------------------------------------------
// Dashboard widgets: every content must pass the SDK's own validator (the
// vocabulary and the budget the core enforces), and no failure may reach the
// dashboard as an exception.
// -----------------------------------------------------------------------------

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from './helpers/fakeGladys.js';
import { restoreFetch, stubFetch } from './helpers/stubFetch.js';
import { alertsFeed, lineAlert, stopTimesPayload } from './helpers/fixtures.js';
import { clearPauses } from '../src/api/http.js';
import { encodeFeed } from './helpers/gtfsRealtimeEncoder.js';
import { normalizeConfig } from '../src/config.js';
import { clearReadings } from '../src/devices/readings.js';
import { clearRealtimeCache } from '../src/api/realtime.js';
import { clearBoardMemory, REALTIME_DOWN, TIMETABLE_MISSING } from '../src/api/board.js';
import { clearTransitousCache } from '../src/api/transitous.js';
import { departuresContent } from '../src/widgets/index.js';
import { heading, lineRows, truncate, WIDGETS } from '../src/widgets/index.js';
import { NETWORK } from '../src/network.js';
import { stopByCode } from '../src/api/stops.js';

const TRIP_UPDATES_PATH = new URL(NETWORK.realtime.tripUpdatesUrl).pathname;
const ALERTS_PATH = new URL(NETWORK.realtime.alertsUrl).pathname;

const config = normalizeConfig({ stops: '000010', language: 'fr' });

function routes(extra = {}) {
  const now = Math.floor(Date.now() / 1000);
  return {
    '/v5/stoptimes': stopTimesPayload(Date.now(), [{ minutes: 100.5, tripId: 'P' }]),
    [TRIP_UPDATES_PATH]: encodeFeed({
      timestamp: now,
      entities: Array.from({ length: 12 }, (_, index) => ({
        tripUpdate: {
          trip: { tripId: `T${index}`, routeId: index % 2 ? '2' : '17' },
          stopTimeUpdates: [
            {
              stopId: '10',
              departure: { time: now + index * 240, delay: index === 3 ? 600 : 0 },
            },
          ],
        },
      })),
    }),
    [ALERTS_PATH]: alertsFeed([lineAlert('shorncliffe', 'Long closure text. '.repeat(40))]),
    ...extra,
  };
}

function assertValid(content) {
  assert.deepEqual(validateWidgetContent(content), []);
}

beforeEach(() => {
  clearReadings();
  clearRealtimeCache();
  clearTransitousCache();
  clearBoardMemory();
});
afterEach(() => restoreFetch());

test('the departures board is valid and capped', async () => {
  stubFetch(routes());
  const content = await WIDGETS.departures(createFakeGladys(), {
    settings: { stop: 'transit-stop:000010' },
    config,
  });
  assertValid(content);
  const board = content.components.find((component) => component.type === 'status');
  assert.equal(board.items.length, 8);
  assert.equal(board.items[3].color, 'warning');
  // Every bus listed is tracked: nothing to explain.
  assert.equal(content.components.at(-1), board);
});

test('the board says what it misses, and what is not known is never "no departure"', async () => {
  const ask = () =>
    WIDGETS.departures(createFakeGladys(), {
      settings: { stop: 'transit-stop:000010' },
      config,
    });
  const down = { '/v5/stoptimes': { status: 503, body: '' } };
  stubFetch(routes(down));
  const partial = await ask();
  assertValid(partial);
  assert.deepEqual(partial.components.at(-1).text, TIMETABLE_MISSING.partial);
  clearReadings();
  clearRealtimeCache();
  restoreFetch();
  const now = Math.floor(Date.now() / 1000);
  stubFetch(routes({ ...down, [TRIP_UPDATES_PATH]: encodeFeed({ timestamp: now }) }));
  const unknown = await ask();
  assertValid(unknown);
  assert.deepEqual(unknown.components[0].text, TIMETABLE_MISSING.nothing);
  assert.doesNotMatch(JSON.stringify(unknown), /No upcoming|Aucun passage/);
});

test('a stop without real time says that its timetable is not answering', async (t) => {
  // No such stop in the shipped table: one made of a plain stop, for the sisters.
  const stop = stopByCode('000010');
  t.after(() => {
    stop.scheduleOnly = false;
  });
  stop.scheduleOnly = true;
  stubFetch(routes({ '/v5/stoptimes': { status: 503, body: '' } }));
  const content = await WIDGETS.departures(createFakeGladys(), {
    settings: { stop: 'transit-stop:000010' },
    config,
  });
  assertValid(content);
  assert.match(content.components[0].text.en, /timetable service \(Transitous\) is not answering/);
  assert.match(content.components[0].text.fr, /Transitous\) ne répond pas/);
});

test('the line card is valid, and truncates a long message to the budget', async () => {
  stubFetch(routes());
  const content = await WIDGETS.line_status(createFakeGladys(), { settings: {}, config });
  assertValid(content);
  const status = content.components.find((component) => component.type === 'status');
  // 13 lines, 10 rows: the disrupted one first, 8 normal ones, then the 4 others.
  assert.equal(NETWORK.lines.length, 13);
  assert.deepEqual(
    status.items.map((item) => item.color),
    ['danger', ...Array(9).fill('success')],
  );
  assert.deepEqual(status.items[0].label, { en: 'Shorncliffe line', fr: 'Ligne de Shorncliffe' });
  // The title is the localised name of the lines, never "[object Object]".
  assert.deepEqual(content.components[0].text, { en: 'Rail lines', fr: 'Lignes ferroviaires' });
  assert.ok(!JSON.stringify(content).includes('[object Object]'));
  assert.deepEqual(status.items[9].label, { en: '4 other lines', fr: '4 autres lignes' });
  // No bike share here: no bike card.
  assert.deepEqual(Object.keys(WIDGETS).sort(), ['departures', 'line_status']);
});

test('past ten lines, a line in trouble is never hidden behind the summary row', () => {
  const line = (index, status) => ({
    id: `l${index}`,
    name: { en: `L${index}`, fr: `L${index}` },
    status,
  });
  const few = Array.from({ length: 10 }, (_, index) => line(index, 'normal'));
  // Ten or fewer: every line, in its order.
  assert.deepEqual(
    lineRows(few).map((row) => row.label.en),
    few.map((entry) => entry.name.en),
  );
  // Eleven lines in trouble, the last two unknown: the summary row says Unknown.
  const many = [
    ...Array.from({ length: 9 }, (_, index) => line(index, 'disrupted')),
    line(9, 'unknown'),
    line(10, 'normal'),
    line(11, 'unknown'),
    line(12, 'notice'),
  ];
  const rows = lineRows(many);
  assert.equal(rows.length, 10);
  assert.ok(rows.slice(0, 9).every((row) => row.color === 'danger'));
  assert.deepEqual(rows[9].label, { en: '4 other lines', fr: '4 autres lignes' });
  assert.equal(rows[9].color, 'warning');
  // One Notice among them (two Unknown, one Normal): said with its count.
  assert.deepEqual(rows[9].value, { en: '1 Notice', fr: '1 Avis' });
  // Three Normal and one Notice: never "4 … Notice".
  const mostlyNormal = [
    ...Array.from({ length: 9 }, (_, index) => line(index, 'disrupted')),
    line(9, 'normal'),
    line(10, 'notice'),
    line(11, 'normal'),
    line(12, 'normal'),
  ];
  assert.deepEqual(lineRows(mostlyNormal)[9].value, { en: '1 Notice', fr: '1 Avis' });
  // At equal status, the lines keep their order, refresh after refresh.
  const mixed = [
    line(0, 'notice'),
    ...Array.from({ length: 12 }, (_, i) => line(i + 1, 'disrupted')),
  ];
  assert.deepEqual(
    lineRows(mixed)
      .slice(0, 9)
      .map((row) => row.label.en),
    ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9'],
  );
  // All unknown: the summary row is unknown, never normal.
  const unknown = Array.from({ length: 13 }, (_, index) => line(index, 'unknown'));
  assert.deepEqual(lineRows(unknown)[9].value, { en: '4 Unknown', fr: '4 Inconnu' });
});

test('failures become a card that says what is wrong', async () => {
  stubFetch(routes({ [TRIP_UPDATES_PATH]: { status: 403, body: '' } }));
  const refused = await WIDGETS.departures(createFakeGladys(), {
    settings: { stop: 'transit-stop:000010' },
    config,
  });
  assertValid(refused);
  assert.deepEqual(refused.components.at(-1).text, REALTIME_DOWN.failing);
  clearPauses();

  const unset = await WIDGETS.departures(createFakeGladys(), { settings: {}, config });
  assertValid(unset);
  assert.match(unset.components[0].text.en, /Choose a stop/);

  const notWatched = await WIDGETS.line_status(createFakeGladys(), {
    settings: {},
    config: normalizeConfig({ watch_lines: false }),
  });
  assert.match(notWatched.components[0].text.fr, /pas surveillées/);
});

test('a slow API gets a loading card rather than a dashboard error', async () => {
  // An answer that comes, but long after the card's deadline.
  globalThis.fetch = () =>
    new Promise((resolve) =>
      setTimeout(() => resolve({ ok: false, status: 503, text: async () => '' }), 100),
    );
  const content = await WIDGETS.departures(
    createFakeGladys(),
    { settings: { stop: 'transit-stop:000010' }, config },
    { deadlineMs: 10 },
  );
  assertValid(content);
  assert.match(content.components[0].text.en, /longer than usual/);
});

test('truncate', () => {
  assert.equal(truncate('abc', 5), 'abc');
  assert.equal(truncate('abcdef', 5), 'abcd…');
});

test('a scheduled board is grey, marked "~", and asks for no key', () => {
  const now = Math.floor(Date.now() / 1000);
  const departures = [
    { route: '17', headsign: 'Downtown', minutes: 5, time: now + 300, realtime: false },
  ];
  const content = departuresContent('Arrêt', { departures, incomplete: null });
  assertValid(content);
  const board = content.components.find((component) => component.type === 'status');
  assert.equal(board.items[0].color, 'neutral');
  assert.match(board.items[0].value, /^~5 min$/);
  assert.equal(content.components.at(-1).text.fr, '~ horaire prévu.');
  // Neither source names the route.
  const unnamed = departuresContent('Arrêt', {
    departures: [{ ...departures[0], route: '' }],
    incomplete: null,
  });
  assert.deepEqual(unnamed.components[1].label, {
    en: 'Route ? → Downtown',
    fr: 'Ligne ? → Downtown',
  });
  // The core drops a third text: one caption, what is missing first.
  const partial = departuresContent('Arrêt', { departures, incomplete: TIMETABLE_MISSING.partial });
  assertValid(partial);
  const texts = partial.components.filter((component) => component.type === 'text');
  assert.deepEqual(texts.at(-1).text, TIMETABLE_MISSING.partial);
  assert.equal(texts.length, 2);
});

test('an empty board says so', () => {
  const content = departuresContent('Arrêt', { departures: [], incomplete: null });
  assertValid(content);
  assert.match(content.components[1].text.fr, /Aucun passage/);
});

test('a heading cuts each language of a localised title to the budget', () => {
  const long = { en: 'E'.repeat(60), fr: 'F'.repeat(45) };
  const { text } = heading(long);
  assert.equal(text.en.length, 40);
  assert.equal(text.fr.length, 40);
  assert.ok(text.en.endsWith('…') && text.fr.startsWith('FFF'));
  assert.equal(heading('Short').text, 'Short');
  assert.equal(heading({ en: 'Rail lines', fr: 'Lignes' }).text.fr, 'Lignes');
});
