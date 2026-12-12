# Подробная инструкция по развёртыванию PlaceFest на продакшен

Этот документ описывает полный цикл ввода системы **PlaceFest** в промышленную эксплуатацию: подготовку базы данных, настройку переменных окружения, запуск Node.js-сервера (Express + статика Vite), настройку обратного прокси и HTTPS, первичную инициализацию, резервное копирование и обновление.

Поддерживаются все основные сценарии деплоя:
- **Вариант 0 (Одной командой — рекомендуется для hsvds.ru и любого чистого VDS):** Автоустановка [`scripts/install-vds.sh`](../scripts/install-vds.sh) (Ubuntu / Debian + PostgreSQL + Node 20 + systemd + Nginx + SSL + авто-бэкапы)
- **Вариант 1 (Вручную на VPS/VDS):** Ubuntu 22.04/24.04 + PostgreSQL + PM2 или systemd + Nginx + SSL
- **Вариант 2:** Контейнеризация (Docker + Docker Compose + PostgreSQL)
- **Вариант 3:** Облачные PaaS-платформы (Render, Railway, Fly.io, Cloud Run)
- **Вариант 4:** Виртуальный хостинг Sprinthost.ru (`npm run build:sprinthost`, подробно также в [`INSTALL_SPRINTHOST.md`](../INSTALL_SPRINTHOST.md))

---

## 0. Быстрая установка одной командой на VDS (`hsvds.ru` и любой Ubuntu / Debian)

Если вы подключаетесь по SSH к чистому VDS (Ubuntu 20.04/22.04/24.04 или Debian 11/12) под `root`, скрипт [`scripts/install-vds.sh`](../scripts/install-vds.sh) автоматически:
1. Создаст `swap` (2 ГБ), если на сервере менее 2 ГБ RAM (защита от нехватки памяти при сборке).
2. Установит **Node.js 20 LTS**, **PostgreSQL**, **Nginx**, **Certbot**, **UFW**, `unzip`.
3. Настроит базу данных PostgreSQL через локальный Unix-сокет (`peer`-аутентификация — **без хранения пароля БД в открытом виде в `.env`**).
4. Распакует проект из ZIP-архива (или склонирует репозиторий), соберёт клиент, сгенерирует `.env` с `JWT_SECRET` и **scrypt-хешем** кода владельца (`PORTAL_OWNER_PASSCODE_HASH` — открытый пароль нигде на диске не сохраняется).
5. Поднимет сервер через `systemd` (`placefest.service`), настроит Nginx (`client_max_body_size 10m`), HTTPS Let's Encrypt (если указан домен), фаервол, ночной `pg_dump` бэкап и команду быстрого обновления **`placefest-update`**.

### Вариант А — Скачивание ZIP-архива с GitHub и установка одной командой
Замените `<АККАУНТ>` и `<РЕПОЗИТОРИЙ>` на ваш GitHub-репозиторий:

```bash
# 1) С доменом и автоматическим бесплатным HTTPS (DNS A-запись должна смотреть на IP VDS):
apt-get update -qq && apt-get install -y -qq curl unzip && curl -fsSL "https://github.com/<АККАУНТ>/<РЕПОЗИТОРИЙ>/archive/refs/heads/main.zip" -o /tmp/placefest.zip && rm -rf /tmp/placefest-src && unzip -qo /tmp/placefest.zip -d /tmp/placefest-src -x '*/docs/media/*' '*/docs/GUIDE_*.md' '*/sprinthost-deploy/*' && bash /tmp/placefest-src/*/scripts/install-vds.sh --zip "https://github.com/<АККАУНТ>/<РЕПОЗИТОРИЙ>/archive/refs/heads/main.zip" --domain placefest.ru --email dabrotos@gmail.com

# 2) Или по IP без домена (сразу откроется по http://IP_СЕРВЕРА):
apt-get update -qq && apt-get install -y -qq curl unzip && curl -fsSL "https://github.com/<АККАУНТ>/<РЕПОЗИТОРИЙ>/archive/refs/heads/main.zip" -o /tmp/placefest.zip && rm -rf /tmp/placefest-src && unzip -qo /tmp/placefest.zip -d /tmp/placefest-src -x '*/docs/media/*' '*/docs/GUIDE_*.md' '*/sprinthost-deploy/*' && bash /tmp/placefest-src/*/scripts/install-vds.sh --zip "https://github.com/<АККАУНТ>/<РЕПОЗИТОРИЙ>/archive/refs/heads/main.zip"
```

