let authToken: string | null = null;

export function getAuthToken(): string | null {
  return authToken;
}

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function createIdempotencyKey(prefix = 'pf'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;
  data?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
    data?: Record<string, unknown>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.data = data;
  }
}

export interface ApiRequestOptions extends RequestInit {
  idempotencyKey?: string;
  timeoutMs?: number;
}

function mapHttpErrorMessage(status: number): string {
  let lang: 'ru' | 'en' = 'ru';
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem('pf_lang') === 'en') {
      lang = 'en';
    }
  } catch {
    // ignore storage errors
  }

  if (lang === 'en') {
    if (status === 401) return 'Session expired or authorization is required (HTTP 401).';
    if (status === 403) return 'Request was blocked by access control or security filter (HTTP 403).';
    if (status === 404) return 'Requested API endpoint was not found (HTTP 404).';
    if (status === 413) return 'Request payload is too large (HTTP 413).';
    if (status >= 500) return `Server is temporarily unavailable (HTTP ${status}). Please try again later.`;
    return `Request failed (HTTP ${status}).`;
  }

  if (status === 401) return 'Сессия истекла или требуется авторизация (HTTP 401).';
  if (status === 403) return 'Запрос отклонён системой доступа или фильтром безопасности (HTTP 403).';
  if (status === 404) return 'Запрошенный метод API не найден (HTTP 404).';
  if (status === 413) return 'Превышен допустимый размер запроса (HTTP 413).';
  if (status >= 500) return `Сервер временно недоступен (HTTP ${status}). Повторите попытку чуть позже.`;
  return `Ошибка выполнения запроса (HTTP ${status}).`;
}

function getTimeoutMessage(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem('pf_lang') === 'en') {
      return 'Server response timed out. Please check your connection and try again.';
    }
  } catch {
    // ignore storage errors
  }
  return 'Сервер не ответил вовремя. Проверьте соединение и попробуйте ещё раз.';
}

export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    idempotencyKey,
    timeoutMs = 25_000,
    headers: customHeaders,
    signal: callerSignal,
    ...fetchOptions
  } = options;
  const method = String(fetchOptions.method || 'GET').toUpperCase();
  let requestBody = fetchOptions.body;
  if (
    requestBody === undefined &&
    (method === 'POST' || method === 'PUT' || method === 'PATCH')
  ) {
    requestBody = '{}';
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...((customHeaders as Record<string, string>) || {}),
  };

  if (requestBody !== undefined && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }

  const apiBase = String(import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  const controller = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, {once: true});
    }
  }
  const timer =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  let response: Response;
  let text: string;
  try {
    response = await fetch(`${apiBase}/api/v1${path}`, {
      ...fetchOptions,
      method,
      ...(requestBody !== undefined ? {body: requestBody} : {}),
      credentials: 'include',
      headers,
      signal: controller.signal,
    });
    text = await response.text();
  } catch (err) {
    if (timedOut) {
      throw new ApiError(408, 'REQUEST_TIMEOUT', getTimeoutMessage());
    }
    throw err;
  } finally {
    if (timer !== null) clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
  }

  const contentType = response.headers.get('content-type') || '';
  const looksLikeHtml =
    /text\/html|application\/xhtml\+xml/i.test(contentType) ||
    /^\s*(?:<!doctype|<html|<head|<body)/i.test(text);

  let data: Record<string, unknown> = {};
  if (text && !looksLikeHtml) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        data = parsed as Record<string, unknown>;
      } else {
        data = {message: String(parsed)};
      }
    } catch {
      const cleaned = text.replace(/\s+/g, ' ').trim();
      data = {
        message: cleaned.length > 0 && cleaned.length <= 240 ? cleaned : mapHttpErrorMessage(response.status),
      };
    }
  }

  if (!response.ok) {
    const code = looksLikeHtml
      ? `HTTP_${response.status}`
      : String(data.code || 'API_ERROR');
    const message = looksLikeHtml
      ? mapHttpErrorMessage(response.status)
      : String(data.message || mapHttpErrorMessage(response.status));
    throw new ApiError(
      response.status,
      code,
      message,
      data.details,
      data,
    );
  }

  return data as T;
}
