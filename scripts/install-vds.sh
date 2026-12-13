#!/usr/bin/env bash
# ==============================================================================
# PlaceFest — Автоматический установщик одной командой для VDS (Ubuntu / Debian)
# Подходит для hsvds.ru и любых VPS/VDS с чистой ОС (Ubuntu 20/22/24, Debian 11/12).
# Что делает:
#   1. Проверяет RAM и при < 2 ГБ автоматически создаёт swap (2 ГБ) для сборки Vite
#   2. Устанавливает Node.js 20 LTS, PostgreSQL, Nginx, Certbot, UFW и утилиты
#   3. Создаёт пользователя и базу данных PostgreSQL со стойким паролем
#   4. Клонирует (или обновляет/синхронизирует) код PlaceFest, ставит пакеты и собирает dist/
#   5. Генерирует защищённый .env (сохраняя ключи при повторном запуске)
#   6. Настраивает автозапуск через systemd (служба placefest)
#   7. Настраивает Nginx (reverse proxy + gzip + лимит 10 МБ для обложек) и SSL (если задан домен)
#   8. Настраивает ежедневный авто-бэкап PostgreSQL и базовый фаервол UFW
# ==============================================================================
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

# --- Цвета и логгер ---
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m'

log_info()  { echo -e "${BLUE}[PlaceFest]${NC} $*"; }
log_ok()    { echo -e "${GREEN}[OK]${NC} $*"; }
log_warn()  { echo -e "${YELLOW}[ВНИМАНИЕ]${NC} $*"; }
log_err()   { echo -e "${RED}[ОШИБКА]${NC} $*" >&2; }

# --- Параметры по умолчанию ---
REPO_URL=""
ZIP_URL=""
BRANCH="main"
APP_DIR="/var/www/placefest"
APP_USER="placefest"
SERVICE_NAME="placefest"
APP_PORT="3000"
DOMAIN=""
SSL_EMAIL=""
ENABLE_SSL="true"
ENABLE_FIREWALL="true"
DB_NAME="placefest"
DB_USER="placefest"
DB_PASS=""
DEMO_SEED="false"

usage() {
  cat <<'USAGE'
Использование:
  sudo bash scripts/install-vds.sh [ПАРАМЕТРЫ]

Основные параметры:
  --zip <URL>           URL ZIP-архива с проектом (например GitHub archive/refs/heads/main.zip)
  --repo <URL>          URL Git-репозитория (если ставите через git clone)
  --branch <NAME>       Ветка Git (по умолчанию: main)
  --domain <DOMAIN>     Домен портала (например: placefest.ru). Если не указан — работа по IP
  --email <EMAIL>       Email для бесплатного SSL-сертификата Let's Encrypt
  --demo                Включить предзагрузку демо-событий и тестовых аккаунтов
  --port <PORT>         Внутренний порт Node.js (по умолчанию: 3000)
  --dir <PATH>          Каталог установки (по умолчанию: /var/www/placefest)
  --db-name <NAME>      Имя БД PostgreSQL (по умолчанию: placefest)
  --db-user <USER>      Пользователь PostgreSQL (по умолчанию: placefest)
  --no-ssl              Не запускать certbot даже при наличии --domain
  --no-firewall         Не менять правила UFW
  -h, --help            Показать эту справку
USAGE
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --zip)         ZIP_URL="${2:-}"; shift 2 ;;
    --repo)        REPO_URL="${2:-}"; shift 2 ;;
    --branch)      BRANCH="${2:-main}"; shift 2 ;;
    --domain)      DOMAIN="${2:-}"; shift 2 ;;
    --email)       SSL_EMAIL="${2:-}"; shift 2 ;;
    --demo)        DEMO_SEED="true"; shift ;;
    --port)        APP_PORT="${2:-3000}"; shift 2 ;;
    --dir)         APP_DIR="${2:-/var/www/placefest}"; shift 2 ;;
    --db-name)     DB_NAME="${2:-placefest}"; shift 2 ;;
    --db-user)     DB_USER="${2:-placefest}"; shift 2 ;;
    --db-pass)     DB_PASS="${2:-}"; shift 2 ;;
    --no-ssl)      ENABLE_SSL="false"; shift ;;
    --no-firewall) ENABLE_FIREWALL="false"; shift ;;
    -h|--help)     usage; exit 0 ;;
    *)
      log_err "Неизвестный параметр: $1"
      usage
      exit 1
      ;;
  esac
