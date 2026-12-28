import crypto from 'node:crypto';
import {dbAll, dbGet, dbRun, updateEnvVariables} from './db.ts';
import {sendWebPushToUser} from './webPush.ts';

export type MessengerProvider = 'telegram' | 'max' | 'vk';

export interface MessengerProviderConfigStatus {
  provider: MessengerProvider;
  configured: boolean;
  publicHandle: string | null;
}

export interface UserMessengerLinkRow {
  id: number;
  user_id: number;
  provider: MessengerProvider;
  external_chat_id: string;
  external_username: string | null;
  enabled: number;
  created_at: string;
  updated_at: string;
}

function cleanHandle(raw: string | undefined): string | null {
  const v = (raw || '').trim().replace(/^@/, '');
  if (!v) return null;
  return /^[a-zA-Z0-9_.-]{2,80}$/.test(v) ? v : null;
}

const DEFAULT_TELEGRAM_API_BASE_URL = 'https://api.telegram.org';

function isLoopbackHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1';
}

export function normalizeTelegramHttpsUrl(raw: string | undefined): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (trimmed.length > 512 || /[\r\n\0\s]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) return null;
    if (parsed.search || parsed.hash) return null;
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLoopbackHost(parsed.hostname))) {
      return null;
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function getTelegramApiBaseUrl(): string {
  const raw = (process.env.TELEGRAM_API_BASE_URL || '').trim();
  if (!raw) return DEFAULT_TELEGRAM_API_BASE_URL;
  return normalizeTelegramHttpsUrl(raw) || DEFAULT_TELEGRAM_API_BASE_URL;
}

function telegramApiUrl(botToken: string, method: string): string {
  return `${getTelegramApiBaseUrl()}/bot${botToken}/${method}`;
}

function getTelegramRequestHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {...(extra || {})};
  const relaySecret = (process.env.TELEGRAM_RELAY_SECRET || '').trim();
  if (relaySecret) {
    try {
      const baseHost = new URL(getTelegramApiBaseUrl()).hostname.toLowerCase();
      if (baseHost !== 'api.telegram.org') {
        headers['X-Relay-Secret'] = relaySecret;
      }
    } catch {
      // Do not send relay secret if URL cannot be parsed
    }
  }
  return headers;
}

let cachedTelegramMe: {
  token: string;
  baseUrl: string;
  username: string | null;
  checkedAt: number;
} | null = null;

export async function ensureTelegramBotHandle(): Promise<string | null> {
  const fromEnv = cleanHandle(process.env.TELEGRAM_BOT_USERNAME);
  if (fromEnv) return fromEnv;
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken) return null;
  const baseUrl = getTelegramApiBaseUrl();

  if (
    cachedTelegramMe &&
    cachedTelegramMe.token === botToken &&
    cachedTelegramMe.baseUrl === baseUrl &&
    Date.now() - cachedTelegramMe.checkedAt < 10 * 60_000
  ) {
    return cachedTelegramMe.username;
  }

  try {
    const res = await fetch(telegramApiUrl(botToken, 'getMe'), {
      headers: getTelegramRequestHeaders(),
      signal: AbortSignal.timeout(4_000),
    });
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      result?: {username?: string};
    } | null;
    const uname = json?.ok ? cleanHandle(json.result?.username) : null;
    cachedTelegramMe = {token: botToken, baseUrl, username: uname, checkedAt: Date.now()};
    if (uname && !process.env.TELEGRAM_BOT_USERNAME) {
      process.env.TELEGRAM_BOT_USERNAME = uname;
    }
    return uname;
  } catch {
    return cachedTelegramMe?.token === botToken && cachedTelegramMe.baseUrl === baseUrl
      ? cachedTelegramMe.username
      : null;
  }
}

export function getMessengerConfigStatus(): Record<
  MessengerProvider,
  MessengerProviderConfigStatus
