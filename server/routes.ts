import crypto from 'node:crypto';
import {isIP} from 'node:net';
import type {Express, NextFunction, Request, Response} from 'express';
import QRCode from 'qrcode';
import {
  clearSessionCookie,
  extractSessionToken,
  hashPassword,
  issuePasswordResetProofToken,
  issueToken,
  issueTwoFaPendingToken,
  optionalAuth,
  requireAuth,
  setSessionCookie,
  verifyPassword,
  verifyPasswordResetProofToken,
  verifyToken,
  verifyTwoFaPendingToken,
} from './auth.ts';
import {assignUserRole, dbAll, dbGet, dbRun, updateEnvVariables} from './db.ts';
import {
  getActiveEmailProvider,
  getEmailConfigDetails,
  isSmtpConfigured,
  isValidSimpleEmail,
  resetSmtpTransporterCache,
  sendMailDetailed,
} from './mailer.ts';
import {
  createMessengerLinkToken,
  consumeMessengerLinkToken,
  dispatchEventPushToUser,
  ensureTelegramBotHandle,
  extractLinkTokenFromText,
  flushPendingTelegramUpdatesForUser,
  formatUserAppliedEventsSummary,
  getMessengerAdminDetails,
  getMessengerConfigStatus,
  handleTelegramUpdate,
  normalizeTelegramHttpsUrl,
  restartTelegramBotPolling,
  safeTimingEquals,
  sendMessengerMessage,
  syncMessengerWebhooks,
  type MessengerProvider,
  type TelegramUpdate,
} from './messengers.ts';
import {
  getAllUserRolesWithScope,
  getEffectiveEventAccess,
  isPortalOwner,
  type StaffRoleCode,
} from './rbac.ts';
import {
  calculateSeasonStandings,
  calculateStageStandings,
  type SeasonRuleDefinition,
} from './scoring.ts';
import {registerSetupRoutes} from './setup.ts';
import {buildOtpAuthUri, generateTotpSecret, verifyTotpCode} from './totp.ts';
import {isSafeRegexPattern, validateApplicationValues} from './validation.ts';
import {
  getWebPushAdminStatus,
  getWebPushPublicKey,
  isValidPushEndpoint,
  isValidPushKey,
  regenerateDbVapidKeys,
  sanitizePushTargetUrl,
  sendWebPushToAll,
  sendWebPushToUser,
  upsertWebPushSubscription,
} from './webPush.ts';
import {
  getDefaultMetricForFormat,
  hasEventEnded,
  hasEventStarted,
  hasStageEnded,
  hasStageStarted,
  isMetricAllowedForFormat,
  pickNearestStage,
  resolveEventRegistrationState,
  resolveStageRegistrationState,
  type RegistrationState,
} from '../src/lib/stageHelpers.ts';

function buildRegistrationBlockedPayload(
  reg: RegistrationState,
  targetLabel: 'мероприятие' | 'этап',
): {code: string; message: string} {
  switch (reg.reason) {
    case 'cancelled':
      return {
        code: targetLabel === 'этап' ? 'STAGE_CANCELLED' : 'EVENT_CANCELLED',
        message:
          targetLabel === 'этап'
            ? 'Выбранный этап отменён — регистрация невозможна'
            : 'Регистрация закрыта: мероприятие отменено организатором',
      };
    case 'ended':
      return {
        code: 'REGISTRATION_CLOSED',
        message:
          targetLabel === 'этап'
            ? 'Этап уже завершился — регистрация закрыта'
            : 'Мероприятие уже завершилось — регистрация закрыта',
      };
    case 'not_started_yet':
      return {
        code: 'REGISTRATION_NOT_OPEN',
        message: reg.effectiveRegStart
          ? `Регистрация ещё не открыта (откроется ${reg.effectiveRegStart})`
          : 'Регистрация ещё не открыта организатором',
      };
    case 'forced_closed':
      return {
        code: 'REGISTRATION_CLOSED',
        message:
          targetLabel === 'этап'
            ? 'Регистрация на этап принудительно закрыта организатором'
            : 'Регистрация на мероприятие принудительно закрыта организатором',
      };
    case 'deadline_passed':
    default:
      return {
        code: 'REGISTRATION_CLOSED',
        message: 'Регистрация закрыта: срок приёма заявок истёк',
      };
  }
}

const ah =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// Lightweight in-memory TTL cache for public standings & catalog
const responseCache = new Map<string, {expiresAt: number; data: unknown}>();

function getCached<T>(key: string): T | null {
  const hit = responseCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return hit.data as T;
}

function setCached(key: string, data: unknown, ttlMs = 30_000): void {
  if (responseCache.size >= 500 && !responseCache.has(key)) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, {expiresAt: Date.now() + ttlMs, data});
}

function invalidateEventCache(eventId: number): void {
  for (const key of responseCache.keys()) {
    if (key.includes(`event:${eventId}`) || key.startsWith('catalog:')) {
      responseCache.delete(key);
    }
  }
}

function parseOptionalIsoDate(
  raw: unknown,
  fieldLabel: string,
): {ok: true; value: string | null} | {ok: false; message: string} {
  if (raw === undefined || raw === null) return {ok: true, value: null};
  if (typeof raw !== 'string') {
    return {ok: false, message: `Некорректный формат поля «${fieldLabel}»`};
  }
  const trimmed = raw.trim();
  if (!trimmed) return {ok: true, value: null};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return {ok: false, message: `Поле «${fieldLabel}» должно быть в формате ГГГГ-ММ-ДД`};
  }
  return {ok: true, value: trimmed};
}

function parseOptionalTimeHm(
  raw: unknown,
  fieldLabel: string,
): {ok: true; value: string | null} | {ok: false; message: string} {
  if (raw === undefined || raw === null) return {ok: true, value: null};
  if (typeof raw !== 'string') {
    return {ok: false, message: `Некорректный формат поля «${fieldLabel}»`};
  }
  const trimmed = raw.trim();
  if (!trimmed) return {ok: true, value: null};
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(trimmed)) {
    return {ok: false, message: `Поле «${fieldLabel}» должно быть в формате ЧЧ:ММ`};
  }
  return {ok: true, value: trimmed};
}

function parseOptionalVenueCoords(
  venueAddress: unknown,
  venueLat: unknown,
  venueLng: unknown,
):
  | {ok: true; address: string | null; lat: number | null; lng: number | null}
  | {ok: false; message: string} {
  const cleanAddress =
    typeof venueAddress === 'string' && venueAddress.trim()
      ? venueAddress.trim().slice(0, 300)
      : null;
  const hasLat = venueLat !== undefined && venueLat !== null && venueLat !== '';
  const hasLng = venueLng !== undefined && venueLng !== null && venueLng !== '';
  if (!hasLat && !hasLng) {
    return {ok: true, address: cleanAddress, lat: null, lng: null};
  }
  const parsedLat = Number(venueLat);
  const parsedLng = Number(venueLng);
  if (
    !Number.isFinite(parsedLat) ||
    !Number.isFinite(parsedLng) ||
    parsedLat < -90 ||
    parsedLat > 90 ||
    parsedLng < -180 ||
    parsedLng > 180
  ) {
    return {ok: false, message: 'Некорректные координаты места проведения этапа'};
  }
  return {
    ok: true,
    address: cleanAddress,
    lat: Number(parsedLat.toFixed(6)),
    lng: Number(parsedLng.toFixed(6)),
  };
}

interface UserAccessBatch {
  isOwner: boolean;
  globalStaff: Set<string>;
  eventRolesMap: Map<number, Set<string>>;
}

async function getUserAccessBatch(userId: number): Promise<UserAccessBatch> {
  const rows = await dbAll<{
    role_code: string;
    scope: string;
    event_id: number | null;
  }>(
    `SELECT role_code, scope, event_id
     FROM user_roles
     WHERE user_id = ? AND scope IN ('global', 'event')`,
    userId,
  );
  let isOwner = false;
  const globalStaff = new Set<string>();
  const eventRolesMap = new Map<number, Set<string>>();
  for (const r of rows) {
    if (r.scope === 'global') {
      if (r.role_code === 'owner') isOwner = true;
      if (
        r.role_code === 'event_admin' ||
        r.role_code === 'organizer' ||
        r.role_code === 'judge' ||
        r.role_code === 'observer'
      ) {
        globalStaff.add(r.role_code);
      }
    } else if (r.scope === 'event' && r.event_id) {
      let set = eventRolesMap.get(r.event_id);
      if (!set) {
        set = new Set<string>();
        eventRolesMap.set(r.event_id, set);
      }
      set.add(r.role_code);
    }
  }
  return {isOwner, globalStaff, eventRolesMap};
}

const AUTH_ONLY_NOTIFICATION_TYPES = new Set([
  'password_reset',
  'email_verification',
  'account_auto_created',
  'staff_invite',
]);

const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60_000;
const EMAIL_VERIFY_MAX_ATTEMPTS = 5;
const EMAIL_VERIFY_RESEND_COOLDOWN_SEC = 45;

function hashEmailVerifyLinkToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

function generateEmailVerificationPair(): {
  code: string;
  linkToken: string;
  linkHash: string;
  expiresAt: string;
} {
  const code = String(crypto.randomInt(100000, 1000000));
  const linkToken = crypto.randomBytes(32).toString('hex');
  const linkHash = hashEmailVerifyLinkToken(linkToken);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_MS).toISOString();
  return {code, linkToken, linkHash, expiresAt};
}

function resolvePublicBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && configured !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // fall through to request headers
    }
  }
  const rawHostCandidate = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const safeHost =
    rawHostCandidate.length <= 253 &&
    !rawHostCandidate.includes('..') &&
    /^[a-z0-9.-]+(?::\d{1,5})?$/.test(rawHostCandidate)
      ? rawHostCandidate
      : 'placefest.ru';
  const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const safeProto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
  return `${safeProto}://${safeHost}`;
}

function buildEmailVerificationMessage(params: {
  code: string;
  verifyUrl: string;
  intro?: string;
}): {body: string; actionUrl: string; actionLabel: string} {
  const lines = [
    ...(params.intro ? [params.intro, ''] : []),
    `Код подтверждения email: ${params.code}`,
    '',
    `Вы также можете подтвердить почту, перейдя по ссылке: ${params.verifyUrl}`,
    '',
    'Код и ссылка действуют 24 часа.',
  ];
  return {
    body: lines.join('\n'),
    actionUrl: params.verifyUrl,
    actionLabel: 'Подтвердить email',
  };
}

