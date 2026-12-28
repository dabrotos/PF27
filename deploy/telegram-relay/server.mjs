import crypto from 'node:crypto';
import http from 'node:http';

const PORT = Number(process.env.PORT || 8088);
const HOST = process.env.HOST || '0.0.0.0';
const TELEGRAM_UPSTREAM = 'https://api.telegram.org';
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const TRUST_PROXY = String(process.env.TRUST_PROXY || 'false').toLowerCase() === 'true';
const RELAY_SECRET = (process.env.RELAY_SECRET || '').trim();
const TELEGRAM_WEBHOOK_SECRET = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
const PROD_WEBHOOK_URL = validateTargetUrl((process.env.PROD_WEBHOOK_URL || '').trim());
const ALLOWED_CLIENT_IPS = new Set(
  String(process.env.ALLOWED_CLIENT_IPS || '')
    .split(/[,;\s]+/)
    .map(normalizeIp)
    .filter(Boolean),
);

// Matches /bot<id>:<token>/<method> (supports optional /test/ env prefix too)
const BOT_API_PATH_RE = /^\/bot([0-9]{5,20}:[A-Za-z0-9_-]{20,120})\/(test\/)?([A-Za-z][A-Za-z0-9_]{1,63})$/;

function isLoopbackHost(hostname) {
  const h = hostname.trim().toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1';
}

function validateTargetUrl(raw) {
  if (!raw) return '';
  if (/[\r\n\0\s]/.test(raw) || raw.length > 512) {
    throw new Error('PROD_WEBHOOK_URL contains invalid characters');
  }
  const parsed = new URL(raw);
  if (parsed.username || parsed.password) {
    throw new Error('PROD_WEBHOOK_URL must not contain credentials');
  }
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLoopbackHost(parsed.hostname))) {
    throw new Error('PROD_WEBHOOK_URL must use https://');
  }
  return parsed.toString();
}

function normalizeIp(raw) {
  const ip = String(raw || '').trim();
  if (!ip) return '';
  if (ip.startsWith('::ffff:')) return ip.slice(7);
  return ip;
}

function getClientIp(req) {
  if (TRUST_PROXY) {
    const realIp = req.headers['x-real-ip'];
    if (typeof realIp === 'string' && realIp.trim()) {
      return normalizeIp(realIp);
    }
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      const parts = xff.split(',').map((p) => p.trim()).filter(Boolean);
      if (parts.length > 0) {
        return normalizeIp(parts[parts.length - 1]);
      }
    }
  }
  return normalizeIp(req.socket?.remoteAddress || '');
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function computeUpstreamTimeoutMs(method, searchParams) {
  if (method === 'getUpdates') {
    const pollSec = Number(searchParams.get('timeout') || 0);
    const boundedSec = Number.isFinite(pollSec) ? Math.min(Math.max(pollSec, 0), 60) : 0;
    return (boundedSec + 15) * 1000;
  }
  return 15_000;
}

async function handleBotApiProxy(req, res, url, match) {
  const startedAt = Date.now();
  const clientIp = getClientIp(req);

  if (!RELAY_SECRET) {
    sendJson(res, 503, {ok: false, error: 'RELAY_SECRET_NOT_CONFIGURED'});
    return;
  }
  if (ALLOWED_CLIENT_IPS.size === 0) {
    sendJson(res, 503, {ok: false, error: 'ALLOWED_CLIENT_IPS_NOT_CONFIGURED'});
    return;
  }
  if (!ALLOWED_CLIENT_IPS.has(clientIp)) {
    console.warn(`[relay] rejected outbound IP=${clientIp || 'unknown'}`);
    sendJson(res, 403, {ok: false, error: 'FORBIDDEN_IP'});
    return;
  }
  const providedSecret = String(req.headers['x-relay-secret'] || '');
  if (!providedSecret || !safeEqual(RELAY_SECRET, providedSecret)) {
    console.warn(`[relay] rejected invalid X-Relay-Secret from IP=${clientIp}`);
    sendJson(res, 403, {ok: false, error: 'FORBIDDEN_SECRET'});
    return;
  }

  const reqMethod = (req.method || 'GET').toUpperCase();
  if (reqMethod !== 'GET' && reqMethod !== 'POST') {
    sendJson(res, 405, {ok: false, error: 'METHOD_NOT_ALLOWED'});
    return;
  }

  const [, token, testPrefix = '', tgMethod] = match;
  const upstreamUrl = new URL(`/bot${token}/${testPrefix}${tgMethod}`, TELEGRAM_UPSTREAM);
  upstreamUrl.search = url.search;

  const headers = {};
  if (typeof req.headers['content-type'] === 'string') {
    headers['Content-Type'] = req.headers['content-type'];
  }

  let body;
  if (reqMethod === 'POST') {
    try {
      body = await readBody(req);
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, {ok: false, error: 'PAYLOAD_TOO_LARGE'});
        return;
      }
      sendJson(res, 400, {ok: false, error: 'BODY_READ_ERROR'});
      return;
    }
  }

  const timeoutMs = computeUpstreamTimeoutMs(tgMethod, url.searchParams);
  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: reqMethod,
      headers,
      ...(body !== undefined ? {body} : {}),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const buf = Buffer.from(await upstreamRes.arrayBuffer());
    const contentType = upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8';
    res.writeHead(upstreamRes.status, {
      'Content-Type': contentType,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(buf);
    console.log(
      `[relay] bot ${tgMethod} -> ${upstreamRes.status} (${Date.now() - startedAt}ms)`,
    );
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    console.warn(
      `[relay] bot ${tgMethod} error (${Date.now() - startedAt}ms): ${isTimeout ? 'timeout' : 'upstream_error'}`,
    );
    sendJson(res, isTimeout ? 504 : 502, {
      ok: false,
      error: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE',
    });
  }
}