> {
  const tgCachedHandle =
    cachedTelegramMe && cachedTelegramMe.token === (process.env.TELEGRAM_BOT_TOKEN || '').trim()
      ? cachedTelegramMe.username
      : null;
  return {
    telegram: {
      provider: 'telegram',
      configured: Boolean((process.env.TELEGRAM_BOT_TOKEN || '').trim()),
      publicHandle: cleanHandle(process.env.TELEGRAM_BOT_USERNAME) || tgCachedHandle,
    },
    max: {
      provider: 'max',
      configured: Boolean((process.env.MAX_BOT_TOKEN || '').trim()),
      publicHandle: cleanHandle(process.env.MAX_BOT_USERNAME),
    },
    vk: {
      provider: 'vk',
      configured: Boolean((process.env.VK_BOT_TOKEN || '').trim()),
      publicHandle: cleanHandle(process.env.VK_GROUP_SCREEN_NAME),
    },
  };
}

export function buildMessengerDeepLink(
  provider: MessengerProvider,
  token: string,
): string | null {
  const status = getMessengerConfigStatus()[provider];
  if (!status.publicHandle) return null;
  const safeToken = encodeURIComponent(token);
  switch (provider) {
    case 'telegram':
      return `https://t.me/${status.publicHandle}?start=${safeToken}`;
    case 'max':
      return `https://max.ru/${status.publicHandle}?start=${safeToken}`;
    case 'vk':
      return `https://vk.me/${status.publicHandle}?ref=${safeToken}`;
  }
}

