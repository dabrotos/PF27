# Журнал изменений (CHANGELOG)

> Отдельный файл истории доработок для Git (не используется в production-сборке).
> При каждом новом изменении добавляется запись сверху.

---

## 2026-12-28

### 25. Двусторонний Docker-ретранслятор для Telegram Bot API
- Создан готовый пакет развёртывания `deploy/telegram-relay/` (`server.mjs`, `Dockerfile`, `docker-compose.yml`, `.env.example`, `nginx.conf.example`, `README.md`) на `node:22-alpine` без внешних зависимостей:
  - исходящие запросы `/bot<TOKEN>/<method>` проксируются к `api.telegram.org` только с IP из `ALLOWED_CLIENT_IPS` (по умолчанию указан прод `195.208.92.160`) и с проверкой заголовка `X-Relay-Secret` через `crypto.timingSafeEqual` (fail-closed при пустых настройках); токен бота не логируется;
  - входящие webhook-запросы `POST /webhook/telegram` пересылаются на `PROD_WEBHOOK_URL` с сохранением `X-Telegram-Bot-Api-Secret-Token` (и опциональной проверкой на самом ретрансляторе);
  - в `nginx.conf.example` отключён `access_log` на `location ^~ /bot`, чтобы токен не попадал в логи Nginx; контейнер работает без root, с `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true` и лимитом `128m`.
- В `server/messengers.ts` все вызовы Telegram Bot API (`getMe`, `sendMessage`, `setWebhook`, `getWebhookInfo`, `getUpdates`) переведены на настраиваемый `TELEGRAM_API_BASE_URL` (строгая валидация HTTPS/loopback), добавлена отправка `X-Relay-Secret` только на адрес ретранслятора (никогда на `api.telegram.org`), поддержка `TELEGRAM_WEBHOOK_PUBLIC_URL` в `syncMessengerWebhooks` и таймауты `10s` для `sendMessage`/`setWebhook`.
- В `server/routes.ts`, `.env.example`, `src/i18n/translations.ts` и карточке Telegram в `src/components/CabinetView.tsx` добавлены опциональные поля `URL ретранслятора Bot API`, `Секрет ретранслятора X-Relay-Secret` и `Webhook URL через ретранслятор`.

## 2026-12-26

### 24. Защита форм входа, регистрации и сброса пароля от зависаний
- `server/routes.ts`: отправка писем при регистрации (`POST /api/v1/auth/register`) и сбросе пароля (`POST /api/v1/auth/password-reset`) переведена в фоновый режим, чтобы медленный или недоступный SMTP/IMAP больше не блокировал ответ формы (и не раскрывал наличие аккаунта по времени ответа); в `queueEmailNotification` добавлено фоновое обновление статуса `imap_saved`.
- `server/mailer.ts`: для Nodemailer добавлены `socketTimeout: 10s` и `dnsTimeout: 5s` (раньше дефолтный `socketTimeout` составлял 10 минут); для Brevo/Resend добавлен `AbortSignal.timeout(10s)`; выход из IMAP (`client.logout`) ограничен 2.5с; сохранение копии в «Отправленные» выполняется асинхронно (кроме диагностического теста владельца с `awaitImap: true`).
- `src/lib/api.ts`: добавлен таймаут `AbortController` по умолчанию (`25s`, настраиваемый через `timeoutMs`) с локализованной ошибкой `REQUEST_TIMEOUT`, чтобы формы не крутились бесконечно при обрыве связи или перезапуске сервера.
- `src/components/AuthModal.tsx`: сброс `loading` при повторном открытии модального окна, защита от повторной отправки при активном запросе и короткий таймаут (`6s`) для `POST /api/v1/auth/check-email`.

### 23. Переключатель показа/скрытия пароля во всех формах ввода
- В базовый компонент `Input` (`src/components/ui/input.tsx`) добавлена встроенная кнопка-глазик (`Eye` / `EyeOff`) для всех полей с `type="password"` (вход, регистрация, восстановление и смена пароля, код владельца, токены/пароли интеграций, модалки 2FA, заявки и создания пользователей).

