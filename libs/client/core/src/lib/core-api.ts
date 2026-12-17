import {
  AccessTokenCreated,
  AccessTokenInput,
  McpInfo,
  Achievement,
  QuestReroll,
  QuestSettings,
  QuestSettingsInput,
  QuestsOverview,
  AppInstallReport,
  AppsOverview,
  PushDeviceInput,
  PushKey,
  PushStatus,
  AuthClient as AuthClientKind,
  AuthConfig,
  CorrelationPairs,
  Experiment,
  ExperimentDayInput,
  ExperimentInput,
  ExperimentUpdate,
  FindingStatus,
  ForecastTargets,
  LinksInsights,
  LinksQuestion,
  LinksSeen,
  QuestionInput,
  AutomationRule,
  AutomationRuleInput,
  LifeStory,
  CurrentUser,
  LoginRequest,
  LoginResponse,
  LoginResult,
  InboxAnswerInput,
  InboxAnswerResult,
  InboxItem,
  InboxQuery,
  InboxSummary,
  NotificationSettings,
  PasswordChange,
  ProfileUpdate,
  Project,
  ProjectInput,
  RecoveryCodes,
  RegisterRequest,
  SessionInfo,
  SyncConflict,
  SyncParkedChange,
  SyncParkedKey,
  SyncStatus,
  SystemStatus,
  TelegramBotInput,
  TelegramLinkResponse,
  TrashItem,
  DataImportReport,
  SecuritySettings,
  SecurityStatus,
  TwoFactorDisable,
  TwoFactorLogin,
  TwoFactorSetup,
  TwoFactorStatus,
  SearchHit,
} from '@pd/contracts';
import {ApiClient, apiRequest} from './api-client';

/**
 * Paths of the core API, in one place for every client. A client that reads through its own
 * machinery (Angular's `httpResource`) still takes the path from here.
 */
export const API_PATHS = {
  authConfig: '/api/auth/config',
  demo: '/api/auth/demo',
  login: '/api/auth/login',
  loginWithCode: '/api/auth/login/2fa',
  refresh: '/api/auth/refresh',
  logout: '/api/auth/logout',
  sessions: '/api/auth/sessions',
  session: (id: string) => `/api/auth/sessions/${encodeURIComponent(id)}`,
  revokeOtherSessions: '/api/auth/sessions/revoke-others',
  twoFactor: '/api/auth/2fa',
  register: '/api/auth/register',
  me: '/api/auth/me',
  password: '/api/auth/password',
  events: '/api/events',
  projects: '/api/projects',
  project: (id: string) => `/api/projects/${encodeURIComponent(id)}`,
  achievements: '/api/achievements',
  quests: '/api/quests',
  level: '/api/level',
  notificationSettings: '/api/notifications/settings',
  telegram: '/api/notifications/telegram',
  telegramLink: '/api/notifications/telegram/link',
  telegramBot: '/api/notifications/telegram/bot',
  testNotification: '/api/notifications/test',
  notificationLog: '/api/notifications/log',
  inbox: '/api/notifications/inbox',
  accessTokens: '/api/access-tokens',
  accessToken: (id: string) => `/api/access-tokens/${encodeURIComponent(id)}`,
  syncStatus: '/api/sync/status',
  syncRun: '/api/sync/run',
  syncResync: '/api/sync/resync',
  syncBackupCopy: '/api/sync/backup/copy',
  syncConflicts: '/api/sync/conflicts',
  syncConflict: (id: string) => `/api/sync/conflicts/${encodeURIComponent(id)}`,
  syncParked: '/api/sync/parked',
  syncParkedDiscard: '/api/sync/parked/discard',
  search: '/api/search',
  systemStatus: '/api/system/status',
  systemLog: '/api/system/log',
  trash: '/api/trash',
  trashItem: (id: string) => `/api/trash/${encodeURIComponent(id)}`,
  security: '/api/security',
  dataExport: '/api/data/export',
  dataImport: '/api/data/import',
} as const;