export function safeTimingEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function createMessengerLinkToken(
  userId: number,
  provider: MessengerProvider,
): Promise<{token: string; expiresAt: string; deepLinkUrl: string | null; command: string}> {
  if (provider === 'telegram') {
    await ensureTelegramBotHandle();
  }
  const token = `PF-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();

  await dbRun(
    `DELETE FROM messenger_link_tokens WHERE user_id = ? AND provider = ? AND (used_at IS NOT NULL OR expires_at < ?)`,
    userId,
    provider,
    nowIso,
  );
  await dbRun(
    `INSERT INTO messenger_link_tokens (token, user_id, provider, expires_at)
     VALUES (?, ?, ?, ?)`,
    token,
    userId,
    provider,
    expiresAt,
  );

  if (provider === 'telegram') {
    startTelegramBotPolling();
  }

  return {
    token,
    expiresAt,
    deepLinkUrl: buildMessengerDeepLink(provider, token),
    command: provider === 'vk' ? token : `/start ${token}`,
  };
}

export async function consumeMessengerLinkToken(params: {
  provider: MessengerProvider;
  token: string;
  externalChatId: string;
  externalUsername?: string | null;
}): Promise<
  | {ok: true; userId: number; fullName: string}
  | {ok: false; reason: 'invalid_or_expired'}
> {
  const cleanToken = params.token.trim().toUpperCase();
  if (!/^PF-[A-F0-9]{10}$/.test(cleanToken)) {
    return {ok: false, reason: 'invalid_or_expired'};
  }

  const row = await dbGet<{
    token: string;
    user_id: number;
    provider: string;
    expires_at: string;
    used_at: string | null;
  }>(
    `SELECT token, user_id, provider, expires_at, used_at
     FROM messenger_link_tokens
     WHERE token = ? AND provider = ?`,
    cleanToken,
    params.provider,
  );

  if (!row || row.used_at || row.expires_at < new Date().toISOString()) {
    return {ok: false, reason: 'invalid_or_expired'};
  }

  await dbRun(
    `UPDATE messenger_link_tokens SET used_at = datetime('now') WHERE token = ?`,
    cleanToken,
  );

  await dbRun(
    `DELETE FROM user_messenger_links
     WHERE (user_id = ? AND provider = ?) OR (provider = ? AND external_chat_id = ?)`,
    row.user_id,
    params.provider,
    params.provider,
    params.externalChatId,
  );

  await dbRun(
    `INSERT INTO user_messenger_links (user_id, provider, external_chat_id, external_username, enabled, updated_at)
     VALUES (?, ?, ?, ?, 1, datetime('now'))`,
    row.user_id,
    params.provider,
    params.externalChatId,
    params.externalUsername ? params.externalUsername.slice(0, 100) : null,
  );

  const user = await dbGet<{full_name: string}>(
    `SELECT full_name FROM users WHERE id = ?`,
    row.user_id,
  );

  return {
    ok: true,
    userId: row.user_id,
    fullName: user?.full_name || 'Участник',
  };
}

export async function sendMessengerMessage(
  provider: MessengerProvider,
  externalChatId: string,
  text: string,
): Promise<{sent: boolean; error?: string}> {
  try {
    if (provider === 'telegram') {
      const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
      if (!botToken) return {sent: false, error: 'TELEGRAM_BOT_TOKEN не задан'};
      const res = await fetch(telegramApiUrl(botToken, 'sendMessage'), {
        method: 'POST',
        headers: getTelegramRequestHeaders({'Content-Type': 'application/json'}),
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          chat_id: externalChatId,
          text: text.slice(0, 4000),
          disable_web_page_preview: true,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        return {sent: false, error: `Telegram ${res.status}: ${body.slice(0, 180)}`};
      }
      return {sent: true};
    }

    if (provider === 'max') {
      const botToken = (process.env.MAX_BOT_TOKEN || '').trim();
      if (!botToken) return {sent: false, error: 'MAX_BOT_TOKEN не задан'};
      const isNumericId = /^\d+$/.test(externalChatId);
      const queryKey = isNumericId ? 'chat_id' : 'chat_id';
      const res = await fetch(
        `https://platform-api.max.ru/messages?${queryKey}=${encodeURIComponent(externalChatId)}`,
        {
          method: 'POST',
          headers: {
            Authorization: botToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: text.slice(0, 3900),
          }),
        },
      );
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        return {sent: false, error: `MAX ${res.status}: ${body.slice(0, 180)}`};
      }
      return {sent: true};
    }

    if (provider === 'vk') {
      const botToken = (process.env.VK_BOT_TOKEN || '').trim();
      if (!botToken) return {sent: false, error: 'VK_BOT_TOKEN не задан'};
      const randomId = crypto.randomInt(1, 2_000_000_000);
      const bodyParams = new URLSearchParams({
        peer_id: externalChatId,
        random_id: String(randomId),
        message: text.slice(0, 4000),
        access_token: botToken,
        v: '5.199',
      });
      const res = await fetch('https://api.vk.com/method/messages.send', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: bodyParams.toString(),
      });
      const json = (await res.json().catch(() => null)) as
        | {response?: unknown; error?: {error_msg?: string; error_code?: number}}
        | null;
      if (!res.ok || json?.error) {
        return {
          sent: false,
          error: json?.error?.error_msg || `VK HTTP ${res.status}`,
        };
      }
      return {sent: true};
    }

    return {sent: false, error: 'Unsupported provider'};
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function dispatchEventPushToUser(params: {
  userId: number;
  recipientEmail: string;
  eventId: number | null;
  type: string;
  subject: string;
  body: string;
}): Promise<void> {
  if (!params.userId || !params.eventId) return;

  const links = await dbAll<UserMessengerLinkRow>(
    `SELECT * FROM user_messenger_links WHERE user_id = ? AND enabled = 1`,
    params.userId,
  );

  const messageText = `${params.subject}\n\n${params.body}`;

  await Promise.all([
    ...links.map(async (link) => {
      const result = await sendMessengerMessage(
        link.provider,
        link.external_chat_id,
        messageText,
      );
      if (result.sent) {
        await dbRun(
          `INSERT INTO notifications (user_id, recipient_email, type, channel, subject, body, event_id, delivery_status, delivery_provider)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'sent', ?)`,
          params.userId,
          params.recipientEmail,
          params.type,
          link.provider,
          params.subject,
          params.body,
          params.eventId,
          link.provider,
        ).catch(() => {});
      }
    }),
    (async () => {
      try {
        const pushRes = await sendWebPushToUser(params.userId, {
          title: params.subject,
          body: params.body,
          url: params.eventId ? `/?event=${params.eventId}` : '/',
          tag: `event-${params.eventId}-${params.type}`,
        });
        if (pushRes.total > 0) {
          await dbRun(
            `INSERT INTO notifications (user_id, recipient_email, type, channel, subject, body, event_id, delivery_status, delivery_provider, delivery_error)
             VALUES (?, ?, ?, 'web_push', ?, ?, ?, ?, 'web_push', ?)`,
            params.userId,
            params.recipientEmail,
            params.type,
            params.subject,
            params.body,
            params.eventId,
            pushRes.sent > 0 ? 'sent' : 'failed',
            pushRes.errors.length > 0 ? pushRes.errors.join('; ').slice(0, 300) : null,
          ).catch(() => {});
        }
      } catch (err) {
        console.error('Web push dispatch error:', err instanceof Error ? err.message : String(err));
      }
    })(),
  ]);
}