done

# 1. Проверка root и ОС
if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
  log_err "Запустите установщик с правами root (например: sudo bash $0)."
  exit 1
fi

if [[ ! -f /etc/os-release ]]; then
  log_err "Не удалось определить ОС (/etc/os-release не найден)."
  exit 1
fi
# shellcheck source=/dev/null
source /etc/os-release
case "${ID:-}" in
  ubuntu|debian) ;;
  *)
    log_warn "Обнаружена ОС '${ID:-unknown}'. Скрипт рассчитан на Ubuntu 20/22/24 или Debian 11/12."
    ;;
esac

if ! command -v apt-get >/dev/null 2>&1; then
  log_err "Не найден apt-get. Поддерживаются только Debian/Ubuntu-совместимые системы."
  exit 1
fi

# Определяем, откуда брать исходники (текущий каталог, соседний каталог скрипта, --zip или --repo)
LOCAL_SOURCE=""
SCRIPT_PATH="${BASH_SOURCE[0]:-}"
if [[ -f "$PWD/package.json" && -f "$PWD/server.ts" ]]; then
  LOCAL_SOURCE="$PWD"
elif [[ -n "$SCRIPT_PATH" && -f "$SCRIPT_PATH" ]]; then
  CANDIDATE_ROOT="$(cd "$(dirname "$SCRIPT_PATH")/.." 2>/dev/null && pwd || true)"
  if [[ -n "$CANDIDATE_ROOT" && -f "$CANDIDATE_ROOT/package.json" && -f "$CANDIDATE_ROOT/server.ts" ]]; then
    LOCAL_SOURCE="$CANDIDATE_ROOT"
  fi
fi

if [[ -z "$LOCAL_SOURCE" && -z "$REPO_URL" && -z "$ZIP_URL" ]]; then
  if [[ -d "$APP_DIR/.git" ]]; then
    log_info "Обнаружен существующий репозиторий в $APP_DIR — выполняем обновление."
  else
    log_err "Не найдены файлы PlaceFest рядом со скриптом и не переданы --zip <URL> или --repo <URL>."
    echo "Передайте --zip https://github.com/<USER>/<REPO>/archive/refs/heads/main.zip"
    echo "или --repo https://github.com/<USER>/<REPO>.git"
    exit 1
  fi
fi

# Валидация базовых параметров
if [[ ! "$DB_NAME" =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ || ! "$DB_USER" =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ ]]; then
  log_err "Имя БД и пользователя PostgreSQL могут содержать только латинские буквы, цифры и '_'."
  exit 1
fi
if [[ ! "$APP_PORT" =~ ^[0-9]+$ || "$APP_PORT" -lt 1 || "$APP_PORT" -gt 65535 ]]; then
  log_err "Некорректный порт приложения: $APP_PORT"
  exit 1
fi

# 2. Проверка RAM и автоматический Swap (критично для VDS с 1 ГБ ОЗУ)
TOTAL_RAM_MB="$(free -m | awk '/^Mem:/{print $2}')"
ACTIVE_SWAP="$(swapon --show --noheadings 2>/dev/null || true)"
if [[ "${TOTAL_RAM_MB:-0}" -lt 2048 && -z "$ACTIVE_SWAP" && ! -f /swapfile ]]; then
  log_info "Обнаружено ${TOTAL_RAM_MB} МБ RAM — создаём swap 2 ГБ для стабильной сборки Vite..."
  fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  if ! grep -q '^/swapfile ' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
  log_ok "Swap 2 ГБ активирован."
fi

# 3. Установка системных пакетов и PostgreSQL
log_info "Обновляем индекс пакетов и устанавливаем зависимости (PostgreSQL, Nginx, Certbot, UFW)..."
apt-get update -qq
apt-get install -y -qq \
  sudo curl git unzip ca-certificates gnupg build-essential openssl rsync \
  postgresql postgresql-contrib nginx certbot python3-certbot-nginx ufw cron

