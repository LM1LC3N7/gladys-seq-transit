// -----------------------------------------------------------------------------
// The transit network this integration serves: the public transport of South
// East Queensland (Brisbane, the Gold Coast, the Sunshine Coast, Ipswich…),
// buses, trains, ferries and the Gold Coast light rail, with the status of
// the suburban train lines and of the light rail.
//
// Everything that names the operator, its feeds or its lines lives here, so
// the rest of the code reads "the network", "the bike share", "the lines" —
// and the sister integrations (TransLink Vancouver, OC Transpo, RTC Québec,
// TTC, Calgary Transit, ETS Edmonton, YRT, MiWay, LTC) differ from this one by
// this file, their gtfs/ folder and their texts, not by their logic.
//
// The data comes from the Queensland Government (Department of Transport and
// Main Roads), under CC BY 4.0 and its Open data terms and conditions: the
// operator's name and logo need a prior approval, not asked for, so no
// displayed name carries them ("Brisbane – …"); they only appear in the
// attribution and the trademark notice of the docs.
// -----------------------------------------------------------------------------

/** The open GTFS-Realtime feeds of South East Queensland: no key, HTTPS. */
const FEEDS = 'https://gtfsrt.api.translink.com.au/api/realtime/SEQ';

/**
 * The route_id of the feeds carries a version after a dash ("BRSH-5",
 * "19-4", "F1-18"): the number before it is the route_short_name. A new
 * timetable may bump the version while the image still ships the old table:
 * the line device and the labels key on the short name, never on the
 * versioned id.
 * @param {unknown} routeId
 * @returns {string}
 */
export function routeKeyOf(routeId) {
  const value = String(routeId ?? '').trim();
  const match = /^([A-Za-z0-9]+)-\d{1,4}$/.exec(value);
  return match ? match[1] : value;
}

