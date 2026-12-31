// -----------------------------------------------------------------------------
// The stops a new GTFS retires from the table (scripts/update-stops.mjs): those
// missing from both archives, the school buses' one included.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stopByCode } from '../src/api/stops.js';
import { updateStops, zipOf } from './helpers/updateStops.js';

/** The stops only the school buses serve: nothing in the normal archive on 2026-12-31. */
const SCHOOL_ONLY =
  '311438 311439 311442 311444 312008 312009 312011 317192 319088 322325 322500 322501'.split(' ');

test('a stop only the school buses serve is not retired', () => {
  for (const code of SCHOOL_ONLY) assert.equal(stopByCode(code).retired, false, code);
});

test('update-stops retires what both archives miss, and adds no stop of the school one', async () => {
  const stop = (code) => [code, `Stop ${code}`, -27.4, 153, [code], [code]];
  const archive = (codes) =>
    zipOf({
      'stops.txt': [
        'stop_id,stop_code,stop_name,stop_lat,stop_lon',
        ...codes.map((code) => `${code},${code},Stop ${code},-27.4,153`),
      ],
      'routes.txt': ['route_id,route_short_name', 'R,5'],
      'stop_times.txt': ['trip_id,stop_id', ...codes.map((code) => `T,${code}`)],
    });
  const { stops, retired } = await updateStops(
    ['300001', '300002', '300003'].map(stop),
    { 'normal.zip': archive(['300001']), 'school.zip': archive(['300001', '300002', '300004']) },
    ['normal.zip', 'school.zip'],
  );
  assert.deepEqual(stops, ['300001', '300002', '300003'].map(stop));
  assert.deepEqual(retired, ['300003']);
});