export async function formatUserAppliedEventsSummary(
  provider: MessengerProvider,
  externalChatId: string,
): Promise<string> {
  const link = await dbGet<{user_id: number; full_name: string}>(
    `SELECT l.user_id, u.full_name
     FROM user_messenger_links l
     JOIN users u ON u.id = l.user_id
     WHERE l.provider = ? AND l.external_chat_id = ?`,
    provider,
    externalChatId,
  );
  if (!link) {
    return 'Ваш аккаунт ещё не привязан. Откройте личный кабинет на портале PlaceFest и сгенерируйте код привязки.';
  }

  const apps = await dbAll<{
    event_title: string;
    start_date: string;
    status: string;
    stage_title: string | null;
  }>(
    `SELECT e.title AS event_title, e.start_date, a.status, s.title AS stage_title
     FROM applications a
     JOIN events e ON e.id = a.event_id
     LEFT JOIN stages s ON s.id = a.stage_id
     WHERE a.user_id = ?
     ORDER BY e.start_date ASC
     LIMIT 10`,
    link.user_id,
  );

  if (apps.length === 0) {
    return `${link.full_name}, у вас пока нет заявок на мероприятия PlaceFest.`;
  }

  const statusLabels: Record<string, string> = {
    draft: 'Черновик',
    submitted: 'Подана',
    accepted: 'Принята',
    rejected: 'Отклонена',
  };

  const lines = apps.map(
    (a, i) =>
      `${i + 1}. ${a.event_title}${a.stage_title ? ` (${a.stage_title})` : ''} — ${a.start_date} [${statusLabels[a.status] || a.status}]`,
  );
  return `Ваши заявки на мероприятия:\n${lines.join('\n')}`;
}

export function extractLinkTokenFromText(rawText: string | undefined | null): string | null {
  if (!rawText) return null;
  const match = rawText.toUpperCase().match(/PF-[A-F0-9]{10}/);
  return match ? match[0] : null;
}

