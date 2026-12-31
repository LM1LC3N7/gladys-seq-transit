# Brisbane & SEQ Transit

The **next departures** of the buses, trains, ferries and light rail of South
East Queensland (Brisbane, the Gold Coast, the Sunshine Coast, Ipswich…) in
real time, and the **status of the train lines**, near your home, in Gladys.

Unofficial integration: it is not affiliated with, nor endorsed by, Translink
or the State of Queensland. It carries no Translink name or logo in Gladys:
the open data terms reserve them to a prior approval, which was not asked
for.

It was tested against the live feeds, never in a real home: tell us on the
Gladys forum how it behaves for you.

## Data disclaimer (please read)

The departures and the line status come from the open data of the State of
Queensland (Department of Transport and Main Roads), licensed under [CC BY
4.0](https://creativecommons.org/licenses/by/4.0/) and its [Open data terms
and
conditions](https://www.translink.com.au/about-translink/open-data/terms-and-conditions).
The State gives **no warranty** about this data: its accuracy, reliability,
completeness, currency, suitability or the continuity of the service. Neither
does this integration. **Check the times before you travel**, and do not rely
on them where a missed service would matter. By using this integration, you
accept that the State of Queensland and the authors of the integration are not
liable for any loss arising from its use, you release them from all claims,
and you indemnify the State of Queensland against claims relating to your use
of the data (the release and indemnity its terms ask every user to give). The
State may change or remove the data without notice: after about 3 minutes
without a read the devices then show it (see below) rather than keep old
values.

## Get started in 3 steps

No technical knowledge is needed, and no account: there is **nothing to
create, no key**.

1. **Check the address of your house in Gladys**: _Settings → Houses_. The
   house must have a position on the map. The integration uses it to find the
   stops near you. The position stays in your Gladys.
2. **Install the integration** from the integration catalog, and accept the
   access to the house location. Open its configuration page and press
   **Save**, without filling anything in.
3. Open the **Discover** tab of the integration. The 3 stops closest to your
   home are offered there, with their name and the direction of their routes,
   e.g. "Brisbane – UQ Lakes stop A (route → direction)", as well as the
   **Brisbane – Rail lines** device. Press **Add** on each one you want.

That's it. You now get the **next departures** at each stop and the status of
the train lines.

The message at the top of the configuration page tells you what to do next.
For example: "Ready: 3 stops and the lines to add. Open the Discover tab…".
Once everything is added, it also names the source of the data.

Device names start with **Brisbane –**, so they are easy to find in the
device list of Gladys, wherever your home is in South East Queensland. You
can rename them freely in Gladys.

### Showing the departures on the dashboard

1. Open the dashboard, then press **Edit**.
2. Add a widget and choose **Brisbane departures**.
3. Choose the stop, then save.

The **Rail line status** widget is added the same way.

Departures tracked in real time are green. Scheduled times carry a **~** and
are grey: "~12 min" means "scheduled in 12 minutes".

## Where the departures come from

- **Buses, trains, ferries, light rail**: the South East Queensland real-time
  predictions (GTFS-Realtime, open, "Authentication is not required"), in
  HTTPS, read once a minute for all your stops at once. They are rebuilt
  about every 10 seconds; the integration never reads them more often than
  every 30 seconds. The whole network comes in each read (about 2.2 MB,
  0.6 MB compressed, as of December 2026): about 0.8 GB a day at one read a
  minute. On a metered connection, raise the departures interval.
- **Directions and stop descriptions**: Transitous, a free community
  service, asked about once a day per stop (a restart of the integration
  asks again).
- **Train line status**: the service alerts, read every 2 minutes.

When a server answers with an error, is overloaded (HTTP 429, 5xx) or does not
answer, the integration leaves it alone for a minute, then 2, 4… up to 6
hours, or longer if the server asks for it (`Retry-After`, capped at 6 hours).
This pause survives a restart of the integration. One failed read changes
nothing on the devices; after about 3 minutes (3 failed reads in a row at
least), they show 999 and an empty route (stops), `Unknown` (lines) and “No
data right now” in the summary, and the status line of the integration says
when the next try is, until the next good read. A feed no longer published at
its address (HTTP 404 or 410) is said as such. The widgets and the scene
actions say it too. A line disrupted or restored meanwhile starts its scenes,
once, at the first good read. Beyond 5 minutes, "Departure approaching" does
not announce late the thresholds crossed meanwhile.

## Watching other stops (work, school…)

For a stop far from home:

1. At the bottom of the configuration page, press **Find a stop**. Type a
   street, a place or the stop number, e.g. "King George Square" or
   "Central station".
2. The answer lists the stops with their number and the direction of their
   routes, e.g. `000010 — Ann Street Stop 11 at King George Square (…)`.
3. Copy the number (`000010`) in **Stops**, save, then add the stop in the
   **Discover** tab.

The number is the 6-digit stop number written on the stop sign and in the
journey planner; the leading zeros may be left out (`10` is `000010`). Each
platform of a train station has its own number (Central station platform 3 is
`600016`): a station as a whole has none. A number typed short is padded
without question (`60010` becomes `060010`, which may be another stop):
check the stop name shown in the Discover tab.

### Going further

The **Stops** field accepts several numbers separated by commas, a route
filter after `@` and a name after `:`.

| Entry                | Meaning                                        |
| -------------------- | ---------------------------------------------- |
| `000010`             | every route calling at stop 000010             |
| `10@333`             | route 333 only                                 |
| `10@333\|330`        | routes 333 and 330                             |
| `10@333:Bus to work` | route 333, displayed as "Bus to work"          |
| `600016@BRSH`        | Central station platform 3, Shorncliffe trains |
| `11501`              | UQ Lakes stop A (University of Queensland)     |

Routes are named as in the timetables: `333`, `M1`, `F1` (ferries), `L1`
(light rail); a train route is its two termini (`BRSH`: Brisbane City –
Shorncliffe).

## What each device holds

**Stop:**

- **Next departure**, **Departure 2**…: the minutes to wait. 999 means no
  departure is coming, or no data right now.
- **Next departure route**…: the route ("333", "BRSH").
- **Next departures**: a summary, e.g. `333 3 min · 330 11 min`.

**Rail lines:** for each of the 12 suburban train lines (Airport, Beenleigh,
Caboolture, Cleveland, Doomben, Ferny Grove, Gold Coast, Ipswich/Rosewood,
Redcliffe Peninsula, Shorncliffe, Springfield, Sunshine Coast) and the Gold
Coast light rail, a **status** (`Normal`, `Disrupted`, `Notice` or `Unknown`)
and the **message** of the alert. An alert about a route of the line with no
service, reduced service (track closures included) or major delays is a
disruption; any other announcement (modified timetable…) is a notice. A train
running through the city (Beenleigh – Ferny Grove) belongs to its two lines.
SEQ alerts name every route whose trains use the section concerned: a line
is `Disrupted` only when one of its own routes (to the city, or between its
two ends) is named and, if the alert title names lines ("T5 Varsity Lakes
and T6 Beenleigh", "Nambour to Central train"), the title names it; a line
named only through a train running on to it (Beenleigh – Ferny Grove) gets
a `Notice`. An alert naming only stations leaves the line `Normal`: a lift,
a closed platform, but also a timetable change announced on a few stations
(it shows in the alert, not on the line). `Unknown`: the alerts feed is more than 10 minutes old, or has not
been read for a while.

## Scenes

**Triggers:**

- **Departure approaching**: a departure gets under 1, 2, 3, 5, 10 or 15
  minutes. Example: "when the 333 is 5 minutes away, turn the hall light on".
- **Line status changed**: a line is disrupted, gets back to normal, or
  receives a notice. Example: "if the Shorncliffe line is disrupted, send me
  a message".

**Actions:**

- **Read the next departures**: e.g. a message every morning "Your 333 comes
  in {{minutes}} minutes". When the stop is no longer served, the action still
  succeeds: the **Departure board** (`summary`) reads "Stop no longer served",
  and the numbers (`minutes`, `following_minutes`, `count`) are **empty**.
  `count` is 0 only when no departure is coming. When Brisbane does not
  answer, the action fails and gives no value. In both cases the condition
  "`count` = 0" is false.
- **Read a line status**: returns the status, the service alert and `normal`
  (true or false).

## Troubleshooting

| Message or symptom                                   | What to do                                                                                                                                               |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "set the address of your house"                      | _Settings → Houses_: place the house on the map, then save the configuration of the integration again.                                                   |
| "Gladys did not share the location of your house"    | Reinstall the integration and accept the location access, or type stop numbers.                                                                          |
| Nothing in the Discover tab                          | Read the message of the configuration page: it says what is missing.                                                                                     |
| "Stop … is not in the Brisbane stop list"            | Check the number on the sign. A brand new stop comes with the next version of the integration.                                                           |
| "Brisbane did not answer well lately: next try in …" | Nothing to do: the integration tries again by itself at that time; the devices show 999 / `Unknown`.                                                     |
| "… is no longer published at its address"            | The feed was moved or withdrawn: the devices stay unknown until it comes back or a new version.                                                          |
| A stop stays at 999                                  | No departure coming (at night), or a route filter matching no route of the stop.                                                                         |
| "Stop no longer served"                              | The operator removed, moved or suspended this stop. Choose another one with "Find a stop"; the device works again by itself if the stop is served again. |

## Privacy, data and licences

- The house location is only used to look the nearby stops up, in the stop
  list shipped with the integration: it is sent nowhere.
- Data: the South East Queensland static GTFS (the stop list, updated with
  every version), the real time and the service alerts, © State of
  Queensland (Department of Transport and Main Roads), published by
  Translink under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  and its
  [Open data terms and conditions](https://www.translink.com.au/about-translink/open-data/terms-and-conditions)
  ([Translink open data](https://www.translink.com.au/about-translink/open-data)).
  The stop list is derived from it (numbers, names and positions). Provided
  without warranty: see the disclaimer at the top of this page.
- The Translink name, network, logo and images are the State of
  Queensland’s, used in public material only with its prior approval (not
  asked for: none is displayed); this integration is unofficial, not affiliated with nor endorsed by Translink or
  the State of Queensland.
- Directions and stop descriptions: [Transitous](https://transitous.org/sources/),
  a free community service, from the same data.
- Integration code: Apache 2.0 licence.
