# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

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

[Unreleased]: https://github.com/LM1LC3N7/gladys-seq-transit/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/LM1LC3N7/gladys-seq-transit/releases/tag/v0.1.1