export async function syncMessengerWebhooks(appBaseUrl: string): Promise<{
  telegram?: {ok: boolean; detail: string};
  max?: {ok: boolean; detail: string};
  vk?: {ok: boolean; detail: string};
}> {
  const cleanBase = appBaseUrl.trim().replace(/\/+$/, '');
  const out: {
    telegram?: {ok: boolean; detail: string};
    max?: {ok: boolean; detail: string};
    vk?: {ok: boolean; detail: string};
  } = {};

  const tgToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (tgToken) {
    let tgSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
    if (!tgSecret) {
      tgSecret = crypto.randomBytes(24).toString('hex');
      try {
        updateEnvVariables({TELEGRAM_WEBHOOK_SECRET: tgSecret});
      } catch {
        process.env.TELEGRAM_WEBHOOK_SECRET = tgSecret;
      }
    }
    try {
      const publicWebhookUrl =
        normalizeTelegramHttpsUrl(process.env.TELEGRAM_WEBHOOK_PUBLIC_URL) ||
        `${cleanBase}/api/v1/bots/telegram/webhook`;
      const res = await fetch(telegramApiUrl(tgToken, 'setWebhook'), {
        method: 'POST',
        headers: getTelegramRequestHeaders({'Content-Type': 'application/json'}),
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          url: publicWebhookUrl,
          secret_token: tgSecret,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {ok?: boolean; description?: string};
      out.telegram = {
        ok: Boolean(json.ok),
        detail: json.description || (json.ok ? 'Webhook установлен' : 'Ошибка Telegram setWebhook'),
      };
    } catch (err) {
      out.telegram = {ok: false, detail: err instanceof Error ? err.message : 'Ошибка сети'};
    }
  }

  const maxToken = (process.env.MAX_BOT_TOKEN || '').trim();
  if (maxToken) {
    let maxSecret = (process.env.MAX_WEBHOOK_SECRET || '').trim();
    if (!maxSecret) {
      maxSecret = crypto.randomBytes(24).toString('hex');
      try {
        updateEnvVariables({MAX_WEBHOOK_SECRET: maxSecret});
      } catch {
        process.env.MAX_WEBHOOK_SECRET = maxSecret;
      }
    }
    try {
      const res = await fetch('https://platform-api.max.ru/subscriptions', {
        method: 'POST',
        headers: {
          Authorization: maxToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: `${cleanBase}/api/v1/bots/max/webhook`,
          update_types: ['bot_started', 'message_created'],
          secret: maxSecret,
        }),
      });
      const body = await res.text().catch(() => '');
      out.max = {
        ok: res.ok,
        detail: res.ok ? 'Подписка MAX установлена' : `MAX ${res.status}: ${body.slice(0, 140)}`,
      };
    } catch (err) {
      out.max = {ok: false, detail: err instanceof Error ? err.message : 'Ошибка сети'};
    }
  }

  const vkToken = (process.env.VK_BOT_TOKEN || '').trim();
  if (vkToken) {
    out.vk = {
      ok: true,
      detail: `Укажите Callback URL в настройках сообщества VK: ${cleanBase}/api/v1/bots/vk/webhook`,
    };
  }

  return out;
}

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    chat?: {id?: number | string};
    from?: {username?: string; first_name?: string};
    text?: string;
  };
}

export async function handleTelegramUpdate(
  update: TelegramUpdate,
  opts?: {silentInvalidToken?: boolean},
): Promise<'consumed' | 'unrecognized_token' | 'ignored'> {
  const msg = update?.message;
  const chatId = msg?.chat?.id !== undefined ? String(msg.chat.id) : '';
  const text = (msg?.text || '').trim();
  const username = msg?.from?.username || msg?.from?.first_name || null;

  if (!chatId) return 'ignored';

  const lower = text.toLowerCase();
  if (lower === '/myevents' || lower === 'заявки' || lower === '/events') {
    const summary = await formatUserAppliedEventsSummary('telegram', chatId);
    await sendMessengerMessage('telegram', chatId, summary);
    return 'consumed';
  }

  if (lower === '/stop' || lower === '/unsubscribe') {
    await dbRun(
      `UPDATE user_messenger_links SET enabled = 0, updated_at = datetime('now')
       WHERE provider = 'telegram' AND external_chat_id = ?`,
      chatId,
    );
    await sendMessengerMessage(
      'telegram',
      chatId,
      'Push-уведомления PlaceFest в Telegram отключены. Включить обратно можно в личном кабинете.',
    );
    return 'consumed';
  }

  const token = extractLinkTokenFromText(text);
  if (token) {
    const linked = await consumeMessengerLinkToken({
      provider: 'telegram',
      token,
      externalChatId: chatId,
      externalUsername: username,
    });
    if (linked.ok) {
      const summary = await formatUserAppliedEventsSummary('telegram', chatId);
      await sendMessengerMessage(
        'telegram',
        chatId,
        `Аккаунт PlaceFest (${linked.fullName}) успешно привязан к Telegram! Вы будете получать push-уведомления по вашим заявкам и мероприятиям.\n\n${summary}\n\nКоманды: /myevents — список заявок, /stop — отключить пуши.`,
      );
      return 'consumed';
    }
    if (!opts?.silentInvalidToken) {
      await sendMessengerMessage(
        'telegram',
        chatId,
        'Код привязки недействителен или истёк. Создайте новый код в личном кабинете PlaceFest.',
      );
    }
    return 'unrecognized_token';
  }

  if (lower.startsWith('/start')) {
    await sendMessengerMessage(
      'telegram',
      chatId,
      'Привет! Чтобы получать уведомления по мероприятиям PlaceFest, откройте личный кабинет, нажмите «Получить код привязки» в блоке Telegram и отправьте сюда полученный код вида PF-XXXXXXXXXX.',
    );
    return 'consumed';
  }

  return 'ignored';
}

