import {z} from 'zod';

// The VPN module: AmneziaWG on the dashboard's server and the devices allowed into it
// (see libs/modules/vpn and deploy/vpn).

export const VPN_DEVICE_KINDS = ['phone', 'computer', 'other'] as const;
export type VpnDeviceKind = (typeof VPN_DEVICE_KINDS)[number];

export const vpnDeviceInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  kind: z.enum(VPN_DEVICE_KINDS),
});
export type VpnDeviceInput = z.infer<typeof vpnDeviceInputSchema>;

/** `GET /api/vpn/days?days=` — how many days back, today included. */
export const vpnDaysQuerySchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(366)
  .default(30);

/** A device changed: its name, or whether the internet goes off when the VPN fails. */
export const vpnDeviceUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    killSwitch: z.boolean(),
  })
  .partial()
  .refine(input => Object.keys(input).length > 0, 'Nothing to change');
export type VpnDeviceUpdate = z.infer<typeof vpnDeviceUpdateSchema>;

/** `POST /api/vpn/devices/:id/switch` — the VPN on or off on that device, from anywhere. */
export const vpnSwitchSchema = z.object({up: z.boolean()});
export type VpnSwitch = z.infer<typeof vpnSwitchSchema>;

/**
 * `POST /api/vpn/devices/check` — the phone's answer to the server's silent "is your VPN on?"
 * (with its device token): `up` — a VPN with the device's address in it runs there now.
 */
export const vpnPhoneCheckSchema = z.object({
  device: z.string().uuid(),
  up: z.boolean(),
});
export type VpnPhoneCheck = z.infer<typeof vpnPhoneCheckSchema>;

/** What a switch reached: the desktop apps get it live, the phones by a silent push. */
export interface VpnSwitchResult {
  device: string;
  up: boolean;
  /** Phones the silent push was sent to (0 — no phone with push, or not a phone). */
  phones: number;
}

/** A device and what it did last; never its keys (those are in VpnDeviceConfig). */
export interface VpnDevice {
  id: string;
  name: string;
  kind: VpnDeviceKind;
  /** Inside the tunnel, `10.77.0.N`. */
  address: string;
  /** The internet off when the VPN fails (see vpnDevices.killSwitch). */
  killSwitch: boolean;
  createdAt: string;
  /** `null` — it has never connected (or this is a copy that does not see the VPN). */
  firstConnectedAt: string | null;
  lastHandshakeAt: string | null;
  /** Connected now (a handshake within the last 3 minutes). */
  online: boolean;
  /** The address it came from last. */
  lastAddress: string | null;
  /** Bytes both ways today (in the user's time zone). */
  todayBytes: number;
  /** Networks it came from in the last 90 days, the latest first. */
  networks: VpnNetwork[];
}

export interface VpnNetwork {
  /** `93.84.0.0/16` or an IPv6 `/48`. */
  network: string;
  address: string;
  firstSeenAt: string;
  lastSeenAt: string;
}

/**
 * `off` — no VPN (the server without deploy/vpn); `remote` — the VPN runs on the server and this
 * is a copy of it (a computer that syncs): the devices are here, who is online is not;
 * `starting` — set up, but the container has not answered yet; `up` / `down` by its status file.
 */
export const VPN_STATES = ['off', 'remote', 'starting', 'up', 'down'] as const;
export type VpnState = (typeof VPN_STATES)[number];

/**
 * A site that leaves the VPN through Cloudflare WARP: a name like `preply.com` (every name under
 * it goes too). Pasted with `https://`, a path or `*.` in front, it is cut down to the name.
 */
export const vpnWarpDomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform(value =>
    value
      .replace(/^[a-z]+:\/\//, '')
      .replace(/[/?#:].*$/, '')
      .replace(/^\*\./, '')
      .replace(/\.$/, ''),
  )
  .pipe(
    z
      .string()
      .max(253)
      .regex(
        /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/,
      ),
  );

/** `PUT /api/vpn/warp/domains` — the whole list of the WARP sites. */
export const vpnWarpDomainsSchema = z.object({
  domains: z
    .array(vpnWarpDomainSchema)
    .max(100)
    .transform(domains => [...new Set(domains)]),
});
export type VpnWarpDomains = z.infer<typeof vpnWarpDomainsSchema>;

/**
 * Cloudflare WARP as the exit of the sites of a list (deploy/vpn, `DEPLOY_VPN_WARP`): `off` —
 * not deployed (or the VPN container is silent); `remote` — a copy that syncs, the state is on
 * the server; `starting` — set up, no answer from WARP yet; `up` / `down` by its handshakes.
 */
export const VPN_WARP_STATES = [
  'off',
  'remote',
  'starting',
  'up',
  'down',
] as const;
export type VpnWarpState = (typeof VPN_WARP_STATES)[number];

export interface VpnWarp {
  state: VpnWarpState;
  /** The address the WARP sites see. */
  exitIp: string | null;
  lastHandshakeAt: string | null;
  /** Why WARP could not be set up, as the container said it (English). */
  error: string | null;
  /** The sites that go through it (their subdomains too). */
  domains: string[];
}

export interface VpnStatus {
  state: VpnState;
  warp: VpnWarp;
  /** `vpn.example.com:37853`, `null` before the server made its keys. */
  endpoint: string | null;
  /** When the container last told about itself. */
  statusAt: string | null;
  devices: VpnDevice[];
  /** Bytes both ways today, all devices. */
  todayBytes: number;
  /** Today in the user's time zone (`YYYY-MM-DD`): the days of the chart count back from it. */
  today: string;
}

/** A day of all devices: bytes each way, minutes any device was connected. */
export interface VpnDay {
  day: string;
  rxBytes: number;
  txBytes: number;
  onlineMinutes: number;
}

/** The text of a device's config (a file for the AmneziaWG app, or a QR code of it). */
export interface VpnDeviceConfig {
  name: string;
  config: string;
}
