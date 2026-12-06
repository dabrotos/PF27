import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, {type NextFunction, type Request, type Response} from 'express';
import {initDatabase} from './server/db.ts';
import {registerApiRoutes} from './server/routes.ts';
import {seedDictionariesAndDemoData} from './server/seed.ts';

dotenv.config();

async function startServer() {
  const mode = await initDatabase();
  if (mode !== 'pending') {
    await seedDictionariesAndDemoData();
  }

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({limit: '2mb'}));

  registerApiRoutes(app);

  // Explicit JSON 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({code: 'API_NOT_FOUND', message: 'Метод API не найден'});
  });

  // Centralized error handler for async routes
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Внутренняя ошибка сервера';
    if (message === 'SETUP_REQUIRED') {
      res.status(503).json({
        code: 'SETUP_REQUIRED',
        message: 'База данных ещё не настроена. Заполните параметры в мастере установки.',
      });
      return;
    }
    console.error('Server error:', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'Внутренняя ошибка сервера',
    });
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const publicDir = path.resolve(process.cwd(), 'public');
    const srcAssetsDir = path.resolve(process.cwd(), 'src/assets');
    app.use(express.static(distDir));
    if (fs.existsSync(publicDir)) {
      app.use(express.static(publicDir));
    }
    if (fs.existsSync(srcAssetsDir)) {
      app.use('/src/assets', express.static(srcAssetsDir));
    }
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`PlaceFest server running on http://0.0.0.0:${port} (db: ${mode})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PlaceFest server:', err);
  process.exit(1);
});
