import crypto from 'node:crypto';
import type {NextFunction, Request, Response} from 'express';
import jwt from 'jsonwebtoken';
import {dbGet} from './db.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const fromEnv = (process.env.JWT_SECRET || '').trim();
  return fromEnv || EPHEMERAL_FALLBACK_SECRET;
}

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  email_verified: number;
  banned: number;
  is_demo: number;
  two_fa_enabled: number;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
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

export function issueToken(user: {id: number; email: string}): string {
  return jwt.sign({sub: user.id, email: user.email, kind: 'session'}, getJwtSecret(), {
    expiresIn: '7d',
  });
}

export function issueTwoFaPendingToken(user: {id: number; email: string}): string {
  return jwt.sign({sub: user.id, email: user.email, kind: '2fa_pending'}, getJwtSecret(), {
    expiresIn: '5m',
  });
}

export function verifyToken(token: string): {sub: number; email: string} | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      email: string;
      kind?: string;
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

async function loadActiveUser(userId: number): Promise<AuthUser | undefined> {
  return dbGet<AuthUser>(
    `SELECT id, email, full_name, email_verified, banned, is_demo, two_fa_enabled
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
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      const payload = verifyToken(token);
      if (payload) {
        const user = await loadActiveUser(payload.sub);
        if (user && !user.banned) {
          req.authUser = user;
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
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Требуется авторизация',
      });
      return;
    }
    const token = header.slice(7).trim();
    const payload = verifyToken(token);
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
    if (user.banned) {
      res.status(403).json({
        code: 'USER_BANNED',
        message: 'Учётная запись заблокирована владельцем портала',
      });
      return;
    }
    req.authUser = user;
    next();
  } catch (err) {
    next(err);
  }
}
