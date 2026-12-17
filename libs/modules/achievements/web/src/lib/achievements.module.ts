import {WebDashboardModule} from '@pd/web-core';

/**
 * Web part of achievements. The backend is in the core (AchievementsService), and the achievements
 * themselves are described by each module in its `*.achievements.ts`.
 */
export const achievementsModule: WebDashboardModule = {
  id: 'achievements',
  nav: {labelKey: 'achievements.title', icon: 'emoji_events', group: 'bottom'},
  loadRoutes: async () => [
    {
      path: '',
      loadComponent: () =>
        import('./achievements.page').then(m => m.AchievementsPage),
    },
    {
      path: 'quests',
      loadComponent: () => import('./quests.page').then(m => m.QuestsPage),
    },
  ],
  translations: {
    en: () => import('./i18n/en.json'),
    ru: () => import('./i18n/ru.json'),
  },
  widgets: [
    {
      id: 'achievements.summary',
      size: 'small',
      loadComponent: () =>
        import('./achievements.widget').then(m => m.AchievementsWidget),
    },
  ],
};