### 22. Полноценные Web Push-уведомления в PWA и тест пушей в кабинете владельца
- Установлены `web-push` и `@types/web-push`; создан модуль `server/webPush.ts` (автогенерация VAPID-ключей в `portal_config` с приоритетом переменных `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT` из `.env`, строгая проверка HTTPS-endpoint с защитой от внутренних/приватных адресов, автоочистка истёкших подписок `404`/`410`).
- В `server/db.ts` (PostgreSQL и SQLite) добавлена таблица `web_push_subscriptions` и индекс `idx_web_push_user`.
- В `server/messengers.ts` отправка Web Push подключена в `dispatchEventPushToUser` наравне с Telegram/MAX/VK (работает даже если мессенджеры не привязаны).
- В `server/routes.ts` добавлены маршруты `/api/v1/push/vapid-public-key`, `/api/v1/users/me/push-subscriptions`, `POST/DELETE /api/v1/push/subscribe`, `POST /api/v1/push/test` (с лимитом частоты), а также защищённые маршруты владельца `/api/v1/admin/integrations/test-push`, `/api/v1/admin/integrations/push/logs`, `/api/v1/admin/integrations/push/regenerate-keys` и статистика `webPush` в `/api/v1/admin/integrations/status`.
- `vite.config.ts` переведён на `strategies: 'injectManifest'` с кастомным `src/sw.ts` (без лишних runtime-зависимостей Workbox): сохранены прекэш, офлайн-страница и `NetworkFirst`/`CacheFirst`, добавлены обработчики `push` и `notificationclick`; иконки манифеста переведены на раздельные `pwa-192x192.png`, `pwa-512x512.png` и `pwa-maskable-512x512.png`.
- В `src/components/CabinetView.tsx` добавлены: блок включения/отключения и самопроверки Web Push для каждого пользователя (с подсказкой для iOS вне standalone PWA) и третья вкладка **«Web Push»** в панели интеграций владельца портала (счётчики подписок, пересоздание VAPID-ключей, тестовая отправка на «Мои устройства» / по email / «Все подписчики» с кастомным заголовком/текстом и журнал отправок).

### 21. Кнопка установки PWA в виджете «Быстрые ссылки» и задача по Web Push в бэклоге
- В `src/components/PWAControls.tsx` добавлен вариант `variant="tile"` для `PWAInstallButton` в стиле строк виджета «Быстрые ссылки»: на Android/Chrome с `beforeinstallprompt` запускает системную установку, на iOS/iPadOS открывает инструкцию Safari, а в остальных браузерах и предпросмотре (пока приложение не запущено как standalone) показывает краткую пошаговую инструкцию для Android, iOS и десктопа.
- В `src/hooks/usePWAInstall.ts` добавлено определение iPadOS в десктопном режиме (`MacIntel` + `maxTouchPoints > 1`), а в `src/i18n/translations.ts` — RU/EN-тексты инструкции.
- В `src/components/CatalogView.tsx` кнопка установки размещена в карточке «Быстрые ссылки» сразу под «Личный кабинет» (резервная кнопка в футере сохранена).
- В `todo.md` добавлена задача по внедрению Web Push-уведомлений в PWA.

## 2026-12-20

### 20. Исправлена ошибка сборки `react-is` в GitHub Actions
- Добавлена явная зависимость `react-is` в `package.json` (required peer dependency пакета `recharts`). При чистой установке `npm install --legacy-peer-deps` в GitHub Actions (Android и iOS) Vite/Rolldown не мог найти `react-is` при сборке `recharts/es6/util/ReactUtils.js`.

### 19. Автоматическая сборка APK и IPA в отдельную ветку `mobile-releases`
- В `.github/workflows/mobile-builds.yml` добавлен автоматический запуск на `push` в `main`/`master` (кроме изменений в `**/*.md` и `sprinthost-deploy/**`), включена отмена устаревших параллельных сборок (`concurrency`), а параметр `commit_to_branch` теперь по умолчанию `true`.
- Добавлена поддержка опциональных переменных репозитория `MOBILE_SERVER_URL` и `MOBILE_API_BASE_URL` для автоматических сборок; публикация в `mobile-releases` сохраняет историю коммитов без `force-push` и никогда не затрагивает `main`/прод.
- Обновлена инструкция `mobile-builds/README.md`.