export function getMessengerAdminDetails(): {
  telegram: {
    configured: boolean;
    publicHandle: string;
    hasWebhookSecret: boolean;
    apiBaseUrl: string;
    webhookPublicUrl: string;
    hasRelaySecret: boolean;
  };
  max: {configured: boolean; publicHandle: string; hasWebhookSecret: boolean};
  vk: {
    configured: boolean;
    publicHandle: string;
    groupId: string;
    hasConfirmationCode: boolean;
    hasCallbackSecret: boolean;
  };
} {
  const tgHandle = cleanHandle(process.env.TELEGRAM_BOT_USERNAME) || cachedTelegramMe?.username || '';
  return {
    telegram: {
      configured: Boolean((process.env.TELEGRAM_BOT_TOKEN || '').trim()),
      publicHandle: tgHandle,
      hasWebhookSecret: Boolean((process.env.TELEGRAM_WEBHOOK_SECRET || '').trim()),
      apiBaseUrl: (process.env.TELEGRAM_API_BASE_URL || '').trim(),
      webhookPublicUrl: (process.env.TELEGRAM_WEBHOOK_PUBLIC_URL || '').trim(),
      hasRelaySecret: Boolean((process.env.TELEGRAM_RELAY_SECRET || '').trim()),
    },
    max: {
      configured: Boolean((process.env.MAX_BOT_TOKEN || '').trim()),
      publicHandle: cleanHandle(process.env.MAX_BOT_USERNAME) || '',
      hasWebhookSecret: Boolean((process.env.MAX_WEBHOOK_SECRET || '').trim()),
    },
    vk: {
      configured: Boolean((process.env.VK_BOT_TOKEN || '').trim()),
      publicHandle: cleanHandle(process.env.VK_GROUP_SCREEN_NAME) || '',
      groupId: (process.env.VK_GROUP_ID || '').trim(),
      hasConfirmationCode: Boolean((process.env.VK_CONFIRMATION_CODE || '').trim()),
      hasCallbackSecret: Boolean((process.env.VK_CALLBACK_SECRET || '').trim()),
    },
  };
}

let telegramPollingAbort: AbortController | null = null;
let telegramLastOffset = 0;

async function hasLocalTelegramActivity(): Promise<boolean> {
  try {
    const pending = await dbGet<{cnt: number}>(
      `SELECT COUNT(*) AS cnt FROM messenger_link_tokens
       WHERE provider = 'telegram' AND used_at IS NULL AND expires_at > ?`,
      new Date().toISOString(),
    );
    if (Number(pending?.cnt || 0) > 0) return true;
    const links = await dbGet<{cnt: number}>(
      `SELECT COUNT(*) AS cnt FROM user_messenger_links WHERE provider = 'telegram'`,
    );
    return Number(links?.cnt || 0) > 0;
  } catch {
    return false;
  }
}

