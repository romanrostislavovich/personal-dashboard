import {apiRequest} from '../api-client';

/** ONE-OFF, deleted on 2027-01-05 (see contracts/year-2026.ts): the music of the year. */
export const YEAR_2026_READS = {
  music: () => apiRequest('/api/music/year-2026'),
};
