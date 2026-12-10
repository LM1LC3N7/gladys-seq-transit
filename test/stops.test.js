// -----------------------------------------------------------------------------
// The stop table (gtfs/) and the script that generates it.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import {
  fold,
  normalizeRoute,
  routeLabel,
  searchStops,
  stopByCode,
  stopsNear,
} from '../src/api/stops.js';
import {
  buildRoutes,
  buildStops,
  parseCsv,
  routeLabel as gtfsRouteLabel,
  zipEntries,
} from '../scripts/update-stops.mjs';
import { NETWORK, stopNameOf } from '../src/network.js';

test('a stop code gives its name, its position and its GTFS stop_ids', () => {
  const stop = stopByCode('000010');
  assert.equal(stop.name, 'Ann Street Stop 11 at King George Square');
  assert.deepEqual(stop.ids, ['10']);
  assert.deepEqual(stop.query, ['10']);
  assert.equal(stop.scheduleOnly, false);
  assert.equal(stopByCode('011501').name, 'UQ Lakes stop A');
  assert.equal(stopByCode(' 011501 '), stopByCode('011501'));
  // Six digits on the sign: a code typed without its leading zeros is padded.
  assert.equal(stopByCode('10'), stopByCode('000010'));
  assert.equal(stopByCode('11501'), stopByCode('011501'));
  assert.equal(stopByCode('600016').name, 'Central station, platform 3');
  assert.equal(stopByCode('0000010'), null);
  assert.equal(stopByCode('12a'), null);
  // The stations ("place_…") have no stop_code: their platforms do.
  assert.equal(stopByCode('place_censta'), null);
  assert.equal(stopByCode('000000'), null);
});

test('the real-time stop_ids of the landmarks are in the table', () => {
  // The feeds speak the stop_id, the table maps the code to it: a stop_id
  // the table lacks would leave a board empty (2026-12-10: every stop_id of
  // the TripUpdates was a stop of the table, none a station).
  for (const [code, id] of [
    ['000010', '10'],
    ['600016', '600016'],
    ['011501', '11501'],
  ]) {
    assert.deepEqual(stopByCode(code).ids, [id]);
  }
});

test('route ids become the labels riders use, whatever their version', () => {
  assert.equal(routeLabel('333-4'), '333');
  assert.equal(routeLabel('333'), '333');
  assert.equal(routeLabel('BRSH-5'), 'BRSH');
  assert.equal(routeLabel('L1-32'), 'L1');
  assert.equal(routeLabel('F1-18'), 'F1');
  // A version the table does not know yet (a new timetable): the short name.
  assert.equal(routeLabel('333-99'), '333');
  assert.equal(routeLabel('9999-4'), '9999');
  assert.equal(routeLabel('017-4'), '17');
  assert.equal(routeLabel('nope'), null);
  assert.equal(routeLabel(undefined), null);
  // Never an inherited property of the table.
  assert.equal(routeLabel('constructor'), null);
  assert.equal(routeLabel('__proto__-4'), null);
  assert.equal(normalizeRoute(' 017 '), '17');
  assert.equal(normalizeRoute('0'), '0');
  assert.equal(normalizeRoute('m1'), 'M1');
});

test('the stops near a point come closest first, within the radius', () => {
  // UQ Lakes stop A.
  const near = stopsNear({ lat: -27.497753, lon: 153.018234 }, 350);
  assert.ok(near.length > 1);
  assert.ok(near.every((stop) => stop.distance <= 350));
  assert.deepEqual(
    near.map((stop) => stop.distance),
    [...near.map((stop) => stop.distance)].sort((a, b) => a - b),
  );
  assert.equal(near[0].code, '011501');
});

test('the search matches every word of the query, or the code itself', () => {
  // Two stops of a square share most of their name, not a code.
  const codes = searchStops('ann street king george square').map((stop) => stop.code);
  assert.ok(codes.includes('000010') && codes.includes('000276'), codes.join());
  assert.equal(searchStops('000010')[0].code, '000010');
  assert.deepEqual(searchStops('   '), []);
  assert.equal(fold('Côte-des-Neiges'), 'cote des neiges');
});