/** Read requests of the core (see ApiRequest). */
export const CORE_READS = {
  security: () => apiRequest(API_PATHS.security),
  projects: () => apiRequest(API_PATHS.projects),
  /** A project across the sections: its hours, money, tasks, sites and latest changes. */
  projectOverview: (id: string, from: string, to: string) =>
    apiRequest(`${API_PATHS.project(id)}/overview`, {from, to}),
  /** Search across all modules (the command palette). */
  search: (q: string) => apiRequest(API_PATHS.search, {q}),
  achievements: () => apiRequest(API_PATHS.achievements),
  /** Today's and this week's quests, their XP and whether they wait (a gentle day). */
  quests: () => apiRequest(API_PATHS.quests),
  /** The player level from achievements and quests, its title (counted on the server). */
  level: () => apiRequest(API_PATHS.level),
  questSettings: () => apiRequest(`${API_PATHS.quests}/settings`),
  notificationSettings: () => apiRequest(API_PATHS.notificationSettings),
  /** What became of the latest notifications (sent, tried again, failed). */
  notificationLog: () => apiRequest(API_PATHS.notificationLog),
  /** The bell: the newest first; `questions` — only the ones waiting for an answer. */
  inbox: (query: InboxQuery = {}) => apiRequest(API_PATHS.inbox, {...query}),
  inboxSummary: () => apiRequest(`${API_PATHS.inbox}/summary`),
  inboxItem: (id: string) => apiRequest(`${API_PATHS.inbox}/${id}`),
  /** Where an MCP client connects, and the access tokens. */
  mcp: () => apiRequest(API_PATHS.accessTokens),
  syncStatus: () => apiRequest(API_PATHS.syncStatus),
  syncConflicts: () => apiRequest(API_PATHS.syncConflicts),
  syncParked: () => apiRequest(API_PATHS.syncParked),
  /** Background jobs and the log of errors; only the owner may read it. */
  systemStatus: () => apiRequest(API_PATHS.systemStatus),
  /** A day across every module (the life timeline). */
  lifeDay: (day: string) => apiRequest('/api/life/day', {day}),
  /** The numbers of every module for a period (a month, a year). */
  lifeSummary: (from: string, to: string) =>
    apiRequest('/api/life/summary', {from, to}),
  /** A project month by month: its hours and its money. */
  projectMonths: (id: string, months: number) =>
    apiRequest(`${API_PATHS.project(id)}/months`, {months}),
  /** What goes with the days of a good mood and of a bad one, across the sections. */
  moodInsights: (from: string, to: string) =>
    apiRequest('/api/life/mood-insights', {from, to}),
  /** Today's forecasts of the numbers (tomorrow's too in the evening) and the kept ones. */
  forecasts: () => apiRequest('/api/life/forecasts'),
  /** An hourly number by weekday and hour over the last `days` (the day's rhythm). */
  rhythm: (days: number, key?: string) =>
    apiRequest('/api/life/rhythm', {days, key}),
  /** Every event against every hourly number in the hour after it. */
  hourAfter: (days: number) => apiRequest('/api/life/hour-after', {days}),
  /** The productive window of every weekday, over the last 90 days. */
  productiveWindow: () => apiRequest('/api/life/window'),
  /** The question cards answered, and what a new one may be made of. */
  questions: () => apiRequest('/api/life/questions'),
  /** The latest week's findings, and which is today's. */
  insights: () => apiRequest('/api/life/insights'),
  /** The overload score of the last days, the user's own high and its history. */
  overload: () => apiRequest('/api/life/overload'),
  /** The personal lab: every experiment with its days and what came of it. */
  experiments: () => apiRequest('/api/life/experiments'),
  /** Tomorrow's chance each habit lapses. */
  lapses: () => apiRequest('/api/life/lapses'),
  /**
   * How the daily numbers go together (with the outcomes only, unless `pairs` is `all`); the
   * regression explains `target`; `extra` — the extra numbers switched on.
   */
  correlations: (
    from: string,
    to: string,
    target?: string,
    options: {pairs?: CorrelationPairs; extra?: string[]} = {},
  ) =>
    apiRequest('/api/life/correlations', {
      from,
      to,
      ...(target ? {target} : {}),
      ...(options.pairs ? {pairs: options.pairs} : {}),
      ...(options.extra?.length ? {extra: options.extra.join(',')} : {}),
    }),
  /** Every daily number before and after the start or the end of a period of Health. */
  beforeAfter: (weeks: number) => apiRequest('/api/life/before-after', {weeks}),
  /** Today's and yesterday's numbers far from their usual level. */
  unusual: () => apiRequest('/api/life/unusual'),
  /** The days the numbers' levels changed, over the whole history. */
  changePoints: () => apiRequest('/api/life/changes'),
  /** The AI's kept story of `YYYY-MM` or `YYYY`: `{ story: null }` — not written yet. */
  lifeStory: (period: string) => apiRequest('/api/life/story', {period}),
  /** Every connection to an outside service with its state. */
  integrations: () => apiRequest('/api/integrations'),
  /** Settings → Apps: what can be installed, and the devices that run it. */
  apps: () => apiRequest('/api/apps'),
  /** Push notifications on phones: the server's Firebase key and the user's phones. */
  push: () => apiRequest('/api/push'),
  automations: () => apiRequest('/api/automations'),
  /** The triggers and actions the modules registered. */
  automationsCatalog: () => apiRequest('/api/automations/catalog'),
};