# Если в шаблоне VDS по умолчанию крутится apache2 на порту 80 — освобождаем порт для Nginx
if systemctl is-active --quiet apache2 2>/dev/null; then
  log_info "Останавливаем предустановленный apache2 на порту 80..."
  systemctl disable --now apache2 >/dev/null 2>&1 || true
fi

# Установка Node.js 20 LTS при отсутствии или старой версии
NEED_NODE="false"
if ! command -v node >/dev/null 2>&1; then
  NEED_NODE="true"
else
  NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  if [[ "$NODE_MAJOR" -lt 20 ]]; then
    NEED_NODE="true"
  fi
fi

if [[ "$NEED_NODE" == "true" ]]; then
  log_info "Устанавливаем Node.js 20 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash - >/dev/null
  apt-get install -y -qq nodejs
fi
log_ok "Node.js $(node -v), npm $(npm -v)"

# 4. Запуск и настройка PostgreSQL
log_info "Запускаем и настраиваем PostgreSQL..."
systemctl enable --now postgresql

for _ in $(seq 1 20); do
  if runuser -u postgres -- pg_isready >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

# Системный пользователь создаётся до настройки БД, чтобы работала локальная peer-аутентификация без пароля в .env
mkdir -p "$APP_DIR"
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
fi

# Вспомогательная функция чтения ключа из существующего .env
read_existing_env() {
  local key="$1"
  local file="$APP_DIR/.env"
  if [[ -f "$file" ]]; then
    local line
    line="$(grep -E "^${key}=" "$file" | tail -n1 || true)"
    if [[ -n "$line" ]]; then
      line="${line#*=}"
      line="${line%\"}"
      line="${line#\"}"
      echo "$line"
    fi
  fi
}

USE_PEER_AUTH="false"
if [[ -z "$DB_PASS" && "$DB_USER" == "$APP_USER" ]]; then
  USE_PEER_AUTH="true"
fi

if [[ "$USE_PEER_AUTH" == "true" ]]; then
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 --set=db_user="$DB_USER" <<'SQL' >/dev/null
SELECT format('CREATE ROLE %I WITH LOGIN', :'db_user')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'db_user')\gexec
SELECT format('ALTER ROLE %I WITH LOGIN PASSWORD NULL', :'db_user')\gexec
SQL
else
  if [[ -z "$DB_PASS" ]]; then
    EXISTING_DB_PASS="$(read_existing_env PGPASSWORD)"
    DB_PASS="${EXISTING_DB_PASS:-$(openssl rand -hex 20)}"
  fi
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 --set=db_user="$DB_USER" --set=db_pass="$DB_PASS" <<'SQL' >/dev/null
SELECT format('CREATE ROLE %I WITH LOGIN PASSWORD %L', :'db_user', :'db_pass')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'db_user')\gexec
SELECT format('ALTER ROLE %I WITH LOGIN PASSWORD %L', :'db_user', :'db_pass')\gexec
SQL
fi

runuser -u postgres -- psql -v ON_ERROR_STOP=1 --set=db_name="$DB_NAME" --set=db_user="$DB_USER" <<'SQL' >/dev/null
SELECT format('CREATE DATABASE %I OWNER %I ENCODING ''UTF8''', :'db_name', :'db_user')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'db_name')\gexec
SELECT format('GRANT ALL PRIVILEGES ON DATABASE %I TO %I', :'db_name', :'db_user')\gexec
SQL

runuser -u postgres -- psql -v ON_ERROR_STOP=1 -d "$DB_NAME" --set=db_user="$DB_USER" <<'SQL' >/dev/null
SELECT format('GRANT ALL ON SCHEMA public TO %I', :'db_user')\gexec
SQL