### Вариант Б — Через `git clone`
```bash
git clone <URL_РЕПОЗИТОРИЯ> /var/www/placefest && cd /var/www/placefest && bash scripts/install-vds.sh --domain placefest.ru --email admin@placefest.ru
```
*(Если подключаетесь не под `root`, добавьте `sudo` перед `bash`.)*

### Обновление продакшена из GitHub одной командой (без потери данных)
После первичной установки обновления из GitHub накатываются на работающий сервер **без переустановки и без потери БД PostgreSQL, `.env` и загруженных данных**:

```bash
sudo placefest-update
```

Скрипт [`scripts/update-vds.sh`](../scripts/update-vds.sh) перед обновлением сам сделает снимок БД (`pg_dump`), скачает свежую версию из GitHub, сохранит `.env` и базу данных, пересоберёт `dist/`, перезапустит службу `placefest` и проверит доступность PostgreSQL.

### Полезные флаги установщика
- `--zip <URL>` — скачать и установить проект из ZIP-архива (и запомнить источник для `placefest-update`).
- `--repo <URL>` — указать URL Git-репозитория.
- `--demo` — предзагрузить демо-мероприятия и тестовые аккаунты (по умолчанию на проде отключено).
- `--domain <домен>` — привязать домен и автоматически выпустить SSL Let's Encrypt.
- `--no-ssl` — не выпускать SSL-сертификат (оставить HTTP).
- `--no-firewall` — не менять настройки UFW.
- `--port <порт>` — внутренний порт Node.js (по умолчанию `3000`).

По завершении скрипт один раз выведет в консоль адрес сайта и одноразовый код владельца (в `.env` записывается только его scrypt-хеш `PORTAL_OWNER_PASSCODE_HASH`). Пользователи могут в любой момент сменить свой пароль в **Личном кабинете**.

---

## 1. Архитектура продакшена и требования

В продакшене приложение работает как единый Node.js-сервер (`server.ts`), который:
1. Подключается к **PostgreSQL 14+** (при отсутствии конфигурации БД в локальной разработке используется SQLite `data/portal.db`, но для продакшена требуется **PostgreSQL**).
2. Автоматически создаёт таблицы, индексы, роли, справочники стран/городов и выполняет безопасные миграции схемы при старте (`initDatabase()`).
3. Обслуживает REST API (`/api/v1/*`), прокси тайлов Яндекс Карт (`/api/v1/map/yandex-tile`), виджет погоды и мастер установки `/setup`.
4. Раздаёт скомпилированный клиент из `dist/` (включая PWA Service Worker, манифест и ассеты из `dist/src/assets` и `public/`).

### Требования к серверу продакшена (минимальные и рекомендуемые)