/** Signing in and the profile. Signing in does not start the session — see `DashboardClient`. */
export function authApi(api: ApiClient) {
  return {
    /** Public server settings: whether sign-up is open. */
    config: () => api.get<AuthConfig>(API_PATHS.authConfig),
    login: (credentials: LoginRequest) =>
      api.post<LoginResult>(API_PATHS.login, credentials),
    loginWithCode: (input: TwoFactorLogin) =>
      api.post<LoginResponse>(API_PATHS.loginWithCode, input),
    register: (input: RegisterRequest) =>
      api.post<LoginResponse>(API_PATHS.register, input),
    /** A demo instance: a session of the shared demo user, without a password. */
    demo: (client: AuthClientKind) =>
      api.post<LoginResponse>(API_PATHS.demo, {client}),
    me: () => api.get<CurrentUser>(API_PATHS.me),
    updateProfile: (changes: ProfileUpdate) =>
      api.patch<CurrentUser>(API_PATHS.me, changes),
    /** Also signs every other device out. */
    changePassword: (input: PasswordChange) =>
      api.put<void>(API_PATHS.password, input),

    /** Devices and browsers signed in. */
    sessions: () => api.get<SessionInfo[]>(API_PATHS.sessions),
    revokeSession: (id: string) => api.delete(API_PATHS.session(id)),
    revokeOtherSessions: () =>
      api.post<void>(API_PATHS.revokeOtherSessions, {}),

    /** Two-factor sign-in: set up (a QR code), enable with the first code, disable. */
    twoFactorStatus: () => api.get<TwoFactorStatus>(API_PATHS.twoFactor),
    setupTwoFactor: () =>
      api.post<TwoFactorSetup>(`${API_PATHS.twoFactor}/setup`, {}),
    enableTwoFactor: (code: string) =>
      api.post<RecoveryCodes>(`${API_PATHS.twoFactor}/enable`, {code}),
    disableTwoFactor: (input: TwoFactorDisable) =>
      api.post<void>(`${API_PATHS.twoFactor}/disable`, input),
  };
}

/** Rules "if X, then Y" across the modules. */
export function automationsApi(api: ApiClient) {
  return {
    save: (input: AutomationRuleInput, id?: string) =>
      id
        ? api.put<AutomationRule>(`/api/automations/${id}`, input)
        : api.post<AutomationRule>('/api/automations', input),
    remove: (id: string) => api.delete(`/api/automations/${id}`),
    /** A sentence → a rule filled in by the AI, to check and save (not saved). */
    draft: (text: string) =>
      api.post<AutomationRuleInput>('/api/automations/draft', {text}),
  };
}

