# Сборки мобильных приложений (Android APK / iOS IPA)

Эта папка предназначена исключительно для артефактов нативных приложений **PlaceFest** (`ru.placefest.app`), собранных на базе **Capacitor** (`android/` и `ios/`).

**Изоляция от продакшена:**
- Папки `android/`, `ios/` и `mobile-builds/` **не попадают** в веб-сборку `dist/`, кэш Service Worker (`sw.js`) и пакет `sprinthost-deploy/`.
- Файлы `.apk` и `.ipa` не коммитятся в основную ветку деплоя — используйте **GitHub Actions** (`.github/workflows/mobile-builds.yml`) для автоматической сборки и публикации в **GitHub Releases** или в отдельную ветку `mobile-releases`.

## Как собрать APK и IPA
1. Запушьте изменения в ветку `main` (или `master`) — GitHub Actions автоматически соберёт `PlaceFest-android.apk` и `PlaceFest-ios-unsigned.ipa` и закоммитит их **в отдельную ветку `mobile-releases`**, не затрагивая основную ветку и прод-выгрузку (`dist/`, `sprinthost-deploy/`).
2. При необходимости можно задать переменные репозитория (**Settings → Secrets and variables → Actions → Variables**):
   - `MOBILE_SERVER_URL` — HTTPS-адрес продакшен-портала (например, `https://placefest.ru`), чтобы приложение всегда загружало актуальную версию сайта;
   - `MOBILE_API_BASE_URL` — адрес API для встроенного режима (если `MOBILE_SERVER_URL` пуст и внутрь пакета встраивается `dist/`).
3. Также сборку можно запустить вручную через **Actions → Build Android & iOS Apps → Run workflow** (`commit_to_branch` включён по умолчанию) или поставить Git-тег вида `mobile-v1.0.0`, чтобы дополнительно опубликовать **GitHub Release** с обоими файлами.

## Важно для iOS (`.ipa`)
- Файл `PlaceFest-ios-unsigned.ipa` собирается без Apple Developer-подписи (для установки через AltStore / Sideloadly или последующей переподписи).
- Для публикации в App Store / TestFlight откройте `ios/App/App.xcworkspace` в Xcode на macOS, выберите вашу команду разработчика Apple и выполните Archive.
