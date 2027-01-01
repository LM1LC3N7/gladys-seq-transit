# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [0.1.5] - 2027-01-01

### Fixed

- A stop said "No upcoming departure" (999) when one was due that the real-time feed did not announce
  yet. The timetable (Transitous) now completes the board, marked "~" and grey, each vehicle shown
  once. 999 now means no departure, neither tracked nor scheduled. A stop asks Transitous once every half hour;
  it was once a day.
- When the timetable is missing and no vehicle is tracked, a stop says that the departures are unknown,
  no longer "No upcoming departure".
- After 5 minutes without the real-time feed, a stop shows its timetable, "(real time unavailable)", instead
  of 999. For shorter failures the last good read stays in use.
- A stop number the network does not have is no longer said to be a failure of Translink: the device
  reads "Unknown stop: check its number".
- When the feed lists a ferry a second time with wrong times (F1, 2027-01-01), its stops no longer say
  "0 min", nor does it start a scene.
- An event Gladys refuses is sent once more, at the next read, if it still holds. A vehicle that has
  already left starts no scene.

### Changed

- A vehicle that ends its trip at the stop is no longer shown and no longer starts a scene. A stop where every trip ends now says "No upcoming departure" (999).

### Added

- Scene trigger "Departure approaching (choice)": tracked live only, or also scheduled. Scenes made with
  "Departure approaching" need no change: they still start for the vehicles tracked live.
- Scene variables "Tracked live (yes/no)" and "Tracked or scheduled", for both triggers and for "Read the
  next departures", which also gets "Following one tracked live".

## [0.1.4] - 2026-12-31

### Fixed

- A stop Translink no longer serves said "No upcoming departure". The device, the dashboard card and the
  scene action now say "Stop no longer served" (« Arrêt plus desservi »), and the stop search and the
  nearby stops leave it out. Your device and its number stay, and it works again by itself if the stop is
  served again. The 12 stops concerned: 300200, 313468, 320315, 320317, 322307, 322316, 322317, 322340,
  322405, 322584, 322694 and 600464.
- A short failure of Translink no longer empties the devices nor loses events. They show 999 or "Unknown"
  after about 3 minutes, three failed reads in a row at least; it was after three failed reads, one minute
  when the refresh interval is 30 seconds. "Departure approaching" forgets the thresholds crossed
  meanwhile only after 5 minutes without a good read.
- "Line status changed" starts, once, for a line that went down or came back while Translink was not
  answering, or while its alerts were too old, at the first good read. Such an event was lost.
- Gladys refusing the values for a moment (a restart) is no longer said to be a failure of Translink.
- A vehicle that left while Translink was not answering is no longer announced when it answers again.

### Changed

- The stop list is up to date (timetable until 2027-03-02): 5 more stops. Every stop keeps its number:
  your devices stay as they are.

## [0.1.3] - 2026-12-31

### Fixed

- The lines and directions given with a stop, by the stop search and in the suggestions, could be missing
  or incomplete next to a busy stop, for instance at 600030 (Roma Street station, platform 6):
  Transitous also answered for the stops around it, whose departures filled the list. Only the stop
  itself is asked now. The departure times of your devices come from the real time and do not change;
  the number of requests does not either.

## [0.1.2] - 2026-12-31

### Fixed

- Requests that fail together count as one failure (configuration saves during an outage):
  each one doubled the pause of the source, up to 6 hours without data after a
  short outage. A good answer already on its way does not lift the pause any
  more; it puts the count of failures back to one.
- "Departure approaching" trigger: it fires once per departure and threshold. It could start a scene several
  times for one bus when the estimate went back and forth around the threshold (6, 5, 6, 5 minutes).
  An outage or a changed configuration does not announce the same bus again.
- The same trigger: a bus missing from one refresh, just when it crosses the threshold, now fires at
  the next one.

### Security

- `ws` 8.23.4 in the lock (GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr,
  GHSA-8862-65x6-997w, GHSA-25qv-j4h4-x525);
  the development tools updated there too (`npm audit`: 0).

## [0.1.1] - 2026-12-10

### Added

- First version, derived from gladys-london-transit and
  gladys-mississauga-transit (the code base shared with gladys-stm,
  gladys-ttc and the other networks).
- Next departures of every stop of South East Queensland (Brisbane, Gold
  Coast, Sunshine Coast, Ipswich…), buses, trains, ferries and light rail, in
  real time, without any key or account (GTFS-Realtime TripUpdates of the
  Queensland Government open data).
- Status of the 12 suburban train lines and of the Gold Coast light rail,
  from the service alerts; a through train counts for its two lines; the
  versioned route_ids ("BRSH-5") are compared by their short name.
- The closest stops suggested from the house location; stop search by name
  or number; 6-digit stop numbers may be typed without their leading zeros.
- A feed answering 404 or 410 is said to be withdrawn on the status line; the
  source of the data (CC BY 4.0, without warranty) is named on it once
  everything is added; a data disclaimer heads the documentation.
- No Translink name or logo in Gladys ("Brisbane – …" devices): the open data
  terms reserve them to a prior approval.

[Unreleased]: https://github.com/LM1LC3N7/gladys-seq-transit/compare/v0.1.5...HEAD
[0.1.5]: https://github.com/LM1LC3N7/gladys-seq-transit/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/LM1LC3N7/gladys-seq-transit/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/LM1LC3N7/gladys-seq-transit/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/LM1LC3N7/gladys-seq-transit/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/LM1LC3N7/gladys-seq-transit/releases/tag/v0.1.1
