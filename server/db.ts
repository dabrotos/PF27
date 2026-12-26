import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const {Pool, Client} = pg;

export type DbMode = 'postgres' | 'sqlite' | 'pending';

export interface PostgresConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl: boolean;
}

export interface RunResult {
  lastInsertRowid: number;
  changes: number;
}

interface SqliteDbLike {
  exec(sql: string): void;
  prepare(sql: string): {
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
    run(...params: unknown[]): {lastInsertRowid: number | bigint; changes: number | bigint};
  };
}

let currentMode: DbMode = 'pending';
let pgPool: pg.Pool | null = null;
let sqliteDb: SqliteDbLike | null = null;

export function getDbMode(): DbMode {
  return currentMode;
}

export function isSetupLocked(): boolean {
  return currentMode === 'postgres' && process.env.SETUP_REQUIRED !== 'true';
}

function sanitizeEnvValue(val: string, fieldName: string): string {
  if (/[\r\n\0]/.test(val)) {
    throw new Error(`Недопустимые управляющие символы в поле «${fieldName}»`);
  }
  return val;
}

function buildPgSslConfig(ssl: boolean): boolean | {rejectUnauthorized: boolean} {
  if (!ssl) return false;
  if (process.env.PGSSL_VERIFY === 'true') {
    return {rejectUnauthorized: true};
  }
  return {rejectUnauthorized: false};
}

function getPgPoolConfigFromEnv(): pg.PoolConfig | null {
  const databaseUrl = (process.env.DATABASE_URL || '').trim();
  const host = (process.env.PGHOST || '').trim();
  const sslEnabled =
    process.env.PGSSL === 'true' ||
    process.env.PGSSL === 'require' ||
    process.env.PGSSLMODE === 'require';

  if (databaseUrl) {
    return {
      connectionString: databaseUrl,
      ssl: buildPgSslConfig(sslEnabled),
      max: 12,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
    };
  }

  if (host) {
    return {
      host,
      port: Number(process.env.PGPORT || 5432),
      database: (process.env.PGDATABASE || 'placefest').trim(),
      user: (process.env.PGUSER || 'postgres').trim(),
      password: process.env.PGPASSWORD ? process.env.PGPASSWORD : undefined,
      ssl: buildPgSslConfig(sslEnabled),
      max: 12,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
    };
  }

  return null;
}

function convertPlaceholders(sql: string): string {
  let index = 0;
  let out = '';
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      out += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        out += sql[i + 1];
        i++;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }
    if (ch === '?' && !inSingleQuote) {
      index++;
      out += `$${index}`;
      continue;
    }
    out += ch;
  }

  return out;
}

function normalizeSqlForPg(sql: string): string {
  let normalized = sql.replace(
    /datetime\('now'\)/gi,
    "TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')",
  );
  normalized = convertPlaceholders(normalized);
  return normalized;
}

const TABLES_WITHOUT_ID = new Set([
  'application_values',
  'portal_config',
  'login_attempts',
  'idempotency_keys',
  'messenger_link_tokens',
]);

