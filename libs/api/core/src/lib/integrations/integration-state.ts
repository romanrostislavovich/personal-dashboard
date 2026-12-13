import {IntegrationState, IntegrationStatus} from '@pd/contracts';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** A token that expires within this long is told about: time enough to renew it. */
const EXPIRING_DAYS = 14;
/** Without a threshold of its own, a connection is stale after two days without a refresh. */
export const DEFAULT_STALE_HOURS = 48;
/**
 * A failed refresh is told about only when the last good one is older than this: a site that did
 * not answer once (a timeout) mends itself at the next hourly refresh.
 */
const ERROR_GRACE_HOURS = 12;

/** A connection as its section reports it (see IntegrationSource). */
export interface IntegrationReport {
  /** Under the source's id when it has several connections (`development.code.gitlab`). */
  key?: string;
  name: string;
  detail?: string | null;
  /** `undefined` — it does not refresh by itself, so it cannot be stale. */
  lastSyncedAt?: Date | null;
  error?: string | null;
  expiresAt?: Date | null;
}

/**
 * The state of a connection, the worst first: a token that has expired explains an error, an
 * error explains a refresh that is late.
 */
export function stateOf(
  report: IntegrationReport,
  staleHours: number,
  now: Date,
): IntegrationState {
  const expiresIn = report.expiresAt
    ? report.expiresAt.getTime() - now.getTime()
    : null;
  if (expiresIn !== null && expiresIn <= 0) {
    return 'expired';
  }
  if (report.error) {
    return 'error';
  }
  if (expiresIn !== null && expiresIn <= EXPIRING_DAYS * DAY_MS) {
    return 'expiring';
  }
  // Never refreshed yet is not stale: the first refresh is on its way.
  if (
    report.lastSyncedAt &&
    now.getTime() - report.lastSyncedAt.getTime() > staleHours * HOUR_MS
  ) {
    return 'stale';
  }
  return 'ok';
}

/** Not connected is no trouble: the user did not ask for it. */
export function isTrouble(state: IntegrationState): boolean {
  return state !== 'ok' && state !== 'off';
}

/** What to tell the user about: the connections whose trouble is new since the last time. */
export function newTroubles(
  statuses: Pick<IntegrationStatus, 'id' | 'state' | 'lastSyncedAt'>[],
  told: ReadonlyMap<string, IntegrationState>,
  now: Date,
): {tell: string[]; forget: string[]} {
  const tell = statuses
    .filter(
      status =>
        isTrouble(status.state) &&
        told.get(status.id) !== status.state &&
        !isBlip(status, now),
    )
    .map(status => status.id);
  // Back in order, or disconnected: the next trouble is told again.
  const troubled = new Set(
    statuses.filter(s => isTrouble(s.state)).map(s => s.id),
  );
  const forget = [...told.keys()].filter(id => !troubled.has(id));
  return {tell, forget};
}

/** An error right after a good refresh: likely a one-off, so it waits for the next check. */
function isBlip(
  status: Pick<IntegrationStatus, 'state' | 'lastSyncedAt'>,
  now: Date,
): boolean {
  return (
    status.state === 'error' &&
    status.lastSyncedAt !== null &&
    now.getTime() - new Date(status.lastSyncedAt).getTime() <
      ERROR_GRACE_HOURS * HOUR_MS
  );
}