if [[ "$USE_PEER_AUTH" == "true" ]]; then
  if ! runuser -u "$APP_USER" -- psql -h /var/run/postgresql -d "$DB_NAME" -c 'SELECT 1;' >/dev/null 2>&1; then
    HBA_FILE="$(runuser -u postgres -- psql -tAc 'SHOW hba_file;' | tr -d '[:space:]')"
    if [[ -n "$HBA_FILE" && -f "$HBA_FILE" ]]; then
      if ! grep -Eq "^local[[:space:]]+${DB_NAME}[[:space:]]+${DB_USER}[[:space:]]+peer" "$HBA_FILE"; then
        TMP_HBA="$(mktemp)"
        {
          echo "local   ${DB_NAME}   ${DB_USER}   peer"
          cat "$HBA_FILE"
        } > "$TMP_HBA"
        cat "$TMP_HBA" > "$HBA_FILE"
        rm -f "$TMP_HBA"
        systemctl reload postgresql
      fi
    fi
  fi
  runuser -u "$APP_USER" -- psql -h /var/run/postgresql -d "$DB_NAME" -c 'SELECT 1;' >/dev/null
  log_ok "PostgreSQL готов (локальный Unix-сокет peer auth без пароля в .env): база '$DB_NAME', роль '$DB_USER'."
else
  PGPASSWORD="$DB_PASS" psql -h 127.0.0.1 -U "$DB_USER" -d "$DB_NAME" -c 'SELECT 1;' >/dev/null
  log_ok "PostgreSQL готов: база '$DB_NAME', пользователь '$DB_USER'."
fi

EXISTING_JWT="$(read_existing_env JWT_SECRET)"
JWT_SECRET="${EXISTING_JWT:-$(openssl rand -hex 32)}"

# Код владельца портала никогда не хранится в .env в открытом виде — только scrypt-хеш
EXISTING_OWNER_HASH="$(read_existing_env PORTAL_OWNER_PASSCODE_HASH)"
LEGACY_OWNER_CODE="$(read_existing_env PORTAL_OWNER_PASSCODE)"
OWNER_PASSCODE=""
OWNER_PASSCODE_NEWLY_GENERATED="false"

hash_secret_scrypt() {
  node -e 'const c=require("crypto"),s=c.randomBytes(16).toString("hex"),h=c.scryptSync(process.argv[1],s,64).toString("hex");console.log(s+":"+h);' "$1"
}

if [[ -n "$EXISTING_OWNER_HASH" ]]; then
  OWNER_PASSCODE_HASH="$EXISTING_OWNER_HASH"
elif [[ -n "$LEGACY_OWNER_CODE" ]]; then
  OWNER_PASSCODE_HASH="$(hash_secret_scrypt "$LEGACY_OWNER_CODE")"
else
  OWNER_PASSCODE="$(openssl rand -hex 10)"
  OWNER_PASSCODE_HASH="$(hash_secret_scrypt "$OWNER_PASSCODE")"
  OWNER_PASSCODE_NEWLY_GENERATED="true"
fi

# 5. Размещение исходного кода и сборка
if [[ -n "$LOCAL_SOURCE" && "$LOCAL_SOURCE" != "$APP_DIR" ]]; then
  log_info "Копируем проект из $LOCAL_SOURCE в $APP_DIR (без промо-медиа и гайдов)..."
  rsync -a --delete \
    --exclude node_modules \
    --exclude .git \
    --exclude dist \
    --exclude .env \
    --exclude .placefest-deploy.conf \
    --exclude data \
    --exclude docs/media \
    --exclude 'docs/GUIDE_*.md' \
    --exclude sprinthost-deploy \
    "$LOCAL_SOURCE/" "$APP_DIR/"
elif [[ -n "$ZIP_URL" ]]; then
  log_info "Скачиваем ZIP-архив проекта: $ZIP_URL ..."
  TMP_ZIP="$(mktemp --suffix=.zip)"
  TMP_UNZIP="$(mktemp -d)"
  curl -fsSL "$ZIP_URL" -o "$TMP_ZIP"
  unzip -qo "$TMP_ZIP" -d "$TMP_UNZIP" \
    -x '*/docs/media/*' '*/docs/GUIDE_*.md' '*/sprinthost-deploy/*'
  rm -f "$TMP_ZIP"

  SOURCE_ROOT="$TMP_UNZIP"
  if [[ ! -f "$SOURCE_ROOT/package.json" ]]; then
    SUBDIR_MATCH="$(find "$TMP_UNZIP" -mindepth 1 -maxdepth 2 -name package.json -printf '%h\n' | head -n1 || true)"
    if [[ -n "$SUBDIR_MATCH" ]]; then
      SOURCE_ROOT="$SUBDIR_MATCH"
    fi
  fi
  if [[ ! -f "$SOURCE_ROOT/package.json" || ! -f "$SOURCE_ROOT/server.ts" ]]; then
    rm -rf "$TMP_UNZIP"
    log_err "В скачанном ZIP-архиве не найден проект PlaceFest (package.json / server.ts)."
    exit 1
  fi
  rsync -a --delete \
    --exclude .env \
    --exclude .placefest-deploy.conf \
    --exclude data \
    --exclude node_modules \
    --exclude .git \
    --exclude docs/media \
    --exclude 'docs/GUIDE_*.md' \
    --exclude sprinthost-deploy \
    "$SOURCE_ROOT/" "$APP_DIR/"
  rm -rf "$TMP_UNZIP"
