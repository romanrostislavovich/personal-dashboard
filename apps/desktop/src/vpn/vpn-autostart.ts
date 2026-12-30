import {VpnControl} from './vpn-control';

/** The VPN not on this long after the sign-in: the user is told. */
const TELL_AFTER_MS = 60_000;
const RETRY_MS = 10_000;

export type VpnAutostartNotice = 'failed' | 'recovered';

/**
 * The second line of "on with Windows": Windows itself starts the tunnel (autostartLines in
 * vpn-tunnels.ts), and the app, started at the sign-in, makes sure that it did — tries again
 * until the VPN is on, and says so when it takes too long, as sites see the real address till
 * then.
 */
export class VpnAutostart {
  private canceled = false;

  constructor(
    private readonly vpn: VpnControl,
    private readonly tell: (notice: VpnAutostartNotice) => void,
  ) {}

  /** Once, at the sign-in to Windows. Does nothing when the user did not ask for it. */
  async ensure(): Promise<void> {
    if (!(await this.vpn.status()).autostart) {
      return;
    }
    let told = false;
    // A timer of its own: one try to start a service may itself take minutes.
    const timer = setTimeout(() => {
      if (!this.canceled) {
        told = true;
        this.tell('failed');
      }
    }, TELL_AFTER_MS);
    try {
      while (!this.canceled) {
        const {running, others} = await this.vpn.status();
        // A tunnel started in AmneziaWG's own window will do: two at once would fight.
        if (running || others.length > 0) {
          if (told) {
            this.tell('recovered');
          }
          return;
        }
        if (this.canceled) {
          return;
        }
        await this.vpn.start(true);
        if (!(await this.vpn.status()).running) {
          await new Promise(resolve => setTimeout(resolve, RETRY_MS));
        }
      }
    } finally {
      clearTimeout(timer);
    }
  }

  /** The user switched the VPN by hand: their choice holds until the next sign-in. */
  cancel(): void {
    this.canceled = true;
  }
}

export function vpnAutostartText(
  notice: VpnAutostartNotice,
  locale: string,
): {title: string; body: string} {
  const russian = locale.toLowerCase().startsWith('ru');
  if (notice === 'recovered') {
    return russian
      ? {title: 'VPN включён', body: 'Трафик снова идёт через VPN.'}
      : {title: 'The VPN is on', body: 'The traffic goes through it again.'};
  }
  return russian
    ? {
        title: 'VPN не включился',
        body: 'Пробую ещё. Пока его нет, сайты видят твой настоящий адрес.',
      }
    : {
        title: 'The VPN did not start',
        body: 'Trying again. Until it is on, sites see your real address.',
      };
}
