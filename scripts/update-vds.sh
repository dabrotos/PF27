#!/usr/bin/env bash
# ==============================================================================
# PlaceFest — Обновление прод-сервера из GitHub одной командой без потери данных
# Сохраняет PostgreSQL, .env, загруженные данные (data/) и текущую конфигурацию.
# Перед обновлением автоматически создаёт резервную копию БД (pg_dump).
# ==============================================================================
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m'

log_info()  { echo -e "${BLUE}[PlaceFest Update]${NC} $*"; }
log_ok()    { echo -e "${GREEN}[OK]${NC} $*"; }
log_warn()  { echo -e "${YELLOW}[ВНИМАНИЕ]${NC} $*"; }
log_err()   { echo -e "${RED}[ОШИБКА]${NC} $*" >&2; }

APP_DIR="/var/www/placefest"
REPO_URL=""
ZIP_URL=""
BRANCH=""
NO_BACKUP="false"

usage() {
  cat <<'USAGE'
Использование:
  sudo placefest-update [ПАРАМЕТРЫ]
  (или: sudo bash /var/www/placefest/scripts/update-vds.sh [ПАРАМЕТРЫ])

Параметры (опционально — по умолчанию берутся из .placefest-deploy.conf):
  --dir <PATH>       Каталог установленного приложения (по умолчанию: /var/www/placefest)
  --repo <URL>       URL Git-репозитория (https://github.com/<USER>/<REPO>.git)
  --zip <URL>        URL ZIP-архива GitHub (https://github.com/<USER>/<REPO>/archive/refs/heads/main.zip)
  --branch <NAME>    Ветка Git (по умолчанию из конфига или main)
  --no-backup        Пропустить pre-update pg_dump (не рекомендуется)
  -h, --help         Показать эту справку
USAGE
}

CLI_REPO=""
CLI_ZIP=""
CLI_BRANCH=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dir)       APP_DIR="${2:-/var/www/placefest}"; shift 2 ;;
    --repo)      CLI_REPO="${2:-}"; shift 2 ;;
    --zip)       CLI_ZIP="${2:-}"; shift 2 ;;
    --branch)    CLI_BRANCH="${2:-}"; shift 2 ;;
    --no-backup) NO_BACKUP="true"; shift ;;
    -h|--help)   usage; exit 0 ;;
    *)
      log_err "Неизвестный параметр: $1"
      usage
      exit 1
      ;;
  esac
done

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
  log_err "Запустите обновление с правами root (например: sudo placefest-update)."
  exit 1
fi

if [[ ! -d "$APP_DIR" || ! -f "$APP_DIR/.env" ]]; then
  log_err "Установленный PlaceFest не найден в $APP_DIR (отсутствует .env). Сначала выполните установку через install-vds.sh."
  exit 1
fi

DEPLOY_CONF="$APP_DIR/.placefest-deploy.conf"
APP_USER="placefest"
SERVICE_NAME="placefest"
APP_PORT="3000"
DB_NAME="placefest"
BRANCH="main"

if [[ -f "$DEPLOY_CONF" ]]; then
  # shellcheck source=/dev/null
  source "$DEPLOY_CONF"
fi

# Читаем порт и имя БД из .env, если нужно
read_env_val() {
  local key="$1"
  local line
  line="$(grep -E "^${key}=" "$APP_DIR/.env" | tail -n1 || true)"
  if [[ -n "$line" ]]; then
    line="${line#*=}"
    line="${line%\"}"
    line="${line#\"}"
    echo "$line"
  fi
}

ENV_PORT="$(read_env_val PORT)"
ENV_DB="$(read_env_val PGDATABASE)"
APP_PORT="${ENV_PORT:-$APP_PORT}"
DB_NAME="${ENV_DB:-$DB_NAME}"

[[ -n "$CLI_REPO" ]] && REPO_URL="$CLI_REPO"
[[ -n "$CLI_ZIP" ]] && ZIP_URL="$CLI_ZIP"
[[ -n "$CLI_BRANCH" ]] && BRANCH="$CLI_BRANCH"

# Если локально есть git-репозиторий без сохранённого REPO_URL, берем origin
if [[ -z "$REPO_URL" && -d "$APP_DIR/.git" ]]; then
  REPO_URL="$(git -C "$APP_DIR" remote get-url origin 2>/dev/null || true)"
fi

