# Proposal: the owner's own VPN

Status: built (2026-11-03) — not yet run on the real server and devices.

## Why

In Belarus popular VPNs get blocked, and in some periods plain WireGuard and OpenVPN were cut by
DPI whatever the server. A VPN of one's own has an address no list knows; AmneziaWG makes its
packets unlike WireGuard's, so a DPI does not recognise the protocol either.

## The owner's decisions

- **Protocol:** AmneziaWG (WireGuard with junk packets, random prefixes and its own packet
  types), the parameters of version 1.0 — every client app knows them. VLESS + Reality stays an
  idea for a harder day.
- **Where:** the dashboard's server, a container of its own (`deploy/vpn`, `amneziawg-go` in
  userspace — no kernel module for the server's kernel), on its own Docker network: a device in
  the tunnel never reaches the database or the other containers.
- **Address:** devices connect to `vpn.<domain>`, not to the IP: moving to another IP or server
  changes one DNS record. A "home" (residential / ISP) exit IP is a task of its own, later.
- **Devices:** this computer and the phone first, the second laptop and the devices of close
  people later. All traffic goes through the tunnel (IPv6 too, so nothing leaks around it).
- **Kill switch:** on Windows the client blocks traffic outside the tunnel by itself (all of it
  is routed in); on Android it is the system's "Always-on VPN" + "Block connections without VPN",
  which the owner turns on (the setup guide on the page says where).
- **Keys:** kept in the database, encrypted, so the QR code can be shown again any time.
- **DNS inside:** Cloudflare 1.1.1.1.
- **In the dashboard:** a section of its own (VPN): the state, the devices with their QR codes
  and files, online now, the traffic of 30 days, the setup guides; a home widget.
- **Notifications:** the VPN down and back up; a device's first connection; a device from a
  network (IPv4 /16, IPv6 /48) it did not use in 90 days — also a security finding for a day; a
  phone off the VPN — not by its handshakes alone (a sleeping phone sends none: 23 false alarms
  in two days): the server asks the phone by a silent push (`kind: vpn-check`), and the app
  answers `POST /api/vpn/devices/check` whether a VPN with the device's address runs; only a "no"
  is told (2026-12-02). WARP tries its other addresses and ports when silent for 3 minutes, one
  a minute (2408 went silent for 10 hours on 2026-12-02 while 500, 1701 and 4500 answered);
  "WARP is down" is told only once all of them were tried and none answered (~10 minutes).
- **History of addresses:** 90 days of networks per device.
- **Around it:** Links (hours in the VPN, megabytes through it), achievements (devices, hours,
  gigabytes), the security agent (new networks, the container silent, devices idle for 60 days),
  AI read tools (`vpn_status`, `vpn_days`).

## How it works

- The server's job (every minute, only where `VPN_DIR` is set) makes the owner's keys once,
  writes the interface and its peers into `vpn-data/awg0.conf` when they change, and reads the
  container's `status.tsv` (public key, endpoint, last handshake, bytes) back.
- What the container tells each minute — who is online, the counters, the networks of 90 days,
  "up / down" — lives in the `vpn` schema, which is never synced (like `system` and `auth`): a
  synced row written every minute would keep the sync from ever being idle, and the comparison
  with the server runs only after an idle sync. The bytes and minutes go into the synced
  `vpn_days` every 15 minutes (and at midnight).
- Devices are added, renamed and deleted on the server only: the computer (a sync client) asks
  it through a server action. Two instances never hand out the same address, and a device
  deleted on the computer is not brought back by the server's newer version. On the computer
  the page shows the devices and their QR codes with the state "On the server"; who is online is
  seen on the server's page.
- The container applies a changed `awg0.conf` within 10 seconds (`awg syncconf`: connected
  devices stay connected) and writes its status every 10 seconds.
- The build of AmneziaWG is pinned by commit, not by tag alone.
- The tables are left out of the open export and the archive: the keys would lie in plain files.

## Switching it from the dashboard

The owner chose to keep AmneziaWG's apps and have the dashboard drive them:

- **Windows (built):** the desktop app sets up, once with the administrator's consent, two
  tunnels of its own and lets the user start and stop them: `dashboard` (everything through the
  VPN — AmneziaWG then blocks the rest, so no internet while the VPN is down) and
  `dashboard-open` (the same in two halves of the address space — nothing blocked). The toggle
  "No internet when the VPN fails" is a device's `killSwitch` and picks the tunnel.
  "Turn on with Windows" (2026-12-30) starts `dashboard` before the sign-in, whatever the kill
  switch and even after a switch-off by hand: after a restart Chrome was online two minutes
  before the VPN, and sites that saw Belarus banned the owner.
- **Android (built):** AmneziaWG takes `org.amnezia.awg.action.SET_TUNNEL_UP` / `SET_TUNNEL_DOWN`
  with the tunnel's name from an app holding `CONTROL_TUNNELS` (and "Allow remote control apps"
  on in it); the tunnel is called `dashboard`. The kill switch there is Android's own "Block
  connections without VPN": the app opens that screen, the dashboard remembers the choice and
  warns when the phone goes around the VPN.
- **Telegram / AI (built):** the assistant's `vpn_switch` ("turn the VPN on on the phone")
  runs on the server: the desktop app of that computer gets a live `vpn` event, a phone a silent
  push (`kind: vpn`) — each acts only when it names the device chosen on its own VPN page.

## Sites through Cloudflare WARP (2026-11-30)

Cloudflare takes the server's address (a Hetzner datacenter) for a likely robot: Preply showed
its "are you human" check, and after it the scripts of `static.preply.com` still got 403 (the
check is per host, a script cannot show it) — the site never loaded. The owner chose:

- **Which traffic:** a list of sites on the VPN page (`preply.com` at first; a name takes its
  subdomains too), kept in `vpn_servers.warp_domains` and changed on the server only (server
  action `vpn.set-warp-domains`). Everything else leaves through the server as before.
- **How it is recognised:** by name, through the VPN's own DNS — dnsmasq in the container
  (`10.77.0.1`, the devices' DNS now) puts the addresses of those names into the ipset `warp`;
  their packets get a mark and a routing table of their own whose way out is `warp0`. Plain DNS
  of older configs (1.1.1.1) is turned to it too; a browser's own encrypted DNS is not, so old
  devices scan their QR code again. Cloudflare's addresses are shared: another site on the same
  address goes through WARP too, which does no harm.
- **WARP down:** the sites are shut (a blackhole under `warp0` in that table), never sent from
  the server's address; the owner is told when it goes down and when it is back.
- **WARP itself:** `wgcf` (pinned by commit) registers a free WARP device once with
  `DEPLOY_VPN_WARP=yes`, accepting Cloudflare's WARP terms, and keeps it in `vpn-data/warp`; the
  container runs it as a second interface of `amneziawg-go` without obfuscation (plain
  WireGuard). Its status — handshake, exit address (`/cdn-cgi/trace` every 10 minutes), what
  failed — goes to `warp-status.tsv` and into the unsynced `vpn.server_state`.
- **In the dashboard:** a WARP card on the VPN page (state, exit address, the list) and `warp`
  in `vpn_status`.

## Not verified live

The real server (the build there, the firewall, the DNS record), the phone and the Windows client
— the container itself was tried locally: a handshake with the generated settings, traffic out
through it, the private networks closed, a deleted device cut off.