async function queueEmailNotification(params: {
  userId?: number | null;
  recipientEmail: string;
  type: string;
  subject: string;
  body: string;
  eventId?: number | null;
  actionUrl?: string;
  actionLabel?: string;
}): Promise<boolean> {
  const insertRes = await dbRun(
    `INSERT INTO notifications (user_id, recipient_email, type, channel, subject, body, event_id, delivery_status)
     VALUES (?, ?, ?, 'email', ?, ?, ?, 'queued')`,
    params.userId ?? null,
    params.recipientEmail,
    params.type,
    params.subject,
    params.body,
    params.eventId ?? null,
  );
  const notificationId = Number(insertRes.lastInsertRowid || 0);

  let emailSent = false;
  try {
    const result = await sendMailDetailed({
      to: params.recipientEmail,
      subject: params.subject,
      text: params.body,
      actionUrl: params.actionUrl,
      actionLabel: params.actionLabel,
      onImapComplete: (imapRes) => {
        if (notificationId <= 0) return;
        const imapErrDetail = imapRes.error ? `IMAP: ${imapRes.error}`.slice(0, 300) : null;
        void dbRun(
          `UPDATE notifications
           SET imap_saved = ?, delivery_error = COALESCE(?, delivery_error)
           WHERE id = ?`,
          imapRes.saved ? 1 : 0,
          imapErrDetail,
          notificationId,
        ).catch(() => {});
      },
    });
    emailSent = result.sent;
    const status = result.sent
      ? 'sent'
      : result.provider === 'none'
        ? 'not_configured'
        : 'failed';
    const errDetail = result.sent
      ? result.imapError
        ? `IMAP: ${result.imapError}`
        : null
      : result.error || null;
    if (notificationId > 0) {
      await dbRun(
        `UPDATE notifications
         SET delivery_status = ?, delivery_provider = ?, delivery_error = ?, imap_saved = ?
         WHERE id = ?`,
        status,
        result.provider,
        errDetail ? errDetail.slice(0, 300) : null,
        result.imapSaved ? 1 : 0,
        notificationId,
      );
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error('Email delivery error:', errMsg);
    if (notificationId > 0) {
      await dbRun(
        `UPDATE notifications
         SET delivery_status = 'failed', delivery_provider = ?, delivery_error = ?, imap_saved = 0
         WHERE id = ?`,
        getActiveEmailProvider(),
        errMsg.slice(0, 300),
        notificationId,
      );
    }
  }

  if (
    params.userId &&
    params.eventId &&
    !AUTH_ONLY_NOTIFICATION_TYPES.has(params.type)
  ) {
    try {
      await dispatchEventPushToUser({
        userId: params.userId,
        recipientEmail: params.recipientEmail,
        eventId: params.eventId,
        type: params.type,
        subject: params.subject,
        body: params.body,
      });
    } catch (err) {
      console.error('Messenger push error:', err instanceof Error ? err.message : String(err));
    }
  }

  return emailSent;
}

async function logResultAudit(params: {
  eventId: number;
  entity: string;
  entityId: number;
  userId: number;
  action: string;
  oldValue: unknown;
  newValue: unknown;
}): Promise<void> {
  await dbRun(
    `INSERT INTO audit_logs (event_id, entity, entity_id, user_id, action, old_value, new_value)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    params.eventId,
    params.entity,
    params.entityId,
    params.userId,
    params.action,
    params.oldValue !== null ? JSON.stringify(params.oldValue) : null,
    params.newValue !== null ? JSON.stringify(params.newValue) : null,
  );
}

async function syncTeamMembershipOnAccept(
  eventId: number,
  userId: number,
  teamName: string | null,
  isCaptain: boolean,
  source: 'direct' | 'invite' = 'direct',
): Promise<{ok: boolean; error?: {code: string; message: string}}> {
  if (!teamName || !teamName.trim()) return {ok: true};
  const cleanName = teamName.trim();

  const event = await dbGet<{team_limit: number}>(
    `SELECT team_limit FROM events WHERE id = ?`,
    eventId,
  );
  const limit = Number(event?.team_limit ?? 4);

  let team = await dbGet<{id: number; captain_user_id: number}>(
    `SELECT id, captain_user_id FROM teams WHERE event_id = ? AND LOWER(name) = LOWER(?)`,
    eventId,
    cleanName,
  );

  if (!team) {
    const res = await dbRun(
      `INSERT INTO teams (event_id, name, captain_user_id) VALUES (?, ?, ?)`,
      eventId,
      cleanName,
      userId,
    );
    team = {id: Number(res.lastInsertRowid), captain_user_id: userId};
  } else if (isCaptain && team.captain_user_id !== userId) {
    // Do not hijack existing captain unless user already owns it
  }

  const alreadyMember = await dbGet(
    `SELECT 1 AS ok FROM team_members WHERE team_id = ? AND user_id = ?`,
    team.id,
    userId,
  );

  if (!alreadyMember) {
    const countRow = await dbGet<{cnt: number | string}>(
      `SELECT COUNT(*) AS cnt FROM team_members WHERE team_id = ?`,
      team.id,
    );
    if (limit > 0 && Number(countRow?.cnt ?? 0) >= limit) {
      return {
        ok: false,
        error: {
          code: 'TEAM_LIMIT_EXCEEDED',
          message: `Команда «${cleanName}» уже заполнена (лимит: ${limit} чел.)`,
        },
      };
    }
    await dbRun(
      `INSERT INTO team_members (team_id, user_id, source) VALUES (?, ?, ?)`,
      team.id,
      userId,
      source,
    );
  }
  return {ok: true};
}

export function registerApiRoutes(app: Express): void {
  const apiPrefix = '/api/v1';

  // ---------------- IDEMPOTENCY MIDDLEWARE ----------------
  const IDEMPOTENCY_MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
  const inFlightIdempotency = new Set<string>();

  app.use(
    apiPrefix,
    ah(async (req, res, next) => {
      if (!IDEMPOTENCY_MUTATION_METHODS.has(req.method)) {
        next();
        return;
      }
      if (req.path.startsWith('/auth/')) {
        next();
        return;
      }
      const rawKey = req.header('idempotency-key')?.trim();
      if (!rawKey) {
        next();
        return;
      }
      if (rawKey.length > 128 || /[\r\n\0]/.test(rawKey)) {
        res.status(400).json({
          code: 'INVALID_IDEMPOTENCY_KEY',
          message: 'Некорректный заголовок Idempotency-Key',
        });
        return;
      }

      const extracted = extractSessionToken(req);
      let actorKey = `ip:${req.ip || 'anon'}`;
      if (extracted) {
        const decoded = verifyToken(extracted.token);
        if (decoded) {
          actorKey = `user:${decoded.sub}`;
        }
      }

      const fullPath = `${apiPrefix}${req.path}`;
      const requestHash = crypto
        .createHash('sha256')
        .update(JSON.stringify(req.body ?? {}))
        .digest('hex');

      const lockKey = `${req.method}:${fullPath}:${actorKey}:${rawKey}`;
      if (inFlightIdempotency.has(lockKey)) {
        res.status(409).json({
          code: 'IDEMPOTENCY_IN_PROGRESS',
          message: 'Идентичный запрос уже обрабатывается',
        });
        return;
      }

      const existing = await dbGet<{
        request_hash: string;
        status_code: number;
        response_json: string;
        created_at: string;
      }>(
        `SELECT request_hash, status_code, response_json, created_at
         FROM idempotency_keys
         WHERE idempotency_key = ? AND method = ? AND path = ? AND actor_key = ?`,
        rawKey,
        req.method,
        fullPath,
        actorKey,
      );

      if (existing) {
        const createdMs = Date.parse(existing.created_at);
        if (Number.isFinite(createdMs) && Date.now() - createdMs > IDEMPOTENCY_TTL_MS) {
          await dbRun(
            `DELETE FROM idempotency_keys
             WHERE idempotency_key = ? AND method = ? AND path = ? AND actor_key = ?`,
            rawKey,
            req.method,
            fullPath,
            actorKey,
          );
        } else if (existing.request_hash !== requestHash) {
          res.status(422).json({
            code: 'IDEMPOTENCY_CONFLICT',
            message: 'Ключ идемпотентности уже использовался с другими параметрами запроса',
          });
          return;
        } else {
          res.setHeader('Idempotent-Replayed', 'true');
          let parsed: unknown = {};
          try {
            parsed = JSON.parse(existing.response_json);
          } catch {
            parsed = {};
          }
          res.status(existing.status_code).json(parsed);
          return;
        }
      }

      inFlightIdempotency.add(lockKey);
      let persisted = false;
      const origJson = res.json.bind(res);

      const cleanup = () => {
        inFlightIdempotency.delete(lockKey);
      };
      res.once('finish', cleanup);
      res.once('close', cleanup);

      res.json = ((body: unknown) => {
        if (!persisted && res.statusCode < 500) {
          persisted = true;
          const serialized = JSON.stringify(body ?? {});
          dbRun(
            `INSERT INTO idempotency_keys (
               idempotency_key, method, path, actor_key, request_hash, status_code, response_json
             ) VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT (idempotency_key, method, path, actor_key) DO NOTHING`,
            rawKey,
            req.method,
            fullPath,
            actorKey,
            requestHash,
            res.statusCode,
            serialized,
          ).catch(() => {});
        }
        return origJson(body);
      }) as Response['json'];

      next();
    }),
  );

  registerSetupRoutes(app);

  // ---------------- DICTIONARIES & ADDRESS CITY SEARCH ----------------
  const ALLOWED_COUNTRY_ISOS = new Set(['RU', 'BY', 'KZ', 'RS']);
  const citySearchCache = new Map<string, {ts: number; items: unknown[]}>();

  app.get(
    `${apiPrefix}/dictionaries/countries`,
    ah(async (_req, res) => {
      const rows = await dbAll(
        `SELECT * FROM countries
         WHERE iso IN ('RU', 'BY', 'KZ', 'RS')
         ORDER BY CASE iso
           WHEN 'RU' THEN 1
           WHEN 'BY' THEN 2
           WHEN 'KZ' THEN 3
           WHEN 'RS' THEN 4
           ELSE 5
         END`,
      );
      res.json({items: rows});
    }),
  );

  app.get(
    `${apiPrefix}/dictionaries/cities`,
    ah(async (req, res) => {
      const countryId = req.query.country_id ? Number(req.query.country_id) : null;
      const rows = countryId
        ? await dbAll(
            `SELECT c.*, co.iso AS country_iso, co.name_ru AS country_name, co.name_en AS country_name_en
             FROM cities c JOIN countries co ON co.id = c.country_id
             WHERE c.country_id = ? AND co.iso IN ('RU', 'BY', 'KZ', 'RS')
             ORDER BY c.name_ru ASC`,
            countryId,
          )
        : await dbAll(
            `SELECT c.*, co.iso AS country_iso, co.name_ru AS country_name, co.name_en AS country_name_en
             FROM cities c JOIN countries co ON co.id = c.country_id
             WHERE co.iso IN ('RU', 'BY', 'KZ', 'RS')
             ORDER BY c.name_ru ASC`,
          );
      res.json({items: rows});
    }),
  );

  app.get(
    `${apiPrefix}/dictionaries/cities/search`,
    ah(async (req, res) => {
      const q = String(req.query.q || '').trim();
      const countryIdFilter = req.query.country_id ? Number(req.query.country_id) : null;

      const allowedCountries = await dbAll<{
        id: number;
        iso: string;
        name_ru: string;
        name_en: string | null;
      }>(
        `SELECT id, iso, name_ru, name_en FROM countries WHERE iso IN ('RU', 'BY', 'KZ', 'RS')`,
      );
      const countryByIso = new Map(allowedCountries.map((c) => [c.iso.toUpperCase(), c]));
      const targetCountry = countryIdFilter
        ? allowedCountries.find((c) => c.id === countryIdFilter) || null
        : null;

      const dbCities = await dbAll<{
        id: number;
        country_id: number;
        name_ru: string;
        name_en: string | null;
        lat: number;
        lng: number;
        country_iso: string;
        country_name: string;
        country_name_en: string | null;
      }>(
        `SELECT c.*, co.iso AS country_iso, co.name_ru AS country_name, co.name_en AS country_name_en
         FROM cities c JOIN countries co ON co.id = c.country_id
         WHERE co.iso IN ('RU', 'BY', 'KZ', 'RS')
         ${countryIdFilter ? 'AND c.country_id = ?' : ''}
         ORDER BY c.name_ru ASC`,
        ...(countryIdFilter ? [countryIdFilter] : []),
      );

      interface CitySearchCandidate {
        existingCityId: number | null;
        countryId: number;
        countryIso: string;
        countryNameRu: string;
        countryNameEn: string;
        nameRu: string;
        nameEn: string;
        region: string | null;
        lat: number;
        lng: number;
        source: 'db' | 'geocoder';
      }

      const qLower = q.toLowerCase();
      const results: CitySearchCandidate[] = [];
      const seenKeys = new Set<string>();

      for (const c of dbCities) {
        if (
          !qLower ||
          c.name_ru.toLowerCase().includes(qLower) ||
          (c.name_en && c.name_en.toLowerCase().includes(qLower))
        ) {
          const key = `${c.country_iso}:${c.name_ru.toLowerCase()}`;
          seenKeys.add(key);
          results.push({
            existingCityId: c.id,
            countryId: c.country_id,
            countryIso: c.country_iso,
            countryNameRu: c.country_name,
            countryNameEn: c.country_name_en || c.country_name,
            nameRu: c.name_ru,
            nameEn: c.name_en || c.name_ru,
            region: null,
            lat: c.lat,
            lng: c.lng,
            source: 'db',
          });
        }
      }

      if (q.length >= 2) {
        const cacheKey = `${qLower}:${targetCountry?.iso || 'ALL'}`;
        const cached = citySearchCache.get(cacheKey);
        if (cached && Date.now() - cached.ts < 10 * 60_000) {
          res.json({items: cached.items});
          return;
        }

        interface GeoResult {
          id: number;
          name: string;
          latitude: number;
          longitude: number;
          country_code?: string;
          admin1?: string;
        }

        try {
          const encoded = encodeURIComponent(q);
          const [ruRes, enRes] = await Promise.all([
            fetch(
              `https://geocoding-api.open-meteo.com/v1/search?name=${encoded}&count=20&language=ru&format=json`,
              {signal: AbortSignal.timeout(3500)},
            ),
            fetch(
              `https://geocoding-api.open-meteo.com/v1/search?name=${encoded}&count=20&language=en&format=json`,
              {signal: AbortSignal.timeout(3500)},
            ),
          ]);

          const ruJson = ruRes.ok ? ((await ruRes.json()) as {results?: GeoResult[]}) : {};
          const enJson = enRes.ok ? ((await enRes.json()) as {results?: GeoResult[]}) : {};

          const enById = new Map<number, GeoResult>();
          for (const item of enJson.results || []) {
            enById.set(item.id, item);
          }

          const ruById = new Map<number, GeoResult>();
          for (const item of ruJson.results || []) {
            ruById.set(item.id, item);
          }

          const combined = (ruJson.results && ruJson.results.length > 0 ? ruJson.results : enJson.results) || [];

          for (const item of combined) {
            const iso = String(item.country_code || '').toUpperCase();
            if (!ALLOWED_COUNTRY_ISOS.has(iso)) continue;
            if (targetCountry && targetCountry.iso !== iso) continue;

            const countryRow = countryByIso.get(iso);
            if (!countryRow) continue;

            const ruEntry = ruById.get(item.id) || item;
            const enEntry = enById.get(item.id) || item;
            const nameRu = ruEntry.name.trim();
            const nameEn = enEntry.name.trim();
            const dedupKey = `${iso}:${nameRu.toLowerCase()}`;
            if (seenKeys.has(dedupKey)) continue;

            const existingInDb = dbCities.find(
              (c) =>
                c.country_iso === iso &&
                (c.name_ru.toLowerCase() === nameRu.toLowerCase() ||
                  (c.name_en && c.name_en.toLowerCase() === nameEn.toLowerCase())),
            );

            seenKeys.add(dedupKey);
            results.push({
              existingCityId: existingInDb ? existingInDb.id : null,
              countryId: countryRow.id,
              countryIso: iso,
              countryNameRu: countryRow.name_ru,
              countryNameEn: countryRow.name_en || countryRow.name_ru,
              nameRu,
              nameEn,
              region: ruEntry.admin1 || enEntry.admin1 || null,
              lat: Number(item.latitude.toFixed(4)),
              lng: Number(item.longitude.toFixed(4)),
              source: existingInDb ? 'db' : 'geocoder',
            });
          }
        } catch {
          // Return DB matches gracefully when offline or geocoder unavailable
        }

        if (citySearchCache.size >= 500 && !citySearchCache.has(cacheKey)) {
          const oldestKey = citySearchCache.keys().next().value;
          if (oldestKey) citySearchCache.delete(oldestKey);
        }
        citySearchCache.set(cacheKey, {ts: Date.now(), items: results.slice(0, 25)});
      }

      res.json({items: results.slice(0, 25)});
    }),
  );

  app.post(
    `${apiPrefix}/dictionaries/cities/resolve`,
    requireAuth,
    ah(async (req, res) => {
      const {countryId, nameRu, nameEn, lat, lng} = req.body as {
        countryId?: number;
        nameRu?: string;
        nameEn?: string;
        lat?: number;
        lng?: number;
      };

      const cleanRu = String(nameRu || '').trim();
      const cleanEn = String(nameEn || cleanRu).trim();
      const parsedLat = Number(lat);
      const parsedLng = Number(lng);
      if (
        !countryId ||
        !cleanRu ||
        cleanRu.length > 100 ||
        cleanEn.length > 100 ||
        lat === undefined ||
        lng === undefined ||
        !Number.isFinite(parsedLat) ||
        !Number.isFinite(parsedLng) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите страну, город и корректные координаты'});
        return;
      }

      const country = await dbGet<{id: number; iso: string; name_ru: string; name_en: string | null}>(
        `SELECT id, iso, name_ru, name_en FROM countries WHERE id = ? AND iso IN ('RU', 'BY', 'KZ', 'RS')`,
        Number(countryId),
      );
      if (!country) {
        res.status(400).json({code: 'INVALID_COUNTRY', message: 'Страна недоступна'});
        return;
      }

      const existing = await dbGet<Record<string, unknown>>(
        `SELECT c.*, co.iso AS country_iso, co.name_ru AS country_name, co.name_en AS country_name_en
         FROM cities c JOIN countries co ON co.id = c.country_id
         WHERE c.country_id = ? AND (LOWER(c.name_ru) = LOWER(?) OR (c.name_en IS NOT NULL AND LOWER(c.name_en) = LOWER(?)))`,
        country.id,
        cleanRu,
        cleanEn,
      );

      if (existing) {
        res.json({item: existing});
        return;
      }

      const ins = await dbRun(
        `INSERT INTO cities (country_id, name_ru, name_en, lat, lng) VALUES (?, ?, ?, ?, ?)`,
        country.id,
        cleanRu,
        cleanEn,
        Number(parsedLat.toFixed(6)),
        Number(parsedLng.toFixed(6)),
      );
      const created = await dbGet<Record<string, unknown>>(
        `SELECT c.*, co.iso AS country_iso, co.name_ru AS country_name, co.name_en AS country_name_en
         FROM cities c JOIN countries co ON co.id = c.country_id
         WHERE c.id = ?`,
        Number(ins.lastInsertRowid),
      );
      res.status(201).json({item: created});
    }),
  );

  app.get(
    `${apiPrefix}/dictionaries/phone-codes`,
    ah(async (_req, res) => {
      const rows = await dbAll(
        `SELECT pc.*, c.iso AS country_iso, c.name_ru AS country_name, c.name_en AS country_name_en
         FROM phone_codes pc JOIN countries c ON c.id = pc.country_id
         WHERE c.iso IN ('RU', 'BY', 'KZ', 'RS')
         ORDER BY c.name_ru ASC`,
      );
      res.json({items: rows});
    }),
  );

  app.get(
    `${apiPrefix}/dictionaries/plate-formats`,
    ah(async (_req, res) => {
      const rows = await dbAll(
        `SELECT lpf.*, c.iso AS country_iso, c.name_ru AS country_name, c.name_en AS country_name_en
         FROM license_plate_formats lpf JOIN countries c ON c.id = lpf.country_id
         WHERE c.iso IN ('RU', 'BY', 'KZ', 'RS')
         ORDER BY c.name_ru ASC`,
      );
      res.json({items: rows});
    }),
  );

  // ---------------- AUTH ----------------
  app.get(
    `${apiPrefix}/auth/owner-status`,
    ah(async (_req, res) => {
      const ownerExists = await dbGet(
        `SELECT 1 AS ok FROM user_roles WHERE role_code = 'owner' AND scope = 'global' LIMIT 1`,
      );
      const hasPasscode = Boolean(
        (process.env.PORTAL_OWNER_PASSCODE_HASH &&
          process.env.PORTAL_OWNER_PASSCODE_HASH.trim().length > 0) ||
          (process.env.PORTAL_OWNER_PASSCODE &&
            process.env.PORTAL_OWNER_PASSCODE.trim().length > 0),
      );
      res.json({
        ownerClaimed: Boolean(ownerExists),
        envPasscodeConfigured: hasPasscode,
      });
    }),
  );

  app.post(
    `${apiPrefix}/auth/claim-owner`,
    ah(async (req, res) => {
      const {email, fullName, password, passcode} = req.body as {
        email?: string;
        fullName?: string;
        password?: string;
        passcode?: string;
      };

      const envPasscodeHash = (process.env.PORTAL_OWNER_PASSCODE_HASH || '').trim();
      const envPasscode = (process.env.PORTAL_OWNER_PASSCODE || '').trim();
      const ownerExists = await dbGet(
        `SELECT 1 AS ok FROM user_roles WHERE role_code = 'owner' AND scope = 'global' LIMIT 1`,
      );

      if (envPasscodeHash.length > 0) {
        const provided = (passcode || '').trim();
        if (!provided || !verifyPassword(provided, envPasscodeHash)) {
          res.status(403).json({
            code: 'INVALID_OWNER_PASSCODE',
            message: 'Неверный код владельца портала',
          });
          return;
        }
      } else if (envPasscode.length > 0) {
        const provided = (passcode || '').trim();
        const a = Buffer.from(provided);
        const b = Buffer.from(envPasscode);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          res.status(403).json({
            code: 'INVALID_OWNER_PASSCODE',
            message: 'Неверный код владельца портала',
          });
          return;
        }
      } else if (ownerExists) {
        res.status(403).json({
          code: 'OWNER_ALREADY_CLAIMED',
          message: 'Роль владельца портала уже назначена',
        });
        return;
      }

      const cleanEmail = (email || '').trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@') || !password || password.length < 6) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Укажите корректный email и пароль (минимум 6 символов)',
        });
        return;
      }

      let user = await dbGet<{
        id: number;
        email: string;
        full_name: string;
        password_hash: string;
        banned: number;
        is_demo: number;
        token_version: number;
      }>(
        `SELECT id, email, full_name, password_hash, banned, is_demo,
                COALESCE(token_version, 0) AS token_version
         FROM users WHERE email = ?`,
        cleanEmail,
      );

      if (!user) {
        const pwHash = hashPassword(password);
        const r = await dbRun(
          `INSERT INTO users (email, full_name, password_hash, email_verified, pdn_consent)
           VALUES (?, ?, ?, 1, 1)`,
          cleanEmail,
          (fullName || 'Владелец портала').trim(),
          pwHash,
        );
        const uid = Number(r.lastInsertRowid);
        user = {
          id: uid,
          email: cleanEmail,
          full_name: (fullName || 'Владелец портала').trim(),
          password_hash: pwHash,
          banned: 0,
          is_demo: 0,
          token_version: 0,
        };
        await assignUserRole(uid, 'participant', 'global', null);
      } else {
        if (user.is_demo || !verifyPassword(password, user.password_hash)) {
          res.status(401).json({
            code: 'INVALID_CREDENTIALS',
            message: 'Для существующей учётной записи укажите её действующий пароль',
          });
          return;
        }
        if (user.banned) {
          res.status(403).json({
            code: 'USER_BANNED',
            message: 'Учётная запись заблокирована владельцем портала',
          });
          return;
        }
      }

      await assignUserRole(user.id, 'owner', 'global', null);

      const token = issueToken({
        id: user.id,
        email: user.email,
        token_version: user.token_version,
      });
      setSessionCookie(req, res, token);
      const [roles, fullUser] = await Promise.all([
        getAllUserRolesWithScope(user.id),
        dbGet<{two_fa_enabled: number; email_verified: number}>(
          `SELECT two_fa_enabled, email_verified FROM users WHERE id = ?`,
          user.id,
        ),
      ]);
      res.json({
        token,
        roles,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          email_verified: fullUser?.email_verified ?? 1,
          banned: user.banned,
          two_fa_enabled: fullUser?.two_fa_enabled ?? 0,
        },
      });
    }),
  );

  app.get(
    `${apiPrefix}/auth/demo-accounts`,
    ah(async (_req, res) => {
      const users = await dbAll<{id: number; email: string; full_name: string}>(
        `SELECT id, email, full_name FROM users WHERE is_demo = 1 AND banned = 0 ORDER BY id ASC`,
      );
      const enriched = await Promise.all(
        users.map(async (u) => {
          const roles = await getAllUserRolesWithScope(u.id);
          return {...u, ...roles};
        }),
      );
      res.json({items: enriched});
    }),
  );

  app.post(
    `${apiPrefix}/auth/demo-login`,
    ah(async (req, res) => {
      const {userId} = req.body as {userId?: number};
      const user = await dbGet<{
        id: number;
        email: string;
        full_name: string;
        email_verified: number;
        banned: number;
        is_demo: number;
        two_fa_enabled: number;
        two_fa_secret: string | null;
        token_version: number;
      }>(
        `SELECT id, email, full_name, email_verified, banned, is_demo, two_fa_enabled, two_fa_secret,
                COALESCE(token_version, 0) AS token_version
         FROM users WHERE id = ? AND is_demo = 1`,
        Number(userId),
      );

      if (!user) {
        res.status(404).json({
          code: 'DEMO_USER_NOT_FOUND',
          message: 'Демо-профиль не найден',
        });
        return;
      }
      if (user.banned) {
        res.status(403).json({
          code: 'USER_BANNED',
          message: 'Этот аккаунт заблокирован владельцем портала',
        });
        return;
      }
      if (user.two_fa_enabled && user.two_fa_secret) {
        const tempToken = issueTwoFaPendingToken({id: user.id, email: user.email});
        res.json({
          requires2fa: true,
          tempToken,
          userPreview: {email: user.email, full_name: user.full_name},
        });
        return;
      }
      const token = issueToken({
        id: user.id,
        email: user.email,
        token_version: user.token_version,
      });
      setSessionCookie(req, res, token);
      const roles = await getAllUserRolesWithScope(user.id);
      res.json({
        token,
        roles,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          email_verified: user.email_verified,
          banned: user.banned,
          is_demo: user.is_demo,
          two_fa_enabled: user.two_fa_enabled,
        },
      });
    }),
  );

  app.post(
    `${apiPrefix}/auth/register`,
    ah(async (req, res) => {
      const {email, fullName, password, pdnConsent} = req.body as {
        email?: string;
        fullName?: string;
        password?: string;
        pdnConsent?: boolean;
      };

      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanName = (fullName || '').trim();
      if (!cleanEmail || !cleanEmail.includes('@') || !cleanName) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Укажите корректный email и имя',
        });
        return;
      }
      if (!password || password.length < 6) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Пароль должен содержать минимум 6 символов',
        });
        return;
      }
      if (!pdnConsent) {
        res.status(400).json({
          code: 'PDN_CONSENT_REQUIRED',
          message: 'Необходимо согласие на обработку персональных данных',
        });
        return;
      }

      const exists = await dbGet(`SELECT id FROM users WHERE email = ?`, cleanEmail);
      if (exists) {
        res.status(409).json({
          code: 'EMAIL_EXISTS',
          message: 'Пользователь с таким email уже зарегистрирован',
        });
        return;
      }

      const verification = generateEmailVerificationPair();
      const pwHash = hashPassword(password);
      const result = await dbRun(
        `INSERT INTO users (email, full_name, password_hash, email_verified, verification_token, verification_link_hash, verification_expires_at, verification_attempts, pdn_consent)
         VALUES (?, ?, ?, 0, ?, ?, ?, 0, 1)`,
        cleanEmail,
        cleanName,
        pwHash,
        verification.code,
        verification.linkHash,
        verification.expiresAt,
      );
      const userId = Number(result.lastInsertRowid);

      await assignUserRole(userId, 'participant', 'global', null);

      const verifyUrl = `${resolvePublicBaseUrl(req)}/?verify_email=${verification.linkToken}`;
      const verifyMsg = buildEmailVerificationMessage({
        code: verification.code,
        verifyUrl,
        intro: 'Добро пожаловать в PlaceFest! Подтвердите ваш адрес электронной почты.',
      });

      void queueEmailNotification({
        userId,
        recipientEmail: cleanEmail,
        type: 'email_verification',
        subject: 'Подтверждение email в PlaceFest',
        body: verifyMsg.body,
        actionUrl: verifyMsg.actionUrl,
        actionLabel: verifyMsg.actionLabel,
      }).catch((err) => {
        console.error('Background registration email error:', err);
      });

      const token = issueToken({id: userId, email: cleanEmail, token_version: 0});
      setSessionCookie(req, res, token);
      const roles = await getAllUserRolesWithScope(userId);
      res.status(201).json({
        token,
        roles,
        user: {
          id: userId,
          email: cleanEmail,
          full_name: cleanName,
          email_verified: 0,
          banned: 0,
          two_fa_enabled: 0,
        },
      });
    }),
  );

  const LOGIN_MAX_FREE_ATTEMPTS = 3;
  const LOGIN_BASE_COOLDOWN_MINUTES = 5;

  const formatCooldownText = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0 && secs > 0) return `${mins} мин. ${secs} сек.`;
    if (mins > 0) return `${mins} мин.`;
    return `${secs} сек.`;
  };

  async function recordFailedLoginAttempt(cleanEmail: string): Promise<{
    locked: boolean;
    failedAttempts: number;
    lockoutLevel: number;
    cooldownMinutes: number;
    retryAfterSeconds: number;
    lockedUntil: string | null;
    remainingAttempts: number;
  }> {
    if (!cleanEmail) {
      return {
        locked: false,
        failedAttempts: 1,
        lockoutLevel: 0,
        cooldownMinutes: 0,
        retryAfterSeconds: 0,
        lockedUntil: null,
        remainingAttempts: LOGIN_MAX_FREE_ATTEMPTS - 1,
      };
    }
    const existing = await dbGet<{
      failed_attempts: number;
      lockout_level: number;
      locked_until: string | null;
    }>(
      `SELECT failed_attempts, lockout_level, locked_until FROM login_attempts WHERE email = ?`,
      cleanEmail,
    );
    const prevFailed = Number(existing?.failed_attempts ?? 0);
    const prevLevel = Number(existing?.lockout_level ?? 0);
    const nextFailed = prevFailed + 1;

    if (nextFailed < LOGIN_MAX_FREE_ATTEMPTS && prevLevel === 0) {
      await dbRun(
        `INSERT INTO login_attempts (email, failed_attempts, lockout_level, locked_until, updated_at)
         VALUES (?, ?, 0, NULL, datetime('now'))
         ON CONFLICT (email) DO UPDATE SET
           failed_attempts = EXCLUDED.failed_attempts,
           lockout_level = 0,
           locked_until = NULL,
           updated_at = EXCLUDED.updated_at`,
        cleanEmail,
        nextFailed,
      );
      return {
        locked: false,
        failedAttempts: nextFailed,
        lockoutLevel: 0,
        cooldownMinutes: 0,
        retryAfterSeconds: 0,
        lockedUntil: null,
        remainingAttempts: Math.max(0, LOGIN_MAX_FREE_ATTEMPTS - nextFailed),
      };
    }

    const nextLevel = prevLevel + 1;
    const cooldownMinutes = LOGIN_BASE_COOLDOWN_MINUTES * Math.pow(3, nextLevel - 1);
    const retryAfterSeconds = cooldownMinutes * 60;
    const lockedUntil = new Date(Date.now() + retryAfterSeconds * 1000).toISOString();

    await dbRun(
      `INSERT INTO login_attempts (email, failed_attempts, lockout_level, locked_until, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT (email) DO UPDATE SET
         failed_attempts = EXCLUDED.failed_attempts,
         lockout_level = EXCLUDED.lockout_level,
         locked_until = EXCLUDED.locked_until,
         updated_at = EXCLUDED.updated_at`,
      cleanEmail,
      nextFailed,
      nextLevel,
      lockedUntil,
    );

    return {
      locked: true,
      failedAttempts: nextFailed,
      lockoutLevel: nextLevel,
      cooldownMinutes,
      retryAfterSeconds,
      lockedUntil,
      remainingAttempts: 0,
    };
  }

  async function resetLoginAttempts(cleanEmail: string): Promise<void> {
    if (!cleanEmail) return;
    await dbRun(`DELETE FROM login_attempts WHERE email = ?`, cleanEmail);
  }

  app.post(
    `${apiPrefix}/auth/login`,
    ah(async (req, res) => {
      const {email, password} = req.body as {email?: string; password?: string};
      const cleanEmail = (email || '').trim().toLowerCase();

      if (cleanEmail) {
        const attemptRow = await dbGet<{
          failed_attempts: number;
          lockout_level: number;
          locked_until: string | null;
        }>(
          `SELECT failed_attempts, lockout_level, locked_until FROM login_attempts WHERE email = ?`,
          cleanEmail,
        );
        if (attemptRow?.locked_until) {
          const lockedUntilMs = Date.parse(attemptRow.locked_until);
          if (Number.isFinite(lockedUntilMs) && lockedUntilMs > Date.now()) {
            const retryAfterSeconds = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 1000));
            const cooldownMinutes =
              LOGIN_BASE_COOLDOWN_MINUTES * Math.pow(3, Math.max(0, Number(attemptRow.lockout_level) - 1));
            res.setHeader('Retry-After', String(retryAfterSeconds));
            res.status(429).json({
              code: 'ACCOUNT_LOCKED_COOLDOWN',
              message: `Превышено число попыток входа. Повторите через ${formatCooldownText(retryAfterSeconds)} или восстановите пароль через email.`,
              retryAfterSeconds,
              lockedUntil: attemptRow.locked_until,
              cooldownMinutes,
              failedAttempts: Number(attemptRow.failed_attempts),
              lockoutLevel: Number(attemptRow.lockout_level),
            });
            return;
          }
        }
      }

      const user = await dbGet<{
        id: number;
        email: string;
        full_name: string;
        password_hash: string;
        email_verified: number;
        banned: number;
        is_demo: number;
        two_fa_enabled: number;
        two_fa_secret: string | null;
        token_version: number;
      }>(
        `SELECT id, email, full_name, password_hash, email_verified, banned, is_demo,
                two_fa_enabled, two_fa_secret, COALESCE(token_version, 0) AS token_version
         FROM users WHERE email = ?`,
        cleanEmail,
      );

      if (!user || !password || !verifyPassword(password, user.password_hash)) {
        const state = await recordFailedLoginAttempt(cleanEmail);
        if (state.locked) {
          res.setHeader('Retry-After', String(state.retryAfterSeconds));
          res.status(429).json({
            code: 'ACCOUNT_LOCKED_COOLDOWN',
            message: `Слишком много неверных попыток входа. Вход временно ограничен на ${state.cooldownMinutes} мин. Воспользуйтесь восстановлением пароля по email.`,
            retryAfterSeconds: state.retryAfterSeconds,
            lockedUntil: state.lockedUntil,
            cooldownMinutes: state.cooldownMinutes,
            failedAttempts: state.failedAttempts,
            lockoutLevel: state.lockoutLevel,
          });
          return;
        }
        res.status(401).json({
          code: 'INVALID_CREDENTIALS',
          message: `Неверный email или пароль. Осталось попыток до блокировки: ${state.remainingAttempts}`,
          remainingAttempts: state.remainingAttempts,
        });
        return;
      }
      if (user.banned) {
        res.status(403).json({
          code: 'USER_BANNED',
          message: 'Учётная запись заблокирована владельцем портала',
        });
        return;
      }

      if (user.two_fa_enabled && user.two_fa_secret) {
        const tempToken = issueTwoFaPendingToken({id: user.id, email: user.email});
        res.json({
          requires2fa: true,
          tempToken,
          userPreview: {email: user.email, full_name: user.full_name},
        });
        return;
      }

      await resetLoginAttempts(cleanEmail);

      const token = issueToken({
        id: user.id,
        email: user.email,
        token_version: user.token_version,
      });
      setSessionCookie(req, res, token);
      const roles = await getAllUserRolesWithScope(user.id);
      res.json({
        token,
        roles,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          email_verified: user.email_verified,
          banned: user.banned,
          two_fa_enabled: user.two_fa_enabled,
        },
      });
    }),
  );

  app.post(
    `${apiPrefix}/auth/login/2fa`,
    ah(async (req, res) => {
      const {tempToken, code} = req.body as {tempToken?: string; code?: string};
      if (!tempToken || !code) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Введите 6-значный код двухфакторной аутентификации',
        });
        return;
      }
      const pending = verifyTwoFaPendingToken(tempToken);
      if (!pending) {
        res.status(401).json({
          code: 'INVALID_2FA_SESSION',
          message: 'Сессия подтверждения 2FA истекла. Войдите заново.',
        });
        return;
      }
      const user = await dbGet<{
        id: number;
        email: string;
        full_name: string;
        email_verified: number;
        banned: number;
        is_demo: number;
        two_fa_enabled: number;
        two_fa_secret: string | null;
        token_version: number;
      }>(
        `SELECT id, email, full_name, email_verified, banned, is_demo, two_fa_enabled, two_fa_secret,
                COALESCE(token_version, 0) AS token_version
         FROM users WHERE id = ?`,
        pending.sub,
      );
      if (!user || user.banned) {
        res.status(403).json({
          code: 'ACCESS_DENIED',
          message: 'Доступ запрещён',
        });
        return;
      }
      const attemptRow = await dbGet<{
        failed_attempts: number;
        lockout_level: number;
        locked_until: string | null;
      }>(
        `SELECT failed_attempts, lockout_level, locked_until FROM login_attempts WHERE email = ?`,
        user.email,
      );
      if (attemptRow?.locked_until) {
        const lockedUntilMs = Date.parse(attemptRow.locked_until);
        if (Number.isFinite(lockedUntilMs) && lockedUntilMs > Date.now()) {
          const retryAfterSeconds = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 1000));
          const cooldownMinutes =
            LOGIN_BASE_COOLDOWN_MINUTES * Math.pow(3, Math.max(0, Number(attemptRow.lockout_level) - 1));
          res.setHeader('Retry-After', String(retryAfterSeconds));
          res.status(429).json({
            code: 'ACCOUNT_LOCKED_COOLDOWN',
            message: `Превышено число попыток проверки. Повторите через ${formatCooldownText(retryAfterSeconds)} или восстановите пароль через email.`,
            retryAfterSeconds,
            lockedUntil: attemptRow.locked_until,
            cooldownMinutes,
          });
          return;
        }
      }
      if (!user.two_fa_enabled || !user.two_fa_secret || !verifyTotpCode(user.two_fa_secret, code)) {
        const state = await recordFailedLoginAttempt(user.email);
        if (state.locked) {
          res.setHeader('Retry-After', String(state.retryAfterSeconds));
          res.status(429).json({
            code: 'ACCOUNT_LOCKED_COOLDOWN',
            message: `Превышено число попыток 2FA. Повторный вход возможен через ${state.cooldownMinutes} мин.`,
            retryAfterSeconds: state.retryAfterSeconds,
            lockedUntil: state.lockedUntil,
            cooldownMinutes: state.cooldownMinutes,
          });
          return;
        }
        res.status(401).json({
          code: 'INVALID_2FA_CODE',
          message: 'Неверный код двухфакторной аутентификации',
        });
        return;
      }

      await resetLoginAttempts(user.email);

      const token = issueToken({
        id: user.id,
        email: user.email,
        token_version: user.token_version,
      });
      setSessionCookie(req, res, token);
      const roles = await getAllUserRolesWithScope(user.id);
      res.json({
        token,
        roles,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          email_verified: user.email_verified,
          banned: user.banned,
          two_fa_enabled: user.two_fa_enabled,
        },
      });
    }),
  );

  app.post(`${apiPrefix}/auth/logout`, (req, res) => {
    clearSessionCookie(req, res);
    res.json({ok: true});
  });

  app.post(
    `${apiPrefix}/auth/2fa/setup`,
    requireAuth,
    ah(async (req, res) => {
      if (req.authUser!.two_fa_enabled) {
        res.status(409).json({
          code: 'TWO_FA_ALREADY_ENABLED',
          message: 'Двухфакторная защита уже включена. Сначала отключите её в настройках.',
        });
        return;
      }
      const secret = generateTotpSecret();
      await dbRun(`UPDATE users SET two_fa_secret = ? WHERE id = ?`, secret, req.authUser!.id);
      const otpauthUrl = buildOtpAuthUri(req.authUser!.email, secret, 'PlaceFest');
      const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {width: 220, margin: 1});
      res.json({secret, otpauthUrl, qrDataUrl});
    }),
  );

  app.post(
    `${apiPrefix}/auth/2fa/enable`,
    requireAuth,
    ah(async (req, res) => {
      const {code} = req.body as {code?: string};
      const row = await dbGet<{two_fa_secret: string | null}>(
        `SELECT two_fa_secret FROM users WHERE id = ?`,
        req.authUser!.id,
      );
      if (!row?.two_fa_secret) {
        res.status(400).json({
          code: 'TWO_FA_NOT_INITIALIZED',
          message: 'Сначала сгенерируйте ключ настройки 2FA',
        });
        return;
      }
      if (!verifyTotpCode(row.two_fa_secret, code || '')) {
        res.status(400).json({
          code: 'INVALID_2FA_CODE',
          message: 'Неверный 6-значный код из приложения-аутентификатора',
        });
        return;
      }
      await dbRun(`UPDATE users SET two_fa_enabled = 1 WHERE id = ?`, req.authUser!.id);
      res.json({ok: true, two_fa_enabled: 1});
    }),
  );

  app.post(
    `${apiPrefix}/auth/2fa/disable`,
    requireAuth,
    ah(async (req, res) => {
      const {password, code} = req.body as {password?: string; code?: string};
      const row = await dbGet<{
        password_hash: string;
        two_fa_enabled: number;
        two_fa_secret: string | null;
      }>(
        `SELECT password_hash, two_fa_enabled, two_fa_secret FROM users WHERE id = ?`,
        req.authUser!.id,
      );
      if (!row || !password || !verifyPassword(password, row.password_hash)) {
        res.status(401).json({
          code: 'INVALID_PASSWORD',
          message: 'Неверный текущий пароль',
        });
        return;
      }
      if (row.two_fa_enabled && row.two_fa_secret && !verifyTotpCode(row.two_fa_secret, code || '')) {
        res.status(400).json({
          code: 'INVALID_2FA_CODE',
          message: 'Введите корректный 6-значный код 2FA для отключения',
        });
        return;
      }
      await dbRun(
        `UPDATE users SET two_fa_enabled = 0, two_fa_secret = NULL WHERE id = ?`,
        req.authUser!.id,
      );
      res.json({ok: true, two_fa_enabled: 0});
    }),
  );

  app.post(
    `${apiPrefix}/auth/verify-email`,
    requireAuth,
    ah(async (req, res) => {
      const {code} = req.body as {code?: string};
      const row = await dbGet<{
        email_verified: number;
        verification_token: string | null;
        verification_expires_at: string | null;
        verification_attempts: number;
      }>(
        `SELECT email_verified, verification_token, verification_expires_at, verification_attempts
         FROM users WHERE id = ?`,
        req.authUser!.id,
      );

      if (!row) {
        res.status(404).json({code: 'USER_NOT_FOUND', message: 'Пользователь не найден'});
        return;
      }
      if (row.email_verified) {
        res.json({ok: true, email_verified: 1});
        return;
      }

      const cleanCode = String(code || '').trim();
      if (!/^\d{6}$/.test(cleanCode)) {
        res.status(400).json({
          code: 'INVALID_VERIFICATION_CODE',
          message: 'Введите 6-значный цифровой код подтверждения',
        });
        return;
      }

      if (!row.verification_token) {
        res.status(400).json({
          code: 'VERIFICATION_CODE_MISSING',
          message: 'Код подтверждения не найден. Запросите новое письмо.',
        });
        return;
      }

      if (
        row.verification_expires_at &&
        new Date(row.verification_expires_at).getTime() < Date.now()
      ) {
        res.status(400).json({
          code: 'VERIFICATION_CODE_EXPIRED',
          message: 'Срок действия кода истёк. Запросите новое письмо с кодом и ссылкой.',
        });
        return;
      }

      const attempts = Number(row.verification_attempts || 0);
      if (attempts >= EMAIL_VERIFY_MAX_ATTEMPTS) {
        res.status(429).json({
          code: 'TOO_MANY_ATTEMPTS',
          message: 'Превышено число попыток. Запросите новый код подтверждения.',
        });
        return;
      }

      if (!safeTimingEquals(row.verification_token, cleanCode)) {
        const nextAttempts = attempts + 1;
        await dbRun(
          `UPDATE users SET verification_attempts = ? WHERE id = ?`,
          nextAttempts,
          req.authUser!.id,
        );
        const remaining = Math.max(0, EMAIL_VERIFY_MAX_ATTEMPTS - nextAttempts);
        res.status(400).json({
          code: 'INVALID_VERIFICATION_CODE',
          message:
            remaining > 0
              ? `Неверный код подтверждения. Осталось попыток: ${remaining}`
              : 'Превышено число попыток. Запросите новый код подтверждения.',
        });
        return;
      }

      await dbRun(
        `UPDATE users
         SET email_verified = 1,
             verification_token = NULL,
             verification_link_hash = NULL,
             verification_expires_at = NULL,
             verification_attempts = 0
         WHERE id = ?`,
        req.authUser!.id,
      );
      res.json({ok: true, email_verified: 1});
    }),
  );

  app.post(
    `${apiPrefix}/auth/verify-email/resend`,
    requireAuth,
    ah(async (req, res) => {
      const user = await dbGet<{
        id: number;
        email: string;
        email_verified: number;
        verification_expires_at: string | null;
      }>(
        `SELECT id, email, email_verified, verification_expires_at FROM users WHERE id = ?`,
        req.authUser!.id,
      );
      if (!user) {
        res.status(404).json({code: 'USER_NOT_FOUND', message: 'Пользователь не найден'});
        return;
      }
      if (user.email_verified) {
        res.json({ok: true, alreadyVerified: true, email_verified: 1});
        return;
      }

      if (user.verification_expires_at) {
        const createdAtMs = new Date(user.verification_expires_at).getTime() - EMAIL_VERIFY_TTL_MS;
        const elapsedSec = Math.floor((Date.now() - createdAtMs) / 1000);
        if (elapsedSec >= 0 && elapsedSec < EMAIL_VERIFY_RESEND_COOLDOWN_SEC) {
          const waitSec = EMAIL_VERIFY_RESEND_COOLDOWN_SEC - elapsedSec;
          res.status(429).json({
            code: 'COOLDOWN_ACTIVE',
            cooldownSeconds: waitSec,
            message: `Повторная отправка будет доступна через ${waitSec} сек.`,
          });
          return;
        }
      }

      const verification = generateEmailVerificationPair();
      await dbRun(
        `UPDATE users
         SET verification_token = ?,
             verification_link_hash = ?,
             verification_expires_at = ?,
             verification_attempts = 0
         WHERE id = ?`,
        verification.code,
        verification.linkHash,
        verification.expiresAt,
        user.id,
      );

      const verifyUrl = `${resolvePublicBaseUrl(req)}/?verify_email=${verification.linkToken}`;
      const verifyMsg = buildEmailVerificationMessage({
        code: verification.code,
        verifyUrl,
        intro: 'Новые данные для подтверждения вашего email в PlaceFest.',
      });

      const sent = await queueEmailNotification({
        userId: user.id,
        recipientEmail: user.email,
        type: 'email_verification',
        subject: 'Подтверждение email в PlaceFest',
        body: verifyMsg.body,
        actionUrl: verifyMsg.actionUrl,
        actionLabel: verifyMsg.actionLabel,
      });

      res.json({
        ok: true,
        sent,
        deliveryMethod: sent ? 'smtp' : 'inbox',
        cooldownSeconds: EMAIL_VERIFY_RESEND_COOLDOWN_SEC,
      });
    }),
  );

  app.post(
    `${apiPrefix}/auth/verify-email/link`,
    ah(async (req, res) => {
      const {token} = req.body as {token?: string};
      const cleanToken = String(token || '').trim();
      if (!/^[a-f0-9]{64}$/i.test(cleanToken)) {
        res.status(400).json({
          code: 'INVALID_VERIFICATION_LINK',
          message: 'Некорректная ссылка подтверждения email',
        });
        return;
      }

      const tokenHash = hashEmailVerifyLinkToken(cleanToken.toLowerCase());
      const row = await dbGet<{
        id: number;
        email: string;
        email_verified: number;
        verification_link_hash: string | null;
        verification_expires_at: string | null;
      }>(
        `SELECT id, email, email_verified, verification_link_hash, verification_expires_at
         FROM users WHERE verification_link_hash = ?`,
        tokenHash,
      );

      if (
        !row ||
        !row.verification_link_hash ||
        !safeTimingEquals(row.verification_link_hash, tokenHash)
      ) {
        res.status(400).json({
          code: 'INVALID_VERIFICATION_LINK',
          message: 'Ссылка подтверждения недействительна или уже использована',
        });
        return;
      }

      if (
        row.verification_expires_at &&
        new Date(row.verification_expires_at).getTime() < Date.now()
      ) {
        res.status(400).json({
          code: 'VERIFICATION_LINK_EXPIRED',
          message: 'Срок действия ссылки истёк. Запросите новое письмо в личном кабинете.',
        });
        return;
      }

      await dbRun(
        `UPDATE users
         SET email_verified = 1,
             verification_token = NULL,
             verification_link_hash = NULL,
             verification_expires_at = NULL,
             verification_attempts = 0
         WHERE id = ?`,
        row.id,
      );

      res.json({ok: true, email_verified: 1, email: row.email});
    }),
  );

  const emailCheckRateMap = new Map<string, {count: number; resetAt: number}>();
  const EMAIL_CHECK_WINDOW_MS = 60_000;
  const EMAIL_CHECK_MAX_PER_WINDOW = 15;

  app.post(
    `${apiPrefix}/auth/check-email`,
    ah(async (req, res) => {
      const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
      const now = Date.now();
      const entry = emailCheckRateMap.get(clientIp);
      if (!entry || entry.resetAt <= now) {
        if (emailCheckRateMap.size >= 500) {
          const oldestKey = emailCheckRateMap.keys().next().value;
          if (oldestKey) emailCheckRateMap.delete(oldestKey);
        }
        emailCheckRateMap.set(clientIp, {count: 1, resetAt: now + EMAIL_CHECK_WINDOW_MS});
      } else {
        if (entry.count >= EMAIL_CHECK_MAX_PER_WINDOW) {
          res.status(429).json({
            code: 'RATE_LIMIT',
            message: 'Слишком много проверок. Попробуйте через минуту.',
          });
          return;
        }
        entry.count += 1;
      }

      const {email} = req.body as {email?: string};
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!isValidSimpleEmail(cleanEmail)) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Укажите корректный email',
        });
        return;
      }

      const row = await dbGet<{id: number}>(
        `SELECT id FROM users WHERE email = ?`,
        cleanEmail,
      );
      res.json({exists: Boolean(row)});
    }),
  );

  const hashResetOtp = (code: string): string =>
    crypto.createHash('sha256').update(code.trim().toUpperCase()).digest('hex');

  app.post(
    `${apiPrefix}/auth/password-reset`,
    ah(async (req, res) => {
      const {email} = req.body as {email?: string};
      const cleanEmail = (email || '').trim().toLowerCase();
      const emailConfigured = isSmtpConfigured();
      const genericMessage = emailConfigured
        ? 'Если аккаунт с таким email зарегистрирован, 6-значный код восстановления отправлен на вашу почту (действует 30 минут).'
        : 'Почтовый сервис сейчас не подключён. Код сохранён в журнале уведомлений; администратор может подключить бесплатный Brevo или Resend в настройках сервера.';

      if (!cleanEmail || !cleanEmail.includes('@')) {
        res.json({
          ok: true,
          deliveryMethod: emailConfigured ? 'smtp' : 'inbox',
          emailProvider: getActiveEmailProvider(),
          message: genericMessage,
        });
        return;
      }

      const user = await dbGet<{
        id: number;
        email: string;
        reset_expires_at: string | null;
      }>(
        `SELECT id, email, reset_expires_at FROM users WHERE email = ?`,
        cleanEmail,
      );

      if (!user) {
        res.json({
          ok: true,
          deliveryMethod: emailConfigured ? 'smtp' : 'inbox',
          emailProvider: getActiveEmailProvider(),
          message: genericMessage,
        });
        return;
      }

      if (user.reset_expires_at) {
        const createdAtMs = new Date(user.reset_expires_at).getTime() - 30 * 60_000;
        const elapsedSec = Math.floor((Date.now() - createdAtMs) / 1000);
        if (elapsedSec >= 0 && elapsedSec < 45) {
          res.json({
            ok: true,
            deliveryMethod: emailConfigured ? 'smtp' : 'inbox',
            emailProvider: getActiveEmailProvider(),
            cooldownSeconds: 45 - elapsedSec,
            message: genericMessage,
          });
          return;
        }
      }

      const resetCode = String(crypto.randomInt(100000, 1000000));
      const resetHash = hashResetOtp(resetCode);
      const expires = new Date(Date.now() + 30 * 60_000).toISOString();
      await dbRun(
        `UPDATE users SET reset_token = ?, reset_expires_at = ?, reset_attempts = 0 WHERE id = ?`,
        resetHash,
        expires,
        user.id,
      );

      void queueEmailNotification({
        userId: user.id,
        recipientEmail: user.email,
        type: 'password_reset',
        subject: 'Код для сброса пароля — PlaceFest',
        body: `Ваш 6-значный код для подтверждения сброса пароля в PlaceFest: ${resetCode}\n\nКод действует 30 минут. Введите его на экране восстановления, чтобы перейти к смене пароля.\nЕсли вы не запрашивали сброс пароля, просто проигнорируйте это письмо.`,
      }).catch((err) => {
        console.error('Background password-reset email error:', err);
      });

      res.json({
        ok: true,
        deliveryMethod: emailConfigured ? 'smtp' : 'inbox',
        emailProvider: getActiveEmailProvider(),
        cooldownSeconds: 45,
        message: genericMessage,
      });
    }),
  );

  app.post(
    `${apiPrefix}/auth/password-reset/verify`,
    ah(async (req, res) => {
      const {email, code} = req.body as {email?: string; code?: string};
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanCode = (code || '').trim();
      if (!cleanEmail || !cleanCode) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Укажите email и код подтверждения из письма',
        });
        return;
      }

      const user = await dbGet<{
        id: number;
        email: string;
        reset_token: string | null;
        reset_expires_at: string | null;
        reset_attempts: number;
        token_version: number;
      }>(
        `SELECT id, email, reset_token, reset_expires_at,
                COALESCE(reset_attempts, 0) AS reset_attempts,
                COALESCE(token_version, 0) AS token_version
         FROM users WHERE email = ?`,
        cleanEmail,
      );

      if (
        !user ||
        !user.reset_token ||
        (user.reset_expires_at && user.reset_expires_at < new Date().toISOString())
      ) {
        res.status(400).json({
          code: 'INVALID_RESET_CODE',
          message: 'Код восстановления недействителен или истёк. Запросите новый код.',
        });
        return;
      }

      const candidateHash = hashResetOtp(cleanCode);
      const isLegacyMatch =
        user.reset_token.length <= 16 &&
        safeTimingEquals(user.reset_token, cleanCode.toUpperCase());
      const isHashMatch =
        user.reset_token.length === 64 &&
        safeTimingEquals(user.reset_token, candidateHash);

      if (!isHashMatch && !isLegacyMatch) {
        const nextAttempts = Number(user.reset_attempts || 0) + 1;
        if (nextAttempts >= 5) {
          await dbRun(
            `UPDATE users SET reset_token = NULL, reset_expires_at = NULL, reset_attempts = 0 WHERE id = ?`,
            user.id,
          );
          res.status(429).json({
            code: 'RESET_ATTEMPTS_EXCEEDED',
            message: 'Превышено число неверных попыток ввода кода. Запросите новый код по email.',
          });
          return;
        }
        await dbRun(
          `UPDATE users SET reset_attempts = ? WHERE id = ?`,
          nextAttempts,
          user.id,
        );
        res.status(400).json({
          code: 'INVALID_RESET_CODE',
          message: 'Неверный код подтверждения из письма',
        });
        return;
      }

      await dbRun(`UPDATE users SET reset_attempts = 0 WHERE id = ?`, user.id);
      const resetProofToken = issuePasswordResetProofToken({
        id: user.id,
        email: user.email,
        token_version: user.token_version,
      });

      res.json({
        ok: true,
        resetProofToken,
        message: 'Код подтверждён. Теперь задайте новый пароль.',
      });
    }),
  );

  app.post(
    `${apiPrefix}/auth/password-reset/confirm`,
    ah(async (req, res) => {
      const {email, code, resetProofToken, newPassword} = req.body as {
        email?: string;
        code?: string;
        resetProofToken?: string;
        newPassword?: string;
      };
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!newPassword || newPassword.length < 6) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Новый пароль должен содержать минимум 6 символов',
        });
        return;
      }
      const user = await dbGet<{
        id: number;
        email: string;
        reset_token: string | null;
        reset_expires_at: string | null;
        reset_attempts: number;
        token_version: number;
      }>(
        `SELECT id, email, reset_token, reset_expires_at,
                COALESCE(reset_attempts, 0) AS reset_attempts,
                COALESCE(token_version, 0) AS token_version
         FROM users WHERE email = ?`,
        cleanEmail,
      );

      if (
        !user ||
        !user.reset_token ||
        (user.reset_expires_at && user.reset_expires_at < new Date().toISOString())
      ) {
        res.status(400).json({
          code: 'INVALID_RESET_CODE',
          message: 'Код восстановления недействителен или истёк',
        });
        return;
      }

      if (resetProofToken && typeof resetProofToken === 'string') {
        const proof = verifyPasswordResetProofToken(resetProofToken);
        if (
          !proof ||
          proof.sub !== user.id ||
          proof.email !== user.email ||
          Number(proof.tv ?? 0) !== Number(user.token_version ?? 0)
        ) {
          res.status(400).json({
            code: 'INVALID_RESET_CODE',
            message: 'Подтверждение кода истекло. Проверьте код заново.',
          });
          return;
        }
      } else {
        const cleanCode = (code || '').trim();
        if (!cleanCode) {
          res.status(400).json({
            code: 'VALIDATION_ERROR',
            message: 'Сначала подтвердите 6-значный код из письма',
          });
          return;
        }
        const candidateHash = hashResetOtp(cleanCode);
        const isLegacyMatch =
          user.reset_token.length <= 16 &&
          safeTimingEquals(user.reset_token, cleanCode.toUpperCase());
        const isHashMatch =
          user.reset_token.length === 64 &&
          safeTimingEquals(user.reset_token, candidateHash);

        if (!isHashMatch && !isLegacyMatch) {
          const nextAttempts = Number(user.reset_attempts || 0) + 1;
          if (nextAttempts >= 5) {
            await dbRun(
              `UPDATE users SET reset_token = NULL, reset_expires_at = NULL, reset_attempts = 0 WHERE id = ?`,
              user.id,
            );
            res.status(429).json({
              code: 'RESET_ATTEMPTS_EXCEEDED',
              message: 'Превышено число неверных попыток ввода кода. Запросите новый код по email.',
            });
            return;
          }
          await dbRun(
            `UPDATE users SET reset_attempts = ? WHERE id = ?`,
            nextAttempts,
            user.id,
          );
          res.status(400).json({
            code: 'INVALID_RESET_CODE',
            message: 'Неверный код восстановления из письма',
          });
          return;
        }
      }

      await dbRun(
        `UPDATE users
         SET password_hash = ?, reset_token = NULL, reset_expires_at = NULL, reset_attempts = 0,
             token_version = COALESCE(token_version, 0) + 1
         WHERE id = ?`,
        hashPassword(newPassword),
        user.id,
      );
      await resetLoginAttempts(user.email);
      clearSessionCookie(req, res);
      res.json({ok: true, message: 'Пароль обновлён. Ограничения на вход сброшены.'});
    }),
  );

  app.post(
    `${apiPrefix}/auth/change-password`,
    requireAuth,
    ah(async (req, res) => {
      const authUser = req.authUser!;
      if (authUser.is_demo) {
        res.status(403).json({
          code: 'DEMO_PASSWORD_LOCKED',
          message: 'Для демонстрационного профиля смена пароля отключена',
        });
        return;
      }

      const {currentPassword, newPassword} = req.body as {
        currentPassword?: string;
        newPassword?: string;
      };

      if (!currentPassword || typeof currentPassword !== 'string') {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Введите текущий пароль',
        });
        return;
      }

      if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Новый пароль должен содержать минимум 6 символов',
        });
        return;
      }

      if (newPassword === currentPassword) {
        res.status(400).json({
          code: 'PASSWORD_UNCHANGED',
          message: 'Новый пароль должен отличаться от текущего',
        });
        return;
      }

      const row = await dbGet<{
        id: number;
        email: string;
        password_hash: string;
        token_version: number;
      }>(
        `SELECT id, email, password_hash, COALESCE(token_version, 0) AS token_version
         FROM users WHERE id = ?`,
        authUser.id,
      );

      if (!row || !verifyPassword(currentPassword, row.password_hash)) {
        res.status(401).json({
          code: 'INVALID_PASSWORD',
          message: 'Неверный текущий пароль',
        });
        return;
      }

      const nextHash = hashPassword(newPassword);
      const nextTokenVersion = Number(row.token_version ?? 0) + 1;
      await dbRun(
        `UPDATE users
         SET password_hash = ?, reset_token = NULL, reset_expires_at = NULL, reset_attempts = 0,
             token_version = ?
         WHERE id = ?`,
        nextHash,
        nextTokenVersion,
        row.id,
      );
      await resetLoginAttempts(row.email);

      await dbRun(
        `INSERT INTO audit_logs (event_id, entity, entity_id, user_id, action, old_value, new_value)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        null,
        'user',
        row.id,
        row.id,
        'password_changed',
        null,
        JSON.stringify({changed: true}),
      );

      const nextToken = issueToken({
        id: row.id,
        email: row.email,
        token_version: nextTokenVersion,
      });
      setSessionCookie(req, res, nextToken);
      res.json({
        ok: true,
        token: nextToken,
        message: 'Пароль успешно изменён',
      });
    }),
  );

  // ---------------- USERS ----------------
  app.get(
    `${apiPrefix}/users/me`,
    requireAuth,
    ah(async (req, res) => {
      const [roles, notifications] = await Promise.all([
        getAllUserRolesWithScope(req.authUser!.id),
        dbAll(
          `SELECT * FROM notifications WHERE user_id = ? OR recipient_email = ? ORDER BY sent_at DESC LIMIT 30`,
          req.authUser!.id,
          req.authUser!.email,
        ),
      ]);
      res.json({
        user: req.authUser,
        ...roles,
        notifications,
      });
    }),
  );

  app.patch(
    `${apiPrefix}/users/me`,
    requireAuth,
    ah(async (req, res) => {
      const {fullName} = req.body as {fullName?: string};
      if (!fullName || !fullName.trim()) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Имя не может быть пустым'});
        return;
      }
      await dbRun(
        `UPDATE users SET full_name = ? WHERE id = ?`,
        fullName.trim(),
        req.authUser!.id,
      );
      res.json({ok: true, full_name: fullName.trim()});
    }),
  );

  app.get(
    `${apiPrefix}/users/me/roles`,
    requireAuth,
    ah(async (req, res) => {
      res.json(await getAllUserRolesWithScope(req.authUser!.id));
    }),
  );

  app.get(
    `${apiPrefix}/users/me/applications`,
    requireAuth,
    ah(async (req, res) => {
      const apps = await dbAll(
        `SELECT a.*, e.title AS event_title, e.format AS event_format,
                e.status AS event_status, e.cancel_reason AS event_cancel_reason,
                e.start_date, e.application_deadline, e.team_limit,
                c.name_ru AS city_name, c.name_en AS city_name_en,
                co.name_ru AS country_name, co.name_en AS country_name_en,
                st.title AS stage_title, st.status AS stage_status, st.cancel_reason AS stage_cancel_reason,
                st.start_date AS stage_start_date,
                st.start_time AS stage_start_time, st.venue_address AS stage_venue_address
         FROM applications a
         JOIN events e ON e.id = a.event_id
         JOIN cities c ON c.id = e.city_id
         JOIN countries co ON co.id = e.country_id
         LEFT JOIN stages st ON st.id = a.stage_id
         WHERE a.user_id = ?
         ORDER BY a.created_at DESC`,
        req.authUser!.id,
      );
      res.json({items: apps});
    }),
  );

  app.get(
    `${apiPrefix}/users/me/teams`,
    requireAuth,
    ah(async (req, res) => {
      const userId = req.authUser!.id;
      const myTeams = await dbAll<{
        id: number;
        event_id: number;
        name: string;
        captain_user_id: number;
      }>(
        `SELECT DISTINCT t.id, t.event_id, t.name, t.captain_user_id, t.created_at
         FROM teams t
         JOIN team_members tm ON tm.team_id = t.id
         WHERE tm.user_id = ?
         ORDER BY t.created_at DESC`,
        userId,
      );

      if (myTeams.length === 0) {
        res.json({items: []});
        return;
      }

      const teamIds = myTeams.map((t) => t.id);
      const placeholders = teamIds.map(() => '?').join(',');
      const captainTeamIds = myTeams
        .filter((t) => t.captain_user_id === userId)
        .map((t) => t.id);

      const [memberRows, inviteRows] = await Promise.all([
        dbAll<{
          id: number;
          team_id: number;
          user_id: number;
          source: string;
          joined_at: string;
          full_name: string;
          email: string;
        }>(
          `SELECT tm.id, tm.team_id, tm.user_id, tm.source, tm.joined_at, u.full_name, u.email
           FROM team_members tm
           JOIN users u ON u.id = tm.user_id
           WHERE tm.team_id IN (${placeholders})
           ORDER BY tm.joined_at ASC`,
          ...teamIds,
        ),
        captainTeamIds.length > 0
          ? dbAll<{
              id: number;
              team_id: number;
              token: string;
              expires_at: string;
              usage_limit: number;
              used_count: number;
              created_at: string;
            }>(
              `SELECT id, team_id, token, expires_at, usage_limit, used_count, created_at
               FROM invites
               WHERE team_id IN (${captainTeamIds.map(() => '?').join(',')})
               ORDER BY created_at DESC`,
              ...captainTeamIds,
            )
          : Promise.resolve([]),
      ]);

      const membersByTeam = new Map<number, typeof memberRows>();
      for (const m of memberRows) {
        const list = membersByTeam.get(m.team_id) ?? [];
        list.push(m);
        membersByTeam.set(m.team_id, list);
      }

      const invitesByTeam = new Map<number, typeof inviteRows>();
      for (const inv of inviteRows) {
        const list = invitesByTeam.get(inv.team_id) ?? [];
        list.push(inv);
        invitesByTeam.set(inv.team_id, list);
      }

      res.json({
        items: myTeams.map((team) => ({
          team,
          members: membersByTeam.get(team.id) ?? [],
          invites: invitesByTeam.get(team.id) ?? [],
        })),
      });
    }),
  );

  // ---------------- EVENTS & CATALOG ----------------
  app.get(
    `${apiPrefix}/events`,
    optionalAuth,
    ah(async (req, res) => {
      const countryId = req.query.country_id ? Number(req.query.country_id) : null;
      const cityId = req.query.city_id ? Number(req.query.city_id) : null;
      const format = req.query.format ? String(req.query.format) : null;
      const search = req.query.q ? String(req.query.q).trim().toLowerCase() : null;
      const wantsMine = req.query.mine === '1';
      const wantsAll = req.query.include_all === '1';

      // Fast cached path for public catalog requests
      if (!wantsMine && !wantsAll) {
        let publishedRows = getCached<Array<Record<string, unknown>>>('catalog:published:all');
        if (!publishedRows) {
          const [rawRows, stageRows] = await Promise.all([
            dbAll<Record<string, unknown>>(
              `SELECT e.*, co.name_ru AS country_name, co.name_en AS country_name_en, co.iso AS country_iso,
                      ci.name_ru AS city_name, ci.name_en AS city_name_en,
                      COALESCE(e.venue_lat, ci.lat) AS lat,
                      COALESCE(e.venue_lng, ci.lng) AS lng,
                      u.full_name AS organizer_name,
                      (SELECT COUNT(*) FROM applications a WHERE a.event_id = e.id AND a.status IN ('submitted','accepted')) AS applications_count,
                      (SELECT COUNT(*) FROM stages s WHERE s.event_id = e.id AND s.status != 'cancelled') AS stages_count
               FROM events e
               JOIN countries co ON co.id = e.country_id
               JOIN cities ci ON ci.id = e.city_id
               JOIN users u ON u.id = e.owner_id
               WHERE e.status = 'published'
               ORDER BY e.start_date ASC`,
            ),
            dbAll<{
              id: number;
              event_id: number;
              stage_order: number;
              title: string;
              status: string;
              start_date: string | null;
              end_date: string | null;
              start_time: string | null;
              end_time: string | null;
              registration_start_date: string | null;
              application_deadline: string | null;
              registration_override: string | null;
              venue_address: string | null;
              venue_lat: number | null;
              venue_lng: number | null;
              metric_type: string;
              judges_count: number;
              description: string | null;
              published_at: string | null;
            }>(
              `SELECT s.*
               FROM stages s
               JOIN events e ON e.id = s.event_id
               WHERE e.status = 'published'
               ORDER BY s.event_id ASC, s.stage_order ASC, s.id ASC`,
            ),
          ]);

          const stagesByEvent = new Map<number, typeof stageRows>();
          for (const st of stageRows) {
            const evId = Number(st.event_id);
            const list = stagesByEvent.get(evId) ?? [];
            list.push(st);
            stagesByEvent.set(evId, list);
          }

          publishedRows = rawRows.map((rawEv) => {
            const evStages = stagesByEvent.get(Number(rawEv.id)) ?? [];
            return {
              ...rawEv,
              applications_count: Number(rawEv.applications_count ?? 0),
              stages_count: Number(rawEv.stages_count ?? evStages.length),
              nearest_stage: pickNearestStage(evStages, rawEv as Record<string, string | null>),
            };
          });
          setCached('catalog:published:all', publishedRows, 30_000);
        }

        const filtered = publishedRows.filter((ev) => {
          if (countryId && Number(ev.country_id) !== countryId) return false;
          if (cityId && Number(ev.city_id) !== cityId) return false;
          if (format && format !== 'all' && String(ev.format) !== format) return false;
          if (search) {
            const ns = ev.nearest_stage as {title?: string; venue_address?: string} | null | undefined;
            const hay = `${ev.title} ${ev.description} ${ev.city_name} ${ev.city_name_en || ''} ${ev.country_name} ${ev.country_name_en || ''} ${ns?.title || ''} ${ns?.venue_address || ''}`.toLowerCase();
            if (!hay.includes(search)) return false;
          }
          return true;
        });

        res.json({items: filtered});
        return;
      }

      const wantsManage = req.query.manage === '1';

      const batchAccess = req.authUser ? await getUserAccessBatch(req.authUser.id) : null;
      const owner = Boolean(batchAccess?.isOwner);
      const includeAll = wantsAll && owner;

      const rows = await dbAll<Record<string, unknown>>(
        `SELECT e.*, co.name_ru AS country_name, co.name_en AS country_name_en, co.iso AS country_iso,
                ci.name_ru AS city_name, ci.name_en AS city_name_en,
                COALESCE(e.venue_lat, ci.lat) AS lat,
                COALESCE(e.venue_lng, ci.lng) AS lng,
                u.full_name AS organizer_name,
                (SELECT COUNT(*) FROM applications a WHERE a.event_id = e.id AND a.status IN ('submitted','accepted')) AS applications_count,
                (SELECT COUNT(*) FROM stages s WHERE s.event_id = e.id AND s.status != 'cancelled') AS stages_count
         FROM events e
         JOIN countries co ON co.id = e.country_id
         JOIN cities ci ON ci.id = e.city_id
         JOIN users u ON u.id = e.owner_id
         ORDER BY e.start_date ASC`,
      );

      const allStageRows =
        rows.length > 0
          ? await dbAll<{
              id: number;
              event_id: number;
              stage_order: number;
              title: string;
              status: string;
              start_date: string | null;
              end_date: string | null;
              start_time: string | null;
              end_time: string | null;
              registration_start_date: string | null;
              application_deadline: string | null;
              registration_override: string | null;
              venue_address: string | null;
              venue_lat: number | null;
              venue_lng: number | null;
              metric_type: string;
              judges_count: number;
              description: string | null;
              published_at: string | null;
            }>(`SELECT * FROM stages ORDER BY event_id ASC, stage_order ASC, id ASC`)
          : [];
      const stagesByEvent = new Map<number, typeof allStageRows>();
      for (const st of allStageRows) {
        const evId = Number(st.event_id);
        const list = stagesByEvent.get(evId) ?? [];
        list.push(st);
        stagesByEvent.set(evId, list);
      }

      const filtered: Array<Record<string, unknown>> = [];
      for (const rawEv of rows) {
        const evId = Number(rawEv.id);
        const evStages = stagesByEvent.get(evId) ?? [];
        const nearestStage = pickNearestStage(evStages, rawEv as Record<string, string | null>);
        const ev: Record<string, unknown> = {
          ...rawEv,
          applications_count: Number(rawEv.applications_count ?? 0),
          stages_count: Number(rawEv.stages_count ?? evStages.filter((s) => s.status !== 'cancelled').length),
          nearest_stage: nearestStage,
        };
        const evStaffSet = batchAccess?.eventRolesMap.get(evId);
        const canManageEv = Boolean(
          batchAccess &&
            req.authUser &&
            (owner ||
              Number(rawEv.owner_id) === req.authUser.id ||
              evStaffSet?.has('event_admin') ||
              evStaffSet?.has('organizer')),
        );
        const canObserveEv = Boolean(
          batchAccess &&
            req.authUser &&
            (canManageEv || evStaffSet?.has('judge') || evStaffSet?.has('observer')),
        );
        const matchesMine = wantsManage ? canManageEv : canObserveEv;

        const status = String(ev.status);
        if (!includeAll && status !== 'published') {
          if (!(wantsMine && matchesMine)) continue;
        }
        if (countryId && Number(ev.country_id) !== countryId) continue;
        if (cityId && Number(ev.city_id) !== cityId) continue;
        if (format && format !== 'all' && String(ev.format) !== format) continue;
        if (search) {
          const hay = `${ev.title} ${ev.description} ${ev.city_name} ${ev.city_name_en || ''} ${ev.country_name} ${ev.country_name_en || ''} ${nearestStage?.title || ''} ${nearestStage?.venue_address || ''}`.toLowerCase();
          if (!hay.includes(search)) continue;
        }
        if (wantsMine && (!req.authUser || !matchesMine)) continue;
        filtered.push(ev);
      }

      res.json({items: filtered});
    }),
  );

  app.get(
    `${apiPrefix}/events/:id`,
    optionalAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const cacheKey = `event:${eventId}:detail`;
      let core = getCached<{
        event: Record<string, unknown>;
        stages: unknown[];
        fields: unknown[];
        teams: unknown[];
      }>(cacheKey);

      const authUserId = req.authUser?.id;
      const [access, myApplication] = await Promise.all([
        getEffectiveEventAccess(authUserId, eventId),
        authUserId
          ? dbGet(
              `SELECT a.*, st.title AS stage_title, st.start_date AS stage_start_date,
                      st.start_time AS stage_start_time, st.venue_address AS stage_venue_address
               FROM applications a
               LEFT JOIN stages st ON st.id = a.stage_id
               WHERE a.event_id = ? AND a.user_id = ?`,
              eventId,
              authUserId,
            ).then((row) => row ?? null)
          : Promise.resolve(null),
      ]);

      if (!core) {
        const event = await dbGet<Record<string, unknown>>(
          `SELECT e.*, co.name_ru AS country_name, co.name_en AS country_name_en, co.iso AS country_iso,
                  ci.name_ru AS city_name, ci.name_en AS city_name_en,
                  COALESCE(e.venue_lat, ci.lat) AS lat,
                  COALESCE(e.venue_lng, ci.lng) AS lng,
                  u.full_name AS organizer_name
           FROM events e
           JOIN countries co ON co.id = e.country_id
           JOIN cities ci ON ci.id = e.city_id
           JOIN users u ON u.id = e.owner_id
           WHERE e.id = ?`,
          eventId,
        );

        if (!event) {
          res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
          return;
        }

        const canSeeCancelledAsApplicant = event.status === 'cancelled' && Boolean(myApplication);
        if (event.status !== 'published' && !access.canObserve && !canSeeCancelledAsApplicant) {
          res.status(404).json({code: 'EVENT_HIDDEN', message: 'Мероприятие скрыто или не опубликовано'});
          return;
        }

        const [stages, fields, rawTeams] = await Promise.all([
          dbAll<{
            id: number;
            event_id: number;
            stage_order: number;
            title: string;
            status: string;
            start_date: string | null;
            end_date: string | null;
            start_time: string | null;
            end_time: string | null;
            registration_start_date: string | null;
            application_deadline: string | null;
            registration_override: string | null;
            venue_address: string | null;
            venue_lat: number | null;
            venue_lng: number | null;
            cancel_reason: string | null;
            cancelled_at: string | null;
            metric_type: string;
            judges_count: number;
            description: string | null;
            published_at: string | null;
          }>(`SELECT * FROM stages WHERE event_id = ? ORDER BY stage_order ASC, id ASC`, eventId),
          dbAll(
            `SELECT * FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
            eventId,
          ),
          dbAll<Record<string, unknown>>(
            `SELECT t.*, u.full_name AS captain_name,
                    (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) AS members_count
             FROM teams t
             JOIN users u ON u.id = t.captain_user_id
             WHERE t.event_id = ?
             ORDER BY t.created_at ASC`,
            eventId,
          ),
        ]);

        const teams = rawTeams.map((t) => ({
          ...t,
          members_count: Number(t.members_count ?? 0),
        }));

        const enrichedEvent = {
          ...event,
          stages_count: stages.filter((s) => s.status !== 'cancelled').length,
          nearest_stage: pickNearestStage(stages, event as Record<string, string | null>),
        };

        core = {event: enrichedEvent, stages, fields, teams};
        if (event.status === 'published') {
          setCached(cacheKey, core, 30_000);
        }
      } else if (
        core.event.status !== 'published' &&
        !access.canObserve &&
        !(core.event.status === 'cancelled' && Boolean(myApplication))
      ) {
        res.status(404).json({code: 'EVENT_HIDDEN', message: 'Мероприятие скрыто или не опубликовано'});
        return;
      }

      res.json({
        event: core.event,
        stages: core.stages,
        fields: core.fields,
        teams: core.teams,
        myAccess: {...access, myApplication},
      });
    }),
  );

  app.get(
    `${apiPrefix}/events/:id/my-access`,
    optionalAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser?.id, eventId);
      let myApplication = null;
      if (req.authUser) {
        myApplication =
          (await dbGet(
            `SELECT a.*, st.title AS stage_title, st.start_date AS stage_start_date,
                    st.start_time AS stage_start_time, st.venue_address AS stage_venue_address
             FROM applications a
             LEFT JOIN stages st ON st.id = a.stage_id
             WHERE a.event_id = ? AND a.user_id = ?`,
            eventId,
            req.authUser.id,
          )) ?? null;
      }
      res.json({...access, myApplication});
    }),
  );

  const DEFAULT_EVENT_IMAGES: Record<string, string> = {
    car_audio: '/src/assets/images/event_car_audio_1796582853863.jpg',
    tuning_expo: '/src/assets/images/event_auto_exhibition_1796582855289.jpg',
    city_quest: '/src/assets/images/event_city_quest_1796582855138.jpg',
    quiz: '/src/assets/images/event_quiz_arena_1796582855751.jpg',
    sport: '/src/assets/images/event_motorsport_sprint_1796582854963.jpg',
  };

  function sanitizeEventImageUrl(
    raw: unknown,
  ): {ok: true; value: string | null} | {ok: false; message: string} {
    if (raw === undefined || raw === null) {
      return {ok: true, value: null};
    }
    if (typeof raw !== 'string') {
      return {ok: false, message: 'Некорректный формат обложки мероприятия'};
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return {ok: true, value: null};
    }
    if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      if (trimmed.length > 1_400_000) {
        return {
          ok: false,
          message: 'Размер загруженной обложки слишком большой (максимум ~1 МБ)',
        };
      }
      return {ok: true, value: trimmed};
    }
    if (/^\/(src\/assets|assets)\/[A-Za-z0-9/_\-.]+$/.test(trimmed) && !trimmed.includes('..')) {
      return {ok: true, value: trimmed};
    }
    if (trimmed.length <= 600) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return {ok: true, value: parsed.toString()};
        }
      } catch {
        // reject invalid URL below
      }
    }
    return {
      ok: false,
      message: 'Укажите корректную http/https ссылку или загрузите изображение JPG/PNG/WebP',
    };
  }

  app.post(
    `${apiPrefix}/events`,
    requireAuth,
    ah(async (req, res) => {
      const {
        title,
        description,
        format,
        countryId,
        cityId,
        startDate,
        endDate,
        registrationStartDate,
        applicationDeadline,
        autoAccept,
        teamLimit,
        allowStaffParticipation,
        inviteOnly,
        venueAddress,
        venueLat,
        venueLng,
        imageUrl,
        imageMobileUrl,
      } = req.body as Record<string, unknown>;

      const ALLOWED_EVENT_FORMATS = new Set(['car_audio', 'tuning_expo', 'city_quest', 'quiz', 'sport']);
      if (!title || !format || !countryId || !cityId || !startDate || !endDate || !applicationDeadline) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Заполните обязательные параметры мероприятия',
        });
        return;
      }
      if (!ALLOWED_EVENT_FORMATS.has(String(format))) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Некорректный формат мероприятия',
        });
        return;
      }
      if (String(title).trim().length > 200 || String(description || '').trim().length > 10000) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Превышена допустимая длина названия или описания мероприятия',
        });
        return;
      }

      const startCheck = parseOptionalIsoDate(startDate, 'Дата начала');
      if (!startCheck.ok || !startCheck.value) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: startCheck.ok ? 'Укажите дату начала' : startCheck.message});
        return;
      }
      const endCheck = parseOptionalIsoDate(endDate, 'Дата окончания');
      if (!endCheck.ok || !endCheck.value) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: endCheck.ok ? 'Укажите дату окончания' : endCheck.message});
        return;
      }
      if (endCheck.value < startCheck.value) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Дата окончания мероприятия не может быть раньше даты начала',
        });
        return;
      }
      const regStartCheck = parseOptionalIsoDate(registrationStartDate, 'Дата открытия регистрации');
      if (!regStartCheck.ok) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: regStartCheck.message});
        return;
      }
      const deadlineCheck = parseOptionalIsoDate(applicationDeadline, 'Дата закрытия регистрации');
      if (!deadlineCheck.ok || !deadlineCheck.value) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: deadlineCheck.ok ? 'Укажите дату закрытия регистрации' : deadlineCheck.message});
        return;
      }
      if (regStartCheck.value && regStartCheck.value > deadlineCheck.value) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Дата открытия регистрации не может быть позже даты закрытия регистрации',
        });
        return;
      }

      const imageCheck = sanitizeEventImageUrl(imageUrl);
      if (!imageCheck.ok) {
        res.status(400).json({
          code: 'INVALID_IMAGE_URL',
          message: imageCheck.message,
        });
        return;
      }

      const mobileImageCheck = sanitizeEventImageUrl(imageMobileUrl);
      if (!mobileImageCheck.ok) {
        res.status(400).json({
          code: 'INVALID_MOBILE_IMAGE_URL',
          message: mobileImageCheck.message,
        });
        return;
      }

      const cleanVenueAddress =
        typeof venueAddress === 'string' && venueAddress.trim()
          ? venueAddress.trim().slice(0, 300)
          : null;
      const hasVenueLat = venueLat !== undefined && venueLat !== null && venueLat !== '';
      const hasVenueLng = venueLng !== undefined && venueLng !== null && venueLng !== '';
      let cleanVenueLat: number | null = null;
      let cleanVenueLng: number | null = null;
      if (hasVenueLat || hasVenueLng) {
        const parsedLat = Number(venueLat);
        const parsedLng = Number(venueLng);
        if (
          !Number.isFinite(parsedLat) ||
          !Number.isFinite(parsedLng) ||
          parsedLat < -90 ||
          parsedLat > 90 ||
          parsedLng < -180 ||
          parsedLng > 180
        ) {
          res.status(400).json({
            code: 'INVALID_VENUE_COORDS',
            message: 'Некорректные координаты места проведения',
          });
          return;
        }
        cleanVenueLat = Number(parsedLat.toFixed(6));
        cleanVenueLng = Number(parsedLng.toFixed(6));
      }

      const resolvedImageUrl =
        imageCheck.value ?? DEFAULT_EVENT_IMAGES[String(format)] ?? DEFAULT_EVENT_IMAGES.sport;
      const resolvedMobileImageUrl = mobileImageCheck.value ?? null;

      const result = await dbRun(
        `INSERT INTO events (
          owner_id, title, description, format, country_id, city_id,
          start_date, end_date, registration_start_date, application_deadline, auto_accept, team_limit,
          allow_staff_participation, status, invite_only, image_url, image_mobile_url,
          venue_address, venue_lat, venue_lng
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?, ?)`,
        req.authUser!.id,
        String(title).trim(),
        String(description || '').trim(),
        String(format),
        Number(countryId),
        Number(cityId),
        startCheck.value,
        endCheck.value,
        regStartCheck.value,
        deadlineCheck.value,
        autoAccept ? 1 : 0,
        teamLimit === undefined || teamLimit === null || teamLimit === '' || !Number.isFinite(Number(teamLimit))
          ? 4
          : Math.max(0, Math.floor(Number(teamLimit))),
        allowStaffParticipation ? 1 : 0,
        inviteOnly ? 1 : 0,
        resolvedImageUrl,
        resolvedMobileImageUrl,
        cleanVenueAddress,
        cleanVenueLat,
        cleanVenueLng,
      );

      const eventId = Number(result.lastInsertRowid);

      await assignUserRole(req.authUser!.id, 'event_admin', 'event', eventId);

      await dbRun(
        `INSERT INTO form_fields (event_id, field_key, type, label, required, field_order)
         VALUES (?, 'phone', 'phone', 'Контактный телефон', 1, 1)`,
        eventId,
      );

      await dbRun(
        `INSERT INTO season_rules (event_id, name, rule_definition, version, active)
         VALUES (?, 'Базовый подсчёт (сумма этапов)', ?, 1, 1)`,
        eventId,
        JSON.stringify({mode: 'sum', participationBonus: 0, allStagesBonus: 0}),
      );

      invalidateEventCache(eventId);
      res.status(201).json({id: eventId});
    }),
  );

  app.patch(
    `${apiPrefix}/events/:id`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Изменять параметры мероприятия может только его организатор или владелец платформы',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const existing = await dbGet<Record<string, string | number | null>>(
        `SELECT * FROM events WHERE id = ?`,
        eventId,
      );
      if (!existing) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (hasEventStarted({start_date: existing.start_date ? String(existing.start_date) : null})) {
        res.status(409).json({
          code: 'EVENT_ALREADY_STARTED',
          message: 'Мероприятие уже началось — его параметры нельзя изменить',
        });
        return;
      }

      const ALLOWED_EVENT_FORMATS = new Set(['car_audio', 'tuning_expo', 'city_quest', 'quiz', 'sport']);
      const nextFormat = body.format !== undefined ? String(body.format) : String(existing.format);
      if (!ALLOWED_EVENT_FORMATS.has(nextFormat)) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Некорректный формат мероприятия',
        });
        return;
      }
      let nextImageUrl = existing.image_url ? String(existing.image_url) : null;
      if (body.imageUrl !== undefined) {
        const imageCheck = sanitizeEventImageUrl(body.imageUrl);
        if (!imageCheck.ok) {
          res.status(400).json({
            code: 'INVALID_IMAGE_URL',
            message: imageCheck.message,
          });
          return;
        }
        nextImageUrl =
          imageCheck.value ?? DEFAULT_EVENT_IMAGES[nextFormat] ?? DEFAULT_EVENT_IMAGES.sport;
      }

      let nextImageMobileUrl = existing.image_mobile_url
        ? String(existing.image_mobile_url)
        : null;
      if (body.imageMobileUrl !== undefined) {
        const mobileImageCheck = sanitizeEventImageUrl(body.imageMobileUrl);
        if (!mobileImageCheck.ok) {
          res.status(400).json({
            code: 'INVALID_MOBILE_IMAGE_URL',
            message: mobileImageCheck.message,
          });
          return;
        }
        nextImageMobileUrl = mobileImageCheck.value ?? null;
      }

      const nextVenueAddress =
        body.venueAddress !== undefined
          ? typeof body.venueAddress === 'string' && body.venueAddress.trim()
            ? body.venueAddress.trim().slice(0, 300)
            : null
          : existing.venue_address;

      let nextVenueLat: number | null =
        existing.venue_lat !== null && existing.venue_lat !== undefined
          ? Number(existing.venue_lat)
          : null;
      let nextVenueLng: number | null =
        existing.venue_lng !== null && existing.venue_lng !== undefined
          ? Number(existing.venue_lng)
          : null;

      if (body.venueLat !== undefined || body.venueLng !== undefined) {
        if (
          (body.venueLat === null || body.venueLat === '') &&
          (body.venueLng === null || body.venueLng === '')
        ) {
          nextVenueLat = null;
          nextVenueLng = null;
        } else {
          const parsedLat = Number(body.venueLat);
          const parsedLng = Number(body.venueLng);
          if (
            !Number.isFinite(parsedLat) ||
            !Number.isFinite(parsedLng) ||
            parsedLat < -90 ||
            parsedLat > 90 ||
            parsedLng < -180 ||
            parsedLng > 180
          ) {
            res.status(400).json({
              code: 'INVALID_VENUE_COORDS',
              message: 'Некорректные координаты места проведения',
            });
            return;
          }
          nextVenueLat = Number(parsedLat.toFixed(6));
          nextVenueLng = Number(parsedLng.toFixed(6));
        }
      }

      let nextStartDate = String(existing.start_date);
      if (body.startDate !== undefined) {
        const c = parseOptionalIsoDate(body.startDate, 'Дата начала');
        if (!c.ok || !c.value) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.ok ? 'Укажите дату начала' : c.message});
          return;
        }
        nextStartDate = c.value;
      }

      let nextEndDate = String(existing.end_date);
      if (body.endDate !== undefined) {
        const c = parseOptionalIsoDate(body.endDate, 'Дата окончания');
        if (!c.ok || !c.value) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.ok ? 'Укажите дату окончания' : c.message});
          return;
        }
        nextEndDate = c.value;
      }

      if (nextEndDate < nextStartDate) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Дата окончания мероприятия не может быть раньше даты начала',
        });
        return;
      }

      const existingRegStart = existing.registration_start_date
        ? String(existing.registration_start_date)
        : null;
      let nextRegStartDate = existingRegStart;
      if (body.registrationStartDate !== undefined) {
        const c = parseOptionalIsoDate(body.registrationStartDate, 'Дата открытия регистрации');
        if (!c.ok) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.message});
          return;
        }
        nextRegStartDate = c.value;
      }

      const existingDeadline = String(existing.application_deadline);
      let nextDeadline = existingDeadline;
      if (body.applicationDeadline !== undefined) {
        const c = parseOptionalIsoDate(body.applicationDeadline, 'Дата закрытия регистрации');
        if (!c.ok || !c.value) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.ok ? 'Укажите дату закрытия регистрации' : c.message});
          return;
        }
        nextDeadline = c.value;
      }

      if (nextRegStartDate && nextRegStartDate > nextDeadline) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Дата открытия регистрации не может быть позже даты закрытия регистрации',
        });
        return;
      }

      let nextRegOverride = existing.registration_override
        ? String(existing.registration_override)
        : null;
      if (body.registrationOverride !== undefined) {
        if (
          body.registrationOverride !== null &&
          body.registrationOverride !== 'open' &&
          body.registrationOverride !== 'closed'
        ) {
          res.status(400).json({
            code: 'VALIDATION_ERROR',
            message: 'Некорректное значение режима регистрации',
          });
          return;
        }
        nextRegOverride = body.registrationOverride ? String(body.registrationOverride) : null;
      } else if (nextRegStartDate !== existingRegStart || nextDeadline !== existingDeadline) {
        nextRegOverride = null;
      }

      await dbRun(
        `UPDATE events SET
          title = ?, description = ?, format = ?, country_id = ?, city_id = ?,
          start_date = ?, end_date = ?, registration_start_date = ?, application_deadline = ?,
          registration_override = ?,
          auto_accept = ?, team_limit = ?, allow_staff_participation = ?, invite_only = ?,
          image_url = ?, image_mobile_url = ?, venue_address = ?, venue_lat = ?, venue_lng = ?
         WHERE id = ?`,
        body.title !== undefined ? String(body.title).trim() : existing.title,
        body.description !== undefined ? String(body.description).trim() : existing.description,
        nextFormat,
        body.countryId !== undefined ? Number(body.countryId) : existing.country_id,
        body.cityId !== undefined ? Number(body.cityId) : existing.city_id,
        nextStartDate,
        nextEndDate,
        nextRegStartDate,
        nextDeadline,
        nextRegOverride,
        body.autoAccept !== undefined ? (body.autoAccept ? 1 : 0) : existing.auto_accept,
        body.teamLimit !== undefined &&
        body.teamLimit !== null &&
        body.teamLimit !== '' &&
        Number.isFinite(Number(body.teamLimit))
          ? Math.max(0, Math.floor(Number(body.teamLimit)))
          : existing.team_limit,
        body.allowStaffParticipation !== undefined
          ? body.allowStaffParticipation
            ? 1
            : 0
          : existing.allow_staff_participation,
        body.inviteOnly !== undefined ? (body.inviteOnly ? 1 : 0) : existing.invite_only,
        nextImageUrl,
        nextImageMobileUrl,
        nextVenueAddress,
        nextVenueLat,
        nextVenueLng,
        eventId,
      );

      invalidateEventCache(eventId);
      res.json({ok: true});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/publish`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Публиковать мероприятие может только его организатор или владелец платформы',
        });
        return;
      }
      const existing = await dbGet<{id: number; status: string; start_date: string}>(
        `SELECT id, status, start_date FROM events WHERE id = ?`,
        eventId,
      );
      if (!existing) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (existing.status === 'cancelled' && hasEventStarted(existing)) {
        res.status(409).json({
          code: 'EVENT_ALREADY_STARTED',
          message: 'Дата начала уже наступила — нельзя возобновить отменённое мероприятие',
        });
        return;
      }
      await dbRun(
        `UPDATE events SET status = 'published', cancel_reason = NULL, cancelled_at = NULL WHERE id = ?`,
        eventId,
      );
      invalidateEventCache(eventId);
      res.json({ok: true, status: 'published'});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/hide`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Только владелец платформы или организатор может скрыть мероприятие',
        });
        return;
      }
      const existing = await dbGet<{id: number}>(`SELECT id FROM events WHERE id = ?`, eventId);
      if (!existing) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      await dbRun(`UPDATE events SET status = 'hidden' WHERE id = ?`, eventId);
      invalidateEventCache(eventId);
      res.json({ok: true, status: 'hidden'});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/cancel`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Отменить мероприятие может только его организатор или владелец платформы',
        });
        return;
      }
      const existing = await dbGet<{
        id: number;
        title: string;
        status: string;
        start_date: string;
      }>(`SELECT id, title, status, start_date FROM events WHERE id = ?`, eventId);
      if (!existing) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (hasEventStarted(existing)) {
        res.status(409).json({
          code: 'EVENT_ALREADY_STARTED',
          message: 'Мероприятие уже началось — его нельзя отменить',
        });
        return;
      }

      const rawReason = (req.body as {reason?: unknown} | undefined)?.reason;
      const cleanReason =
        typeof rawReason === 'string' && rawReason.trim()
          ? rawReason.trim().slice(0, 500)
          : null;

      await dbRun(
        `UPDATE events
         SET status = 'cancelled', cancel_reason = ?, cancelled_at = datetime('now')
         WHERE id = ?`,
        cleanReason,
        eventId,
      );
      await dbRun(
        `UPDATE stages
         SET status = 'cancelled',
             cancel_reason = COALESCE(cancel_reason, ?),
             cancelled_at = COALESCE(cancelled_at, datetime('now'))
         WHERE event_id = ? AND status IN ('pending', 'active')`,
        cleanReason,
        eventId,
      );

      if (existing.status !== 'cancelled') {
        const recipients = await dbAll<{id: number; email: string}>(
          `SELECT DISTINCT u.id, u.email
           FROM applications a
           JOIN users u ON u.id = a.user_id
           WHERE a.event_id = ?`,
          eventId,
        );
        const reasonSuffix = cleanReason ? ` Причина: ${cleanReason}` : '';
        await Promise.all(
          recipients.map((r) =>
            queueEmailNotification({
              userId: r.id,
              recipientEmail: r.email,
              type: 'event_cancelled',
              subject: `Мероприятие отменено: ${existing.title}`,
              body: `Организатор отменил мероприятие «${existing.title}».${reasonSuffix}`,
              eventId,
            }),
          ),
        );
      }

      invalidateEventCache(eventId);
      res.json({ok: true, status: 'cancelled', cancel_reason: cleanReason});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/registration`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Управлять регистрацией может только организатор этого мероприятия или владелец платформы',
        });
        return;
      }

      const action = (req.body as {action?: unknown} | undefined)?.action;
      if (action !== 'open' && action !== 'close' && action !== 'auto') {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Укажите корректное действие: open, close или auto',
        });
        return;
      }

      const existing = await dbGet<{
        id: number;
        status: string;
        start_date: string;
        end_date: string;
      }>(`SELECT id, status, start_date, end_date FROM events WHERE id = ?`, eventId);
      if (!existing) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (existing.status === 'cancelled') {
        res.status(409).json({
          code: 'EVENT_CANCELLED',
          message: 'Мероприятие отменено — управление регистрацией недоступно',
        });
        return;
      }
      if (hasEventEnded(existing)) {
        res.status(409).json({
          code: 'EVENT_ENDED',
          message: 'Мероприятие уже завершено — регистрация больше недоступна',
        });
        return;
      }

      const nextOverride =
        action === 'auto' ? null : action === 'close' ? 'closed' : 'open';
      await dbRun(
        `UPDATE events SET registration_override = ? WHERE id = ?`,
        nextOverride,
        eventId,
      );

      invalidateEventCache(eventId);
      const updated = await dbGet(`SELECT * FROM events WHERE id = ?`, eventId);
      res.json({ok: true, registration_override: nextOverride, event: updated});
    }),
  );

  app.delete(
    `${apiPrefix}/events/:id`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Удалить мероприятие может только его организатор или владелец платформы',
        });
        return;
      }
      const existing = await dbGet<{id: number; title: string; start_date: string}>(
        `SELECT id, title, start_date FROM events WHERE id = ?`,
        eventId,
      );
      if (!existing) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (hasEventStarted(existing)) {
        res.status(409).json({
          code: 'EVENT_ALREADY_STARTED',
          message: 'Мероприятие уже началось — его нельзя удалить',
        });
        return;
      }

      const recipients = await dbAll<{id: number; email: string}>(
        `SELECT DISTINCT u.id, u.email
         FROM applications a
         JOIN users u ON u.id = a.user_id
         WHERE a.event_id = ?`,
        eventId,
      );
      await Promise.all(
        recipients.map((r) =>
          queueEmailNotification({
            userId: r.id,
            recipientEmail: r.email,
            type: 'event_deleted',
            subject: `Мероприятие удалено: ${existing.title}`,
            body: `Организатор удалил запланированное мероприятие «${existing.title}» до его начала.`,
            eventId: existing.id,
          }),
        ),
      );

      await dbRun(`UPDATE notifications SET event_id = NULL WHERE event_id = ?`, eventId);
      await dbRun(`DELETE FROM events WHERE id = ?`, eventId);
      invalidateEventCache(eventId);
      res.json({ok: true, deletedId: eventId});
    }),
  );

  // ---------------- STAFF SHARING ----------------
  app.get(
    `${apiPrefix}/events/:id/staff`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canObserve) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Нет доступа'});
        return;
      }
      const staff = await dbAll(
        `SELECT ur.id, ur.user_id, ur.role_code, r.name_ru, u.email, u.full_name
         FROM user_roles ur
         JOIN users u ON u.id = ur.user_id
         JOIN roles r ON r.code = ur.role_code
         WHERE ur.scope = 'event' AND ur.event_id = ?
         ORDER BY ur.created_at ASC`,
        eventId,
      );
      res.json({items: staff});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/staff`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Только администратор мероприятия может выдавать доступы'});
        return;
      }

      const {email, roleCode} = req.body as {email?: string; roleCode?: StaffRoleCode};
      if (!email || !roleCode || !['event_admin', 'organizer', 'judge', 'observer'].includes(roleCode)) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите email и корректную роль'});
        return;
      }
      if (roleCode === 'organizer' && !access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Назначать роль организатора может только владелец платформы или организатор мероприятия',
        });
        return;
      }

      const cleanEmail = email.trim().toLowerCase();
      const target = await dbGet<{id: number; email: string; full_name: string}>(
        `SELECT id, email, full_name FROM users WHERE email = ?`,
        cleanEmail,
      );
      if (!target) {
        res.status(404).json({
          code: 'USER_NOT_FOUND',
          message: 'Пользователь с таким email не найден в системе',
        });
        return;
      }

      await assignUserRole(target.id, roleCode, 'event', eventId);

      const event = await dbGet<{title: string}>(
        `SELECT title FROM events WHERE id = ?`,
        eventId,
      );
      await queueEmailNotification({
        userId: target.id,
        recipientEmail: target.email,
        type: 'staff_invite',
        subject: `Вам выдана роль в мероприятии «${event?.title}»`,
        body: `Организатор назначил вам роль «${roleCode}» в мероприятии «${event?.title}».`,
        eventId,
      });

      res.status(201).json({ok: true});
    }),
  );

  app.delete(
    `${apiPrefix}/events/:id/staff/:roleId`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Недостаточно прав'});
        return;
      }
      const targetRole = await dbGet<{role_code: string}>(
        `SELECT role_code FROM user_roles WHERE id = ? AND event_id = ?`,
        Number(req.params.roleId),
        eventId,
      );
      if (targetRole?.role_code === 'organizer' && !access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Отозвать роль организатора может только владелец платформы или организатор мероприятия',
        });
        return;
      }
      await dbRun(
        `DELETE FROM user_roles WHERE id = ? AND event_id = ?`,
        Number(req.params.roleId),
        eventId,
      );
      res.json({ok: true});
    }),
  );

  // ---------------- FORM FIELDS BUILDER ----------------
  app.get(
    `${apiPrefix}/events/:id/fields`,
    optionalAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const ev = await dbGet<{status: string}>(`SELECT status FROM events WHERE id = ?`, eventId);
      if (!ev) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (ev.status !== 'published') {
        const access = await getEffectiveEventAccess(req.authUser?.id, eventId);
        if (!access.canObserve) {
          res.status(404).json({code: 'EVENT_HIDDEN', message: 'Мероприятие скрыто или не опубликовано'});
          return;
        }
      }
      const fields = await dbAll(
        `SELECT * FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
        eventId,
      );
      res.json({items: fields});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/fields`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Недостаточно прав'});
        return;
      }
      const {
        fieldKey,
        type,
        label,
        required,
        validationRule,
        options,
        fieldOrder,
        dependsOnKey,
        dependsOnValue,
      } = req.body as Record<string, unknown>;

      const ALLOWED_FIELD_TYPES = new Set([
        'text',
        'number',
        'select',
        'multiselect',
        'date',
        'phone',
        'license_plate',
        'checkbox',
        'radio',
      ]);
      if (!label || !type) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите название и тип поля'});
        return;
      }
      if (!ALLOWED_FIELD_TYPES.has(String(type))) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Неподдерживаемый тип поля формы'});
        return;
      }
      if (
        validationRule &&
        typeof validationRule === 'object' &&
        'regex' in validationRule &&
        (validationRule as {regex?: unknown}).regex !== undefined &&
        (validationRule as {regex?: unknown}).regex !== null &&
        String((validationRule as {regex?: unknown}).regex).trim() !== ''
      ) {
        const regexCheck = isSafeRegexPattern((validationRule as {regex?: unknown}).regex);
        if (!regexCheck.ok) {
          res.status(400).json({code: 'INVALID_VALIDATION_REGEX', message: regexCheck.message});
          return;
        }
      }

      const existingFields = await dbAll<{id: number; field_order: number}>(
        `SELECT id, field_order FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
        eventId,
      );

      const targetOrder =
        fieldOrder !== undefined && Number(fieldOrder) >= 1
          ? Math.min(Number(fieldOrder), existingFields.length + 1)
          : existingFields.length + 1;

      if (targetOrder <= existingFields.length) {
        await dbRun(
          `UPDATE form_fields SET field_order = field_order + 1 WHERE event_id = ? AND field_order >= ?`,
          eventId,
          targetOrder,
        );
      }

      const key =
        String(fieldKey || '')
          .trim()
          .replace(/[^a-zA-Z0-9_]/g, '_') || `field_${Date.now()}`;

      const r = await dbRun(
        `INSERT INTO form_fields (
          event_id, field_key, type, label, required, validation_rule, options_json,
          field_order, depends_on_key, depends_on_value
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        eventId,
        key,
        String(type),
        String(label).trim(),
        required ? 1 : 0,
        validationRule ? JSON.stringify(validationRule) : null,
        Array.isArray(options) ? JSON.stringify(options) : null,
        targetOrder,
        dependsOnKey ? String(dependsOnKey) : null,
        dependsOnValue !== undefined && dependsOnValue !== null ? String(dependsOnValue) : null,
      );

      invalidateEventCache(eventId);
      const items = await dbAll(
        `SELECT * FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
        eventId,
      );
      res.status(201).json({id: Number(r.lastInsertRowid), items});
    }),
  );

  app.patch(
    `${apiPrefix}/events/:id/fields/reorder`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Недостаточно прав'});
        return;
      }
      const {orderedIds} = req.body as {orderedIds?: number[]};
      if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите порядок полей'});
        return;
      }
      for (let i = 0; i < orderedIds.length; i++) {
        await dbRun(
          `UPDATE form_fields SET field_order = ? WHERE id = ? AND event_id = ?`,
          i + 1,
          Number(orderedIds[i]),
          eventId,
        );
      }
      invalidateEventCache(eventId);
      const items = await dbAll(
        `SELECT * FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
        eventId,
      );
      res.json({ok: true, items});
    }),
  );

  app.patch(
    `${apiPrefix}/events/:id/fields/:fieldId`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const fieldId = Number(req.params.fieldId);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Недостаточно прав'});
        return;
      }
      const existing = await dbGet<Record<string, unknown>>(
        `SELECT * FROM form_fields WHERE id = ? AND event_id = ?`,
        fieldId,
        eventId,
      );
      if (!existing) {
        res.status(404).json({code: 'FIELD_NOT_FOUND', message: 'Поле не найдено'});
        return;
      }

      const {
        type,
        label,
        required,
        options,
        validationRule,
        dependsOnKey,
        dependsOnValue,
        fieldOrder,
      } = req.body as Record<string, unknown>;

      const ALLOWED_FIELD_TYPES = new Set([
        'text',
        'number',
        'select',
        'multiselect',
        'date',
        'phone',
        'license_plate',
        'checkbox',
        'radio',
      ]);
      if (type !== undefined && !ALLOWED_FIELD_TYPES.has(String(type))) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Неподдерживаемый тип поля формы'});
        return;
      }
      if (
        validationRule &&
        typeof validationRule === 'object' &&
        'regex' in validationRule &&
        (validationRule as {regex?: unknown}).regex !== undefined &&
        (validationRule as {regex?: unknown}).regex !== null &&
        String((validationRule as {regex?: unknown}).regex).trim() !== ''
      ) {
        const regexCheck = isSafeRegexPattern((validationRule as {regex?: unknown}).regex);
        if (!regexCheck.ok) {
          res.status(400).json({code: 'INVALID_VALIDATION_REGEX', message: regexCheck.message});
          return;
        }
      }

      await dbRun(
        `UPDATE form_fields SET
          type = ?,
          label = ?,
          required = ?,
          options_json = ?,
          validation_rule = ?,
          depends_on_key = ?,
          depends_on_value = ?,
          field_order = ?
         WHERE id = ? AND event_id = ?`,
        type !== undefined ? String(type) : existing.type,
        label !== undefined ? String(label).trim() : existing.label,
        required !== undefined ? (required ? 1 : 0) : existing.required,
        options !== undefined
          ? Array.isArray(options)
            ? JSON.stringify(options)
            : null
          : existing.options_json,
        validationRule !== undefined
          ? validationRule
            ? JSON.stringify(validationRule)
            : null
          : existing.validation_rule,
        dependsOnKey !== undefined
          ? dependsOnKey
            ? String(dependsOnKey)
            : null
          : existing.depends_on_key,
        dependsOnValue !== undefined
          ? dependsOnValue !== null && dependsOnValue !== ''
            ? String(dependsOnValue)
            : null
          : existing.depends_on_value,
        fieldOrder !== undefined ? Number(fieldOrder) : existing.field_order,
        fieldId,
        eventId,
      );
      invalidateEventCache(eventId);
      const items = await dbAll(
        `SELECT * FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
        eventId,
      );
      res.json({ok: true, items});
    }),
  );

  app.delete(
    `${apiPrefix}/events/:id/fields/:fieldId`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const fieldId = Number(req.params.fieldId);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Недостаточно прав'});
        return;
      }
      const existing = await dbGet<{field_key: string}>(
        `SELECT field_key FROM form_fields WHERE id = ? AND event_id = ?`,
        fieldId,
        eventId,
      );
      await dbRun(
        `DELETE FROM form_fields WHERE id = ? AND event_id = ?`,
        fieldId,
        eventId,
      );
      if (existing?.field_key) {
        await dbRun(
          `UPDATE form_fields SET depends_on_key = NULL, depends_on_value = NULL WHERE event_id = ? AND depends_on_key = ?`,
          eventId,
          existing.field_key,
        );
      }
      invalidateEventCache(eventId);
      const items = await dbAll(
        `SELECT * FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
        eventId,
      );
      res.json({ok: true, items});
    }),
  );

  // ---------------- STAGES ----------------
  app.get(
    `${apiPrefix}/events/:id/stages`,
    optionalAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const ev = await dbGet<{status: string}>(`SELECT status FROM events WHERE id = ?`, eventId);
      if (!ev) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (ev.status !== 'published') {
        const access = await getEffectiveEventAccess(req.authUser?.id, eventId);
        if (!access.canObserve) {
          res.status(404).json({code: 'EVENT_HIDDEN', message: 'Мероприятие скрыто или не опубликовано'});
          return;
        }
      }
      const stages = await dbAll(
        `SELECT * FROM stages WHERE event_id = ? ORDER BY stage_order ASC, id ASC`,
        eventId,
      );
      res.json({items: stages});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/stages`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Добавлять этапы может только организатор этого мероприятия или владелец платформы',
        });
        return;
      }

      const event = await dbGet<{
        id: number;
        format: string;
        start_date: string;
        end_date: string;
        registration_start_date: string | null;
        application_deadline: string;
      }>(
        `SELECT id, format, start_date, end_date, registration_start_date, application_deadline
         FROM events WHERE id = ?`,
        eventId,
      );
      if (!event) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }

      const {
        title,
        description,
        metricType,
        judgesCount,
        stageOrder,
        status,
        format: requestedFormat,
        startDate,
        endDate,
        startTime,
        endTime,
        registrationStartDate,
        applicationDeadline,
        venueAddress,
        venueLat,
        venueLng,
      } = req.body as Record<string, unknown>;

      if (requestedFormat !== undefined && String(requestedFormat) !== String(event.format)) {
        res.status(400).json({
          code: 'STAGE_FORMAT_MISMATCH',
          message: 'Этап всегда привязан к формату мероприятия и не может иметь другой формат',
        });
        return;
      }

      const cleanTitle = typeof title === 'string' ? title.trim() : '';
      if (!cleanTitle) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите название этапа'});
        return;
      }

      const resolvedMetric = metricType ? String(metricType) : getDefaultMetricForFormat(event.format);
      if (!isMetricAllowedForFormat(event.format, resolvedMetric)) {
        res.status(400).json({
          code: 'STAGE_METRIC_MISMATCH',
          message: 'Выбранная метрика оценки недоступна для формата этого мероприятия',
        });
        return;
      }

      const startCheck = parseOptionalIsoDate(startDate, 'Дата начала');
      if (!startCheck.ok) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: startCheck.message});
        return;
      }
      const endCheck = parseOptionalIsoDate(endDate, 'Дата окончания');
      if (!endCheck.ok) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: endCheck.message});
        return;
      }
      if (startCheck.value && endCheck.value && endCheck.value < startCheck.value) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Дата окончания этапа не может быть раньше даты начала',
        });
        return;
      }
      const regStartCheck = parseOptionalIsoDate(
        registrationStartDate,
        'Дата открытия регистрации этапа',
      );
      if (!regStartCheck.ok) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: regStartCheck.message});
        return;
      }
      const deadlineCheck = parseOptionalIsoDate(applicationDeadline, 'Дедлайн заявок этапа');
      if (!deadlineCheck.ok) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: deadlineCheck.message});
        return;
      }
      const effectiveStageDeadline = deadlineCheck.value || event.application_deadline;
      if (
        regStartCheck.value &&
        effectiveStageDeadline &&
        regStartCheck.value > effectiveStageDeadline
      ) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Дата открытия регистрации этапа не может быть позже даты её закрытия',
        });
        return;
      }
      const startTimeCheck = parseOptionalTimeHm(startTime, 'Время начала');
      if (!startTimeCheck.ok) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: startTimeCheck.message});
        return;
      }
      const endTimeCheck = parseOptionalTimeHm(endTime, 'Время окончания');
      if (!endTimeCheck.ok) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: endTimeCheck.message});
        return;
      }
      const venueCheck = parseOptionalVenueCoords(venueAddress, venueLat, venueLng);
      if (!venueCheck.ok) {
        res.status(400).json({code: 'INVALID_VENUE_COORDS', message: venueCheck.message});
        return;
      }

      const nextStatus =
        status !== undefined && ['pending', 'active', 'published', 'cancelled'].includes(String(status))
          ? String(status)
          : 'active';

      if (
        hasStageStarted(
          {
            start_date: startCheck.value,
            start_time: startTimeCheck.value,
            status: nextStatus === 'published' ? 'pending' : nextStatus,
          },
          event,
        )
      ) {
        res.status(409).json({
          code: 'STAGE_ALREADY_STARTED',
          message: 'Дата и время начала этапа уже наступили — укажите будущую дату начала',
        });
        return;
      }

      const maxOrder = await dbGet<{m: number | string}>(
        `SELECT COALESCE(MAX(stage_order), 0) AS m FROM stages WHERE event_id = ?`,
        eventId,
      );
      const nextOrder =
        stageOrder !== undefined && Number.isFinite(Number(stageOrder)) && Number(stageOrder) >= 1
          ? Math.floor(Number(stageOrder))
          : Number(maxOrder?.m ?? 0) + 1;
      const cleanDescription =
        typeof description === 'string' && description.trim()
          ? description.trim().slice(0, 1500)
          : null;

      const r = await dbRun(
        `INSERT INTO stages (
          event_id, stage_order, title, description, metric_type, judges_count, status,
          start_date, end_date, start_time, end_time, registration_start_date, application_deadline,
          venue_address, venue_lat, venue_lng
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        eventId,
        nextOrder,
        cleanTitle.slice(0, 180),
        cleanDescription,
        resolvedMetric,
        Math.max(1, Number(judgesCount || 1)),
        nextStatus,
        startCheck.value,
        endCheck.value,
        startTimeCheck.value,
        endTimeCheck.value,
        regStartCheck.value,
        deadlineCheck.value,
        venueCheck.address,
        venueCheck.lat,
        venueCheck.lng,
      );
      const createdId = Number(r.lastInsertRowid);
      invalidateEventCache(eventId);
      const [stage, items] = await Promise.all([
        dbGet(`SELECT * FROM stages WHERE id = ?`, createdId),
        dbAll(`SELECT * FROM stages WHERE event_id = ? ORDER BY stage_order ASC, id ASC`, eventId),
      ]);
      res.status(201).json({id: createdId, stage, items});
    }),
  );

  app.patch(
    `${apiPrefix}/events/:id/stages/:stageId`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const stageId = Number(req.params.stageId);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Изменять этап может только организатор этого мероприятия или владелец платформы',
        });
        return;
      }

      const [event, existing] = await Promise.all([
        dbGet<{
          id: number;
          format: string;
          start_date: string;
          end_date: string;
          application_deadline: string;
        }>(
          `SELECT id, format, start_date, end_date, application_deadline FROM events WHERE id = ?`,
          eventId,
        ),
        dbGet<Record<string, string | number | null>>(
          `SELECT * FROM stages WHERE id = ? AND event_id = ?`,
          stageId,
          eventId,
        ),
      ]);
      if (!event) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (!existing) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }
      if (
        hasStageStarted(
          {
            start_date: existing.start_date ? String(existing.start_date) : null,
            start_time: existing.start_time ? String(existing.start_time) : null,
            status: existing.status ? String(existing.status) : null,
          },
          event,
        )
      ) {
        res.status(409).json({
          code: 'STAGE_ALREADY_STARTED',
          message: 'Этап уже начался или завершён — его нельзя изменить',
        });
        return;
      }

      const {
        title,
        description,
        metricType,
        judgesCount,
        stageOrder,
        status,
        cancelReason,
        format: requestedFormat,
        startDate,
        endDate,
        startTime,
        endTime,
        registrationStartDate,
        applicationDeadline,
        registrationOverride,
        venueAddress,
        venueLat,
        venueLng,
      } = req.body as Record<string, unknown>;

      if (requestedFormat !== undefined && String(requestedFormat) !== String(event.format)) {
        res.status(400).json({
          code: 'STAGE_FORMAT_MISMATCH',
          message: 'Этап всегда привязан к формату мероприятия и не может иметь другой формат',
        });
        return;
      }

      const nextTitle =
        title !== undefined ? String(title).trim().slice(0, 180) : String(existing.title);
      if (!nextTitle) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Название этапа не может быть пустым'});
        return;
      }

      const nextMetric =
        metricType !== undefined ? String(metricType) : String(existing.metric_type);
      if (!isMetricAllowedForFormat(event.format, nextMetric)) {
        res.status(400).json({
          code: 'STAGE_METRIC_MISMATCH',
          message: 'Выбранная метрика оценки недоступна для формата этого мероприятия',
        });
        return;
      }

      const nextStatus = status !== undefined ? String(status) : String(existing.status);
      if (!['pending', 'active', 'published', 'cancelled'].includes(nextStatus)) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Недопустимый статус этапа'});
        return;
      }

      let nextStartDate = existing.start_date ? String(existing.start_date) : null;
      if (startDate !== undefined) {
        const c = parseOptionalIsoDate(startDate, 'Дата начала');
        if (!c.ok) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.message});
          return;
        }
        nextStartDate = c.value;
      }

      let nextEndDate = existing.end_date ? String(existing.end_date) : null;
      if (endDate !== undefined) {
        const c = parseOptionalIsoDate(endDate, 'Дата окончания');
        if (!c.ok) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.message});
          return;
        }
        nextEndDate = c.value;
      }

      if (nextStartDate && nextEndDate && nextEndDate < nextStartDate) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Дата окончания этапа не может быть раньше даты начала',
        });
        return;
      }

      const existingRegStart = existing.registration_start_date
        ? String(existing.registration_start_date)
        : null;
      let nextRegStartDate = existingRegStart;
      if (registrationStartDate !== undefined) {
        const c = parseOptionalIsoDate(
          registrationStartDate,
          'Дата открытия регистрации этапа',
        );
        if (!c.ok) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.message});
          return;
        }
        nextRegStartDate = c.value;
      }

      const existingDeadline = existing.application_deadline
        ? String(existing.application_deadline)
        : null;
      let nextDeadline = existingDeadline;
      if (applicationDeadline !== undefined) {
        const c = parseOptionalIsoDate(applicationDeadline, 'Дедлайн заявок этапа');
        if (!c.ok) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.message});
          return;
        }
        nextDeadline = c.value;
      }

      const effectiveStageDeadline = nextDeadline || event.application_deadline;
      if (nextRegStartDate && effectiveStageDeadline && nextRegStartDate > effectiveStageDeadline) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Дата открытия регистрации этапа не может быть позже даты её закрытия',
        });
        return;
      }

      let nextRegOverride = existing.registration_override
        ? String(existing.registration_override)
        : null;
      if (registrationOverride !== undefined) {
        if (
          registrationOverride !== null &&
          registrationOverride !== 'open' &&
          registrationOverride !== 'closed'
        ) {
          res.status(400).json({
            code: 'VALIDATION_ERROR',
            message: 'Некорректное значение режима регистрации этапа',
          });
          return;
        }
        nextRegOverride = registrationOverride ? String(registrationOverride) : null;
      } else if (nextRegStartDate !== existingRegStart || nextDeadline !== existingDeadline) {
        nextRegOverride = null;
      }

      let nextStartTime = existing.start_time ? String(existing.start_time) : null;
      if (startTime !== undefined) {
        const c = parseOptionalTimeHm(startTime, 'Время начала');
        if (!c.ok) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.message});
          return;
        }
        nextStartTime = c.value;
      }

      let nextEndTime = existing.end_time ? String(existing.end_time) : null;
      if (endTime !== undefined) {
        const c = parseOptionalTimeHm(endTime, 'Время окончания');
        if (!c.ok) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: c.message});
          return;
        }
        nextEndTime = c.value;
      }

      let nextVenueAddress = existing.venue_address ? String(existing.venue_address) : null;
      let nextVenueLat =
        existing.venue_lat !== null && existing.venue_lat !== undefined
          ? Number(existing.venue_lat)
          : null;
      let nextVenueLng =
        existing.venue_lng !== null && existing.venue_lng !== undefined
          ? Number(existing.venue_lng)
          : null;
      if (venueAddress !== undefined || venueLat !== undefined || venueLng !== undefined) {
        const vc = parseOptionalVenueCoords(
          venueAddress !== undefined ? venueAddress : nextVenueAddress,
          venueLat !== undefined ? venueLat : nextVenueLat,
          venueLng !== undefined ? venueLng : nextVenueLng,
        );
        if (!vc.ok) {
          res.status(400).json({code: 'INVALID_VENUE_COORDS', message: vc.message});
          return;
        }
        nextVenueAddress = vc.address;
        nextVenueLat = vc.lat;
        nextVenueLng = vc.lng;
      }

      const nextDescription =
        description !== undefined
          ? typeof description === 'string' && description.trim()
            ? description.trim().slice(0, 1500)
            : null
          : existing.description
            ? String(existing.description)
            : null;
      const nextStageOrder =
        stageOrder !== undefined && Number.isFinite(Number(stageOrder)) && Number(stageOrder) >= 1
          ? Math.floor(Number(stageOrder))
          : Number(existing.stage_order);
      const nextJudgesCount =
        judgesCount !== undefined && Number.isFinite(Number(judgesCount))
          ? Math.max(1, Math.floor(Number(judgesCount)))
          : Number(existing.judges_count);
      const nextPublishedAt =
        nextStatus === 'published'
          ? existing.published_at || new Date().toISOString()
          : null;
      const nextCancelReason =
        nextStatus === 'cancelled'
          ? cancelReason !== undefined
            ? typeof cancelReason === 'string' && cancelReason.trim()
              ? cancelReason.trim().slice(0, 500)
              : null
            : existing.cancel_reason
              ? String(existing.cancel_reason)
              : null
          : null;
      const nextCancelledAt =
        nextStatus === 'cancelled'
          ? existing.cancelled_at || new Date().toISOString()
          : null;

      await dbRun(
        `UPDATE stages SET
          title = ?, description = ?, stage_order = ?, metric_type = ?, judges_count = ?, status = ?,
          start_date = ?, end_date = ?, start_time = ?, end_time = ?,
          registration_start_date = ?, application_deadline = ?, registration_override = ?,
          venue_address = ?, venue_lat = ?, venue_lng = ?, cancel_reason = ?, cancelled_at = ?, published_at = ?
         WHERE id = ? AND event_id = ?`,
        nextTitle,
        nextDescription,
        nextStageOrder,
        nextMetric,
        nextJudgesCount,
        nextStatus,
        nextStartDate,
        nextEndDate,
        nextStartTime,
        nextEndTime,
        nextRegStartDate,
        nextDeadline,
        nextRegOverride,
        nextVenueAddress,
        nextVenueLat,
        nextVenueLng,
        nextCancelReason,
        nextCancelledAt,
        nextPublishedAt,
        stageId,
        eventId,
      );
      invalidateEventCache(eventId);
      const [stage, items] = await Promise.all([
        dbGet(`SELECT * FROM stages WHERE id = ?`, stageId),
        dbAll(`SELECT * FROM stages WHERE event_id = ? ORDER BY stage_order ASC, id ASC`, eventId),
      ]);
      res.json({ok: true, stage, items});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/stages/:stageId/registration`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const stageId = Number(req.params.stageId);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Управлять регистрацией этапа может только организатор этого мероприятия или владелец платформы',
        });
        return;
      }

      const action = (req.body as {action?: unknown} | undefined)?.action;
      if (action !== 'open' && action !== 'close' && action !== 'auto') {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Укажите корректное действие: open, close или auto',
        });
        return;
      }

      const [event, existing] = await Promise.all([
        dbGet<{id: number; status: string; start_date: string; end_date: string}>(
          `SELECT id, status, start_date, end_date FROM events WHERE id = ?`,
          eventId,
        ),
        dbGet<{
          id: number;
          status: string;
          start_date: string | null;
          end_date: string | null;
        }>(
          `SELECT id, status, start_date, end_date FROM stages WHERE id = ? AND event_id = ?`,
          stageId,
          eventId,
        ),
      ]);
      if (!event) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (!existing) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }
      if (event.status === 'cancelled' || existing.status === 'cancelled') {
        res.status(409).json({
          code: 'STAGE_CANCELLED',
          message: 'Этап или мероприятие отменено — управление регистрацией недоступно',
        });
        return;
      }
      if (hasStageEnded(existing, event)) {
        res.status(409).json({
          code: 'STAGE_ENDED',
          message: 'Этап уже завершён — регистрация больше недоступна',
        });
        return;
      }

      const nextOverride =
        action === 'auto' ? null : action === 'close' ? 'closed' : 'open';
      await dbRun(
        `UPDATE stages SET registration_override = ? WHERE id = ? AND event_id = ?`,
        nextOverride,
        stageId,
        eventId,
      );

      invalidateEventCache(eventId);
      const [stage, items] = await Promise.all([
        dbGet(`SELECT * FROM stages WHERE id = ?`, stageId),
        dbAll(`SELECT * FROM stages WHERE event_id = ? ORDER BY stage_order ASC, id ASC`, eventId),
      ]);
      res.json({ok: true, registration_override: nextOverride, stage, items});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/stages/:stageId/cancel`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const stageId = Number(req.params.stageId);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Отменить этап может только организатор этого мероприятия или владелец платформы',
        });
        return;
      }

      const [event, existing] = await Promise.all([
        dbGet<{id: number; title: string; start_date: string}>(
          `SELECT id, title, start_date FROM events WHERE id = ?`,
          eventId,
        ),
        dbGet<{
          id: number;
          title: string;
          status: string;
          start_date: string | null;
          start_time: string | null;
        }>(
          `SELECT id, title, status, start_date, start_time FROM stages WHERE id = ? AND event_id = ?`,
          stageId,
          eventId,
        ),
      ]);
      if (!event) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (!existing) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }
      if (hasStageStarted(existing, event)) {
        res.status(409).json({
          code: 'STAGE_ALREADY_STARTED',
          message: 'Этап уже начался — его нельзя отменить',
        });
        return;
      }

      const rawReason = (req.body as {reason?: unknown} | undefined)?.reason;
      const cleanReason =
        typeof rawReason === 'string' && rawReason.trim()
          ? rawReason.trim().slice(0, 500)
          : null;

      await dbRun(
        `UPDATE stages
         SET status = 'cancelled', cancel_reason = ?, cancelled_at = datetime('now')
         WHERE id = ? AND event_id = ?`,
        cleanReason,
        stageId,
        eventId,
      );

      if (existing.status !== 'cancelled') {
        const recipients = await dbAll<{id: number; email: string}>(
          `SELECT DISTINCT u.id, u.email
           FROM applications a
           JOIN users u ON u.id = a.user_id
           WHERE a.event_id = ? AND a.stage_id = ?`,
          eventId,
          stageId,
        );
        const reasonSuffix = cleanReason ? ` Причина: ${cleanReason}` : '';
        await Promise.all(
          recipients.map((r) =>
            queueEmailNotification({
              userId: r.id,
              recipientEmail: r.email,
              type: 'stage_cancelled',
              subject: `Этап отменён: ${existing.title} (${event.title})`,
              body: `Организатор отменил этап «${existing.title}» мероприятия «${event.title}».${reasonSuffix}`,
              eventId,
            }),
          ),
        );
      }

      invalidateEventCache(eventId);
      const [stage, items] = await Promise.all([
        dbGet(`SELECT * FROM stages WHERE id = ?`, stageId),
        dbAll(`SELECT * FROM stages WHERE event_id = ? ORDER BY stage_order ASC, id ASC`, eventId),
      ]);
      res.json({ok: true, stage, items});
    }),
  );

  app.delete(
    `${apiPrefix}/events/:id/stages/:stageId`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const stageId = Number(req.params.stageId);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageLifecycle) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Удалить этап может только организатор этого мероприятия или владелец платформы',
        });
        return;
      }

      const [event, existing] = await Promise.all([
        dbGet<{id: number; title: string; start_date: string}>(
          `SELECT id, title, start_date FROM events WHERE id = ?`,
          eventId,
        ),
        dbGet<{
          id: number;
          title: string;
          status: string;
          start_date: string | null;
          start_time: string | null;
        }>(
          `SELECT id, title, status, start_date, start_time FROM stages WHERE id = ? AND event_id = ?`,
          stageId,
          eventId,
        ),
      ]);
      if (!event) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (!existing) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }
      if (hasStageStarted(existing, event)) {
        res.status(409).json({
          code: 'STAGE_ALREADY_STARTED',
          message: 'Этап уже начался — его нельзя удалить',
        });
        return;
      }

      const resCnt = await dbGet<{cnt: number | string}>(
        `SELECT COUNT(*) AS cnt FROM results WHERE stage_id = ?`,
        stageId,
      );
      if (Number(resCnt?.cnt ?? 0) > 0) {
        res.status(409).json({
          code: 'STAGE_HAS_RESULTS',
          message: 'Нельзя удалить этап, по которому уже внесены судейские оценки',
        });
        return;
      }

      const recipients = await dbAll<{id: number; email: string}>(
        `SELECT DISTINCT u.id, u.email
         FROM applications a
         JOIN users u ON u.id = a.user_id
         WHERE a.event_id = ? AND a.stage_id = ?`,
        eventId,
        stageId,
      );

      await dbRun(
        `UPDATE applications SET stage_id = NULL WHERE stage_id = ? AND event_id = ?`,
        stageId,
        eventId,
      );
      await dbRun(`DELETE FROM stages WHERE id = ? AND event_id = ?`, stageId, eventId);

      await Promise.all(
        recipients.map((r) =>
          queueEmailNotification({
            userId: r.id,
            recipientEmail: r.email,
            type: 'stage_deleted',
            subject: `Этап удалён: ${existing.title} (${event.title})`,
            body: `Организатор удалил этап «${existing.title}» мероприятия «${event.title}». Ваша заявка сохранена в рамках мероприятия.`,
            eventId,
          }),
        ),
      );

      invalidateEventCache(eventId);
      const items = await dbAll(
        `SELECT * FROM stages WHERE event_id = ? ORDER BY stage_order ASC, id ASC`,
        eventId,
      );
      res.json({ok: true, items});
    }),
  );

  // ---------------- APPLICATIONS & AUTO-ACCOUNT ----------------
  app.get(
    `${apiPrefix}/events/:id/applications`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canObserve) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Нет доступа к заявкам мероприятия'});
        return;
      }
      const [apps, values] = await Promise.all([
        dbAll<Record<string, unknown>>(
          `SELECT a.*, u.full_name AS participant_name, u.email AS participant_email,
                  st.title AS stage_title, st.start_date AS stage_start_date,
                  st.start_time AS stage_start_time, st.venue_address AS stage_venue_address
           FROM applications a
           JOIN users u ON u.id = a.user_id
           LEFT JOIN stages st ON st.id = a.stage_id
           WHERE a.event_id = ?
           ORDER BY a.created_at DESC`,
          eventId,
        ),
        dbAll<{
          application_id: number;
          form_field_id: number;
          value: string;
          label: string;
          field_key: string;
        }>(
          `SELECT av.application_id, av.form_field_id, av.value, ff.label, ff.field_key
           FROM application_values av
           JOIN form_fields ff ON ff.id = av.form_field_id
           JOIN applications a ON a.id = av.application_id
           WHERE a.event_id = ?`,
          eventId,
        ),
      ]);

      const valMap = new Map<number, Array<{fieldId: number; key: string; label: string; value: string}>>();
      for (const v of values) {
        const list = valMap.get(v.application_id) ?? [];
        list.push({fieldId: v.form_field_id, key: v.field_key, label: v.label, value: v.value});
        valMap.set(v.application_id, list);
      }

      res.json({
        items: apps.map((a) => ({
          ...a,
          values: valMap.get(Number(a.id)) ?? [],
        })),
      });
    }),
  );

  app.get(
    `${apiPrefix}/events/:id/applications/export`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message:
            'Выгружать заявки могут только создатель, администратор или организатор этого мероприятия, а также владелец портала',
        });
        return;
      }

      const [apps, eventFields, values] = await Promise.all([
        dbAll<Record<string, unknown>>(
          `SELECT a.*, u.full_name AS participant_name, u.email AS participant_email,
                  st.title AS stage_title
           FROM applications a
           JOIN users u ON u.id = a.user_id
           LEFT JOIN stages st ON st.id = a.stage_id
           WHERE a.event_id = ?
           ORDER BY a.created_at DESC`,
          eventId,
        ),
        dbAll<{id: number; label: string}>(
          `SELECT id, label FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
          eventId,
        ),
        dbAll<{application_id: number; form_field_id: number; value: string}>(
          `SELECT av.application_id, av.form_field_id, av.value
           FROM application_values av
           JOIN applications a ON a.id = av.application_id
           WHERE a.event_id = ?`,
          eventId,
        ),
      ]);

      const byAppField = new Map<string, string>();
      for (const v of values) {
        byAppField.set(`${v.application_id}:${v.form_field_id}`, v.value);
      }

      const escapeCsvCell = (raw: unknown): string => {
        let s = String(raw ?? '');
        if (/^\s*[=+\-@\t\r]/.test(s)) {
          s = `'${s}`;
        }
        if (/[";\n\r,]/.test(s)) {
          return `"${s.replace(/"/g, '""')}"`;
        }
        return s;
      };

      const headers = [
        'ID',
        'Участник',
        'Email',
        'Этап',
        'Статус',
        'Команда',
        'Капитан',
        'Дата подачи',
        'Причина отклонения',
        ...eventFields.map((f) => f.label),
      ];

      const lines = [
        headers.map(escapeCsvCell).join(';'),
        ...apps.map((a) => {
          const row = [
            a.id,
            a.participant_name,
            a.participant_email,
            a.stage_title ?? '',
            a.status,
            a.team_name ?? '',
            a.is_captain ? 'Да' : 'Нет',
            a.submitted_at ?? a.created_at ?? '',
            a.rejection_reason ?? '',
            ...eventFields.map((f) => byAppField.get(`${a.id}:${f.id}`) ?? ''),
          ];
          return row.map(escapeCsvCell).join(';');
        }),
      ];

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="applications_event_${eventId}.csv"`,
      );
      res.send(`\uFEFF${lines.join('\n')}`);
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/applications`,
    optionalAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const event = await dbGet<Record<string, unknown>>(
        `SELECT * FROM events WHERE id = ?`,
        eventId,
      );

      if (!event) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }

      const callerAccess = req.authUser
        ? await getEffectiveEventAccess(req.authUser.id, eventId)
        : null;
      if (event.status === 'cancelled') {
        res.status(409).json({
          code: 'EVENT_CANCELLED',
          message: 'Регистрация закрыта: мероприятие отменено организатором',
        });
        return;
      }
      if (event.status !== 'published' && !callerAccess?.canManageEvent) {
        res.status(404).json({code: 'EVENT_HIDDEN', message: 'Мероприятие скрыто или не опубликовано'});
        return;
      }

      const {
        values = {},
        stageId,
        teamName,
        isCaptain = false,
        submitNow = false,
        pdnConsent = false,
        guestEmail,
        guestFullName,
        guestPassword,
        inviteToken,
      } = req.body as {
        values?: Record<string, string>;
        stageId?: number | null;
        teamName?: string;
        isCaptain?: boolean;
        submitNow?: boolean;
        pdnConsent?: boolean;
        guestEmail?: string;
        guestFullName?: string;
        guestPassword?: string;
        inviteToken?: string;
      };

      if (!pdnConsent) {
        res.status(400).json({
          code: 'PDN_CONSENT_REQUIRED',
          message: 'Необходимо согласие на обработку персональных данных',
        });
        return;
      }

      const eventStages = await dbAll<{
        id: number;
        stage_order: number;
        status: string;
        start_date: string | null;
        end_date: string | null;
        start_time: string | null;
        end_time: string | null;
        registration_start_date: string | null;
        application_deadline: string | null;
        registration_override: string | null;
      }>(
        `SELECT id, stage_order, status, start_date, end_date, start_time, end_time,
                registration_start_date, application_deadline, registration_override
         FROM stages WHERE event_id = ? ORDER BY stage_order ASC, id ASC`,
        eventId,
      );

      const eventScheduleLike = {
        status: String(event.status),
        start_date: event.start_date ? String(event.start_date) : null,
        end_date: event.end_date ? String(event.end_date) : null,
        registration_start_date: event.registration_start_date
          ? String(event.registration_start_date)
          : null,
        application_deadline: event.application_deadline
          ? String(event.application_deadline)
          : null,
        registration_override: event.registration_override
          ? String(event.registration_override)
          : null,
      };

      let resolvedStageId: number | null = null;
      if (stageId !== undefined && stageId !== null) {
        const matched = eventStages.find((st) => Number(st.id) === Number(stageId));
        if (!matched) {
          res.status(400).json({
            code: 'STAGE_NOT_FOUND',
            message: 'Выбранный этап не принадлежит этому мероприятию',
          });
          return;
        }
        const stageReg = resolveStageRegistrationState(matched, eventScheduleLike);
        if (!stageReg.isOpen) {
          const blocked = buildRegistrationBlockedPayload(stageReg, 'этап');
          res.status(409).json(blocked);
          return;
        }
        resolvedStageId = Number(matched.id);
      } else if (eventStages.length > 0) {
        const nearest = pickNearestStage(eventStages, eventScheduleLike);
        if (!nearest) {
          res.status(409).json({
            code: 'STAGE_CANCELLED',
            message: 'Все этапы мероприятия отменены — подача заявок приостановлена',
          });
          return;
        }
        const stageReg = resolveStageRegistrationState(nearest, eventScheduleLike);
        if (!stageReg.isOpen) {
          const blocked = buildRegistrationBlockedPayload(stageReg, 'этап');
          res.status(409).json(blocked);
          return;
        }
        resolvedStageId = Number(nearest.id);
      } else {
        const eventReg = resolveEventRegistrationState(eventScheduleLike);
        if (!eventReg.isOpen) {
          const blocked = buildRegistrationBlockedPayload(eventReg, 'мероприятие');
          res.status(409).json(blocked);
          return;
        }
      }

      if (req.authUser && callerAccess) {
        if (callerAccess.staffConflictBlocked) {
          res.status(409).json({
            code: 'STAFF_PARTICIPATION_FORBIDDEN',
            message:
              'Вы являетесь организатором, судьёй или наблюдателем этого мероприятия. Подача заявки запрещена настройкой мероприятия (allow_staff_participation = false).',
          });
          return;
        }
        const existingApp = await dbGet<{id: number}>(
          `SELECT id FROM applications WHERE event_id = ? AND user_id = ?`,
          eventId,
          req.authUser.id,
        );
        if (existingApp) {
          res.status(409).json({
            code: 'DUPLICATE_APPLICATION',
            message: 'Вы уже создали заявку на это мероприятие',
          });
          return;
        }
      }

      const cleanInviteToken = typeof inviteToken === 'string' ? inviteToken.trim() : '';
      let verifiedInvite: {
        id: number;
        expires_at: string;
        usage_limit: number;
        used_count: number;
        team_name: string;
      } | null = null;

      if (event.invite_only && !cleanInviteToken) {
        res.status(403).json({
          code: 'INVITE_ONLY_EVENT',
          message: 'Участие в этом мероприятии возможно только по приглашению',
        });
        return;
      }

      if (cleanInviteToken) {
        const inv = await dbGet<{
          id: number;
          expires_at: string;
          usage_limit: number;
          used_count: number;
          team_name: string;
        }>(
          `SELECT i.id, i.expires_at, i.usage_limit, i.used_count, t.name AS team_name
           FROM invites i
           JOIN teams t ON t.id = i.team_id
           WHERE i.token = ? AND i.event_id = ?`,
          cleanInviteToken,
          eventId,
        );
        if (!inv) {
          res.status(403).json({
            code: 'INVITE_NOT_FOUND',
            message: 'Приглашение недействительно для этого мероприятия',
          });
          return;
        }
        const today = new Date().toISOString().slice(0, 10);
        if (today > String(inv.expires_at)) {
          res.status(410).json({
            code: 'INVITE_EXPIRED',
            message: 'Срок действия приглашения истёк',
          });
          return;
        }
        if (Number(inv.used_count) >= Number(inv.usage_limit)) {
          res.status(409).json({
            code: 'INVITE_LIMIT_REACHED',
            message: 'Лимит использований приглашения исчерпан',
          });
          return;
        }
        verifiedInvite = inv;
      }

      const validationErrors = await validateApplicationValues(eventId, values, !submitNow);
      if (validationErrors.length > 0) {
        res.status(400).json({
          code: 'FORM_VALIDATION_FAILED',
          message: validationErrors[0].message,
          details: validationErrors,
        });
        return;
      }

      const cleanTeam = verifiedInvite
        ? verifiedInvite.team_name
        : teamName
          ? teamName.trim()
          : null;
      if (cleanTeam) {
        const existingTeam = await dbGet<{id: number}>(
          `SELECT id FROM teams WHERE event_id = ? AND LOWER(name) = LOWER(?)`,
          eventId,
          cleanTeam,
        );
        if (existingTeam) {
          const cntRow = await dbGet<{cnt: number | string}>(
            `SELECT COUNT(*) AS cnt FROM team_members WHERE team_id = ?`,
            existingTeam.id,
          );
          const teamLimitVal = Number(event.team_limit ?? 0);
          if (teamLimitVal > 0 && Number(cntRow?.cnt ?? 0) >= teamLimitVal) {
            res.status(409).json({
              code: 'TEAM_LIMIT_EXCEEDED',
              message: `Лимит участников команды «${cleanTeam}» исчерпан (${event.team_limit} чел.)`,
            });
            return;
          }
        }
      }

      let activeUser = req.authUser;
      let issuedToken: string | null = null;
      if (!activeUser) {
        const cleanEmail = (guestEmail || '').trim().toLowerCase();
        const cleanName = (guestFullName || '').trim();
        if (!cleanEmail || !cleanEmail.includes('@') || !cleanName) {
          res.status(400).json({
            code: 'GUEST_INFO_REQUIRED',
            message: 'Укажите email и имя для автоматического создания учётной записи',
          });
          return;
        }

        const existingUser = await dbGet<{id: number}>(
          `SELECT id FROM users WHERE email = ?`,
          cleanEmail,
        );

        if (existingUser) {
          res.status(409).json({
            code: 'ACCOUNT_EXISTS_LOGIN_REQUIRED',
            message: 'Аккаунт с таким email уже существует. Войдите в систему, чтобы подать заявку.',
          });
          return;
        }

        const rawPass =
          guestPassword && guestPassword.length >= 6
            ? guestPassword
            : crypto.randomBytes(8).toString('hex');
        const verification = generateEmailVerificationPair();
        const r = await dbRun(
          `INSERT INTO users (email, full_name, password_hash, email_verified, verification_token, verification_link_hash, verification_expires_at, verification_attempts, pdn_consent)
           VALUES (?, ?, ?, 0, ?, ?, ?, 0, 1)`,
          cleanEmail,
          cleanName,
          hashPassword(rawPass),
          verification.code,
          verification.linkHash,
          verification.expiresAt,
        );
        const newUid = Number(r.lastInsertRowid);
        await assignUserRole(newUid, 'participant', 'global', null);

        const verifyUrl = `${resolvePublicBaseUrl(req)}/?verify_email=${verification.linkToken}`;
        const verifyMsg = buildEmailVerificationMessage({
          code: verification.code,
          verifyUrl,
          intro: `Учётная запись создана при подаче заявки на «${event.title}».`,
        });

        await queueEmailNotification({
          userId: newUid,
          recipientEmail: cleanEmail,
          type: 'account_auto_created',
          subject: 'Добро пожаловать в PlaceFest — учётная запись создана',
          body: verifyMsg.body,
          eventId,
          actionUrl: verifyMsg.actionUrl,
          actionLabel: verifyMsg.actionLabel,
        });

        activeUser = {
          id: newUid,
          email: cleanEmail,
          full_name: cleanName,
          email_verified: 0,
          banned: 0,
          is_demo: 0,
          two_fa_enabled: 0,
        };
        issuedToken = issueToken({id: newUid, email: cleanEmail});
      }

      let finalStatus: 'draft' | 'submitted' | 'accepted' = 'draft';
      if (submitNow) {
        finalStatus = event.auto_accept ? 'accepted' : 'submitted';
      }

      const appRes = await dbRun(
        `INSERT INTO applications (event_id, stage_id, user_id, status, team_name, is_captain, pdn_consent, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        eventId,
        resolvedStageId,
        activeUser.id,
        finalStatus,
        cleanTeam,
        isCaptain ? 1 : 0,
        submitNow ? new Date().toISOString() : null,
      );
      const appId = Number(appRes.lastInsertRowid);

      const validFieldRows = await dbAll<{id: number}>(
        `SELECT id FROM form_fields WHERE event_id = ?`,
        eventId,
      );
      const validFieldIds = new Set(validFieldRows.map((r) => Number(r.id)));

      for (const [fid, val] of Object.entries(values)) {
        const fieldId = Number(fid);
        if (!Number.isInteger(fieldId) || !validFieldIds.has(fieldId)) continue;
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          await dbRun(
            `INSERT INTO application_values (application_id, form_field_id, value)
             VALUES (?, ?, ?)
             ON CONFLICT (application_id, form_field_id) DO UPDATE SET value = EXCLUDED.value`,
            appId,
            fieldId,
            String(val).trim(),
          );
        }
      }

      if (finalStatus === 'accepted' && cleanTeam) {
        await syncTeamMembershipOnAccept(
          eventId,
          activeUser.id,
          cleanTeam,
          Boolean(isCaptain && !verifiedInvite),
          verifiedInvite ? 'invite' : 'direct',
        );
      }

      if (verifiedInvite) {
        await dbRun(
          `UPDATE invites SET used_count = used_count + 1 WHERE id = ?`,
          verifiedInvite.id,
        );
      }

      if (submitNow) {
        await queueEmailNotification({
          userId: activeUser.id,
          recipientEmail: activeUser.email,
          type: finalStatus === 'accepted' ? 'application_accepted' : 'application_submitted',
          subject:
            finalStatus === 'accepted'
              ? `Заявка принята: ${event.title}`
              : `Заявка подана: ${event.title}`,
          body:
            finalStatus === 'accepted'
              ? `Ваша заявка #${appId} на мероприятие «${event.title}» автоматически принята.`
              : `Ваша заявка #${appId} на мероприятие «${event.title}» отправлена организатору на рассмотрение.`,
          eventId,
        });
      }

      if (issuedToken) {
        setSessionCookie(req, res, issuedToken);
      }

      invalidateEventCache(eventId);
      res.status(201).json({
        id: appId,
        stage_id: resolvedStageId,
        status: finalStatus,
        token: issuedToken,
        user: issuedToken ? activeUser : undefined,
      });
    }),
  );

  app.get(
    `${apiPrefix}/applications/:id`,
    requireAuth,
    ah(async (req, res) => {
      const appId = Number(req.params.id);
      const appRow = await dbGet<Record<string, unknown>>(
        `SELECT * FROM applications WHERE id = ?`,
        appId,
      );
      if (!appRow) {
        res.status(404).json({code: 'APPLICATION_NOT_FOUND', message: 'Заявка не найдена'});
        return;
      }
      const access = await getEffectiveEventAccess(req.authUser!.id, Number(appRow.event_id));
      if (Number(appRow.user_id) !== req.authUser!.id && !access.canObserve) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Нет доступа к заявке'});
        return;
      }
      const vals = await dbAll<{form_field_id: number; value: string}>(
        `SELECT form_field_id, value FROM application_values WHERE application_id = ?`,
        appId,
      );
      const values: Record<string, string> = {};
      for (const v of vals) values[String(v.form_field_id)] = v.value;
      res.json({application: appRow, values});
    }),
  );

  app.patch(
    `${apiPrefix}/applications/:id`,
    requireAuth,
    ah(async (req, res) => {
      const appId = Number(req.params.id);
      const appRow = await dbGet<Record<string, string | number | null>>(
        `SELECT * FROM applications WHERE id = ?`,
        appId,
      );
      if (!appRow) {
        res.status(404).json({code: 'APPLICATION_NOT_FOUND', message: 'Заявка не найдена'});
        return;
      }

      const eventId = Number(appRow.event_id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      const isApplicant = Number(appRow.user_id) === req.authUser!.id;
      if (!isApplicant && !access.canManageEvent) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Нет прав для редактирования этой заявки',
        });
        return;
      }

      const event = (await dbGet<Record<string, unknown>>(
        `SELECT * FROM events WHERE id = ?`,
        eventId,
      ))!;
      if (!access.canManageEvent) {
        const eventScheduleLike = {
          status: String(event.status),
          start_date: event.start_date ? String(event.start_date) : null,
          end_date: event.end_date ? String(event.end_date) : null,
          registration_start_date: event.registration_start_date
            ? String(event.registration_start_date)
            : null,
          application_deadline: event.application_deadline
            ? String(event.application_deadline)
            : null,
          registration_override: event.registration_override
            ? String(event.registration_override)
            : null,
        };
        const appStage = appRow.stage_id
          ? await dbGet<Record<string, unknown>>(
              `SELECT * FROM stages WHERE id = ?`,
              Number(appRow.stage_id),
            )
          : null;
        const regState = appStage
          ? resolveStageRegistrationState(
              appStage as Record<string, string | null>,
              eventScheduleLike,
            )
          : resolveEventRegistrationState(eventScheduleLike);
        if (!regState.isOpen) {
          const blocked = buildRegistrationBlockedPayload(
            regState,
            appStage ? 'этап' : 'мероприятие',
          );
          res.status(409).json(blocked);
          return;
        }
      }

      const {
        values,
        teamName,
        isCaptain,
        status,
        rejectionReason,
      } = req.body as {
        values?: Record<string, string>;
        teamName?: string | null;
        isCaptain?: boolean;
        status?: 'draft' | 'submitted' | 'accepted' | 'rejected';
        rejectionReason?: string | null;
      };

      let nextStatus = String(appRow.status) as 'draft' | 'submitted' | 'accepted' | 'rejected';
      if (status !== undefined) {
        if (!access.canManageEvent) {
          res.status(403).json({
            code: 'FORBIDDEN',
            message: 'Только администратор или организатор может менять статус заявки',
          });
          return;
        }
        if (!['draft', 'submitted', 'accepted', 'rejected'].includes(status)) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: 'Недопустимый статус заявки'});
          return;
        }
        nextStatus = status;
      }

      const existingValRows = await dbAll<{form_field_id: number; value: string}>(
        `SELECT form_field_id, value FROM application_values WHERE application_id = ?`,
        appId,
      );
      const mergedValues: Record<string, string> = {};
      for (const row of existingValRows) {
        mergedValues[String(row.form_field_id)] = row.value;
      }
      if (values && typeof values === 'object') {
        for (const [fid, val] of Object.entries(values)) {
          mergedValues[String(fid)] = String(val ?? '');
        }
      }

      const validationErrors = await validateApplicationValues(
        eventId,
        mergedValues,
        nextStatus === 'draft' || access.canManageEvent,
      );
      if (validationErrors.length > 0) {
        res.status(400).json({
          code: 'FORM_VALIDATION_FAILED',
          message: validationErrors[0].message,
          details: validationErrors,
        });
        return;
      }

      const nextTeamName =
        teamName !== undefined
          ? teamName && String(teamName).trim()
            ? String(teamName).trim()
            : null
          : appRow.team_name
            ? String(appRow.team_name)
            : null;
      const nextIsCaptain =
        isCaptain !== undefined ? (isCaptain ? 1 : 0) : Number(appRow.is_captain ?? 0);

      if (nextStatus === 'accepted' && nextTeamName) {
        const sync = await syncTeamMembershipOnAccept(
          eventId,
          Number(appRow.user_id),
          nextTeamName,
          Boolean(nextIsCaptain),
        );
        if (!sync.ok) {
          res.status(409).json(sync.error);
          return;
        }
      }

      let nextRejectionReason = appRow.rejection_reason
        ? String(appRow.rejection_reason)
        : null;
      if (access.canManageEvent) {
        if (rejectionReason !== undefined) {
          nextRejectionReason =
            rejectionReason && String(rejectionReason).trim()
              ? String(rejectionReason).trim()
              : null;
        } else if (nextStatus !== 'rejected') {
          nextRejectionReason = null;
        }
      }

      const nextSubmittedAt =
        nextStatus !== 'draft' && !appRow.submitted_at
          ? new Date().toISOString()
          : appRow.submitted_at;

      await dbRun(
        `UPDATE applications
         SET team_name = ?, is_captain = ?, status = ?, rejection_reason = ?, submitted_at = ?
         WHERE id = ?`,
        nextTeamName,
        nextIsCaptain,
        nextStatus,
        nextRejectionReason,
        nextSubmittedAt,
        appId,
      );

      if (values && typeof values === 'object') {
        for (const [fid, val] of Object.entries(values)) {
          const fieldId = Number(fid);
          if (!Number.isFinite(fieldId) || fieldId <= 0) continue;
          const cleanVal = String(val ?? '').trim();
          if (!cleanVal) {
            await dbRun(
              `DELETE FROM application_values WHERE application_id = ? AND form_field_id = ?`,
              appId,
              fieldId,
            );
          } else {
            await dbRun(
              `INSERT INTO application_values (application_id, form_field_id, value)
               VALUES (?, ?, ?)
               ON CONFLICT (application_id, form_field_id) DO UPDATE SET value = EXCLUDED.value`,
              appId,
              fieldId,
              cleanVal,
            );
          }
        }
      }

      invalidateEventCache(eventId);
      res.json({ok: true, status: nextStatus});
    }),
  );

  app.post(
    `${apiPrefix}/applications/:id/submit`,
    requireAuth,
    ah(async (req, res) => {
      const appId = Number(req.params.id);
      const appRow = await dbGet<Record<string, unknown>>(
        `SELECT * FROM applications WHERE id = ?`,
        appId,
      );
      if (!appRow) {
        res.status(404).json({code: 'APPLICATION_NOT_FOUND', message: 'Заявка не найдена'});
        return;
      }
      if (Number(appRow.user_id) !== req.authUser!.id) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Нет доступа'});
        return;
      }

      const eventId = Number(appRow.event_id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (access.staffConflictBlocked) {
        res.status(409).json({
          code: 'STAFF_PARTICIPATION_FORBIDDEN',
          message: 'Подача заявки запрещена: у вас есть staff-роль в этом мероприятии',
        });
        return;
      }

      const event = (await dbGet<Record<string, unknown>>(
        `SELECT * FROM events WHERE id = ?`,
        eventId,
      ))!;
      const eventScheduleLike = {
        status: String(event.status),
        start_date: event.start_date ? String(event.start_date) : null,
        end_date: event.end_date ? String(event.end_date) : null,
        registration_start_date: event.registration_start_date
          ? String(event.registration_start_date)
          : null,
        application_deadline: event.application_deadline
          ? String(event.application_deadline)
          : null,
        registration_override: event.registration_override
          ? String(event.registration_override)
          : null,
      };
      const appStage = appRow.stage_id
        ? await dbGet<Record<string, unknown>>(
            `SELECT * FROM stages WHERE id = ?`,
            Number(appRow.stage_id),
          )
        : null;
      const regState = appStage
        ? resolveStageRegistrationState(
            appStage as Record<string, string | null>,
            eventScheduleLike,
          )
        : resolveEventRegistrationState(eventScheduleLike);
      if (!regState.isOpen) {
        const blocked = buildRegistrationBlockedPayload(
          regState,
          appStage ? 'этап' : 'мероприятие',
        );
        res.status(409).json(blocked);
        return;
      }

      const vals = await dbAll<{form_field_id: number; value: string}>(
        `SELECT form_field_id, value FROM application_values WHERE application_id = ?`,
        appId,
      );
      const valMap: Record<string, string> = {};
      for (const v of vals) valMap[String(v.form_field_id)] = v.value;

      const errs = await validateApplicationValues(eventId, valMap, false);
      if (errs.length > 0) {
        res.status(400).json({
          code: 'FORM_VALIDATION_FAILED',
          message: errs[0].message,
          details: errs,
        });
        return;
      }

      const nextStatus = event.auto_accept ? 'accepted' : 'submitted';

      await dbRun(
        `UPDATE applications SET status = ?, submitted_at = datetime('now') WHERE id = ?`,
        nextStatus,
        appId,
      );

      if (nextStatus === 'accepted' && appRow.team_name) {
        await syncTeamMembershipOnAccept(
          eventId,
          req.authUser!.id,
          String(appRow.team_name),
          Boolean(appRow.is_captain),
        );
      }

      await queueEmailNotification({
        userId: req.authUser!.id,
        recipientEmail: req.authUser!.email,
        type: nextStatus === 'accepted' ? 'application_accepted' : 'application_submitted',
        subject: `Статус заявки обновлён: ${event.title}`,
        body: `Заявка #${appId} переведена в статус «${nextStatus === 'accepted' ? 'Принята' : 'Подана'}».`,
        eventId,
      });

      invalidateEventCache(eventId);
      res.json({ok: true, status: nextStatus});
    }),
  );

  // Organizer review (accept / reject)
  app.post(
    `${apiPrefix}/applications/:id/review`,
    requireAuth,
    ah(async (req, res) => {
      const appId = Number(req.params.id);
      const appRow = await dbGet<Record<string, unknown>>(
        `SELECT * FROM applications WHERE id = ?`,
        appId,
      );
      if (!appRow) {
        res.status(404).json({code: 'APPLICATION_NOT_FOUND', message: 'Заявка не найдена'});
        return;
      }
      const eventId = Number(appRow.event_id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Только организатор может менять статус заявки'});
        return;
      }

      const {status, rejectionReason} = req.body as {
        status?: 'accepted' | 'rejected';
        rejectionReason?: string;
      };
      if (status !== 'accepted' && status !== 'rejected') {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Недопустимый статус'});
        return;
      }

      if (status === 'accepted' && appRow.team_name) {
        const sync = await syncTeamMembershipOnAccept(
          eventId,
          Number(appRow.user_id),
          String(appRow.team_name),
          Boolean(appRow.is_captain),
        );
        if (!sync.ok) {
          res.status(409).json(sync.error);
          return;
        }
      }

      await dbRun(
        `UPDATE applications SET status = ?, rejection_reason = ? WHERE id = ?`,
        status,
        rejectionReason ? String(rejectionReason).trim() : null,
        appId,
      );

      const [applicant, event] = await Promise.all([
        dbGet<{email: string}>(`SELECT email FROM users WHERE id = ?`, Number(appRow.user_id)),
        dbGet<{title: string}>(`SELECT title FROM events WHERE id = ?`, eventId),
      ]);
      if (applicant && event) {
        await queueEmailNotification({
          userId: Number(appRow.user_id),
          recipientEmail: applicant.email,
          type: status === 'accepted' ? 'application_accepted' : 'application_rejected',
          subject: `Заявка ${status === 'accepted' ? 'принята' : 'отклонена'}: ${event.title}`,
          body:
            status === 'accepted'
              ? `Ваша заявка #${appId} на «${event.title}» принята.`
              : `Ваша заявка #${appId} на «${event.title}» отклонена. ${rejectionReason || ''}`,
          eventId,
        });
      }

      invalidateEventCache(eventId);
      res.json({ok: true, status});
    }),
  );

  // ---------------- TEAMS & INVITES ----------------
  app.get(
    `${apiPrefix}/events/:id/teams`,
    optionalAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const ev = await dbGet<{status: string}>(`SELECT status FROM events WHERE id = ?`, eventId);
      if (!ev) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (ev.status !== 'published') {
        const access = await getEffectiveEventAccess(req.authUser?.id, eventId);
        if (!access.canObserve) {
          res.status(404).json({code: 'EVENT_HIDDEN', message: 'Мероприятие скрыто или не опубликовано'});
          return;
        }
      }
      const rawTeams = await dbAll<Record<string, unknown>>(
        `SELECT t.*, u.full_name AS captain_name,
                (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) AS members_count
         FROM teams t
         JOIN users u ON u.id = t.captain_user_id
         WHERE t.event_id = ?
         ORDER BY t.created_at ASC`,
        eventId,
      );
      const teams = rawTeams.map((t) => ({
        ...t,
        members_count: Number(t.members_count ?? 0),
      }));
      res.json({items: teams});
    }),
  );

  app.get(
    `${apiPrefix}/events/:id/teams/lookup`,
    optionalAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const ev = await dbGet<{id: number; status: string}>(
        `SELECT id, status FROM events WHERE id = ?`,
        eventId,
      );
      if (!ev) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (ev.status !== 'published') {
        const access = await getEffectiveEventAccess(req.authUser?.id, eventId);
        if (!access.canObserve) {
          res.status(404).json({code: 'EVENT_HIDDEN', message: 'Мероприятие скрыто или не опубликовано'});
          return;
        }
      }
      const name = String(req.query.name || '').trim();
      if (!name) {
        res.json({found: false});
        return;
      }
      const team = await dbGet<Record<string, unknown>>(
        `SELECT t.id, t.name, t.captain_user_id, u.full_name AS captain_name,
                (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) AS members_count,
                e.team_limit
         FROM teams t
         JOIN users u ON u.id = t.captain_user_id
         JOIN events e ON e.id = t.event_id
         WHERE t.event_id = ? AND LOWER(t.name) = LOWER(?)`,
        eventId,
        name,
      );

      if (!team) {
        res.json({found: false});
        return;
      }
      res.json({
        found: true,
        team: {
          ...team,
          members_count: Number(team.members_count ?? 0),
        },
      });
    }),
  );

  app.get(
    `${apiPrefix}/teams/:id/members`,
    requireAuth,
    ah(async (req, res) => {
      const teamId = Number(req.params.id);
      const team = await dbGet<{id: number; event_id: number; name: string; captain_user_id: number}>(
        `SELECT * FROM teams WHERE id = ?`,
        teamId,
      );
      if (!team) {
        res.status(404).json({code: 'TEAM_NOT_FOUND', message: 'Команда не найдена'});
        return;
      }
      const [isMember, access] = await Promise.all([
        dbGet(`SELECT 1 AS ok FROM team_members WHERE team_id = ? AND user_id = ?`, teamId, req.authUser!.id),
        getEffectiveEventAccess(req.authUser!.id, team.event_id),
      ]);
      if (!isMember && !access.canObserve) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Доступ только для участников команды'});
        return;
      }

      const members = await dbAll(
        `SELECT tm.*, u.full_name, u.email
         FROM team_members tm
         JOIN users u ON u.id = tm.user_id
         WHERE tm.team_id = ?
         ORDER BY tm.joined_at ASC`,
        teamId,
      );

      const invites =
        team.captain_user_id === req.authUser!.id || access.canManageEvent
          ? await dbAll(`SELECT * FROM invites WHERE team_id = ? ORDER BY created_at DESC`, teamId)
          : [];

      res.json({team, members, invites});
    }),
  );

  app.delete(
    `${apiPrefix}/teams/:id/members/:userId`,
    requireAuth,
    ah(async (req, res) => {
      const teamId = Number(req.params.id);
      const targetUserId = Number(req.params.userId);
      const team = await dbGet<{id: number; event_id: number; name: string; captain_user_id: number}>(
        `SELECT * FROM teams WHERE id = ?`,
        teamId,
      );
      if (!team) {
        res.status(404).json({code: 'TEAM_NOT_FOUND', message: 'Команда не найдена'});
        return;
      }
      const access = await getEffectiveEventAccess(req.authUser!.id, team.event_id);
      if (team.captain_user_id !== req.authUser!.id && !access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Только капитан может исключать участников'});
        return;
      }
      if (targetUserId === team.captain_user_id) {
        res.status(400).json({code: 'CANNOT_KICK_CAPTAIN', message: 'Капитан не может исключить сам себя'});
        return;
      }
      await dbRun(`DELETE FROM team_members WHERE team_id = ? AND user_id = ?`, teamId, targetUserId);
      await dbRun(
        `UPDATE applications SET team_name = NULL WHERE event_id = ? AND user_id = ?`,
        team.event_id,
        targetUserId,
      );
      res.json({ok: true});
    }),
  );

  app.post(
    `${apiPrefix}/teams/:id/leave`,
    requireAuth,
    ah(async (req, res) => {
      const teamId = Number(req.params.id);
      const {newTeamName} = req.body as {newTeamName?: string};
      const team = await dbGet<{id: number; event_id: number; name: string; captain_user_id: number}>(
        `SELECT * FROM teams WHERE id = ?`,
        teamId,
      );
      if (!team) {
        res.status(404).json({code: 'TEAM_NOT_FOUND', message: 'Команда не найдена'});
        return;
      }

      const event = (await dbGet<{application_deadline: string; team_limit: number}>(
        `SELECT application_deadline, team_limit FROM events WHERE id = ?`,
        team.event_id,
      ))!;
      const today = new Date().toISOString().slice(0, 10);
      if (today > event.application_deadline) {
        res.status(409).json({
          code: 'DEADLINE_PASSED',
          message: 'Выход или смена команды невозможны после окончания приёма заявок',
        });
        return;
      }

      await dbRun(`DELETE FROM team_members WHERE team_id = ? AND user_id = ?`, teamId, req.authUser!.id);

      if (newTeamName && newTeamName.trim()) {
        const sync = await syncTeamMembershipOnAccept(
          team.event_id,
          req.authUser!.id,
          newTeamName.trim(),
          false,
          'direct',
        );
        if (!sync.ok) {
          res.status(409).json(sync.error);
          return;
        }
        await dbRun(
          `UPDATE applications SET team_name = ?, is_captain = 0 WHERE event_id = ? AND user_id = ?`,
          newTeamName.trim(),
          team.event_id,
          req.authUser!.id,
        );
      } else {
        await dbRun(
          `UPDATE applications SET team_name = NULL, is_captain = 0 WHERE event_id = ? AND user_id = ?`,
          team.event_id,
          req.authUser!.id,
        );
      }

      res.json({ok: true});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/invites`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const {usageLimit = 5} = req.body as {usageLimit?: number};

      const team = await dbGet<{id: number; name: string; captain_user_id: number}>(
        `SELECT * FROM teams WHERE event_id = ? AND captain_user_id = ?`,
        eventId,
        req.authUser!.id,
      );

      if (!team) {
        res.status(403).json({
          code: 'CAPTAIN_REQUIRED',
          message: 'Только капитан принятой команды может создавать инвайт-ссылки',
        });
        return;
      }

      const event = (await dbGet<{application_deadline: string}>(
        `SELECT application_deadline FROM events WHERE id = ?`,
        eventId,
      ))!;

      const token = crypto.randomBytes(5).toString('hex').toUpperCase();
      const r = await dbRun(
        `INSERT INTO invites (event_id, team_id, captain_user_id, token, expires_at, usage_limit)
         VALUES (?, ?, ?, ?, ?, ?)`,
        eventId,
        team.id,
        req.authUser!.id,
        token,
        event.application_deadline,
        Math.max(1, Math.min(50, Number(usageLimit))),
      );

      res.status(201).json({
        id: Number(r.lastInsertRowid),
        token,
        expiresAt: event.application_deadline,
        usageLimit: Math.max(1, Math.min(50, Number(usageLimit))),
      });
    }),
  );

  app.get(
    `${apiPrefix}/invites/:token`,
    ah(async (req, res) => {
      const token = String(req.params.token).trim();
      const invite = await dbGet<Record<string, unknown>>(
        `SELECT i.*, e.title AS event_title, e.application_deadline, e.team_limit,
                t.name AS team_name, u.full_name AS captain_name,
                (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) AS members_count
         FROM invites i
         JOIN events e ON e.id = i.event_id
         JOIN teams t ON t.id = i.team_id
         JOIN users u ON u.id = i.captain_user_id
         WHERE i.token = ?`,
        token,
      );

      if (!invite) {
        res.status(404).json({code: 'INVITE_NOT_FOUND', message: 'Приглашение не найдено'});
        return;
      }

      const membersCount = Number(invite.members_count ?? 0);
      const today = new Date().toISOString().slice(0, 10);
      const expired = today > String(invite.expires_at);
      const exhausted = Number(invite.used_count) >= Number(invite.usage_limit);
      const inviteTeamLimit = Number(invite.team_limit ?? 0);
      const teamFull = inviteTeamLimit > 0 && membersCount >= inviteTeamLimit;

      res.json({
        invite: {...invite, members_count: membersCount},
        valid: !expired && !exhausted && !teamFull,
        reason: expired
          ? 'Срок действия ссылки истёк (дедлайн заявок прошёл)'
          : exhausted
            ? 'Превышен лимит использований ссылки'
            : teamFull
              ? `Команда уже укомплектована (лимит ${invite.team_limit} чел.)`
              : null,
      });
    }),
  );

  app.post(
    `${apiPrefix}/invites/:token/accept`,
    requireAuth,
    ah(async (req, res) => {
      const token = String(req.params.token).trim();
      const invite = await dbGet<Record<string, unknown>>(
        `SELECT i.*, e.application_deadline, e.team_limit, e.auto_accept, t.name AS team_name
         FROM invites i
         JOIN events e ON e.id = i.event_id
         JOIN teams t ON t.id = i.team_id
         WHERE i.token = ?`,
        token,
      );

      if (!invite) {
        res.status(404).json({code: 'INVITE_NOT_FOUND', message: 'Приглашение не найдено'});
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      if (today > String(invite.expires_at)) {
        res.status(410).json({code: 'INVITE_EXPIRED', message: 'Срок действия инвайта истёк'});
        return;
      }
      if (Number(invite.used_count) >= Number(invite.usage_limit)) {
        res.status(409).json({code: 'INVITE_LIMIT_REACHED', message: 'Лимит использований инвайта исчерпан'});
        return;
      }

      const eventId = Number(invite.event_id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (access.staffConflictBlocked) {
        res.status(409).json({
          code: 'STAFF_PARTICIPATION_FORBIDDEN',
          message: 'Нельзя вступить как участник при наличии staff-роли на этом мероприятии',
        });
        return;
      }

      const sync = await syncTeamMembershipOnAccept(
        eventId,
        req.authUser!.id,
        String(invite.team_name),
        false,
        'invite',
      );
      if (!sync.ok) {
        res.status(409).json(sync.error);
        return;
      }

      await dbRun(
        `UPDATE invites SET used_count = used_count + 1 WHERE id = ?`,
        Number(invite.id),
      );
      res.json({ok: true, eventId, teamName: invite.team_name});
    }),
  );

  // ---------------- RESULTS & JUDGING ----------------
  app.get(
    `${apiPrefix}/stages/:id/results`,
    requireAuth,
    ah(async (req, res) => {
      const stageId = Number(req.params.id);
      const stage = await dbGet<{id: number; event_id: number}>(
        `SELECT * FROM stages WHERE id = ?`,
        stageId,
      );
      if (!stage) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }
      const access = await getEffectiveEventAccess(req.authUser!.id, stage.event_id);
      if (!access.canObserve) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Нет доступа к результатам этапа'});
        return;
      }

      const [rawEntries, calculated] = await Promise.all([
        dbAll(
          `SELECT r.*, u.full_name AS judge_name
           FROM results r
           JOIN users u ON u.id = r.judge_id
           WHERE r.stage_id = ?
           ORDER BY r.updated_at DESC`,
          stageId,
        ),
        calculateStageStandings(stageId),
      ]);

      res.json({
        stage: calculated.stage,
        standings: calculated.standings,
        judgeEntries: rawEntries,
      });
    }),
  );

  app.post(
    `${apiPrefix}/stages/:id/results`,
    requireAuth,
    ah(async (req, res) => {
      const stageId = Number(req.params.id);
      const stage = await dbGet<{id: number; event_id: number; status: string}>(
        `SELECT * FROM stages WHERE id = ?`,
        stageId,
      );
      if (!stage) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }
      if (stage.status === 'cancelled') {
        res.status(409).json({
          code: 'STAGE_CANCELLED',
          message: 'Этап отменён — внесение результатов недоступно',
        });
        return;
      }
      const access = await getEffectiveEventAccess(req.authUser!.id, stage.event_id);
      if (!access.canJudge) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Только судья или организатор может вносить результаты'});
        return;
      }

      const {applicationId, metricValue, note} = req.body as {
        applicationId?: number;
        metricValue?: number;
        note?: string;
      };
      if (!applicationId || metricValue === undefined || Number.isNaN(Number(metricValue))) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите заявку и числовое значение метрики'});
        return;
      }

      const appRow = await dbGet<{id: number}>(
        `SELECT id FROM applications WHERE id = ? AND event_id = ?`,
        Number(applicationId),
        stage.event_id,
      );
      if (!appRow) {
        res.status(404).json({code: 'APPLICATION_NOT_FOUND', message: 'Заявка не найдена в этом мероприятии'});
        return;
      }

      const existing = await dbGet<{id: number; metric_value: number; note: string | null}>(
        `SELECT id, metric_value, note FROM results WHERE stage_id = ? AND application_id = ? AND judge_id = ?`,
        stageId,
        Number(applicationId),
        req.authUser!.id,
      );

      const cleanNote = note ? String(note).trim() : null;
      const numericMetric = Number(metricValue);

      if (existing) {
        if (
          Number(existing.metric_value) === numericMetric &&
          (existing.note ?? null) === cleanNote
        ) {
          res.json({ok: true, idempotent: true});
          return;
        }

        await dbRun(
          `UPDATE results SET metric_value = ?, note = ?, updated_at = datetime('now') WHERE id = ?`,
          numericMetric,
          cleanNote,
          existing.id,
        );

        await logResultAudit({
          eventId: stage.event_id,
          entity: 'result',
          entityId: existing.id,
          userId: req.authUser!.id,
          action: 'UPDATE',
          oldValue: {stageId, applicationId, metric_value: existing.metric_value, note: existing.note},
          newValue: {stageId, applicationId, metric_value: numericMetric, note: cleanNote},
        });
      } else {
        const ins = await dbRun(
          `INSERT INTO results (stage_id, application_id, judge_id, metric_value, note)
           VALUES (?, ?, ?, ?, ?)`,
          stageId,
          Number(applicationId),
          req.authUser!.id,
          numericMetric,
          cleanNote,
        );

        await logResultAudit({
          eventId: stage.event_id,
          entity: 'result',
          entityId: Number(ins.lastInsertRowid),
          userId: req.authUser!.id,
          action: 'CREATE',
          oldValue: null,
          newValue: {stageId, applicationId, metric_value: numericMetric, note: cleanNote},
        });
      }

      invalidateEventCache(stage.event_id);
      res.json({ok: true});
    }),
  );

  app.all(`${apiPrefix}/stages/:id/results`, requireAuth, (_req, res) => {
    res.status(405).json({
      code: 'METHOD_NOT_ALLOWED',
      message: 'Метод не поддерживается для результатов этапа',
    });
  });

  app.patch(
    `${apiPrefix}/results/:id`,
    requireAuth,
    ah(async (req, res) => {
      const resultId = Number(req.params.id);
      const existing = await dbGet<{
        id: number;
        stage_id: number;
        application_id: number;
        metric_value: number;
        note: string | null;
        event_id: number;
      }>(
        `SELECT r.*, s.event_id FROM results r JOIN stages s ON s.id = r.stage_id WHERE r.id = ?`,
        resultId,
      );

      if (!existing) {
        res.status(404).json({code: 'RESULT_NOT_FOUND', message: 'Результат не найден'});
        return;
      }
      const access = await getEffectiveEventAccess(req.authUser!.id, existing.event_id);
      if (!access.canJudge) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Недостаточно прав для изменения результата'});
        return;
      }

      const {metricValue, note} = req.body as {metricValue?: number; note?: string};
      if (metricValue === undefined || Number.isNaN(Number(metricValue))) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите корректное значение'});
        return;
      }

      const numericMetric = Number(metricValue);
      const nextNote = note !== undefined ? String(note) : existing.note;
      if (
        Number(existing.metric_value) === numericMetric &&
        (existing.note ?? null) === (nextNote ?? null)
      ) {
        res.json({ok: true, idempotent: true});
        return;
      }

      await dbRun(
        `UPDATE results SET metric_value = ?, note = ?, updated_at = datetime('now') WHERE id = ?`,
        numericMetric,
        nextNote,
        resultId,
      );

      await logResultAudit({
        eventId: existing.event_id,
        entity: 'result',
        entityId: resultId,
        userId: req.authUser!.id,
        action: 'UPDATE',
        oldValue: {metric_value: existing.metric_value, note: existing.note},
        newValue: {metric_value: numericMetric, note: nextNote},
      });

      invalidateEventCache(existing.event_id);
      res.json({ok: true});
    }),
  );

  app.all(`${apiPrefix}/results`, requireAuth, (_req, res) => {
    res.status(405).json({
      code: 'METHOD_NOT_ALLOWED',
      message: 'Операция с результатами запрещена',
    });
  });

  app.all(`${apiPrefix}/results/:id`, requireAuth, (_req, res) => {
    res.status(405).json({
      code: 'METHOD_NOT_ALLOWED',
      message: 'Операция с результатами запрещена',
    });
  });

  app.post(
    `${apiPrefix}/stages/:id/adjust`,
    requireAuth,
    ah(async (req, res) => {
      const stageId = Number(req.params.id);
      const stage = await dbGet<{id: number; event_id: number; status: string}>(
        `SELECT * FROM stages WHERE id = ?`,
        stageId,
      );
      if (!stage) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }
      if (stage.status === 'cancelled') {
        res.status(409).json({
          code: 'STAGE_CANCELLED',
          message: 'Этап отменён — корректировка результатов недоступна',
        });
        return;
      }
      const access = await getEffectiveEventAccess(req.authUser!.id, stage.event_id);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Корректировка мест доступна только организатору'});
        return;
      }
      const {applicationId, adjustedScore, manualPlace, note} = req.body as {
        applicationId?: number;
        adjustedScore?: number | null;
        manualPlace?: number | null;
        note?: string;
      };
      if (!applicationId) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите заявку'});
        return;
      }

      const appRow = await dbGet<{id: number}>(
        `SELECT id FROM applications WHERE id = ? AND event_id = ?`,
        Number(applicationId),
        stage.event_id,
      );
      if (!appRow) {
        res.status(404).json({code: 'APPLICATION_NOT_FOUND', message: 'Заявка не найдена в этом мероприятии'});
        return;
      }

      const prev = await dbGet<{
        adjusted_score: number | null;
        manual_place: number | null;
        note: string | null;
      }>(
        `SELECT * FROM stage_adjustments WHERE stage_id = ? AND application_id = ?`,
        stageId,
        Number(applicationId),
      );

      const nextAdjScore =
        adjustedScore !== undefined && adjustedScore !== null ? Number(adjustedScore) : null;
      const nextManualPlace =
        manualPlace !== undefined && manualPlace !== null ? Number(manualPlace) : null;
      const nextNote = note ? String(note) : 'Корректировка организатора';

      if (
        prev &&
        (prev.adjusted_score ?? null) === nextAdjScore &&
        (prev.manual_place ?? null) === nextManualPlace &&
        (prev.note ?? null) === nextNote
      ) {
        res.json({ok: true, idempotent: true});
        return;
      }

      await dbRun(
        `INSERT INTO stage_adjustments (stage_id, application_id, adjusted_score, manual_place, note, updated_by, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT (stage_id, application_id) DO UPDATE SET
           adjusted_score = EXCLUDED.adjusted_score,
           manual_place = EXCLUDED.manual_place,
           note = EXCLUDED.note,
           updated_by = EXCLUDED.updated_by,
           updated_at = EXCLUDED.updated_at`,
        stageId,
        Number(applicationId),
        nextAdjScore,
        nextManualPlace,
        nextNote,
        req.authUser!.id,
      );

      await logResultAudit({
        eventId: stage.event_id,
        entity: 'stage_adjustment',
        entityId: Number(applicationId),
        userId: req.authUser!.id,
        action: prev ? 'UPDATE' : 'CREATE',
        oldValue: prev ?? null,
        newValue: {stageId, adjustedScore: nextAdjScore, manualPlace: nextManualPlace, note: nextNote},
      });

      invalidateEventCache(stage.event_id);
      res.json({ok: true});
    }),
  );

  app.all(`${apiPrefix}/stages/:id/adjust`, requireAuth, (_req, res) => {
    res.status(405).json({
      code: 'METHOD_NOT_ALLOWED',
      message: 'Метод не поддерживается для корректировки',
    });
  });

  // ---------------- STANDINGS (AUTHENTICATED) & PUBLISHING ----------------
  app.get(
    `${apiPrefix}/events/:id/stages/:stageId/standings`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const stageId = Number(req.params.stageId);
      const stage = await dbGet<{id: number; status: string}>(
        `SELECT * FROM stages WHERE id = ? AND event_id = ?`,
        stageId,
        eventId,
      );

      if (!stage) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }

      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (stage.status !== 'published' && !access.canObserve) {
        res.json({published: false, stage, standings: []});
        return;
      }

      const cacheKey = `event:${eventId}:stage:${stageId}:${stage.status}`;
      const cached = getCached<Record<string, unknown>>(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const calc = await calculateStageStandings(stageId);
      const payload = {published: stage.status === 'published', ...calc};
      if (stage.status === 'published') setCached(cacheKey, payload);
      res.json(payload);
    }),
  );

  app.all(`${apiPrefix}/events/:id/stages/:stageId/standings`, requireAuth, (_req, res) => {
    res.status(405).json({
      code: 'METHOD_NOT_ALLOWED',
      message: 'Операция со сводной таблицей этапа запрещена',
    });
  });

  app.post(
    `${apiPrefix}/events/:id/stages/:stageId/publish`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const stageId = Number(req.params.stageId);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Публикация результатов доступна только организатору'});
        return;
      }

      const stageCheck = await dbGet<{id: number; status: string}>(
        `SELECT id, status FROM stages WHERE id = ? AND event_id = ?`,
        stageId,
        eventId,
      );
      if (!stageCheck) {
        res.status(404).json({code: 'STAGE_NOT_FOUND', message: 'Этап не найден'});
        return;
      }
      if (stageCheck.status === 'cancelled') {
        res.status(409).json({
          code: 'STAGE_CANCELLED',
          message: 'Нельзя опубликовать итоги отменённого этапа',
        });
        return;
      }

      await dbRun(
        `UPDATE stages SET status = 'published', published_at = datetime('now') WHERE id = ? AND event_id = ?`,
        stageId,
        eventId,
      );

      const [event, stage, recipients] = await Promise.all([
        dbGet<{title: string}>(`SELECT title FROM events WHERE id = ?`, eventId),
        dbGet<{title: string}>(`SELECT title FROM stages WHERE id = ?`, stageId),
        dbAll<{id: number; email: string}>(
          `SELECT DISTINCT u.id, u.email FROM applications a JOIN users u ON u.id = a.user_id
           WHERE a.event_id = ? AND a.status IN ('submitted','accepted')`,
          eventId,
        ),
      ]);

      if (event && stage && recipients.length > 0) {
        await Promise.all(
          recipients.map((r) =>
            queueEmailNotification({
              userId: r.id,
              recipientEmail: r.email,
              type: 'stage_published',
              subject: `Опубликованы результаты этапа: ${event.title}`,
              body: `Итоги этапа «${stage.title}» мероприятия «${event.title}» доступны в сводной таблице после входа на портал.`,
              eventId,
            }),
          ),
        );
      }

      invalidateEventCache(eventId);
      res.json({ok: true});
    }),
  );

  app.get(
    `${apiPrefix}/events/:id/standings`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const ev = await dbGet<{status: string}>(`SELECT status FROM events WHERE id = ?`, eventId);
      if (!ev) {
        res.status(404).json({code: 'EVENT_NOT_FOUND', message: 'Мероприятие не найдено'});
        return;
      }
      if (ev.status !== 'published') {
        const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
        if (!access.canObserve) {
          res.status(404).json({code: 'EVENT_HIDDEN', message: 'Мероприятие скрыто или не опубликовано'});
          return;
        }
      }
      const cacheKey = `event:${eventId}:season`;
      const cached = getCached<Record<string, unknown>>(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const [publishedRows, rules] = await Promise.all([
        dbAll<Record<string, unknown>>(
          `SELECT ss.*, u.full_name AS participant_name, a.team_name
           FROM season_standings ss
           JOIN applications a ON a.id = ss.application_id
           JOIN users u ON u.id = a.user_id
           WHERE ss.event_id = ?
           ORDER BY ss.place ASC, ss.score DESC`,
          eventId,
        ),
        dbAll(`SELECT * FROM season_rules WHERE event_id = ? ORDER BY version DESC`, eventId),
      ]);

      const payload = {
        published: publishedRows.length > 0,
        standings: publishedRows,
        rules,
      };
      if (publishedRows.length > 0) setCached(cacheKey, payload);
      res.json(payload);
    }),
  );

  app.all(`${apiPrefix}/events/:id/standings`, requireAuth, (_req, res) => {
    res.status(405).json({
      code: 'METHOD_NOT_ALLOWED',
      message: 'Операция со сводной таблицей сезона запрещена',
    });
  });

  app.post(
    `${apiPrefix}/events/:id/standings/publish`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Публикация доступна только организатору'});
        return;
      }

      const calc = await calculateSeasonStandings(eventId);
      await dbRun(`DELETE FROM season_standings WHERE event_id = ?`, eventId);
      for (const row of calc.standings) {
        await dbRun(
          `INSERT INTO season_standings (event_id, application_id, score, place, tie_note, rule_version, published_at)
           VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`,
          eventId,
          row.application_id,
          row.score,
          row.place,
          row.is_tie ? 'Ничья' : null,
          calc.ruleVersion,
        );
      }

      const [event, recipients] = await Promise.all([
        dbGet<{title: string}>(`SELECT title FROM events WHERE id = ?`, eventId),
        dbAll<{id: number; email: string}>(
          `SELECT DISTINCT u.id, u.email FROM applications a JOIN users u ON u.id = a.user_id
           WHERE a.event_id = ? AND a.status = 'accepted'`,
          eventId,
        ),
      ]);

      if (event && recipients.length > 0) {
        await Promise.all(
          recipients.map((r) =>
            queueEmailNotification({
              userId: r.id,
              recipientEmail: r.email,
              type: 'season_published',
              subject: `Опубликован итог сезона: ${event.title}`,
              body: `Итоговая таблица сезона мероприятия «${event.title}» (версия правила v${calc.ruleVersion}) опубликована.`,
              eventId,
            }),
          ),
        );
      }

      invalidateEventCache(eventId);
      res.json({ok: true, ruleVersion: calc.ruleVersion, count: calc.standings.length});
    }),
  );

  app.post(
    `${apiPrefix}/events/:id/season-rules`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Недостаточно прав'});
        return;
      }

      const {name, ruleDefinition, previewOnly} = req.body as {
        name?: string;
        ruleDefinition?: SeasonRuleDefinition;
        previewOnly?: boolean;
      };

      if (!ruleDefinition || !ruleDefinition.mode) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите параметры правила подсчёта'});
        return;
      }

      try {
        const preview = await calculateSeasonStandings(eventId, ruleDefinition);
        if (previewOnly) {
          res.json({preview: true, ...preview});
          return;
        }

        const serializedDef = JSON.stringify(ruleDefinition);
        const activeRule = await dbGet<{version: number; name: string; rule_definition: string}>(
          `SELECT version, name, rule_definition
           FROM season_rules
           WHERE event_id = ? AND active = 1
           ORDER BY version DESC LIMIT 1`,
          eventId,
        );

        const maxVer = await dbGet<{v: number | string}>(
          `SELECT COALESCE(MAX(version), 0) AS v FROM season_rules WHERE event_id = ?`,
          eventId,
        );
        const currentMaxVer = Number(maxVer?.v ?? 0);
        const nextVersion = currentMaxVer + 1;
        const cleanRuleName = (name || `Правило сезона v${nextVersion}`).trim();

        if (
          activeRule &&
          activeRule.rule_definition === serializedDef &&
          (!name || activeRule.name === cleanRuleName)
        ) {
          res.json({ok: true, idempotent: true, version: Number(activeRule.version), ...preview});
          return;
        }

        await dbRun(`UPDATE season_rules SET active = 0 WHERE event_id = ?`, eventId);
        const ins = await dbRun(
          `INSERT INTO season_rules (event_id, name, rule_definition, version, active)
           VALUES (?, ?, ?, ?, 1)`,
          eventId,
          cleanRuleName,
          serializedDef,
          nextVersion,
        );

        await logResultAudit({
          eventId,
          entity: 'season_rule',
          entityId: Number(ins.lastInsertRowid),
          userId: req.authUser!.id,
          action: 'CREATE_VERSION',
          oldValue: {version: currentMaxVer},
          newValue: {version: nextVersion, ruleDefinition},
        });

        invalidateEventCache(eventId);
        res.status(201).json({ok: true, version: nextVersion, ...preview});
      } catch (err) {
        res.status(400).json({
          code: 'RULE_FORMULA_ERROR',
          message: err instanceof Error ? err.message : 'Ошибка в формуле расчёта',
        });
      }
    }),
  );

  // ---------------- BROADCAST NOTIFICATIONS ----------------
  app.post(
    `${apiPrefix}/events/:id/broadcast`,
    requireAuth,
    ah(async (req, res) => {
      const eventId = Number(req.params.id);
      const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
      if (!access.canManageEvent) {
        res.status(403).json({code: 'FORBIDDEN', message: 'Только организатор может делать рассылку'});
        return;
      }
      const {subject, body, targetStatus = 'all'} = req.body as {
        subject?: string;
        body?: string;
        targetStatus?: string;
      };
      if (!subject || !body) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Заполните тему и текст рассылки'});
        return;
      }

      const recipients = await dbAll<{id: number; email: string; status: string}>(
        `SELECT DISTINCT u.id, u.email, a.status
         FROM applications a JOIN users u ON u.id = a.user_id
         WHERE a.event_id = ?`,
        eventId,
      );

      const filtered = recipients.filter(
        (r) => targetStatus === 'all' || r.status === targetStatus,
      );
      if (filtered.length > 0) {
        await Promise.all(
          filtered.map((r) =>
            queueEmailNotification({
              userId: r.id,
              recipientEmail: r.email,
              type: 'organizer_broadcast',
              subject: subject.trim(),
              body: body.trim(),
              eventId,
            }),
          ),
        );
      }
      res.json({ok: true, sentCount: filtered.length});
    }),
  );

  // ---------------- ANALYTICS ----------------
  app.get(
    `${apiPrefix}/analytics/events`,
    requireAuth,
    ah(async (req, res) => {
      const [batchAccess, allEvents] = await Promise.all([
        getUserAccessBatch(req.authUser!.id),
        dbAll<{
          id: number;
          owner_id: number;
          title: string;
          format: string;
          status: string;
          start_date: string;
          city_name: string;
          city_name_en: string | null;
          country_name: string;
          country_name_en: string | null;
        }>(
          `SELECT e.id, e.owner_id, e.title, e.format, e.status, e.start_date,
                  ci.name_ru AS city_name, ci.name_en AS city_name_en,
                  co.name_ru AS country_name, co.name_en AS country_name_en
           FROM events e
           JOIN cities ci ON ci.id = e.city_id
           JOIN countries co ON co.id = e.country_id`,
        ),
      ]);
      const owner = batchAccess.isOwner;
      const filterEventId = req.query.event_id ? Number(req.query.event_id) : null;

      const visibleEvents: typeof allEvents = [];
      for (const ev of allEvents) {
        if (filterEventId && ev.id !== filterEventId) continue;
        const evRoles = batchAccess.eventRolesMap.get(ev.id);
        const canView =
          owner ||
          Number(ev.owner_id) === req.authUser!.id ||
          Boolean(evRoles?.has('event_admin') || evRoles?.has('organizer'));
        if (canView) {
          visibleEvents.push(ev);
        }
      }

      const visibleIds = visibleEvents.map((e) => e.id);
      if (visibleIds.length === 0) {
        res.json({
          scope: owner ? 'owner' : 'organizer',
          events: [],
          summary: {
            totalEvents: 0,
            totalApplications: 0,
            acceptedApplications: 0,
            rejectedApplications: 0,
            draftApplications: 0,
            conversionRate: 0,
            totalTeams: 0,
          },
          byCity: [],
          byFormat: [],
          timeline: [],
          eventsBreakdown: [],
        });
        return;
      }

      const placeholders = visibleIds.map(() => '?').join(',');
      const [apps, teamsCountRow] = await Promise.all([
        dbAll<{
          id: number;
          event_id: number;
          status: string;
          created_at: string;
          city_name: string;
          format: string;
        }>(
          `SELECT a.*, e.title AS event_title, e.format, ci.name_ru AS city_name
           FROM applications a
           JOIN events e ON e.id = a.event_id
           JOIN cities ci ON ci.id = e.city_id
           WHERE a.event_id IN (${placeholders})`,
          ...visibleIds,
        ),
        dbGet<{cnt: number | string}>(
          `SELECT COUNT(*) AS cnt FROM teams WHERE event_id IN (${placeholders})`,
          ...visibleIds,
        ),
      ]);

      const accepted = apps.filter((a) => a.status === 'accepted').length;
      const rejected = apps.filter((a) => a.status === 'rejected').length;
      const submitted = apps.filter((a) => a.status === 'submitted').length;
      const drafts = apps.filter((a) => a.status === 'draft').length;
      const totalNonDraft = accepted + rejected + submitted;

      const cityMap = new Map<string, number>();
      const formatMap = new Map<string, number>();
      const dateMap = new Map<string, number>();

      for (const a of apps) {
        cityMap.set(a.city_name, (cityMap.get(a.city_name) ?? 0) + 1);
        formatMap.set(a.format, (formatMap.get(a.format) ?? 0) + 1);
        const day = String(a.created_at).slice(0, 10);
        dateMap.set(day, (dateMap.get(day) ?? 0) + 1);
      }

      const eventsBreakdown = visibleEvents.map((ev) => {
        const evApps = apps.filter((a) => a.event_id === ev.id);
        const evAcc = evApps.filter((a) => a.status === 'accepted').length;
        const evRej = evApps.filter((a) => a.status === 'rejected').length;
        return {
          id: ev.id,
          title: ev.title,
          format: ev.format,
          city: ev.city_name,
          total: evApps.length,
          accepted: evAcc,
          rejected: evRej,
          pending: evApps.filter((a) => a.status === 'submitted').length,
        };
      });

      res.json({
        scope: owner ? 'owner' : 'organizer',
        events: visibleEvents,
        summary: {
          totalEvents: visibleEvents.length,
          totalApplications: apps.length,
          acceptedApplications: accepted,
          rejectedApplications: rejected,
          draftApplications: drafts,
          conversionRate:
            totalNonDraft > 0 ? Math.round((accepted / totalNonDraft) * 100) : 0,
          totalTeams: Number(teamsCountRow?.cnt ?? 0),
        },
        byCity: Array.from(cityMap.entries()).map(([name, count]) => ({name, count})),
        byFormat: Array.from(formatMap.entries()).map(([format, count]) => ({format, count})),
        timeline: Array.from(dateMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({date, count})),
        eventsBreakdown,
      });
    }),
  );

  // ---------------- ADMIN / PORTAL OWNER ----------------
  app.get(
    `${apiPrefix}/admin/users`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const [users, globalRoleRows, eventRoleRows] = await Promise.all([
        dbAll<{
          id: number;
          email: string;
          full_name: string;
          email_verified: number;
          banned: number;
          two_fa_enabled: number;
          is_demo: number;
          created_at: string;
        }>(
          `SELECT id, email, full_name, email_verified, banned, two_fa_enabled, is_demo, created_at
           FROM users ORDER BY id ASC`,
        ),
        dbAll<{user_id: number; role_code: string; scope: string; name_ru: string}>(
          `SELECT ur.user_id, ur.role_code, ur.scope, r.name_ru
           FROM user_roles ur
           JOIN roles r ON r.code = ur.role_code
           WHERE ur.scope = 'global'`,
        ),
        dbAll<{
          user_id: number;
          role_code: string;
          scope: string;
          event_id: number;
          event_title: string;
          event_status: string;
          name_ru: string;
        }>(
          `SELECT ur.user_id, ur.role_code, ur.scope, ur.event_id, e.title AS event_title,
                  e.status AS event_status, r.name_ru
           FROM user_roles ur
           JOIN roles r ON r.code = ur.role_code
           JOIN events e ON e.id = ur.event_id
           WHERE ur.scope = 'event'
           ORDER BY e.start_date DESC`,
        ),
      ]);

      const globalByUser = new Map<number, typeof globalRoleRows>();
      for (const row of globalRoleRows) {
        const list = globalByUser.get(row.user_id) ?? [];
        list.push(row);
        globalByUser.set(row.user_id, list);
      }

      const eventByUser = new Map<number, typeof eventRoleRows>();
      for (const row of eventRoleRows) {
        const list = eventByUser.get(row.user_id) ?? [];
        list.push(row);
        eventByUser.set(row.user_id, list);
      }

      const enriched = users.map((u) => {
        const gRoles = (globalByUser.get(u.id) ?? []).map(({user_id: _uid, ...rest}) => rest);
        const eRoles = (eventByUser.get(u.id) ?? []).map(({user_id: _uid, ...rest}) => rest);
        const userIsOwner = gRoles.some((r) => r.role_code === 'owner');
        return {
          ...u,
          isOwner: userIsOwner,
          roles: {
            globalRoles: gRoles,
            eventRoles: eRoles,
            participationRoles: [],
          },
        };
      });
      res.json({items: enriched});
    }),
  );

  app.post(
    `${apiPrefix}/admin/users`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const {email, fullName, password, roleCode, eventId} = req.body as {
        email?: string;
        fullName?: string;
        password?: string;
        roleCode?: string;
        eventId?: number | string | null;
      };
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanName = (fullName || '').trim();
      const allowedStaffCreateRoles = new Set(['event_admin', 'organizer', 'judge']);

      if (!cleanEmail || !cleanEmail.includes('@') || !cleanName) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Укажите корректный email и имя пользователя',
        });
        return;
      }
      if (!password || password.length < 6) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Пароль должен содержать минимум 6 символов',
        });
        return;
      }
      if (!roleCode || !allowedStaffCreateRoles.has(roleCode)) {
        res.status(400).json({
          code: 'INVALID_ROLE',
          message: 'Выберите допустимую роль: администратор, организатор или судья',
        });
        return;
      }

      const existing = await dbGet<{id: number}>(
        `SELECT id FROM users WHERE email = ?`,
        cleanEmail,
      );
      if (existing) {
        res.status(409).json({
          code: 'EMAIL_EXISTS',
          message: 'Пользователь с таким email уже существует',
        });
        return;
      }

      const pwHash = hashPassword(password);
      const inserted = await dbRun(
        `INSERT INTO users (email, full_name, password_hash, email_verified, pdn_consent, two_fa_enabled)
         VALUES (?, ?, ?, 1, 1, 0)`,
        cleanEmail,
        cleanName,
        pwHash,
      );
      const uid = Number(inserted.lastInsertRowid);

      await assignUserRole(uid, 'participant', 'global', null);
      await assignUserRole(uid, roleCode, 'global', null);

      const parsedEventId = eventId ? Number(eventId) : 0;
      if (parsedEventId > 0) {
        const eventExists = await dbGet<{id: number}>(
          `SELECT id FROM events WHERE id = ?`,
          parsedEventId,
        );
        if (eventExists) {
          await assignUserRole(uid, roleCode, 'event', parsedEventId);
        }
      }

      const roles = await getAllUserRolesWithScope(uid);
      res.status(201).json({
        item: {
          id: uid,
          email: cleanEmail,
          full_name: cleanName,
          email_verified: 1,
          banned: 0,
          two_fa_enabled: 0,
          isOwner: false,
          roles,
        },
      });
    }),
  );

  app.patch(
    `${apiPrefix}/admin/users/:id/role`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const targetId = Number(req.params.id);
      const {roleCode} = req.body as {roleCode?: string};
      const allowedEditableRoles = new Set([
        'participant',
        'organizer',
        'event_admin',
        'judge',
        'observer',
      ]);

      if (!roleCode || !allowedEditableRoles.has(roleCode)) {
        res.status(400).json({
          code: 'INVALID_ROLE',
          message: 'Указана недопустимая роль',
        });
        return;
      }
      if (targetId === req.authUser!.id || (await isPortalOwner(targetId))) {
        res.status(403).json({
          code: 'CANNOT_MODIFY_OWNER',
          message: 'Роль владельца портала нельзя изменить',
        });
        return;
      }
      const target = await dbGet<{id: number}>(`SELECT id FROM users WHERE id = ?`, targetId);
      if (!target) {
        res.status(404).json({code: 'USER_NOT_FOUND', message: 'Пользователь не найден'});
        return;
      }

      await dbRun(
        `DELETE FROM user_roles
         WHERE user_id = ? AND scope = 'global' AND role_code != 'owner'`,
        targetId,
      );
      await assignUserRole(targetId, 'participant', 'global', null);
      if (roleCode !== 'participant') {
        await assignUserRole(targetId, roleCode, 'global', null);
      }

      res.json({ok: true, roles: await getAllUserRolesWithScope(targetId)});
    }),
  );

  app.post(
    `${apiPrefix}/admin/users/:id/ban`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const targetId = Number(req.params.id);
      if (targetId === req.authUser!.id || (await isPortalOwner(targetId))) {
        res.status(400).json({
          code: 'CANNOT_BAN_OWNER',
          message: 'Нельзя заблокировать владельца портала',
        });
        return;
      }
      await dbRun(`UPDATE users SET banned = 1 WHERE id = ?`, targetId);
      res.json({ok: true, banned: 1});
    }),
  );

  app.post(
    `${apiPrefix}/admin/users/:id/unban`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      await dbRun(`UPDATE users SET banned = 0 WHERE id = ?`, Number(req.params.id));
      res.json({ok: true, banned: 0});
    }),
  );

  app.get(
    `${apiPrefix}/admin/audit/results`,
    requireAuth,
    ah(async (req, res) => {
      const owner = await isPortalOwner(req.authUser!.id);
      const eventId = req.query.event_id ? Number(req.query.event_id) : null;

      if (!owner) {
        if (!eventId) {
          res.status(403).json({code: 'FORBIDDEN', message: 'Укажите мероприятие для просмотра журнала аудита'});
          return;
        }
        const access = await getEffectiveEventAccess(req.authUser!.id, eventId);
        if (!access.canViewAudit) {
          res.status(403).json({code: 'FORBIDDEN', message: 'Недостаточно прав для просмотра аудита'});
          return;
        }
      }

      const rows = eventId
        ? await dbAll<Record<string, unknown>>(
            `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email, e.title AS event_title
             FROM audit_logs al
             LEFT JOIN users u ON u.id = al.user_id
             LEFT JOIN events e ON e.id = al.event_id
             WHERE al.event_id = ?
             ORDER BY al.created_at DESC, al.id DESC LIMIT 100`,
            eventId,
          )
        : await dbAll<Record<string, unknown>>(
            `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email, e.title AS event_title
             FROM audit_logs al
             LEFT JOIN users u ON u.id = al.user_id
             LEFT JOIN events e ON e.id = al.event_id
             ORDER BY al.created_at DESC, al.id DESC LIMIT 150`,
          );

      // Enrich audit rows with human-readable stage title & participant/team context in batch
      const safeParse = (raw: unknown): Record<string, unknown> | null => {
        if (typeof raw !== 'string' || !raw.trim()) return null;
        try {
          const parsed = JSON.parse(raw);
          return parsed && typeof parsed === 'object'
            ? (parsed as Record<string, unknown>)
            : null;
        } catch {
          return null;
        }
      };

      const stageIds = new Set<number>();
      const appIds = new Set<number>();
      const resultIds = new Set<number>();
      const parsedMap = new Map<
        number,
        {oldObj: Record<string, unknown> | null; newObj: Record<string, unknown> | null}
      >();

      for (const r of rows) {
        const id = Number(r.id);
        const oldObj = safeParse(r.old_value);
        const newObj = safeParse(r.new_value);
        parsedMap.set(id, {oldObj, newObj});

        const sId = Number(newObj?.stageId ?? newObj?.stage_id ?? oldObj?.stageId ?? oldObj?.stage_id ?? 0);
        if (sId > 0) stageIds.add(sId);

        const aId = Number(
          newObj?.applicationId ?? newObj?.application_id ?? oldObj?.applicationId ?? oldObj?.application_id ?? 0,
        );
        if (aId > 0) appIds.add(aId);

        const entity = String(r.entity ?? '');
        const entityId = Number(r.entity_id ?? 0);
        if (entity === 'stage_adjustment' && entityId > 0) {
          appIds.add(entityId);
        } else if (entity === 'result' && entityId > 0) {
          resultIds.add(entityId);
          // Seeded audit entries used applicationId directly as entity_id
          if (aId === 0) appIds.add(entityId);
        }
      }

      const resultLookup = new Map<number, {stage_id: number; application_id: number}>();
      if (resultIds.size > 0) {
        const rIds = Array.from(resultIds);
        const rRows = await dbAll<{id: number; stage_id: number; application_id: number}>(
          `SELECT id, stage_id, application_id FROM results WHERE id IN (${rIds.map(() => '?').join(',')})`,
          ...rIds,
        );
        for (const rr of rRows) {
          resultLookup.set(rr.id, rr);
          if (rr.stage_id) stageIds.add(rr.stage_id);
          if (rr.application_id) appIds.add(rr.application_id);
        }
      }

      const [stageRows, appRows] = await Promise.all([
        stageIds.size > 0
          ? dbAll<{id: number; title: string; metric_type: string}>(
              `SELECT id, title, metric_type FROM stages WHERE id IN (${Array.from(stageIds).map(() => '?').join(',')})`,
              ...Array.from(stageIds),
            )
          : Promise.resolve([]),
        appIds.size > 0
          ? dbAll<{id: number; team_name: string | null; participant_name: string}>(
              `SELECT a.id, a.team_name, u.full_name AS participant_name
               FROM applications a
               JOIN users u ON u.id = a.user_id
               WHERE a.id IN (${Array.from(appIds).map(() => '?').join(',')})`,
              ...Array.from(appIds),
            )
          : Promise.resolve([]),
      ]);

      const stageById = new Map(stageRows.map((s) => [s.id, s]));
      const appById = new Map(appRows.map((a) => [a.id, a]));

      const enrichedRows = rows.map((r) => {
        const id = Number(r.id);
        const {oldObj, newObj} = parsedMap.get(id) ?? {oldObj: null, newObj: null};
        const entity = String(r.entity ?? '');
        const entityId = Number(r.entity_id ?? 0);
        const resRow = entity === 'result' ? resultLookup.get(entityId) : undefined;

        const resolvedStageId =
          Number(newObj?.stageId ?? newObj?.stage_id ?? oldObj?.stageId ?? oldObj?.stage_id ?? 0) ||
          resRow?.stage_id ||
          0;
        const resolvedAppId =
          Number(
            newObj?.applicationId ?? newObj?.application_id ?? oldObj?.applicationId ?? oldObj?.application_id ?? 0,
          ) ||
          resRow?.application_id ||
          (entity === 'stage_adjustment' ? entityId : entity === 'result' ? entityId : 0);

        const stageInfo = resolvedStageId ? stageById.get(resolvedStageId) : undefined;
        const appInfo = resolvedAppId ? appById.get(resolvedAppId) : undefined;

        return {
          ...r,
          stage_title: stageInfo?.title ?? null,
          metric_type: stageInfo?.metric_type ?? null,
          participant_name: appInfo?.participant_name ?? null,
          team_name: appInfo?.team_name ?? null,
        };
      });

      res.json({items: enrichedRows});
    }),
  );

  // ---------------- LIVE WEATHER WIDGET (OPEN-METEO) ----------------
  const weatherCache = new Map<string, {ts: number; data: unknown}>();

  app.get(
    `${apiPrefix}/widgets/live`,
    ah(async (req, res) => {
      const lat = req.query.lat !== undefined ? Number(req.query.lat) : 55.79;
      const lng = req.query.lng !== undefined ? Number(req.query.lng) : 49.12;
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        res.status(400).json({code: 'INVALID_COORDS', message: 'Некорректные координаты'});
        return;
      }
      const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
      const now = Date.now();
      const TTL = 10 * 60 * 1000;

      let weather: {
        temp: number;
        windSpeed: number;
        weatherCode: number;
      } | null = null;
      const cachedW = weatherCache.get(cacheKey);
      if (cachedW && now - cachedW.ts < TTL) {
        weather = cachedW.data as typeof weather;
      } else {
        try {
          const wRes = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,wind_speed_10m,weather_code&wind_speed_unit=ms`,
            {signal: AbortSignal.timeout(3500)},
          );
          if (wRes.ok) {
            const json = (await wRes.json()) as {
              current?: {temperature_2m?: number; wind_speed_10m?: number; weather_code?: number};
            };
            if (json.current && typeof json.current.temperature_2m === 'number') {
              weather = {
                temp: Math.round(json.current.temperature_2m),
                windSpeed: Math.round((json.current.wind_speed_10m ?? 0) * 10) / 10,
                weatherCode: json.current.weather_code ?? 0,
              };
              if (weatherCache.size >= 500 && !weatherCache.has(cacheKey)) {
                const oldestKey = weatherCache.keys().next().value;
                if (oldestKey) weatherCache.delete(oldestKey);
              }
              weatherCache.set(cacheKey, {ts: now, data: weather});
            }
          }
        } catch {
          weather = null;
        }
      }

      res.json({weather});
    }),
  );

  // ---------------- IP GEOLOCATION LANGUAGE DETECTION ----------------
  const POST_SOVIET_COUNTRIES = new Set([
    'RU',
    'BY',
    'KZ',
    'UA',
    'UZ',
    'TM',
    'KG',
    'TJ',
    'AM',
    'AZ',
    'GE',
    'MD',
    'EE',
    'LV',
    'LT',
  ]);
  const ipCountryCache = new Map<string, {ts: number; countryCode: string | null}>();

  const normalizeIp = (raw: string | undefined | null): string | null => {
    if (!raw) return null;
    let ip = raw.trim();
    if (!ip) return null;
    if (ip.startsWith('::ffff:')) ip = ip.slice(7);
    if (ip.startsWith('[') && ip.includes(']')) {
      ip = ip.slice(1, ip.indexOf(']'));
    }
    if (ip.includes('.') && ip.includes(':')) {
      // strip IPv4 port e.g. 1.2.3.4:12345
      ip = ip.split(':')[0];
    }
    if (!ip || isIP(ip) === 0) return null;
    return ip;
  };

  const isPrivateOrLocalIp = (ip: string): boolean => {
    const lower = ip.toLowerCase();
    if (
      lower === '::1' ||
      lower === 'localhost' ||
      lower.startsWith('127.') ||
      lower.startsWith('10.') ||
      lower.startsWith('192.168.') ||
      lower.startsWith('169.254.') ||
      lower.startsWith('fe80:') ||
      lower.startsWith('fc') ||
      lower.startsWith('fd')
    ) {
      return true;
    }
    const m172 = /^172\.(\d+)\./.exec(lower);
    if (m172) {
      const second = Number(m172[1]);
      if (second >= 16 && second <= 31) return true;
    }
    const m100 = /^100\.(\d+)\./.exec(lower);
    if (m100) {
      const second = Number(m100[1]);
      if (second >= 64 && second <= 127) return true;
    }
    return false;
  };

  const extractClientIp = (req: Request): string | null => {
    const candidates: string[] = [];
    const cfIp = req.headers['cf-connecting-ip'];
    if (typeof cfIp === 'string') candidates.push(cfIp);
    const xRealIp = req.headers['x-real-ip'];
    if (typeof xRealIp === 'string') candidates.push(xRealIp);
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string') {
      for (const part of xff.split(',')) {
        candidates.push(part);
      }
    } else if (Array.isArray(xff)) {
      for (const entry of xff) {
        for (const part of entry.split(',')) candidates.push(part);
      }
    }
    if (req.ip) candidates.push(req.ip);
    if (req.socket?.remoteAddress) candidates.push(req.socket.remoteAddress);

    const normalized = candidates
      .map((c) => normalizeIp(c))
      .filter((c): c is string => Boolean(c));

    const firstPublic = normalized.find((ip) => !isPrivateOrLocalIp(ip));
    return firstPublic || normalized[0] || null;
  };

  app.get(
    `${apiPrefix}/geo/locale`,
    ah(async (req, res) => {
      const headerCandidates = [
        req.headers['cf-ipcountry'],
        req.headers['x-appengine-country'],
        req.headers['x-vercel-ip-country'],
        req.headers['x-country-code'],
        req.headers['geoip-country-code'],
      ];
      for (const rawHeader of headerCandidates) {
        if (typeof rawHeader === 'string') {
          const code = rawHeader.trim().toUpperCase();
          if (/^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'ZZ' && code !== 'T1') {
            const isFormerUssr = POST_SOVIET_COUNTRIES.has(code);
            res.json({
              lang: isFormerUssr ? 'ru' : 'en',
              countryCode: code,
              isFormerUssr,
              source: 'header',
            });
            return;
          }
        }
      }

      const clientIp = extractClientIp(req);
      const isPublic = Boolean(clientIp && !isPrivateOrLocalIp(clientIp));
      const cacheKey = isPublic && clientIp ? clientIp : '__SELF__';
      const now = Date.now();
      const GEO_TTL = 12 * 60 * 60 * 1000;

      let countryCode: string | null = null;
      const cachedGeo = ipCountryCache.get(cacheKey);
      if (cachedGeo && now - cachedGeo.ts < GEO_TTL) {
        countryCode = cachedGeo.countryCode;
      } else {
        const lookupUrl = isPublic && clientIp
          ? `https://api.country.is/${encodeURIComponent(clientIp)}`
          : 'https://api.country.is/';
        try {
          const geoRes = await fetch(lookupUrl, {
            signal: AbortSignal.timeout(2200),
          });
          if (geoRes.ok) {
            const json = (await geoRes.json()) as {country?: string};
            const code = (json.country || '').trim().toUpperCase();
            if (/^[A-Z]{2}$/.test(code)) {
              countryCode = code;
            }
          }
        } catch {
          // try fallback below
        }

        if (!countryCode) {
          const fallbackUrl = isPublic && clientIp
            ? `https://ipwho.is/${encodeURIComponent(clientIp)}`
            : 'https://ipwho.is/';
          try {
            const fbRes = await fetch(fallbackUrl, {
              signal: AbortSignal.timeout(2200),
            });
            if (fbRes.ok) {
              const json = (await fbRes.json()) as {
                success?: boolean;
                country_code?: string;
              };
              const code = (json.country_code || '').trim().toUpperCase();
              if (json.success !== false && /^[A-Z]{2}$/.test(code)) {
                countryCode = code;
              }
            }
          } catch {
            // ignore
          }
        }

        if (countryCode) {
          if (ipCountryCache.size > 2000) {
            const firstKey = ipCountryCache.keys().next().value;
            if (firstKey) ipCountryCache.delete(firstKey);
          }
          ipCountryCache.set(cacheKey, {ts: now, countryCode});
        }
      }

      if (countryCode) {
        const isFormerUssr = POST_SOVIET_COUNTRIES.has(countryCode);
        res.json({
          lang: isFormerUssr ? 'ru' : 'en',
          countryCode,
          isFormerUssr,
          source: 'geoip',
        });
        return;
      }

      const acceptLang = String(req.headers['accept-language'] || '').toLowerCase();
      const prefersRu = /\bru\b/.test(acceptLang);
      res.json({
        lang: prefersRu ? 'ru' : 'en',
        countryCode: null,
        isFormerUssr: prefersRu,
        source: 'accept-language',
      });
    }),
  );

  // ---------------- YANDEX MAPS TILE PROXY ----------------
  const tileCache = new Map<
    string,
    {ts: number; contentType: string; buf: Buffer}
  >();

  app.get(
    `${apiPrefix}/map/yandex-tile`,
    ah(async (req, res) => {
      const layerRaw = String(req.query.l || 'map');
      const layer =
        layerRaw === 'sat' || layerRaw === 'skl' ? layerRaw : 'map';
      const x = Number(req.query.x);
      const y = Number(req.query.y);
      const z = Number(req.query.z);
      const langParam = String(req.query.lang || '') === 'en_US' ? 'en_US' : 'ru_RU';

      if (
        !Number.isInteger(x) ||
        !Number.isInteger(y) ||
        !Number.isInteger(z) ||
        z < 0 ||
        z > 21 ||
        x < 0 ||
        y < 0 ||
        x >= 2 ** z ||
        y >= 2 ** z
      ) {
        res.status(400).end();
        return;
      }

      const cacheKey = `${layer}:${z}:${x}:${y}:${langParam}`;
      const now = Date.now();
      const TILE_TTL = 60 * 60 * 1000;
      const hit = tileCache.get(cacheKey);
      if (hit && now - hit.ts < TILE_TTL) {
        res.setHeader('Content-Type', hit.contentType);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(hit.buf);
        return;
      }

      const targetUrls =
        layer === 'sat'
          ? [
              `https://sat01.maps.yandex.net/tiles?l=sat&x=${x}&y=${y}&z=${z}&lang=${langParam}`,
              `https://sat02.maps.yandex.net/tiles?l=sat&x=${x}&y=${y}&z=${z}&lang=${langParam}`,
            ]
          : [
              `https://core-renderer-tiles.maps.yandex.net/tiles?l=${layer}&x=${x}&y=${y}&z=${z}&scale=2&lang=${langParam}`,
              `https://vec01.maps.yandex.net/tiles?l=${layer}&x=${x}&y=${y}&z=${z}&scale=2&lang=${langParam}`,
            ];

      for (const url of targetUrls) {
        try {
          const upstream = await fetch(url, {
            headers: {
              Referer: 'https://yandex.ru/',
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            },
            signal: AbortSignal.timeout(4500),
          });
          if (upstream.ok) {
            const arrayBuf = await upstream.arrayBuffer();
            const buf = Buffer.from(arrayBuf);
            if (buf.length > 0) {
              const contentType =
                upstream.headers.get('content-type') ||
                (layer === 'sat' ? 'image/jpeg' : 'image/png');
              if (tileCache.size > 600) {
                const oldestKey = tileCache.keys().next().value;
                if (oldestKey) tileCache.delete(oldestKey);
              }
              tileCache.set(cacheKey, {ts: now, contentType, buf});
              res.setHeader('Content-Type', contentType);
              res.setHeader('Cache-Control', 'public, max-age=3600');
              res.send(buf);
              return;
            }
          }
        } catch {
          // try next mirror
        }
      }

      res.status(502).end();
    }),
  );

  // ---------------- VENUE GEOCODING (FORWARD & REVERSE) ----------------
  function formatNominatimAddress(raw: {
    display_name?: string;
    address?: Record<string, string | undefined>;
  }): string {
    const a = raw.address || {};
    const locality =
      a.city || a.town || a.village || a.hamlet || a.municipality || a.state || '';
    const road = a.road || a.pedestrian || a.square || a.neighbourhood || a.suburb || '';
    const house = a.house_number || '';
    const poi = a.amenity || a.stadium || a.leisure || a.building || '';

    const streetPart = road ? (house ? `${road}, ${house}` : road) : '';
    const parts: string[] = [];
    if (locality) parts.push(locality);
    if (streetPart) parts.push(streetPart);
    if (poi && poi !== streetPart && poi !== locality) parts.push(`(${poi})`);

    if (parts.length > 0) return parts.join(', ').slice(0, 280);
    return String(raw.display_name || '').slice(0, 280);
  }

  app.get(
    `${apiPrefix}/geo/address-search`,
    ah(async (req, res) => {
      const q = String(req.query.q || '').trim();
      const lang = String(req.query.lang || 'ru') === 'en' ? 'en' : 'ru';
      if (q.length < 2 || q.length > 160) {
        res.json({items: []});
        return;
      }

      const biasLat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
      const biasLng = req.query.lng !== undefined ? Number(req.query.lng) : NaN;
      const hasBias =
        Number.isFinite(biasLat) &&
        Number.isFinite(biasLng) &&
        biasLat >= -90 &&
        biasLat <= 90 &&
        biasLng >= -180 &&
        biasLng <= 180;

      const cacheKey = `geo:search:${lang}:${q.toLowerCase()}:${hasBias ? `${biasLat.toFixed(2)},${biasLng.toFixed(2)}` : 'nobias'}`;
      const hit = getCached<Array<{address: string; subtitle: string; lat: number; lng: number}>>(cacheKey);
      if (hit) {
        res.json({items: hit});
        return;
      }

      try {
        const params = new URLSearchParams({
          q,
          format: 'jsonv2',
          addressdetails: '1',
          limit: '7',
          countrycodes: 'ru,by,kz,rs',
          'accept-language': lang,
        });
        if (hasBias) {
          const dLng = 0.65;
          const dLat = 0.45;
          params.set(
            'viewbox',
            `${(biasLng - dLng).toFixed(4)},${(biasLat + dLat).toFixed(4)},${(biasLng + dLng).toFixed(4)},${(biasLat - dLat).toFixed(4)}`,
          );
        }

        const upstream = await fetch(
          `https://nominatim.openstreetmap.org/search?${params.toString()}`,
          {
            headers: {
              'User-Agent': 'PlaceFest-Portal/1.0 (venue-picker)',
              'Accept-Language': lang,
            },
            signal: AbortSignal.timeout(4500),
          },
        );
        if (!upstream.ok) {
          res.json({items: []});
          return;
        }
        const json = (await upstream.json()) as Array<{
          lat: string;
          lon: string;
          display_name?: string;
          address?: Record<string, string | undefined>;
        }>;

        const items = (Array.isArray(json) ? json : [])
          .map((row) => {
            const lat = Number(row.lat);
            const lng = Number(row.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const formatted = formatNominatimAddress(row);
            return {
              address: formatted || String(row.display_name || ''),
              subtitle: String(row.display_name || ''),
              lat: Number(lat.toFixed(6)),
              lng: Number(lng.toFixed(6)),
            };
          })
          .filter(Boolean) as Array<{address: string; subtitle: string; lat: number; lng: number}>;

        setCached(cacheKey, items, 10 * 60 * 1000);
        res.json({items});
      } catch {
        res.json({items: []});
      }
    }),
  );

  app.get(
    `${apiPrefix}/geo/reverse`,
    ah(async (req, res) => {
      const lat = Number(req.query.lat);
      const lng = Number(req.query.lng);
      const lang = String(req.query.lang || 'ru') === 'en' ? 'en' : 'ru';

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        res.status(400).json({
          code: 'INVALID_COORDS',
          message: 'Некорректные координаты',
        });
        return;
      }

      const rLat = Number(lat.toFixed(6));
      const rLng = Number(lng.toFixed(6));
      const cacheKey = `geo:rev:${lang}:${rLat.toFixed(4)},${rLng.toFixed(4)}`;
      const hit = getCached<{address: string | null; lat: number; lng: number}>(cacheKey);
      if (hit) {
        res.json({...hit, lat: rLat, lng: rLng});
        return;
      }

      try {
        const params = new URLSearchParams({
          lat: String(rLat),
          lon: String(rLng),
          format: 'jsonv2',
          addressdetails: '1',
          zoom: '18',
          'accept-language': lang,
        });

        const upstream = await fetch(
          `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
          {
            headers: {
              'User-Agent': 'PlaceFest-Portal/1.0 (venue-picker)',
              'Accept-Language': lang,
            },
            signal: AbortSignal.timeout(4500),
          },
        );

        if (!upstream.ok) {
          res.json({address: null, lat: rLat, lng: rLng});
          return;
        }

        const json = (await upstream.json()) as {
          error?: string;
          display_name?: string;
          address?: Record<string, string | undefined>;
        };
        if (json.error) {
          res.json({address: null, lat: rLat, lng: rLng});
          return;
        }

        const formatted = formatNominatimAddress(json);
        const payload = {
          address: formatted || json.display_name || null,
          lat: rLat,
          lng: rLng,
        };
        setCached(cacheKey, payload, 15 * 60 * 1000);
        res.json(payload);
      } catch {
        res.json({address: null, lat: rLat, lng: rLng});
      }
    }),
  );

  // ---------------- MESSENGER PUSH BOTS (TELEGRAM / MAX / VK) ----------------
  const isMessengerProvider = (raw: string): raw is MessengerProvider =>
    raw === 'telegram' || raw === 'max' || raw === 'vk';

  app.get(
    `${apiPrefix}/users/me/messengers`,
    requireAuth,
    ah(async (req, res) => {
      await Promise.all([
        ensureTelegramBotHandle(),
        flushPendingTelegramUpdatesForUser(req.authUser!.id),
      ]);
      const links = await dbAll<{
        id: number;
        provider: MessengerProvider;
        external_chat_id: string;
        external_username: string | null;
        enabled: number;
        created_at: string;
        updated_at: string;
      }>(
        `SELECT id, provider, external_chat_id, external_username, enabled, created_at, updated_at
         FROM user_messenger_links
         WHERE user_id = ?
         ORDER BY provider ASC`,
        req.authUser!.id,
      );
      res.json({
        providers: getMessengerConfigStatus(),
        links,
      });
    }),
  );

  app.post(
    `${apiPrefix}/users/me/messengers/link-token`,
    requireAuth,
    ah(async (req, res) => {
      const {provider} = req.body as {provider?: string};
      if (!provider || !isMessengerProvider(provider)) {
        res.status(400).json({
          code: 'INVALID_PROVIDER',
          message: 'Укажите мессенджер: telegram, max или vk',
        });
        return;
      }
      const created = await createMessengerLinkToken(req.authUser!.id, provider);
      res.json({
        provider,
        ...created,
      });
    }),
  );

  app.patch(
    `${apiPrefix}/users/me/messengers/:provider`,
    requireAuth,
    ah(async (req, res) => {
      const provider = String(req.params.provider || '').toLowerCase();
      if (!isMessengerProvider(provider)) {
        res.status(400).json({code: 'INVALID_PROVIDER', message: 'Неподдерживаемый мессенджер'});
        return;
      }
      const {enabled} = req.body as {enabled?: boolean};
      await dbRun(
        `UPDATE user_messenger_links
         SET enabled = ?, updated_at = datetime('now')
         WHERE user_id = ? AND provider = ?`,
        enabled ? 1 : 0,
        req.authUser!.id,
        provider,
      );
      res.json({ok: true, provider, enabled: Boolean(enabled)});
    }),
  );

  app.delete(
    `${apiPrefix}/users/me/messengers/:provider`,
    requireAuth,
    ah(async (req, res) => {
      const provider = String(req.params.provider || '').toLowerCase();
      if (!isMessengerProvider(provider)) {
        res.status(400).json({code: 'INVALID_PROVIDER', message: 'Неподдерживаемый мессенджер'});
        return;
      }
      await dbRun(
        `DELETE FROM user_messenger_links WHERE user_id = ? AND provider = ?`,
        req.authUser!.id,
        provider,
      );
      res.json({ok: true, provider});
    }),
  );

  app.post(
    `${apiPrefix}/users/me/messengers/:provider/test`,
    requireAuth,
    ah(async (req, res) => {
      const provider = String(req.params.provider || '').toLowerCase();
      if (!isMessengerProvider(provider)) {
        res.status(400).json({code: 'INVALID_PROVIDER', message: 'Неподдерживаемый мессенджер'});
        return;
      }
      const link = await dbGet<{external_chat_id: string}>(
        `SELECT external_chat_id FROM user_messenger_links WHERE user_id = ? AND provider = ?`,
        req.authUser!.id,
        provider,
      );
      if (!link) {
        res.status(404).json({
          code: 'LINK_NOT_FOUND',
          message: 'Этот мессенджер ещё не привязан к вашему профилю',
        });
        return;
      }
      const result = await sendMessengerMessage(
        provider,
        link.external_chat_id,
        `Тестовое уведомление PlaceFest для ${req.authUser!.full_name}. Push-уведомления по вашим мероприятиям работают!`,
      );
      if (!result.sent) {
        res.status(502).json({
          code: 'BOT_DELIVERY_FAILED',
          message: result.error || 'Не удалось отправить сообщение через бота',
        });
        return;
      }
      res.json({ok: true});
    }),
  );

  app.post(
    `${apiPrefix}/bots/telegram/webhook`,
    ah(async (req, res) => {
      const expectedSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
      if (!expectedSecret && process.env.NODE_ENV === 'production') {
        res.status(403).json({code: 'WEBHOOK_SECRET_NOT_CONFIGURED', message: 'Forbidden'});
        return;
      }
      if (expectedSecret) {
        const providedSecret = String(req.headers['x-telegram-bot-api-secret-token'] || '');
        if (!providedSecret || !safeTimingEquals(expectedSecret, providedSecret)) {
          res.status(403).json({code: 'INVALID_WEBHOOK_SECRET', message: 'Forbidden'});
          return;
        }
      }

      await handleTelegramUpdate(req.body as TelegramUpdate);
      res.json({ok: true});
    }),
  );

  app.post(
    `${apiPrefix}/bots/max/webhook`,
    ah(async (req, res) => {
      const expectedSecret = (process.env.MAX_WEBHOOK_SECRET || '').trim();
      if (!expectedSecret && process.env.NODE_ENV === 'production') {
        res.status(403).json({code: 'WEBHOOK_SECRET_NOT_CONFIGURED', message: 'Forbidden'});
        return;
      }
      if (expectedSecret) {
        const providedSecret = String(
          req.headers['x-max-bot-api-secret'] || req.headers['x-webhook-secret'] || '',
        );
        if (!providedSecret || !safeTimingEquals(expectedSecret, providedSecret)) {
          res.status(403).json({code: 'INVALID_WEBHOOK_SECRET', message: 'Forbidden'});
          return;
        }
      }

      const update = req.body as {
        update_type?: string;
        chat_id?: number | string;
        payload?: string;
        user?: {user_id?: number | string; username?: string; name?: string};
        message?: {
          recipient?: {chat_id?: number | string};
          sender?: {user_id?: number | string; username?: string; name?: string};
          body?: {text?: string};
        };
      };

      const chatIdRaw =
        update?.message?.recipient?.chat_id ??
        update?.chat_id ??
        update?.message?.sender?.user_id ??
        update?.user?.user_id;
      const chatId = chatIdRaw !== undefined && chatIdRaw !== null ? String(chatIdRaw) : '';
      const rawText = (update?.message?.body?.text || update?.payload || '').trim();
      const username =
        update?.message?.sender?.username ||
        update?.message?.sender?.name ||
        update?.user?.username ||
        update?.user?.name ||
        null;

      if (chatId) {
        const lower = rawText.toLowerCase();
        if (lower === '/myevents' || lower === 'заявки') {
          const summary = await formatUserAppliedEventsSummary('max', chatId);
          await sendMessengerMessage('max', chatId, summary);
        } else if (lower === '/stop') {
          await dbRun(
            `UPDATE user_messenger_links SET enabled = 0, updated_at = datetime('now')
             WHERE provider = 'max' AND external_chat_id = ?`,
            chatId,
          );
          await sendMessengerMessage(
            'max',
            chatId,
            'Push-уведомления PlaceFest в MAX отключены.',
          );
        } else {
          const token = extractLinkTokenFromText(rawText);
          if (token) {
            const linked = await consumeMessengerLinkToken({
              provider: 'max',
              token,
              externalChatId: chatId,
              externalUsername: username,
            });
            if (linked.ok) {
              const summary = await formatUserAppliedEventsSummary('max', chatId);
              await sendMessengerMessage(
                'max',
                chatId,
                `Аккаунт PlaceFest (${linked.fullName}) успешно привязан к MAX!\n\n${summary}`,
              );
            } else {
              await sendMessengerMessage(
                'max',
                chatId,
                'Код привязки недействителен или истёк. Создайте новый код в личном кабинете PlaceFest.',
              );
            }
          } else if (update?.update_type === 'bot_started') {
            await sendMessengerMessage(
              'max',
              chatId,
              'Привет! Отправьте код привязки вида PF-XXXXXXXXXX из личного кабинета PlaceFest, чтобы получать уведомления по мероприятиям.',
            );
          }
        }
      }

      res.json({ok: true});
    }),
  );

  app.post(
    `${apiPrefix}/bots/vk/webhook`,
    ah(async (req, res) => {
      const payload = req.body as {
        type?: string;
        secret?: string;
        group_id?: number;
        object?: {
          message?: {
            peer_id?: number;
            from_id?: number;
            text?: string;
            ref?: string;
          };
        };
      };

      const expectedSecret = (process.env.VK_CALLBACK_SECRET || '').trim();
      if (!expectedSecret && process.env.NODE_ENV === 'production') {
        res.status(403).type('text/plain').send('forbidden');
        return;
      }
      if (expectedSecret) {
        const providedSecret = typeof payload?.secret === 'string' ? payload.secret : '';
        if (!providedSecret || !safeTimingEquals(expectedSecret, providedSecret)) {
          res.status(403).type('text/plain').send('forbidden');
          return;
        }
      }

      if (payload?.type === 'confirmation') {
        const confirmationCode = (process.env.VK_CONFIRMATION_CODE || '').trim();
        if (!confirmationCode) {
          res.status(503).type('text/plain').send('VK_CONFIRMATION_CODE is not set');
          return;
        }
        res.type('text/plain').send(confirmationCode);
        return;
      }

      if (payload?.type === 'message_new') {
        const msg = payload.object?.message;
        const peerId = msg?.peer_id ?? msg?.from_id;
        const chatId = peerId !== undefined ? String(peerId) : '';
        const text = (msg?.text || '').trim();
        const refToken = (msg?.ref || '').trim();

        if (chatId) {
          const lower = text.toLowerCase();
          if (lower === '/myevents' || lower === 'заявки') {
            const summary = await formatUserAppliedEventsSummary('vk', chatId);
            await sendMessengerMessage('vk', chatId, summary);
          } else if (lower === '/stop' || lower === 'стоп') {
            await dbRun(
              `UPDATE user_messenger_links SET enabled = 0, updated_at = datetime('now')
               WHERE provider = 'vk' AND external_chat_id = ?`,
              chatId,
            );
            await sendMessengerMessage(
              'vk',
              chatId,
              'Push-уведомления PlaceFest в VK отключены.',
            );
          } else {
            const token =
              extractLinkTokenFromText(refToken) || extractLinkTokenFromText(text);
            if (token) {
              const linked = await consumeMessengerLinkToken({
                provider: 'vk',
                token,
                externalChatId: chatId,
                externalUsername: `id${chatId}`,
              });
              if (linked.ok) {
                const summary = await formatUserAppliedEventsSummary('vk', chatId);
                await sendMessengerMessage(
                  'vk',
                  chatId,
                  `Аккаунт PlaceFest (${linked.fullName}) успешно привязан к VK!\n\n${summary}`,
                );
              } else {
                await sendMessengerMessage(
                  'vk',
                  chatId,
                  'Код привязки недействителен или истёк. Создайте новый код в личном кабинете PlaceFest.',
                );
              }
            } else if (lower === 'начать' || lower === 'start') {
              await sendMessengerMessage(
                'vk',
                chatId,
                'Привет! Пришлите код привязки вида PF-XXXXXXXXXX из личного кабинета PlaceFest для подключения push-уведомлений.',
              );
            }
          }
        }
      }

      res.type('text/plain').send('ok');
    }),
  );

  // ---------------- OWNER INTEGRATIONS STATUS & ACTIONS ----------------
  app.get(
    `${apiPrefix}/admin/integrations/status`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      await ensureTelegramBotHandle();
      res.json({
        email: getEmailConfigDetails(),
        messengers: getMessengerAdminDetails(),
        webPush: await getWebPushAdminStatus(),
      });
    }),
  );

  app.put(
    `${apiPrefix}/admin/integrations/messengers`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }

      const body = req.body as {
        telegram?: {
          username?: string;
          token?: string;
          clearToken?: boolean;
          webhookSecret?: string;
          clearWebhookSecret?: boolean;
          apiBaseUrl?: string;
          webhookPublicUrl?: string;
          relaySecret?: string;
          clearRelaySecret?: boolean;
        };
        max?: {
          username?: string;
          token?: string;
          clearToken?: boolean;
          webhookSecret?: string;
          clearWebhookSecret?: boolean;
        };
        vk?: {
          screenName?: string;
          groupId?: string;
          token?: string;
          clearToken?: boolean;
          confirmationCode?: string;
          clearConfirmationCode?: boolean;
          callbackSecret?: string;
          clearCallbackSecret?: boolean;
        };
      };

      const sanitizeHandle = (raw: string | undefined): string =>
        (raw || '').trim().replace(/^@/, '');

      const validateHandle = (val: string, label: string): boolean => {
        if (!val) return true;
        return /^[a-zA-Z0-9_.-]{2,80}$/.test(val);
      };

      const tgHandle = body.telegram ? sanitizeHandle(body.telegram.username) : undefined;
      const maxHandle = body.max ? sanitizeHandle(body.max.username) : undefined;
      const vkHandle = body.vk ? sanitizeHandle(body.vk.screenName) : undefined;

      if (
        (tgHandle !== undefined && !validateHandle(tgHandle, 'Telegram')) ||
        (maxHandle !== undefined && !validateHandle(maxHandle, 'MAX')) ||
        (vkHandle !== undefined && !validateHandle(vkHandle, 'VK'))
      ) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Имя бота / сообщества должно содержать только латиницу, цифры, «_», «.» или «-»',
        });
        return;
      }

      const updates: Record<string, string | null | undefined> = {};

      if (body.telegram) {
        if (tgHandle !== undefined) updates.TELEGRAM_BOT_USERNAME = tgHandle || null;
        if (body.telegram.clearToken) {
          updates.TELEGRAM_BOT_TOKEN = null;
        } else if (body.telegram.token && body.telegram.token.trim()) {
          updates.TELEGRAM_BOT_TOKEN = body.telegram.token.trim();
        }
        if (body.telegram.clearWebhookSecret) {
          updates.TELEGRAM_WEBHOOK_SECRET = null;
        } else if (body.telegram.webhookSecret && body.telegram.webhookSecret.trim()) {
          updates.TELEGRAM_WEBHOOK_SECRET = body.telegram.webhookSecret.trim();
        }
        if (body.telegram.apiBaseUrl !== undefined) {
          const rawApiBase = body.telegram.apiBaseUrl.trim();
          if (rawApiBase) {
            const normalized = normalizeTelegramHttpsUrl(rawApiBase);
            if (!normalized) {
              res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'URL ретранслятора Telegram Bot API должен начинаться с https:// (или http://localhost для тестов) и не содержать query/параметров',
              });
              return;
            }
            updates.TELEGRAM_API_BASE_URL = normalized;
          } else {
            updates.TELEGRAM_API_BASE_URL = null;
          }
        }
        if (body.telegram.webhookPublicUrl !== undefined) {
          const rawHookUrl = body.telegram.webhookPublicUrl.trim();
          if (rawHookUrl) {
            const normalized = normalizeTelegramHttpsUrl(rawHookUrl);
            if (!normalized) {
              res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Публичный URL Telegram webhook должен начинаться с https:// (или http://localhost для тестов) и не содержать query/параметров',
              });
              return;
            }
            updates.TELEGRAM_WEBHOOK_PUBLIC_URL = normalized;
          } else {
            updates.TELEGRAM_WEBHOOK_PUBLIC_URL = null;
          }
        }
        if (body.telegram.clearRelaySecret) {
          updates.TELEGRAM_RELAY_SECRET = null;
        } else if (body.telegram.relaySecret && body.telegram.relaySecret.trim()) {
          updates.TELEGRAM_RELAY_SECRET = body.telegram.relaySecret.trim();
        }
      }

      if (body.max) {
        if (maxHandle !== undefined) updates.MAX_BOT_USERNAME = maxHandle || null;
        if (body.max.clearToken) {
          updates.MAX_BOT_TOKEN = null;
        } else if (body.max.token && body.max.token.trim()) {
          updates.MAX_BOT_TOKEN = body.max.token.trim();
        }
        if (body.max.clearWebhookSecret) {
          updates.MAX_WEBHOOK_SECRET = null;
        } else if (body.max.webhookSecret && body.max.webhookSecret.trim()) {
          updates.MAX_WEBHOOK_SECRET = body.max.webhookSecret.trim();
        }
      }

      if (body.vk) {
        if (vkHandle !== undefined) updates.VK_GROUP_SCREEN_NAME = vkHandle || null;
        if (body.vk.groupId !== undefined) {
          const cleanGroupId = body.vk.groupId.trim();
          if (cleanGroupId && !/^\d{1,20}$/.test(cleanGroupId)) {
            res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: 'ID сообщества VK должен состоять только из цифр',
            });
            return;
          }
          updates.VK_GROUP_ID = cleanGroupId || null;
        }
        if (body.vk.clearToken) {
          updates.VK_BOT_TOKEN = null;
        } else if (body.vk.token && body.vk.token.trim()) {
          updates.VK_BOT_TOKEN = body.vk.token.trim();
        }
        if (body.vk.clearConfirmationCode) {
          updates.VK_CONFIRMATION_CODE = null;
        } else if (body.vk.confirmationCode && body.vk.confirmationCode.trim()) {
          updates.VK_CONFIRMATION_CODE = body.vk.confirmationCode.trim();
        }
        if (body.vk.clearCallbackSecret) {
          updates.VK_CALLBACK_SECRET = null;
        } else if (body.vk.callbackSecret && body.vk.callbackSecret.trim()) {
          updates.VK_CALLBACK_SECRET = body.vk.callbackSecret.trim();
        }
      }

      try {
        updateEnvVariables(updates);
      } catch (err) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: err instanceof Error ? err.message : 'Некорректные параметры',
        });
        return;
      }

      restartTelegramBotPolling();

      res.json({
        ok: true,
        messengers: getMessengerAdminDetails(),
      });
    }),
  );

  app.put(
    `${apiPrefix}/admin/integrations/email`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }

      const body = req.body as {
        preferredProvider?: string;
        brevoApiKey?: string;
        clearBrevoKey?: boolean;
        resendApiKey?: string;
        clearResendKey?: boolean;
        smtpHost?: string;
        smtpPort?: number | string;
        smtpSecure?: boolean;
        smtpUser?: string;
        smtpPass?: string;
        clearSmtpPass?: boolean;
        smtpFrom?: string;
        smtpReplyTo?: string;
        smtpArchiveBcc?: string;
        imapSaveSent?: boolean;
        imapHost?: string;
        imapPort?: number | string;
        imapSecure?: boolean;
        imapUser?: string;
        imapPass?: string;
        clearImapPass?: boolean;
        imapSentFolder?: string;
      };

      const updates: Record<string, string | null | undefined> = {};

      if (body.preferredProvider !== undefined) {
        const pref = body.preferredProvider.trim().toLowerCase();
        if (!['auto', 'brevo', 'resend', 'smtp'].includes(pref)) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: 'Неизвестный почтовый провайдер'});
          return;
        }
        updates.EMAIL_PROVIDER = pref === 'auto' ? null : pref;
      }

      if (body.clearBrevoKey) {
        updates.BREVO_API_KEY = null;
      } else if (body.brevoApiKey && body.brevoApiKey.trim()) {
        updates.BREVO_API_KEY = body.brevoApiKey.trim();
      }

      if (body.clearResendKey) {
        updates.RESEND_API_KEY = null;
      } else if (body.resendApiKey && body.resendApiKey.trim()) {
        updates.RESEND_API_KEY = body.resendApiKey.trim();
      }

      if (body.smtpHost !== undefined) {
        updates.SMTP_HOST = body.smtpHost.trim() || null;
      }
      if (body.smtpPort !== undefined) {
        const p = Number(body.smtpPort || 587);
        if (!Number.isInteger(p) || p < 1 || p > 65535) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: 'Порт SMTP должен быть от 1 до 65535'});
          return;
        }
        updates.SMTP_PORT = String(p);
      }
      if (body.smtpSecure !== undefined) {
        updates.SMTP_SECURE = body.smtpSecure ? 'true' : 'false';
      }
      if (body.smtpUser !== undefined) {
        updates.SMTP_USER = body.smtpUser.trim() || null;
      }
      if (body.clearSmtpPass) {
        updates.SMTP_PASS = null;
      } else if (body.smtpPass && body.smtpPass.trim()) {
        updates.SMTP_PASS = body.smtpPass.trim();
      }

      if (body.smtpFrom !== undefined) {
        const cleanFrom = body.smtpFrom.trim();
        if (cleanFrom && !cleanFrom.includes('@')) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите корректный адрес отправителя (SMTP_FROM)'});
          return;
        }
        updates.SMTP_FROM = cleanFrom || null;
      }
      if (body.smtpReplyTo !== undefined) {
        const cleanReply = body.smtpReplyTo.trim();
        if (cleanReply && !isValidSimpleEmail(cleanReply)) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите корректный Reply-To email'});
          return;
        }
        updates.SMTP_REPLY_TO = cleanReply || null;
      }
      if (body.smtpArchiveBcc !== undefined) {
        const rawBcc = body.smtpArchiveBcc.trim();
        if (!rawBcc) {
          updates.SMTP_ARCHIVE_BCC = null;
        } else {
          const parsedBcc = rawBcc
            .split(/[,;]/)
            .map((part) => part.trim().toLowerCase())
            .filter(Boolean);
          if (parsedBcc.some((addr) => !isValidSimpleEmail(addr))) {
            res.status(400).json({
              code: 'VALIDATION_ERROR',
              message: 'Укажите корректные email-адреса для скрытой копии (BCC), через запятую',
            });
            return;
          }
          updates.SMTP_ARCHIVE_BCC = Array.from(new Set(parsedBcc)).join(', ');
        }
      }
      if (body.imapSaveSent !== undefined) {
        updates.IMAP_SAVE_SENT = body.imapSaveSent ? 'true' : 'false';
      }
      if (body.imapHost !== undefined) {
        const cleanImapHost = body.imapHost.trim();
        if (cleanImapHost && (/[\s\r\n\0]/.test(cleanImapHost) || cleanImapHost.includes('://'))) {
          res.status(400).json({
            code: 'VALIDATION_ERROR',
            message: 'Укажите только домен или IP IMAP-сервера без http://',
          });
          return;
        }
        updates.IMAP_HOST = cleanImapHost || null;
      }
      if (body.imapPort !== undefined) {
        const p = Number(body.imapPort || 993);
        if (!Number.isInteger(p) || p < 1 || p > 65535) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: 'Порт IMAP должен быть от 1 до 65535'});
          return;
        }
        updates.IMAP_PORT = String(p);
      }
      if (body.imapSecure !== undefined) {
        updates.IMAP_SECURE = body.imapSecure ? 'true' : 'false';
      }
      if (body.imapUser !== undefined) {
        updates.IMAP_USER = body.imapUser.trim() || null;
      }
      if (body.clearImapPass) {
        updates.IMAP_PASS = null;
      } else if (body.imapPass && body.imapPass.trim()) {
        updates.IMAP_PASS = body.imapPass.trim();
      }
      if (body.imapSentFolder !== undefined) {
        const cleanFolder = body.imapSentFolder.trim();
        if (cleanFolder && /[\r\n\0]/.test(cleanFolder)) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: 'Некорректное имя папки IMAP'});
          return;
        }
        updates.IMAP_SENT_FOLDER = cleanFolder || null;
      }

      try {
        updateEnvVariables(updates);
      } catch (err) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: err instanceof Error ? err.message : 'Некорректные настройки почты',
        });
        return;
      }

      resetSmtpTransporterCache();

      res.json({
        ok: true,
        email: getEmailConfigDetails(),
      });
    }),
  );

  app.get(
    `${apiPrefix}/admin/integrations/email/logs`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const rows = await dbAll(
        `SELECT id, recipient_email, type, subject, event_id, delivery_status, delivery_provider, delivery_error, imap_saved, sent_at
         FROM notifications
         WHERE channel = 'email'
         ORDER BY id DESC
         LIMIT 50`,
      );
      res.json({items: rows});
    }),
  );

  app.post(
    `${apiPrefix}/admin/integrations/test-email`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const {to} = req.body as {to?: string};
      const targetEmail = (to || req.authUser!.email || '').trim().toLowerCase();
      if (!targetEmail || !isValidSimpleEmail(targetEmail)) {
        res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите корректный email'});
        return;
      }
      if (!isSmtpConfigured()) {
        res.status(400).json({
          code: 'EMAIL_NOT_CONFIGURED',
          message: 'Не настроен BREVO_API_KEY, RESEND_API_KEY или SMTP_HOST в .env',
        });
        return;
      }
      const subject = 'Тест доставки писем — PlaceFest';
      const bodyText =
        'Это тестовое сервисное письмо от портала PlaceFest. Доставка работает корректно.';
      const insertRes = await dbRun(
        `INSERT INTO notifications (user_id, recipient_email, type, channel, subject, body, delivery_status)
         VALUES (?, ?, 'test_email', 'email', ?, ?, 'queued')`,
        req.authUser!.id,
        targetEmail,
        subject,
        bodyText,
      );
      const notificationId = Number(insertRes.lastInsertRowid || 0);
      try {
        const result = await sendMailDetailed({
          to: targetEmail,
          subject,
          text: bodyText,
          awaitImap: true,
        });
        if (notificationId > 0) {
          await dbRun(
            `UPDATE notifications
             SET delivery_status = ?, delivery_provider = ?, delivery_error = ?, imap_saved = ?
             WHERE id = ?`,
            result.sent ? 'sent' : 'failed',
            result.provider,
            result.imapError ? `IMAP: ${result.imapError}`.slice(0, 300) : result.error || null,
            result.imapSaved ? 1 : 0,
            notificationId,
          );
        }
        res.json({
          ok: result.sent,
          provider: result.provider,
          to: targetEmail,
          imapSaved: result.imapSaved,
          imapError: result.imapError || null,
        });
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Ошибка отправки письма';
        if (notificationId > 0) {
          await dbRun(
            `UPDATE notifications
             SET delivery_status = 'failed', delivery_provider = ?, delivery_error = ?, imap_saved = 0
             WHERE id = ?`,
            getActiveEmailProvider(),
            errMsg.slice(0, 300),
            notificationId,
          );
        }
        res.status(502).json({
          code: 'EMAIL_DELIVERY_FAILED',
          message: errMsg,
        });
      }
    }),
  );

  app.post(
    `${apiPrefix}/admin/integrations/sync-webhooks`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const {baseUrl} = req.body as {baseUrl?: string};
      let parsedUrl: URL;
      try {
        parsedUrl = new URL((baseUrl || '').trim());
      } catch {
        res.status(400).json({
          code: 'INVALID_URL',
          message: 'Укажите корректный публичный HTTPS-адрес портала',
        });
        return;
      }
      if (parsedUrl.protocol !== 'https:') {
        res.status(400).json({
          code: 'HTTPS_REQUIRED',
          message: 'Для вебхуков Telegram и MAX требуется протокол HTTPS',
        });
        return;
      }
      const result = await syncMessengerWebhooks(parsedUrl.origin);
      res.json({ok: true, result});
    }),
  );

  // ---------------- WEB PUSH (PWA) ----------------
  const pushTestRateMap = new Map<string, {count: number; resetAt: number}>();
  const checkPushTestRate = (key: string, maxPerMin: number): boolean => {
    const now = Date.now();
    if (pushTestRateMap.size > 500) {
      for (const [k, v] of pushTestRateMap) {
        if (v.resetAt <= now) pushTestRateMap.delete(k);
      }
    }
    const existing = pushTestRateMap.get(key);
    if (!existing || existing.resetAt <= now) {
      pushTestRateMap.set(key, {count: 1, resetAt: now + 60_000});
      return true;
    }
    if (existing.count >= maxPerMin) return false;
    existing.count += 1;
    return true;
  };

  app.get(
    `${apiPrefix}/push/vapid-public-key`,
    requireAuth,
    ah(async (_req, res) => {
      const publicKey = await getWebPushPublicKey();
      res.json({publicKey});
    }),
  );

  app.get(
    `${apiPrefix}/users/me/push-subscriptions`,
    requireAuth,
    ah(async (req, res) => {
      const rows = await dbAll<{
        id: number;
        endpoint: string;
        user_agent: string | null;
        enabled: number;
        created_at: string;
        updated_at: string;
        last_error: string | null;
      }>(
        `SELECT id, endpoint, user_agent, enabled, created_at, updated_at, last_error
         FROM web_push_subscriptions
         WHERE user_id = ?
         ORDER BY updated_at DESC`,
        req.authUser!.id,
      );
      const publicKey = await getWebPushPublicKey();
      res.json({
        publicKey,
        count: rows.filter((r) => Number(r.enabled) === 1).length,
        items: rows.map((r) => {
          let host = 'push';
          try {
            host = new URL(r.endpoint).hostname;
          } catch {
            // keep default
          }
          return {
            id: r.id,
            host,
            userAgent: r.user_agent,
            enabled: Number(r.enabled) === 1,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
            lastError: r.last_error,
          };
        }),
      });
    }),
  );

  app.post(
    `${apiPrefix}/push/subscribe`,
    requireAuth,
    ah(async (req, res) => {
      const body = req.body as {
        endpoint?: unknown;
        keys?: {p256dh?: unknown; auth?: unknown};
        userAgent?: unknown;
      };
      if (!isValidPushEndpoint(body?.endpoint)) {
        res.status(400).json({
          code: 'INVALID_ENDPOINT',
          message: 'Некорректный адрес push-подписки (требуется публичный HTTPS endpoint)',
        });
        return;
      }
      if (!isValidPushKey(body?.keys?.p256dh) || !isValidPushKey(body?.keys?.auth)) {
        res.status(400).json({
          code: 'INVALID_KEYS',
          message: 'Некорректные криптографические ключи подписки',
        });
        return;
      }
      const ua =
        typeof body.userAgent === 'string'
          ? body.userAgent
          : String(req.headers['user-agent'] || '');
      const saved = await upsertWebPushSubscription({
        userId: req.authUser!.id,
        endpoint: body.endpoint.trim(),
        p256dh: body.keys.p256dh.trim(),
        auth: body.keys.auth.trim(),
        userAgent: ua,
      });
      res.json({ok: true, id: saved.id});
    }),
  );

  app.delete(
    `${apiPrefix}/push/subscribe`,
    requireAuth,
    ah(async (req, res) => {
      const body = (req.body || {}) as {endpoint?: unknown};
      if (typeof body.endpoint === 'string' && body.endpoint.trim()) {
        await dbRun(
          `DELETE FROM web_push_subscriptions WHERE user_id = ? AND endpoint = ?`,
          req.authUser!.id,
          body.endpoint.trim(),
        );
      } else {
        await dbRun(
          `DELETE FROM web_push_subscriptions WHERE user_id = ?`,
          req.authUser!.id,
        );
      }
      res.json({ok: true});
    }),
  );

  app.post(
    `${apiPrefix}/push/test`,
    requireAuth,
    ah(async (req, res) => {
      if (!checkPushTestRate(`user:${req.authUser!.id}`, 6)) {
        res.status(429).json({
          code: 'RATE_LIMITED',
          message: 'Слишком много тестовых пушей. Подождите минуту.',
        });
        return;
      }
      const summary = await sendWebPushToUser(req.authUser!.id, {
        title: 'PlaceFest — тест уведомлений',
        body: 'Push-уведомления на этом устройстве работают корректно.',
        url: '/',
        tag: 'placefest-user-test',
      });
      if (summary.total === 0) {
        res.status(400).json({
          code: 'NO_SUBSCRIPTIONS',
          message: 'Сначала включите push-уведомления на этом устройстве',
        });
        return;
      }
      await dbRun(
        `INSERT INTO notifications (user_id, recipient_email, type, channel, subject, body, delivery_status, delivery_provider, delivery_error)
         VALUES (?, ?, 'test_push', 'web_push', ?, ?, ?, 'web_push', ?)`,
        req.authUser!.id,
        req.authUser!.email,
        'PlaceFest — тест уведомлений',
        `Доставлено: ${summary.sent}/${summary.total} (удалено неактивных: ${summary.removed})`,
        summary.sent > 0 ? 'sent' : 'failed',
        summary.errors.length > 0 ? summary.errors.join('; ').slice(0, 300) : null,
      ).catch(() => {});
      res.json({ok: summary.sent > 0, ...summary});
    }),
  );

  app.get(
    `${apiPrefix}/admin/integrations/push/logs`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const rows = await dbAll(
        `SELECT id, recipient_email, type, subject, event_id, delivery_status, delivery_error, sent_at
         FROM notifications
         WHERE channel = 'web_push'
         ORDER BY id DESC
         LIMIT 30`,
      );
      res.json({items: rows});
    }),
  );

  app.post(
    `${apiPrefix}/admin/integrations/push/regenerate-keys`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      const result = await regenerateDbVapidKeys();
      if (!result.ok) {
        res.status(409).json({
          code: 'ENV_LOCKED',
          message: 'Ключи VAPID заданы через .env — обновляйте их в переменных окружения сервера',
        });
        return;
      }
      await dbRun(
        `INSERT INTO audit_logs (event_id, entity, entity_id, user_id, action, old_value, new_value)
         VALUES (NULL, 'portal_config', 0, ?, 'webpush_keys_regenerated', NULL, ?)`,
        req.authUser!.id,
        JSON.stringify({subject: result.subject}),
      ).catch(() => {});
      res.json({ok: true, webPush: await getWebPushAdminStatus()});
    }),
  );

  app.post(
    `${apiPrefix}/admin/integrations/test-push`,
    requireAuth,
    ah(async (req, res) => {
      if (!(await isPortalOwner(req.authUser!.id))) {
        res.status(403).json({code: 'OWNER_ONLY', message: 'Доступ только для владельца портала'});
        return;
      }
      if (!checkPushTestRate(`owner:${req.authUser!.id}`, 10)) {
        res.status(429).json({
          code: 'RATE_LIMITED',
          message: 'Слишком много тестовых отправок. Подождите минуту.',
        });
        return;
      }
      const body = (req.body || {}) as {
        target?: 'me' | 'user' | 'all';
        targetEmail?: string;
        title?: string;
        message?: string;
        url?: string;
      };
      const target = body.target === 'user' || body.target === 'all' ? body.target : 'me';
      const title =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 100)
          : 'Тест Web Push — PlaceFest';
      const message =
        typeof body.message === 'string' && body.message.trim()
          ? body.message.trim().slice(0, 300)
          : 'Тестовое push-уведомление из кабинета владельца портала. Доставка работает!';
      const safeUrl = sanitizePushTargetUrl(body.url);

      let recipientLabel = req.authUser!.email;
      let summary;
      if (target === 'all') {
        recipientLabel = 'ALL_SUBSCRIBERS';
        summary = await sendWebPushToAll({
          title,
          body: message,
          url: safeUrl,
          tag: 'placefest-owner-test-all',
        });
      } else if (target === 'user') {
        const email = (body.targetEmail || '').trim().toLowerCase();
        if (!email || !isValidSimpleEmail(email)) {
          res.status(400).json({code: 'VALIDATION_ERROR', message: 'Укажите корректный email получателя'});
          return;
        }
        const targetUser = await dbGet<{id: number; email: string}>(
          `SELECT id, email FROM users WHERE LOWER(email) = ?`,
          email,
        );
        if (!targetUser) {
          res.status(404).json({code: 'USER_NOT_FOUND', message: 'Пользователь с таким email не найден'});
          return;
        }
        recipientLabel = targetUser.email;
        summary = await sendWebPushToUser(targetUser.id, {
          title,
          body: message,
          url: safeUrl,
          tag: 'placefest-owner-test',
        });
      } else {
        summary = await sendWebPushToUser(req.authUser!.id, {
          title,
          body: message,
          url: safeUrl,
          tag: 'placefest-owner-test-me',
        });
      }

      if (summary.total === 0) {
        res.status(400).json({
          code: 'NO_SUBSCRIPTIONS',
          message:
            target === 'all'
              ? 'Пока нет ни одного устройства, подписанного на push-уведомления'
              : 'У выбранного пользователя пока нет активных push-подписок',
        });
        return;
      }

      await dbRun(
        `INSERT INTO notifications (user_id, recipient_email, type, channel, subject, body, delivery_status, delivery_provider, delivery_error)
         VALUES (?, ?, 'test_push_owner', 'web_push', ?, ?, ?, 'web_push', ?)`,
        req.authUser!.id,
        recipientLabel,
        title,
        `Доставлено: ${summary.sent}/${summary.total} (удалено неактивных: ${summary.removed})`,
        summary.sent > 0 ? 'sent' : 'failed',
        summary.errors.length > 0 ? summary.errors.join('; ').slice(0, 300) : null,
      ).catch(() => {});

      res.json({
        ok: summary.sent > 0,
        target: recipientLabel,
        ...summary,
        webPush: await getWebPushAdminStatus(),
      });
    }),
  );
}


