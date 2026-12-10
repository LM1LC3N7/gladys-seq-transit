// -----------------------------------------------------------------------------
// The status of the train lines and of the light rail, from the SEQ
// GTFS-Realtime service alerts (protobuf, versioned route_ids).
// -----------------------------------------------------------------------------

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAlert,
  fetchLineStatus,
  boundMessage,
  isActive,
  MAX_MESSAGE,
  LINE_STATUS,
  parseAlerts,
  pickText,
} from '../src/api/lines.js';
import { clearRealtimeCache } from '../src/api/realtime.js';
import { decodeAlerts } from '../src/api/gtfsRealtime.js';
import { normalizeConfig } from '../src/config.js';
import { NETWORK, RAIL_TERMINI, routeKeyOf } from '../src/network.js';
import { alertsFeed, lineAlert, routeOf } from './helpers/fixtures.js';
import { restoreFetch, stubFetch } from './helpers/stubFetch.js';

const NOW_MS = 1_796_870_000_000;
const NOW = NOW_MS / 1000;
const ALERTS = new URL(NETWORK.realtime.alertsUrl).pathname;

const feedAt = (alerts) => alertsFeed(alerts, NOW);
const statuses = (status) => Object.fromEntries(status.lines.map((line) => [line.id, line.status]));
const read = (alerts, language = 'en') =>
  parseAlerts(decodeAlerts(alertsFeed(alerts)), { language, now: NOW_MS });
const routeAlert = (routeIds, text, extra = {}) => ({
  effect: 2, // REDUCED_SERVICE
  informedEntities: routeIds.map((routeId) => ({ routeId })),
  headerText: [{ text, language: 'en-AU' }],
  ...extra,
});

beforeEach(() => clearRealtimeCache());
afterEach(() => restoreFetch());

test('no alert: every line runs normally', () => {
  const status = read([]);
  assert.ok(status.lines.every((line) => line.status === LINE_STATUS.NORMAL && !line.message));
  assert.deepEqual(
    status.lines.map((line) => line.id),
    NETWORK.lines.map((line) => line.id),
  );
});

test('the line ids are forever, and safe in a feature key', () => {
  assert.deepEqual(
    NETWORK.lines.map((line) => line.id),
    [
      'airport',
      'beenleigh',
      'caboolture',
      'cleveland',
      'doomben',
      'ferny_grove',
      'gold_coast',
      'ipswich',
      'redcliffe',
      'shorncliffe',
      'springfield',
      'sunshine_coast',
      'light_rail',
    ],
  );
  for (const line of NETWORK.lines) {
    assert.match(line.id, /^[a-z_]+$/);
    assert.ok(line.name.en.length <= 30 && line.name.fr.length <= 30, line.id);
  }
});

test('a line alert disrupts its line only, with its message', () => {
  const status = read([lineAlert('shorncliffe')], 'fr');
  assert.equal(statuses(status).shorncliffe, LINE_STATUS.DISRUPTED);
  assert.equal(statuses(status).beenleigh, LINE_STATUS.NORMAL);
  // No French text: the English one rather than nothing.
  assert.equal(
    status.lines.find((line) => line.id === 'shorncliffe').message,
    'Shorncliffe line: no trains between Northgate and Shorncliffe.',
  );
});

test('the route_ids are compared by their short name, whatever their version', () => {
  assert.equal(routeKeyOf('BRSH-5'), 'BRSH');
  assert.equal(routeKeyOf('BRSH-12'), 'BRSH');
  assert.equal(routeKeyOf('F1-18'), 'F1');
  assert.equal(routeKeyOf('BRSH'), 'BRSH');
  // Not a version: kept whole.
  assert.equal(routeKeyOf('BR-SH-x'), 'BR-SH-x');
  assert.equal(routeKeyOf(undefined), '');
  for (const version of ['5', '6', '41']) {
    const status = read([routeAlert([`BRSH-${version}`], 'Track closure')]);
    assert.equal(statuses(status).shorncliffe, LINE_STATUS.DISRUPTED, version);
  }
});

test('a through route counts for its two lines, a city route for none', () => {
  // Beenleigh to Ferny Grove, through the city.
  const status = read([routeAlert(['BNFG-5'], 'Delays through the city')]);
  assert.equal(statuses(status).beenleigh, LINE_STATUS.DISRUPTED);
  assert.equal(statuses(status).ferny_grove, LINE_STATUS.DISRUPTED);
  assert.equal(statuses(status).cleveland, LINE_STATUS.NORMAL);
  // Brisbane City to Brisbane City: no line of the device.
  const city = read([routeAlert(['BRBR-5'], 'Inner city')]);
  assert.ok(city.lines.every((line) => line.status === LINE_STATUS.NORMAL));
  // Two codes for one line: Ipswich and Rosewood, Nambour and Gympie North.
  assert.equal(statuses(read([routeAlert(['RWBR-5'], 'x')])).ipswich, LINE_STATUS.DISRUPTED);
  assert.equal(statuses(read([routeAlert(['BRGY-5'], 'x')])).sunshine_coast, LINE_STATUS.DISRUPTED);
  // Every terminus but the city makes a line.
  const coded = new Set(NETWORK.lines.flatMap((line) => line.routeIds));
  for (const code of RAIL_TERMINI.filter((entry) => entry !== 'BR')) {
    assert.ok(coded.has(`BR${code}`) && coded.has(`${code}BR`), code);
  }
});