### 18. Нативные проекты Android и iOS (Capacitor) и отдельная сборка APK/IPA
- Подключён **Capacitor 7** (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios`), создан `capacitor.config.json` (`ru.placefest.app`, `PlaceFest`) и обёртка `scripts/cap-sync.mjs` (поддерживает `CAPACITOR_SERVER_URL`).
- Сгенерированы полноценные нативные проекты в папках `android/` и `ios/` и синхронизированы с чистой веб-сборкой `dist/`.
- В `src/lib/api.ts` добавлена опциональная поддержка `VITE_API_BASE_URL` (на вебе остаётся относительный `/api/v1`).
- Добавлен GitHub Actions workflow `.github/workflows/mobile-builds.yml` для сборки `PlaceFest-android.apk` (Ubuntu + JDK 21) и `PlaceFest-ios-unsigned.ipa` (macOS + Xcode) в артефакты/релизы или отдельную ветку `mobile-releases`.
- Создана документация `mobile-builds/README.md`, в `tsconfig.json` исключены `android/`, `ios/`, `mobile-builds/`, `sprinthost-deploy/`, а в `.gitignore` добавлены `*.apk` и `*.ipa`. Папки мобильной сборки не попадают в `dist/` и `sprinthost-deploy/`.

### 17. Убрана иконка `logo.png` из шапки HTML-писем
- В `server/mailer.ts` удалено встраивание `logo.png` (CID-вложение и `<img>` в шапке писем) — в тёмной шапке осталась только двухцветная надпись `PlaceFest`.

### 16. Удалён BIMI-логотип (`public/bimi-logo.svg`)
- Удалён файл `public/bimi-logo.svg` (ссылок на него в коде почтовой отправки не было).

### 15. Двухцветный логотип «PlaceFest» в письмах
- В `server/mailer.ts` в шапке HTML-писем надпись **PlaceFest** оформлена в стиле сайта на тёмном фоне: `Place` — белым (`#ffffff`), `Fest` — фирменным рыжим (`#ff6e1a`).

### 14. Проверка существования аккаунта при «Забыли пароль», скрытие заголовка входа и центрирование вкладок
- Добавлен ограниченный по частоте эндпоинт `POST /api/v1/auth/check-email` (`server/routes.ts`, лимит 15 проверок/мин на IP).
- В `src/components/AuthModal.tsx` при нажатии «Забыли пароль?» (и при отправке email на шаге 1 сброса) проверяется существование аккаунта: если email не зарегистрирован, открывается вкладка «Регистрация» с подставленным email и подсказкой.
- Визуально скрыт заголовок «Единый вход на портал» на вкладке входа (`sr-only` для доступности), вкладки «Вход» / «Регистрация» отцентрованы и равномерно распределены по ширине панели (`justify-center` + `flex-1`).

### 13. Условное отображение вкладки «Забыли пароль» в форме авторизации
- В `src/components/AuthModal.tsx` вкладка «Забыли пароль» скрыта по умолчанию (отображаются только «Вход» и «Регистрация») и появляется только после нажатия кнопки «Забыли пароль?» на вкладке входа (или кнопки восстановления при блокировке), с переносом уже введённого email. При возврате на «Вход»/«Регистрация», успешном сбросе пароля или повторном открытии окна вкладка снова скрывается.

### 12. Исключение вложений чата (`public/assets/aistudio`) из прод-сборки и Git
- В `vite.config.ts` добавлены `workbox.globIgnores: ['**/assets/aistudio/**']` и плагин `exclude-chat-attachments`, который удаляет `dist/assets/aistudio` после сборки (вложения из чата больше не попадают ни в `dist/`, ни в кэш Service Worker).
- В `scripts/prepare-sprinthost.mjs` добавлен фильтр, пропускающий `/assets/aistudio` при сборке архива для Sprinthost.
- В `.gitignore` добавлена папка `public/assets/aistudio/`.

### 11. Иконка PWA в письмах и BIMI-логотип отправителя
- В `server/mailer.ts` в шапку HTML-писем добавлена иконка PWA (`/logo.png`) рядом с названием PlaceFest: для SMTP (и копии в «Отправленные» по IMAP) она встраивается inline через CID-вложение, а для Brevo/Resend подставляется публичный URL `APP_URL/logo.png`.
- Добавлен файл `public/bimi-logo.svg` в формате SVG Tiny PS, повторяющий иконку PWA, для настройки аватара отправителя через DNS-запись BIMI.

### 10. Контроль отправленных писем (IMAP «Отправленные», BCC, журнал) и 6-значный код + ссылка подтверждения email
- **Сохранение писем в «Отправленные» на хостинге (`server/mailer.ts`, `.env.example`, `server/routes.ts`, `src/components/CabinetView.tsx`)**:
  - подключён `imapflow` для автоматического копирования каждого отправленного MIME-письма в папку `\Sent` («Отправленные») через `IMAP APPEND` (при пустых полях автоматически используются `imap.<домен>`, логин и пароль из настроек SMTP);
  - добавлена опциональная скрытая копия всех писем (`SMTP_ARCHIVE_BCC`) для SMTP, Brevo и Resend;
  - в таблицу `notifications` (PostgreSQL и SQLite + миграции) добавлены поля `delivery_status`, `delivery_provider`, `delivery_error`, `imap_saved`;
  - добавлен защищённый эндпоинт `GET /api/v1/admin/integrations/email/logs` (только для владельца, без текста писем и кодов подтверждения) и таблица «Журнал исходящих писем» в настройках почты владельца.
- **Подтверждение email 6-значным цифровым кодом и ссылкой (`server/db.ts`, `server/mailer.ts`, `server/routes.ts`, `src/App.tsx`, `src/components/CabinetView.tsx`, `src/i18n/translations.ts`)**:
  - при регистрации и авторегистрации гостя генерируется 6-значный цифровой код (срок 24 ч, лимит 5 попыток, constant-time проверка) и одноразовая ссылка подтверждения (токен хранится только в виде SHA-256 хеша `verification_link_hash`);
  - HTML-шаблон писем безопасно отображает кликабельную кнопку-ссылку подтверждения (`actionUrl`) и автоматически делает URL кликабельными;
  - добавлены маршруты `POST /api/v1/auth/verify-email/link` и `POST /api/v1/auth/verify-email/resend` (кулдаун 45 сек);
  - в `App.tsx` добавлена обработка `?verify_email=...` / `/verify-email?token=...` с очисткой токена из URL и модалкой результата;
  - в `CabinetView.tsx` поле ввода кода ограничено 6 цифрами (`inputMode="numeric"`) и добавлена кнопка повторной отправки с таймером.

## 2026-12-15

### 9. Границы модального окна заявки между хэддером и футером
- В `src/components/ui/dialog.tsx` обёртка модальных окон выровнена по отступам `--app-top-inset` (верхняя грань хэддера) и `--app-bottom-inset` (нижняя грань футера) с ограничением высоты `max-h-full`.
- В `src/components/ApplicationModal.tsx` форма подачи заявки на мобильных устройствах и в PWA занимает область от верхней грани хэддера до нижней грани футера (`max-md:h-full`) с обычной прокруткой всего содержимого внутри окна (без закрепления шапки и нижней панели кнопок).

### 8. Кликабельные карточки мероприятий и аудит/усиление безопасности платформы
- **Кликабельные карточки событий (`src/components/CatalogView.tsx`)**: вся карточка мероприятия в ленте каталога и верхний баннер-анонс теперь открывают страницу мероприятия при нажатии на любую область карточки (обложка, заголовок, описание, метаданные), с поддержкой клавиатуры (`Enter`/`Space`) и сохранением независимой работы вложенных кнопок («Открыть и подать», «Таблица»).
- **Защита от ReDoS и строгая валидация форм (`server/validation.ts`, `server/routes.ts`)**: добавлена проверка пользовательских регулярных выражений `isSafeRegexPattern` (запрет вложенных квантификаторов и длинных паттернов), лимит длины полей (5000 символов) и строгая проверка допустимых форматов событий (`format`) и типов полей формы.
- **Усиление контроля доступа и границ ввода (`server/routes.ts`, `server.ts`, `server/messengers.ts`, `src/lib/exportUtils.ts`)**:
  - скрытые/неопубликованные мероприятия теперь защищены и в `GET /api/v1/events/:id/teams/lookup`;
  - добавлена проверка диапазона координат и длины названий в `/dictionaries/cities/resolve` и `/widgets/live`, а также лимиты вытеснения для кэшей в памяти (`responseCache`, `citySearchCache`, `weatherCache`);
  - в `GET /api/v1/geo/locale` добавлена валидация IP-адресов (`net.isIP`), в `POST /api/v1/auth/verify-email` — constant-time сравнение `safeTimingEquals`, а в `/.well-known/security.txt` — строгая проверка заголовка Host;
  - усилена защита CSV-экспорта от инъекции формул с ведущими пробелами;
  - на продакшене вебхуки Telegram/MAX/VK требуют секретный токен (при синхронизации вебхуков из кабинета владельца секреты генерируются автоматически).
- **Отчёт аудита**: оформлен отчёт `# Security Summary` и `## PoC Verification` в `walkthrough.md` с прогоном автотестов против локального сервера.

### 7. Повторное опускание хэддера на мобильных устройствах и в PWA
- Сдвинут `--app-top-inset` ещё ниже ровно на величину предыдущего шага (`src/index.css`):
  - для мобильного браузера (`< 768px`): `max(1.75rem, calc(env(safe-area-inset-top) + 1.5rem))`;
  - для мобильного/планшетного PWA (`display-mode: standalone`): `max(4.5rem, calc(env(safe-area-inset-top) + 1.5rem))`.
- Синхронизирован `DEV_CONTEXT.md` и заведён этот журнал `CHANGELOG.md` для отслеживания изменений в Git.

### 6. Первый шаг опускания хэддера из зоны размытия iPhone
- Увеличен `--app-top-inset` для мобильной и standalone PWA-версий (`src/index.css`), чтобы верхняя панель выходила из верхней зоны размытия iOS; десктоп (`>= 768px`) остался без изменений.

### 5. Полноэкранный PWA на iPhone, выравнивание на десктопе и чистые углы карточек
- Возвращён естественный полноэкранный поток `min-h-screen` и скролл окна (`src/App.tsx`, `src/index.css`) — убрана тёмная полоса внизу в iOS PWA и восстановлено полноэкранное отображение от края до края.
- Добавлен дублированный живой `MeshBackdrop` с маской `.chrome-backdrop-veil` (`z-30`): прокручиваемый контент плавно скрывается за хэддером и мобильным футером без чёрных/сплошных полос и с сохранением прозрачности.
- Исправлено смещение контента и футера влево относительно хэддера на десктопе за счёт симметричного `scrollbar-gutter: stable both-edges` и тонкой полосы прокрутки.
- Убраны прямоугольные артефакты по углам скруглённых карточек на iOS Safari: удалены `content-visibility: auto` у `.feed-card-item` и `will-change: transform` у `.liquid-glass-hover`, добавлен `isolate` на `Card` (`src/components/ui/card.tsx`).
- Создан файл контекста разработки `DEV_CONTEXT.md`.

### 4. Унификация стиля карточки входа на странице результатов
- В `src/components/StandingsView.tsx` убран `variant="matte"` у гостевой карточки «Sign in to view results» — теперь её цвет и стекло полностью совпадают с формой «Personal Account».

### 3. Фиксация хэддера, анти-зум на мобильных/PWA и встроенная привязка ботов
- Зафиксированы `TopBar` и `MobileBottomNav` с учётом `safe-area-inset-*` (`src/components/Navigation.tsx`, `src/components/PWAControls.tsx`), добавлен мгновенный сброс скролла при смене вкладок.
- Отключено авто-масштабирование при фокусе и вводе текста в поля на мобильных устройствах и в PWA (`index.html`, `src/components/ui/input.tsx`, правило `16px !important` в `src/index.css`).
- В `src/components/CabinetView.tsx` команды привязки и deep-link кнопка перехода в бота выведены прямо внутрь карточек мессенджеров с автопроверкой статуса каждые 3.5 сек.
- В `server/messengers.ts` и `server/routes.ts` исправлена логика polling vs webhook (исключён конфликт `409` между dev и prod для Telegram-бота) и добавлен авто-резолв `@username` через `getMe`.

### 2. Настройки ботов и почтовых отправлений для владельца портала
- В личном кабинете (`src/components/CabinetView.tsx`) добавлен блок управления для роли `owner`: подключение ботов (Telegram, MAX, VK), настройка провайдера почты (Brevo, Resend, SMTP), отправка тестового письма и синхронизация HTTPS-вебхука.

### 1. Проверка конфигурации `.env` и интеграции Telegram-бота
- Проверены переменные окружения `.env.example` / `.env` и работоспособность привязки и уведомлений Telegram-бота.
