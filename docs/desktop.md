# Desktop app

Installers for Windows, macOS and Linux are attached to [GitHub Releases](https://github.com/romanrostislavovich/personal-dashboard/releases). On the
first start the app asks for the server URL — your server or a local Docker (`http://localhost:3300`).
The tray menu has “Start with the system” and “Change server”. The app starts with the system
(switch it off in the tray) and stays in the tray when its window is closed.

The macOS app is signed ad-hoc, not with an Apple Developer ID, so macOS refuses its first start
("Apple could not verify…"). Drag it to Applications, try to open it once, then System Settings →
Privacy & Security → "Open Anyway". Or, in the terminal:
`xattr -dr com.apple.quarantine "/Applications/Personal Dashboard.app"`. Installers of 0.3.0 and
earlier carry a broken signature and are "damaged" on Apple Silicon: the same command opens them.

On Windows it can also record the time at the computer for the Activity section: switch it on in
Settings → Devices. The tracker notes which program and window is in front, sends it to your server
every minute and keeps it on the computer while there is no connection; the tray menu pauses it.
The tray also runs focus sessions (Pomodoro: notifications wait until the work part ends, time in
games and messengers is noted), reminds to take a break after an hour at the computer and reports
the computer's disks and load; daily limits (games, the whole day, one program) are set in
Activity → Setup.

More from the tray app: Ctrl+Alt+C sends the copied text, and Ctrl+Alt+S a piece of the screen,
to a task, a reminder or the diary; a bank statement saved to Downloads is offered for import into
Finance through the AI; calls (Zoom, Teams, Google Meet) count as meetings and keep
notifications quiet; private browser windows and your private words are recorded without their
titles; a summary of the day comes at 21:00; internet outages and battery care show up too.

When a disk fills up, Activity → Computers analyzes it on request: the app scans the disk
(about a minute), the AI — or built-in rules without one — says what can go and why, with the
exact command for Docker, npm and the like, and what to move to another disk. Buttons move
items to the Recycle Bin (and empty it), run the app's own cleanup for npm, pip, NuGet and Docker,
or show a path in Explorer. The
AI sees paths and sizes only, with your profile folder written as `%USERPROFILE%`; the system,
programs and virtual disks are never deleted, whatever the advice.

The VPN of the dashboard (the VPN section) is switched on and off right here, through AmneziaWG
for Windows: once, Windows asks for the administrator, and the app sets up two tunnels of its own
(`dashboard` — no internet while the VPN is down; `dashboard-open` — the internet stays) and lets
the signed-in user start and stop them. From then on a toggle needs no administrator. The configs
lie in `%ProgramData%\PersonalDashboard\vpn`, readable by the system and administrators only;
a config with a command in it (PostUp and the like) is refused (`src/vpn/vpn-tunnels.ts`).

"Turn on with Windows" on the same card keeps sites from seeing the real address after a restart:
a browser that starts with Windows is quicker than any switch. Windows asks for the administrator
when it is changed. The strict tunnel (`dashboard`) then starts as a service while Windows boots,
and once more by a task of the system (`Personal Dashboard VPN`) at the sign-in — after a shutdown
with Fast Startup services are woken, not started. The app checks it at the sign-in, tries again
every 10 seconds and tells after a minute without the VPN (`src/vpn/vpn-autostart.ts`). A VPN
switched off by hand stays off until the next sign-in.

The app updates itself. Its own code is a few small files that every server hands out together
with the dashboard (`/desktop-updates`): the app compares them with what it runs, downloads a
newer version, checks it against the hashes of its manifest and restarts into it while its window
is in the tray. No installer is run, so nothing asks for administrator rights. A new installer is
needed only when the app moves to a newer Electron — the tray menu says so.

System notifications need Windows' own switch (Settings → System → Notifications): with it off
the card of the desktop notifications in Settings → Notifications says so and opens that page.
The check of writing in every program leaves terminals alone (Windows Terminal, the console and
the like): their text is commands and output, not prose.

One copy runs, never as administrator (`single-instance.ts`): Electron's lock does not see across
the administrator boundary on Windows, so a copy started elevated (the installer starts the app at
its end) starts itself again as the signed-in user and quits, and a copy that finds another live
one in `instance.pid` of its profile quits too. A copy that quits so does not count its downloaded version as broken; one
started by a restart into an update (`--update-restart=N`) tries again a few times a second apart,
as Windows frees the old copy's lock a moment after it quits.

The app also keeps the browser extension (the password vault in Chrome) up to date: it holds
the extension in its own folder (`%APPDATA%/Personal Dashboard/browser-extension`), brings it to
the server's version (`/extension-updates`) on the same checks, and the extension, loaded from
that folder, reloads itself with the new files. Settings → Apps inside the app shows the folder
and the steps ([apps/extension](../apps/extension/README.md)).

Settings → Apps lists the installers (Windows and Linux from your own server, macOS from GitHub
Releases) and every computer and browser that runs an app, with its version: an old one there
means the update has not come.

```bash
npm run dev:desktop           # Electron on top of the dev server
npm run desktop:package       # build an installer → dist/desktop-installers
```