export async function flushPendingTelegramUpdatesForUser(userId: number): Promise<void> {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken || process.env.TELEGRAM_POLLING === 'false') return;
  try {
    const pending = await dbGet<{cnt: number}>(
      `SELECT COUNT(*) AS cnt FROM messenger_link_tokens
       WHERE user_id = ? AND provider = 'telegram' AND used_at IS NULL AND expires_at > ?`,
      userId,
      new Date().toISOString(),
    );
    if (Number(pending?.cnt || 0) === 0) return;

    const params = new URLSearchParams({
      offset: String(telegramLastOffset),
      timeout: '0',
      allowed_updates: JSON.stringify(['message']),
    });
    const res = await fetch(
      `${telegramApiUrl(botToken, 'getUpdates')}?${params.toString()}`,
      {
        headers: getTelegramRequestHeaders(),
        signal: AbortSignal.timeout(4_000),
      },
    );
    if (!res.ok) return;
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      result?: TelegramUpdate[];
    } | null;
    if (!json?.ok || !Array.isArray(json.result)) return;

    const isDev = process.env.NODE_ENV !== 'production';
    for (const upd of json.result) {
      const outcome = await handleTelegramUpdate(upd, {silentInvalidToken: isDev}).catch(
        () => 'ignored' as const,
      );
      if (
        !(isDev && outcome === 'unrecognized_token') &&
        typeof upd.update_id === 'number' &&
        upd.update_id >= telegramLastOffset
      ) {
        telegramLastOffset = upd.update_id + 1;
      }
    }
  } catch {
    // Non-fatal; background poller or next refresh will pick it up
  }
}

export function restartTelegramBotPolling(): void {
  if (telegramPollingAbort) {
    telegramPollingAbort.abort();
    telegramPollingAbort = null;
  }
  cachedTelegramMe = null;
  startTelegramBotPolling();
}

export function startTelegramBotPolling(): void {
  if (telegramPollingAbort) return;
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken || process.env.TELEGRAM_POLLING === 'false') return;
  const controller = new AbortController();
  telegramPollingAbort = controller;

  void (async () => {
    await ensureTelegramBotHandle();

    try {
      const infoRes = await fetch(telegramApiUrl(botToken, 'getWebhookInfo'), {
        headers: getTelegramRequestHeaders(),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)]),
      });
      const infoJson = (await infoRes.json().catch(() => null)) as {
        ok?: boolean;
        result?: {url?: string};
      } | null;
      if (infoJson?.ok && infoJson.result?.url) {
        if (telegramPollingAbort === controller) telegramPollingAbort = null;
        return;
      }
    } catch {
      if (controller.signal.aborted) return;
    }

    const isDev = process.env.NODE_ENV !== 'production';

    while (!controller.signal.aborted) {
      try {
        if (isDev && !(await hasLocalTelegramActivity())) {
          await new Promise((r) => setTimeout(r, 4_000));
          continue;
        }

        const pollTimeoutSec = isDev ? 2 : 15;
        const params = new URLSearchParams({
          offset: String(telegramLastOffset),
          timeout: String(pollTimeoutSec),
          allowed_updates: JSON.stringify(['message']),
        });
        const res = await fetch(
          `${telegramApiUrl(botToken, 'getUpdates')}?${params.toString()}`,
          {
            headers: getTelegramRequestHeaders(),
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout((pollTimeoutSec + 6) * 1000),
            ]),
          },
        );
        if (res.status === 409) {
          await new Promise((r) => setTimeout(r, 4_000));
          continue;
        }
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          result?: TelegramUpdate[];
        } | null;
        if (json?.ok && Array.isArray(json.result)) {
          let blockedByForeignToken = false;
          for (const upd of json.result) {
            const outcome = await handleTelegramUpdate(upd, {silentInvalidToken: isDev}).catch(
              (err) => {
                console.error(
                  'Telegram update handler error:',
                  err instanceof Error ? err.message : String(err),
                );
                return 'ignored' as const;
              },
            );
            if (isDev && outcome === 'unrecognized_token') {
              blockedByForeignToken = true;
              break;
            }
            if (
              typeof upd.update_id === 'number' &&
              upd.update_id >= telegramLastOffset
            ) {
              telegramLastOffset = upd.update_id + 1;
            }
          }
          if (blockedByForeignToken) {
            await new Promise((r) => setTimeout(r, 4_000));
          }
        } else {
          await new Promise((r) => setTimeout(r, 3_000));
        }
      } catch {
        if (controller.signal.aborted) break;
        await new Promise((r) => setTimeout(r, 3_000));
      }
    }
    if (telegramPollingAbort === controller) {
      telegramPollingAbort = null;
    }
  })();
}
