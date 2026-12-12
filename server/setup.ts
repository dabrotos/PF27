import type {Express, Request, Response} from 'express';
import {hashPassword, issueToken, setSessionCookie} from './auth.ts';
import {
  activatePostgresAndWriteEnv,
  assignUserRole,
  dbGet,
  dbRun,
  getDbMode,
  isSetupLocked,
  testPostgresConnection,
} from './db.ts';
import {seedDemoData, seedDictionaries} from './seed.ts';

function formatPgErrorMessage(err: unknown): string {
  const e = err as {code?: string; message?: string};
  const code = e?.code || '';
  const msg = e?.message || 'Ошибка подключения к PostgreSQL';

  if (code === '28P01' || code === '28000') {
    return 'Неверный логин или пароль базы данных PostgreSQL';
  }
  if (code === '3D000') {
    return 'Указанная база данных не найдена на сервере PostgreSQL';
  }
  if (code === 'ECONNREFUSED') {
    return 'Подключение отклонено. Проверьте адрес сервера и порт (обычно 5432)';
  }
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return 'Не удалось определить адрес сервера БД. Проверьте хост';
  }
  if (code === 'ETIMEDOUT') {
    return 'Превышено время ожидания ответа от сервера PostgreSQL';
  }
  if (msg.includes('SSL') || msg.includes('pg_hba.conf')) {
    return `Сервер PostgreSQL отклонил режим шифрования. Попробуйте переключить SSL (${msg})`;
  }
  return msg;
}

export function registerSetupRoutes(app: Express): void {
  const apiPrefix = '/api/v1';

  app.get(`${apiPrefix}/setup/status`, async (_req: Request, res: Response) => {
    const mode = getDbMode();
    let hasOwner = false;
    if (mode !== 'pending') {
      try {
        const owner = await dbGet<{id: number}>(
          `SELECT 1 AS id FROM user_roles WHERE role_code = 'owner' AND scope = 'global' LIMIT 1`,
        );
        hasOwner = Boolean(owner);
      } catch {
        hasOwner = false;
      }
    }

    res.json({
      setupRequired: mode === 'pending',
      driver: mode,
      locked: isSetupLocked(),
      hasOwner,
    });
  });

  app.post(`${apiPrefix}/setup/test-db`, async (req: Request, res: Response) => {
    if (isSetupLocked()) {
      res.status(403).json({
        code: 'SETUP_LOCKED',
        message: 'Портал уже подключён к PostgreSQL. Повторная настройка заблокирована.',
      });
      return;
    }

    const {host, port, database, user, password, ssl} = req.body as {
      host?: string;
      port?: number | string;
      database?: string;
      user?: string;
      password?: string;
      ssl?: boolean;
    };

    const cleanHost = (host || '').trim();
    const cleanDb = (database || '').trim();
    const cleanUser = (user || '').trim();
    const numPort = Number(port || 5432);

    if (!cleanHost || !cleanDb || !cleanUser) {
      res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Укажите адрес сервера, имя базы данных и логин PostgreSQL',
      });
      return;
    }

    if (!Number.isInteger(numPort) || numPort < 1 || numPort > 65535) {
      res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Порт PostgreSQL должен быть числом от 1 до 65535',
      });
      return;
    }

    try {
      const info = await testPostgresConnection({
        host: cleanHost,
        port: numPort,
        database: cleanDb,
        user: cleanUser,
        password: password || '',
        ssl: Boolean(ssl),
      });
      res.json({
        ok: true,
        ...info,
      });
    } catch (err) {
      res.status(400).json({
        code: 'DB_CONNECTION_FAILED',
        message: formatPgErrorMessage(err),
      });
    }
  });

  app.post(`${apiPrefix}/setup/install`, async (req: Request, res: Response) => {
    if (isSetupLocked()) {
      res.status(403).json({
        code: 'SETUP_LOCKED',
        message: 'Портал уже установлен и настроен.',
      });
      return;
    }

    const {
      host,
      port,
      database,
      user,
      password,
      ssl,
      ownerName,
      ownerEmail,
      ownerPassword,
      includeDemo = true,
    } = req.body as {
      host?: string;
      port?: number | string;
      database?: string;
      user?: string;
      password?: string;
      ssl?: boolean;
      ownerName?: string;
      ownerEmail?: string;
      ownerPassword?: string;
      includeDemo?: boolean;
    };

    const cleanHost = (host || '').trim();
    const cleanDb = (database || '').trim();
    const cleanUser = (user || '').trim();
    const numPort = Number(port || 5432);

    if (!cleanHost || !cleanDb || !cleanUser) {
      res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Заполните адрес, имя базы данных и логин PostgreSQL',
      });
      return;
    }
    if (!Number.isInteger(numPort) || numPort < 1 || numPort > 65535) {
      res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Некорректный порт PostgreSQL',
      });
      return;
    }

    const cleanOwnerEmail = (ownerEmail || '').trim().toLowerCase();
    const cleanOwnerName = (ownerName || '').trim() || 'Владелец портала';
    if (!cleanOwnerEmail || !cleanOwnerEmail.includes('@') || !ownerPassword || ownerPassword.length < 6) {
      res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Укажите email и пароль администратора (минимум 6 символов)',
      });
      return;
    }

    try {
      await activatePostgresAndWriteEnv({
        host: cleanHost,
        port: numPort,
        database: cleanDb,
        user: cleanUser,
        password: password || '',
        ssl: Boolean(ssl),
      });

      await seedDictionaries();
      if (includeDemo) {
        await seedDemoData();
      }

      let ownerRow = await dbGet<{id: number; email: string; full_name: string; banned: number}>(
        `SELECT id, email, full_name, banned FROM users WHERE email = ?`,
        cleanOwnerEmail,
      );

      if (!ownerRow) {
        const pwHash = hashPassword(ownerPassword);
        const ins = await dbRun(
          `INSERT INTO users (email, full_name, password_hash, email_verified, pdn_consent, banned, is_demo)
           VALUES (?, ?, ?, 1, 1, 0, 0)`,
          cleanOwnerEmail,
          cleanOwnerName,
          pwHash,
        );
        ownerRow = {
          id: ins.lastInsertRowid,
          email: cleanOwnerEmail,
          full_name: cleanOwnerName,
          banned: 0,
        };
      } else {
        await dbRun(
          `UPDATE users SET full_name = ?, password_hash = ?, email_verified = 1, banned = 0 WHERE id = ?`,
          cleanOwnerName,
          hashPassword(ownerPassword),
          ownerRow.id,
        );
        ownerRow.full_name = cleanOwnerName;
      }

      await assignUserRole(ownerRow.id, 'participant', 'global', null);
      await assignUserRole(ownerRow.id, 'owner', 'global', null);

      const token = issueToken({id: ownerRow.id, email: ownerRow.email, token_version: 0});
      setSessionCookie(req, res, token);

      res.json({
        ok: true,
        driver: 'postgres',
        token,
        user: {
          id: ownerRow.id,
          email: ownerRow.email,
          full_name: ownerRow.full_name,
          email_verified: 1,
          banned: 0,
        },
      });
    } catch (err) {
      res.status(400).json({
        code: 'INSTALL_FAILED',
        message: formatPgErrorMessage(err),
      });
    }
  });
}