| Параметр | Минимальные (пилот / до ~1 000 участников) | Рекомендуемые (боевой прод / высокая нагрузка) |
|---|---|---|
| **ОС** | Linux x86_64/ARM64 (Ubuntu 22.04/24.04 LTS, Debian 12) | Ubuntu 24.04 LTS (чистый выделенный VPS/VDS с root-доступом) |
| **CPU** | 1–2 vCPU (2.0+ GHz) | 4 vCPU (современный NVMe VPS; запас под сжатие ответов и пик регистраций) |
| **RAM** | 1 GB RAM (+ swap 1–2 GB на диске) | 4 GB RAM (2 GB под Node.js + кэш, 1.5–2 GB под PostgreSQL и ОС) |
| **Диск** | 15–20 GB SSD | 40+ GB NVMe SSD (с учётом логов, резервных копий и загруженных обложек) |
| **Node.js** | 20 LTS (или 18 LTS) | 22 LTS (или актуальный 20 LTS) |
| **База данных** | PostgreSQL 14+ (может работать на том же VPS) | PostgreSQL 15/16 (выделенный инстанс или Managed DB с ежедневным автобэкапом) |
| **Веб-сервер / SSL** | Nginx + Let's Encrypt HTTPS (`client_max_body_size 10m;`) | Nginx с HTTP/2 + TLS 1.3 + gzip + `client_max_body_size 10m;` |
| **Сеть и порты** | Входящие `80`, `443` (TCP); исходящие `443`, `587/465` (SMTP) | Статический IPv4 + PTR-запись домена (для доставляемости SMTP-писем), порт `5432` закрыт снаружи |
| **Резервное копирование** | Ручной или еженедельный `pg_dump` + копия `.env` | Ежедневный `pg_dump` по cron с выгрузкой во внешнее хранилище (S3/облако) |

> **Примечания по расчёту нагрузки:**
> - На этапе `npm run build` Vite потребляет около 700–1 100 MB RAM — если на минимальном VPS ровно 1 GB ОЗУ, **обязательно** подключите файл подкачки (`swap` 2 GB) перед сборкой, иначе сборщик может завершиться по OOM.
> - Для загрузки обложек мероприятий (две версии: десктоп и телефон) в обратном прокси (Nginx/Caddy) обязательно задайте лимит тела запроса не ниже `10m`.
> - Для работы сброса пароля с кодом подтверждения и рассылок участникам серверу должен быть разрешён исходящий трафик на SMTP-порты (`465` SSL или `587` STARTTLS).

---

## 2. Переменные окружения (`.env`)

Создайте файл `.env` в корне проекта с правами `chmod 600 .env` (никогда не коммитьте `.env` в Git).

| Переменная | Обязательно | Пример | Описание |
|---|---|---|---|
| `NODE_ENV` | Да | `production` | Включает раздачу собранной статики `dist/` и продакшен-режим |
| `PORT` | Нет | `3000` | Порт HTTP-сервера (`0.0.0.0:$PORT`) |
| `APP_URL` | Рекомендуется | `https://placefest.ru` | Публичный HTTPS-домен портала |
| `DATABASE_URL` | Или `PG*` | `postgres://user:pass@host:5432/placefest` | Единая строка подключения к PostgreSQL (альтернатива `PGHOST`/`PGUSER`...) |
| `PGHOST` | Да (если нет `DATABASE_URL`) | `/var/run/postgresql` или `localhost` | Хост PostgreSQL (локальный Unix-сокет не требует пароля в `.env`) |
| `PGPORT` | Нет | `5432` | Порт PostgreSQL |
| `PGDATABASE` | Да | `placefest` | Имя базы данных |
| `PGUSER` | Да | `placefest` | Пользователь БД |
| `PGPASSWORD` | Для TCP-БД | — | Пароль пользователя БД (не нужен при локальной `peer`-аутентификации через `/var/run/postgresql`) |
| `PGSSL` | По БД | `false` / `true` | Включить TLS к PostgreSQL (нужно для облачных БД) |
| `PGSSL_VERIFY` | Нет | `true` | Строгая проверка SSL-сертификата БД (при публичном CA) |
| `SETUP_REQUIRED` | Да | `false` | `false` — штатная работа; `true` — открыть мастер `/setup` |
| `JWT_SECRET` | **Критично** | `openssl rand -hex 32` | Секрет подписи JWT-сессий и 2FA-токенов. Без него при каждом рестарте все пользователи разлогинятся |
| `PORTAL_OWNER_PASSCODE_HASH` | Рекомендуется | `salt:scrypt_hex` | Хеш одноразового мастер-кода владельца портала (поддерживается также устаревший `PORTAL_OWNER_PASSCODE`) |
| `DISABLE_DEMO_SEED` | **Критично** | `true` | `true` отключает создание демо-мероприятий и тестовых аккаунтов на проде |
| `SMTP_HOST` | Для почты | `smtp.yandex.ru` | SMTP-сервер для кодов сброса пароля, подтверждения email и рассылок |
| `SMTP_PORT` | Для почты | `465` | `465` (SSL) или `587` (STARTTLS) |
| `SMTP_SECURE` | Для почты | `true` | `true` для порта `465`, `false` для `587` |
| `SMTP_USER` | Для почты | `noreply@placefest.ru` | Логин SMTP |
| `SMTP_PASS` | Для почты | `пароль_приложения` | Пароль или App Password SMTP |
| `SMTP_FROM` | Для почты | `PlaceFest <noreply@placefest.ru>` | Заголовок отправителя писем |

