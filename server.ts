import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import dotenv from 'dotenv';
import express, {type NextFunction, type Request, type Response} from 'express';
import {initDatabase} from './server/db.ts';
import {registerApiRoutes} from './server/routes.ts';
import {seedDictionariesAndDemoData} from './server/seed.ts';

dotenv.config();

const COMPRESSIBLE_CONTENT_TYPE_RE =
  /^(text\/|application\/(?:json|javascript|ecmascript|xml)|image\/svg\+xml)/i;

function shouldSkipGzip(res: Response): boolean {
  return res.headersSent || Boolean(res.getHeader('Content-Encoding'));
}

function sendGzipBuffer(res: Response, buf: Buffer, contentType: string | null, origSend: Response['send']) {
  if (buf.length < 1024 || shouldSkipGzip(res)) {
    return origSend(buf);
  }
  const compressed = zlib.gzipSync(buf, {level: 6});
  res.setHeader('Content-Encoding', 'gzip');
  res.setHeader('Vary', 'Accept-Encoding');
  if (contentType) {
    res.setHeader('Content-Type', contentType);
  }
  res.setHeader('Content-Length', String(compressed.length));
  return origSend(compressed);
}

function gzipMiddleware(req: Request, res: Response, next: NextFunction): void {
  const accept = String(req.headers['accept-encoding'] || '');
  if (!/\bgzip\b/i.test(accept)) {
    next();
    return;
  }

  const origJson = res.json.bind(res);
  const origSend = res.send.bind(res);

  res.json = ((body: unknown) => {
    const jsonStr = JSON.stringify(body);
    const buf = Buffer.from(jsonStr, 'utf8');
    if (buf.length < 1024 || shouldSkipGzip(res)) {
      return origJson(body);
    }
    return sendGzipBuffer(res, buf, 'application/json; charset=utf-8', origSend);
  }) as Response['json'];

  res.send = ((body?: unknown) => {
    if (shouldSkipGzip(res)) {
      return origSend(body);
    }
    const ct = String(res.getHeader('Content-Type') || '');
    if (typeof body === 'string') {
      const inferred = ct || (/^\s*</.test(body) ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8');
      if (COMPRESSIBLE_CONTENT_TYPE_RE.test(inferred)) {
        return sendGzipBuffer(res, Buffer.from(body, 'utf8'), inferred, origSend);
      }
    } else if (Buffer.isBuffer(body) && COMPRESSIBLE_CONTENT_TYPE_RE.test(ct)) {
      return sendGzipBuffer(res, body, ct, origSend);
    }
    return origSend(body);
  }) as Response['send'];

  next();
}

async function startServer() {
  const mode = await initDatabase();
  if (mode !== 'pending') {
    await seedDictionariesAndDemoData();
  }

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(gzipMiddleware);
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
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : {server: httpServer},
        ...(hmrDisabled ? {ws: false} : {}),
      },
      appType: 'spa',
    });
    if (hmrDisabled) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result?.code) {
            next();
            return;
          }
          const patched = result.code.replace(
            /transport\.connect\(createHMRHandler\(handleMessage\)\);?/g,
            '/* HMR disabled via DISABLE_HMR=true */',
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.send(patched);
        } catch (err) {
          next(err);
        }
      });
    }
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const publicDir = path.resolve(process.cwd(), 'public');
    const srcAssetsDir = path.resolve(process.cwd(), 'src/assets');
    const mimeByExt: Record<string, string> = {
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.json': 'application/json; charset=utf-8',
      '.webmanifest': 'application/manifest+json; charset=utf-8',
    };

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      const accept = String(req.headers['accept-encoding'] || '');
      if (!/\bgzip\b/i.test(accept)) {
        next();
        return;
      }
      const reqPath = (req.path || '/').replace(/^\/+/, '');
      if (!reqPath || reqPath.includes('..')) {
        next();
        return;
      }
      const ext = path.extname(reqPath).toLowerCase();
      const mime = mimeByExt[ext];
      if (!mime) {
        next();
        return;
      }
      const fullPath = path.resolve(distDir, reqPath);
      if (!fullPath.startsWith(distDir + path.sep) || !fs.existsSync(fullPath)) {
        next();
        return;
      }
      const stat = fs.statSync(fullPath);
      if (!stat.isFile() || stat.size < 1024) {
        next();
        return;
      }
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      if (/^assets\//.test(reqPath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (ext === '.html') {
        res.setHeader('Cache-Control', 'no-cache');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
      if (req.method === 'HEAD') {
        res.status(200).end();
        return;
      }
      fs.createReadStream(fullPath).pipe(zlib.createGzip({level: 6})).pipe(res);
    });

    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (/[\\/]assets[\\/]/.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    if (fs.existsSync(publicDir)) {
      app.use(express.static(publicDir, {maxAge: '7d'}));
    }
    if (fs.existsSync(srcAssetsDir)) {
      app.use('/src/assets', express.static(srcAssetsDir, {maxAge: '30d'}));
    }
    app.get('*', (req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.setHeader('Cache-Control', 'no-cache');
        if (/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) {
          const htmlBuf = fs.readFileSync(indexHtml);
          sendGzipBuffer(res, htmlBuf, 'text/html; charset=utf-8', res.send.bind(res));
          return;
        }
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