/** The Life section: the AI's stories, questions about one's own life. */
export function lifeApi(api: ApiClient) {
  return {
    /** Writes (or writes again) the AI's story of `YYYY-MM` or `YYYY`. */
    writeStory: (period: string) =>
      api.post<{story: LifeStory | null}>('/api/life/story', {period}),
    /** Something of Links opened: a change point or a pair's chart (for the achievements). */
    seen: (item: LinksSeen) => api.post<void>('/api/life/seen', item),
    /** The numbers forecast beyond the default ones. */
    setForecastTargets: (input: ForecastTargets) =>
      api.put<void>('/api/life/forecast-targets', input),
    addQuestion: (input: QuestionInput) =>
      api.post<LinksQuestion>('/api/life/questions', input),
    removeQuestion: (id: string) =>
      api.delete<void>(`/api/life/questions/${id}`),
    /** A question in the user's words turned by the AI into a card to confirm. */
    draftQuestion: (text: string) =>
      api.post<QuestionInput>('/api/life/questions/draft', {text}),
    /** Whether the overload warning is sent. */
    setOverloadEnabled: (enabled: boolean) =>
      api.put<void>('/api/life/overload-settings', {enabled}),
    /** Starts an experiment; its random days are made now, before the start. */
    startExperiment: (input: ExperimentInput) =>
      api.post<Experiment>('/api/life/experiments', input),
    /** Pause, go on, stop, or new words and hours (a new version of the rules). */
    updateExperiment: (id: string, input: ExperimentUpdate) =>
      api.put<void>(`/api/life/experiments/${id}`, input),
    removeExperiment: (id: string) =>
      api.delete<void>(`/api/life/experiments/${id}`),
    /** A day's rating, and whether its plan was kept. */
    markExperimentDay: (id: string, input: ExperimentDayInput) =>
      api.put<void>(`/api/life/experiments/${id}/day`, input),
    /** Looks for this week's findings now (at most once an hour). */
    refreshInsights: () =>
      api.post<LinksInsights>('/api/life/insights/refresh', {}),
  };
}

/** Search across the data of every module — what the command palette shows under "Found". */
export function searchApi(api: ApiClient) {
  return {
    search: (query: string) => api.read<SearchHit[]>(CORE_READS.search(query)),
  };
}

/** Projects: every module refers to them (finance wallets, monitored sites). */
export function projectsApi(api: ApiClient) {
  return {
    list: () => api.read<Project[]>(CORE_READS.projects()),
    create: (input: ProjectInput) =>
      api.post<Project>(API_PATHS.projects, input),
    update: (id: string, input: ProjectInput) =>
      api.put<Project>(API_PATHS.project(id), input),
    remove: (id: string) => api.delete(API_PATHS.project(id)),
  };
}

/** Achievements: computed by the core from the metrics every module registers. */
export function achievementsApi(api: ApiClient) {
  return {
    list: () => api.read<Achievement[]>(CORE_READS.achievements()),
    /** Counts all achievements now; it only adds, never takes one back. */
    recount: () => api.post<void>(`${API_PATHS.achievements}/recount`, {}),
  };
}

/** Quests: made and completed by the server; the owner may skip one or swap today's once. */
export function questsApi(api: ApiClient) {
  return {
    overview: () => api.read<QuestsOverview>(CORE_READS.quests()),
    settings: () => api.read<QuestSettings>(CORE_READS.questSettings()),
    saveSettings: (input: QuestSettingsInput) =>
      api.put<QuestSettings>(`${API_PATHS.quests}/settings`, input),
    skip: (id: string) =>
      api.post<void>(`${API_PATHS.quests}/${encodeURIComponent(id)}/skip`, {}),
    /** Swaps today's quests that are not done yet; once a day (not spent when nothing to swap to). */
    reroll: () => api.post<QuestReroll>(`${API_PATHS.quests}/reroll`, {}),
  };
}