async function handleWebhookForward(req, res) {
  const startedAt = Date.now();
  if ((req.method || '').toUpperCase() !== 'POST') {
    sendJson(res, 405, {ok: false, error: 'METHOD_NOT_ALLOWED'});
    return;
  }
  if (!PROD_WEBHOOK_URL) {
    sendJson(res, 503, {ok: false, error: 'PROD_WEBHOOK_URL_NOT_CONFIGURED'});
    return;
  }

  const tgSecretHeader = String(req.headers['x-telegram-bot-api-secret-token'] || '');
  if (TELEGRAM_WEBHOOK_SECRET) {
    if (!tgSecretHeader || !safeEqual(TELEGRAM_WEBHOOK_SECRET, tgSecretHeader)) {
      console.warn('[relay] rejected webhook: invalid secret header');
      sendJson(res, 403, {ok: false, error: 'INVALID_WEBHOOK_SECRET'});
      return;
    }
  }

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, {ok: false, error: 'PAYLOAD_TOO_LARGE'});
      return;
    }
    sendJson(res, 400, {ok: false, error: 'BODY_READ_ERROR'});
    return;
  }

  const forwardHeaders = {
    'Content-Type':
      typeof req.headers['content-type'] === 'string'
        ? req.headers['content-type']
        : 'application/json',
    ...(tgSecretHeader ? {'X-Telegram-Bot-Api-Secret-Token': tgSecretHeader} : {}),
  };

  try {
    const upstreamRes = await fetch(PROD_WEBHOOK_URL, {
      method: 'POST',
      headers: forwardHeaders,
      body,
      signal: AbortSignal.timeout(10_000),
    });
    const buf = Buffer.from(await upstreamRes.arrayBuffer());
    const contentType = upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8';
    res.writeHead(upstreamRes.status, {
      'Content-Type': contentType,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store',
    });
    res.end(buf);
    console.log(
      `[relay] webhook -> ${upstreamRes.status} (${Date.now() - startedAt}ms)`,
    );
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    console.warn(
      `[relay] webhook forward error (${Date.now() - startedAt}ms): ${isTimeout ? 'timeout' : 'upstream_error'}`,
    );
    sendJson(res, isTimeout ? 504 : 502, {
      ok: false,
      error: isTimeout ? 'PROD_TIMEOUT' : 'PROD_UNAVAILABLE',
    });
  }
}

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url || '/', 'http://relay.local');
  } catch {
    sendJson(res, 400, {ok: false, error: 'BAD_URL'});
    return;
  }

  if (url.pathname === '/health' && (req.method === 'GET' || req.method === 'HEAD')) {
    sendJson(res, 200, {ok: true});
    return;
  }

  if (url.pathname === '/webhook/telegram') {
    void handleWebhookForward(req, res);
    return;
  }

  const botMatch = url.pathname.match(BOT_API_PATH_RE);
  if (botMatch) {
    void handleBotApiProxy(req, res, url, botMatch);
    return;
  }

  sendJson(res, 404, {ok: false, error: 'NOT_FOUND'});
});

server.requestTimeout = 90_000;
server.headersTimeout = 15_000;

server.listen(PORT, HOST, () => {
  console.log(
    `[relay] PlaceFest Telegram relay listening on http://${HOST}:${PORT} (allowedIPs=${ALLOWED_CLIENT_IPS.size}, webhookConfigured=${Boolean(PROD_WEBHOOK_URL)}, trustProxy=${TRUST_PROXY})`,
  );
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5_000).unref();
  });
}
