// -----------------------------------------------------------------------------
// The status of the rapid transit lines, from the operator's GTFS-Realtime
// service alerts (read with the user's key), or from its own alerts API
// translated to the same shape (`NETWORK.realtime.lineAlerts`).
//
// A service alerts feed lists what is wrong, not what is fine: a line no
// active alert names runs normally. An alert counts for a line when one of its
// informed entities names the line's route WITHOUT a stop — an alert naming a
// stop of the line is about that station (an elevator, an entrance, a bus
// bay), and a line running with one closed entrance is running. Accessibility
// alerts (elevators, escalators) are left out for the same reason. An
// operator naming a stop in every alert (LTC, a sister: `stopAlertsAsNotices`) has its
// stop alerts read as notices of the line, never as disruptions.
//
// The status is read from the alert's effect: no service, reduced service and
// significant delays are a disruption; a detour, a modified service or any
// other effect is a notice worth showing, not an alarm.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { readFeed, readJson, STALE_FEED_SECONDS } from './realtime.js';
import {
  ALERT_EFFECT,
  ALERT_SEVERITY,
  decodeAlerts,
  decodeAlertsJson,
  GtfsRealtimeDecodeError,
} from './gtfsRealtime.js';
import { NETWORK } from '../network.js';

// How far ahead of our clock a feed header may be before it is not believed.
const FUTURE_TOLERANCE_SECONDS = 5 * 60;

const logger = createLogger({ name: 'lines' });

/** The lines of the device, from src/network.js. Never rename an id. */
export const LINES = NETWORK.lines;

/** What a line can be doing, from the integration's point of view. */
export const LINE_STATUS = {
  NORMAL: 'normal',
  DISRUPTED: 'disrupted',
  NOTICE: 'notice',
  UNKNOWN: 'unknown',
};

const DISRUPTING_EFFECTS = new Set([
  ALERT_EFFECT.NO_SERVICE,
  ALERT_EFFECT.REDUCED_SERVICE,
  ALERT_EFFECT.SIGNIFICANT_DELAYS,
]);

/**
 * The text of a translated field, in the wanted language, else in English,
 * else in any language at all (a feed may leave the language unset).
 *
 * @param {{ language?: string, text?: string }[] | undefined} texts
 * @param {string} language
 * @returns {string}
 */
export function pickText(texts, language) {
  const list = Array.isArray(texts) ? texts : [];
  const byLanguage = (lang) =>
    list.find((entry) => entry?.language?.toLowerCase().startsWith(lang) && entry.text)?.text;
  return String(
    byLanguage(language) ?? byLanguage('en') ?? list.find((entry) => entry?.text)?.text ?? '',
  ).trim();
}

/**
 * Whether an alert applies now. A missing bound is open, and no period at all
 * means "until removed from the feed".
 * @param {{ activePeriods?: { start?: number, end?: number }[] }} alert
 * @param {number} nowSeconds
 */
export function isActive(alert, nowSeconds) {
  const periods = alert?.activePeriods ?? [];
  if (periods.length === 0) return true;
  return periods.some(
    (period) =>
      (!period.start || period.start <= nowSeconds) && (!period.end || period.end >= nowSeconds),
  );
}

/**
 * The status an alert describes.
 * @param {{ effect?: number, severity?: number }} alert
 * @returns {string} a LINE_STATUS value
 */
export function classifyAlert(alert) {
  if (DISRUPTING_EFFECTS.has(alert?.effect) || alert?.severity === ALERT_SEVERITY.SEVERE) {
    return LINE_STATUS.DISRUPTED;
  }
  return LINE_STATUS.NOTICE;
}

// The worst status wins when a line has several alerts.
const SEVERITY = {
  [LINE_STATUS.UNKNOWN]: 0,
  [LINE_STATUS.NORMAL]: 1,
  [LINE_STATUS.NOTICE]: 2,
  [LINE_STATUS.DISRUPTED]: 3,
};

/** The longest message published for a line. */
export const MAX_MESSAGE = 500;

/**
 * A message cut cleanly at a word within the limit, with an ellipsis.
 * @param {string} text
 */