if [[ -z "$CLI_ZIP" && -z "$CLI_REPO" && -z "$ZIP_URL" && -z "$REPO_URL" ]]; then
  log_err "Не задан источник обновлений (GitHub URL или ZIP URL)."
  echo "Укажите источник один раз — далее он запомнится автоматически:"
  echo "  sudo placefest-update --repo https://github.com/<USER>/<REPO>.git"
  echo "  или"
  echo "  sudo placefest-update --zip https://github.com/<USER>/<REPO>/archive/refs/heads/main.zip"
  exit 1
fi

# 1. Гарантируем сохранение .env
ENV_BACKUP="$(mktemp)"
chmod 600 "$ENV_BACKUP"
cp -p "$APP_DIR/.env" "$ENV_BACKUP"
trap 'rm -f "$ENV_BACKUP"' EXIT

# 2. Резервная копия PostgreSQL перед обновлением
BACKUP_FILE=""
if [[ "$NO_BACKUP" != "true" ]]; then
  mkdir -p /var/backups/placefest
  chown postgres:postgres /var/backups/placefest
  BACKUP_FILE="/var/backups/placefest/${DB_NAME}_pre_update_$(date +%F_%H-%M-%S).dump"
  log_info "Создаём резервную копию БД PostgreSQL (${DB_NAME}) перед обновлением..."
  runuser -u postgres -- pg_dump -F c "$DB_NAME" > "$BACKUP_FILE"
  log_ok "Резервная копия сохранена: $BACKUP_FILE"
fi

# 3. Загрузка свежей версии из GitHub во временный каталог и безопасная синхронизация
SYNC_FROM_ZIP="false"
if [[ -n "$CLI_ZIP" ]]; then
  SYNC_FROM_ZIP="true"
elif [[ -n "$CLI_REPO" ]]; then
  SYNC_FROM_ZIP="false"
elif [[ -n "$REPO_URL" ]]; then
  SYNC_FROM_ZIP="false"
elif [[ -n "$ZIP_URL" ]]; then
  SYNC_FROM_ZIP="true"
fi

if [[ "$SYNC_FROM_ZIP" == "false" && -n "$REPO_URL" ]]; then
  if [[ -d "$APP_DIR/.git" ]]; then
    log_info "Загружаем изменения из Git ($REPO_URL, ветка $BRANCH)..."
    git -C "$APP_DIR" remote set-url origin "$REPO_URL" >/dev/null 2>&1 || true
    git -C "$APP_DIR" sparse-checkout set --no-cone '/*' '!/docs/media/' '!/docs/GUIDE_*.md' '!/sprinthost-deploy/' >/dev/null 2>&1 || true
    git -C "$APP_DIR" fetch --all --prune
    git -C "$APP_DIR" checkout "$BRANCH"
    git -C "$APP_DIR" pull --ff-only origin "$BRANCH"
  else
    log_info "Загружаем свежую копию из Git ($REPO_URL, ветка $BRANCH)..."
    TMP_SRC="$(mktemp -d)"
    git clone --branch "$BRANCH" --depth 1 "$REPO_URL" "$TMP_SRC"
    if [[ ! -f "$TMP_SRC/package.json" || ! -f "$TMP_SRC/server.ts" ]]; then
      rm -rf "$TMP_SRC"
      log_err "В скачанном репозитории отсутствуют package.json или server.ts."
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
      "$TMP_SRC/" "$APP_DIR/"
    rm -rf "$TMP_SRC"
  fi
else
  if ! command -v unzip >/dev/null 2>&1; then
    apt-get update -qq && apt-get install -y -qq unzip
  fi
  log_info "Скачиваем ZIP-архив обновления: $ZIP_URL ..."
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
fi

# Восстанавливаем .env если вдруг что-то затронуло его и обновляем конфиг деплоя
if [[ ! -s "$APP_DIR/.env" ]]; then
  cp -p "$ENV_BACKUP" "$APP_DIR/.env"
fi

cat > "$DEPLOY_CONF" <<EOF
APP_DIR="${APP_DIR}"
APP_USER="${APP_USER}"
SERVICE_NAME="${SERVICE_NAME}"
APP_PORT="${APP_PORT}"
DB_NAME="${DB_NAME}"
BRANCH="${BRANCH}"
REPO_URL="${REPO_URL}"
ZIP_URL="${ZIP_URL}"
EOF
chmod 600 "$DEPLOY_CONF"