test('the stop names are kept as written, spaces folded', () => {
  assert.equal(
    stopNameOf('Ann Street Stop 11 at King George Square'),
    'Ann Street Stop 11 at King George Square',
  );
  assert.equal(stopNameOf('  Central station,  platform 3 '), 'Central station, platform 3');
  assert.equal(stopNameOf(undefined), '');
  // The short names are the labels: no own route naming.
  assert.equal(
    gtfsRouteLabel({ route_id: 'BRSH-5', route_short_name: 'BRSH', route_long_name: 'x' }),
    'BRSH',
  );
  assert.equal(gtfsRouteLabel({ route_id: '333-4', route_short_name: '333' }), '333');
});

test('the CSV parser handles quotes, commas in fields and a byte order mark', () => {
  const rows = parseCsv('﻿stop_id,stop_name\r\n1,"Main St, ""North"""\n2,Plain\n');
  assert.deepEqual(rows, [
    { stop_id: '1', stop_name: 'Main St, "North"' },
    { stop_id: '2', stop_name: 'Plain' },
  ]);
});

test('the stop table groups the platforms of a station under its code', () => {
  const rows = parseCsv(
    [
      'stop_id,stop_code,stop_name,stop_lat,stop_lon,location_type,parent_station',
      'S,3009,RIDEAU,45.4262,-75.6917,1,',
      'A,3009,RIDEAU A,45.4261,-75.6916,0,S',
      'B,3009,RIDEAU B,45.4263,-75.6918,0,S',
      'E,,RIDEAU ENTRANCE,45.4263,-75.6918,2,S',
      'X,0513,WOODROFFE / STRANDHERD,45.27,-75.75,0,',
      'Y,0513,STRANDHERD / WOODROFFE,45.27,-75.75,0,',
      'Z,,NO CODE,45,-75,0,',
    ].join('\n'),
  );
  const stops = buildStops(rows, (row) => row.stop_name);
  assert.deepEqual(stops, [
    ['0513', 'WOODROFFE / STRANDHERD', 45.27, -75.75, ['X', 'Y'], ['X', 'Y']],
    ['3009', 'RIDEAU', 45.4262, -75.6917, ['S', 'A', 'B'], ['S']],
  ]);
  assert.equal(gtfsRouteLabel({ route_id: '1', route_short_name: '099' }), '99');
  // A network versioning its route_ids (ETS): the short name maps too.
  assert.deepEqual(
    buildRoutes([
      { route_id: '201-20786', route_short_name: '201' },
      { route_id: '201-20801', route_short_name: '201' },
      { route_id: '7', route_short_name: '7' },
    ]),
    { 7: '7', 201: '201', '201-20786': '201', '201-20801': '201' },
  );
  assert.equal(
    gtfsRouteLabel({ route_id: '2', route_short_name: '', route_long_name: 'Expo Line' }),
    'Expo Line',
  );
});

test('the ZIP reader finds a deflated file in an archive', () => {
  const name = Buffer.from('stops.txt');
  const content = Buffer.from('stop_id\n1\n');
  const data = deflateRawSync(content);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(content.length, 22);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(content.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(0, 42);
  const centralOffset = local.length + name.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + name.length, 12);
  end.writeUInt32LE(centralOffset, 16);
  const zip = Buffer.concat([local, name, data, central, name, end]);
  const entries = zipEntries(zip);
  assert.equal(entries.get('stops.txt')().toString(), 'stop_id\n1\n');
  assert.throws(() => zipEntries(Buffer.alloc(40)), /Not a ZIP/);
});

test('the open data terms and the licence travel with the data and every text', async () => {
  const { readFileSync } = await import('node:fs');
  const url = NETWORK.gtfs.termsUrl;
  assert.equal(url, 'https://www.translink.com.au/about-translink/open-data/terms-and-conditions');
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  for (const path of ['README.md', 'docs/en.md', 'docs/fr.md', 'THIRD_PARTY_NOTICES.md']) {
    const text = read(path);
    assert.ok(text.includes(url), `${path} lacks the terms URL`);
    assert.ok(text.includes('CC BY 4.0'), `${path} lacks the licence`);
    assert.ok(
      text.includes('https://creativecommons.org/licenses/by/4.0/'),
      `${path} lacks the licence URL`,
    );
  }
  for (const path of ['gtfs/stops.json', 'gtfs/routes.json']) {
    assert.equal(JSON.parse(read(path)).terms, url, `${path} lacks the terms field`);
  }
  assert.ok(read('scripts/update-stops.mjs').includes('NETWORK.gtfs.termsUrl'));
});
