import {httpResource} from '@angular/common/http';
import {inject, Injectable, Signal} from '@angular/core';
import {HEALTH_READS, healthApi} from '@pd/client-core';
import {
  BandDayDetail,
  BandDayQuery,
  HealthRecord,
  IcdDictionary,
  LivePulse,
  WearableDay,
  WearableDaysQuery,
  WearableStatus,
} from '@pd/contracts';
import {DASHBOARD_CLIENT, fromCore} from '@pd/web-core';

/** The Health requests of the client core (`@pd/client-core`) for Angular. */
@Injectable({providedIn: 'root'})
export class HealthApi {
  /** The writes, as promises: the dialogs await them and stay open on an error. */
  readonly client = healthApi(inject(DASHBOARD_CLIENT).api);

  record() {
    return httpResource<HealthRecord>(() => HEALTH_READS.record());
  }

  dictionaries() {
    return httpResource<IcdDictionary[]>(() => HEALTH_READS.dictionaries(), {
      defaultValue: [],
    });
  }

  /** The band through the Google Health API: connected or not, the last sync. */
  wearable() {
    return httpResource<WearableStatus>(() => HEALTH_READS.wearable());
  }

  wearableDays(period: Signal<WearableDaysQuery>) {
    return httpResource<WearableDay[]>(
      () => HEALTH_READS.wearableDays(period()),
      {
        defaultValue: [],
      },
    );
  }

  /** A day of the band by hours; `null` — no day picked. */
  bandDay(query: Signal<BandDayQuery | null>) {
    return httpResource<BandDayDetail>(() => {
      const day = query();
      return day ? HEALTH_READS.bandDay(day) : undefined;
    });
  }

  /** The latest live pulse; the next readings come as realtime events (LivePulseFeed). */
  livePulse() {
    return httpResource<LivePulse>(() => HEALTH_READS.livePulse());
  }

  searchIcd(q: string) {
    return fromCore(() => this.client.searchIcd(q, 15));
  }
}
