import crypto from 'node:crypto';
import type {NextFunction, Request, Response} from 'express';
import jwt from 'jsonwebtoken';
import {dbGet} from './db.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const fromEnv = (process.env.JWT_SECRET || '').trim();
  return fromEnv || EPHEMERAL_FALLBACK_SECRET;
}

export const SESSION_COOKIE_NAME = 'pf_session';

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  email_verified: number;
  banned: number;
  is_demo: number;
  two_fa_enabled: number;
}

interface AuthUserRow extends AuthUser {
  token_version: number;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
      authSource?: 'bearer' | 'cookie';
    }
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function issueToken(user: {id: number; email: string; token_version?: number}): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      kind: 'session',
      tv: Number(user.token_version ?? 0),
    },
    getJwtSecret(),
    {expiresIn: '7d'},
  );
}

export function issueTwoFaPendingToken(user: {id: number; email: string}): string {
  return jwt.sign({sub: user.id, email: user.email, kind: '2fa_pending'}, getJwtSecret(), {
    expiresIn: '5m',
  });
}

export function verifyToken(token: string): {sub: number; email: string; tv?: number} | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      email: string;
      kind?: string;
      tv?: number;
    };
    if (!decoded || typeof decoded.sub !== 'number') return null;
    if (decoded.kind && decoded.kind !== 'session') return null;
    return decoded;
  } catch {
    return null;
  }
}

export function verifyTwoFaPendingToken(token: string): {sub: number; email: string} | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      email: string;
      kind?: string;
    };
    if (!decoded || typeof decoded.sub !== 'number' || decoded.kind !== '2fa_pending') {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function issuePasswordResetProofToken(user: {
  id: number;
  email: string;
  token_version?: number;
}): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      kind: 'password_reset_verified',
      tv: Number(user.token_version ?? 0),
    },
    getJwtSecret(),
    {expiresIn: '10m'},
  );
}

export function verifyPasswordResetProofToken(
  token: string,
): {sub: number; email: string; tv?: number} | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      email: string;
      kind?: string;
      tv?: number;
    };
    if (
      !decoded ||
      typeof decoded.sub !== 'number' ||
      typeof decoded.email !== 'string' ||
      decoded.kind !== 'password_reset_verified'
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function isHttpsReq(req: Request): boolean {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return proto === 'https';
}

function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const rawVal = part.slice(eq + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

export function extractSessionToken(
  req: Request,
): {token: string; source: 'bearer' | 'cookie'} | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const bearer = header.slice(7).trim();
    if (bearer) return {token: bearer, source: 'bearer'};
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return {token: cookieToken, source: 'cookie'};
  }
  return null;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=604800',
  ];
  if (isHttpsReq(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttpsReq(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function verifyCookieCsrf(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const xrw = req.headers['x-requested-with'];
  if (typeof xrw === 'string' && xrw.toLowerCase() === 'xmlhttprequest') {
    return true;
  }
  const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const origin = req.headers.origin;
  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost === expectedHost) return true;
    } catch {
      return false;
    }
  }
  return false;
}

async function loadActiveUser(userId: number): Promise<AuthUserRow | undefined> {
  return dbGet<AuthUserRow>(
    `SELECT id, email, full_name, email_verified, banned, is_demo, two_fa_enabled,
            COALESCE(token_version, 0) AS token_version
     FROM users WHERE id = ?`,
    userId,
  );
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const extracted = extractSessionToken(req);
    if (extracted) {
      const payload = verifyToken(extracted.token);
      if (payload) {
        const user = await loadActiveUser(payload.sub);
        const tokenVersionMatches =
          payload.tv === undefined || Number(payload.tv) === Number(user?.token_version ?? 0);
        if (user && !user.banned && tokenVersionMatches) {
          const {token_version: _tv, ...safeUser} = user;
          req.authUser = safeUser;
          req.authSource = extracted.source;
        }
      }
    }
    next();
  } catch {
    next();
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const extracted = extractSessionToken(req);
    if (!extracted) {
      res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Требуется авторизация',
      });
      return;
    }
    if (extracted.source === 'cookie' && !verifyCookieCsrf(req)) {
      res.status(403).json({
        code: 'CSRF_CHECK_FAILED',
        message: 'Запрос отклонён проверкой безопасности источника',
      });
      return;
    }
    const payload = verifyToken(extracted.token);
    if (!payload) {
      res.status(401).json({
        code: 'INVALID_TOKEN',
        message: 'Сессия истекла или недействительна',
      });
      return;
    }
    const user = await loadActiveUser(payload.sub);
    if (!user) {
      res.status(401).json({
        code: 'USER_NOT_FOUND',
        message: 'Пользователь не найден',
      });
      return;
    }
    if (payload.tv !== undefined && Number(payload.tv) !== Number(user.token_version ?? 0)) {
      res.status(401).json({
        code: 'TOKEN_REVOKED',
        message: 'Сессия завершена после смены пароля. Войдите заново.',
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
    const {token_version: _tv, ...safeUser} = user;
    req.authUser = safeUser;
    req.authSource = extracted.source;
    next();
  } catch (err) {
    next(err);
  }
}