/** Push notifications on the phones of the Android app (Firebase Cloud Messaging). */
export function pushApi(api: ApiClient) {
  return {
    status: () => api.read<PushStatus>(CORE_READS.push()),
    /** The app on this phone takes notifications with this token (its install id). */
    register: (id: string, input: PushDeviceInput) =>
      api.put<void>(`/api/push/devices/${id}`, input),
    remove: (id: string) => api.delete(`/api/push/devices/${id}`),
    /** To every phone now: whether the chain works. */
    test: () => api.post<{sent: number}>('/api/push/test'),
    /** The owner: the server's Firebase key (the service account's JSON). */
    setKey: (key: PushKey) => api.put<void>('/api/push/key', key),
    removeKey: () => api.delete('/api/push/key'),
  };
}

/** The apps (desktop, the browser extension): downloads, and the devices that run them. */
export function appsApi(api: ApiClient) {
  return {
    overview: () => api.read<AppsOverview>(CORE_READS.apps()),
    /** An app says it runs on this device, and which version. */
    report: (report: AppInstallReport) =>
      api.post<void>('/api/apps/installs', report),
    forget: (id: string) => api.delete(`/api/apps/installs/${id}`),
  };
}

/** How the instance is doing: background jobs and the log of errors (the owner only). */
export function systemApi(api: ApiClient) {
  return {
    status: () => api.read<SystemStatus>(CORE_READS.systemStatus()),
    clearLog: () => api.delete(API_PATHS.systemLog),
  };
}

/** Where notifications go: Telegram linking and a test message. */
export function notificationsApi(api: ApiClient) {
  return {
    settings: () =>
      api.read<NotificationSettings>(CORE_READS.notificationSettings()),
    /** A one-time `t.me/…?start=` link that links the chat to this account. */
    linkTelegram: () =>
      api.post<TelegramLinkResponse>(API_PATHS.telegramLink, {}),
    unlinkTelegram: () => api.delete(API_PATHS.telegram),
    /** The owner sets the server's bot (its token from @BotFather). */
    setBot: (input: TelegramBotInput) =>
      api.put<void>(API_PATHS.telegramBot, input),
    removeBot: () => api.delete(API_PATHS.telegramBot),
    sendTest: () => api.post<void>(API_PATHS.testNotification, {}),
    inbox: (query?: InboxQuery) =>
      api.read<InboxItem[]>(CORE_READS.inbox(query)),
    inboxSummary: () => api.read<InboxSummary>(CORE_READS.inboxSummary()),
    inboxItem: (id: string) => api.read<InboxItem>(CORE_READS.inboxItem(id)),
    markRead: (id: string) =>
      api.post<void>(`${API_PATHS.inbox}/${id}/read`, {}),
    markAllRead: () => api.post<void>(`${API_PATHS.inbox}/read`, {}),
    /** A button pressed, or the words it asked for. */
    answer: (id: string, input: InboxAnswerInput) =>
      api.post<InboxAnswerResult>(`${API_PATHS.inbox}/${id}/answer`, input),
  };
}

/** Access tokens of the outside AI clients (MCP: Claude Desktop, Claude Code, Cursor). */
export function accessTokensApi(api: ApiClient) {
  return {
    info: () => api.read<McpInfo>(CORE_READS.mcp()),
    /** The token is in the answer once. */
    create: (input: AccessTokenInput) =>
      api.post<AccessTokenCreated>(API_PATHS.accessTokens, input),
    revoke: (id: string) => api.delete(API_PATHS.accessToken(id)),
  };
}

/** Deleted data, kept for 30 days: bring it back or delete it for good. */
export function trashApi(api: ApiClient) {
  return {
    list: () => api.get<TrashItem[]>(API_PATHS.trash),
    restore: (id: string) =>
      api.post<void>(`${API_PATHS.trashItem(id)}/restore`, {}),
    remove: (id: string) => api.delete(API_PATHS.trashItem(id)),
  };
}