> Примечание: если `SMTP_HOST` не задан, письма сохраняются во внутреннюю таблицу `notifications`, но реальная отправка на внешние ящики (включая сброс пароля) не выполняется. Для продакшена настройка SMTP обязательна.

---

## 3. Вариант 1 — Выделенный VPS/VDS (Ubuntu + PostgreSQL + PM2/systemd + Nginx)

### Шаг 1. Установка системных зависимостей и PostgreSQL

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git build-essential postgresql postgresql-contrib nginx certbot python3-certbot-nginx
```

Установите Node.js 20 LTS:
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v
```

### Шаг 2. Создание базы данных и пользователя PostgreSQL

```bash
sudo -u postgres psql << 'SQL'
CREATE USER placefest WITH PASSWORD 'ЗАМЕНИТЕ_НА_НАДЁЖНЫЙ_ПАРОЛЬ';
CREATE DATABASE placefest OWNER placefest ENCODING 'UTF8';
GRANT ALL PRIVILEGES ON DATABASE placefest TO placefest;
SQL
```

Проверьте локальное подключение:
```bash
PGPASSWORD='ЗАМЕНИТЕ_НА_НАДЁЖНЫЙ_ПАРОЛЬ' psql -h localhost -U placefest -d placefest -c '\conninfo'
```

### Шаг 3. Размещение кода, установка пакетов и сборка

```bash
sudo mkdir -p /var/www/placefest
sudo chown -R $USER:$USER /var/www/placefest
git clone <URL_ВАШЕГО_РЕПОЗИТОРИЯ> /var/www/placefest
cd /var/www/placefest

npm ci
npm run lint
npm run build
```

### Шаг 4. Создание `.env`

Сгенерируйте криптостойкий `JWT_SECRET`:
```bash
openssl rand -hex 32
```

Создайте `/var/www/placefest/.env`:
```env
NODE_ENV="production"
PORT="3000"
APP_URL="https://placefest.ru"
SETUP_REQUIRED="false"

PGHOST="localhost"
PGPORT="5432"
PGDATABASE="placefest"
PGUSER="placefest"
PGPASSWORD="ЗАМЕНИТЕ_НА_НАДЁЖНЫЙ_ПАРОЛЬ"
PGSSL="false"

JWT_SECRET="ВСТАВЬТЕ_64_HEX_СИМВОЛА"
PORTAL_OWNER_PASSCODE="ВСТАВЬТЕ_СЛОЖНЫЙ_МАСТЕР_КОД"
DISABLE_DEMO_SEED="true"

SMTP_HOST="smtp.your-provider.ru"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="noreply@placefest.ru"
SMTP_PASS="ПАРОЛЬ_SMTP"
SMTP_FROM="PlaceFest <noreply@placefest.ru>"
```

Ограничьте права на файл секретов:
```bash
chmod 600 /var/www/placefest/.env
```

### Шаг 5. Запуск процесса приложения

#### Вариант 5A: Через PM2 (рекомендуется для быстрого старта)
```bash
sudo npm install -g pm2
cd /var/www/placefest
pm2 start npm --name "placefest" -- start
pm2 save
pm2 startup
```
> Важно: не используйте кластерный режим (`-i max`), запускайте **1 инстанс** (`1` воркер), чтобы внутрипроцессный кэш `responseCache` всегда оставался консистентным.

