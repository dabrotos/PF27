# Инструкция по развёртыванию PlaceFest на продакшен

Система поддерживает два основных сценария публикации: выделенный VPS/VDS (Ubuntu + PostgreSQL + Nginx + PM2) и виртуальный хостинг Sprinthost.ru.

---

## Вариант A. Выделенный VPS (Ubuntu 22.04/24.04 + PostgreSQL 14+ + Nginx + PM2)

### 1. Подготовка PostgreSQL и системных пакетов

```bash
sudo apt update && sudo apt install -y postgresql nginx certbot python3-certbot-nginx
sudo -u postgres psql -c "CREATE USER placefest WITH PASSWORD 'STRONG_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE placefest OWNER placefest;"
```

### 2. Установка Node.js 20 LTS и PM2

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### 3. Сборка приложения

```bash
cd /var/www/placefest
npm ci
npm run build
```

### 4. Настройка переменных окружения (`.env`)

Создайте файл `/var/www/placefest/.env` с правами `chmod 600 .env`:

```env
NODE_ENV="production"
PORT="3000"
APP_URL="https://your-domain.ru"
SETUP_REQUIRED="false"

PGHOST="localhost"
PGPORT="5432"
PGDATABASE="placefest"
PGUSER="placefest"
PGPASSWORD="STRONG_DB_PASSWORD"
PGSSL="false"

# Сгенерируйте длинный случайный ключ: openssl rand -hex 32
JWT_SECRET="REPLACE_WITH_64_CHAR_HEX_SECRET"
# Код для первичного получения прав владельца портала
PORTAL_OWNER_PASSCODE="STRONG_OWNER_CODE"
DISABLE_DEMO_SEED="true"

# Настройки SMTP для реальной отправки кодов восстановления пароля и уведомлений
SMTP_HOST="smtp.your-provider.ru"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="noreply@your-domain.ru"
SMTP_PASS="SMTP_PASSWORD"
SMTP_FROM="PlaceFest <noreply@your-domain.ru>"
```

> Таблицы PostgreSQL и базовые справочники создаются автоматически при первом старте `server.ts`. При `DISABLE_DEMO_SEED="true"` демо-данные не загружаются.

### 5. Запуск под управлением PM2

```bash
pm2 start npm --name "placefest" -- start
pm2 save
pm2 startup
```

### 6. Настройка Nginx и SSL (HTTPS)

Создайте конфигурацию `/etc/nginx/sites-available/placefest`:

```nginx
server {
    server_name your-domain.ru;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript image/svg+xml;
    gzip_min_length 1024;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Активируйте сайт и выпустите сертификат Let's Encrypt:

```bash
sudo ln -s /etc/nginx/sites-available/placefest /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d your-domain.ru
```

### 7. Первичная инициализация владельца портала

1. Откройте `https://your-domain.ru` и зарегистрируйте основной аккаунт.
2. Перейдите в раздел «Владелец портала» в футере, введите `PORTAL_OWNER_PASSCODE` и активируйте права владельца.
3. Обязательно включите двухфакторную аутентификацию (2FA) в личном кабинете.
4. Через кабинет владельца создайте учётные записи для администраторов, организаторов и судей.

---

## Вариант B. Развёртывание на Sprinthost.ru (PostgreSQL 14.15)

Подробная инструкция также продублирована в корневом файле `INSTALL_SPRINTHOST.md`.

1. В панели Sprinthost создайте БД **PostgreSQL 14.15** и сохраните хост, порт (`5432`), имя БД, логин и пароль.
2. Локально соберите готовый пакет:
   ```bash
   npm install
   npm run build:sprinthost
   ```
   Будет создана папка `sprinthost-deploy/` (`app.cjs`, `dist/`, `package.json`, `.env`).
3. Загрузите всё содержимое `sprinthost-deploy/` (включая скрытый `.env`) в каталог вашего домена на хостинге.
4. В разделе **Node.js** панели Sprinthost выберите версию **18 / 20 / 22 LTS** и стартовый файл `app.cjs`.
5. Откройте сайт в браузере — запустится мастер установки `/setup`. Укажите реквизиты БД и данные владельца, после чего система создаст схему БД, сохранит `.env` с правами `600`, отключит мастер (`SETUP_REQUIRED="false"`) и запустит портал.
6. Добавьте в `.env` постоянный `JWT_SECRET` и параметры `SMTP_*` для отправки почтовых кодов восстановления пароля, затем перезапустите Node.js в панели.
