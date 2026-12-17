import {IntegrationStatus} from '@pd/contracts';
import {pickMessages} from './locale';

/** Core texts: bot replies, service notifications, AI. */
const messages = {
  en: {
    telegramLinked: '✅ Done! Dashboard notifications will now arrive here.',
    telegramLinkExpired:
      'The link has expired. Create a new one in the dashboard settings.',
    telegramNotLinked: 'Connect Telegram in the dashboard settings first.',
    testNotification: 'Test notification: everything works 🎉',
    quietTitle: (count: number) => `🌙 While it was quiet: ${count}`,
    heldYesterday: (date: string) => `Yesterday, ${date}`,
    heldEarlier: (date: string) => date,
    inboxAnsweredElsewhere: (answer: string) =>
      `✅ Answered in the app: ${answer}`,
    inboxAlreadyAnswered: (answer: string) => `Already answered: ${answer}`,
    inboxNoWordsAwaited:
      'Nothing waits for words here any more: press a button first.',
    achievementsTitle: '🏆 New achievements',
    levelTitles: {
      newcomer: 'Newcomer',
      explorer: 'Explorer of oneself',
      practitioner: 'Practitioner',
      'in-rhythm': 'In rhythm',
      keeper: 'Keeper of the rhythm',
      'own-day': "Master of one's day",
      'self-mentor': "One's own mentor",
      'self-knower': 'Knows oneself',
      architect: 'Architect of a life',
      legend: "Legend of one's own life",
    },
    rarity: {
      common: 'Common',
      rare: 'Rare',
      epic: 'Epic',
      legendary: 'Legendary',
    },
    hiddenAchievementHint: 'A secret. It opens by itself, along the way.',
    archivedAchievementTitle: 'An achievement from the past',
    archivedAchievementDescription:
      'It can no longer be earned, but it is yours.',
    morningDigestTitle: '☀️ Good morning',
    aiLanguage: 'English',
    askUsage:
      'Write a question after the command, e.g. /ask what birthdays are this week?',
    askNotConfigured:
      'AI is not configured: add a connection in the dashboard, Settings → Integrations.',
    askDescription:
      'Ask AI about your data: /ask how much did I spend in September?',
    newChatDescription: 'Start a new conversation with the assistant',
    newChatDone: '🧹 Started a new conversation.',
    confirmYes: '✅ Yes',
    confirmNo: '✖️ No',
    confirmYesWord: 'Yes',
    confirmNoWord: 'No',
    assistantFailed:
      'The AI request failed. Check the connection in Settings → Integrations or switch the model: /model',
    assistantLimit: (name: string) =>
      `The monthly limit of "${name}" is spent. Raise it in the AI settings or switch the model: /model`,
    modelDescription: 'Switch the AI model: /model 2',
    modelList: (lines: string[]) =>
      `🤖 AI connections:\n${lines.join('\n')}\n\nSwitch: /model <number>`,
    modelUsage: 'Send the number from the list: /model 2. The list: /model',
    modelSwitched: (name: string, model: string) =>
      `✅ Now answering: ${name} (${model})`,
    telegramFileTooLarge:
      'The file is larger than 20 MB — Telegram does not let bots download it.',
    telegramPhotoWhere: 'Where does this photo go?',
    lifeMonthTitle: (month: string) => `🎁 Your ${month}`,
    lifeMonthLink: 'Every number:',
    lifeYearTitle: (year: string) => `🎆 Your ${year}`,
    automationTitle: (rule: string) => `⚙️ ${rule || 'Automation'}`,
    integrationsTitle: '🔌 A connection needs attention',
    integrationTrouble: (status: IntegrationStatus) =>
      `${status.name}${status.detail ? ` (${status.detail})` : ''}: ${
        {
          ok: 'works',
          error: `the last refresh failed — ${status.error ?? 'unknown error'}`,
          stale: 'has not refreshed for too long',
          expiring: `its token expires on ${(status.expiresAt ?? '').slice(0, 10)}`,
          expired: 'its token has expired',
          off: 'not connected',
        }[status.state]
      }`,
    integrationsSee: 'Settings → Integrations shows them all.',
    telegramPhotoExpired: 'The photo is no longer waiting: send it again.',
    voiceNotConfigured:
      'To understand voice messages, add an OpenAI connection in the dashboard: Settings → Integrations ' +
      '(DeepSeek has no speech recognition).',
    voiceEmpty: '🎤 Could not hear any words — try again?',
    voiceFailed:
      '🎤 Speech recognition failed. Check the connection in Settings → Integrations.',
    attachmentUnsupported:
      'I can read PDF, Excel (.xlsx), CSV, text files and pictures sent as a file. Photos go to the diary.',
    attachmentEmpty:
      'There is no text in this file — probably a scan. Export the statement as PDF with text or CSV.',
    attachmentFailed:
      'Could not read the file. Is it damaged or password-protected?',
    attachmentNoVision:
      'None of the AI connections reads pictures: pick one in Settings → AI (OpenAI, or a vision model of Ollama).',
    systemErrorTitle: '⚠️ Dashboard error',
    systemErrorSeeSettings: 'Details: Settings → System.',
    backupTitle: '🗄️ Backups need attention',
    backupProblems: {
      missing: 'There is no database dump at all.',
      stale:
        'The newest database dump is too old — the backup job may have stopped.',
      unchecked: 'No test restore for more than a week.',
      'restore-failed':
        'The latest test restore of a dump failed or lost rows.',
    },
    backupCopyStale: (days: number) =>
      `The last copy of the server's backup on this computer is ${days} days old.`,
    backupSeeSettings: 'Details: Settings → Sync.',
    reconcileTitle: '⚠️ The computer and the server hold different data',
    reconcileBody: (tables: string) =>
      `Tables: ${tables}.
Settings → Sync on the computer: "Resync everything" usually fixes it.`,
  },
  ru: {
    telegramLinked:
      '✅ Готово! Теперь уведомления дашборда будут приходить сюда.',
    telegramLinkExpired: 'Ссылка устарела. Создай новую в настройках дашборда.',
    telegramNotLinked: 'Сначала подключи Telegram в настройках дашборда.',
    testNotification: 'Тестовое уведомление: всё работает 🎉',
    quietTitle: (count: number) => `🌙 Пока было тихо: ${count}`,
    heldYesterday: (date: string) => `Вчера, ${date}`,
    heldEarlier: (date: string) => date,
    inboxAnsweredElsewhere: (answer: string) =>
      `✅ Ответил в приложении: ${answer}`,
    inboxAlreadyAnswered: (answer: string) => `Уже отвечено: ${answer}`,
    inboxNoWordsAwaited: 'Здесь уже ничего не ждёт слов: сначала нажми кнопку.',
    achievementsTitle: '🏆 Новые ачивки',
    levelTitles: {
      newcomer: 'Новичок',
      explorer: 'Исследователь себя',
      practitioner: 'Практик',
      'in-rhythm': 'В ритме',
      keeper: 'Хранитель ритма',
      'own-day': 'Хозяин своего дня',
      'self-mentor': 'Сам себе наставник',
      'self-knower': 'Знающий себя',
      architect: 'Архитектор жизни',
      legend: 'Легенда своей жизни',
    },
    rarity: {
      common: 'Обычная',
      rare: 'Редкая',
      epic: 'Эпическая',
      legendary: 'Легендарная',
    },
    hiddenAchievementHint: 'Секрет. Откроется сам, по ходу жизни.',
    archivedAchievementTitle: 'Ачивка из прошлого',
    archivedAchievementDescription: 'Её больше нельзя получить, но она твоя.',
    morningDigestTitle: '☀️ Доброе утро',
    aiLanguage: 'Russian',
    askUsage:
      'Напиши вопрос после команды, например: /ask какие дни рождения на этой неделе?',
    askNotConfigured:
      'AI не настроен: добавь подключение в дашборде, Настройки → Интеграции.',
    askDescription:
      'Вопрос AI по твоим данным: /ask сколько я потратил в сентябре?',
    newChatDescription: 'Начать новый разговор с ассистентом',
    newChatDone: '🧹 Начали новый разговор.',
    confirmYes: '✅ Да',
    confirmNo: '✖️ Нет',
    confirmYesWord: 'Да',
    confirmNoWord: 'Нет',
    assistantFailed:
      'Запрос к AI не удался. Проверь подключение в Настройки → Интеграции или переключи модель: /model',
    assistantLimit: (name: string) =>
      `Месячный лимит «${name}» исчерпан. Подними его в настройках AI или переключи модель: /model`,
    modelDescription: 'Переключить модель AI: /model 2',
    modelList: (lines: string[]) =>
      `🤖 Подключения AI:\n${lines.join('\n')}\n\nПереключить: /model <номер>`,
    modelUsage: 'Отправь номер из списка: /model 2. Список: /model',
    modelSwitched: (name: string, model: string) =>
      `✅ Теперь отвечает: ${name} (${model})`,
    telegramFileTooLarge:
      'Файл больше 20 МБ — Telegram не даёт ботам скачивать такие.',
    telegramPhotoWhere: 'Куда отправить это фото?',
    lifeMonthTitle: (month: string) => `🎁 Итоги ${month}`,
    lifeMonthLink: 'Все цифры:',
    lifeYearTitle: (year: string) => `🎆 Ваш ${year} год`,
    automationTitle: (rule: string) => `⚙️ ${rule || 'Автоматизация'}`,
    integrationsTitle: '🔌 Подключение требует внимания',
    integrationTrouble: (status: IntegrationStatus) =>
      `${status.name}${status.detail ? ` (${status.detail})` : ''}: ${
        {
          ok: 'работает',
          error: `последнее обновление не удалось — ${status.error ?? 'неизвестная ошибка'}`,
          stale: 'слишком давно не обновлялось',
          expiring: `токен истекает ${(status.expiresAt ?? '').slice(0, 10)}`,
          expired: 'токен истёк',
          off: 'не подключено',
        }[status.state]
      }`,
    integrationsSee: 'Все подключения — в Настройки → Интеграции.',
    telegramPhotoExpired: 'Фото уже не ждёт: пришлите его ещё раз.',
    voiceNotConfigured:
      'Чтобы понимать голосовые, добавь подключение OpenAI в дашборде: Настройки → Интеграции ' +
      '(у DeepSeek нет распознавания речи).',
    voiceEmpty: '🎤 Не расслышал ни слова — попробуешь ещё раз?',
    voiceFailed:
      '🎤 Не получилось распознать речь. Проверь подключение в Настройки → Интеграции.',
    attachmentUnsupported:
      'Я читаю PDF, Excel (.xlsx), CSV, текстовые файлы и картинки, отправленные файлом. Фото уходят в дневник.',
    attachmentEmpty:
      'В файле нет текста — похоже, это скан. Выгрузи выписку в PDF с текстом или в CSV.',
    attachmentFailed:
      'Не получилось прочитать файл. Он не повреждён и не защищён паролем?',
    attachmentNoVision:
      'Ни одно ИИ-подключение не читает картинки: выбери его в Настройки → ИИ (OpenAI или vision-модель Ollama).',
    systemErrorTitle: '⚠️ Ошибка в дашборде',
    systemErrorSeeSettings: 'Подробности: Настройки → Система.',
    backupTitle: '🗄️ С бэкапами что-то не так',
    backupProblems: {
      missing: 'Нет ни одного дампа базы.',
      stale:
        'Последний дамп базы слишком старый — похоже, бэкап перестал делаться.',
      unchecked: 'Больше недели не было пробного восстановления.',
      'restore-failed':
        'Последнее пробное восстановление дампа не удалось или потеряло строки.',
    },
    backupCopyStale: (days: number) =>
      `Последней копии бэкапа сервера на этом компьютере уже ${days} дн.`,
    backupSeeSettings: 'Подробности: Настройки → Синхронизация.',
    reconcileTitle: '⚠️ На компьютере и на сервере разные данные',
    reconcileBody: (tables: string) =>
      `Таблицы: ${tables}.
Настройки → Синхронизация на компьютере: «Синхронизировать всё заново» обычно помогает.`,
  },
};

export function coreMessages(locale: string | null | undefined) {
  return pickMessages(messages, locale);
}