/** Stop names come in mixed case ("Ann Street Stop 11 at King George Square"): kept. */
export function stopNameOf(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The terminus codes of the suburban train routes: a rail route_short_name
 * is two of them, from one end to the other ("BRSH" is Brisbane City to
 * Shorncliffe, "BNFG" Beenleigh to Ferny Grove, through the city). BR,
 * Brisbane City, is the centre: it makes no line.
 */
export const RAIL_TERMINI = [
  'BD',
  'BN',
  'BR',
  'CA',
  'CL',
  'DB',
  'FG',
  'GY',
  'IP',
  'NA',
  'RP',
  'RW',
  'SH',
  'SP',
  'VL',
];

/**
 * The rail routes of a line, from its terminus codes. Its own routes run from
 * the city to its ends, or between its two ends ("BRSH", "SHBR", "SHSH",
 * "IPRW"): an alert naming one is about the line. Its through routes run on
 * from the city to another line's end ("BNFG", Beenleigh to Ferny Grove):
 * the alerts of SEQ name every route whose trains use the section concerned,
 * so a closure on the Beenleigh line names BNFG, SHBN, VLBN… — at most a
 * notice for the other lines (src/api/lines.js, review r1 I1).
 * @param {string[]} codes
 */
function railRoutes(codes) {
  // The city routes first: `routeIds[0]` is the line's own route.
  const own = new Set(codes.flatMap((code) => [`BR${code}`, `${code}BR`]));
  for (const code of codes) for (const other of codes) own.add(`${code}${other}`);
  const through = new Set();
  for (const code of codes) {
    for (const other of RAIL_TERMINI) {
      for (const route of [`${code}${other}`, `${other}${code}`]) {
        if (!own.has(route)) through.add(route);
      }
    }
  }
  return { routeIds: [...own], throughRouteIds: [...through] };
}

/**
 * The lines of the device: id (forever), terminus codes, names, and the
 * places of the line an alert title names ("T6 Beenleigh", "Nambour to
 * Central train"): when the title names lines, only those are disrupted.
 */
const RAIL_LINES = [
  ['airport', ['BD'], 'Airport line', 'Ligne de l’aéroport', ['Airport']],
  ['beenleigh', ['BN'], 'Beenleigh line', 'Ligne de Beenleigh', ['Beenleigh']],
  ['caboolture', ['CA'], 'Caboolture line', 'Ligne de Caboolture', ['Caboolture']],
  ['cleveland', ['CL'], 'Cleveland line', 'Ligne de Cleveland', ['Cleveland']],
  ['doomben', ['DB'], 'Doomben line', 'Ligne de Doomben', ['Doomben']],
  ['ferny_grove', ['FG'], 'Ferny Grove line', 'Ligne de Ferny Grove', ['Ferny Grove']],
  [
    'gold_coast',
    ['VL'],
    'Gold Coast line',
    'Ligne de la Gold Coast',
    ['Gold Coast', 'Varsity Lakes'],
  ],
  [
    'ipswich',
    ['IP', 'RW'],
    'Ipswich/Rosewood line',
    'Ligne d’Ipswich/Rosewood',
    ['Ipswich', 'Rosewood'],
  ],
  [
    'redcliffe',
    ['RP'],
    'Redcliffe Peninsula line',
    'Ligne de Redcliffe Peninsula',
    ['Redcliffe', 'Kippa-Ring'],
  ],
  ['shorncliffe', ['SH'], 'Shorncliffe line', 'Ligne de Shorncliffe', ['Shorncliffe']],
  ['springfield', ['SP'], 'Springfield line', 'Ligne de Springfield', ['Springfield']],
  [
    'sunshine_coast',
    ['NA', 'GY'],
    'Sunshine Coast line',
    'Ligne de la Sunshine Coast',
    ['Sunshine Coast', 'Nambour', 'Gympie'],
  ],
];

export const NETWORK = {
  /**
   * The network, as the texts name it. Not the operator's brand: the terms
   * reserve its name and logo to a prior approval.
   */
  operator: 'Brisbane',
  /** The device names start with it: "Brisbane – Ann Street Stop 11 at King George Square". */
  stopPrefix: 'Brisbane – ',
  /** The language of the texts when the user did not choose one. */
  defaultLanguage: 'en',
  /**
   * Stop numbers have six digits on the signs and in the GTFS ("000010"):
   * a number typed without its leading zeros ("10") is padded.
   */
  stopCodeDigits: 6,
  /** The versioned route_id of the feeds, to the short name riders read. */
  routeKey: routeKeyOf,

  /**
   * The static GTFS the stop table (gtfs/stops.json, gtfs/routes.json) is
   * generated from, by `npm run update-stops`: the South East Queensland
   * archive of the Queensland Government open data, CC BY 4.0.
   */
  gtfs: {
    url: 'https://gtfsrt.api.translink.com.au/GTFS/SEQ_GTFS.zip',
    // The same network with its school buses: a stop only they serve is in this one alone.
    schoolUrl: 'https://gtfsrt.api.translink.com.au/GTFS/SEQ_SCH_GTFS.zip',
    // The terms the redistributed stop table stays under; written into gtfs/*.json.
    termsUrl: 'https://www.translink.com.au/about-translink/open-data/terms-and-conditions',
    stopName: (row) => stopNameOf(row.stop_name),
    // Every stop of the archive is a stop of the network. The 270 stations
    // (location_type 1, "place_…") have no stop_code: their platforms do.
    keepStop: () => true,
    // Every route is in the TripUpdates (2026-12-10: buses, trains, ferries
    // and the light rail): no stop_times.txt scan (306 MB) at generation.
    scheduleOnlyRoutes: null,
    // The short names are what riders read ("19", "M1", "F1", "BRSH").
    routeLabel: () => null,
  },

  /** Transitous ids are the GTFS ids behind this prefix: `au-qld-Translink-SEQ_10`. */
  transitousPrefix: 'au-qld-Translink-SEQ_',

  /**
   * The stop whose timetable tells that Transitous covers today, when a quieter one says
   * nothing (src/api/transitous.js): Twenty Seventh Avenue, never more than 30 minutes
   * without a departure in the whole GTFS (until 2027-03-02).
   */
  timetableLandmark: '300422',

  /**
   * The real time, open: "Authentication is not required to use the feed".
   * The GTFS-Realtime TripUpdates (2.2 MB, 0.6 MB gzipped, every mode) and the service
   * alerts carry the stop_ids and the versioned route_ids of the static
   * GTFS. The Queensland Government may change or remove the data without
   * notice: a feed gone (404, 410, empty) shows on the devices, never as
   * old values.
   */
  realtime: {
    keyless: true,
    keyLabel: null,
    portal: 'https://www.translink.com.au/about-translink/open-data',
    tripUpdatesUrl: `${FEEDS}/TripUpdates`,
    alertsUrl: `${FEEDS}/Alerts`,
    /**
     * An alert names either routes or stops, never both in one entity
     * (2026-12-10: 367 route entities, 90 stop entities): the sisters' rule
     * applies, a stop alert is about that stop, not about the line.
     */
    stopAlertsAsNotices: false,
    /**
     * Without the TripUpdates (down, frozen), the timetable alone gives the departures,
     * all "~", and says so (src/api/board.js).
     */
    timetableBackup: true,
    /**
     * A trip is listed with every stop it still serves: one planned between two of them and
     * not listed is not served (2026-12-31: 240 calls of 20,068, a train sent to another
     * platform as a rule, listed there by an update of the same trip).
     */
    holesNotServed: true,
    /**
     * The request of one feed: nothing to add.
     * @param {string} url
     */
    authorize: (url) => ({ url, headers: {} }),
  },

  /**
   * The suburban train lines and the Gold Coast light rail, whose alerts
   * make the "lines" device. `routeIds` (the line's own routes) and
   * `throughRouteIds` (routes running on to another line, a notice at most)
   * are route_short_name values (compared through `routeKey`); `places` are
   * the names an alert title gives the line. The `id` keys are forever: Gladys keys the
   * features, the history and the scenes on them.
   */
  lines: [
    ...RAIL_LINES.map(([id, codes, en, fr, places]) => ({
      id,
      ...railRoutes(codes),
      places,
      name: { en, fr },
    })),
    {
      id: 'light_rail',
      routeIds: ['L1'],
      name: { en: 'Gold Coast light rail', fr: 'Tramway de la Gold Coast' },
    },
  ],
  /** "Lines" in the device and widget names. */
  linesName: { en: 'Rail lines', fr: 'Lignes ferroviaires' },

  /**
   * The source of the data, said while it is shown (the status line of the
   * integration): CC BY 4.0 asks for the source and the licence, the terms
   * for a disclaimer of warranty.
   */
  attribution: {
    en: 'Data: State of Queensland open data, CC BY 4.0, without warranty: check before you travel.',
    fr: 'Données : données ouvertes de l’État du Queensland, CC BY 4.0, sans garantie : vérifiez avant de partir.',
  },

  /** No docked bike share in the network's open data. */
  bike: null,

  /** The search example of the "Find a stop" answers: a network landmark. */
  examples: { search: 'King George Square' },
};
