import net from 'node:net';
import * as webpush from 'web-push';
import {dbAll, dbGet, dbRun} from './db.ts';

export interface WebPushSubscriptionRow {
  id: number;
  user_id: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent: string | null;
  enabled: number;
  created_at: string;
  updated_at: string;
  last_error: string | null;
}

export interface WebPushKeysState {
  publicKey: string;
  privateKey: string;
  subject: string;
  source: 'env' | 'db';
}

export interface WebPushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export interface WebPushDeliverySummary {
  total: number;
  sent: number;
  failed: number;
  removed: number;
  errors: string[];
}

const CFG_PUBLIC_KEY = 'webpush_vapid_public';
const CFG_PRIVATE_KEY = 'webpush_vapid_private';
const CFG_SUBJECT_KEY = 'webpush_vapid_subject';

const BASE64URL_RE = /^[A-Za-z0-9_-]{8,256}$/;

let cachedKeys: WebPushKeysState | null = null;
let configuredSignature = '';

function isPrivateOrLocalHostname(hostnameRaw: string): boolean {
  const host = hostnameRaw.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4) {
    const parts = host.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }

  if (ipVersion === 6) {
    if (host === '::1' || host === '::') return true;
    if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
      return true;
    }
    if (host.startsWith('::ffff:')) {
      return isPrivateOrLocalHostname(host.slice('::ffff:'.length));
    }
    return false;
  }

  return false;
}

export function isValidPushEndpoint(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  if (isPrivateOrLocalHostname(parsed.hostname)) return false;
  return true;
}

export function isValidPushKey(raw: unknown): raw is string {
  return typeof raw === 'string' && BASE64URL_RE.test(raw.trim());
}

export function sanitizePushTargetUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return '/';
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  if (/[\r\n]/.test(trimmed)) return '/';
  return trimmed;
}

function normalizeVapidSubject(raw: string | undefined): string {
  const val = (raw || '').trim();
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(val)) return val;
  if (/^https:\/\/[^\s]+$/i.test(val)) return val;
  const fromEnv = (process.env.SMTP_USER || '').trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEnv)) return `mailto:${fromEnv}`;
  const appUrl = (process.env.APP_URL || '').trim();
  if (/^https:\/\/[^\s]+$/i.test(appUrl) && !appUrl.includes('MY_APP_URL')) {
    return appUrl;
  }
  return 'mailto:noreply@placefest.ru';
}

async function getPortalConfigValue(key: string): Promise<string | null> {
  const row = await dbGet<{value: string}>(
    `SELECT value FROM portal_config WHERE key = ?`,
    key,
  );
  return row?.value ? String(row.value).trim() : null;
}

async function setPortalConfigValue(key: string, value: string): Promise<void> {
  const existing = await dbGet<{key: string}>(
    `SELECT key FROM portal_config WHERE key = ?`,
    key,
  );
  if (existing) {
    await dbRun(`UPDATE portal_config SET value = ? WHERE key = ?`, value, key);
  } else {
    await dbRun(`INSERT INTO portal_config (key, value) VALUES (?, ?)`, key, value);
  }
}

