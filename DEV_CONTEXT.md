# PlaceFest — Контекст разработки (Development Context)

Файл создан для быстрого продолжения разработки в новой сессии.

## 1. Архитектура и стек
- **Frontend**: React 19, TypeScript, Vite (`vite.config.ts`), Tailwind CSS v4 (`@tailwindcss/vite`, `src/index.css`), PWA (`vite-plugin-pwa`, Workbox `NetworkFirst` для навигации и API событий).
- **Backend**: Node.js + Express (`server.ts`, `server/`), порт `3000`. В dev-режиме Vite монтируется через `vite.middlewares`. Поддержка PostgreSQL / SQLite (установщик `SetupWizardView`).
- **Дизайн-система**: Apple Liquid Glass 2.0 (`Storm Grey / Matte Black / Safety Orange #FF5F00`), светлая и тёмная темы (`src/hooks/useTheme.ts`, `public/theme-init.js`), RU/EN локализация (`src/i18n/translations.ts`).

## 2. Основные файлы
- `src/App.tsx` — корневая оболочка (`min-h-screen`), роутинг представлений (`catalog`, `event_detail`, `standings`, `cabinet`, `organizer`, `judging`, `analytics`, `admin`, `invite`, `setup`), `MeshBackdrop` (фон `-z-10` и маскированный слой `z-30` `.chrome-backdrop-veil`), `useSwipeBack`, модалки авторизации и 2FA.
- `src/components/Navigation.tsx` — `TopBar` (`fixed top-0`, отступы `--app-top-inset`) и `MobileBottomNav` (`fixed bottom-0 md:hidden`, отступы `--app-bottom-inset`).
- `src/index.css` — токены темы, `.liquid-glass`, `.chrome-backdrop-veil` (маска для скрытия скроллящегося контента за хэддером и футером без чёрных полос), симметричный `scrollbar-gutter: stable both-edges` для десктопа, анти-зум правило `font-size: 16px !important` для мобильных/PWA полей ввода.
- `src/components/CabinetView.tsx` — личный кабинет, встроенное в карточки мессенджеров привязывание ботов (deep-link кнопка перехода в бота + код/команда + авто-опрос каждые 3.5 сек), а также блок владельца портала для настройки ботов (Telegram/MAX/VK) и почтовых отправлений (Brevo/Resend/SMTP, тестовое письмо, синхронизация HTTPS-вебхука).
- `src/components/StandingsView.tsx` — турнирные таблицы; гостевая карточка «Sign in to view results» приведена к стандартному стилю `<Card>` (как в Personal Account).
- `src/components/CatalogView.tsx`, `src/components/ui/card.tsx` — каталог событий и карточки (`isolate rounded-[28px]`, без `content-visibility: auto`, чтобы тени не обрезались в прямоугольные углы на iOS).
- `server/messengers.ts`, `server/routes.ts` — API интеграций, генерация и проверка одноразовых кодов привязки ботов, `getMe` авто-резолв `@username`, безопасный `getUpdates` polling для локальной/dev-среды без конфликта `409` с прод-вебхуком.

## 3. Важные нюансы окружения и PWA
- **Переменные окружения** (шаблон в `.env.example`, реальные значения в `.env` — не коммитить):
  - `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`
  - `MAX_BOT_TOKEN`, `VK_BOT_TOKEN`, `VK_CONFIRMATION_TOKEN`
  - `EMAIL_PROVIDER`, `BREVO_API_KEY`, `RESEND_API_KEY`, `SMTP_*`
  - `APP_URL`, `DATABASE_URL` / SQLite fallback.
- **PWA / iOS Safari (`index.html`, `src/index.css`, `src/App.tsx`)**:
  - `viewport`: `width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover` + `apple-mobile-web-app-status-bar-style="black-translucent"`.
  - Для полноэкранного режима PWA используется естественный `min-h-screen` + `window.scrollTo` (без `h-[100dvh]` и `overflow: hidden` на `html/body`, которые на iOS обрезали нижнюю область экрана).
  - На мобильных `< 768px` `--app-top-inset: max(1.75rem, calc(env(safe-area-inset-top) + 1.5rem))`, а в `@media (display-mode: standalone)` на тач/мобильных устройствах `--app-top-inset: max(4.5rem, calc(env(safe-area-inset-top) + 1.5rem))` и `--app-bottom-inset: max(0.75rem, env(safe-area-inset-bottom))`, чтобы хэддер не заходил в верхнюю область размытия iPhone.
  - Прокручиваемый контент скрывается за прозрачным хэддером и футером за счёт дублированного живого `MeshBackdrop` с `chrome-backdrop-veil` (`z-30` с `mask-image`).
- **Деплой и вебхуки**:
  - URL предпросмотра (`ais-dev-*`, `ais-pre-*`) закрыты внешним cookie-check (`302`), поэтому вебхуки Telegram там недоступны — используется polling; на кастомном HTTPS-домене в проде (`INSTALL_SPRINTHOST.md`, `sprinthost-deploy/`) можно включать webhook через кабинет владельца.

## 4. Последние выполненные изменения (2026-12-15)
1. Гостевая карточка в `StandingsView` приведена к цвету/стилю формы `Personal Account`.
2. Выровнен десктопный лэйаут (`scrollbar-gutter: stable both-edges`), убрано смещение контента и футера влево относительно хэддера.
3. Восстановлен естественный полноэкранный поток `min-h-screen` для iOS PWA (устранена тёмная полоса внизу и налезание хэддера на статус-бар) с сохранением прозрачного скрытия контента за хэддером и футером (`.chrome-backdrop-veil`).
4. Устранены прямоугольные артефакты углов на скруглённых карточках в iOS Safari (убраны `content-visibility: auto` и `will-change: transform`, добавлен `isolate` на `Card`).
5. Карточки мероприятий в каталоге и баннере (`CatalogView.tsx`) сделаны полностью кликабельными с сохранением независимых кнопок действий.
6. Проведён аудит безопасности платформы (результаты и PoC-проверки в `walkthrough.md`): усилена защита от ReDoS, валидация координат/форматов/IP-заголовков, закрыт lookup команд скрытых мероприятий, ограничены in-memory кэши, усилена проверка webhook-секретов и CSV-экспорт.

## 5. Команды проверки
- Сборка фронтенда и сервера: `npm run build`
- Проверка типов TypeScript: `npm run lint` (`tsc --noEmit`)
