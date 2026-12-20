# Сборки мобильных приложений (Android APK / iOS IPA)

Эта папка предназначена исключительно для артефактов нативных приложений **PlaceFest** (`ru.placefest.app`), собранных на базе **Capacitor** (`android/` и `ios/`).

**Изоляция от продакшена:**
- Папки `android/`, `ios/` и `mobile-builds/` **не попадают** в веб-сборку `dist/`, кэш Service Worker (`sw.js`) и пакет `sprinthost-deploy/`.
- Файлы `.apk` и `.ipa` не коммитятся в основную ветку деплоя — используйте **GitHub Actions** (`.github/workflows/mobile-builds.yml`) для автоматической сборки и публикации в **GitHub Releases** или в отдельную ветку `mobile-releases`.

## Как собрать APK и IPA
1. Запушьте проект в GitHub.
2. Откройте вкладку **Actions → Build Android & iOS Apps → Run workflow**:
   - `server_url` — укажите HTTPS-адрес продакшен-портала (например, `https://placefest.ru`), чтобы приложение всегда загружало актуальную версию сайта, **либо** оставьте пустым и задайте `api_base_url`, чтобы встроить `dist/` внутрь пакета.
   - `commit_to_branch` — включите, если нужно автоматически сложить `PlaceFest-android.apk` и `PlaceFest-ios-unsigned.ipa` в отдельную ветку `mobile-releases`.
3. Или поставьте Git-тег вида `mobile-v1.0.0` — workflow автоматически создаст **GitHub Release** с обоими файлами.

## Важно для iOS (`.ipa`)
- Файл `PlaceFest-ios-unsigned.ipa` собирается без Apple Developer-подписи (для установки через AltStore / Sideloadly или последующей переподписи).
- Для публикации в App Store / TestFlight откройте `ios/App/App.xcworkspace` в Xcode на macOS, выберите вашу команду разработчика Apple и выполните Archive.