elif [[ -n "$REPO_URL" ]]; then
  if [[ -d "$APP_DIR/.git" ]]; then
    log_info "Обновляем код в $APP_DIR из $REPO_URL ($BRANCH)..."
    git -C "$APP_DIR" sparse-checkout set --no-cone '/*' '!/docs/media/' '!/docs/GUIDE_*.md' '!/sprinthost-deploy/' >/dev/null 2>&1 || true
    git -C "$APP_DIR" fetch --all --prune
    git -C "$APP_DIR" checkout "$BRANCH"
    git -C "$APP_DIR" pull --ff-only origin "$BRANCH"
  else
    log_info "Клонируем $REPO_URL ($BRANCH) в $APP_DIR (без промо-медиа и гайдов)..."
    TMP_CLONE="$(mktemp -d)"
    git clone --branch "$BRANCH" --depth 1 "$REPO_URL" "$TMP_CLONE"
    rsync -a --delete \
      --exclude .env \
      --exclude .placefest-deploy.conf \
      --exclude data \
      --exclude node_modules \
      --exclude .git \
      --exclude docs/media \
      --exclude 'docs/GUIDE_*.md' \
      --exclude sprinthost-deploy \
      "$TMP_CLONE/" "$APP_DIR/"
    rm -rf "$TMP_CLONE"
  fi
fi