# 4. Установка зависимостей и пересборка бандла
cd "$APP_DIR"
log_info "Обновляем npm-зависимости и собираем клиентский бандл..."
if [[ -f package-lock.json ]]; then
  npm ci --no-audit --no-fund || npm ci --legacy-peer-deps --no-audit --no-fund
else
  npm install --no-audit --no-fund || npm install --legacy-peer-deps --no-audit --no-fund
fi
npm run build

chown -R "${APP_USER}:${APP_USER}" "$APP_DIR"
chmod 600 "$APP_DIR/.env" "$DEPLOY_CONF"

if [[ -f "$APP_DIR/scripts/update-vds.sh" ]]; then
  chmod +x "$APP_DIR/scripts/update-vds.sh"
  ln -sf "$APP_DIR/scripts/update-vds.sh" /usr/local/bin/placefest-update
fi

# 4.5. Обновление защитных заголовков и блокировки скрытых/бэкап-файлов в Nginx (сохраняя SSL)
if command -v nginx >/dev/null 2>&1 && [[ -d /etc/nginx/sites-available ]]; then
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

  NGINX_SITE="/etc/nginx/sites-available/${SERVICE_NAME}"
  if [[ -f "$NGINX_SITE" ]]; then
    NGINX_BAK="$(mktemp)"
    cp -p "$NGINX_SITE" "$NGINX_BAK"
    node -e '
      const fs = require("fs");
      const file = process.argv[1];
      const svc = process.argv[2];
      let text = fs.readFileSync(file, "utf8");
      const incLine = `include snippets/${svc}-security.conf;`;
      text = text.replace(/^[ \t]*add_header\s+(?:X-Content-Type-Options|X-Frame-Options|Referrer-Policy)\b[^\n]*\n?/gm, "");
      if (!text.includes(incLine)) {
        text = text.replace(/([ \t]*)location\s+\/\s*\{/, `$1${incLine}\n\n$1location / {`);
      }
      const hideHeaders = [
        "X-Powered-By",
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "X-Permitted-Cross-Domain-Policies",
        "Content-Security-Policy",
        "Strict-Transport-Security",
      ];
      const missingHides = hideHeaders
        .filter((h) => !new RegExp(`proxy_hide_header\\s+${h}\\b`, "i").test(text))
        .map((h) => `        proxy_hide_header ${h};`)
        .join("\n");
      if (missingHides) {
        text = text.replace(/([ \t]*proxy_read_timeout[^\n]*\n)/, `$1${missingHides}\n`);
      }
      fs.writeFileSync(file, text, "utf8");
    ' "$NGINX_SITE" "$SERVICE_NAME"

    if nginx -t >/dev/null 2>&1; then
      systemctl reload nginx || true
      log_ok "Защитные заголовки и правила Nginx обновлены."
    else
      cp -p "$NGINX_BAK" "$NGINX_SITE"
      log_warn "Не удалось применить конфиг Nginx — восстановлен прежний конфиг."
    fi
    rm -f "$NGINX_BAK"
  fi
fi

# 5. Перезапуск службы и проверка работы PostgreSQL
log_info "Перезапускаем сервис ${SERVICE_NAME}..."
systemctl restart "$SERVICE_NAME"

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
  log_err "После обновления сервер не ответил с активным PostgreSQL. Последние логи:"
  journalctl -u "$SERVICE_NAME" -n 40 --no-pager >&2 || true
  if [[ -n "$BACKUP_FILE" ]]; then
    log_warn "Бэкап БД перед обновлением сохранён в: $BACKUP_FILE"
  fi
  exit 1
fi

echo ""
echo -e "${BOLD}${GREEN}======================================================================${NC}"
echo -e "${BOLD}${GREEN}  PlaceFest успешно обновлён без потери данных!${NC}"
echo -e "${BOLD}${GREEN}======================================================================${NC}"
echo -e "  База данных PostgreSQL: сохранена (${DB_NAME})"
echo -e "  Настройки (.env):       сохранены"
if [[ -n "$BACKUP_FILE" ]]; then
  echo -e "  Снимок БД до апдейта:   ${BACKUP_FILE}"
fi
echo -e "  Служба ${SERVICE_NAME}: active (http://127.0.0.1:${APP_PORT})"
echo -e "${BOLD}${GREEN}======================================================================${NC}"