#### Вариант 5B: Через `systemd` (без глобальных npm-пакетов)
Создайте `/etc/systemd/system/placefest.service`:
```ini
[Unit]
Description=PlaceFest Event Portal
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/placefest
EnvironmentFile=/var/www/placefest/.env
ExecStart=/usr/bin/npx tsx server.ts
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Активируйте сервис:
```bash
sudo chown -R www-data:www-data /var/www/placefest
sudo systemctl daemon-reload
sudo systemctl enable --now placefest
sudo systemctl status placefest
```

### Шаг 6. Настройка Nginx и SSL (HTTPS)

Создайте конфигурацию `/etc/nginx/sites-available/placefest`:

```nginx
server {
    listen 80;
    server_name placefest.ru www.placefest.ru;

    # Обязательно: обложки мероприятий (desktop + mobile) передаются в JSON до 4 МБ
    client_max_body_size 10m;

    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        text/javascript
        application/javascript
        application/json
        application/manifest+json
        image/svg+xml;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}
```

> Внимание: параметр `client_max_body_size 10m;` критичен — при значении Nginx по умолчанию (1 МБ) одновременная загрузка десктопной и мобильной обложки в base64 вернёт ошибку `413 Request Entity Too Large`.

Включите сайт и получите бесплатный SSL-сертификат Let's Encrypt:
```bash
sudo ln -s /etc/nginx/sites-available/placefest /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d placefest.ru -d www.placefest.ru
```

---

## 4. Вариант 2 — Контейнеризация (Docker + Docker Compose)

Если проект запускается в Docker, создайте `Dockerfile` и `docker-compose.yml`:

### Пример `Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json bun.lock* package-lock.json* ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=builder /app/src/assets ./src/assets
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/server ./server
COPY --from=builder /app/tsconfig.json ./tsconfig.json
EXPOSE 3000
CMD ["npx", "tsx", "server.ts"]
```

### Пример `docker-compose.yml`
```yaml
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: placefest
      POSTGRES_USER: placefest
      POSTGRES_PASSWORD: ${PGPASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U placefest -d placefest"]
      interval: 5s
      timeout: 5s
      retries: 10

  app:
    build: .
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "127.0.0.1:3000:3000"
    env_file:
      - .env
    environment:
      NODE_ENV: production
      PGHOST: db
      PGPORT: 5432
      PGDATABASE: placefest
      PGUSER: placefest

volumes:
  pgdata:
```

Запуск:
```bash
docker compose up -d --build
```
Перед контейнером обязательно поставьте обратный прокси (Nginx / Caddy / Traefik) с HTTPS и `client_max_body_size 10m`.

---

## 5. Вариант 3 и 4 — Облачные PaaS и Sprinthost.ru

### Облачные PaaS (Render / Railway / Fly.io / Cloud Run)
1. Подключите управляемую базу данных **PostgreSQL 14+** и скопируйте `DATABASE_URL`.
2. Установите переменные окружения из таблицы в разделе 2 (`NODE_ENV=production`, `DATABASE_URL=...`, `PGSSL=true`, `SETUP_REQUIRED=false`, `DISABLE_DEMO_SEED=true`, `JWT_SECRET=...`, `PORTAL_OWNER_PASSCODE=...`, `SMTP_*`).
3. Команда сборки: `npm ci && npm run build`.
4. Команда запуска: `npm start` (сервер слушает `process.env.PORT || 3000` на `0.0.0.0`).

### Виртуальный хостинг Sprinthost.ru (PostgreSQL 14.15)
Полная пошаговая памятка лежит в [`INSTALL_SPRINTHOST.md`](../INSTALL_SPRINTHOST.md). Кратко:
1. Создайте БД PostgreSQL 14.15 в панели хостинга.
2. Локально соберите пакет без зависимостей: `npm install && npm run build:sprinthost`.
3. Загрузите всё содержимое `sprinthost-deploy/` (включая скрытый `.env`) в каталог домена.
4. В разделе **Node.js** укажите входной файл `app.cjs` (Node 18/20/22 LTS) и перезапустите сервис.
5. Откройте сайт в браузере, пройдите мастер `/setup`, затем добавьте в `.env` постоянный `JWT_SECRET`, `DISABLE_DEMO_SEED="true"` и параметры `SMTP_*`, после чего перезапустите Node.js.

---

## 6. Первичная инициализация после запуска

1. Убедитесь, что сервер стартовал без ошибок в логах (`PlaceFest server running on http://0.0.0.0:3000 (db: postgres)`).
2. Откройте портал по HTTPS (`https://placefest.ru`).
3. Нажмите **«Профиль»** или выберите **«Владелец портала»** в футере, зарегистрируйте учётную запись владельца и подтвердите `PORTAL_OWNER_PASSCODE` (если ранее не использовали `/setup`).
4. В личном кабинете **обязательно включите 2FA** (отсканируйте QR-код приложением Google Authenticator / Яндекс Ключ / 1Password и сохраните резервные коды).
5. Перейдите в раздел **«Администрирование»** → создайте учётные записи для администраторов мероприятий, организаторов и судей.
6. Проверьте ключевые сценарии на бою:
   - создание мероприятия с загрузкой десктопной (`1600×900`) и мобильной (`800×600` / `750×1000`) обложек;
   - выбор точки места проведения на карте и работу кнопки «Построить маршрут»;
   - подачу, редактирование и экспорт заявок (`.xlsx`, `.csv`, `.pdf`);
   - отправку кода сброса пароля на реальный email через настроенный SMTP;
   - работу мобильной/планшетной/десктопной версий (проверьте отображение вкладок и верхней/нижней панелей).

---

## 7. Эксплуатация, бэкапы и обновление

### Автоматическое резервное копирование PostgreSQL
Настройте ежедневный дамп БД (например, через `crontab -e`):
```bash
0 3 * * * PGPASSWORD='STRONG_DB_PASSWORD' pg_dump -h localhost -U placefest -F c placefest > /var/backups/placefest_$(date +\%F).dump && find /var/backups -name "placefest_*.dump" -mtime +14 -delete
```

### Обновление приложения на проде (без потери данных)
При установке через `scripts/install-vds.sh` на сервере автоматически появляется команда `placefest-update`:
```bash
sudo placefest-update
```
Она одной командой:
1. Создаёт резервную копию PostgreSQL в `/var/backups/placefest/`.
2. Скачивает свежий код из GitHub (через `git pull` или актуальный ZIP-архив), не затрагивая `.env`, базу данных и каталог `data/`.
3. Устанавливает зависимости (`npm ci`), пересобирает фронтенд (`npm run build`), перезапускает `placefest.service` и проверяет подключение к PostgreSQL.

Если установка выполнялась вручную:
```bash
cd /var/www/placefest
sudo bash scripts/update-vds.sh --repo https://github.com/<АККАУНТ>/<РЕПОЗИТОРИЙ>.git
```
Безопасные миграции колонок выполнятся автоматически при запуске сервера.

### Частые проблемы при запуске и их решения
- **Ошибка `413 Request Entity Too Large` при сохранении обложки мероприятия:** в Nginx не задан `client_max_body_size 10m;` (либо прокси перед приложением ограничивает размер тела запроса менее 4–5 МБ).
- **Всех пользователей разлогинивает после перезапуска сервера:** в `.env` не задан постоянный `JWT_SECRET` (используется временный ключ в памяти).
- **Не приходят коды сброса пароля и уведомления:** проверьте `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` (`true` только для `465`, для `587` — `false`), логин/пароль приложения и доступность исходящих портов `465/587` у хостера.
- **Открывается `/setup` вместо каталога:** в `.env` осталась переменная `SETUP_REQUIRED="true"` — поменяйте на `"false"` и перезапустите процесс.
- **Ошибка подключения SSL к облачной БД:** добавьте `PGSSL="true"` в `.env` (а если используется самоподписанный сертификат управляемой БД — не включайте `PGSSL_VERIFY="true"`).