# Если запущено из git-каталога или повторно (например при смене домена), сохраняем прежние REPO_URL / ZIP_URL
if [[ -f "$APP_DIR/.placefest-deploy.conf" ]]; then
  EXISTING_CONF_REPO="$(grep -E '^REPO_URL=' "$APP_DIR/.placefest-deploy.conf" | tail -n1 | sed -E 's/^REPO_URL="?([^"]*)"?$/\1/' || true)"
  EXISTING_CONF_ZIP="$(grep -E '^ZIP_URL=' "$APP_DIR/.placefest-deploy.conf" | tail -n1 | sed -E 's/^ZIP_URL="?([^"]*)"?$/\1/' || true)"
  [[ -z "$REPO_URL" && -n "$EXISTING_CONF_REPO" ]] && REPO_URL="$EXISTING_CONF_REPO"
  [[ -z "$ZIP_URL" && -n "$EXISTING_CONF_ZIP" ]] && ZIP_URL="$EXISTING_CONF_ZIP"
fi
if [[ -z "$REPO_URL" && -n "$LOCAL_SOURCE" && -d "$LOCAL_SOURCE/.git" ]]; then
  REPO_URL="$(git -C "$LOCAL_SOURCE" remote get-url origin 2>/dev/null || true)"
fi
# Если передан стандартный GitHub archive ZIP без --repo, вычисляем также REPO_URL
if [[ -z "$REPO_URL" && "$ZIP_URL" =~ ^https://github\.com/([^/]+)/([^/]+)/archive/ ]]; then
  REPO_URL="https://github.com/${BASH_REMATCH[1]}/${BASH_REMATCH[2]}.git"
fi

cd "$APP_DIR"
log_info "Устанавливаем npm-зависимости и собираем клиентский бандл..."
if [[ -f package-lock.json ]]; then
  npm ci --no-audit --no-fund || npm ci --legacy-peer-deps --no-audit --no-fund
else
  npm install --no-audit --no-fund || npm install --legacy-peer-deps --no-audit --no-fund
fi
npm run build
log_ok "Фронтенд успешно собран в $APP_DIR/dist."

# 6. Определение публичного URL и запись .env
VDS_IP="$(curl -4 -fsSL --max-time 4 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}' || echo '127.0.0.1')"
if [[ -n "$DOMAIN" ]]; then
  if [[ "$ENABLE_SSL" == "true" ]]; then
    APP_URL="https://${DOMAIN}"
  else
    APP_URL="http://${DOMAIN}"
  fi
else
  APP_URL="http://${VDS_IP}"
fi

# Сохраняем SMTP-переменные, если они уже были настроены в .env
SMTP_HOST="$(read_existing_env SMTP_HOST)"
SMTP_PORT="$(read_existing_env SMTP_PORT)"
SMTP_SECURE="$(read_existing_env SMTP_SECURE)"
SMTP_USER="$(read_existing_env SMTP_USER)"
SMTP_PASS="$(read_existing_env SMTP_PASS)"
SMTP_FROM="$(read_existing_env SMTP_FROM)"

SMTP_PORT="${SMTP_PORT:-587}"
SMTP_SECURE="${SMTP_SECURE:-false}"
SMTP_FROM="${SMTP_FROM:-PlaceFest <noreply@${DOMAIN:-placefest.ru}>}"

if [[ "$USE_PEER_AUTH" == "true" ]]; then
  PG_HOST_VAL="/var/run/postgresql"
  PG_PASS_COMMENT="# Локальная peer-аутентификация PostgreSQL через Unix-сокет (пароль БД на диске не хранится)"
else
  PG_HOST_VAL="127.0.0.1"
  PG_PASS_COMMENT="PGPASSWORD=\"${DB_PASS}\""
fi

cat > "$APP_DIR/.env" <<EOF
# PlaceFest — конфигурация продакшена (сгенерировано scripts/install-vds.sh)
NODE_ENV="production"
PORT="${APP_PORT}"
APP_URL="${APP_URL}"
SETUP_REQUIRED="false"

PGHOST="${PG_HOST_VAL}"
PGPORT="5432"
PGDATABASE="${DB_NAME}"
PGUSER="${DB_USER}"
${PG_PASS_COMMENT}
PGSSL="false"

JWT_SECRET="${JWT_SECRET}"
PORTAL_OWNER_PASSCODE_HASH="${OWNER_PASSCODE_HASH}"
DISABLE_DEMO_SEED="$( [[ "$DEMO_SEED" == "true" ]] && echo "false" || echo "true" )"

SMTP_HOST="${SMTP_HOST}"
SMTP_PORT="${SMTP_PORT}"
SMTP_SECURE="${SMTP_SECURE}"
SMTP_USER="${SMTP_USER}"
SMTP_PASS="${SMTP_PASS}"
SMTP_FROM="${SMTP_FROM}"
EOF

# Конфигурация обновлений для placefest-update
cat > "$APP_DIR/.placefest-deploy.conf" <<EOF
APP_DIR="${APP_DIR}"
APP_USER="${APP_USER}"
SERVICE_NAME="${SERVICE_NAME}"
APP_PORT="${APP_PORT}"
DB_NAME="${DB_NAME}"
BRANCH="${BRANCH}"
REPO_URL="${REPO_URL}"
ZIP_URL="${ZIP_URL}"
EOF

chown -R "${APP_USER}:${APP_USER}" "$APP_DIR"
chmod 600 "$APP_DIR/.env" "$APP_DIR/.placefest-deploy.conf"

if [[ -f "$APP_DIR/scripts/update-vds.sh" ]]; then
  chmod +x "$APP_DIR/scripts/update-vds.sh"
  ln -sf "$APP_DIR/scripts/update-vds.sh" /usr/local/bin/placefest-update
fi

# 7. Настройка службы systemd
NODE_BIN="$(command -v node)"
log_info "Настраиваем systemd-сервис ${SERVICE_NAME}..."
cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<EOF
[Unit]
Description=PlaceFest Event Portal
After=network-online.target postgresql.service
Wants=network-online.target
Requires=postgresql.service

[Service]
Type=simple
User=${APP_USER}
Group=${APP_USER}
WorkingDirectory=${APP_DIR}
EnvironmentFile=${APP_DIR}/.env
Environment=NODE_ENV=production
ExecStart=${NODE_BIN} ${APP_DIR}/node_modules/tsx/dist/cli.mjs ${APP_DIR}/server.ts
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable "$SERVICE_NAME" >/dev/null
systemctl restart "$SERVICE_NAME"

# Ждём старта API и проверяем соединение с PostgreSQL
API_READY="false"
for _ in $(seq 1 25); do
  if STATUS_JSON="$(curl -fsS "http://127.0.0.1:${APP_PORT}/api/v1/setup/status" 2>/dev/null)"; then
    if echo "$STATUS_JSON" | grep -q '"driver":"postgres"'; then
      API_READY="true"
      break
    fi
  fi
  sleep 1
done

if [[ "$API_READY" != "true" ]]; then
  log_err "Сервер не ответил с активным PostgreSQL на порту ${APP_PORT}. Последние логи:"
  journalctl -u "$SERVICE_NAME" -n 40 --no-pager >&2 || true
  exit 1
fi
log_ok "Служба ${SERVICE_NAME} запущена и подключена к PostgreSQL."

# 8. Настройка Nginx (+ SSL при указании домена)
log_info "Настраиваем Nginx..."
if [[ -n "$DOMAIN" ]]; then
  # Добавляем www. только для корневых доменов (одна точка, например placefest.ru)
  DOT_COUNT="$(awk -F'.' '{print NF-1}' <<< "$DOMAIN")"
  if [[ "$DOT_COUNT" -eq 1 && "$DOMAIN" != www.* ]]; then
    SERVER_NAMES="${DOMAIN} www.${DOMAIN}"
    CERTBOT_ARGS=(-d "$DOMAIN" -d "www.${DOMAIN}")
  else
    SERVER_NAMES="${DOMAIN}"
    CERTBOT_ARGS=(-d "$DOMAIN")
  fi
  LISTEN_DIRECTIVE="listen 80;"
else
  SERVER_NAMES="_"
  LISTEN_DIRECTIVE="listen 80 default_server;"
fi

cat > "/etc/nginx/conf.d/${SERVICE_NAME}-hardening.conf" <<'EOF'
server_tokens off;

map $scheme $pf_hsts_header {
    https "max-age=31536000; includeSubDomains";
    default "";
}
EOF

mkdir -p /etc/nginx/snippets
cat > "/etc/nginx/snippets/${SERVICE_NAME}-security.conf" <<'EOF'
server_tokens off;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=(self), payment=(), usb=()" always;
add_header X-Permitted-Cross-Domain-Policies "none" always;
add_header Strict-Transport-Security $pf_hsts_header always;
add_header Content-Security-Policy "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self'; manifest-src 'self'; worker-src 'self' blob:" always;

location ~ /\.(?!well-known) {
    return 404;
}

location ~* \.(?:zip|tar|gz|tgz|bz2|xz|7z|rar|sql|sqlite|sqlite3|db|bak|old|orig|swp|tmp|log|env|ini|conf|config|yml|yaml|toml|pem|key|crt|p12|pfx|php|asp|aspx|jsp|py|rb|sh|bat|ps1|ts|tsx|map)$ {
    return 404;
}
EOF

cat > "/etc/nginx/sites-available/${SERVICE_NAME}" <<EOF
server {
    ${LISTEN_DIRECTIVE}
    server_name ${SERVER_NAMES};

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

    include snippets/${SERVICE_NAME}-security.conf;

    location / {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
        proxy_hide_header X-Powered-By;
        proxy_hide_header X-Content-Type-Options;
        proxy_hide_header X-Frame-Options;
        proxy_hide_header Referrer-Policy;
        proxy_hide_header Permissions-Policy;
        proxy_hide_header X-Permitted-Cross-Domain-Policies;
        proxy_hide_header Content-Security-Policy;
        proxy_hide_header Strict-Transport-Security;
    }
}
EOF

ln -sf "/etc/nginx/sites-available/${SERVICE_NAME}" "/etc/nginx/sites-enabled/${SERVICE_NAME}"
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable --now nginx
systemctl reload nginx
log_ok "Nginx настроен."

SSL_STATUS="не настраивался (доступ по HTTP: http://${VDS_IP})"
if [[ -n "$DOMAIN" && "$ENABLE_SSL" == "true" ]]; then
  log_info "Выпускаем бесплатный SSL-сертификат Let's Encrypt для ${SERVER_NAMES}..."
  EMAIL_ARG=(--register-unsafely-without-email)
  if [[ -n "$SSL_EMAIL" ]]; then
    EMAIL_ARG=(--email "$SSL_EMAIL")
  fi
  if certbot --nginx "${CERTBOT_ARGS[@]}" --non-interactive --agree-tos "${EMAIL_ARG[@]}" --redirect; then
    SSL_STATUS="включён HTTPS (${APP_URL})"
    log_ok "SSL-сертификат успешно установлен."
  else
    SSL_STATUS="ошибка выпуска (убедитесь, что A-запись домена смотрит на ${VDS_IP}, затем выполните: sudo certbot --nginx ${CERTBOT_ARGS[*]})"
    log_warn "Не удалось автоматически выпустить SSL — сайт пока доступен по http://${DOMAIN} и http://${VDS_IP}."
  fi
fi

# 9. Безопасная настройка UFW (чтобы не закрыть активную SSH-сессию)
if [[ "$ENABLE_FIREWALL" == "true" ]]; then
  log_info "Настраиваем фаервол UFW (SSH + HTTP + HTTPS)..."
  ufw allow 22/tcp >/dev/null || true
  ufw allow OpenSSH >/dev/null || true
  ufw allow 'Nginx Full' >/dev/null || true
  # Если SSH слушает нестандартный порт, открываем и его
  SSH_PORTS="$(ss -tlnp 2>/dev/null | awk '/sshd/ {print $4}' | sed -E 's/.*:([0-9]+)$/\1/' | sort -u || true)"
  for p in $SSH_PORTS; do
    if [[ "$p" =~ ^[0-9]+$ && "$p" != "22" ]]; then
      ufw allow "${p}/tcp" >/dev/null || true
    fi
  done
  ufw --force enable >/dev/null
  log_ok "Фаервол UFW активен."
fi

# 10. Ежедневное резервное копирование PostgreSQL (хранение 14 дней)
mkdir -p /var/backups/placefest
chown postgres:postgres /var/backups/placefest
cat > /etc/cron.d/placefest-backup <<EOF
0 3 * * * postgres pg_dump -F c ${DB_NAME} > /var/backups/placefest/${DB_NAME}_\$(date +\%F).dump && find /var/backups/placefest -name "*.dump" -mtime +14 -delete
EOF
chmod 644 /etc/cron.d/placefest-backup

echo ""
echo -e "${BOLD}${GREEN}======================================================================${NC}"
echo -e "${BOLD}${GREEN}  PlaceFest успешно развёрнут и запущен на VDS!${NC}"
echo -e "${BOLD}${GREEN}======================================================================${NC}"
echo -e "  Адрес портала:        ${BOLD}${APP_URL}${NC} (IP: http://${VDS_IP})"
echo -e "  HTTPS / SSL:          ${SSL_STATUS}"
echo -e "  База данных:          PostgreSQL (${DB_NAME}, роль ${DB_USER})"
echo -e "  Файл настроек (.env): ${APP_DIR}/.env (открытых паролей нет)"
echo -e "  Бэкапы БД (03:00):    /var/backups/placefest/"
echo ""
if [[ "$OWNER_PASSCODE_NEWLY_GENERATED" == "true" ]]; then
  echo -e "  ${BOLD}${YELLOW}Одноразовый код владельца портала (сохранён в виде scrypt-хеша):${NC}"
  echo -e "  ${BOLD}${OWNER_PASSCODE}${NC}"
  echo -e "  (Сохраните его сейчас: в .env записан только хеш PORTAL_OWNER_PASSCODE_HASH)"
  echo ""
fi
echo -e "  Обновление с GitHub одной командой (без потери данных):"
echo -e "    ${BOLD}sudo placefest-update${NC}"
echo ""
echo -e "  Полезные команды в консоли:"
echo -e "    systemctl status ${SERVICE_NAME}     # статус сервера"
echo -e "    journalctl -u ${SERVICE_NAME} -f     # живые логи"
echo -e "    systemctl restart ${SERVICE_NAME}    # перезапуск после правки .env"
echo -e "${BOLD}${GREEN}======================================================================${NC}"