export async function ensureVapidKeys(): Promise<WebPushKeysState> {
  const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const envSubject = normalizeVapidSubject(process.env.VAPID_SUBJECT);

  if (envPub && envPriv) {
    const keys: WebPushKeysState = {
      publicKey: envPub,
      privateKey: envPriv,
      subject: envSubject,
      source: 'env',
    };
    const sig = `${keys.source}:${keys.publicKey}:${keys.subject}`;
    if (configuredSignature !== sig) {
      webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);
      configuredSignature = sig;
    }
    cachedKeys = keys;
    return keys;
  }

  if (cachedKeys && cachedKeys.source === 'db') {
    const sig = `${cachedKeys.source}:${cachedKeys.publicKey}:${cachedKeys.subject}`;
    if (configuredSignature !== sig) {
      webpush.setVapidDetails(cachedKeys.subject, cachedKeys.publicKey, cachedKeys.privateKey);
      configuredSignature = sig;
    }
    return cachedKeys;
  }

  const [dbPub, dbPriv, dbSubject] = await Promise.all([
    getPortalConfigValue(CFG_PUBLIC_KEY),
    getPortalConfigValue(CFG_PRIVATE_KEY),
    getPortalConfigValue(CFG_SUBJECT_KEY),
  ]);

  let keys: WebPushKeysState;
  if (dbPub && dbPriv) {
    keys = {
      publicKey: dbPub,
      privateKey: dbPriv,
      subject: normalizeVapidSubject(dbSubject || undefined),
      source: 'db',
    };
  } else {
    const generated = webpush.generateVAPIDKeys();
    const subject = normalizeVapidSubject(process.env.VAPID_SUBJECT);
    await Promise.all([
      setPortalConfigValue(CFG_PUBLIC_KEY, generated.publicKey),
      setPortalConfigValue(CFG_PRIVATE_KEY, generated.privateKey),
      setPortalConfigValue(CFG_SUBJECT_KEY, subject),
    ]);
    keys = {
      publicKey: generated.publicKey,
      privateKey: generated.privateKey,
      subject,
      source: 'db',
    };
  }

  webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);
  configuredSignature = `${keys.source}:${keys.publicKey}:${keys.subject}`;
  cachedKeys = keys;
  return keys;
}

export async function regenerateDbVapidKeys(): Promise<
  {ok: true; publicKey: string; subject: string} | {ok: false; reason: 'ENV_LOCKED'}
> {
  const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (envPub && envPriv) {
    return {ok: false, reason: 'ENV_LOCKED'};
  }
  const generated = webpush.generateVAPIDKeys();
  const subject = normalizeVapidSubject(process.env.VAPID_SUBJECT);
  await Promise.all([
    setPortalConfigValue(CFG_PUBLIC_KEY, generated.publicKey),
    setPortalConfigValue(CFG_PRIVATE_KEY, generated.privateKey),
    setPortalConfigValue(CFG_SUBJECT_KEY, subject),
  ]);
  // Existing subscriptions were created against the old public key and can no longer receive pushes.
  await dbRun(`DELETE FROM web_push_subscriptions`);
  cachedKeys = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject,
    source: 'db',
  };
  webpush.setVapidDetails(subject, generated.publicKey, generated.privateKey);
  configuredSignature = `db:${generated.publicKey}:${subject}`;
  return {ok: true, publicKey: generated.publicKey, subject};
}

export async function getWebPushPublicKey(): Promise<string> {
  const keys = await ensureVapidKeys();
  return keys.publicKey;
}

export async function getWebPushAdminStatus(): Promise<{
  configured: boolean;
  source: 'env' | 'db' | 'none';
  subject: string;
  publicKeyPreview: string;
  totalSubscriptions: number;
  activeSubscriptions: number;
  usersWithPush: number;
}> {
  let keys: WebPushKeysState | null = null;
  try {
    keys = await ensureVapidKeys();
  } catch {
    keys = null;
  }
  const stats = await dbGet<{
    total_cnt: number | string;
    active_cnt: number | string;
    users_cnt: number | string;
  }>(
    `SELECT
       COUNT(*) AS total_cnt,
       SUM(CASE WHEN enabled = 1 THEN 1 ELSE 0 END) AS active_cnt,
       COUNT(DISTINCT CASE WHEN enabled = 1 THEN user_id ELSE NULL END) AS users_cnt
     FROM web_push_subscriptions`,
  );
  const pub = keys?.publicKey || '';
  return {
    configured: Boolean(keys?.publicKey && keys?.privateKey),
    source: keys?.source || 'none',
    subject: keys?.subject || '',
    publicKeyPreview: pub ? `${pub.slice(0, 12)}…${pub.slice(-6)}` : '',
    totalSubscriptions: Number(stats?.total_cnt || 0),
    activeSubscriptions: Number(stats?.active_cnt || 0),
    usersWithPush: Number(stats?.users_cnt || 0),
  };
}