function shouldAppendReturningId(sql: string): boolean {
  if (!/^\s*INSERT\b/i.test(sql)) return false;
  if (/\bRETURNING\b/i.test(sql)) return false;
  const match = sql.match(/^\s*INSERT\s+INTO\s+["`]?([a-zA-Z0-9_]+)["`]?/i);
  if (!match) return false;
  return !TABLES_WITHOUT_ID.has(match[1].toLowerCase());
}

function requireActiveDb() {
  if (currentMode === 'pending') {
    throw new Error('SETUP_REQUIRED');
  }
}

export async function dbGet<T = Record<string, unknown>>(
  sql: string,
  ...params: unknown[]
): Promise<T | undefined> {
  requireActiveDb();
  if (currentMode === 'postgres' && pgPool) {
    const pgSql = normalizeSqlForPg(sql);
    const res = await pgPool.query(pgSql, params);
    return (res.rows[0] as T | undefined) ?? undefined;
  }
  if (!sqliteDb) throw new Error('SQLite не инициализирована');
  return sqliteDb.prepare(sql).get(...params) as T | undefined;
}

export async function dbAll<T = Record<string, unknown>>(
  sql: string,
  ...params: unknown[]
): Promise<T[]> {
  requireActiveDb();
  if (currentMode === 'postgres' && pgPool) {
    const pgSql = normalizeSqlForPg(sql);
    const res = await pgPool.query(pgSql, params);
    return res.rows as T[];
  }
  if (!sqliteDb) throw new Error('SQLite не инициализирована');
  return sqliteDb.prepare(sql).all(...params) as T[];
}

export async function dbRun(
  sql: string,
  ...params: unknown[]
): Promise<RunResult> {
  requireActiveDb();
  if (currentMode === 'postgres' && pgPool) {
    let pgSql = normalizeSqlForPg(sql);
    const expectsId = shouldAppendReturningId(pgSql);
    if (expectsId) {
      pgSql = `${pgSql.trim().replace(/;+$/, '')} RETURNING id`;
    }
    const res = await pgPool.query(pgSql, params);
    const insertedId =
      expectsId && res.rows[0] && res.rows[0].id !== undefined
        ? Number(res.rows[0].id)
        : 0;
    return {
      lastInsertRowid: insertedId,
      changes: res.rowCount ?? 0,
    };
  }
  if (!sqliteDb) throw new Error('SQLite не инициализирована');
  const res = sqliteDb.prepare(sql).run(...params);
  return {
    lastInsertRowid: Number(res.lastInsertRowid),
    changes: Number(res.changes),
  };
}

export async function assignUserRole(
  userId: number,
  roleCode: string,
  scope: 'global' | 'event',
  eventId: number | null,
): Promise<void> {
  if (scope === 'global' || eventId === null) {
    const exists = await dbGet<{id: number}>(
      `SELECT id FROM user_roles
       WHERE user_id = ? AND role_code = ? AND scope = 'global'`,
      userId,
      roleCode,
    );
    if (!exists) {
      await dbRun(
        `INSERT INTO user_roles (user_id, role_code, scope, event_id)
         VALUES (?, ?, 'global', NULL)`,
        userId,
        roleCode,
      );
    }
    return;
  }

  const exists = await dbGet<{id: number}>(
    `SELECT id FROM user_roles
     WHERE user_id = ? AND role_code = ? AND scope = 'event' AND event_id = ?`,
    userId,
    roleCode,
    eventId,
  );
  if (!exists) {
    await dbRun(
      `INSERT INTO user_roles (user_id, role_code, scope, event_id)
       VALUES (?, ?, 'event', ?)`,
      userId,
      roleCode,
      eventId,
    );
  }
}

const POSTGRES_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS portal_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    email_verified INTEGER NOT NULL DEFAULT 0,
    verification_token TEXT,
    verification_link_hash TEXT,
    verification_expires_at TEXT,
    verification_attempts INTEGER NOT NULL DEFAULT 0,
    reset_token TEXT,
    reset_expires_at TEXT,
    reset_attempts INTEGER NOT NULL DEFAULT 0,
    pdn_consent INTEGER NOT NULL DEFAULT 1,
    banned INTEGER NOT NULL DEFAULT 0,
    is_demo INTEGER NOT NULL DEFAULT 0,
    two_fa_enabled INTEGER NOT NULL DEFAULT 0,
    two_fa_secret TEXT,
    token_version INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name_ru TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS countries (
    id SERIAL PRIMARY KEY,
    iso TEXT NOT NULL UNIQUE,
    name_ru TEXT NOT NULL,
    name_en TEXT
  );

  CREATE TABLE IF NOT EXISTS cities (
    id SERIAL PRIMARY KEY,
    country_id INTEGER NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
    name_ru TEXT NOT NULL,
    name_en TEXT,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    UNIQUE(country_id, name_ru)
  );

  CREATE TABLE IF NOT EXISTS phone_codes (
    id SERIAL PRIMARY KEY,
    country_id INTEGER NOT NULL UNIQUE REFERENCES countries(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    mask TEXT NOT NULL,
    min_digits INTEGER NOT NULL,
    max_digits INTEGER NOT NULL,
    example TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS license_plate_formats (
    id SERIAL PRIMARY KEY,
    country_id INTEGER NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
    name_ru TEXT NOT NULL,
    regex TEXT NOT NULL,
    mask TEXT NOT NULL,
    example TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    format TEXT NOT NULL CHECK(format IN ('car_audio', 'tuning_expo', 'city_quest', 'quiz', 'sport')),
    country_id INTEGER NOT NULL REFERENCES countries(id),
    city_id INTEGER NOT NULL REFERENCES cities(id),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    registration_start_date TEXT,
    application_deadline TEXT NOT NULL,
    registration_override TEXT CHECK(registration_override IN ('open', 'closed')),
    auto_accept INTEGER NOT NULL DEFAULT 0,
    team_limit INTEGER NOT NULL DEFAULT 4,
    allow_staff_participation INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft', 'published', 'hidden', 'cancelled')),
    invite_only INTEGER NOT NULL DEFAULT 0,
    image_url TEXT,
    image_mobile_url TEXT,
    venue_address TEXT,
    venue_lat DOUBLE PRECISION,
    venue_lng DOUBLE PRECISION,
    cancel_reason TEXT,
    cancelled_at TEXT,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE TABLE IF NOT EXISTS user_roles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_code TEXT NOT NULL,
    scope TEXT NOT NULL CHECK(scope IN ('global', 'event')),
    event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    UNIQUE(user_id, role_code, scope, event_id)
  );

  CREATE UNIQUE INDEX IF NOT EXISTS uq_user_roles_global
    ON user_roles (user_id, role_code) WHERE scope = 'global';

  CREATE TABLE IF NOT EXISTS stages (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    stage_order INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    metric_type TEXT NOT NULL CHECK(metric_type IN ('db', 'points', 'time', 'vote')),
    judges_count INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('pending', 'active', 'published', 'cancelled')),
    start_date TEXT,
    end_date TEXT,
    start_time TEXT,
    end_time TEXT,
    registration_start_date TEXT,
    application_deadline TEXT,
    registration_override TEXT CHECK(registration_override IN ('open', 'closed')),
    venue_address TEXT,
    venue_lat DOUBLE PRECISION,
    venue_lng DOUBLE PRECISION,
    cancel_reason TEXT,
    cancelled_at TEXT,
    published_at TEXT
  );

  CREATE TABLE IF NOT EXISTS form_fields (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    field_key TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('text', 'number', 'select', 'multiselect', 'date', 'phone', 'license_plate', 'checkbox', 'radio')),
    label TEXT NOT NULL,
    required INTEGER NOT NULL DEFAULT 0,
    validation_rule TEXT,
    options_json TEXT,
    field_order INTEGER NOT NULL DEFAULT 1,
    depends_on_key TEXT,
    depends_on_value TEXT
  );

  CREATE TABLE IF NOT EXISTS applications (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    stage_id INTEGER REFERENCES stages(id) ON DELETE SET NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'submitted', 'accepted', 'rejected')),
    team_name TEXT,
    is_captain INTEGER NOT NULL DEFAULT 0,
    rejection_reason TEXT,
    pdn_consent INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    submitted_at TEXT
  );

  CREATE TABLE IF NOT EXISTS application_values (
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    form_field_id INTEGER NOT NULL REFERENCES form_fields(id) ON DELETE CASCADE,
    value TEXT NOT NULL,
    PRIMARY KEY (application_id, form_field_id)
  );

  CREATE TABLE IF NOT EXISTS teams (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    captain_user_id INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    UNIQUE(event_id, name)
  );

  CREATE TABLE IF NOT EXISTS team_members (
    id SERIAL PRIMARY KEY,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    source TEXT NOT NULL DEFAULT 'direct' CHECK(source IN ('direct', 'invite')),
    UNIQUE(team_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS invites (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    captain_user_id INTEGER NOT NULL REFERENCES users(id),
    token TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    usage_limit INTEGER NOT NULL DEFAULT 5,
    used_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE TABLE IF NOT EXISTS results (
    id SERIAL PRIMARY KEY,
    stage_id INTEGER NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    judge_id INTEGER NOT NULL REFERENCES users(id),
    metric_value DOUBLE PRECISION NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    updated_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    UNIQUE(stage_id, application_id, judge_id)
  );

  CREATE TABLE IF NOT EXISTS stage_adjustments (
    id SERIAL PRIMARY KEY,
    stage_id INTEGER NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    adjusted_score DOUBLE PRECISION,
    manual_place INTEGER,
    note TEXT,
    updated_by INTEGER REFERENCES users(id),
    updated_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    UNIQUE(stage_id, application_id)
  );

  CREATE TABLE IF NOT EXISTS season_rules (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    rule_definition TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE TABLE IF NOT EXISTS season_standings (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    score DOUBLE PRECISION NOT NULL,
    place INTEGER NOT NULL,
    tie_note TEXT,
    rule_version INTEGER NOT NULL DEFAULT 1,
    published_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    UNIQUE(event_id, application_id)
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
    entity TEXT NOT NULL,
    entity_id INTEGER NOT NULL,
    user_id INTEGER REFERENCES users(id),
    action TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    recipient_email TEXT NOT NULL,
    type TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'email',
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
    delivery_status TEXT NOT NULL DEFAULT 'queued',
    delivery_provider TEXT,
    delivery_error TEXT,
    imap_saved INTEGER NOT NULL DEFAULT 0,
    sent_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE TABLE IF NOT EXISTS login_attempts (
    email TEXT PRIMARY KEY,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    lockout_level INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT,
    updated_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE TABLE IF NOT EXISTS idempotency_keys (
    idempotency_key TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    actor_key TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    response_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    PRIMARY KEY (idempotency_key, method, path, actor_key)
  );

  CREATE TABLE IF NOT EXISTS user_messenger_links (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK(provider IN ('telegram', 'max', 'vk')),
    external_chat_id TEXT NOT NULL,
    external_username TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    updated_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    UNIQUE(user_id, provider),
    UNIQUE(provider, external_chat_id)
  );

  CREATE TABLE IF NOT EXISTS messenger_link_tokens (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK(provider IN ('telegram', 'max', 'vk')),
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE TABLE IF NOT EXISTS web_push_subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    last_error TEXT,
    created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    updated_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );

  CREATE INDEX IF NOT EXISTS idx_user_roles_lookup ON user_roles(user_id, event_id);
  CREATE INDEX IF NOT EXISTS idx_applications_event_user ON applications(event_id, user_id);
  CREATE INDEX IF NOT EXISTS idx_results_stage_app ON results(stage_id, application_id);
  CREATE INDEX IF NOT EXISTS idx_audit_event ON audit_logs(event_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_events_status_start ON events(status, start_date);
  CREATE INDEX IF NOT EXISTS idx_teams_event ON teams(event_id);
  CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id, user_id);
  CREATE INDEX IF NOT EXISTS idx_notifications_user_sent ON notifications(user_id, sent_at);
  CREATE INDEX IF NOT EXISTS idx_form_fields_event ON form_fields(event_id, field_order);
  CREATE INDEX IF NOT EXISTS idx_stages_event ON stages(event_id, stage_order);
  CREATE INDEX IF NOT EXISTS idx_messenger_links_user ON user_messenger_links(user_id, provider);
  CREATE INDEX IF NOT EXISTS idx_messenger_tokens_user ON messenger_link_tokens(user_id, provider);
  CREATE INDEX IF NOT EXISTS idx_web_push_user ON web_push_subscriptions(user_id, enabled);
`;

const SQLITE_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS portal_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    email_verified INTEGER NOT NULL DEFAULT 0,
    verification_token TEXT,
    verification_link_hash TEXT,
    verification_expires_at TEXT,
    verification_attempts INTEGER NOT NULL DEFAULT 0,
    reset_token TEXT,
    reset_expires_at TEXT,
    reset_attempts INTEGER NOT NULL DEFAULT 0,
    pdn_consent INTEGER NOT NULL DEFAULT 1,
    banned INTEGER NOT NULL DEFAULT 0,
    is_demo INTEGER NOT NULL DEFAULT 0,
    two_fa_enabled INTEGER NOT NULL DEFAULT 0,
    two_fa_secret TEXT,
    token_version INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name_ru TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS countries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    iso TEXT NOT NULL UNIQUE,
    name_ru TEXT NOT NULL,
    name_en TEXT
  );

  CREATE TABLE IF NOT EXISTS cities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    country_id INTEGER NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
    name_ru TEXT NOT NULL,
    name_en TEXT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    UNIQUE(country_id, name_ru)
  );

  CREATE TABLE IF NOT EXISTS phone_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    country_id INTEGER NOT NULL UNIQUE REFERENCES countries(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    mask TEXT NOT NULL,
    min_digits INTEGER NOT NULL,
    max_digits INTEGER NOT NULL,
    example TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS license_plate_formats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    country_id INTEGER NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
    name_ru TEXT NOT NULL,
    regex TEXT NOT NULL,
    mask TEXT NOT NULL,
    example TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    format TEXT NOT NULL CHECK(format IN ('car_audio', 'tuning_expo', 'city_quest', 'quiz', 'sport')),
    country_id INTEGER NOT NULL REFERENCES countries(id),
    city_id INTEGER NOT NULL REFERENCES cities(id),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    registration_start_date TEXT,
    application_deadline TEXT NOT NULL,
    registration_override TEXT CHECK(registration_override IN ('open', 'closed')),
    auto_accept INTEGER NOT NULL DEFAULT 0,
    team_limit INTEGER NOT NULL DEFAULT 4,
    allow_staff_participation INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft', 'published', 'hidden', 'cancelled')),
    invite_only INTEGER NOT NULL DEFAULT 0,
    image_url TEXT,
    image_mobile_url TEXT,
    venue_address TEXT,
    venue_lat REAL,
    venue_lng REAL,
    cancel_reason TEXT,
    cancelled_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS user_roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_code TEXT NOT NULL,
    scope TEXT NOT NULL CHECK(scope IN ('global', 'event')),
    event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, role_code, scope, event_id)
  );

  CREATE TABLE IF NOT EXISTS stages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    stage_order INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    metric_type TEXT NOT NULL CHECK(metric_type IN ('db', 'points', 'time', 'vote')),
    judges_count INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('pending', 'active', 'published', 'cancelled')),
    start_date TEXT,
    end_date TEXT,
    start_time TEXT,
    end_time TEXT,
    registration_start_date TEXT,
    application_deadline TEXT,
    registration_override TEXT CHECK(registration_override IN ('open', 'closed')),
    venue_address TEXT,
    venue_lat REAL,
    venue_lng REAL,
    cancel_reason TEXT,
    cancelled_at TEXT,
    published_at TEXT
  );

  CREATE TABLE IF NOT EXISTS form_fields (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    field_key TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('text', 'number', 'select', 'multiselect', 'date', 'phone', 'license_plate', 'checkbox', 'radio')),
    label TEXT NOT NULL,
    required INTEGER NOT NULL DEFAULT 0,
    validation_rule TEXT,
    options_json TEXT,
    field_order INTEGER NOT NULL DEFAULT 1,
    depends_on_key TEXT,
    depends_on_value TEXT
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    stage_id INTEGER REFERENCES stages(id) ON DELETE SET NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'submitted', 'accepted', 'rejected')),
    team_name TEXT,
    is_captain INTEGER NOT NULL DEFAULT 0,
    rejection_reason TEXT,
    pdn_consent INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    submitted_at TEXT
  );

  CREATE TABLE IF NOT EXISTS application_values (
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    form_field_id INTEGER NOT NULL REFERENCES form_fields(id) ON DELETE CASCADE,
    value TEXT NOT NULL,
    PRIMARY KEY (application_id, form_field_id)
  );

  CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    captain_user_id INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(event_id, name)
  );

  CREATE TABLE IF NOT EXISTS team_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TEXT NOT NULL DEFAULT (datetime('now')),
    source TEXT NOT NULL DEFAULT 'direct' CHECK(source IN ('direct', 'invite')),
    UNIQUE(team_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS invites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    captain_user_id INTEGER NOT NULL REFERENCES users(id),
    token TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    usage_limit INTEGER NOT NULL DEFAULT 5,
    used_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stage_id INTEGER NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    judge_id INTEGER NOT NULL REFERENCES users(id),
    metric_value REAL NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(stage_id, application_id, judge_id)
  );

  CREATE TABLE IF NOT EXISTS stage_adjustments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stage_id INTEGER NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    adjusted_score REAL,
    manual_place INTEGER,
    note TEXT,
    updated_by INTEGER REFERENCES users(id),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(stage_id, application_id)
  );

  CREATE TABLE IF NOT EXISTS season_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    rule_definition TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS season_standings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    score REAL NOT NULL,
    place INTEGER NOT NULL,
    tie_note TEXT,
    rule_version INTEGER NOT NULL DEFAULT 1,
    published_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(event_id, application_id)
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
    entity TEXT NOT NULL,
    entity_id INTEGER NOT NULL,
    user_id INTEGER REFERENCES users(id),
    action TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    recipient_email TEXT NOT NULL,
    type TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'email',
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
    delivery_status TEXT NOT NULL DEFAULT 'queued',
    delivery_provider TEXT,
    delivery_error TEXT,
    imap_saved INTEGER NOT NULL DEFAULT 0,
    sent_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS login_attempts (
    email TEXT PRIMARY KEY,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    lockout_level INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS idempotency_keys (
    idempotency_key TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    actor_key TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    response_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (idempotency_key, method, path, actor_key)
  );

  CREATE TABLE IF NOT EXISTS user_messenger_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK(provider IN ('telegram', 'max', 'vk')),
    external_chat_id TEXT NOT NULL,
    external_username TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, provider),
    UNIQUE(provider, external_chat_id)
  );

  CREATE TABLE IF NOT EXISTS messenger_link_tokens (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK(provider IN ('telegram', 'max', 'vk')),
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS web_push_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    last_error TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_user_roles_lookup ON user_roles(user_id, event_id);
  CREATE INDEX IF NOT EXISTS idx_applications_event_user ON applications(event_id, user_id);
  CREATE INDEX IF NOT EXISTS idx_results_stage_app ON results(stage_id, application_id);
  CREATE INDEX IF NOT EXISTS idx_audit_event ON audit_logs(event_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_events_status_start ON events(status, start_date);
  CREATE INDEX IF NOT EXISTS idx_teams_event ON teams(event_id);
  CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id, user_id);
  CREATE INDEX IF NOT EXISTS idx_notifications_user_sent ON notifications(user_id, sent_at);
  CREATE INDEX IF NOT EXISTS idx_form_fields_event ON form_fields(event_id, field_order);
  CREATE INDEX IF NOT EXISTS idx_stages_event ON stages(event_id, stage_order);
  CREATE INDEX IF NOT EXISTS idx_messenger_links_user ON user_messenger_links(user_id, provider);
  CREATE INDEX IF NOT EXISTS idx_messenger_tokens_user ON messenger_link_tokens(user_id, provider);
  CREATE INDEX IF NOT EXISTS idx_web_push_user ON web_push_subscriptions(user_id, enabled);
`;

export async function initSchema(): Promise<void> {
  if (currentMode === 'postgres' && pgPool) {
    await pgPool.query(POSTGRES_SCHEMA_SQL);
    await pgPool.query(`
      ALTER TABLE countries ADD COLUMN IF NOT EXISTS name_en TEXT;
      ALTER TABLE cities ADD COLUMN IF NOT EXISTS name_en TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS two_fa_enabled INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS two_fa_secret TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_attempts INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_link_hash TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_expires_at TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_attempts INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS delivery_status TEXT NOT NULL DEFAULT 'queued';
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS delivery_provider TEXT;
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS delivery_error TEXT;
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS imap_saved INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS image_mobile_url TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS venue_address TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS venue_lat DOUBLE PRECISION;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS venue_lng DOUBLE PRECISION;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS cancelled_at TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_start_date TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_override TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS start_date TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS end_date TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS start_time TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS end_time TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS registration_start_date TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS application_deadline TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS registration_override TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS venue_address TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS venue_lat DOUBLE PRECISION;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS venue_lng DOUBLE PRECISION;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS cancelled_at TEXT;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS stage_id INTEGER REFERENCES stages(id) ON DELETE SET NULL;
      ALTER TABLE events DROP CONSTRAINT IF EXISTS events_status_check;
      ALTER TABLE events ADD CONSTRAINT events_status_check CHECK(status IN ('draft', 'published', 'hidden', 'cancelled'));
      ALTER TABLE stages DROP CONSTRAINT IF EXISTS stages_status_check;
      ALTER TABLE stages ADD CONSTRAINT stages_status_check CHECK(status IN ('pending', 'active', 'published', 'cancelled'));
    `);
    return;
  }
  if (currentMode === 'sqlite' && sqliteDb) {
    sqliteDb.exec(SQLITE_SCHEMA_SQL);
    for (const table of ['countries', 'cities']) {
      const cols = sqliteDb.prepare(`PRAGMA table_info(${table})`).all() as Array<{name: string}>;
      if (!cols.some((c) => c.name === 'name_en')) {
        sqliteDb.exec(`ALTER TABLE ${table} ADD COLUMN name_en TEXT;`);
      }
    }
    const userCols = sqliteDb.prepare(`PRAGMA table_info(users)`).all() as Array<{name: string}>;
    if (!userCols.some((c) => c.name === 'two_fa_enabled')) {
      sqliteDb.exec(`ALTER TABLE users ADD COLUMN two_fa_enabled INTEGER NOT NULL DEFAULT 0;`);
    }
    if (!userCols.some((c) => c.name === 'two_fa_secret')) {
      sqliteDb.exec(`ALTER TABLE users ADD COLUMN two_fa_secret TEXT;`);
    }
    if (!userCols.some((c) => c.name === 'reset_attempts')) {
      sqliteDb.exec(`ALTER TABLE users ADD COLUMN reset_attempts INTEGER NOT NULL DEFAULT 0;`);
    }
    if (!userCols.some((c) => c.name === 'token_version')) {
      sqliteDb.exec(`ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;`);
    }
    if (!userCols.some((c) => c.name === 'verification_link_hash')) {
      sqliteDb.exec(`ALTER TABLE users ADD COLUMN verification_link_hash TEXT;`);
    }
    if (!userCols.some((c) => c.name === 'verification_expires_at')) {
      sqliteDb.exec(`ALTER TABLE users ADD COLUMN verification_expires_at TEXT;`);
    }
    if (!userCols.some((c) => c.name === 'verification_attempts')) {
      sqliteDb.exec(`ALTER TABLE users ADD COLUMN verification_attempts INTEGER NOT NULL DEFAULT 0;`);
    }
    const notifCols = sqliteDb.prepare(`PRAGMA table_info(notifications)`).all() as Array<{name: string}>;
    if (!notifCols.some((c) => c.name === 'delivery_status')) {
      sqliteDb.exec(`ALTER TABLE notifications ADD COLUMN delivery_status TEXT NOT NULL DEFAULT 'queued';`);
    }
    if (!notifCols.some((c) => c.name === 'delivery_provider')) {
      sqliteDb.exec(`ALTER TABLE notifications ADD COLUMN delivery_provider TEXT;`);
    }
    if (!notifCols.some((c) => c.name === 'delivery_error')) {
      sqliteDb.exec(`ALTER TABLE notifications ADD COLUMN delivery_error TEXT;`);
    }
    if (!notifCols.some((c) => c.name === 'imap_saved')) {
      sqliteDb.exec(`ALTER TABLE notifications ADD COLUMN imap_saved INTEGER NOT NULL DEFAULT 0;`);
    }
    const eventCols = sqliteDb.prepare(`PRAGMA table_info(events)`).all() as Array<{name: string}>;
    if (!eventCols.some((c) => c.name === 'image_mobile_url')) {
      sqliteDb.exec(`ALTER TABLE events ADD COLUMN image_mobile_url TEXT;`);
    }
    if (!eventCols.some((c) => c.name === 'venue_address')) {
      sqliteDb.exec(`ALTER TABLE events ADD COLUMN venue_address TEXT;`);
    }
    if (!eventCols.some((c) => c.name === 'venue_lat')) {
      sqliteDb.exec(`ALTER TABLE events ADD COLUMN venue_lat REAL;`);
    }
    if (!eventCols.some((c) => c.name === 'venue_lng')) {
      sqliteDb.exec(`ALTER TABLE events ADD COLUMN venue_lng REAL;`);
    }
    if (!eventCols.some((c) => c.name === 'cancel_reason')) {
      sqliteDb.exec(`ALTER TABLE events ADD COLUMN cancel_reason TEXT;`);
    }
    if (!eventCols.some((c) => c.name === 'cancelled_at')) {
      sqliteDb.exec(`ALTER TABLE events ADD COLUMN cancelled_at TEXT;`);
    }
    if (!eventCols.some((c) => c.name === 'registration_start_date')) {
      sqliteDb.exec(`ALTER TABLE events ADD COLUMN registration_start_date TEXT;`);
    }
    if (!eventCols.some((c) => c.name === 'registration_override')) {
      sqliteDb.exec(`ALTER TABLE events ADD COLUMN registration_override TEXT;`);
    }
    const eventsSqlRow = sqliteDb
      .prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'events'`)
      .all() as Array<{sql?: string}>;
    const eventsSql = eventsSqlRow[0]?.sql || '';
    if (eventsSql && !eventsSql.includes("'cancelled'")) {
      sqliteDb.exec(`
        PRAGMA foreign_keys = OFF;
        BEGIN;
        CREATE TABLE events_migrated (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          owner_id INTEGER NOT NULL REFERENCES users(id),
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          format TEXT NOT NULL CHECK(format IN ('car_audio', 'tuning_expo', 'city_quest', 'quiz', 'sport')),
          country_id INTEGER NOT NULL REFERENCES countries(id),
          city_id INTEGER NOT NULL REFERENCES cities(id),
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          registration_start_date TEXT,
          application_deadline TEXT NOT NULL,
          registration_override TEXT CHECK(registration_override IN ('open', 'closed')),
          auto_accept INTEGER NOT NULL DEFAULT 0,
          team_limit INTEGER NOT NULL DEFAULT 4,
          allow_staff_participation INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft', 'published', 'hidden', 'cancelled')),
          invite_only INTEGER NOT NULL DEFAULT 0,
          image_url TEXT,
          image_mobile_url TEXT,
          venue_address TEXT,
          venue_lat REAL,
          venue_lng REAL,
          cancel_reason TEXT,
          cancelled_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT INTO events_migrated (
          id, owner_id, title, description, format, country_id, city_id,
          start_date, end_date, registration_start_date, application_deadline, registration_override,
          auto_accept, team_limit, allow_staff_participation, status, invite_only, image_url, image_mobile_url,
          venue_address, venue_lat, venue_lng, cancel_reason, cancelled_at, created_at
        )
        SELECT
          id, owner_id, title, description, format, country_id, city_id,
          start_date, end_date, registration_start_date, application_deadline, registration_override,
          auto_accept, team_limit, allow_staff_participation, status, invite_only, image_url, image_mobile_url,
          venue_address, venue_lat, venue_lng, cancel_reason, cancelled_at, created_at
        FROM events;
        DROP TABLE events;
        ALTER TABLE events_migrated RENAME TO events;
        CREATE INDEX IF NOT EXISTS idx_events_status_start ON events(status, start_date);
        COMMIT;
        PRAGMA foreign_keys = ON;
      `);
    }

    const stageCols = sqliteDb.prepare(`PRAGMA table_info(stages)`).all() as Array<{name: string}>;
    for (const [colName, colType] of [
      ['description', 'TEXT'],
      ['start_date', 'TEXT'],
      ['end_date', 'TEXT'],
      ['start_time', 'TEXT'],
      ['end_time', 'TEXT'],
      ['registration_start_date', 'TEXT'],
      ['application_deadline', 'TEXT'],
      ['registration_override', 'TEXT'],
      ['venue_address', 'TEXT'],
      ['venue_lat', 'REAL'],
      ['venue_lng', 'REAL'],
      ['cancel_reason', 'TEXT'],
      ['cancelled_at', 'TEXT'],
    ] as const) {
      if (!stageCols.some((c) => c.name === colName)) {
        sqliteDb.exec(`ALTER TABLE stages ADD COLUMN ${colName} ${colType};`);
      }
    }
    const stagesSqlRow = sqliteDb
      .prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'stages'`)
      .all() as Array<{sql?: string}>;
    const stagesSql = stagesSqlRow[0]?.sql || '';
    if (stagesSql && !stagesSql.includes("'cancelled'")) {
      sqliteDb.exec(`
        PRAGMA foreign_keys = OFF;
        BEGIN;
        CREATE TABLE stages_migrated (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
          stage_order INTEGER NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          metric_type TEXT NOT NULL CHECK(metric_type IN ('db', 'points', 'time', 'vote')),
          judges_count INTEGER NOT NULL DEFAULT 1,
          status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('pending', 'active', 'published', 'cancelled')),
          start_date TEXT,
          end_date TEXT,
          start_time TEXT,
          end_time TEXT,
          registration_start_date TEXT,
          application_deadline TEXT,
          registration_override TEXT CHECK(registration_override IN ('open', 'closed')),
          venue_address TEXT,
          venue_lat REAL,
          venue_lng REAL,
          cancel_reason TEXT,
          cancelled_at TEXT,
          published_at TEXT
        );
        INSERT INTO stages_migrated (
          id, event_id, stage_order, title, description, metric_type, judges_count, status,
          start_date, end_date, start_time, end_time, registration_start_date, application_deadline, registration_override,
          venue_address, venue_lat, venue_lng, cancel_reason, cancelled_at, published_at
        )
        SELECT
          id, event_id, stage_order, title, description, metric_type, judges_count, status,
          start_date, end_date, start_time, end_time, registration_start_date, application_deadline, registration_override,
          venue_address, venue_lat, venue_lng, cancel_reason, cancelled_at, published_at
        FROM stages;
        DROP TABLE stages;
        ALTER TABLE stages_migrated RENAME TO stages;
        CREATE INDEX IF NOT EXISTS idx_stages_event ON stages(event_id, stage_order);
        COMMIT;
        PRAGMA foreign_keys = ON;
      `);
    }

    const appCols = sqliteDb.prepare(`PRAGMA table_info(applications)`).all() as Array<{name: string}>;
    if (!appCols.some((c) => c.name === 'stage_id')) {
      sqliteDb.exec(`ALTER TABLE applications ADD COLUMN stage_id INTEGER REFERENCES stages(id) ON DELETE SET NULL;`);
    }
  }
}

export async function initDatabase(): Promise<DbMode> {
  const setupRequired = process.env.SETUP_REQUIRED === 'true';
  const pgConfig = getPgPoolConfigFromEnv();

  if (pgConfig && !setupRequired) {
    pgPool = new Pool(pgConfig);
    await pgPool.query('SELECT 1');
    currentMode = 'postgres';
    await initSchema();
    return currentMode;
  }

  if (setupRequired) {
    currentMode = 'pending';
    return currentMode;
  }

  // Fallback for local preview / standalone run without PostgreSQL configured
  const dataDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, {recursive: true});
  }
  const dbPath = path.join(dataDir, 'portal.db');
  const {DatabaseSync} = await import('node:sqlite');
  const instance = new DatabaseSync(dbPath) as unknown as SqliteDbLike;
  instance.exec('PRAGMA journal_mode = WAL;');
  instance.exec('PRAGMA foreign_keys = ON;');
  sqliteDb = instance;
  currentMode = 'sqlite';
  await initSchema();
  return currentMode;
}

export async function testPostgresConnection(cfg: PostgresConfig): Promise<{
  version: string;
  databaseName: string;
  hasExistingTables: boolean;
}> {
  const client = new Client({
    host: sanitizeEnvValue(cfg.host.trim(), 'host'),
    port: cfg.port,
    database: sanitizeEnvValue(cfg.database.trim(), 'database'),
    user: sanitizeEnvValue(cfg.user.trim(), 'user'),
    password: cfg.password ? sanitizeEnvValue(cfg.password, 'password') : undefined,
    ssl: buildPgSslConfig(cfg.ssl),
    connectionTimeoutMillis: 6_000,
  });

  await client.connect();
  try {
    const verRes = await client.query<{version: string; database_name: string}>(
      'SELECT version() AS version, current_database() AS database_name',
    );
    const tblRes = await client.query<{cnt: number}>(
      `SELECT COUNT(*)::int AS cnt
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = 'events'`,
    );
    return {
      version: verRes.rows[0]?.version || 'PostgreSQL',
      databaseName: verRes.rows[0]?.database_name || cfg.database,
      hasExistingTables: (tblRes.rows[0]?.cnt ?? 0) > 0,
    };
  } finally {
    await client.end().catch(() => undefined);
  }
}

function formatEnvLine(key: string, val: string): string {
  const escaped = val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `${key}="${escaped}"`;
}

export async function activatePostgresAndWriteEnv(
  cfg: PostgresConfig,
): Promise<void> {
  const host = sanitizeEnvValue(cfg.host.trim(), 'Адрес сервера');
  const database = sanitizeEnvValue(cfg.database.trim(), 'База данных');
  const user = sanitizeEnvValue(cfg.user.trim(), 'Логин БД');
  const password = sanitizeEnvValue(cfg.password, 'Пароль БД');
  const port = Math.max(1, Math.min(65535, Math.floor(Number(cfg.port) || 5432)));

  const nextPool = new Pool({
    host,
    port,
    database,
    user,
    password: password || undefined,
    ssl: buildPgSslConfig(cfg.ssl),
    max: 12,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
  });

  try {
    await nextPool.query('SELECT 1');
    await nextPool.query(POSTGRES_SCHEMA_SQL);
    await nextPool.query(`
      ALTER TABLE countries ADD COLUMN IF NOT EXISTS name_en TEXT;
      ALTER TABLE cities ADD COLUMN IF NOT EXISTS name_en TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS image_mobile_url TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS venue_address TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS venue_lat DOUBLE PRECISION;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS venue_lng DOUBLE PRECISION;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS cancelled_at TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_start_date TEXT;
      ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_override TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS start_date TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS end_date TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS start_time TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS end_time TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS registration_start_date TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS application_deadline TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS registration_override TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS venue_address TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS venue_lat DOUBLE PRECISION;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS venue_lng DOUBLE PRECISION;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
      ALTER TABLE stages ADD COLUMN IF NOT EXISTS cancelled_at TEXT;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS stage_id INTEGER REFERENCES stages(id) ON DELETE SET NULL;
      ALTER TABLE events DROP CONSTRAINT IF EXISTS events_status_check;
      ALTER TABLE events ADD CONSTRAINT events_status_check CHECK(status IN ('draft', 'published', 'hidden', 'cancelled'));
      ALTER TABLE stages DROP CONSTRAINT IF EXISTS stages_status_check;
      ALTER TABLE stages ADD CONSTRAINT stages_status_check CHECK(status IN ('pending', 'active', 'published', 'cancelled'));
    `);
  } catch (err) {
    await nextPool.end().catch(() => undefined);
    throw err;
  }

  const prevPool = pgPool;
  pgPool = nextPool;
  currentMode = 'postgres';
  if (prevPool) {
    await prevPool.end().catch(() => undefined);
  }

  const jwtSecret =
    (process.env.JWT_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

  process.env.PGHOST = host;
  process.env.PGPORT = String(port);
  process.env.PGDATABASE = database;
  process.env.PGUSER = user;
  process.env.PGPASSWORD = password;
  process.env.PGSSL = cfg.ssl ? 'true' : 'false';
  process.env.JWT_SECRET = jwtSecret;
  process.env.SETUP_REQUIRED = 'false';

  const envPath = path.resolve(process.cwd(), '.env');
  const preservedLines: string[] = [];
  const managedKeys = new Set([
    'PGHOST',
    'PGPORT',
    'PGDATABASE',
    'PGUSER',
    'PGPASSWORD',
    'PGSSL',
    'JWT_SECRET',
    'SETUP_REQUIRED',
  ]);

  if (fs.existsSync(envPath)) {
    const existing = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of existing) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      if (!managedKeys.has(k)) {
        preservedLines.push(line);
      }
    }
  }

  const nextEnvContent = [
    '# PlaceFest runtime configuration (generated by Setup Wizard)',
    ...preservedLines,
    formatEnvLine('SETUP_REQUIRED', 'false'),
    formatEnvLine('PGHOST', host),
    formatEnvLine('PGPORT', String(port)),
    formatEnvLine('PGDATABASE', database),
    formatEnvLine('PGUSER', user),
    formatEnvLine('PGPASSWORD', password),
    formatEnvLine('PGSSL', cfg.ssl ? 'true' : 'false'),
    formatEnvLine('JWT_SECRET', jwtSecret),
    '',
  ].join('\n');

  fs.writeFileSync(envPath, nextEnvContent, {encoding: 'utf8', mode: 0o600});
}

export function updateEnvVariables(
  updates: Record<string, string | null | undefined>,
): void {
  const sanitizedUpdates = new Map<string, string | null>();
  for (const [rawKey, rawVal] of Object.entries(updates)) {
    const key = rawKey.trim();
    if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(key)) {
      throw new Error(`Недопустимое имя переменной окружения: ${rawKey}`);
    }
    if (rawVal === undefined) continue;
    if (rawVal === null || rawVal === '') {
      sanitizedUpdates.set(key, null);
    } else {
      sanitizedUpdates.set(key, sanitizeEnvValue(rawVal, key));
    }
  }

  for (const [key, val] of sanitizedUpdates.entries()) {
    if (val === null) {
      delete process.env[key];
    } else {
      process.env[key] = val;
    }
  }

  const envPath = path.resolve(process.cwd(), '.env');
  const existingLines = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
    : [];

  const nextLines: string[] = [];
  const writtenKeys = new Set<string>();

  for (const line of existingLines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      nextLines.push(line);
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      nextLines.push(line);
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    if (!sanitizedUpdates.has(key)) {
      nextLines.push(line);
      continue;
    }
    const nextVal = sanitizedUpdates.get(key);
    writtenKeys.add(key);
    if (nextVal !== null && nextVal !== undefined) {
      nextLines.push(formatEnvLine(key, nextVal));
    }
  }

  for (const [key, val] of sanitizedUpdates.entries()) {
    if (!writtenKeys.has(key) && val !== null) {
      nextLines.push(formatEnvLine(key, val));
    }
  }

  const finalText =
    nextLines.filter((l, idx, arr) => !(idx === arr.length - 1 && l === '')).join('\n') + '\n';
  fs.writeFileSync(envPath, finalText, {encoding: 'utf8', mode: 0o600});
}
