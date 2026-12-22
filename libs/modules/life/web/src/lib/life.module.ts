import {WebDashboardModule} from '@pd/web-core';

/**
 * Web part of the Life section: a day across every module, the summaries of a month or a year
 * with the AI's story, the links between the daily numbers of every module and goals of a
 * year. The server side is the core (`/api/life`): each module tells it what it can.
 */
export const lifeModule: WebDashboardModule = {
  id: 'life',
  nav: {labelKey: 'life.title', icon: 'auto_stories'},
  loadRoutes: async () => [
    // ONE-OFF, deleted on 2027-01-05: year-2026/README.md.
    {
      path: 'year-2026',
      loadComponent: () =>
        import('./year-2026/year-2026.page').then(m => m.Year2026Page),
    },
    {
      path: '',
      loadComponent: () => import('./life.page').then(m => m.LifePage),
      children: [
        {path: '', pathMatch: 'full', redirectTo: 'day'},
        {
          path: 'day',
          loadComponent: () => import('./day.page').then(m => m.DayPage),
        },
        {
          path: 'chronicle',
          loadComponent: () =>
            import('./lifelog-narrative.component').then(
              m => m.LifelogNarrativeComponent,
            ),
        },
        {
          path: 'summary',
          loadComponent: () =>
            import('./summary.page').then(m => m.SummaryPage),
        },
        {
          path: 'links',
          loadComponent: () =>
            import('./links/links.page').then(m => m.LinksPage),
        },
        {
          path: 'lab',
          loadComponent: () => import('./lab/lab.page').then(m => m.LabPage),
        },
        // The goals of a year are gone: an old link opens the summary.
        {path: 'goals', redirectTo: 'summary'},
        // "Ask" was a question to the AI about one's own life: the assistant answers it now.
        {path: 'ask', redirectTo: '/ai'},
      ],
    },
  ],
  translations: {
    en: () => import('./i18n/en.json'),
    ru: () => import('./i18n/ru.json'),
  },
  widgets: [
    {
      id: 'life.unusual',
      size: 'small',
      loadComponent: () =>
        import('./links/unusual-widget.component').then(
          m => m.UnusualWidgetComponent,
        ),
    },
    {
      id: 'life.forecasts',
      size: 'small',
      loadComponent: () =>
        import('./links/forecasts-widget.component').then(
          m => m.ForecastsWidgetComponent,
        ),
    },
    {
      id: 'life.insight',
      size: 'small',
      loadComponent: () =>
        import('./links/insight-widget.component').then(
          m => m.InsightWidgetComponent,
        ),
    },
    {
      id: 'life.overload',
      size: 'small',
      loadComponent: () =>
        import('./links/overload-widget.component').then(
          m => m.OverloadWidgetComponent,
        ),
    },
    {
      id: 'life.window',
      size: 'small',
      loadComponent: () =>
        import('./links/window-widget.component').then(
          m => m.WindowWidgetComponent,
        ),
    },
  ],
  commands: [
    {
      id: 'life.year2026',
      labelKey: 'life.year2026.title',
      icon: 'celebration',
      url: '/life/year-2026',
    },
    {
      id: 'life.chronicle',
      labelKey: 'life.tabs.chronicle',
      icon: 'auto_stories',
      url: '/life/chronicle',
    },
    {
      id: 'life.summary',
      labelKey: 'life.tabs.summary',
      icon: 'redeem',
      url: '/life/summary',
    },
    {
      id: 'life.links',
      labelKey: 'life.tabs.links',
      icon: 'hub',
      url: '/life/links',
    },
    {
      id: 'life.lab',
      labelKey: 'life.tabs.lab',
      icon: 'science',
      url: '/life/lab',
    },
  ],
};