test('a bus or ferry route, or a station, leaves the lines alone', () => {
  const status = read([
    routeAlert(['19-4', 'F1-18', '555-7'], 'Bus detour'),
    {
      effect: 6,
      informedEntities: [{ stopId: 'place_moosta' }, { stopId: '600019' }],
      headerText: [{ text: 'Moorooka station - extended closure', language: 'en-AU' }],
    },
  ]);
  assert.ok(status.lines.every((line) => line.status === LINE_STATUS.NORMAL));
});

test('the light rail has its own line', () => {
  const status = read([routeAlert(['L1-32'], 'Light rail: buses replace trams')]);
  assert.equal(statuses(status).light_rail, LINE_STATUS.DISRUPTED);
  assert.equal(statuses(status).gold_coast, LINE_STATUS.NORMAL);
});

test('accessibility and future alerts leave the line running', () => {
  const status = read([
    // An elevator: an accessibility issue.
    lineAlert('beenleigh', 'Lift outage', { effect: 11 }),
    // Next weekend's closure, announced today.
    lineAlert('shorncliffe', 'Weekend closure', {
      activePeriods: [{ start: NOW + 86_400 * 5, end: NOW + 86_400 * 6 }],
    }),
  ]);
  assert.ok(status.lines.every((line) => line.status === LINE_STATUS.NORMAL));
});

test('a stop alert is about the stop: the line runs (the sisters rule)', () => {
  const closed = lineAlert('ferny_grove', 'Alderley station: platform closed.', {
    effect: 1,
    severity: 4,
    informedEntities: [{ routeId: routeOf('ferny_grove'), stopId: 'place_aldsta' }],
  });
  assert.equal(statuses(read([closed])).ferny_grove, LINE_STATUS.NORMAL);
});

test('a modified timetable is a notice, the worst status wins, messages of that status only', () => {
  const status = read([
    lineAlert('cleveland', 'Timetable changes from Monday.', { effect: 6 }),
    lineAlert('beenleigh', 'Timetable changes.', { effect: 6 }),
    lineAlert('beenleigh', 'No trains between Dutton Park and Salisbury.'),
  ]);
  assert.equal(statuses(status).cleveland, LINE_STATUS.NOTICE);
  const line = status.lines.find((entry) => entry.id === 'beenleigh');
  assert.equal(line.status, LINE_STATUS.DISRUPTED);
  assert.equal(line.message, 'No trains between Dutton Park and Salisbury.');
});

test('helpers: texts, periods, effects', () => {
  const texts = [
    { text: 'Hello', language: 'en-AU' },
    { text: 'Bonjour', language: 'fr' },
  ];
  assert.equal(pickText(texts, 'fr'), 'Bonjour');
  assert.equal(pickText(texts, 'en'), 'Hello');
  assert.equal(pickText([{ text: 'Only' }], 'fr'), 'Only');
  assert.equal(pickText(undefined, 'fr'), '');
  assert.equal(isActive({ activePeriods: [] }, NOW), true);
  assert.equal(isActive({ activePeriods: [{ start: NOW - 10 }] }, NOW), true);
  assert.equal(isActive({ activePeriods: [{ end: NOW - 10 }] }, NOW), false);
  assert.equal(classifyAlert({ effect: 3 }), LINE_STATUS.DISRUPTED);
  assert.equal(classifyAlert({ effect: 7, severity: 4 }), LINE_STATUS.DISRUPTED);
  assert.equal(classifyAlert({ effect: 7 }), LINE_STATUS.NOTICE);
});

test('the status is read from the open alerts feed, in HTTPS, without a key', async () => {
  const calls = stubFetch({ [ALERTS]: feedAt([lineAlert('shorncliffe')]) });
  const status = await fetchLineStatus(normalizeConfig(), { now: NOW_MS });
  assert.equal(statuses(status).shorncliffe, LINE_STATUS.DISRUPTED);
  assert.equal(calls[0].url, NETWORK.realtime.alertsUrl);
  assert.equal(new URL(calls[0].url).protocol, 'https:');
  assert.match(calls[0].url, /^https:\/\/gtfsrt\.api\.translink\.com\.au\/api\/realtime\/SEQ\//);
  // Some operators refuse a strict protobuf Accept header (HTTP 406): */* is kept.
  assert.match(calls[0].headers.Accept, /\*\/\*/);
  assert.equal(calls[0].headers.Authorization, undefined);
});

test('the messages of one line are told apart, not run together', () => {
  const status = read([
    lineAlert('shorncliffe', 'Evening track closures: A'),
    lineAlert('shorncliffe', 'Evening track closures: B'),
  ]);
  assert.equal(
    status.lines.find((line) => line.id === 'shorncliffe').message,
    'Evening track closures: A · Evening track closures: B',
  );
});

test('the message of a line is bounded, cut at a word', () => {
  const long = Array.from({ length: 4000 }, (_, index) => `word${index}`).join(' ');
  const status = read([lineAlert('shorncliffe', long)]);
  const message = status.lines.find((line) => line.id === 'shorncliffe').message;
  assert.ok(message.length <= MAX_MESSAGE, `length ${message.length}`);
  assert.ok(message.length > MAX_MESSAGE - 20);
  assert.ok(message.endsWith('…'));
  assert.match(message.slice(0, -1), /word\d+$/);
  assert.equal(boundMessage('short'), 'short');
  assert.equal(boundMessage('x'.repeat(MAX_MESSAGE)), 'x'.repeat(MAX_MESSAGE));
  assert.equal(boundMessage('x'.repeat(MAX_MESSAGE + 1)).length, MAX_MESSAGE);
});