/** The security agent (the owner of the instance only): findings, checks, settings. */
export function securityApi(api: ApiClient) {
  return {
    status: () => api.read<SecurityStatus>(CORE_READS.security()),
    /** The rules look at everything again. */
    scan: () => api.post<SecurityStatus>(`${API_PATHS.security}/scan`, {}),
    /** The AI looks around and writes a report: a minute or two. */
    investigate: () =>
      api.post<SecurityStatus>(`${API_PATHS.security}/investigate`, {}),
    saveSettings: (settings: SecuritySettings) =>
      api.put<void>(`${API_PATHS.security}/settings`, settings),
    /** The AI writes a step-by-step guide for the finding: up to a minute. */
    writeGuide: (id: string) =>
      api.post<SecurityStatus>(
        `${API_PATHS.security}/findings/${id}/guide`,
        {},
      ),
    /** `ignored` — "I know, leave it"; `open` — report it again; `resolved` — "I fixed it". */
    setFindingStatus: (id: string, status: FindingStatus) =>
      api.put<void>(`${API_PATHS.security}/findings/${id}`, {status}),
  };
}

/** One's data as a file: everything exported as one ZIP, and an archive brought back. */
export function dataApi(api: ApiClient) {
  return {
    /** The archive of everything the user keeps here. */
    export: () => api.blob(API_PATHS.dataExport),
    /** Uploads an archive and tells what it would add; nothing is changed yet. */
    previewImport: (archive: Blob) => {
      const form = new FormData();
      form.append('file', archive);
      return api.post<DataImportReport>(API_PATHS.dataImport, form);
    },
    /** Adds what the uploaded archive has and the dashboard does not. */
    applyImport: (id: string) =>
      api.post<DataImportReport>(`${API_PATHS.dataImport}/${id}`, {}),
    discardImport: (id: string) => api.delete(`${API_PATHS.dataImport}/${id}`),
  };
}

/** Sync of a local instance with the server (see docs/sync.md). */
export function syncApi(api: ApiClient) {
  return {
    status: () => api.read<SyncStatus>(CORE_READS.syncStatus()),
    runNow: () => api.post<SyncStatus>(API_PATHS.syncRun, {}),
    /** Walks both change logs from the start: mends data that differs from the server's. */
    resyncEverything: () => api.post<SyncStatus>(API_PATHS.syncResync, {}),
    /** Copies the server's newest backup to this computer now. */
    copyBackup: () => api.post<SyncStatus>(API_PATHS.syncBackupCopy, {}),

    /** Versions of rows that lost a conflict, next to the current rows. */
    conflicts: () => api.read<SyncConflict[]>(CORE_READS.syncConflicts()),
    /** Keep the version that lost instead of the current row. */
    keepConflict: (id: string) =>
      api.post<void>(`${API_PATHS.syncConflict(id)}/keep`, {}),
    /** Keep the current row. */
    dismissConflict: (id: string) => api.delete(API_PATHS.syncConflict(id)),
    dismissAllConflicts: () => api.delete(API_PATHS.syncConflicts),

    /** Incoming changes that could not be applied yet. */
    parked: () => api.read<SyncParkedChange[]>(CORE_READS.syncParked()),
    discardParked: (key: SyncParkedKey) =>
      api.post<void>(API_PATHS.syncParkedDiscard, key),
  };
}

export type AuthClient = ReturnType<typeof authApi>;

/** The map's tiles, through the dashboard (`MapTilesService`): OpenStreetMap sees the server. */
export function mapApi(api: ApiClient) {
  return {
    /** A tile of OpenStreetMap; kept for offline like a photo — a tile hardly changes. */
    tile: (z: number, x: number, y: number) =>
      api.blob(`/api/map/tiles/${z}/${x}/${y}`, undefined, {immutable: true}),
  };
}
