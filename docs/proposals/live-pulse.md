# Live pulse and the pulse alarm

The owner's request (2026-12-12): the pulse every couple of seconds, to warn at once when it goes
above 170 — "an alert I cannot miss, like the emergency alerts of air raids".

## Why not the current path

The band's pulse reaches Health Connect only when the band syncs with the Google Health app (every
few dozen minutes); the app reads Health Connect every 15 minutes (Android's least period for
background work). Polling faster gives nothing new. The Fitbit Air has **"Heart rate sharing"**:
it broadcasts the pulse over the standard Bluetooth LE Heart Rate Service (`0x180D`, measurement
`0x2A37`), about once a second, to any device that connects.

## Decisions (the owner's answers)

| Question                  | Answer                                                                         |
| ------------------------- | ------------------------------------------------------------------------------ |
| What for                  | a quick warning when the pulse is above 170                                    |
| Where                     | the phone and the desktop (the dashboard)                                      |
| Stored                    | nothing new: shown live; the minutes stay from Health Connect as they are      |
| Band setting              | the band has "Heart rate sharing"; no timer — kept on all the time             |
| During workouts           | always — the same threshold                                                    |
| How long above            | held 10–15 s (12 s): a single spike of the sensor is not an alarm              |
| Repeats                   | once an episode; again only after the pulse fell below threshold − 10          |
| Threshold                 | a setting of the profile: Health → Profile, 170 by default                     |
| The alarm on the phone    | full screen, alarm sound and vibration past Do Not Disturb, until "OK"         |
| The alarm on the computer | the desktop app: a notification that stays, the window brought up; no Telegram |
| Signal lost               | "no signal" shown, no warning                                                  |

## How

- **Phone** (`apps/mobile/.../pulse/`): `PulseService`, a foreground service (type
  `connectedDevice`), finds the band by the Heart Rate Service, keeps the connection (reconnects by
  itself) and reads every measurement. The alarm is decided **on the phone**, with no server and no
  network: above the threshold for 12 s → `PulseAlarmActivity` over the lock screen (a full-screen
  notification), the alarm sound on the alarm stream, vibration, until "OK" is pressed. Switched on
  in Settings → Devices → "Live pulse".
- **Server**: `POST /api/medical/band/live` (device token) takes the reading; nothing is written to
  the database — the last reading is kept in memory and sent to the open dashboards as a realtime
  event `pulse`. The answer tells the phone the threshold and whether a dashboard is open: while one
  is, the phone sends every 2 s, otherwise every 30 s (and at once on an alarm or a lost signal).
  `GET /api/medical/band/live` — the last reading, for a page just opened.
- **Dashboard**: a live card on Health → Band and a home widget: the pulse, its age, "no signal",
  red above the threshold. The desktop app shows the alarm as a notification that stays until
  clicked and brings its window up.

## Not verified live

The Fitbit Air's broadcast was built from the Bluetooth standard, not tried with the band yet; the
first run on the phone may need fixes (the `phone` skill).

## Left out

- Achievements: nothing new is stored, so there is nothing to count.
- Links / telemetry metrics: the pulse of the minutes is already there from Health Connect.