export async function upsertWebPushSubscription(params: {
  userId: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
}): Promise<{id: number}> {
  const ua = (params.userAgent || '').trim().slice(0, 240) || null;
  const existing = await dbGet<{id: number}>(
    `SELECT id FROM web_push_subscriptions WHERE endpoint = ?`,
    params.endpoint,
  );
  if (existing) {
    await dbRun(
      `UPDATE web_push_subscriptions
       SET user_id = ?, p256dh = ?, auth = ?, user_agent = ?, enabled = 1, last_error = NULL, updated_at = datetime('now')
       WHERE id = ?`,
      params.userId,
      params.p256dh,
      params.auth,
      ua,
      existing.id,
    );
    return {id: existing.id};
  }
  const res = await dbRun(
    `INSERT INTO web_push_subscriptions (user_id, endpoint, p256dh, auth, user_agent, enabled)
     VALUES (?, ?, ?, ?, ?, 1)`,
    params.userId,
    params.endpoint,
    params.p256dh,
    params.auth,
    ua,
  );
  return {id: Number(res.lastInsertRowid || 0)};
}

async function sendToSubscriptions(
  rows: WebPushSubscriptionRow[],
  payload: WebPushPayload,
): Promise<WebPushDeliverySummary> {
  const summary: WebPushDeliverySummary = {
    total: rows.length,
    sent: 0,
    failed: 0,
    removed: 0,
    errors: [],
  };
  if (rows.length === 0) return summary;

  await ensureVapidKeys();
  const serialized = JSON.stringify({
    title: payload.title.slice(0, 120),
    body: payload.body.slice(0, 320),
    url: sanitizePushTargetUrl(payload.url),
    tag: (payload.tag || 'placefest-general').slice(0, 80),
  });

  await Promise.all(
    rows.map(async (row) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: row.endpoint,
            keys: {
              p256dh: row.p256dh,
              auth: row.auth,
            },
          },
          serialized,
          {TTL: 60 * 60 * 24},
        );
        summary.sent += 1;
        if (row.last_error) {
          await dbRun(
            `UPDATE web_push_subscriptions SET last_error = NULL, updated_at = datetime('now') WHERE id = ?`,
            row.id,
          ).catch(() => {});
        }
      } catch (err) {
        const statusCode = Number(
          (err as {statusCode?: number})?.statusCode || 0,
        );
        const msg = err instanceof Error ? err.message : String(err);
        if (statusCode === 404 || statusCode === 410) {
          summary.removed += 1;
          await dbRun(`DELETE FROM web_push_subscriptions WHERE id = ?`, row.id).catch(
            () => {},
          );
        } else {
          summary.failed += 1;
          if (summary.errors.length < 5) {
            summary.errors.push(
              `${statusCode ? `HTTP ${statusCode}: ` : ''}${msg.slice(0, 140)}`,
            );
          }
          await dbRun(
            `UPDATE web_push_subscriptions SET last_error = ?, updated_at = datetime('now') WHERE id = ?`,
            msg.slice(0, 280),
            row.id,
          ).catch(() => {});
        }
      }
    }),
  );

  return summary;
}

export async function sendWebPushToUser(
  userId: number,
  payload: WebPushPayload,
): Promise<WebPushDeliverySummary> {
  const rows = await dbAll<WebPushSubscriptionRow>(
    `SELECT * FROM web_push_subscriptions WHERE user_id = ? AND enabled = 1`,
    userId,
  );
  return sendToSubscriptions(rows, payload);
}

export async function sendWebPushToAll(
  payload: WebPushPayload,
): Promise<WebPushDeliverySummary> {
  const rows = await dbAll<WebPushSubscriptionRow>(
    `SELECT * FROM web_push_subscriptions WHERE enabled = 1 LIMIT 500`,
  );
  return sendToSubscriptions(rows, payload);
}
