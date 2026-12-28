# Docker-ретранслятор Telegram для PlaceFest

Двусторонний прокси-контейнер на отдельном сервере (где доступен `api.telegram.org`):

- **Исходящие (прод `195.208.92.160` → ретранслятор → `api.telegram.org`)**:
  принимает `/bot<TOKEN>/<method>` только с IP из `ALLOWED_CLIENT_IPS` и только с верным заголовком `X-Relay-Secret`. Токен бота **не пишется в логи**.
- **Входящие (Telegram → ретранслятор → прод PlaceFest)**:
  принимает `POST /webhook/telegram`, при необходимости проверяет `X-Telegram-Bot-Api-Secret-Token` и пересылает запрос на `PROD_WEBHOOK_URL` без изменения заголовка.
- **Long-polling (`getUpdates`)**: работает автоматически через `/bot<TOKEN>/getUpdates` (отдельный обратный маршрут не нужен).

## 1. Запуск на внешнем сервере (с Docker)

Скопируйте папку `deploy/telegram-relay` на внешний сервер, например в `/opt/placefest-tg-relay`:

```bash
cd /opt/placefest-tg-relay
cp .env.example .env
openssl rand -hex 32
```

Впишите в `.env`:
- `ALLOWED_CLIENT_IPS=195.208.92.160` (уже указан по умолчанию)
- `RELAY_SECRET=<сгенерированная строка>`
- `PROD_WEBHOOK_URL=https://ваш-домен-прода/api/v1/bots/telegram/webhook`
- `TELEGRAM_WEBHOOK_SECRET=<то же значение, что на проде>` (рекомендуется)

Запустите контейнер:

```bash
docker compose up -d --build
curl -sS http://127.0.0.1:8088/health
# ожидается: {"ok":true}
```

## 2. HTTPS перед контейнером

Контейнер слушает только `127.0.0.1:8088`. Настройте Nginx по примеру `nginx.conf.example` и выпустите сертификат Let's Encrypt:

```bash
sudo certbot --nginx -d tg-relay.ваш-домен.ru
```

Обратите внимание: в `nginx.conf.example` для `location ^~ /bot` стоит `access_log off;`, чтобы токен бота не попадал в логи Nginx.

## 3. Настройка прода PlaceFest (`195.208.92.160`)

Добавьте в `.env` прода (или заполните в кабинете владельца → «Интеграции» → «Telegram»):

```env
TELEGRAM_API_BASE_URL="https://tg-relay.ваш-домен.ru"
TELEGRAM_RELAY_SECRET="<тот же RELAY_SECRET>"
TELEGRAM_WEBHOOK_PUBLIC_URL="https://tg-relay.ваш-домен.ru/webhook/telegram"
```

Перезапустите сервер PlaceFest и при использовании webhook нажмите **«Синхронизировать webhook»** в кабинете владельца — бот зарегистрирует адрес ретранслятора в Telegram.

## 4. Быстрая проверка

1. **Проверка защиты (должен вернуть `403 FORBIDDEN_IP` или `FORBIDDEN_SECRET`):**
   ```bash
   curl -i "https://tg-relay.ваш-домен.ru/bot123456:AAAAAAAAAAAAAAAAAAAA/getMe"
   ```
2. **Проверка с прода (`195.208.92.160`):**
   ```bash
   curl -sS -H "X-Relay-Secret: <RELAY_SECRET>" \
     "https://tg-relay.ваш-домен.ru/bot<TELEGRAM_BOT_TOKEN>/getMe"
   ```
3. **Healthcheck:**
   ```bash
   curl -sS "https://tg-relay.ваш-домен.ru/health"
   ```

## Безопасность

- Если `RELAY_SECRET` или `ALLOWED_CLIENT_IPS` не заданы, контейнер возвращает `503` (fail-closed) и не проксирует запросы.
- `X-Relay-Secret` отправляется приложением только на адрес ретранслятора и **никогда** на `api.telegram.org`.
- В контейнере включены: пользователь `node` (без root), `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true`, лимит памяти `128m`.