export function boundMessage(text) {
  if (text.length <= MAX_MESSAGE) return text;
  const cut = text.slice(0, MAX_MESSAGE - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > MAX_MESSAGE / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/**
 * Whether a title names one of the places of a line, as a whole word.
 * @param {string} title
 * @param {string[] | undefined} places
 */
export function namesPlace(title, places) {
  if (!title || !Array.isArray(places)) return false;
  return places.some((place) =>
    new RegExp(
      `(^|[^A-Za-z])${place.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z])`,
      'i',
    ).test(title),
  );
}

/**
 * The status of every line out of a decoded alerts feed.
 *
 * @param {{ timestamp?: number, alerts: object[] }} feed
 * @param {{ language: string, now?: number }} options
 * @returns {{ timestamp: number | undefined,
 *   lines: { id: string, name: { en: string, fr: string }, status: string, message: string }[] }}
 */
export function parseAlerts(
  feed,
  {
    language,
    now = Date.now(),
    stopAlertsAsNotices = NETWORK.realtime?.stopAlertsAsNotices === true,
  },
) {
  const nowSeconds = Math.floor(now / 1000);
  const lines = new Map(
    LINES.map((line) => [line.id, { ...line, status: LINE_STATUS.NORMAL, messages: [] }]),
  );
  // A network versioning its route_ids ("BRSH-5") compares them by the
  // short name (`NETWORK.routeKey`). A line's own routes carry the alert's
  // status; a route running through to another line's end (Beenleigh to
  // Ferny Grove) makes a notice at most: the alerts of SEQ name every route
  // whose trains use the section concerned, a T6 Beenleigh closure names
  // BNFG, SHBN, VLBN… and would disrupt ten lines out of twelve.
  const routeKey = NETWORK.routeKey ?? ((id) => id);
  const linesOfRoute = new Map();
  const addRoute = (id, lineId, own) =>
    linesOfRoute.set(id, [...(linesOfRoute.get(id) ?? []), { lineId, own }]);
  for (const line of LINES) {
    for (const id of line.routeIds) addRoute(id, line.id, true);
    for (const id of line.throughRouteIds ?? []) addRoute(id, line.id, false);
  }

  for (const alert of feed?.alerts ?? []) {
    if (alert.effect === ALERT_EFFECT.ACCESSIBILITY_ISSUE) continue;
    if (alert.effect === ALERT_EFFECT.NO_EFFECT) continue;
    if (!isActive(alert, nowSeconds)) continue;
    const entities = alert.informedEntities ?? [];
    const linesOf = (list) =>
      list.flatMap((entity) => linesOfRoute.get(routeKey(entity.routeId)) ?? []);
    const named = linesOf(entities.filter((entity) => entity.routeId && !entity.stopId));
    const own = new Set(named.filter((entry) => entry.own).map((entry) => entry.lineId));
    // SEQ names even the city routes of other lines in a closure (BRSH in
    // "Weekday track closure – T5 Varsity Lakes and T6 Beenleigh"): when the
    // title names lines that have an own route in the alert, those alone
    // carry its status.
    const title = pickText(alert.headerText, 'en');
    const titled = new Set([...own].filter((id) => namesPlace(title, lines.get(id).places)));
    const affected = titled.size > 0 ? titled : own;
    const throughOnly = new Set(
      named.map((entry) => entry.lineId).filter((id) => !affected.has(id)),
    );
    // An operator that names a stop in every alert of a route (LTC: a detour
    // names the stop where it starts) has them read as notices of the route:
    // a closed stop is news, never a route out of service.
    const noticed = stopAlertsAsNotices
      ? new Set(
          linesOf(entities.filter((entity) => entity.routeId && entity.stopId)).map(
            (entry) => entry.lineId,
          ),
        )
      : new Set();
    for (const id of throughOnly) noticed.add(id);
    for (const id of affected) noticed.delete(id);
    if (affected.size === 0 && noticed.size === 0) continue;
    const routeStatus = classifyAlert(alert);
    const message =
      pickText(alert.headerText, language) || pickText(alert.descriptionText, language);
    const touched = [
      ...[...affected].map((id) => [id, routeStatus]),
      ...[...noticed].map((id) => [id, LINE_STATUS.NOTICE]),
    ];
    for (const [id, status] of touched) {
      const line = lines.get(id);
      if (SEVERITY[status] > SEVERITY[line.status]) line.status = status;
      if (message && !line.messages.some((entry) => entry.text === message)) {
        line.messages.push({ status, text: message });
      }
    }
  }

  const result = [...lines.values()].map(
    ({ messages, routeIds: _routeIds, throughRouteIds: _through, places: _places, ...line }) => ({
      ...line,
      // The message shown is the one of the status retained.
      message: boundMessage(
        messages
          .filter((entry) => entry.status === line.status)
          .map((entry) => entry.text)
          .join(' · '),
      ),
    }),
  );
  return { timestamp: feed?.timestamp, lines: result };
}

/** Every line unknown, without a message. */
export function unknownLines() {
  return LINES.map(
    ({ routeIds: _routeIds, throughRouteIds: _through, places: _places, ...line }) => ({
      ...line,
      status: LINE_STATUS.UNKNOWN,
      message: '',
    }),
  );
}

/**
 * Decode a GTFS-Realtime alerts feed, refusing one that cannot be told from
 * "no alert": an empty body, or no header timestamp (the real feed without
 * any alert still carries its header, 15 bytes). Publishing those as
 * "Normal" would fire a false "restored" scene event.
 * @param {Uint8Array} buffer
 */
export function readAlertsFeed(buffer) {
  if (!buffer || buffer.length === 0) throw new GtfsRealtimeDecodeError('empty alerts feed');
  // A sister (LTC) serves its fresh alerts as JSON: same checks after.
  const feed =
    NETWORK.realtime?.alertsFormat === 'json' ? decodeAlertsJson(buffer) : decodeAlerts(buffer);
  if (!Number.isInteger(feed.timestamp) || feed.timestamp <= 0) {
    throw new GtfsRealtimeDecodeError('alerts feed without a header timestamp');
  }
  return feed;
}

/**
 * Read the current status of the lines.
 *
 * @param {ReturnType<import('../config.js').normalizeConfig>} config
 * @param {{ now?: number }} [options]
 */
export async function fetchLineStatus(config, { now = Date.now() } = {}) {
  // An operator whose GTFS-Realtime alerts cannot tell the lines apart (the
  // TTC) has its own alerts read and translated by src/network.js.
  const { lineAlerts } = NETWORK.realtime;
  const feed = lineAlerts
    ? lineAlerts.parse(await readJson(config, lineAlerts.url, 'Alerts'))
    : readAlertsFeed(
        await readFeed(
          config,
          NETWORK.realtime.alertsUrl,
          'Alerts',
          NETWORK.realtime.alertsFormat === 'json' ? 'application/json, */*;q=0.8' : undefined,
        ),
      );
  // A feed whose header is old says nothing about now: an alert removed
  // since, or one added, would not show. Every line is unknown, never normal.
  const nowSeconds = Math.floor(now / 1000);
  // A header dated in the future (beyond the clock tolerance) is as untrustworthy.
  const age = nowSeconds - feed.timestamp;
  if (!lineAlerts && (age > STALE_FEED_SECONDS || age < -FUTURE_TOLERANCE_SECONDS)) {
    logger.warn(
      `The ${NETWORK.operator} alerts feed is dated ${Math.abs(Math.round(age / 60))} ` +
        `minutes ${age < 0 ? 'in the future' : 'ago'}: the line status is unknown.`,
    );
    return { timestamp: feed.timestamp, lines: unknownLines() };
  }
  // Calgary Transit writes the effect and the title of its alerts in HTML.
  const { tidyAlerts } = NETWORK.realtime;
  const status = parseAlerts(tidyAlerts ? tidyAlerts(feed) : feed, {
    language: config.language,
    now,
  });
  logger.debug(`Lines: ${status.lines.map((line) => `${line.id}=${line.status}`).join(', ')}`);
  return status;
}
